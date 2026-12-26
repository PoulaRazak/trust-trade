import { createHmac, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";

export { expect };
export type Lang = "ar" | "en";
export const LANGS = ["ar", "en"] as const;
export const texts = { ar, en };
export const PASSWORD = "correct horse كلمة";
export const OUTAGE = "http://localhost:3101";

/** Every test comes from its own address. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-test-source": randomUUID() }),
});

function local(name: string) {
  const url = process.env[name] ?? "";
  if (!URL.canParse(url) || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
    throw new Error("Account tests run against the local stack only: npm run test:e2e:accounts");
  }
  return url;
}

export const newEmail = () =>
  `${process.env.ACCOUNT_TESTS_RUN}-${randomUUID().slice(0, 8)}@example.test`;

/** The confirmation link's path, as the person would open it. */
export async function confirmPath(email: string): Promise<string> {
  const inbox = local("ACCOUNT_TESTS_INBOX");
  let path = "";
  await expect(async () => {
    const query = encodeURIComponent(`to:"${email}"`);
    const { messages } = await (await fetch(`${inbox}/api/v1/search?query=${query}`)).json();
    const mail = await (await fetch(`${inbox}/api/v1/message/${messages[0].ID}`)).json();
    const link = new URL(mail.HTML.match(/href="([^"]+)"/)[1]);
    path = link.pathname + link.search;
  }).toPass({ timeout: 10_000 });
  return path;
}

/** Moves the last email a minute back, so the one-a-minute limits allow the next. */
export async function allowNextEmail(email: string) {
  const sql = postgres(local("DATABASE_URL"), { max: 1 });
  const key = createHmac("sha256", process.env.ATTEMPT_HASH_KEY!)
    .update(JSON.stringify(["confirmation_email", email]))
    .digest();
  await sql`update internal.auth_attempt set attempted_at = attempted_at - interval '61 seconds'
    where key_hash = ${key}`;
  await sql`update auth.users set confirmation_sent_at = confirmation_sent_at - interval '61 seconds'
    where email = ${email}`;
  await sql.end();
}

/** A confirmed account, made without the pages under test. */
export async function readyAccount(displayName = "Sara", language: Lang = "en") {
  const { auth } = createClient(
    local("SUPABASE_URL"),
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const email = newEmail();
  const data = { display_name: displayName, language };
  const created = await auth.signUp({ email, password: PASSWORD, options: { data } });
  expect(created.error).toBeNull();
  const token = new URLSearchParams((await confirmPath(email)).split("?")[1]).get("token_hash")!;
  const confirmed = await auth.verifyOtp({ type: "email", token_hash: token });
  expect(confirmed.error).toBeNull();
  return email;
}

export async function fillSignIn(page: Page, lang: Lang, email: string, password = PASSWORD) {
  const { fields, signIn } = texts[lang].account;
  await page.getByLabel(fields.email).fill(email);
  await page.getByLabel(fields.password).fill(password);
  await page.getByRole("main").getByRole("button", { name: signIn.submit }).click();
}

export async function signIn(page: Page, lang: Lang, email: string) {
  await page.goto(`/${lang}/sign-in`);
  await fillSignIn(page, lang, email);
  await expect(page).toHaveURL(new RegExp(`/${lang}$`));
}

export const header = (page: Page) => page.getByRole("banner");

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
}
