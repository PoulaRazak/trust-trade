import {
  expect, expectAccessible, fillSignIn, header, LANGS, newEmail, readyAccount, signIn, test, texts,
} from "./helpers";

for (const lang of LANGS) {
  const { account } = texts[lang];
  const { nav } = account;

  test(`${lang}: sign in, stay signed in, sign out from the home page`, async ({ page, context }) => {
    const email = await readyAccount();
    await signIn(page, lang, email);
    for (const path of ["/ar", "/en", `/${lang}`]) {
      await page.goto(path);
      const names = texts[path.slice(1) as "ar" | "en"].account.nav;
      await expect(header(page).getByRole("button", { name: names.signOut })).toBeVisible();
      await expect(header(page).getByRole("link", { name: names.account })).toBeVisible();
    }
    // The widest header, on the narrowest screen.
    await page.setViewportSize({ width: 320, height: 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.cookie)).not.toContain("tt-session");
    const cookie = (await context.cookies()).find(({ name }) => name.startsWith("tt-session"))!;
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });

    await header(page).getByRole("button", { name: nav.signOut }).click();
    await expect(header(page).getByRole("link", { name: nav.signIn })).toBeVisible();
    expect((await context.cookies()).filter(({ name }) => name.startsWith("tt-session"))).toEqual([]);
  });

  test(`${lang}: a wrong password and an unknown address look the same`, async ({ page }) => {
    const seen: string[] = [];
    for (const email of [await readyAccount(), newEmail()]) {
      await page.goto(`/${lang}/sign-in`);
      await fillSignIn(page, lang, email, "not the password");
      const alert = page.getByRole("main").getByRole("alert");
      await expect(alert).toBeFocused();
      seen.push(await page.getByRole("main").innerText());
      await expect(page.getByLabel(account.fields.email)).toHaveValue(email);
      await expect(page.getByLabel(account.fields.password)).toHaveValue("");
    }
    expect(seen[0]).toContain(account.signIn.rejectedBody);
    expect(seen[1]).toBe(seen[0]);
    await expectAccessible(page);
  });

  test(`${lang}: the wait message appears after five failures`, async ({ page }) => {
    const email = newEmail();
    await page.goto(`/${lang}/sign-in`);
    for (let attempt = 0; attempt < 5; attempt++) {
      const answered = page.waitForResponse((response) => response.request().method() === "POST");
      await fillSignIn(page, lang, email, "not the password");
      await answered;
      await expect(page.getByLabel(account.fields.password)).toHaveValue("");
    }
    await fillSignIn(page, lang, email, "not the password");
    await expect(page.getByRole("heading", { name: account.wait.title })).toBeVisible();
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test(`${lang}: sign in works`, async ({ page }) => {
      await signIn(page, lang, await readyAccount());
      await page.goto(`/${lang}/account`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(account.own.title);
    });
  });
}
