import {
  expect, fillSignIn, header, LANGS, newEmail, OUTAGE, PASSWORD, readyAccount, resetPath,
  signIn, test, texts,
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

  test(`${lang}: a reset says the service is unavailable, and the link still works later`, async ({ page }) => {
    const { forgot, reset } = account;
    const alert = page.getByRole("main").getByRole("alert");
    const email = await readyAccount();
    const ask = async (origin: string) => {
      await page.goto(`${origin}/${lang}/forgot-password`);
      await page.getByLabel(account.fields.email).fill(email);
      await page.getByRole("button", { name: forgot.submit }).click();
    };
    await ask(OUTAGE);
    await expect(alert).toContainText(errors.temporarilyUnavailable);
    // Not counted, so asking again at once works.
    await ask("");
    await expect(page.getByText(forgot.sentBody)).toBeVisible();

    const path = await resetPath(email);
    const save = async (origin: string) => {
      await page.goto(origin + path);
      await page.getByLabel(reset.newPassword).fill("another horse");
      await page.getByRole("button", { name: reset.submit }).click();
    };
    await save(OUTAGE);
    await expect(alert).toContainText(errors.temporarilyUnavailable);
    await save("");
    await expect(page.getByRole("heading", { name: reset.changedTitle })).toBeVisible();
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
