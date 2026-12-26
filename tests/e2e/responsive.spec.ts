import { expect, test } from "@playwright/test";

for (const width of [320, 375, 768, 1024, 1440, 1920]) {
  for (const path of ["/ar", "/en", "/ar/does-not-exist", "/fr"]) {
    test(`${path} has no overflow or overlap at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      // Retried: the switcher link is replaced once when the page hydrates.
      await expect(async () => {
        const links = await page.getByRole("banner").getByRole("link").all();
        const boxes = await Promise.all(links.map((link) => link.boundingBox()));
        expect(boxes).toHaveLength(path === "/fr" ? 0 : 3); // name, account, language
        const overlaps = boxes.flatMap((a, index) =>
          boxes
            .slice(index + 1)
            .filter(
              (b) =>
                a!.x < b!.x + b!.width &&
                b!.x < a!.x + a!.width &&
                a!.y < b!.y + b!.height &&
                b!.y < a!.y + a!.height,
            ),
        );
        expect(overlaps).toEqual([]);
      }).toPass();
    });
  }
}
