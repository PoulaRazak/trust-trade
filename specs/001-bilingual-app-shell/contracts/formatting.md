# Contract: Locale Formatting Helpers

**Spec**: FR-011, FR-012, FR-013 | **Owner**: `i18n/format.ts`

All helpers take the language code as an argument and return strings. They contain no business rules. Digits are Western (0-9) in both languages (Decision D-02b). The calendar is Gregorian in both languages (plan assumption, to be confirmed).

| Helper | Signature (indicative) | Behaviour |
|---|---|---|
| `formatNumber` | `(lang, value, options?) => string` | `Intl.NumberFormat` with `numberingSystem: "latn"` |
| `formatPercent` | `(lang, ratio, options?) => string` | Percent style, Western digits |
| `formatCurrency` | `(lang, value, currencyCode) => string` | Currency code is required and never defaulted; this Spec shows no currency |
| `formatDate` | `(lang, date, options?) => string` | `Intl.DateTimeFormat` with `calendar: "gregory"` and Western digits |
| `pluralCategory` | `(lang, count) => "zero"\|"one"\|"two"\|"few"\|"many"\|"other"` | `Intl.PluralRules` |
| `formatMessage` | `(template, values) => string` | Replaces `{name}` placeholders. Throws if a placeholder has no value, so a gap is found in tests and not shown to a user. |
| `pluralMessage` | `(lang, entry, count, values?) => string` | Picks the entry for `pluralCategory`, then `formatMessage` |

## Expected outputs (used by tests)

| Call | `ar` | `en` |
|---|---|---|
| `formatNumber(1234567.5)` | `1,234,567.5` in Arabic grouping/decimal convention with Western digits, exact string fixed from the runtime's ICU data in the test | `1,234,567.5` |
| `formatPercent(0.256)` | Western digits with Arabic percent convention | `25.6%` |
| `pluralCategory(0)` | `zero` | `other` |
| `pluralCategory(1)` | `one` | `one` |
| `pluralCategory(2)` | `two` | `other` |
| `pluralCategory(3)` | `few` | `other` |
| `pluralCategory(11)` | `many` | `other` |
| `pluralCategory(100)` | `other` | `other` |

Exact Arabic separators come from the runtime's ICU data and can differ between Node and browser versions. Tests assert digit set (no Arabic-Indic digits), the plural categories, and calendar year for a fixed date, not the full separator string.

## Mixed-direction text

User-supplied text is rendered through `UserText` (see [ui-components.md](./ui-components.md)). Helpers here never reorder or alter text.
