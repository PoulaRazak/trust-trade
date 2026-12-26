import { expect, test, type Page } from "@playwright/test";

const notFound = {
  ar: { dir: "rtl", title: "الصفحة غير موجودة", home: "الانتقال إلى الصفحة الرئيسية" },
  en: { dir: "ltr", title: "Page not found", home: "Go to the home page" },
} as const;

async function expectNotFound(page: Page, lang: "ar" | "en") {
  const { dir, title, home } = notFound[lang];
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.locator("html")).toHaveAttribute("dir", dir);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByRole("link", { name: home })).toHaveAttribute("href", `/${lang}`);
}

for (const lang of ["ar", "en"] as const) {
  test(`/${lang}/does-not-exist is a translated 404`, async ({ page }) => {
    for (const path of [`/${lang}/does-not-exist`, `/${lang}/a/b`]) {
      const response = await page.goto(path);
      expect(response!.status()).toBe(404);
      await expectNotFound(page, lang);
    }
  });
}

for (const path of ["/fr", "/fr/x", "/about"]) {
  test(`${path} shows the Arabic not-found page`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "tt-lang", value: "en", url: baseURL! }]);
    const response = await page.goto(path);
    expect(response!.status()).toBe(404);
    await expectNotFound(page, "ar");
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}

for (const [from, to] of [
  ["ar", "en"],
  ["en", "ar"],
] as const) {
  test(`journey from ${from}: home, switch, unknown path`, async ({ page }) => {
    await page.goto(`/${from}`);
    await expect(page.locator("html")).toHaveAttribute("lang", from);
    await page.locator("a[hreflang]:visible").click();
    await expect(page.locator("html")).toHaveAttribute("lang", to);
    await expect(page.locator("html")).toHaveAttribute("dir", notFound[to].dir);
    await page.goto(`/${to}/does-not-exist`);
    await expectNotFound(page, to);
  });
}
