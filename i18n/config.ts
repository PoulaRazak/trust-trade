export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ar";

export const LANGUAGES = {
  ar: {
    dir: "rtl",
    formatTag: "ar-u-nu-latn",
    calendar: "gregory",
    numerals: "latn",
    isDefault: true,
  },
  en: { dir: "ltr", formatTag: "en", calendar: "gregory", numerals: "latn", isDefault: false },
} as const satisfies Record<Locale, object>;

export const LANGUAGE_COOKIE = "tt-lang";
export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Rewrite target for unsupported or missing language prefixes (contracts/routing.md). */
export const RESERVED_NOT_FOUND_PATH = "/unsupported-route";

export const hasLocale = (value: string | undefined): value is Locale =>
  LOCALES.includes(value as Locale);

export const otherLocale = (locale: Locale): Locale => (locale === "ar" ? "en" : "ar");
