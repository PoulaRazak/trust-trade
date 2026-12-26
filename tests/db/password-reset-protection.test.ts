import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import {
  admin, cleanUp, mails, newBrowser, newEmail, nextHeaders, useBrowser as asBrowser, useLocalStack, waitForEmailTemplate,
} from "./account-helpers";

vi.mock("next/headers", () => nextHeaders);
type Lang = "ar" | "en";
let signUp: typeof import("@/modules/identity-access/application/sign-up").signUp;
let confirm: typeof import("@/modules/identity-access/application/confirm-email").confirmEmail;
let signIn: typeof import("@/modules/identity-access/application/sign-in").signIn;
let currentUser: typeof import("@/modules/identity-access/application/current-user").getCurrentUser;
let request: typeof import("@/modules/identity-access/application/request-password-reset").requestPasswordReset;
let reset: typeof import("@/modules/identity-access/application/reset-password").resetPassword;
let isValid: typeof import("@/modules/identity-access/application/reset-password").isResetLinkValid;
let context: typeof import("@/modules/identity-access/application/request-context").getRequestContext;

const OLD = "correct horse كلمة";
const NEW = "another horse كلمة";
const status = (value: string) => ({ ok: true, data: { status: value } });
const lines: string[] = [];
const events = (name: string) => lines.filter((line) => line.includes(`"securityEvent":"${name}"`)).length;

const register = async (lang: Lang = "en") => {
  const email = newEmail();
  await signUp({ displayName: "Sara", email, password: OLD }, await context(lang));
  await mails(email);
  return email;
};
async function ready(lang: Lang = "en") {
  const email = await register(lang);
  await confirm({ tokenHash: (await mails(email))[0].tokenHash });
  return email;
}
const enter = async (email: string, password: string) => signIn({ email, password }, await context("en"));
async function ask(email: string, lang: Lang = "en") {
  const tasks: (() => Promise<void>)[] = [];
  const result = await request({ email }, await context(lang), (task) => void tasks.push(task));
  for (const task of tasks) await task();
  return result;
}
const linkFor = async (email: string, lang: Lang = "en") => {
  await ask(email, lang);
  return (await mails(email, 2))[0].tokenHash;
};
const attempts = async (kind: string) =>
  (await admin`select 1 from internal.auth_attempt where kind = ${kind}`).length;
/** Long enough for an email that should not be sent to arrive. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 500));
async function aMinuteLater() {
  await admin`update internal.auth_attempt set attempted_at = attempted_at - interval '61 seconds'`;
  await new Promise((resolve) => setTimeout(resolve, 1100));
}

describe("what a password reset protects, on the local stack", () => {
  beforeAll(async () => {
    useLocalStack();
    await waitForEmailTemplate();
    ({ signUp } = await import("@/modules/identity-access/application/sign-up"));
    ({ confirmEmail: confirm } = await import("@/modules/identity-access/application/confirm-email"));
    ({ signIn } = await import("@/modules/identity-access/application/sign-in"));
    ({ getCurrentUser: currentUser } = await import("@/modules/identity-access/application/current-user"));
    ({ requestPasswordReset: request } = await import("@/modules/identity-access/application/request-password-reset"));
    ({ resetPassword: reset, isResetLinkValid: isValid } = await import("@/modules/identity-access/application/reset-password"));
    ({ getRequestContext: context } = await import("@/modules/identity-access/application/request-context"));
    vi.spyOn(console, "log").mockImplementation((line) => void lines.push(String(line)));
  });
  beforeEach(async () => {
    asBrowser(newBrowser());
    await admin`delete from internal.auth_attempt`;
  });
  afterAll(async () => {
    await cleanUp();
    await (await import("@/platform/db")).closeSql();
    await admin.end();
  });

  test("one answer for confirmed, unconfirmed, unknown and limited addresses", async () => {
    const [confirmed, unconfirmed, unknown] = [await ready(), await register(), newEmail()];
    await aMinuteLater();
    for (const email of [confirmed, unconfirmed, unknown, confirmed, unknown]) {
      asBrowser(newBrowser());
      expect(await ask(` ${email.toUpperCase()} `)).toEqual(status("check_email"));
    }
    const link = (await mails(confirmed, 2))[0];
    expect(link.HTML).toContain("/reset-password?token_hash=");
    const again = (await mails(unconfirmed, 2))[0];
    expect(again.HTML).toContain("/confirm-email?token_hash=");
    await settle();
    expect(await mails(confirmed)).toHaveLength(2);
    expect(await mails(unconfirmed)).toHaveLength(2);
    await expect(mails(unknown)).rejects.toThrow("did not arrive");
    const [row] = await admin`select recovery_token from auth.users where email = ${unconfirmed}`;
    expect(row.recovery_token || "").toBe("");
  });

  test("nothing that depends on the account happens before the answer", async () => {
    const counted: number[] = [];
    for (const email of [await ready(), newEmail()]) {
      await admin`delete from internal.auth_attempt`;
      let task: (() => Promise<void>) | undefined;
      await request({ email }, await context("en"), (later) => void (task = later));
      expect(task).toBeDefined();
      counted.push((await attempts("reset_address")) + (await attempts("reset_source")));
      await settle();
      expect(await admin`select 1 from auth.users where email = ${email} and recovery_sent_at is not null`).toHaveLength(0);
    }
    expect(counted).toEqual([2, 2]);
  });

  test("an unconfirmed account gets no more confirmation emails than its own limit allows", async () => {
    const email = await register(); // its first email was less than a minute ago
    expect(await ask(email)).toEqual(status("check_email"));
    await settle();
    expect(await mails(email)).toHaveLength(1);
  });

  test("the eleventh request from one source in an hour sends nothing", async () => {
    const email = await ready();
    await admin`delete from internal.auth_attempt`;
    for (let n = 0; n < 10; n++) await ask(newEmail());
    lines.length = 0;
    expect(await ask(email)).toEqual(status("check_email"));
    expect(events("auth.rate_limited")).toBe(1);
    expect(await attempts("reset_address")).toBe(10); // the refused one counts for nobody
    asBrowser(newBrowser());
    await linkFor(email);
  });

  test("a request that could not be sent is not counted, and an outage is the same for every address", async () => {
    const email = await ready();
    await admin`delete from internal.auth_attempt`;
    const auth = await import("@supabase/supabase-js");
    const send = vi
      .spyOn(auth.AuthClient.prototype, "resetPasswordForEmail")
      .mockResolvedValue({ data: null, error: new auth.AuthError("no email", 500, "unexpected_failure") });
    await expect(ask(email)).rejects.toMatchObject({ kind: "unexpected" });
    send.mockRestore();
    expect((await attempts("reset_address")) + (await attempts("reset_source"))).toBe(0);

    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    for (const address of [email, newEmail()]) {
      await expect(ask(address)).rejects.toMatchObject({ kind: "temporarily_unavailable" });
    }
    service.mockRestore();
    expect((await attempts("reset_address")) + (await attempts("reset_source"))).toBe(0);
  });

  test("a reset ends the session of every browser, and of no other account", async () => {
    const [email, other] = [await ready(), await ready()];
    const browsers = [newBrowser(), newBrowser(), newBrowser()];
    for (const [n, browser] of browsers.entries()) {
      asBrowser(browser);
      expect(await enter(n < 2 ? email : other, OLD)).toEqual(status("signed_in"));
    }
    asBrowser(newBrowser());
    expect(await reset({ tokenHash: await linkFor(email), password: NEW })).toEqual(status("changed"));
    const people = [];
    for (const browser of browsers) {
      asBrowser(browser);
      people.push(await currentUser());
    }
    expect(people).toEqual([null, null, expect.objectContaining({ role: "user" })]);
    expect(await admin`select 1 from auth.sessions s join auth.users u on u.id = s.user_id where u.email = ${email}`)
      .toHaveLength(0);
  });

  test.each([
    ["ar", "en", "rtl", "تم تغيير كلمة مرورك في Trust Trade"],
    ["en", "ar", "ltr", "Your Trust Trade password was changed"],
  ] as const)("%s: the owner is told in the saved language, not in the one used to reset", async (saved, used, dir, subject) => {
    const email = await ready(saved);
    await reset({ tokenHash: await linkFor(email, used), password: NEW });
    const [notice, ...older] = await mails(email, 3);
    expect(older).toHaveLength(2);
    expect(notice.Subject).toBe(subject);
    expect(notice.HTML).toContain(`dir="${dir}"`);
    expect(notice.HTML).toMatch(new RegExp(`href="[^"?]+/${saved}/forgot-password"`));
    expect(notice.tokenHash).toBe("");
    expect(notice.HTML).not.toMatch(/Sara|horse|token/);
  });

  test("a wait after five wrong passwords ends with a completed reset only, from every source", async () => {
    const email = await ready();
    const places = [newBrowser(), newBrowser()];
    for (const place of places) {
      asBrowser(place);
      await Promise.all(Array.from({ length: 5 }, () => enter(email, "not the password")));
      expect(await enter(email, OLD)).toEqual(status("wait"));
    }
    const tokenHash = await linkFor(email);
    await isValid({ tokenHash });
    await reset({ tokenHash, password: OLD });
    expect(await enter(email, OLD)).toEqual(status("wait"));
    lines.length = 0;
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
    expect(events("auth.password_reset")).toBe(1);
    for (const place of places) {
      asBrowser(place);
      expect(await enter(email, NEW)).toEqual(status("signed_in"));
    }
  });

  test("a reset counts even when the wait can't be cleared", async () => {
    const email = await ready();
    const tokenHash = await linkFor(email);
    await enter(email, "not the password");
    await admin.unsafe(`create function internal.test_refuse() returns trigger language plpgsql
      as $$ begin raise exception 'refused'; end $$;
      create trigger test_refuse before delete on internal.auth_attempt
      for each row execute function internal.test_refuse()`);
    lines.length = 0;
    try {
      expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
    } finally {
      await admin.unsafe("drop function internal.test_refuse() cascade");
    }
    expect(lines.join()).toContain("account.attempt_not_removed");
    expect(await enter(email, NEW)).toEqual(status("signed_in"));
  });

  test("no address, password or token reaches the logs, whatever happens", async () => {
    const { handleBoundary } = await import("@/platform/boundary");
    const all: string[] = [];
    const [log, error] = [vi.spyOn(console, "log"), vi.spyOn(console, "error")];
    for (const spy of [log, error]) spy.mockImplementation((...line) => void all.push(line.map(String).join(" ")));
    const email = await ready();
    const tokenHash = await linkFor(email);
    await ask(email); // limited
    const send = (password: string) => handleBoundary("account.reset_password", () => reset({ tokenHash, password }));
    await send("short");
    await send(OLD);
    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError(`fetch failed ${tokenHash} ${email}`));
    await send(NEW);
    service.mockRestore();
    await send(NEW);
    await send(NEW); // used
    log.mockImplementation((line) => void lines.push(String(line)));
    error.mockRestore();
    const text = all.join("\n");
    for (const event of ["auth.rate_limited", "auth.password_reset"]) expect(text.split(`"securityEvent":"${event}"`)).toHaveLength(2);
    expect(text).toContain("temporarily_unavailable");
    expect(text).not.toMatch(/example\.test|horse|eyJ/);
    expect(text).not.toContain(tokenHash);
  });
});
