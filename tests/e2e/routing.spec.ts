import { expect, test, type APIRequestContext } from "@playwright/test";

const get = (request: APIRequestContext, path: string, headers: Record<string, string> = {}) =>
  request.get(path, { headers, maxRedirects: 0 });

test("/ redirects to Arabic by default and ignores Accept-Language", async ({ request }) => {
  const response = await get(request, "/", { "accept-language": "en" });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/ar$/);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers().vary).toContain("Cookie");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});

test("/ follows a valid cookie, ignores an invalid one and keeps the query", async ({
  request,
}) => {
  const english = await get(request, "/?a=1", { cookie: "tt-lang=en" });
  expect(english.headers().location).toMatch(/\/en\?a=1$/);
  const invalid = await get(request, "/", { cookie: "tt-lang=xx" });
  expect(invalid.headers().location).toMatch(/\/ar$/);
});

test("an explicit prefix wins and leaves the cookie unchanged", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "tt-lang", value: "ar", url: baseURL! }]);
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect((await context.cookies()).find((c) => c.name === "tt-lang")?.value).toBe("ar");
});

test("switching language is remembered", async ({ page, context }) => {
  await page.goto("/ar?from=test");
  // The query is added to the link after hydration.
  const link = page.getByRole("link", { name: "English" });
  await expect(link).toHaveAttribute("href", "/en?from=test");
  await link.click();
  await expect(page).toHaveURL(/\/en\?from=test$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  expect((await context.cookies()).find((c) => c.name === "tt-lang")?.value).toBe("en");
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
});

for (const path of ["/fr", "/fr/x", "/about", "/unsupported-route"]) {
  test(`${path} returns 404 whatever the cookie`, async ({ request }) => {
    for (const cookie of ["tt-lang=en", "tt-lang=ar", ""]) {
      const response = await get(request, path, cookie ? { cookie } : {});
      expect(response.status()).toBe(404);
    }
  });
}

test("file requests bypass the proxy", async ({ request }) => {
  const missing = await get(request, "/missing.txt");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["x-middleware-rewrite"]).toBeUndefined();
  expect((await get(request, "/favicon.ico")).status()).toBe(200);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the switcher link still navigates", async ({ page }) => {
    await page.goto("/ar");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
