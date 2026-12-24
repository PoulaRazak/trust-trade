import { expect, test } from "@playwright/test";

for (const [lang, description] of [
  ["ar", "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول."],
  ["en", "A clearer view of the trading groups landscape."],
]) {
  test(`/${lang} has a title and description in its language`, async ({ page }) => {
    await page.goto(`/${lang}`);
    await expect(page).toHaveTitle("Trust Trade");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  });
}
