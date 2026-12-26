import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { admin, cleanUp, mails, newBrowser, newEmail, nextHeaders, useBrowser, useLocalStack, waitForEmailTemplate } from "./account-helpers";

vi.mock("next/headers", () => nextHeaders);
let signUp: typeof import("@/modules/identity-access/application/sign-up").signUp;
let resendConfirmation: typeof import("@/modules/identity-access/application/resend-confirmation").resendConfirmation;
let confirm: typeof import("@/modules/identity-access/application/confirm-email").confirmEmail;
let context: typeof import("@/modules/identity-access/application/request-context").getRequestContext;

const PASSWORD = "correct horse كلمة";
const form = (email: string, displayName = "Sara سارة") => ({ displayName, email, password: PASSWORD });
const register = async (email: string, lang: "ar" | "en" = "en") => signUp(form(email), await context(lang));
const status = (value: string) => ({ ok: true, data: { status: value } });
const USED = { ok: false, error: { kind: "invalid_input", fieldErrors: { email: "already_used" } } };
const account = async (email: string) =>
  (await admin`select id, email_confirmed_at, created_at from auth.users where email = ${email}`)[0];
/** Runs what the site does after its answer, then returns that answer. */
async function resend(input: { email: string }) {
  const tasks: (() => Promise<void>)[] = [];
  const result = await resendConfirmation(input, (task) => void tasks.push(task));
  for (const task of tasks) await task();
  return result;
}
/** Skips the one-a-minute limit of ours. */
const aMinuteLater = () => admin`update internal.auth_attempt set attempted_at = attempted_at - interval '61 seconds'`;
const age = (email: string, interval: string) =>
  admin`update auth.users set created_at = now() - ${interval}::interval where email = ${email}`;

describe("sign up and confirm, on the local stack", () => {
  beforeAll(async () => {
    useLocalStack();
    await waitForEmailTemplate();
    ({ signUp } = await import("@/modules/identity-access/application/sign-up"));
    ({ resendConfirmation } = await import("@/modules/identity-access/application/resend-confirmation"));
    ({ confirmEmail: confirm } = await import("@/modules/identity-access/application/confirm-email"));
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
    ["ar", "rtl", "تأكيد بريدك الإلكتروني في Trust Trade"],
    ["en", "ltr", "Confirm your email address for Trust Trade"],
  ] as const)("%s: one email in the right language, then one confirmation", async (lang, dir, subject) => {
    const email = newEmail();
    expect(await register(email, lang)).toEqual(status("check_email"));
    const [mail, ...others] = await mails(email);
    expect(others).toEqual([]);
    expect(mail.Subject).toBe(subject);
    expect(mail.HTML).toContain(`dir="${dir}"`);
    expect(mail.HTML).toContain(`/${lang}/confirm-email?token_hash=`);
    expect(mail.HTML).not.toContain("Sara");

    const created = await account(email);
    expect(created.email_confirmed_at).toBeNull();
    const [profile] = await admin`select display_name, language, role from public.user_profile where user_id = ${created.id}`;
    expect(profile).toEqual({ display_name: "Sara سارة", language: lang, role: "user" });

    expect(await confirm({ tokenHash: mail.tokenHash })).toEqual(status("confirmed"));
    expect((await account(email)).email_confirmed_at).not.toBeNull();
    expect(await admin`select 1 from auth.sessions where user_id = ${created.id}`).toHaveLength(0);
    expect(await confirm({ tokenHash: mail.tokenHash })).toEqual(status("link_invalid"));
  });

  test("an address with an account is refused, in any spelling, and gets no second email", async () => {
    const email = newEmail();
    await register(email);
    const before = await account(email);
    for (const spelling of [email, `  ${email.toUpperCase()} `]) expect(await register(spelling)).toEqual(USED);
    await confirm({ tokenHash: (await mails(email))[0].tokenHash });
    expect(await register(email)).toEqual(USED);
    expect(await mails(email)).toHaveLength(1);
    expect((await account(email)).id).toBe(before.id);
  });

  test("two sign-ups at once create one account and send one email", async () => {
    const email = newEmail();
    const results = await Promise.all([register(email), register(email)]);
    expect(results.filter((result) => result.ok && result.data.status === "check_email")).toHaveLength(1);
    expect(await admin`select 1 from auth.users where email = ${email}`).toHaveLength(1);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(await mails(email)).toHaveLength(1);
  });

  test("a reserved name or bad input creates nothing", async () => {
    const email = newEmail();
    const ctx = await context("en");
    expect(await signUp(form(email, "ADMIN"), ctx)).toMatchObject({ error: { fieldErrors: { displayName: "reserved" } } });
    expect(await signUp({ ...form(email), password: "short" }, ctx)).toMatchObject({ error: { fieldErrors: { password: "too_short" } } });
    expect(await account(email)).toBeUndefined();
  });

  test("a newer link replaces the older one, and an expired link is refused", async () => {
    const email = newEmail();
    await register(email);
    const [first] = await mails(email);
    expect(await resend({ email })).toEqual(status("check_email"));
    expect(await mails(email)).toHaveLength(1); // within the same minute
    await aMinuteLater();
    await new Promise((resolve) => setTimeout(resolve, 1100)); // the service's own one second
    await resend({ email });
    const [second] = await mails(email, 2);
    expect(await confirm({ tokenHash: first.tokenHash })).toEqual(status("link_invalid"));
    await admin`update auth.users set confirmation_sent_at = now() - interval '24 hours 1 minute' where email = ${email}`;
    expect(await confirm({ tokenHash: second.tokenHash })).toEqual(status("link_invalid"));
    await admin`update auth.users set confirmation_sent_at = now() - interval '23 hours 59 minutes' where email = ${email}`;
    expect(await confirm({ tokenHash: second.tokenHash })).toEqual(status("confirmed"));
  });

  test("after 7 days an unconfirmed address is free again, and resending never extends that", async () => {
    const email = newEmail();
    await register(email);
    const { id } = await account(email);
    await age(email, "6 days 23 hours");
    await aMinuteLater();
    const { created_at } = await account(email);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await resend({ email });
    await mails(email, 2);
    expect((await account(email)).created_at).toEqual(created_at);
    expect(await register(email)).toEqual(USED);
    await age(email, "7 days");
    await aMinuteLater();
    await resend({ email });
    expect(await register(email)).toEqual(status("check_email"));
    expect((await account(email)).id).not.toBe(id);
    expect(await mails(email, 3)).toHaveLength(3);
  });

  test("resend answers the same for every address, and can't block an unused one", async () => {
    const [unused, confirmed] = [newEmail(), newEmail()];
    await register(confirmed);
    await confirm({ tokenHash: (await mails(confirmed))[0].tokenHash });
    for (let n = 0; n < 7; n++) expect(await resend({ email: unused })).toEqual(status("check_email"));
    expect(await resend({ email: confirmed })).toEqual(status("check_email"));
    expect(await mails(confirmed)).toHaveLength(1);
    expect(await register(unused)).toEqual(status("check_email"));
    expect(await account(unused)).toBeDefined();
  });

  test("resend does nothing that depends on the address before it answers", async () => {
    const email = newEmail();
    await register(email);
    await aMinuteLater();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    let task = async () => {};
    const attempts = async () => (await admin`select 1 from internal.auth_attempt`).length;
    const before = await attempts();
    await resendConfirmation({ email }, (later) => void (task = later));
    expect(await attempts()).toBe(before);
    expect(await mails(email)).toHaveLength(1);
    await task();
    expect(await mails(email, 2)).toHaveLength(2);
  });

  test("resend reports an outage, the same for every address", async () => {
    const service = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    await expect(resend({ email: newEmail() })).rejects.toMatchObject({ kind: "temporarily_unavailable" });
    service.mockRestore();
  });

  test("the eleventh sign-up from one source in an hour waits, and creates nothing", async () => {
    const ctx = await context("en");
    await admin`delete from internal.auth_attempt`;
    const { beginAttempt } = await import("@/modules/identity-access/data/attempts");
    for (let n = 0; n < 10; n++) await beginAttempt("sign_up", [ctx.source]);
    const email = newEmail();
    expect(await signUp(form(email), ctx)).toEqual(status("wait"));
    expect(await account(email)).toBeUndefined();
  });
});
