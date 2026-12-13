import { expect, test } from "@playwright/test";

const pages = [
  {
    lang: "ar",
    dir: "rtl",
    description: "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول.",
    status: "قريبًا",
  },
  {
    lang: "en",
    dir: "ltr",
    description: "A clearer view of the trading groups landscape.",
    status: "Coming Soon",
  },
];

for (const { lang, dir, description, status } of pages) {
  test(`/${lang} declares its language and shows only the neutral home content`, async ({
    page,
  }) => {
    await page.goto(`/${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByRole("heading")).toHaveText(["Trust Trade"]);
    await expect(page.getByRole("main").locator("p")).toHaveText([description, status]);
    await expect(page.getByRole("main").locator("a, button")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/Next\.js|Vercel|Get started/i);
  });
}
