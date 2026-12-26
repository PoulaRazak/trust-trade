// @vitest-environment node
import { describe, expect, test } from "vitest";
import { safeReturnPath } from "@/modules/identity-access/application/return-path";

describe("return path", () => {
  test.each(["/ar", "/en", "/ar/account", "/en/account?tab=1#top", "/en/%D8%B3"])("keeps %s", (path) =>
    expect(safeReturnPath(path)).toBe(path));

  test.each([
    "https://example.com", "//example.com", "/\\example.com", "/en\\..\\x", "\\\\example.com", "/en/../../x",
    "/en/..//example.com", "javascript:alert(1)", "/fr/account", "/english", "/", "", "en/account", " /en",
    "/en/\naccount", "/en/\t/example.com", "/@example.com", "http:/en/x", `/en/${"a".repeat(500)}`, null, undefined, ["/en"],
  ])("ignores %j", (path) => expect(safeReturnPath(path)).toBeNull());
});
