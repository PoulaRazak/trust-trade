import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import {
  admin, cleanUp, mails, newBrowser, newEmail, nextHeaders, useBrowser, useLocalStack, waitForEmailTemplate,
} from "./account-helpers";

vi.mock("next/headers", () => nextHeaders);
type Lang = "ar" | "en";
let signUp: typeof import("@/modules/identity-access/application/sign-up").signUp;
let confirm: typeof import("@/modules/identity-access/application/confirm-email").confirmEmail;
let signIn: typeof import("@/modules/identity-access/application/sign-in").signIn;
let request: typeof import("@/modules/identity-access/application/request-password-reset").requestPasswordReset;
let reset: typeof import("@/modules/identity-access/application/reset-password").resetPassword;
let isValid: typeof import("@/modules/identity-access/application/reset-password").isResetLinkValid;
let context: typeof import("@/modules/identity-access/application/request-context").getRequestContext;

const OLD = "correct horse كلمة";
const NEW = "another horse كلمة";
const status = (value: string) => ({ ok: true, data: { status: value } });
const refused = (code: string) => ({ ok: false, error: { kind: "invalid_input", fieldErrors: { password: code } } });

async function ready(lang: Lang = "en") {
  const email = newEmail();
  await signUp({ displayName: "Sara", email, password: OLD }, await context(lang));
  await confirm({ tokenHash: (await mails(email))[0].tokenHash });
  return email;
}
const enter = async (email: string, password: string) => signIn({ email, password }, await context("en"));
/** Asks for a link and runs what the site does after its answer. */
async function ask(email: string, lang: Lang = "en") {
  const tasks: (() => Promise<void>)[] = [];
  const result = await request({ email }, await context(lang), (task) => void tasks.push(task));
  for (const task of tasks) await task();
  return result;
}
/** `nth` counts every email to the address, the confirmation included. */
async function link(email: string, nth = 2, lang: Lang = "en") {
  expect(await ask(email, lang)).toEqual(status("check_email"));
  return (await mails(email, nth))[0];
}
const sentAgo = (email: string, interval: string) =>
  admin`update auth.users set recovery_sent_at = now() - ${interval}::interval where email = ${email}`;
/** Skips our one-a-minute limit and the service's own one second. */
async function aMinuteLater() {
  await admin`update internal.auth_attempt set attempted_at = attempted_at - interval '61 seconds'`;
  await new Promise((resolve) => setTimeout(resolve, 1100));
}

describe("password reset, on the local stack", () => {
  beforeAll(async () => {
    useLocalStack();
    await waitForEmailTemplate();
    ({ signUp } = await import("@/modules/identity-access/application/sign-up"));
    ({ confirmEmail: confirm } = await import("@/modules/identity-access/application/confirm-email"));
    ({ signIn } = await import("@/modules/identity-access/application/sign-in"));
    ({ requestPasswordReset: request } = await import("@/modules/identity-access/application/request-password-reset"));
    ({ resetPassword: reset, isResetLinkValid: isValid } = await import("@/modules/identity-access/application/reset-password"));
    ({ getRequestContext: context } = await import("@/modules/identity-access/application/request-context"));
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  beforeEach(() => useBrowser(newBrowser()));
  afterAll(async () => {
    await cleanUp();
    await (await import("@/platform/db")).closeSql();
    await admin.end();
  });

  test.each([
    ["ar", "en", "rtl", "تعيين كلمة مرور جديدة في Trust Trade"],
    ["en", "ar", "ltr", "Set a new password for Trust Trade"],
  ] as const)("%s: the email is in the language of the request, not the saved one", async (lang, saved, dir, subject) => {
    const mail = await link(await ready(saved), 2, lang);
    expect(mail.Subject).toBe(subject);
    expect(mail.HTML).toContain(`dir="${dir}"`);
    expect(mail.HTML).toContain(`/${lang}/reset-password?token_hash=`);
    expect(mail.HTML).not.toMatch(/Sara|language\.invalid/);
  });

  test("the new password works, the old one does not, and nobody is signed in by the reset", async () => {
    const email = await ready();
    const { tokenHash } = await link(email);
    const browser = newBrowser();
    useBrowser(browser);
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
    expect(browser.jar.size).toBe(0);
    expect(await enter(email, OLD)).toEqual(status("rejected"));
    expect(await enter(email, NEW)).toEqual(status("signed_in"));
    expect(await isValid({ tokenHash })).toBe(false);
    expect(await reset({ tokenHash, password: OLD })).toEqual(status("link_invalid"));
  });

  test("a newer link replaces the older one", async () => {
    const email = await ready();
    const first = await link(email);
    await aMinuteLater();
    const second = await link(email, 3);
    expect(await isValid({ tokenHash: first.tokenHash })).toBe(false);
    expect(await reset({ tokenHash: first.tokenHash, password: NEW })).toEqual(status("link_invalid"));
    expect(await reset({ tokenHash: second.tokenHash, password: NEW })).toEqual(status("changed"));
  });

  test("a link works for 1 hour, however often it is opened", async () => {
    const email = await ready();
    const { tokenHash } = await link(email);
    await sentAgo(email, "60 minutes");
    expect(await isValid({ tokenHash })).toBe(false);
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("link_invalid"));
    await sentAgo(email, "59 minutes");
    for (let visit = 0; visit < 3; visit++) expect(await isValid({ tokenHash })).toBe(true);
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
  });

  test.each([undefined, "", "a b", "abc", "x".repeat(201)])("the token %j is a dead link", async (tokenHash) => {
    expect(await isValid({ tokenHash })).toBe(false);
    // Reported before any problem with the password.
    expect(await reset({ tokenHash, password: "short" })).toEqual(status("link_invalid"));
  });

  test("a refused password changes nothing and does not use up the link", async () => {
    const email = await ready();
    const { tokenHash } = await link(email);
    expect(await reset({ tokenHash, password: undefined })).toEqual(refused("required"));
    expect(await reset({ tokenHash, password: "short" })).toEqual(refused("too_short"));
    expect(await reset({ tokenHash, password: "س".repeat(37) })).toEqual(refused("too_long"));
    expect(await reset({ tokenHash, password: OLD })).toEqual(refused("same_as_current"));
    // Finding out that it is the current one opens no lasting session.
    expect(await admin`select 1 from auth.sessions s join auth.users u on u.id = s.user_id where u.email = ${email}`)
      .toHaveLength(0);
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
  });

  test("five submits at once change the password once", async () => {
    const email = await ready();
    const { tokenHash } = await link(email);
    const passwords = Array.from({ length: 5 }, (_, n) => `${NEW} ${n}`);
    const results = await Promise.all(passwords.map((password) => reset({ tokenHash, password })));
    const won = results.flatMap((result, n) => (result.ok && result.data.status === "changed" ? [n] : []));
    expect(won).toHaveLength(1);
    expect(results.filter((_, n) => n !== won[0])).toEqual(Array(4).fill(status("link_invalid")));
    expect(await enter(email, passwords[won[0]])).toEqual(status("signed_in"));
  });

  test("the same form sent twice changes the password once", async () => {
    const { tokenHash } = await link(await ready());
    const results = await Promise.all([1, 2].map(() => reset({ tokenHash, password: NEW })));
    expect(results).toContainEqual(status("changed"));
    expect(results).toContainEqual(status("link_invalid"));
  });

  test("an outage is reported as one, and the link still works afterwards", async () => {
    const { tokenHash } = await link(await ready());
    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    await expect(reset({ tokenHash, password: NEW })).rejects.toMatchObject({ kind: "temporarily_unavailable" });
    service.mockRestore();
    expect(await reset({ tokenHash, password: NEW })).toEqual(status("changed"));
  });
});
