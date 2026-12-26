import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import {
  admin, cleanUp, mails, newBrowser, newEmail, nextHeaders, useBrowser, useLocalStack, waitForEmailTemplate, type Browser,
} from "./account-helpers";

vi.mock("next/headers", () => nextHeaders);
let signUp: typeof import("@/modules/identity-access/application/sign-up").signUp;
let confirm: typeof import("@/modules/identity-access/application/confirm-email").confirmEmail;
let signIn: typeof import("@/modules/identity-access/application/sign-in").signIn;
let signOut: typeof import("@/modules/identity-access/application/sign-out").signOut;
let currentUser: typeof import("@/modules/identity-access/application/current-user").getCurrentUser;
let ownAccount: typeof import("@/modules/identity-access/application/own-account").getOwnAccount;
let context: typeof import("@/modules/identity-access/application/request-context").getRequestContext;

const PASSWORD = "correct horse كلمة";
const status = (value: string) => ({ ok: true, data: { status: value } });
const lines: string[] = [];
let browser: Browser;

async function ready(displayName = "Sara") {
  const email = newEmail();
  await signUp({ displayName, email, password: PASSWORD }, await context("en"));
  await confirm({ tokenHash: (await mails(email))[0].tokenHash });
  return email;
}
const enter = async (email: string, password = PASSWORD) => signIn({ email, password }, await context("en"));
const sessions = (email: string) =>
  admin`select a.* from internal.session_activity a join auth.users u on u.id = a.user_id where u.email = ${email}`;
const lastSeen = (email: string, interval: string) =>
  admin`update internal.session_activity set last_seen_at = now() - ${interval}::interval
    where user_id = (select id from auth.users where email = ${email})`;

/** Makes the database refuse deletes from one table while `action` runs. */
async function failDeletesOn(table: string, action: () => Promise<void>) {
  await admin.unsafe(`create function internal.test_refuse() returns trigger language plpgsql
    as $$ begin raise exception 'refused'; end $$;
    create trigger test_refuse before delete on ${table}
    for each row execute function internal.test_refuse()`);
  try {
    await action();
  } finally {
    await admin.unsafe("drop function internal.test_refuse() cascade");
  }
}

describe("sign in, sessions and access, on the local stack", () => {
  let email: string;
  beforeAll(async () => {
    useLocalStack();
    await waitForEmailTemplate();
    vi.spyOn(console, "log").mockImplementation((line) => void lines.push(String(line)));
    ({ signUp } = await import("@/modules/identity-access/application/sign-up"));
    ({ confirmEmail: confirm } = await import("@/modules/identity-access/application/confirm-email"));
    ({ signIn } = await import("@/modules/identity-access/application/sign-in"));
    ({ signOut } = await import("@/modules/identity-access/application/sign-out"));
    ({ getCurrentUser: currentUser } = await import("@/modules/identity-access/application/current-user"));
    ({ getOwnAccount: ownAccount } = await import("@/modules/identity-access/application/own-account"));
    ({ getRequestContext: context } = await import("@/modules/identity-access/application/request-context"));
    email = await ready();
  });
  beforeEach(() => useBrowser((browser = newBrowser())));
  afterAll(async () => {
    await cleanUp();
    await (await import("@/platform/db")).closeSql();
    await admin.end();
  });

  test("the right password signs in, in any spelling of the address", async () => {
    expect(await enter(` ${email.toUpperCase()} `)).toEqual(status("signed_in"));
    expect(await currentUser()).toEqual({ id: expect.any(String), role: "user" });
    expect(await sessions(email)).toHaveLength(1);
    await signOut();
  });

  test("a wrong password and an unknown address give the same answer and no session", async () => {
    const wrong = await enter(email, "not the password");
    expect(wrong).toEqual(status("rejected"));
    expect(await enter(newEmail())).toEqual(wrong);
    expect(browser.jar.size).toBe(0);
    expect(lines.some((line) => line.includes("auth.sign_in_failed"))).toBe(true);
  });

  test("an unconfirmed account is told so only after the right password", async () => {
    const fresh = newEmail();
    await signUp({ displayName: "Omar", email: fresh, password: PASSWORD }, await context("en"));
    expect(await enter(fresh, "not the password")).toEqual(status("rejected"));
    expect(await enter(fresh)).toEqual(status("confirm_first"));
    expect(browser.jar.size).toBe(0);
  });

  test.each(["known", "unknown"])("five failures block a %s address here, but not elsewhere", async (kind) => {
    const address = kind === "known" ? email : newEmail();
    for (let n = 0; n < 5; n++) expect(await enter(address, "not the password")).toEqual(status("rejected"));
    expect(await enter(address)).toEqual(status("wait"));
    useBrowser(newBrowser());
    expect(await enter(address)).toEqual(status(kind === "known" ? "signed_in" : "rejected"));
    await signOut();
  });

  test("sign-out ends the session, also for a copied cookie", async () => {
    await enter(email);
    const copy: Browser = { jar: new Map(browser.jar), source: "elsewhere" };
    await signOut();
    expect(browser.jar.size).toBe(0);
    expect(await currentUser()).toBeNull();
    useBrowser(copy);
    expect(await currentUser()).toBeNull();
    await expect(ownAccount()).rejects.toMatchObject({ kind: "not_signed_in" });
    expect(await sessions(email)).toHaveLength(0);
  });

  test("sign-out ends the session while the sign-in service is down", async () => {
    await enter(email);
    const copy: Browser = { jar: new Map(browser.jar), source: "elsewhere" };
    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    await signOut();
    // Checking a token needs the service, so sign-out must not depend on that check.
    service.mockRestore();
    expect(await sessions(email)).toHaveLength(0);
    expect(browser.jar.size).toBe(0);
    useBrowser(copy);
    expect(await currentUser()).toBeNull();
  });

  test("sign-out does not depend on checking the token", async () => {
    await enter(email);
    const auth = await import("@supabase/supabase-js");
    const check = vi
      .spyOn(auth.AuthClient.prototype, "getClaims")
      .mockRejectedValue(new Error("must not be called"));
    await signOut();
    expect(check).not.toHaveBeenCalled();
    check.mockRestore();
    expect(await sessions(email)).toHaveLength(0);
  });

  test("when the session can't be ended, the person stays signed in and can try again", async () => {
    await enter(email);
    await failDeletesOn("internal.session_activity", async () => {
      await expect(signOut()).rejects.toMatchObject({ kind: "unexpected" });
    });
    expect(await currentUser()).not.toBeNull();
    await signOut();
    expect(await currentUser()).toBeNull();
    expect(await sessions(email)).toHaveLength(0);
  });

  test("a right password signs in even when its attempt can't be removed", async () => {
    await failDeletesOn("internal.auth_attempt", async () => {
      expect(await enter(email)).toEqual(status("signed_in"));
    });
    expect(await currentUser()).not.toBeNull();
    await signOut();
  });

  test("a refusal takes the same minimum time for known and unknown addresses", async () => {
    for (const address of [email, newEmail()]) {
      const started = performance.now();
      await enter(address, "not the password");
      expect(performance.now() - started).toBeGreaterThanOrEqual(490);
    }
  });

  test("a session lasts 30 days from the last visit, saved at most once an hour", async () => {
    await enter(email);
    await lastSeen(email, "50 minutes");
    const [{ last_seen_at: before }] = await sessions(email);
    await currentUser();
    expect((await sessions(email))[0].last_seen_at).toEqual(before);
    await lastSeen(email, "29 days 23 hours");
    expect(await currentUser()).not.toBeNull();
    expect(Date.now() - (await sessions(email))[0].last_seen_at.getTime()).toBeLessThan(60_000);
    await lastSeen(email, "30 days");
    expect(await currentUser()).toBeNull();
    await signOut();
  });

  test("a sign-in that overlaps a password change is refused and leaves no session", async () => {
    const changing = await ready("Overlap");
    const auth = await import("@supabase/supabase-js");
    const original = auth.AuthClient.prototype.signInWithPassword;
    // The old password is accepted, and the change is saved before the session is.
    const check = vi.spyOn(auth.AuthClient.prototype, "signInWithPassword").mockImplementation(async function (
      this: InstanceType<typeof auth.AuthClient>,
      ...input
    ) {
      const result = await original.apply(this, input);
      await admin`update auth.users set encrypted_password = 'changed meanwhile' where email = ${changing}`;
      return result;
    });
    expect(await enter(changing)).toEqual(status("rejected"));
    check.mockRestore();
    expect(await sessions(changing)).toHaveLength(0);
    expect(browser.jar.size).toBe(0);
  });

  test("a changed token is not accepted", async () => {
    await enter(email);
    const chunks = [...browser.jar].filter(([name]) => name.startsWith("tt-session"));
    const value = chunks.map(([, part]) => part).join("");
    const session = JSON.parse(Buffer.from(value.slice("base64-".length), "base64url").toString());
    const [head, body, signature] = session.access_token.split(".");
    const claims = JSON.parse(Buffer.from(body, "base64url").toString());
    claims.sub = "00000000-0000-4000-8000-000000000000";
    session.access_token = [head, Buffer.from(JSON.stringify(claims)).toString("base64url"), signature].join(".");
    const forged = newBrowser();
    forged.jar.set("tt-session", `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`);
    useBrowser(forged);
    expect(await currentUser()).toBeNull();
    useBrowser(browser);
    await signOut();
  });

  test("a visitor causes no connection and is refused", async () => {
    const service = vi.spyOn(globalThis, "fetch");
    expect(await currentUser()).toBeNull();
    expect(service).not.toHaveBeenCalled();
    service.mockRestore();
    lines.length = 0;
    await expect(ownAccount()).rejects.toMatchObject({ kind: "not_signed_in" });
    expect(lines.join()).toContain("access.denied");
  });

  test("two people each read only their own account", async () => {
    const other = await ready("عمر");
    const second = newBrowser();
    await enter(email);
    useBrowser(second);
    await enter(other);
    expect(await ownAccount()).toEqual({ displayName: "عمر", email: other, createdAt: expect.any(Date) });
    useBrowser(browser);
    expect(await ownAccount()).toMatchObject({ displayName: "Sara", email });
  });

  test("an outage is reported as one, keeps the session, and is not a failed password", async () => {
    await enter(email);
    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    await admin`delete from internal.auth_attempt`;
    await expect(enter(email)).rejects.toMatchObject({ kind: "temporarily_unavailable" });
    expect(await admin`select 1 from internal.auth_attempt`).toHaveLength(0);
    expect(browser.jar.size).toBeGreaterThan(0);
    service.mockRestore();
    expect(await currentUser()).not.toBeNull();
  });

  test("no address, password or token reaches the logs", () => {
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join("\n")).not.toMatch(/example\.test|correct horse|not the password|eyJ|base64-/);
  });
});
