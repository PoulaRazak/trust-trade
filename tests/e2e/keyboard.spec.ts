import { expect, test } from "@playwright/test";

// WebKit leaves links out of the Tab order unless a system setting is on (on macOS, Option+Tab
// overrides it; Playwright's build elsewhere cannot). Tab order there is a manual check.
const tabsToLinks = (browserName: string) =>
  browserName !== "webkit" || process.platform === "darwin";
const tabKey = (browserName: string) => (browserName === "webkit" ? "Alt+Tab" : "Tab");

for (const lang of ["ar", "en"]) {
  test(`/${lang}: skip link first, order follows reading direction, focus visible`, async ({
    page,
    browserName,
  }) => {
    test.skip(!tabsToLinks(browserName), "this WebKit build does not Tab to links");
    await page.goto(`/${lang}`);
    const header = page.getByRole("banner");
    const order = [
      page.locator('a[href="#main-content"]'),
      header.getByRole("link", { name: "Trust Trade" }),
      header.locator(`a[href="/${lang}/sign-in"]`),
      header.locator("a[hreflang]"),
    ];
    await expect(order[2]).toBeVisible(); // it replaces a placeholder
    for (const element of order) {
      await page.keyboard.press(tabKey(browserName));
      await expect(element).toBeFocused();
      await expect(element).toBeInViewport();
      await expect(element).not.toHaveCSS("outline-style", "none");
    }

    const boxes = await Promise.all(order.slice(1).map((element) => element.boundingBox()));
    const across = boxes.map((box) => (lang === "ar" ? -box!.x : box!.x));
    expect(across).toEqual([...across].sort((a, b) => a - b));
  });

  test(`/${lang}: the skip link moves focus to the main content`, async ({ page, browserName }) => {
    await page.goto(`/${lang}`);
    const skipLink = page.locator('a[href="#main-content"]');
    if (tabsToLinks(browserName)) await page.keyboard.press(tabKey(browserName));
    else await skipLink.focus();
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });
}
