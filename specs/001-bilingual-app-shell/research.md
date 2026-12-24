# Research: Bilingual Application Shell

**Spec**: [spec.md](./spec.md) | **Date**: 2026-12-12

Sources: Next.js docs shipped in `node_modules/next/dist/docs/app` (as `AGENTS.md` requires): `guides/internationalization`, `api-reference/functions/next-root-params`, `api-reference/file-conventions/proxy` and `not-found`, `guides/testing/vitest` and `playwright`. Plus repository inspection on 2026-12-12 (`package.json`, `next.config.ts`, `app/`, `tsconfig.json`, `eslint.config.mjs`, local Node version).

Status labels follow `docs/DEVELOPMENT_PHASES.md`: **[P]** proposed, **[U]** unresolved. Constitution rules are cited, not relabelled.

## Current state (verified)

| Item | Finding |
|---|---|
| Framework | Next.js 16.5.1 App Router, React 19.3.1, TypeScript strict, `@/*` alias, Tailwind 4.3.3, Turbopack |
| Next config | `cacheComponents: true`, `partialPrefetching: true` |
| Starter content | `app/layout.tsx` (`lang="en"`, title "Create Next App", Latin-only Geist fonts), `app/page.tsx` (default page), `public/*.svg` starter assets, `globals.css` has `font-family: Arial` on body |
| Missing | proxy, i18n, tests, test runner, Arabic font |
| Local Node | v24.11.1, npm 11.6.2 |
| ESLint | `eslint-config-next` bundles `eslint-plugin-react` (nested, not a direct dependency) |

## Decision 1 — Localization approach (D-03)

- **Decision [P]**: Use Next's documented dictionary pattern: one JSON dictionary per language, loaded on the server, with the language read from the `[lang]` root parameter via `next/root-params`. No i18n library.
- **Rationale**:
  - The docs describe this exact pattern for sub-path routing (`app/[lang]`, `proxy.ts`, `server-only` dictionaries, `generateStaticParams`).
  - Constitution V forbids a new dependency without a stated requirement. The requirements in the Spec are met by platform built-ins: `Intl.PluralRules` gives the six Arabic plural categories, and `Intl.NumberFormat` / `Intl.DateTimeFormat` give locale formatting.
  - Dictionaries stay in Server Components, so they add no client JavaScript. The docs state this.
  - `cacheComponents` requires each root parameter to have at least one value from `generateStaticParams`. Both languages are a fixed, known list.
  - Type-safe keys come from the TypeScript type of the English file. The Arabic loader is typed to the same shape, so a missing Arabic key fails the build (stronger than FR-010 requires).
- **Alternatives considered**: A maintained library (the docs list `next-intl`, `lingui` and others). It would add ICU message syntax and helpers. Not chosen because no current requirement needs them. Its compatibility with `cacheComponents` was **not verified** in this plan. Revisit by ADR if later features need rich message formatting, since swapping libraries later touches every string.
- **Open consequence**: Messages with variables use simple named placeholders and a small formatter in `i18n/`. This is small but is our code to maintain and test.

## Decision 2 — Locale routing, default and remembered language (D-02 resolved parts)

- **Decision [P]**: Path prefix `/ar` and `/en` (confirmed in the Spec's Clarifications). `proxy.ts` handles only these cases:
  1. The bare `/`: redirect to `/<language>`, where language is the valid `tt-lang` cookie value, else `ar`.
  2. First segment is exactly `ar` or `en`: do nothing (an explicit prefix wins over the cookie, FR-006).
  3. Anything else (`/fr`, `/fr/x`, `/about`): rewrite to a reserved route that returns HTTP 404 (Product Lead decision, 2026-12-12).
- `Accept-Language` is **not read**. The docs' example uses it, but the Product Lead chose a fixed Arabic default (Spec FR-007).
- **Unsupported or missing prefix** (`/fr`, `/fr/x`, `/about`): must return HTTP **404** with the not-found page always in Arabic (Spec FR-008, resolved). The docs show why this is not left to the page: with `cacheComponents`, a `notFound()` raised during a request-time check (for example an unknown `[lang]` value) runs after the response has started streaming, so the status stays 200 (`file-conventions/loading`, "Status codes"; `file-conventions/not-found`). `dynamicParams` is not available with Cache Components. So the proxy rewrites to a reserved route outside `[lang]` (`/unsupported-route`, in a `(system)` route group with its own Arabic root layout). A static top-level segment wins over `[lang]`, every product route sits under `/ar` or `/en`, the proxy rewrites any direct request for the reserved path too, and a unit test forbids any other top-level routable folder, so the target cannot collide with present or future routes. The docs' own recommendation for a root layout with a top-level dynamic segment is `global-not-found.js` (experimental, needs `experimental.globalNotFound`). It is the **fallback** if the rewrite does not yield a 404 when tested (T053). As defence in depth, the `[lang]` layout still falls back to Arabic if it is rendered with an unsupported `[lang]` value.
- **File requests**: the matcher excludes `/_next` and any path whose last segment contains a dot, so assets and missing files are not rewritten. A missing file gets the platform's default 404 (Spec FR-008 covers page addresses only).
- **Proxy limits**: the docs say Proxy must not rely on shared modules or globals and is not an authorization boundary. Our proxy only redirects `/` and rewrites to the 404 route, so it is within scope. The redirect depends on a cookie, so it must not be cached by shared caches (add `Vary: Cookie` and no-store on the redirect response).
- **Redirect status**: temporary (307) because the target depends on the visitor's cookie.
- **Alternatives**: domain-based routing (rejected in Spec Q1); `Accept-Language` negotiation (rejected by Product Lead).

**Implementation finding (2026-12-13)**: with two root layouts, an unmatched path under a language (`/ar/x`) does not reach `app/[lang]/not-found.tsx` by itself. A catch-all `app/[lang]/[...rest]/page.tsx` calls `notFound()` for it. The end-to-end tests confirm HTTP 404 for these paths and for the reserved route, so the `global-not-found.js` fallback was not needed.

## Decision 3 — Persisting the language choice (Spec FR-006)

- **Decision [P]**: A single browser cookie `tt-lang` with value `ar` or `en`. Not HttpOnly because the switcher writes it in the browser. No other data. Not used for tracking.
- **Written when**: only when the visitor explicitly uses the language switcher. Opening a shared link in the other language does **not** overwrite the stored choice. (The Spec says the link's language wins for that visit but does not say whether it changes the stored choice. This plan takes the narrower reading and flags it below.)
- **Attributes**: `Path=/`, `SameSite=Lax`, `Max-Age` one year, `Secure` in production. The one-year lifetime is a plan assumption.
- **Read by**: `proxy.ts` only, and only to redirect the bare path. The value is validated against the supported list. Anything else is ignored.
- **Rationale**: the cookie holds a UI setting only. Whether a notice is required is D-09 (still open). Writing it from the browser means the switcher is a small Client Component; the link itself works without JavaScript, but the choice is then not remembered.
- **Alternatives**: a server action setting an HttpOnly cookie (more moving parts for a non-secret value); local storage (proxy cannot read it, so `/` could not honor it).

## Decision 4 — Test runner (D-10, test-runner part)

- **Decision [P]**: **Vitest** with React Testing Library for unit and component tests, and **Playwright** for end-to-end tests. Both are in the Next docs. Spec 001 is the first plan that needs a runner, so the Constitution says it justifies it here.
- **Rationale**:
  - The docs state Vitest does not support `async` Server Components, which is what our layout and pages are. So rendering, direction, redirects and states are verified by Playwright. Vitest covers pure logic (dictionary parity, plural categories, formatting, redirect rules, source scans) and synchronous components.
  - Playwright covers the browser matrix in Spec FR-016: Chromium, Firefox, WebKit, and Microsoft Edge (`msedge` channel), with mobile emulation for iOS Safari (WebKit) and Android Chrome (Chromium).
  - `@axe-core/playwright` provides the automated accessibility scan required by SC-004.
- **Environment finding**: the Next docs say Vitest 5 and jsdom 31 need **Node 24.15 or later**. The local Node is **24.11.1**. Before installing, either the maintainers move to Node ≥ 24.15 (recommended: same release line, and the docs' own instruction), or a Vitest major whose `engines` accepts 24.11 is chosen. This must be checked against the registry at install time. The docs also require replacing `@types/node@^20` with `@types/node@24` for Vitest 5.
- **Alternatives**: Jest (more setup for ESM/TypeScript), Cypress (no need for a second E2E tool). Not chosen: no requirement they serve better.
- **Scope note**: the validation library (second half of D-10) is not needed by this Spec. It belongs to Spec 002.

**Implementation record (2026-12-13)**: `package.json` sets `engines.node` to `>=24.15.0`. The development machine still runs Node 24.11.1; lint, build, unit and end-to-end tests pass on it, but it is below the declared minimum. The repository has no CI configuration yet.

**Update (2026-12-24)**: the development machine now runs Node 24.22.3, which meets the declared minimum. CI uses Node 24.

## Decision 5 — Formatting and digits (D-02b resolved)

- **Decision [P]**: Wrapper helpers over `Intl` using Western digits in both languages: language tags `ar-u-nu-latn` and `en` (with explicit `numberingSystem: "latn"` where supported).
- **Calendar finding**: some Arabic regional locales default to the Hijri calendar. Spec says "that language's conventions" but never mentions a calendar. **Plan assumption: Gregorian in both languages**, forced explicitly. Flagged for Product Lead confirmation; no decision is silently made, and changing it later is a one-line change in the helper.
- **Currency**: no currency is displayed in this Spec. The helper takes a currency code argument and does not choose one.
- **Percent, plural**: `Intl.NumberFormat` percent style; `Intl.PluralRules` with all six Arabic categories (zero, one, two, few, many, other).
- **Mixed text**: a `UserText` component wraps user-supplied strings in `<bdi dir="auto">`.

## Decision 6 — Arabic font (D-12, font part; visual direction still open)

- **Decision [P], needs Product Lead confirmation**: Keep Geist for Latin text and add **Noto Sans Arabic** (verified present in the installed `next/font/google` font list, with an `arabic` subset) for Arabic, through CSS variables so the face is replaceable in one place.
- **Rationale**: Geist has no Arabic glyphs; mixed Arabic/Latin lines need both. Noto Sans Arabic is neutral and has wide glyph coverage, so it avoids a brand statement while visual direction (D-12) is open.
- **Alternatives** (verified available): IBM Plex Sans Arabic, Tajawal, Cairo. Not chosen: each has a stronger visual personality.
- **Risk**: `next/font/google` downloads the font at build time (self-hosted afterwards). A build in a network-restricted environment would fail. If that is a problem, the same font can be placed locally with `next/font/local`.
- **Body `font-family: Arial`** in `globals.css` overrides the font variables today. It must be replaced.

## Decision 7 — Translated error and loading states

- `not-found`, `loading` are Server Components and read the dictionary through root params.
- `error.tsx` must be a Client Component in Next, so it cannot call the server dictionary. **Decision [P]**: the layout wraps children in a small client provider that carries only the strings client components need (error text, language switcher labels). `error.tsx` renders inside that layout, so it can read them.
- `global-error.tsx` (used when the root layout itself fails) replaces the whole document, so the provider is unavailable. **Decision [P]**: it shows the short message in both languages at once, each block marked with its own `lang` and `dir`. Rationale: it is the last-resort page, and it is the only way to satisfy "translated" without knowing the language. Flagged in plan for review.

## Decision 8 — Automatic checks mapped to Spec criteria

| Spec | Check [P] | Runs in |
|---|---|---|
| FR-010 / SC-002 translation parity | Type check on the Arabic loader (build) plus a unit test comparing key paths and placeholders in both JSON files | Vitest + `next build` |
| FR-011 plurals | Unit test: Arabic entries define all six categories, English defines `one` and `other` | Vitest |
| FR-009 / SC-006 no hardcoded text | ESLint `react/jsx-no-literals` on `app/` and `components/` (plugin is already bundled with `eslint-config-next`; availability to be confirmed at implementation) | `npm run lint` |
| FR-003 logical CSS | Unit source scan failing on physical Tailwind utilities and CSS properties (`ml-`, `pr-`, `left-`, `text-left`, `margin-left`, ...) in `app/` and `components/` | Vitest |
| FR-002 / SC-001 language and direction | Playwright assertions on `<html lang dir>` for every shell page in both languages | Playwright |
| FR-004–FR-008 routing | Routing decisions (pass / redirect / notFound) unit-tested as a pure function; end-to-end for cookie, prefix, and HTTP 404 for unsupported or missing prefix; source scan forbids other top-level routable folders | Vitest + Playwright |
| FR-014–FR-015 / SC-004 | `@axe-core/playwright` scans (WCAG 2.2 AA tags) plus keyboard/tab-order tests | Playwright |
| FR-016 / SC-005 | Overflow check at widths 320 to 1920 on the browser matrix | Playwright |
| FR-020 / SC-007 | Source scan for starter strings (`Create Next App`, `Generated by create next app`) | Vitest |
| FR-021 | Dictionary scan for forbidden wording is a review checklist item, not an automated rule (wording cannot be fully machine-checked) | Review |

**Gap for the Product Lead**: SC-007 requires zero occurrences of "any former product name", but no document in the repository records that former name. An automated scan needs the exact term(s) to ban. Until supplied, only starter-template strings can be scanned.

## Decision 9 — Open items carried into planning, not resolved here

| Item | Where it goes |
|---|---|
| Visual direction and brand (D-12) | Out of this plan. Neutral baseline only. |
| Whether a notice is needed for the language cookie (D-09) | Legal decision; plan makes no assumption. |
| Hosting target (D-16) | Not needed; `next build` output only. |
| Whether a shared link in the other language should update the stored choice | Plan assumes no (narrower reading). Confirm. |
| Gregorian calendar in both languages | Plan assumption. Confirm. |
| Former product name for the SC-007 scan | Needs the term(s) from the Product Lead. |
| Node version for Vitest | Maintainer decision at install. |

## Decisions recorded

Recorded 2026-12-12 from the Product Lead and maintainer answers.

| Item | Answer |
|---|---|
| Arabic font | Noto Sans Arabic approved as interim (Decision on fonts stands); replaceable in one place until D-12 |
| Calendar | Gregorian in both languages, Western digits |
| Shared link in the other language | The stored language choice is unchanged; only the language switcher changes it |
| Node version | Upgrade to Node 24.15 or newer and use the Vitest setup from the installed Next docs |
| Runtime translation fallback | Arabic first, then English, then the product name; gap logged once |
| Former product name | Decide later; the scan list stays empty until supplied |
| Language cookie notice | None in this Spec; legal review (D-09) before release |
| Home description (AR) | "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول." |
| Home description (EN) | "A clearer view of the trading groups landscape." |
| Launch-status label | "قريبًا" / "Coming Soon", subtle, added to the home page (FR-024) |
