import { describe, expect, test } from "vitest";
import { formatCurrency, formatDate, formatNumber, formatPercent } from "@/i18n/format";

const ARABIC_INDIC = /[٠-٩۰-۹]/;
const date = new Date(Date.UTC(2026, 2, 15));

describe.each(["ar", "en"] as const)("formatting in %s", (lang) => {
  test("uses Western digits", () => {
    const outputs = [
      formatNumber(lang, 1234567.5),
      formatPercent(lang, 0.256),
      formatCurrency(lang, 99.5, "USD"),
      formatDate(lang, date),
    ];
    for (const output of outputs) {
      expect(output).toMatch(/[0-9]/);
      expect(output).not.toMatch(ARABIC_INDIC);
    }
  });

  test("uses the Gregorian calendar", () => {
    expect(formatDate(lang, date, { year: "numeric", timeZone: "UTC" })).toContain("2026");
  });

  test("requires a currency code", () => {
    expect(() => formatCurrency(lang, 1, "")).toThrow();
  });
});

test("English number and percent output", () => {
  expect(formatNumber("en", 1234567.5)).toBe("1,234,567.5");
  expect(formatPercent("en", 0.256)).toBe("25.6%");
});
