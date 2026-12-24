import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("next/root-params", () => ({ lang: async () => "en" }));

const base = { site: { name: "Trust Trade" }, states: { loading: "" } };

async function load(en: object, ar: object) {
  vi.resetModules();
  vi.doMock("@/i18n/dictionaries/en.json", () => ({ default: en }));
  vi.doMock("@/i18n/dictionaries/ar.json", () => ({ default: ar }));
  return import("@/i18n/dictionaries");
}

describe("runtime fallback", () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  beforeEach(() => log.mockClear());

  test("a missing or empty entry uses the Arabic text", async () => {
    for (const states of [{}, { loading: "" }]) {
      const { loadDictionary } = await load(
        { ...base, states },
        { ...base, states: { loading: "جارٍ" } },
      );
      expect((await loadDictionary("en")).states.loading).toBe("جارٍ");
    }
  });

  test("uses English when Arabic is missing too", async () => {
    const { loadDictionary } = await load({ ...base, states: { loading: "Loading" } }, base);
    expect((await loadDictionary("ar")).states.loading).toBe("Loading");
  });

  test("uses the product name when both are missing", async () => {
    const { loadDictionary } = await load(base, base);
    expect((await loadDictionary("en")).states.loading).toBe("Trust Trade");
  });

  test("logs a gap once, with only the language and key path", async () => {
    const { loadDictionary } = await load(base, base);
    await loadDictionary("en");
    await loadDictionary("en");
    expect(log.mock.calls).toEqual([["[i18n] missing entry en states.loading"]]);
  });

  test("leaves a complete dictionary untouched", async () => {
    const en = { site: { name: "Trust Trade" }, plurals: { items: { one: "1", other: "n" } } };
    const ar = {
      site: { name: "Trust Trade" },
      plurals: { items: { zero: "0", one: "1", two: "2", few: "f", many: "m", other: "o" } },
    };
    const { loadDictionary } = await load(en, ar);
    expect(await loadDictionary("en")).toEqual(en);
    expect(await loadDictionary("ar")).toEqual(ar);
    expect(log).not.toHaveBeenCalled();
  });
});
