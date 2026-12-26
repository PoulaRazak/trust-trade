import type { Page } from "@playwright/test";
import {
  expect, expectAccessible, fillSignIn, header, LANGS, newEmail, noticePath, PASSWORD, readyAccount, resetPath,
  signIn, test, texts, type Lang,
} from "./helpers";

const NEW = "another horse كلمة";

async function ask(page: Page, lang: Lang, email: string) {
  const { fields, forgot } = texts[lang].account;
  await page.goto(`/${lang}/forgot-password`);
  await page.getByLabel(fields.email).fill(email);
  await page.getByRole("button", { name: forgot.submit }).click();
  await expect(page.getByText(forgot.sentBody)).toBeVisible();
}
async function save(page: Page, lang: Lang, password: string) {
  const { reset } = texts[lang].account;
  await page.getByLabel(reset.newPassword).fill(password);
  await page.getByRole("button", { name: reset.submit }).click();
}

for (const lang of LANGS) {
  const { account } = texts[lang];

  for (const javaScriptEnabled of [true, false]) {
    test.describe(`${lang}, JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
      test.use({ javaScriptEnabled });

      test("ask from the sign-in page, set a password in another browser, sign in", async ({
        page, browser, extraHTTPHeaders, baseURL,
      }) => {
        // The saved language is the other one: the email follows the page.
        const email = await readyAccount("Sara", lang === "ar" ? "en" : "ar");
        await page.goto(`/${lang}/sign-in`);
        await page.getByRole("link", { name: account.forgot.link }).click();
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(account.forgot.title);
        await ask(page, lang, email);

        const path = await resetPath(email);
        expect(path).toMatch(new RegExp(`^/${lang}/reset-password\\?token_hash=`));
        const other = await browser.newContext({ javaScriptEnabled, extraHTTPHeaders, baseURL });
        const second = await other.newPage();
        for (let visit = 0; visit < 2; visit++) {
          const response = await second.goto(path);
          expect(response!.headers()["referrer-policy"]).toBe("strict-origin");
        }
        await expect(second.getByRole("main")).not.toContainText(email);

        // A refused password keeps the link alive and is not sent back.
        await save(second, lang, PASSWORD);
        await expect(second.getByRole("link", { name: account.fieldErrors.password.sameAsCurrent })).toBeVisible();
        await expect(second.getByLabel(account.reset.newPassword)).toHaveValue("");
        expect(await second.content()).not.toContain(PASSWORD);

        await save(second, lang, NEW);
        await expect(second.getByRole("heading", { name: account.reset.changedTitle })).toBeVisible();
        await second.getByRole("main").getByRole("link", { name: account.signIn.title }).click();
        await fillSignIn(second, lang, email, NEW);
        await expect(second).toHaveURL(new RegExp(`/${lang}$`));

        await second.goto(path);
        await expect(second.getByRole("heading", { name: account.confirm.invalidTitle })).toBeVisible();
        await expect(second.getByRole("link", { name: account.reset.askAgain })).toBeVisible();
        await other.close();
      });
    });
  }

  test(`${lang}: both signed-in browsers must sign in again, and the owner is told`, async ({
    page, browser, extraHTTPHeaders, baseURL,
  }) => {
    const email = await readyAccount("Sara", lang);
    const other = await browser.newContext({ extraHTTPHeaders, baseURL });
    const second = await other.newPage();
    for (const one of [page, second]) await signIn(one, lang, email);
    // A signed-in person may ask too, and is not sent away.
    await ask(page, lang, email);
    await page.goto(await resetPath(email));
    await save(page, lang, NEW);
    await expect(page.getByRole("heading", { name: account.reset.changedTitle })).toBeVisible();
    for (const one of [page, second]) {
      await one.goto(`/${lang}/account`);
      await expect(one).toHaveURL(/sign-in\?next=/);
      await expect(one.getByRole("main")).not.toContainText(email);
    }
    expect(await noticePath(email)).toBe(`/${lang}/forgot-password`);
    await other.close();
  });

  test(`${lang}: a stranger sees the same page for a known and an unknown address`, async ({ page }) => {
    const seen = [];
    for (const email of [await readyAccount(), newEmail()]) {
      await ask(page, lang, email);
      seen.push(await page.getByRole("main").innerHTML());
    }
    expect(seen[0]).toBe(seen[1]);
  });

  test(`${lang}: the reset pages are accessible, titled and not for search engines, in every state`, async ({ page }) => {
    const check = async (title: string) => {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page).toHaveTitle(new RegExp(title.replace("?", "\\?")));
      await expect(header(page).getByRole("link", { name: account.nav.signIn })).toBeVisible();
      await expectAccessible(page);
    };
    await page.goto(`/${lang}/forgot-password`);
    await check(account.forgot.title);
    await page.getByRole("button", { name: account.forgot.submit }).click();
    await expect(page.getByRole("main").getByRole("alert")).toBeFocused();
    await check(account.forgot.title);
    const email = await readyAccount("Sara", lang);
    await ask(page, lang, email);
    await check(account.forgot.title);

    await page.goto(`/${lang}/reset-password?token_hash=abc`);
    await expect(page.getByRole("heading", { name: account.confirm.invalidTitle })).toBeVisible();
    await check(account.reset.title);
    await page.goto(await resetPath(email));
    await check(account.reset.title);
    await save(page, lang, "short");
    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert).toBeFocused();
    await alert.getByRole("link", { name: account.fieldErrors.password.tooShort }).click();
    await expect(page.getByLabel(account.reset.newPassword)).toBeFocused();
    await check(account.reset.title);
    await save(page, lang, NEW);
    await expect(page.getByRole("heading", { name: account.reset.changedTitle })).toBeVisible();
    await check(account.reset.title);
  });
}
