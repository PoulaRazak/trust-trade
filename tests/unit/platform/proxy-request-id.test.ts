// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, test } from "vitest";
import { proxy } from "../../../proxy";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const call = (path: string) =>
  proxy(
    new NextRequest(`http://localhost${path}`, { headers: { "x-request-id": "client-chosen" } }),
  );

// How NextResponse carries replaced request headers to the application.
const forwarded = (response: Response) =>
  response.headers.get("x-middleware-request-x-request-id");

describe("proxy request identifier", () => {
  test.each(["/ar", "/en/unknown", "/not-a-language-path/x"])(
    "forwards a fresh identifier for %s",
    async (path) => {
      const response = await call(path);
      expect(forwarded(response)).toMatch(UUID);
      expect(forwarded(await call(path))).not.toBe(forwarded(response));
    },
  );

  test("leaves redirects as they were", async () => {
    const response = await call("/");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toMatch(/\/(ar|en)$/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("vary")).toBe("Cookie");
  });
});
