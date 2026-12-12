# Data Model: Bilingual Application Shell

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

This Spec has **no database**. The three entities in the Spec are held as code constants, files and one cookie. Nothing here is stored on a server and nothing contains personal data.

## Language (Locale)

A fixed list defined in `i18n/config.ts`.

| Field | Arabic | English |
|---|---|---|
| `code` (URL prefix, cookie value) | `ar` | `en` |
| `dir` | `rtl` | `ltr` |
| `formatTag` (used with `Intl`) | `ar-u-nu-latn` | `en` |
| `calendar` | Gregorian (plan assumption, see research) | Gregorian |
| `numerals` | Western (0-9), Spec D-02b | Western |
| `isDefault` | yes | no |

Rules:
- Exactly these two languages in this Spec. Adding a language is a spec change.
- `ar` is the default. It is used when no valid choice is stored (Spec FR-007) and for the not-found page shown for an unsupported or missing prefix (Spec FR-008).

## Translation Set

One JSON file per language: `i18n/dictionaries/en.json` and `ar.json`.

Structure (illustrative, final keys are fixed in implementation):

```text
site        name, description (neutral one-line text), status (launch-status label); wording provided by the Product Lead
nav         home, skipToContent, languageSwitcherLabel, ...
languages   ar, en           (each language's own name, shown in its own script)
states      loading, empty, notFound{title,body,home}, error{title,body,retry,home}
errors      one entry per Spec 002 error kind (FR-020): invalidInput, notSignedIn, notAllowed, notFound, conflict, temporarilyUnavailable, unexpected
forms       errorPrefix, required, ...
plurals     example group with categories
meta        title, description
```

Rules:
- **Translation Set.keys**: `en.json` defines the set of keys. `ar.json` must have exactly the same key paths (enforced by the TypeScript type and by a unit test).
- **Translation Set.placeholders**: entries with variables use named placeholders such as `{count}`. Both languages must use the same placeholder names.
- **Translation Set.plural categories**: count-dependent entries are objects keyed by plural category. Arabic requires `zero`, `one`, `two`, `few`, `many`, `other`. English requires `one` and `other`.
- No entry contains HTML, and no entry holds user-supplied content.
- A key never contains recommendation, endorsement, ranking, score or profitability wording (Spec FR-021).

## Language Preference

A single browser cookie. No server copy.

| Attribute | Value |
|---|---|
| Name | `tt-lang` |
| Value | `ar` or `en`. Anything else is ignored. |
| Path | `/` |
| SameSite | `Lax` |
| Secure | In production |
| HttpOnly | No (written by the language switcher in the browser) |
| Max-Age | One year (plan assumption) |
| Set when | The visitor uses the language switcher |
| Not set when | Visitor merely opens a link in a language, or opens `/` |
| Read by | `proxy.ts`, only to redirect the bare `/` |

State transitions: none beyond "unset → ar|en → the other value".
