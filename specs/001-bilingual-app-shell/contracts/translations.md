# Contract: Translation Resources

**Spec**: FR-001, FR-009, FR-010, FR-011, FR-022, FR-023 | **Owner**: `i18n/dictionaries/*.json`, `i18n/dictionaries.ts`

## Loader

```text
loadDictionary(lang: "ar" | "en"): Promise<Dictionary>   // pure; no request data; usable outside [lang]
getDictionary(): Promise<Dictionary>        // server-only; reads `lang` via next/root-params; calls loadDictionary
  Dictionary = typeof en.json               // the English file defines the type
  falls back to Arabic when `lang` is not supported
hasLocale(value: string): value is "ar" | "en"
```

The Arabic loader is declared as returning `Dictionary`. A key present in English and missing in Arabic fails `next build`. The reverse, an extra Arabic key, is caught by the unit test.

Routes outside `[lang]` (the `(system)` route group) call `loadDictionary("ar")` directly, because root params do not exist there.

**Runtime fallback (Spec edge case, plan open item 9)**: if an entry is nevertheless missing or empty at runtime, `loadDictionary` fills that leaf from the Arabic dictionary. If the Arabic entry is also missing or empty it uses the English entry, and as a last resort `site.name`. It never leaves a raw key, `undefined` or blank. It logs `[i18n] missing entry <lang> <keyPath>` once per path per process, with only the language and key path (no user data). A missing placeholder *value* is a different case and still throws (`formatMessage`).

## Rules for entries

| Rule | Enforced by |
|---|---|
| Same key paths in both files (a plural entry counts as one key, because its categories differ by language) | TypeScript type + unit test |
| Same placeholder names in both files (`{count}`, `{name}`) | Unit test |
| Plural entries: Arabic has `zero one two few many other`; English has `one other` | Unit test using `Intl.PluralRules` category lists |
| No empty strings | Unit test |
| No HTML in strings | Unit test (rejects `<` and `>`) |
| Every user-facing string in `app/` and `components/` comes from a dictionary | ESLint `react/jsx-no-literals` (and review) |
| No recommendation, endorsement, ranking, score or profitability wording | Review checklist (Spec FR-021) |

## Client-side subset

Client components never import a full dictionary, with one exception: `app/global-error.tsx` replaces the failed root layout, so it has no provider and imports both files. `app/[lang]/layout.tsx` passes only these groups to `MessagesProvider`: `states.error`, `nav.languageSwitcherLabel`, `languages`, and any key a later client component declares it needs. Components read them through `useMessages()`.

## Metadata

Title and description come from `meta` keys, per language (FR-023). No alternate-language links or sitemap in this Spec.

## User content

User-supplied content is never placed in the dictionaries and is never translated by the shell (FR-022).
