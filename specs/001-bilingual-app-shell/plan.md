# Implementation Plan: Bilingual Application Shell

**Branch**: `001-bilingual-app-shell` (spec directory; work is on git branch `specify`) | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-bilingual-app-shell/spec.md`

**Status**: DRAFT, awaiting review. Approach items are **[P] proposed** until approved.

## Summary

Replace the `create-next-app` starter with an empty, correct Arabic/English shell. Every route lives under a `[lang]` root segment (`/ar`, `/en`). A small `proxy.ts` redirects only the bare `/` to the visitor's remembered language, else Arabic, and returns HTTP 404 (in Arabic) for every other path without a supported prefix. Text comes from one typed JSON dictionary per language, loaded on the server (the dictionary pattern in the installed Next docs, with no i18n library). Layout uses logical CSS properties. A neutral home page, a language switcher, and translated loading, empty, error and not-found states are provided as reusable building blocks. Vitest covers pure logic and Playwright covers rendering, direction, accessibility and the browser matrix. Details and rejected alternatives are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19.3.1, Next.js 16.5.1 App Router (`cacheComponents` and `partialPrefetching` on). Node: local is 24.11.1; the Vitest setup in the Next docs asks for Node ≥ 24.15 (see research, Decision 4).

**Primary Dependencies (existing)**: Tailwind CSS 4.3.3, ESLint 10 + `eslint-config-next`.

**New dependencies [P]**, each tied to a Spec requirement (Constitution V):

| Dependency | Requirement it serves |
|---|---|
| `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `vite-tsconfig-paths`, `@types/node@24` | Unit and component tests (FR-010, FR-011, FR-012, SC-002); set up as the Next docs describe |
| `@playwright/test` | Language/direction, redirects, states, viewport and browser matrix (FR-002, FR-004–FR-008, FR-016, SC-001, SC-003, SC-005, SC-008) |
| `@axe-core/playwright` | Automated accessibility scan at WCAG 2.2 AA (FR-015, SC-004) |
| Noto Sans Arabic via `next/font/google` (no package) | Arabic glyph coverage (Spec assumption on fonts) |

No i18n library, UI component library or state library is added.

**Storage**: None in this Spec. One browser cookie `tt-lang` holds the language choice (see data-model.md). No database, no server-side storage.

**Testing**: Vitest + React Testing Library (unit, synchronous components, source scans); Playwright + axe (end-to-end, accessibility, browser matrix); manual keyboard/screen-reader pass.

**Target Platform**: Web. Latest two stable versions of Chrome, Safari, Firefox, Edge; iOS Safari and Android Chrome (Spec FR-016). Viewports 320 to 1920 px.

**Project Type**: Web application, single Next.js project (modular monolith, Constitution V).

**Performance Goals**: No numeric target in the Spec. Shell pages are statically prerendered for both languages and add no client JavaScript beyond the language switcher, error boundary and message provider. Detailed performance budgets belong to Phase 7.

**Constraints**: Server Components by default; no business rules in components; no hardcoded user-facing strings; logical CSS only; Western digits in both languages; Gregorian calendar assumed; fixed Arabic default with no `Accept-Language` use; cookie holds language only.

**Scale/Scope**: 2 languages; routes: home, not-found, error, loading, global error, and the reserved 404 route for unsupported or missing prefixes. About 35 to 45 dictionary entries at first.

## Constitution Check

*GATE: passed before research; re-checked after design (below).*

| Principle | Assessment |
|---|---|
| **I Product Integrity** | Pass. The only public copy is the product name, a neutral description and a launch-status label ("قريبًا" / "Coming Soon"), all wording supplied by the Product Lead on 2026-12-12. No ranking, endorsement, badge or profitability wording; the label promises no feature, date or outcome (Spec FR-024). The former product name is not recorded in the repo, so a scan needs the term (research, Gap). |
| **II Evidence & Verification** | Pass / not applicable. No labels, accounts or identity features. No groundwork introduced. |
| **III Analytical Independence** | Pass / not applicable. No analyzer, score or metric. Nothing here can create one. |
| **IV Security & Privacy** | Pass. The cookie holds a language code only and is validated before use. No secrets, user data, or user content in this Spec. Redirect responses are not cacheable by shared caches. The shell never rewrites user content (FR-022); `UserText` only sets text direction. Server-side validation of the cookie happens in `proxy.ts`. |
| **V Modular Architecture** | Pass. i18n logic sits in `i18n/` (data-access/infrastructure-style helpers, server-only where it reads dictionaries); components are presentation only; no business rules in components. New dependencies are limited to test tooling and each is justified above. The final folder layout for layers is owned by Spec 002; this plan uses `i18n/` and `components/` and must be reconciled with it (see Dependencies). |
| **VI Bilingual & Accessible** | Pass; this Spec is the implementation of VI for the shell. Logical properties only, locale resources only, locale formatting, semantic landmarks, skip link, keyboard, focus, contrast. |
| **VII Quality & Verified Completion** | Pass. Acceptance scenarios map to automated checks (research, Decision 8). Test mix and rationale are stated. Loading/empty/error/not-found states are built. Completion requires the checks to run, not just exist. |
| **VIII MVP Scope** | Pass. No feature beyond the shell. No groundwork for accounts, groups, reviews, analyzer, or anything out of MVP. |
| **IX Spec-Driven** | Pass. Plan follows an approved, clarified Spec. Unresolved items are listed, not decided. |

**Framework rules**: Next docs were read before design (`internationalization`, `next-root-params`, `proxy`, `not-found`, `vitest`, `playwright`). Components are Server Components by default. Client Components are limited to the language switcher, the message provider and `error.tsx`/`global-error.tsx`, which Next requires to be client-side. No per-user data is cached: the only per-visitor input is the cookie, read in `proxy.ts` and never inside a cached function.

**Re-check after design**: no change. No violations, so Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-bilingual-app-shell/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── routing.md
│   ├── translations.md
│   ├── formatting.md
│   └── ui-components.md
└── tasks.md          # created later by /speckit-tasks
```

### Source Code (repository root)

```text
proxy.ts                              # redirects "/" only; rewrites any other unprefixed or unsupported path to the reserved 404 route
app/
├── globals.css                       # tokens, logical-direction base styles, font variables
├── favicon.ico                       # existing; kept unless the Product Lead supplies another
├── global-error.tsx                  # last-resort page, both languages shown
├── fonts.ts                          # font declarations shared by both root layouts
├── (system)/                         # reserved: the only top-level folder besides [lang]
│   ├── layout.tsx                    # root layout fixed to <html lang="ar" dir="rtl">
│   ├── not-found.tsx                 # Arabic not-found state, link to /ar
│   └── unsupported-route/page.tsx    # rewrite target; calls notFound() with no request-time data
└── [lang]/
    ├── layout.tsx                    # root layout: <html lang dir>, fonts, landmarks, metadata, provider
    ├── page.tsx                      # neutral home page (Spec FR-024)
    ├── not-found.tsx                 # translated 404, link home
    ├── error.tsx                     # translated error with retry (client)
    └── loading.tsx                   # translated loading indicator
i18n/
├── config.ts                         # supported languages, default, direction map, cookie name
├── resolve.ts                        # pure: resolveRoute(path, cookie) -> pass | redirect | notFound
├── dictionaries.ts                   # server-only loader, typed from en.json
├── dictionaries/
│   ├── en.json                       # source of truth for keys
│   └── ar.json
├── format.ts                         # number, percent, currency, date, plural helpers
└── messages-provider.tsx             # client provider for strings client components need
components/
├── layout/
│   ├── skip-link.tsx
│   ├── site-header.tsx
│   ├── site-footer.tsx
│   └── language-switcher.tsx         # client
└── ui/
    ├── form-field.tsx
    ├── state-message.tsx             # empty / error / not-found / loading variants
    └── user-text.tsx                 # bidi-safe wrapper for user-supplied text
tests/
├── unit/                             # Vitest
└── e2e/                              # Playwright
vitest.config.mts
playwright.config.ts
```

**Removed**: `app/layout.tsx`, `app/page.tsx` (moved/replaced under `[lang]`), `public/{file,globe,next,vercel,window}.svg` (starter assets, FR-020), and the `font-family: Arial` rule.

**Structure Decision**: single Next.js project, flat top-level folders using the existing `@/*` alias. The `[lang]` segment is the root layout's dynamic segment, so `next/root-params` provides `lang` to any server component.

## Key design points

1. **Routing** ([contracts/routing.md](./contracts/routing.md)): `proxy.ts` has three outcomes. The bare `/` redirects to the valid `tt-lang` cookie language, else `/ar`. A path whose first segment is exactly `ar` or `en` passes through. Any other path (`/fr`, `/fr/x`, `/about`) is rewritten to the reserved route `/unsupported-route`, which returns HTTP 404. Matcher excludes `/_next` and file requests (last segment contains a dot); a missing file gets the default 404, not necessarily Arabic (Spec FR-008 covers page addresses). `Accept-Language` is not read.
2. **404 for unsupported and unprefixed paths (Spec FR-008)**: with `cacheComponents`, a `notFound()` raised at request time (for example for an unknown `[lang]` value) returns status 200, because streaming has already begun (Next docs, `loading`, "Status codes"), and `dynamicParams` is unavailable. So the status is not left to the `[lang]` layout. The proxy rewrites to a reserved route outside `[lang]`: `app/(system)/unsupported-route/page.tsx`, with its own root layout fixed to Arabic and `app/(system)/not-found.tsx`. **Why it cannot collide with application routes**: (a) every product route lives under `[lang]`, so it is always reached through `/ar` or `/en`; (b) the reserved route is a top-level static segment, and a static segment wins over `[lang]`; (c) the proxy rewrites every non-`ar`/`en` first segment, including a direct request for `/unsupported-route`, so it is never served as an ordinary page; (d) a unit test (T017) fails if `app/` gains any top-level routable folder other than `[lang]` and `(system)`. The constant `RESERVED_NOT_FOUND_PATH` lives in `i18n/config.ts`. The 404 status is confirmed in T053; if a rewrite does not return 404, the fallback is the experimental `global-not-found.tsx`. As defence in depth, the `[lang]` layout resolves `safeLang = hasLocale(lang) ? lang : "ar"` and `page.tsx` calls `notFound()` for an unsupported value. Unknown pages under a supported prefix (for example `/en/does-not-exist`) use `app/[lang]/not-found.tsx` in that prefix's language, also with status 404.
3. **Static rendering**: `generateStaticParams` returns `[{lang:"ar"},{lang:"en"}]`, as `cacheComponents` requires each root parameter to have at least one value.
4. **Dictionary typing**: `en.json` defines the shape. The Arabic loader is typed to the same shape, so a missing key fails `next build`. A unit test additionally compares key paths, placeholders and plural categories.
5. **Language switch**: a link to the same path in the other language. On click it writes `tt-lang`. The link works without JavaScript but is then not remembered.
6. **Direction**: Tailwind logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `start-`, `end-`), `dir` on `<html>`. A unit test scans for physical utilities.
7. **Fonts**: Geist (Latin) plus Noto Sans Arabic as CSS variables in one font stack, replacing `Arial`. Replaceable in one place. Approved by the Product Lead 2026-12-12 (D-12 still decides the final visual direction).
8. **Accessibility**: skip link first in tab order; `header`, `main#main-content`, `footer` landmarks; visible focus ring token; both colour schemes keep contrast (existing tokens re-checked).
9. **Metadata**: `generateMetadata` in the layout uses the dictionary for title and description (FR-023). No alternate-language links or sitemap (Phase 7).
10. **Error pages**: described in research Decision 7.

## Dependencies and coordination

- **Spec 002 (Platform Kernel)**: Spec 002 owns lint/build/test gates, CI and the final layer folder layout. This plan introduces the test runner (D-10 runner part) because it is the first plan that needs one, and adds `test` and `test:e2e` scripts. Spec 002's checks should call these scripts. If Spec 002 chooses a different folder layout (for example `modules/` and `platform/`), `i18n/` and `components/` move accordingly with no change in behaviour.
- **Spec 002 error kinds**: Spec 002 defines a fixed list of error kinds (invalid input, not signed in, not allowed, not found, conflict, temporarily unavailable, unexpected; Spec 002 FR-020, clarified 2026-12-12) whose user messages must be translated. This Spec supplies the translated message entries for them as dictionary keys, so Spec 002 can map to them.
- **Phase 2+**: accounts, groups and reviews add routes under `[lang]` and reuse the provider, form field and state components.

## Open items (not decided by this plan)

| # | Item | Needed from | Needed before |
|---|---|---|---|
| 1 | ~~Noto Sans Arabic as interim Arabic face~~ **Approved 2026-12-12** (replaceable in one place when D-12 is decided) | Product Lead (D-12) | Done |
| 2 | ~~Home page description wording~~ **Provided 2026-12-12**: Arabic "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول."; English "A clearer view of the trading groups landscape.". Also provided: launch-status label "قريبًا" / "Coming Soon" (added to FR-024). | Product Lead | Done |
| 3 | Former product name(s) to scan for (SC-007). **Decide later** (2026-12-12): the scan is built, with an empty list, until supplied. | Product Lead | Release |
| 4 | ~~Gregorian calendar in both languages~~ **Confirmed 2026-12-12** | Product Lead | Done |
| 5 | ~~Shared link in the other language does not change the stored choice~~ **Confirmed 2026-12-12** | Product Lead | Done |
| 6 | ~~Node version~~ **Decided 2026-12-12**: upgrade to Node 24.15 or newer and use the Vitest setup in the installed Next docs. | Maintainer | Done |
| 7 | Language cookie notice. **Decided 2026-12-12**: no notice or banner is built in this Spec; legal review (D-09) confirms before release. | Product Lead / legal (D-09) | Release |
| 8 | ~~Unsupported prefix behavior~~ **Resolved 2026-12-12**: unsupported and unprefixed paths return HTTP 404 with the not-found page always in Arabic. | Product Lead | Done |
| 9 | A missing translation entry at runtime falls back to the Arabic text (default language), then to the English text, then to the product name, and is logged once per path (language and key path only). **Confirmed 2026-12-12**: Arabic first. | Product Lead | Implementation (US3) |
| 10 | Checking that switching language keeps a partly filled form's content cannot be done here, because this Spec has no form. Verified by the first Spec that adds a form. | Spec that adds the first form | That Spec |

## Status after implementation (2026-12-13)

- Items 1, 2, 4, 5, 6, 8: decided and built. Item 6: the local Node upgrade is still pending (research Decision 4).
- Item 9: built as confirmed (Arabic, then English, then product name; logged once).
- Item 3: open. The former product name has not been supplied (T068). Blocks release.
- Item 7: open. Legal review of the language cookie (D-09) blocks release.
- Item 10: open until a Spec adds a form.

**Constitution Check against the delivered code**: no violations found. Public copy is limited to the approved wording (I), the cookie holds only a validated language code (IV), no business rules in components (V), logical properties, locale resources and automated WCAG 2.2 AA scans (VI). VII and VI are not complete until the manual checks (T066) and the native Arabic review (T067) are done.

**Differences from the plan**: a catch-all `app/[lang]/[...rest]/page.tsx` was added (research Decision 2), and attribute literals are blocked by `no-restricted-syntax` because `noAttributeStrings` also flags `className`, `lang`, `dir` and `role`.

**Not verified**: the Tab-order test is skipped on WebKit and the iPhone profile, because this Windows WebKit build does not Tab to links. Check it on real Safari.

## Complexity Tracking

No Constitution violations. Nothing to justify.
