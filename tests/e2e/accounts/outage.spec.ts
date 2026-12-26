import {
  expect, fillSignIn, header, LANGS, newEmail, OUTAGE, PASSWORD, readyAccount, signIn, test, texts,
} from "./helpers";

// OUTAGE is the same site with a sign-in service that can't be reached. Browsers share
// cookies between ports, so a session from the working site is sent to it too.
for (const lang of LANGS) {
  const { account, errors, site } = texts[lang];

  test(`${lang}: forms say the service is unavailable and report nothing as done`, async ({ page }) => {
    await page.goto(`${OUTAGE}/${lang}/sign-in`);
    await fillSignIn(page, lang, newEmail());
    await expect(page.getByRole("main").getByRole("alert")).toContainText(errors.temporarilyUnavailable);

    await page.goto(`${OUTAGE}/${lang}/sign-up`);
    await page.getByLabel(account.fields.displayName).fill("Sara");
    await page.getByLabel(account.fields.email).fill(newEmail());
    await page.getByLabel(account.fields.password).fill(PASSWORD);
    await page.getByRole("button", { name: account.signUp.submit }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(errors.temporarilyUnavailable);
  });

  test(`${lang}: resend says the service is unavailable`, async ({ page }) => {
    await page.goto(`${OUTAGE}/${lang}/resend-confirmation`);
    await page.getByLabel(account.fields.email).fill(newEmail());
    await page.getByRole("button", { name: account.resend.submit }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(errors.temporarilyUnavailable);
  });

  test(`${lang}: the account page shows no data, and the session survives`, async ({ page }) => {
    const email = await readyAccount();
    await signIn(page, lang, email);
    await page.goto(`${OUTAGE}/${lang}/account`);
    await expect(page.getByRole("main")).toContainText(errors.temporarilyUnavailable);
    await expect(page.getByRole("main")).not.toContainText(email);

    await page.goto(`${OUTAGE}/${lang}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(site.name);
    await page.goto(`/${lang}/account`);
    await expect(page.getByRole("main")).toContainText(email);
    await expect(header(page).getByRole("button", { name: account.nav.signOut })).toBeVisible();
  });
}
