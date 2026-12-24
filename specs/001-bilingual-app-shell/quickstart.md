# Quickstart: Validating the Bilingual Application Shell

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

A validation guide for after implementation. It contains no implementation code. Commands marked *(after implementation)* do not work yet, because no test runner or scripts are installed today.

## Prerequisites

- Node.js: the Next docs' Vitest setup asks for ≥ 24.15 in the 24 line. Check yours with `node --version`.
- Dependencies installed with `npm install` (new packages listed in [plan.md](./plan.md)).
- Playwright browsers installed once: `npx playwright install` (includes WebKit and Firefox; Microsoft Edge needs the `msedge` channel installed on the machine).
- Network access on first build, because `next/font/google` downloads Noto Sans Arabic at build time.

## 1. Static checks *(after implementation)*

```text
npm run lint        # includes the no-hardcoded-text rule
npm run build       # includes the type check; fails if ar.json and en.json differ in shape
npm run test        # Vitest: dictionary parity, plurals, formatting, redirect rules, source scans
```

Expected: all pass. Deliberately delete one key from `ar.json`: `npm run build` fails naming the key (FR-010, SC-002).

## 2. End-to-end checks *(after implementation)*

```text
npm run test:e2e    # Playwright: Chromium, Firefox, WebKit, Edge + iPhone and Pixel emulation
```

Expected outcomes, mapped to the Spec:

| Check | Spec |
|---|---|
| `/` with no cookie → `/ar`; with cookie `en` → `/en`; browser sends `Accept-Language: en` and still gets `/ar` | FR-005, FR-006, FR-007, SC-003 |
| `/ar` has `<html lang="ar" dir="rtl">`; `/en` has `lang="en" dir="ltr"` | FR-002, SC-001 |
| Language switch keeps the same path, sets `tt-lang`, and a revisit to `/` honours it | FR-004, FR-006 |
| Opening `/en/x` with cookie `ar` shows English and does not change the cookie | Spec scenario, plan assumption |
| `/fr`, `/fr/x`, `/about`, `/unsupported-route`: HTTP 404, not-found page in Arabic (`lang="ar" dir="rtl"`) with a way home, never blank, regardless of cookie | FR-008 |
| `/missing.txt`: HTTP 404, URL unchanged, not rewritten to `/unsupported-route` (file request); `/favicon.ico` still 200 | FR-008 scope |
| `/ar/does-not-exist`, `/en/does-not-exist`: HTTP 404, translated not-found page in the prefix's language with a way home | FR-017 |
| Render error: translated error page, no stack trace, message, or identifier. Checked by the component test `tests/unit/error-boundary.test.tsx`; no test-only production route exists | FR-017, FR-018 |
| Translated loading and empty states. Text in both languages is checked by `tests/unit/translated-states.test.tsx` and roles by `tests/unit/state-message.test.tsx`; direction comes from the layout (first rows). No test-only slow route exists | FR-017 |
| Axe scan, WCAG 2.2 AA tags, both languages, both colour schemes, zero critical or serious issues | FR-015, SC-004 |
| Tab order: skip link first, order follows reading direction, focus always visible | FR-014 |
| Widths 320, 375, 768, 1024, 1440, 1920: no horizontal overflow, in both directions | FR-016, SC-005 |
| Home page shows only: name, description, launch-status label ("قريبًا" / "Coming Soon"), header, footer, switcher | FR-024 |
| End-to-end run in each language: home → switch → not-found with no untranslated or wrongly directed element | SC-008 |

## 3. Manual checks (checklist for the reviewer)

1. Screen-reader pass (NVDA or VoiceOver) in Arabic and English: landmarks, heading order, skip link, language switcher announced in the right language. (SC-004)
2. Visual RTL review on a phone-size and a desktop window: no mirrored-English look, spacing and icon placement correct. (FR-003)
3. Mixed text: a sample line containing Arabic, Latin letters and digits displayed through `UserText` reads correctly in both directions. (FR-013)
4. Zoom to 200% and enable reduced motion: shell remains usable. (Spec edge case)
5. Read every dictionary entry in both languages: no recommendation, endorsement, ranking, score or profitability wording. (FR-021)
6. Product Lead approves the home page description wording in both languages. (FR-024)
7. Confirm no starter content remains: search the repository for `Create Next App`, `create next app`, and the former product name(s) once supplied. (FR-020, SC-007)

## 4. Failure drills

| Drill | Expected |
|---|---|
| Remove one Arabic key | `npm run build` fails; unit parity test fails |
| Add `ml-4` to a component | Source-scan unit test fails |
| Add a literal string in JSX | Lint fails |
| Send cookie `tt-lang=xx` | Ignored; `/` redirects to `/ar` |
| Visit `/ar` with JavaScript disabled | Page renders; switcher link navigates but does not remember the choice |
