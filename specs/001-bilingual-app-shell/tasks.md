---

description: "Task list for the Bilingual Application Shell (Spec 001)"
---

# Tasks: Bilingual Application Shell

**Input**: Design documents from `/specs/001-bilingual-app-shell/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included. The plan and Constitution VII require automated checks for the critical rules (language/direction, translation parity, redirect rules, accessibility). Test tasks come first within each story and must fail before the implementation task they cover.

**Organization**: Grouped by user story. Stories share a few files (notably `app/[lang]/layout.tsx` and `app/globals.css`), so the shared-file tasks are ordered, not parallel. See Dependencies.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no unfinished dependency)
- **[Story]**: User story from spec.md (US1 to US6)
- Constraint citations use `data-model.md <Entity>.<Field>` and refer to the canonical definition there.

## Path Conventions

Single Next.js project at the repository root, per plan.md: `app/`, `i18n/`, `components/`, `tests/unit/`, `tests/e2e/`, plus `proxy.ts` at the root.

## Open decisions that affect tasks

These are **not decided** by this task list. Tasks proceed on the plan's stated assumption and note where a change is cheap.

| # | Open item (plan.md) | Affects |
|---|---|---|
| 1 | ~~Noto Sans Arabic~~ **Approved 2026-12-12** | T019 |
| 2 | ~~Home page description~~ **Provided 2026-12-12**, plus launch-status label | T010, T011, T022, T069 |
| 3 | Former product name(s) to scan for. **Decide later** | T068 |
| 4 | ~~Gregorian calendar~~ **Confirmed 2026-12-12** | T060 |
| 5 | ~~Shared link keeps the stored choice~~ **Confirmed 2026-12-12** | T028, T026 |
| 6 | ~~Node~~ **Decided 2026-12-12**: upgrade to Node 24.15 or newer | T002, T003 |
| 7 | Cookie notice. **Decided 2026-12-12**: none for now, legal review before release (D-09) | Release only |
| 8 | Unsupported or missing prefix. **Resolved 2026-12-12**: HTTP 404, not-found page always in Arabic | T015, T026, T050, T053 |
| 9 | Missing translation falls back to Arabic text, then English, then `site.name`, logged once. Confirm Arabic as the fallback source | T033, T036 |
| 10 | Form-in-progress language switch can only be verified by the first Spec with a form | None here |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Tooling for the tests this feature requires.

- [ ] T001 Re-read the installed Next.js docs before writing code, as `AGENTS.md` requires: `node_modules/next/dist/docs/app/guides/internationalization.md`, `api-reference/functions/next-root-params.md`, `api-reference/file-conventions/proxy.md`, `api-reference/file-conventions/not-found.md`, `api-reference/file-conventions/error.md`, `guides/testing/vitest.md`, `guides/testing/playwright.md`. Note any difference from research.md in `specs/001-bilingual-app-shell/research.md`.
- [ ] T002 Move to Node ≥ 24.15 (decided 2026-12-12, plan open item 6): the maintainer upgrades the local Node (the local version is 24.11.1) and CI uses Node 24. Record the choice in `package.json` (`engines.node`) and in `specs/001-bilingual-app-shell/research.md` Decision 4.
- [ ] T003 Install dev dependencies in `package.json`: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `vite-tsconfig-paths`, `@types/node@24` (replacing `@types/node@^20`), `@playwright/test`, `@axe-core/playwright`. Install browsers with `npx playwright install`. (depends on T002)
- [ ] T004 [P] Create `vitest.config.mts` with the React plugin, tsconfig paths and the `jsdom` environment, limited to `tests/unit/`.
- [ ] T005 [P] Create `playwright.config.ts` with projects for Chromium, Firefox, WebKit, Microsoft Edge (`msedge` channel), an iPhone profile (WebKit) and a Pixel profile (Chromium), tests in `tests/e2e/`, and a `webServer` that builds and starts the app.
- [ ] T006 Add `test` (`vitest run`) and `test:e2e` (`playwright test`) scripts to `package.json`. (depends on T003)
- [ ] T007 [P] Add `playwright-report/`, `test-results/` and `blob-report/` to `.gitignore`.
- [ ] T008 Configure the `react/jsx-no-literals` rule in `eslint.config.mjs`, scoped to `app/**` and `components/**` and excluding `tests/**`. Set the options so attribute strings (`aria-label`, `alt`, `title`, `placeholder`) are flagged too (`noAttributeStrings: true`), with an allow-list limited to punctuation and whitespace (for example `["·", "|", "/"]`). Confirm the plugin is available through `eslint-config-next`; if it is not, report instead of adding a dependency silently. Drill: a literal in an `aria-label` must fail lint. (plan: Decision 8)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Language configuration, dictionaries, redirect rule and proxy that every story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T009 [P] Create `i18n/config.ts` with the supported languages and their fields exactly as in `data-model.md` `Language.code`, `Language.dir`, `Language.formatTag`, `Language.calendar`, `Language.numerals`, `Language.isDefault`, plus the cookie name `tt-lang` (`data-model.md` `Language Preference.Name`). Export a `hasLocale` guard, the default language `ar`, and the reserved 404 path `RESERVED_NOT_FOUND_PATH = "/unsupported-route"` (`contracts/routing.md`).
- [ ] T010 [P] Create `i18n/dictionaries/en.json` with the key groups in `data-model.md` Translation Set (`site`, `nav`, `languages`, `states`, `errors`, `forms`, `plurals`, `meta`), including the seven Spec 002 error kinds under `errors` (`invalidInput`, `notSignedIn`, `notAllowed`, `notFound`, `conflict`, `temporarilyUnavailable`, `unexpected`; Spec 002 `spec.md` FR-020) and the Product Lead's wording for `site.description` ("A clearer view of the trading groups landscape.") and `site.status` ("Coming Soon"). English file defines the key set. Follow `data-model.md` `Translation Set.keys`, `Translation Set.placeholders` and `Translation Set.plural categories` (English: `one` and `other`).
- [ ] T011 Create `i18n/dictionaries/ar.json` with exactly the same key paths and placeholder names as T010, using the Product Lead's Arabic wording: `site.description` "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول." and `site.status` "قريبًا". Follow `data-model.md` `Translation Set.keys`, `Translation Set.placeholders` and `Translation Set.plural categories` (Arabic: `zero`, `one`, `two`, `few`, `many`, `other`). (depends on T010)
- [ ] T012 Create `i18n/dictionaries.ts` per `contracts/translations.md`: loaders for both files, `type Dictionary = typeof en`, the Arabic loader typed to `Dictionary`, `loadDictionary(lang)` (pure, usable outside `[lang]`) and `getDictionary()` built on it using `lang` from `next/root-params`, fallback to `ar` for unsupported values. (depends on T009, T010, T011)
- [ ] T013 [P] Write failing unit tests for `resolveRoute` in `tests/unit/resolve.test.ts` (it is only called for page addresses; file requests are excluded by the proxy matcher), covering each row of the decision table in `contracts/routing.md`: `/` with cookie `ar`, `en`, invalid and absent gives a redirect; `/ar`, `/en`, `/ar/x`, `/en/x` pass through whatever the cookie; `/fr`, `/fr/x`, `/about`, `/arx`, `/en-US/x` and `/unsupported-route` give `notFound`; the reserved path does not start with `ar` or `en` as a first segment.
- [ ] T014 Implement `resolveRoute(pathname, cookieValue)` in `i18n/resolve.ts` as a pure function returning `pass`, `redirect(to)` or `notFound`. Validate the cookie value against `data-model.md` `Language Preference.Value` (`ar` or `en`; anything else ignored). (depends on T009, T013)
- [ ] T015 Implement `proxy.ts` per `contracts/routing.md`: call `resolveRoute`; `redirect` responds 307 with `Cache-Control: no-store` and `Vary: Cookie` and preserves the query string; `pass` does nothing; `notFound` rewrites to `RESERVED_NOT_FOUND_PATH` (the route itself is created in T053). Never read `Accept-Language`, never set cookies; matcher is a literal in `proxy.ts` that excludes `/_next` and any path whose last segment contains a dot (file requests; Spec FR-008 covers page addresses only). Follow the file convention in `node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`. (depends on T009, T014)

**Checkpoint**: Routing rule and dictionaries exist and are unit-tested; the app can now be given a `[lang]` route.

---

## Phase 3: User Story 1 - See the site in my language with the right direction (Priority: P1) 🎯 MVP

**Goal**: Every page declares the correct language and direction, and shows a neutral bilingual home page with no starter content.

**Independent Test**: Open `/ar` and `/en`; confirm `<html lang dir>`, direction-correct layout, all text in the page's language, and no starter content (quickstart section 2, rows 2 and 11).

### Tests for User Story 1

- [ ] T016 [P] [US1] Write a failing Playwright test in `tests/e2e/language-direction.spec.ts`: `/ar` has `lang="ar" dir="rtl"`, `/en` has `lang="en" dir="ltr"`, the page shows only the product name, the description, the launch-status label ("قريبًا" / "Coming Soon"), header and footer (Spec FR-024), and no text from the starter template.
- [ ] T017 [P] [US1] Write a failing Vitest source scan in `tests/unit/source-scan.test.ts` that fails on physical-direction Tailwind utilities and CSS properties (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `margin-left`, `padding-right`, and similar) in `app/` and `components/` (Spec FR-003), and on the starter strings `Create Next App` and `Generated by create next app` anywhere in `app/` and `i18n/` (Spec FR-020). It also fails if `app/` contains any top-level routable folder other than `[lang]` and the route group `(system)`, or if `(system)` holds any page other than `unsupported-route` (`contracts/routing.md`, reserved route rule).

### Implementation for User Story 1

- [ ] T018 [US1] Replace `app/globals.css`: remove the `font-family: Arial` rule, keep the colour tokens, declare the font variables for Latin and Arabic, and use only logical properties. (Needed by T019.)
- [ ] T019 [US1] Create `app/fonts.ts` and `app/[lang]/layout.tsx` as the root layout: `generateStaticParams` returning `ar` and `en`; resolve `safeLang` (fallback `ar`); set `<html lang dir>` from `data-model.md` `Language.dir`; declare Geist and Noto Sans Arabic through `next/font/google` as CSS variables in `app/fonts.ts` so the system layout in T053 reuses them (plan open item 1); import `app/globals.css`. (depends on T009, T012, T018)
- [ ] T020 [P] [US1] Create `components/layout/site-header.tsx` per `contracts/ui-components.md`: product name link to the home page, `header` landmark, an optional slot for the language switcher. Text comes from props.
- [ ] T021 [P] [US1] Create `components/layout/site-footer.tsx` per `contracts/ui-components.md`: `footer` landmark, product name only.
- [ ] T022 [US1] Create `app/[lang]/page.tsx`: call `getDictionary()`, call `notFound()` if the language is unsupported, render `SiteHeader`, a `main` with the product name as the only `h1`, `site.description` and `site.status` (a subtle, non-interactive label, not a heading, button or link), and `SiteFooter`. No call to action, no data (Spec FR-024). (depends on T019, T020, T021)
- [ ] T023 [US1] Delete the starter files `app/layout.tsx`, `app/page.tsx`, and `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`; confirm nothing still references them. (depends on T022)
- [ ] T024 [US1] Run `npm run build` and the T016 and T017 tests; fix failures in `app/` and `components/`.

**Checkpoint**: The site renders in both languages with correct direction and no starter content. This is the MVP slice.

---

## Phase 4: User Story 2 - Choose and keep my language (Priority: P1)

**Goal**: A visitor can switch language, the choice is remembered in the browser, and an explicit prefix always wins.

**Independent Test**: Switch language and see the same page in the other language; revisit `/` and land in the chosen language; open a link in the other language and see that language without changing the stored choice.

### Tests for User Story 2

- [ ] T025 [P] [US2] Write a failing component test in `tests/unit/language-switcher.test.tsx`: the link points to the same path with the other prefix and keeps the query string, shows the target language name in its own script with the correct `lang` attribute, and writes the cookie `tt-lang` (attributes per `data-model.md` `Language Preference.Path`, `SameSite`, `Max-Age`) when activated.
- [ ] T026 [P] [US2] Write failing Playwright tests in `tests/e2e/routing.spec.ts` covering: `/` with no cookie goes to `/ar`; with cookie `en` goes to `/en`; `Accept-Language: en` is ignored; invalid cookie `xx` ignored; `/en` with cookie `ar` shows English and leaves the cookie unchanged; clicking the switcher on `/ar` lands on `/en` with `tt-lang=en` set, and a later visit to `/` lands on `/en`; `/fr`, `/fr/x`, `/about` and a direct request for `/unsupported-route` each return HTTP status 404, whatever the cookie (status only; page content is checked in T050); redirect responses carry `no-store` and `Vary: Cookie`; `/missing.txt` returns 404 with its URL unchanged and is not rewritten to the reserved route, and `/favicon.ico` still returns 200 (file requests bypass the proxy); the switcher link works with JavaScript disabled. Until T053 creates the reserved route, the 404 assertions pass only through Next's default 404 and prove the status, not the rewrite; the rewrite is proven when T057 re-runs them. (plan open item 5)

### Implementation for User Story 2

- [ ] T027 [US2] Create `i18n/messages-provider.tsx` (client component) and `useMessages()` exposing only the dictionary subset listed in `contracts/translations.md` (`nav.languageSwitcherLabel`, `languages`, `states.error`). (depends on T012)
- [ ] T028 [US2] Create `components/layout/language-switcher.tsx` (client component) per `contracts/ui-components.md` and `contracts/routing.md`: a link to the same path in the other language; on activation write the cookie per `data-model.md` `Language Preference.Name`, `Language Preference.Value`, `Language Preference.Path`, `Language Preference.SameSite`, `Language Preference.Secure`, `Language Preference.HttpOnly` and `Language Preference.Max-Age`, and only then (`data-model.md` Language Preference "Set when"); do not write the cookie anywhere else. (depends on T027)
- [ ] T029 [US2] Wire `MessagesProvider` and `LanguageSwitcher` into `app/[lang]/layout.tsx` and the header slot of `components/layout/site-header.tsx`. (depends on T019, T020, T028)
- [ ] T030 [US2] Run the T025 and T026 tests across the Playwright projects; fix failures in `i18n/`, `proxy.ts` and `components/layout/`.

**Checkpoint**: Language is chosen, remembered and URL-addressable.

---

## Phase 5: User Story 3 - Every piece of text comes from translations, with no gaps (Priority: P2)

**Goal**: No missing, hardcoded or wrongly pluralised text; titles and descriptions are per language.

**Independent Test**: Delete one Arabic key and see the build and parity test fail; add a literal string in JSX and see lint fail; check the page title in both languages.

### Tests for User Story 3

- [ ] T031 [P] [US3] Write failing unit tests in `tests/unit/dictionaries.test.ts`: identical key paths in `en.json` and `ar.json`; identical placeholder names; Arabic plural entries contain all six categories and English contains `one` and `other` (`data-model.md` Translation Set); no empty strings; no `<` or `>` in strings.
- [ ] T032 [P] [US3] Write failing unit tests in `tests/unit/format-message.test.ts` for `formatMessage` (throws on a missing value), `pluralCategory` and `pluralMessage`, using the plural table in `contracts/formatting.md` for `ar` and `en`.
- [ ] T033 [P] [US3] Write failing unit tests in `tests/unit/dictionary-fallback.test.ts`: a dictionary with an entry missing or empty in `en` returns the Arabic text for that path (never a raw key, `undefined` or blank), falls back to the English text when the Arabic entry is also missing, and to `site.name` when both are missing, logs `[i18n] missing entry` with only the language and key path exactly once, and leaves present entries untouched (Spec edge case "translation entry is missing", FR-009; `contracts/translations.md` runtime fallback).
- [ ] T034 [P] [US3] Write a failing Playwright test in `tests/e2e/metadata.spec.ts`: `<title>` and meta description are in the page's language on `/ar` and `/en` (Spec FR-023).

### Implementation for User Story 3

- [ ] T035 [US3] Create `i18n/format.ts` with `formatMessage`, `pluralCategory` and `pluralMessage` per `contracts/formatting.md`. Number, percent, currency and date helpers are added in T059. (depends on T032)
- [ ] T036 [US3] Implement the leaf-level Arabic fallback and one-time logging in `loadDictionary` in `i18n/dictionaries.ts` per `contracts/translations.md` (plan open item 9). (depends on T012, T033)
- [ ] T037 [US3] Add `generateMetadata` to `app/[lang]/layout.tsx` using the `meta` dictionary keys (title template and description). No alternate-language links or sitemap (Phase 7). (depends on T019, T034)
- [ ] T038 [US3] Run `npm run lint` and confirm `react/jsx-no-literals` flags a deliberate literal in a component; fix any literal found in `app/` and `components/`, moving text to `i18n/dictionaries/en.json` and `ar.json`. (depends on T008)
- [ ] T039 [US3] Run T031 to T034 and fix failures in `i18n/` and `app/[lang]/layout.tsx`.

**Checkpoint**: Translations are complete, enforced and per-language metadata is correct.

---

## Phase 6: User Story 4 - Use the shell with keyboard, screen reader and any screen size (Priority: P2)

**Goal**: The shell meets WCAG 2.2 AA, works by keyboard, and has no overflow from 320 to 1920 px on the supported browsers.

**Independent Test**: Axe scan, tab-order test and viewport test across the browser matrix (quickstart section 2).

### Tests for User Story 4

- [ ] T040 [P] [US4] Write a failing Playwright test in `tests/e2e/accessibility.spec.ts` using `@axe-core/playwright` with WCAG 2.2 AA tags on `/ar` and `/en`, in light and dark colour schemes (`page.emulateMedia`); zero critical or serious violations.
- [ ] T041 [P] [US4] Write a failing Playwright test in `tests/e2e/keyboard.spec.ts`: the skip link is first in tab order and moves focus to `#main-content`; tab order follows reading direction in both languages; focus is visible on every interactive element.
- [ ] T042 [P] [US4] Write a failing Playwright test in `tests/e2e/responsive.spec.ts`: widths 320, 375, 768, 1024, 1440, 1920 in both languages show no horizontal overflow (`scrollWidth <= clientWidth`) and no overlapping header controls.

### Implementation for User Story 4

- [ ] T043 [P] [US4] Create `components/layout/skip-link.tsx` per `contracts/ui-components.md`: first focusable element, visible on focus, positioned with logical properties; label from the dictionary key `nav.skipToContent`.
- [ ] T044 [US4] Ensure `app/[lang]/layout.tsx` renders `SkipLink` first and gives the `main` element `id="main-content"`; verify landmarks (`header`, `main`, `footer`) and a single `h1` per page. (depends on T019, T043)
- [ ] T045 [US4] Add a visible focus style and verify text and border contrast meets WCAG 2.2 AA in both colour schemes in `app/globals.css`. Adjust tokens only as needed for contrast, with no visual redesign (D-12 is open).
- [ ] T046 [US4] Run T040 to T042 across all Playwright projects including `msedge`, iPhone and Pixel; fix failures in `app/globals.css`, `components/layout/` and `app/[lang]/layout.tsx`.

**Checkpoint**: Automated accessibility and responsive checks pass on the browser matrix.

---

## Phase 7: User Story 5 - Shared page states and building blocks (Priority: P2)

**Goal**: Translated loading, empty, error and not-found states, plus a labelled form field with associated error, reusable by later features.

**Independent Test**: Render each state in both languages with no technical detail shown.

### Tests for User Story 5

- [ ] T047 [P] [US5] Write failing component tests in `tests/unit/state-message.test.tsx`: variants `loading`, `empty`, `error`, `notFound`; roles `status` and `alert` as in `contracts/ui-components.md`; no prop accepts technical detail.
- [ ] T048 [P] [US5] Write failing component tests in `tests/unit/form-field.test.tsx`: label bound to the control, `aria-describedby` points at hint and error, `aria-invalid` set when an error exists, the entered value is never altered (Spec FR-022).
- [ ] T049 [P] [US5] Write failing component tests in `tests/unit/error-boundary.test.tsx` for `app/[lang]/error.tsx` and `app/global-error.tsx`: translated message, a retry action, and no stack trace, error message text or digest rendered (Spec FR-018); `global-error` shows both languages each with its own `lang` and `dir`.
- [ ] T050 [P] [US5] Write failing Playwright tests in `tests/e2e/states.spec.ts`: `/ar/does-not-exist` and `/en/does-not-exist` return HTTP 404 and show the translated not-found page in the prefix's language with a link to the home page and correct direction; `/fr`, `/fr/x` and `/about` return HTTP 404 and show the not-found page in Arabic (`lang="ar" dir="rtl"`) with a link to `/ar`, whatever the cookie; and the Spec SC-008 journey for each language: open the home page, switch language, then open an unknown path, asserting correct `lang` and `dir` and no untranslated text at each step.

### Implementation for User Story 5

- [ ] T051 [P] [US5] Create `components/ui/state-message.tsx` per `contracts/ui-components.md`.
- [ ] T052 [P] [US5] Create `components/ui/form-field.tsx` per `contracts/ui-components.md`.
- [ ] T053 [US5] Create `app/[lang]/not-found.tsx` (translated in the prefix's language, link home) using `StateMessage` and `getDictionary()`. Also create the reserved 404 route from `contracts/routing.md`: `app/(system)/layout.tsx` (root layout fixed to `<html lang="ar" dir="rtl">`, fonts from `app/fonts.ts`, `app/globals.css`), `app/(system)/unsupported-route/page.tsx` (calls `notFound()`, reads no request-time data) and `app/(system)/not-found.tsx` (Arabic `StateMessage` using `loadDictionary("ar")` from T012, link to `/ar`). Confirm with real requests that `/fr`, `/fr/x`, `/about` and `/unsupported-route` return status 404 through the proxy rewrite; if any does not, use `app/global-not-found.tsx` with `experimental.globalNotFound` instead and record the change in `specs/001-bilingual-app-shell/research.md` Decision 2. (depends on T015, T019, T051)
- [ ] T054 [P] [US5] Create `app/[lang]/loading.tsx` (translated) using `StateMessage`. (depends on T051)
- [ ] T055 [US5] Create `app/[lang]/error.tsx` as a client component reading strings through `useMessages()`, with retry and home actions and no technical detail. (depends on T027, T051)
- [ ] T056 [US5] Create `app/global-error.tsx` showing the short message in Arabic and English together, each block with its own `lang` and `dir`, importing the two dictionaries statically (research Decision 7). (depends on T010, T011)
- [ ] T057 [US5] Run T047 to T050 and the 404 assertions of T026, and fix failures in `components/ui/` and `app/`.

**Checkpoint**: All standard states exist, are translated, and expose no technical detail.

---

## Phase 8: User Story 6 - Numbers, dates and mixed-language text display correctly (Priority: P3)

**Goal**: Locale formatting with Western digits and a bidirectional-safe wrapper for user text.

**Independent Test**: Format sample values in both languages; render mixed Arabic, English and digits through `UserText`.

### Tests for User Story 6

- [ ] T058 [P] [US6] Write failing unit tests in `tests/unit/format.test.ts` for `formatNumber`, `formatPercent`, `formatCurrency` and `formatDate` per `contracts/formatting.md`: no Arabic-Indic digits in either language (`Language.formatTag` in `data-model.md`), Gregorian year for a fixed date in both languages, currency code required, no hardcoded currency.
- [ ] T059 [P] [US6] Write failing component tests in `tests/unit/user-text.test.tsx`: `UserText` renders a `<bdi dir="auto">` and leaves the text byte-for-byte unchanged (Spec FR-022).

### Implementation for User Story 6

- [ ] T060 [US6] Extend `i18n/format.ts` with `formatNumber`, `formatPercent`, `formatCurrency` and `formatDate`, using `data-model.md` `Language.formatTag`, `Language.numerals` and `Language.calendar` from `i18n/config.ts` (plan open item 4). (depends on T035, T058)
- [ ] T061 [P] [US6] Create `components/ui/user-text.tsx` per `contracts/ui-components.md`. (depends on T059)
- [ ] T062 [US6] Run T058 and T059 and fix failures in `i18n/format.ts` and `components/ui/user-text.tsx`.

**Checkpoint**: All six stories are independently verifiable.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Verification across stories and the items that need a Product Lead.

- [ ] T063 Update `specs/001-bilingual-app-shell/quickstart.md` so the "forced render error" and "slow route" checks point to the component tests in T049 and T047 (no test-only production route is created).
- [ ] T064 Run `npm run lint`, `npm run build`, `npm run test` and `npm run test:e2e`; fix any failure; record the results.
- [ ] T065 Perform the failure drills in `specs/001-bilingual-app-shell/quickstart.md` section 4 and confirm each fails as stated, then revert each drill.
- [ ] T066 Perform the manual checks in `specs/001-bilingual-app-shell/quickstart.md` section 3 (screen reader, RTL visual review, 200% zoom, reduced motion) and record results in `specs/001-bilingual-app-shell/checklists/manual-review.md`.
- [ ] T067 Have a native Arabic reader review every string in `i18n/dictionaries/ar.json` for correctness and neutrality; record the reviewer and date in `specs/001-bilingual-app-shell/checklists/manual-review.md`.
- [ ] T068 Once the Product Lead supplies the former product name(s) (plan open item 3), add them to the forbidden-term scan in `tests/unit/source-scan.test.ts` and confirm zero occurrences across the repository (Spec SC-007). Blocked until the term is supplied.
- [ ] T069 Record that the Product Lead provided the Arabic and English `site.description` and `site.status` wording on 2026-12-12 and that `i18n/dictionaries/en.json` and `ar.json` match it exactly (Spec FR-024); record this in `specs/001-bilingual-app-shell/checklists/manual-review.md`. Blocks release.
- [ ] T070 Commit any `AGENTS.md` update written by `next dev` together with this work, as the Constitution's Development Workflow requires.
- [ ] T071 Update `specs/001-bilingual-app-shell/plan.md` "Open items" with the final status of each item and re-run the Constitution Check against the delivered code.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: starts immediately. T002 before T003; T003 before T006.
- **Foundational (Phase 2)**: needs Setup (T004, T006, T008 for tests and lint). Blocks all stories.
- **User stories (Phases 3 to 8)**: all need Phase 2.
- **Polish (Phase 9)**: needs the stories you intend to ship. T068 and T069 may stay open and block release only.

### User Story Dependencies

- **US1 (P1)**: needs only Phase 2. It creates `app/[lang]/layout.tsx`, header and footer that every other story extends. Treat it as the base for US2 to US6.
- **US2 (P1)**: needs US1 (layout and header slot).
- **US3 (P2)**: needs Phase 2; `generateMetadata` (T037) edits the US1 layout.
- **US4 (P2)**: needs US1; adds the skip link and focus styles to the shared layout and CSS.
- **US5 (P2)**: needs US2 (T027 provider) for `error.tsx`; `StateMessage` and `FormField` need only Phase 2.
- **US6 (P3)**: needs T035 from US3 because both extend `i18n/format.ts`.

### Shared files (never edit in parallel)

`app/[lang]/layout.tsx` (T019, T029, T037, T044), `app/globals.css` (T018, T045), `i18n/format.ts` (T035, T060), `i18n/dictionaries.ts` (T012, T036), `components/layout/site-header.tsx` (T020, T029), `package.json` (T002, T003, T006), `i18n/dictionaries/en.json` and `ar.json` (T010, T011, then any string added later).

### Within each story

Tests first and failing, then components, then wiring into shared files, then run and fix.

### Parallel opportunities

- Setup: T004, T005, T007 together.
- Foundational: T009, T010, T013 together.
- US1: T016 and T017; T020 and T021.
- US2: T025 and T026.
- US3: T031, T032, T033, T034.
- US4: T040, T041, T042, T043.
- US5: T047, T048, T049, T050; then T051, T052, T054.
- US6: T058, T059.
- After US1 and US2 land, US3, US4, US5 and US6 can run in parallel except for the shared files above.

### Parallel example: User Story 4

```bash
Task: "Axe scan in tests/e2e/accessibility.spec.ts"
Task: "Keyboard test in tests/e2e/keyboard.spec.ts"
Task: "Responsive test in tests/e2e/responsive.spec.ts"
Task: "Skip link in components/layout/skip-link.tsx"
```

---

## Implementation Strategy

### MVP first

1. Phase 1 Setup, Phase 2 Foundational.
2. Phase 3 (US1): a bilingual home page with correct direction and no starter content.
3. Stop and validate with quickstart section 2 rows 2 and 11 and the manual checks for direction.

Because US2 is also P1 (a bilingual shell without a language choice cannot be used), ship US1 and US2 together as the first demonstrable increment.

### Incremental delivery

1. Setup + Foundational.
2. US1, then US2: first demo.
3. US3, US4, US5: enforce completeness, accessibility and states.
4. US6: formatting, needed before the first feature that displays data.
5. Polish; then the Product Lead items T068 and T069 before release.

---

## Notes

- [P] tasks touch different files with no unfinished dependency.
- Do not start Phase 2 questions about visual brand (D-12). The shell uses the neutral baseline.
- Do not add a feature, copy or data outside Spec 001. No recommendation, endorsement, ranking, score or profitability wording anywhere (Principles I and III).
- Commit after each task or logical group, on a feature branch (Constitution, Development Workflow).
