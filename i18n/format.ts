import { LANGUAGES, type Locale } from "./config";

type Values = Record<string, string | number>;

export type PluralEntry = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export function formatMessage(template: string, values: Values): string {
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
    if (!Object.hasOwn(values, name)) throw new Error(`Missing message value: ${name}`);
    return String(values[name]);
  });
}

export const pluralCategory = (lang: Locale, count: number): Intl.LDMLPluralRule =>
  new Intl.PluralRules(LANGUAGES[lang].formatTag).select(count);

export const pluralMessage = (
  lang: Locale,
  entry: PluralEntry,
  count: number,
  values: Values = {},
) =>
  formatMessage(entry[pluralCategory(lang, count)] ?? entry.other, {
    count: formatNumber(lang, count),
    ...values,
  });

export const formatNumber = (lang: Locale, value: number, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(LANGUAGES[lang].formatTag, {
    ...options,
    numberingSystem: LANGUAGES[lang].numerals,
  }).format(value);

export const formatPercent = (lang: Locale, ratio: number, options?: Intl.NumberFormatOptions) =>
  formatNumber(lang, ratio, { maximumFractionDigits: 1, ...options, style: "percent" });

/** The currency code is always supplied by the caller. */
export const formatCurrency = (lang: Locale, value: number, currencyCode: string) =>
  formatNumber(lang, value, { style: "currency", currency: currencyCode });

export const formatDate = (lang: Locale, date: Date, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LANGUAGES[lang].formatTag, {
    ...options,
    calendar: LANGUAGES[lang].calendar,
    numberingSystem: LANGUAGES[lang].numerals,
  }).format(date);
