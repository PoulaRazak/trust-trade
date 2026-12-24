import { describe, expect, test } from "vitest";
import { formatMessage, pluralCategory, pluralMessage } from "@/i18n/format";

describe("formatMessage", () => {
  test("replaces placeholders", () => {
    expect(formatMessage("{name} has {count}", { name: "A", count: 2 })).toBe("A has 2");
  });

  test("throws on a missing value", () => {
    expect(() => formatMessage("{count} items", {})).toThrow("count");
  });
});

describe("plurals", () => {
  test.each([
    [0, "zero", "other"],
    [1, "one", "one"],
    [2, "two", "other"],
    [3, "few", "other"],
    [11, "many", "other"],
    [100, "other", "other"],
  ])("%i is %s in ar and %s in en", (count, arabic, english) => {
    expect(pluralCategory("ar", count)).toBe(arabic);
    expect(pluralCategory("en", count)).toBe(english);
  });

  test("picks the entry for the category and fills the count", () => {
    const entry = { one: "{count} item", other: "{count} items" };
    expect(pluralMessage("en", entry, 1)).toBe("1 item");
    expect(pluralMessage("en", entry, 5)).toBe("5 items");
  });
});
