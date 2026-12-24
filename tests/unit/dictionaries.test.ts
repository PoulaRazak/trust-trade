import { describe, expect, test } from "vitest";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";

function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    leaves(child, path ? `${path}.${key}` : key),
  );
}

// A plural entry counts as one key: its categories differ by language.
const keyOf = (path: string) =>
  path.startsWith("plurals.") ? path.split(".").slice(0, 2).join(".") : path;

function placeholdersByKey(dictionary: unknown) {
  const result: Record<string, string[]> = {};
  for (const [path, text] of leaves(dictionary)) {
    const names = [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
    result[keyOf(path)] = [...new Set([...(result[keyOf(path)] ?? []), ...names])].sort();
  }
  return result;
}

describe("dictionaries", () => {
  test("both languages have the same keys and placeholders", () => {
    expect(placeholdersByKey(ar)).toEqual(placeholdersByKey(en));
  });

  test.each([
    ["ar", ar, ["few", "many", "one", "other", "two", "zero"]],
    ["en", en, ["one", "other"]],
  ])("%s plural entries have every category", (_lang, dictionary, categories) => {
    for (const entry of Object.values(dictionary.plurals)) {
      expect(Object.keys(entry).sort()).toEqual(categories);
    }
  });

  test.each([
    ["ar", ar],
    ["en", en],
  ])("%s has no empty strings and no HTML", (_lang, dictionary) => {
    for (const [path, text] of leaves(dictionary)) {
      expect(text.trim(), path).not.toBe("");
      expect(text, path).not.toMatch(/[<>]/);
    }
  });

  test("home copy is the Product Lead's wording", () => {
    expect(en.site).toEqual({
      name: "Trust Trade",
      description: "A clearer view of the trading groups landscape.",
      status: "Coming Soon",
    });
    expect(ar.site).toEqual({
      name: "Trust Trade",
      description: "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول.",
      status: "قريبًا",
    });
  });
});
