import {
  expect, expectAccessible, fillSignIn, header, LANGS, readyAccount, signIn, test, texts,
} from "./helpers";

for (const lang of LANGS) {
  const { account } = texts[lang];

  for (const javaScriptEnabled of [true, false]) {
    test.describe(`${lang}, JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
      test.use({ javaScriptEnabled });

      test("a visitor signs in, returns to the account page and signs out there", async ({ page }) => {
        const email = await readyAccount();
        await page.goto(`/${lang}/account`);
        await expect(page).toHaveURL(new RegExp(`/${lang}/sign-in\\?next=/${lang}/account$`));
        await fillSignIn(page, lang, email);
        await expect(page).toHaveURL(new RegExp(`/${lang}/account$`));
        await expect(page.getByRole("main")).toContainText(email);
        await page.getByRole("main").getByRole("button", { name: account.nav.signOut }).click();
        await expect(page).toHaveURL(new RegExp(`/${lang}$`));
        await page.goto(`/${lang}/account`);
        await expect(page).toHaveURL(/sign-in\?next=/);
      });
    });
  }

  test(`${lang}: a signed-in person is sent away from the forms`, async ({ page }) => {
    await signIn(page, lang, await readyAccount());
    for (const path of ["sign-in", "sign-up", "resend-confirmation"]) {
      await page.goto(`/${lang}/${path}`);
      await expect(page).toHaveURL(new RegExp(`/${lang}/account$`));
    }
  });

  test(`${lang}: a failed sign-out is reported`, async ({ page }) => {
    await signIn(page, lang, await readyAccount());
    await page.goto(`/${lang}/account?sign_out=failed`);
    const alert = page.getByRole("main").getByRole("alert");
    await expect(alert).toContainText(account.own.signOutFailedBody);
    await expect(alert).toBeFocused();
    await expectAccessible(page);
  });

  test(`${lang}: after sign-out, Back and reload show no account data`, async ({ page }) => {
    const email = await readyAccount();
    await signIn(page, lang, email);
    await page.goto(`/${lang}/account`);
    await expect(page.getByRole("main")).toContainText(email);
    await header(page).getByRole("button", { name: account.nav.signOut }).click();
    await expect(header(page).getByRole("link", { name: account.nav.signIn })).toBeVisible();
    await page.goBack();
    await page.reload();
    await expect(page).toHaveURL(/sign-in\?next=/);
    await expect(page.getByRole("main")).not.toContainText(email);
  });
}

test("an outside return address is ignored, also when the form is changed", async ({ page }) => {
  const email = await readyAccount();
  await page.goto(`/en/sign-in?next=${encodeURIComponent("https://example.com")}`);
  await expect(page.locator('input[name="next"]')).toHaveCount(0);
  await page.goto("/en/sign-in?next=/en/account");
  await page.locator('input[name="next"]').evaluate((input: HTMLInputElement) => {
    input.value = "//example.com";
  });
  await fillSignIn(page, "en", email);
  await expect(page).toHaveURL(/localhost:\d+\/en$/);
});

test("a direct request without a session gets no account data", async ({ request }) => {
  const response = await request.get("/en/account");
  const body = await response.text();
  expect(body).not.toContain(texts.en.account.own.createdAt);
  expect(body).toContain("/en/sign-in?next=/en/account");
  const forged = await request.get("/en/account", { headers: { cookie: "tt-session=base64-e30" } });
  expect(await forged.text()).not.toContain(texts.en.account.own.createdAt);
});
