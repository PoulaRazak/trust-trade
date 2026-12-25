import type { Page } from "@playwright/test";
import {
  allowNextEmail, confirmPath, expect, expectAccessible, fillSignIn, header, LANGS, newEmail, PASSWORD, readyAccount,
  test, texts, type Lang,
} from "./helpers";

async function fillSignUp(page: Page, lang: Lang, email: string, name = "Sara سارة", password = PASSWORD) {
  const { fields, signUp } = texts[lang].account;
  await page.getByLabel(fields.displayName).fill(name);
  await page.getByLabel(fields.email).fill(email);
  await page.getByLabel(fields.password).fill(password);
  await page.getByRole("button", { name: signUp.submit }).click();
}

for (const lang of LANGS) {
  const { account } = texts[lang];

  for (const javaScriptEnabled of [true, false]) {
    test.describe(`${lang}, JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
      test.use({ javaScriptEnabled });

      test("sign up, confirm in another browser, sign in", async ({ page, browser, extraHTTPHeaders, baseURL }) => {
        const email = newEmail();
        await page.goto(`/${lang}/sign-up`);
        await fillSignUp(page, lang, email);
        await expect(page.getByRole("heading", { name: account.signUp.sentTitle })).toBeVisible();
        await expect(page.getByRole("main")).toContainText(email);

        const path = await confirmPath(email);
        expect(path).toMatch(new RegExp(`^/${lang}/confirm-email\\?token_hash=`));
        const other = await browser.newContext({ javaScriptEnabled, extraHTTPHeaders, baseURL });
        const second = await other.newPage();
        // Opening the link twice does not use it up: only the button does.
        for (let visit = 0; visit < 2; visit++) {
          const response = await second.goto(path);
          expect(response!.headers()["referrer-policy"]).toBe("strict-origin");
        }
        await second.getByRole("button", { name: account.confirm.submit }).click();
        await expect(second.getByText(account.signIn.confirmed)).toBeVisible();
        await fillSignIn(second, lang, email);
        await expect(second).toHaveURL(new RegExp(`/${lang}$`));

        await second.goto(path);
        await second.getByRole("button", { name: account.confirm.submit }).click();
        await expect(second.getByRole("heading", { name: account.confirm.invalidTitle })).toBeVisible();
        await other.close();
      });

      test("after an error the name and email stay and the password does not", async ({ page }) => {
        await page.goto(`/${lang}/sign-up`);
        await fillSignUp(page, lang, "not-an-address", "Omar", "pw-7-ch");
        await expect(page.getByRole("link", { name: account.fieldErrors.email.invalidFormat })).toBeVisible();
        await expect(page.getByLabel(account.fields.displayName)).toHaveValue("Omar");
        await expect(page.getByLabel(account.fields.email)).toHaveValue("not-an-address");
        await expect(page.getByLabel(account.fields.password)).toHaveValue("");
        await expect(page.getByLabel(account.fields.password)).toHaveAttribute("aria-invalid", "true");
        expect(await page.content()).not.toContain("pw-7-ch");
      });
    });
  }

  test(`${lang}: the summary takes the focus and its links lead to the fields`, async ({ page }) => {
    await page.goto(`/${lang}/sign-up`);
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.getByRole("button", { name: account.signUp.submit }).click();
      const summary = page.getByRole("main").getByRole("alert");
      await expect(summary).toBeFocused();
      await summary.getByRole("link", { name: account.fieldErrors.email.required }).click();
      await expect(page.getByLabel(account.fields.email)).toBeFocused();
    }
    await expectAccessible(page);
  });

  test(`${lang}: a used address and an official name are refused`, async ({ page }) => {
    const email = await readyAccount();
    await page.goto(`/${lang}/sign-up`);
    await fillSignUp(page, lang, email);
    await expect(page.getByRole("link", { name: account.fieldErrors.email.alreadyUsed })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: account.resend.title })).toBeVisible();
    await fillSignUp(page, lang, newEmail(), lang === "ar" ? "الإدارة" : "Admin");
    await expect(page.getByRole("link", { name: account.fieldErrors.displayName.reserved })).toBeVisible();
  });

  test(`${lang}: resend gives one answer for every address`, async ({ page }) => {
    await page.goto(`/${lang}/resend-confirmation`);
    await expectAccessible(page);
    await page.getByLabel(account.fields.email).fill(newEmail());
    await page.getByRole("button", { name: account.resend.submit }).click();
    await expect(page.getByText(account.resend.sentBody)).toBeVisible();
    await expectAccessible(page);
  });

  test(`${lang}: resend sends a new email that works`, async ({ page }) => {
    const email = newEmail();
    await page.goto(`/${lang}/sign-up`);
    await fillSignUp(page, lang, email);
    await expect(page.getByRole("heading", { name: account.signUp.sentTitle })).toBeVisible();
    const first = await confirmPath(email);
    await allowNextEmail(email);
    await page.goto(`/${lang}/resend-confirmation`);
    await page.getByLabel(account.fields.email).fill(email);
    await page.getByRole("button", { name: account.resend.submit }).click();
    await expect(page.getByText(account.resend.sentBody)).toBeVisible();
    await expect.poll(() => confirmPath(email)).not.toBe(first);
    await page.goto(await confirmPath(email));
    await page.getByRole("button", { name: account.confirm.submit }).click();
    await expect(page.getByText(account.signIn.confirmed)).toBeVisible();
  });

  test(`${lang}: every account page is accessible, titled and not for search engines`, async ({ page }) => {
    for (const [path, title] of [
      ["sign-up", account.signUp.title],
      ["resend-confirmation", account.resend.title],
      ["confirm-email?token_hash=abc", account.confirm.title],
      ["sign-in", account.signIn.title],
      ["sign-in?confirmed=1", account.signIn.title],
    ]) {
      await page.goto(`/${lang}/${path}`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page).toHaveTitle(new RegExp(title));
      await expect(header(page).getByRole("link", { name: account.nav.signIn })).toBeVisible();
      await expectAccessible(page);
    }
  });
}
