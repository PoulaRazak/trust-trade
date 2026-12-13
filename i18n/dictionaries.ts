// Server only: importing `next/root-params` fails the build in a Client Component.
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "./config";
import type en from "./dictionaries/en.json";

export type Dictionary = typeof en;

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((module) => module.default),
  // Typed as `Dictionary`, so a key missing from Arabic fails the build.
  ar: () => import("./dictionaries/ar.json").then((module) => module.default),
};

type Tree = { [key: string]: string | Tree };

const reported = new Set<string>();

const at = (source: unknown, path: string[]) =>
  path.reduce<unknown>((node, key) => (node as Tree | undefined)?.[key], source);

const filled = (value: unknown): value is string => typeof value === "string" && value !== "";

/** Every key found in any source. A plural entry needs only this language's categories. */
function keysAt(sources: unknown[], path: string[], locale: Locale): string[] {
  if (path.length === 2 && path[0] === "plurals") {
    return new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
  }
  return [...new Set(sources.flatMap((source) => Object.keys((at(source, path) as Tree) ?? {})))];
}

/** Fills missing or empty entries from Arabic, then English, then the product name. */
function complete(locale: Locale, sources: unknown[], path: string[] = []): Tree {
  return Object.fromEntries(
    keysAt(sources, path, locale).map((key) => {
      const next = [...path, key];
      const values = sources.map((source) => at(source, next));
      if (values.some((value) => typeof value === "object" && value !== null)) {
        return [key, complete(locale, sources, next)];
      }

      if (filled(values[0])) return [key, values[0]];

      const entry = `${locale} ${next.join(".")}`;
      if (!reported.has(entry)) {
        reported.add(entry);
        console.warn(`[i18n] missing entry ${entry}`);
      }
      const names = sources.map((source) => at(source, ["site", "name"]));
      return [key, values.find(filled) ?? names.find(filled)];
    }),
  );
}

export async function loadDictionary(locale: Locale): Promise<Dictionary> {
  const [requested, arabic, english] = await Promise.all([
    loaders[locale](),
    loaders.ar(),
    loaders.en(),
  ]);
  return complete(locale, [requested, arabic, english]) as unknown as Dictionary;
}

export async function getDictionary(): Promise<Dictionary> {
  const value = await lang();
  return loadDictionary(hasLocale(value) ? value : DEFAULT_LOCALE);
}
