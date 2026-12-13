import { describe, expect, test } from "vitest";
import { RESERVED_NOT_FOUND_PATH } from "@/i18n/config";
import { resolveRoute } from "@/i18n/resolve";

describe("resolveRoute", () => {
  test.each([
    ["ar", "/ar"],
    ["en", "/en"],
    ["xx", "/ar"],
    ["", "/ar"],
    [undefined, "/ar"],
  ])("/ with cookie %s redirects to %s", (cookie, to) => {
    expect(resolveRoute("/", cookie)).toEqual({ kind: "redirect", to });
  });

  test.each(["/ar", "/en", "/ar/x", "/en/x"])("%s passes whatever the cookie", (path) => {
    for (const cookie of ["ar", "en", "xx", undefined]) {
      expect(resolveRoute(path, cookie)).toEqual({ kind: "pass" });
    }
  });

  test.each(["/fr", "/fr/x", "/about", "/arx", "/en-US/x", "/AR", RESERVED_NOT_FOUND_PATH])(
    "%s is not found",
    (path) => {
      expect(resolveRoute(path, "en")).toEqual({ kind: "notFound" });
    },
  );

  test("the reserved path does not start with a language", () => {
    expect(["ar", "en"]).not.toContain(RESERVED_NOT_FOUND_PATH.split("/")[1]);
  });
});
