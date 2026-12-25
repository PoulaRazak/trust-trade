import { expect, expectAccessible, LANGS, readyAccount, signIn, test, texts } from "./helpers";
import { formatDate } from "@/i18n/format";

for (const lang of LANGS) {
  test(`${lang}: two people each see only their own account`, async ({ page, browser, baseURL }) => {
    const { own } = texts[lang].account;
    const names = ["<b>Sara</b> سارة", "Omar"];
    const emails = [await readyAccount(names[0], lang), await readyAccount(names[1], lang)];
    const other = await browser.newContext({ baseURL });
    const pages = [page, await other.newPage()];
    for (const [index, current] of pages.entries()) {
      await signIn(current, lang, emails[index]);
      await current.goto(`/${lang}/account`);
    }
    const today = formatDate(lang, new Date(), { dateStyle: "long" });
    for (const [index, current] of pages.entries()) {
      const main = current.getByRole("main");
      await expect(main).toContainText(names[index]);
      await expect(main).toContainText(emails[index]);
      await expect(main).toContainText(own.emailConfirmed);
      await expect(main).toContainText(today);
      await expect(main).not.toContainText(emails[1 - index]);
      await expect(main.locator("b")).toHaveCount(0);
      await expectAccessible(current);
    }
    await other.close();
  });
}
