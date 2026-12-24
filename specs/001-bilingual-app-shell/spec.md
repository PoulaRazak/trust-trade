# Feature Specification: Bilingual Application Shell

**Feature Branch**: `001-bilingual-app-shell` (spec directory name; no feature branch was created, work is on `specify`)

**Created**: 2026-12-12

**Status**: Draft

**Phase**: 1 — Platform Foundation (Spec 1.1 in `docs/DEVELOPMENT_PHASES.md`)

**Input**: User description: "Create the Specs for all features in Phase 1: Platform Foundation, based on docs/DEVELOPMENT_PHASES.md. Follow the official Spec Kit workflow and project instructions. Respect the Constitution and existing project decisions." This is the first of the two Phase 1 Specs. The second is `002-platform-kernel-data-foundation`.

## Context

Trust Trade has no product code yet. The application still shows the default starter page, with an English-only
page, a placeholder title and no Arabic support. Constitution Principle VI requires Arabic and English to be
fully supported **from the first feature onward**, with genuine right-to-left (RTL) and left-to-right (LTR)
layouts. This Spec delivers the empty but correct bilingual frame that every later feature (groups, reviews,
analyzer) is built inside, so no later feature has to add language or direction support itself.

This Spec contains **no product features**. It does not include groups, reviews, accounts or the analyzer, and it
does not make any product claim, recommendation or endorsement (Constitution Principle I).

## Clarifications

### Session 2026-12-12

- Q: How should the chosen language appear in the page address? → A: A language prefix at the start of the path (`/ar/...` and `/en/...`). The bare address `/` leads to the visitor's stored language, or Arabic (the fixed default) when none is stored.
- Q: What home page description and launch-status wording does the Product Lead provide? → A: Arabic "رؤية أوضح. شفافية أكبر في عالم مجموعات التداول." and English "A clearer view of the trading groups landscape.", plus a subtle launch-status label: "قريبًا" in Arabic and "Coming Soon" in English.
- Q: What should the home page show in this first version? → A: A minimal home page with the product name "Trust Trade", a short neutral one-line description of the platform, and the shared header, footer and language switch. No calls to action and no data.
- Q: Which browsers and devices must the shell work on and be tested against? → A: The latest two stable versions of Chrome, Safari, Firefox and Edge on desktop, plus iOS Safari and Android Chrome on phones.
- Q: How should the visitor's language choice be remembered between visits? → A: In the visitor's own browser only, as a single language setting that contains nothing else and is not used for tracking.
- Q: What should a request with an unsupported or missing language prefix, such as `/fr/x` or `/about`, return? → A: HTTP 404 Not Found, with the not-found page always shown in Arabic. Every path other than the bare `/` must start with `/ar` or `/en`. The bare `/` is the only path that redirects.
- Q: Does the 404-in-Arabic rule apply to file requests such as `/robots.txt` or `/about.html`? → A: No. It applies to page addresses. A request starting with `/_next`, or whose last path segment contains a dot, is a file request and gets the platform's default not-found response.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the site in my language with the right direction (Priority: P1)

A visitor opens Trust Trade and reads it in Arabic or in English. In Arabic the whole page reads right-to-left:
text alignment, navigation order, spacing and icon placement all follow the reading direction. In English it
reads left-to-right. The page itself identifies its language and direction correctly, so browsers, translation
tools and assistive technology behave correctly.

**Why this priority**: This is the core of the Spec and of Constitution Principle VI. Every later feature depends on it, and retrofitting direction support later is expensive and error-prone.

**Independent Test**: Open the home page in each language. Confirm that reading order, alignment and spacing follow the language's direction, that the page declares the matching language and direction, and that no starter-template content or English-only text appears in the Arabic view.

**Acceptance Scenarios**:

1. **Given** a visitor viewing the site in Arabic, **When** the page loads, **Then** the page is right-to-left, all visible text is Arabic, and the page declares Arabic as its language and right-to-left as its direction.
2. **Given** a visitor viewing the site in English, **When** the page loads, **Then** the page is left-to-right, all visible text is English, and the page declares English and left-to-right.
3. **Given** the shell in either language, **When** a reviewer inspects the layout, **Then** spacing, alignment and element order are correct for that direction, produced by direction-aware layout rules and not by flipping the English layout.
4. **Given** the site in any language, **When** the page loads, **Then** no starter-template content (placeholder title, default welcome page) is visible anywhere.

---

### User Story 2 - Choose and keep my language (Priority: P1)

A visitor can switch between Arabic and English from any page at any time. The switch keeps them on the same
page, and the choice is remembered on later visits and is reflected in the page address so a link opens in the
chosen language.

**Why this priority**: Without a way to choose, the bilingual shell cannot be used or verified. It is also the only user-facing control this Spec adds.

**Independent Test**: Switch language from a page and confirm the same page reloads in the other language, then reload and revisit and confirm the choice is kept. Open a shared link and confirm it opens in the link's language.

**Acceptance Scenarios**:

1. **Given** a visitor on any page, **When** they select the other language, **Then** the same page is shown in that language and direction.
2. **Given** a visitor who chose a language, **When** they return later, **Then** the site opens in their chosen language.
3. **Given** a link to a page in a specific language, **When** someone opens it, **Then** the page opens in that language regardless of their stored preference.
4. **Given** a visitor with no stored preference, **When** they open the site, **Then** it opens in Arabic, the fixed default language, regardless of the browser's language preference (Decision D-02, resolved by the Product Lead on 2026-12-12).
5. **Given** a request whose path does not start with a supported language prefix (for example `/fr/x` or `/about`), **When** the page is requested, **Then** the response is HTTP 404 Not Found and the not-found page is shown in Arabic.

---

### User Story 3 - Every piece of text comes from translations, with no gaps (Priority: P2)

All words the user sees (navigation, buttons, headings, validation and error messages, page titles) are stored
as translations for both languages, not written into the page. A missing translation is detected before release
and never shown to a user as a blank, a raw key or text in the wrong language.

**Why this priority**: Principle VI forbids hardcoded user-facing text. This is what keeps later features from drifting into English-only.

**Independent Test**: Run the completeness check across both languages and confirm every text entry exists in both. Remove one translation and confirm the check fails.

**Acceptance Scenarios**:

1. **Given** the full set of user-facing text, **When** the completeness check runs, **Then** every entry exists in both Arabic and English or the check fails and names the missing entry.
2. **Given** a page in either language, **When** inspected, **Then** no user-facing string is embedded in page structure or logic instead of coming from the translation set.
3. **Given** text that varies by count (for example "1 item" and "3 items"), **When** shown in Arabic, **Then** it uses the correct Arabic plural form for that count.
4. **Given** a page title or description, **When** the page is shown in a language, **Then** the title and description are in that language.

---

### User Story 4 - Use the shell with keyboard, screen reader and any screen size (Priority: P2)

A visitor can operate the whole shell with only a keyboard, sees clear focus indication, can read all text with
adequate contrast, and gets landmarks and headings that assistive technology can navigate. It works from narrow
mobile widths to wide desktops, in both directions.

**Why this priority**: Principle VI requires semantic markup, keyboard operation, visible focus and readable contrast in both directions from the first feature. It is cheaper to set in the shell than per page.

**Independent Test**: Tab through the shell in each language and confirm focus order matches reading direction and focus is always visible. Run an automated accessibility check and a manual screen-reader pass in both languages. Resize from a narrow phone width to a wide desktop.

**Acceptance Scenarios**:

1. **Given** the shell in either language, **When** a user navigates by keyboard only, **Then** every interactive element is reachable and operable, the tab order follows the reading direction, and focus is always visible.
2. **Given** the shell in either language, **When** a screen reader is used, **Then** landmarks and the heading structure identify the page's regions and a "skip to main content" path is available.
3. **Given** text and interactive elements in either language, **When** contrast is measured, **Then** it meets WCAG 2.2 level AA (accessibility target, Decision D-12, resolved by the Product Lead on 2026-12-12).
4. **Given** viewports from narrow mobile to wide desktop, **When** the shell is shown in either direction, **Then** no content is clipped, overlaps, or requires horizontal scrolling.

---

### User Story 5 - Shared page states and building blocks that later features reuse (Priority: P2)

The shell provides the standard states every data view needs: loading, empty, error and "page not found". It
also provides a small set of neutral, reusable interface pieces (page layout, navigation, form field with
associated error, empty/error/loading display). All of it works in both languages and directions.

**Why this priority**: Constitution VII requires every data-driven view to handle loading, empty, success and error states. Providing them once avoids inconsistent versions in each later feature.

**Independent Test**: Trigger each state on a sample page (a deliberately missing page, a forced error, a simulated slow load, an empty list) in both languages and confirm each shows a clear, translated, correctly directed message.

**Acceptance Scenarios**:

1. **Given** a path that does not exist under a supported prefix (for example `/en/does-not-exist`), **When** requested, **Then** HTTP 404 is returned and a translated "not found" page appears in that prefix's language with a way back to the home page. Paths with an unsupported or missing prefix are covered by FR-008.
2. **Given** a failure while showing a page, **When** the failure happens, **Then** a translated error message appears that exposes no technical details, with a way to retry or go back.
3. **Given** a page still loading, **When** it takes time, **Then** a loading indication appears, and when there is no data an explicit empty state appears (never a blank area).
4. **Given** a form field with an error, **When** shown, **Then** the error text is visually and programmatically tied to its field.

---

### User Story 6 - Numbers, dates and mixed-language text display correctly (Priority: P3)

Dates, numbers, percentages and currency amounts are shown the way the active language expects. Text that mixes
Arabic and English or contains numbers (for example a name with Latin characters in an Arabic sentence) keeps
its correct visual order and does not scramble.

**Why this priority**: Principle VI requires locale formatting, but no feature in this Spec has much data to show. It must exist before the first feature that does, but delivers less on its own.

**Independent Test**: Format a sample date, a large number, a percentage and an amount in both languages and compare with the expected output. Display a sample string mixing Arabic, English and digits and confirm it reads correctly.

**Acceptance Scenarios**:

1. **Given** a sample date, number, percentage and currency amount, **When** shown in each language, **Then** each follows that language's conventions, using Western digits (0-9) in both languages (Decision D-02b, resolved by the Product Lead on 2026-12-12).
2. **Given** user-supplied text containing a mix of Arabic, English and digits, **When** displayed in a sentence in either direction, **Then** each part keeps its correct visual order and punctuation does not jump to the wrong side.

---

### Edge Cases

- A visitor's browser sends a language preference other than Arabic or English: it is ignored, and the site follows the address and stored-choice rules.
- A page address has an unsupported language prefix (for example `/fr/x`) or no prefix (for example `/about`): the response is HTTP 404 Not Found and the not-found page is shown in Arabic, never a blank or broken page (FR-008). A supported prefix with an unknown page (for example `/en/does-not-exist`) also returns 404, with the not-found page in that prefix's language.
- A translation entry is missing in one language: the completeness check fails before release. If it nevertheless occurs, the user sees a safe visible fallback (the Arabic text, then the English text, then the site name) and the gap is logged, never a raw key or blank.
- Very long Arabic words or English strings: layouts wrap or truncate gracefully without breaking.
- A visitor changes language while a form is partly filled in: no entered content is lost or rewritten (Constitution IV applies to user content from the first form). This Spec has no form, so the behavior is verified by the first Spec that adds one (plan open item 10).
- A visitor has stored a language preference and opens a link in the other language: the link's language wins for that visit.
- Text zoom to 200% and reduced-motion settings: the shell remains usable.
- Page content is user-generated (later features): it is displayed as submitted and is never translated or rewritten by the shell.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The application MUST be available in Arabic and English, and both MUST be fully supported across all shell content.
- **FR-002**: Every page MUST declare its language and text direction correctly (right-to-left for Arabic, left-to-right for English).
- **FR-003**: Layouts MUST adapt to direction through direction-aware layout rules, and MUST NOT be produced by mirroring a single layout.
- **FR-004**: Visitors MUST be able to switch language from any page and remain on the same page after switching.
- **FR-005**: The selected language MUST be reflected in the page address as a language prefix at the start of the path (`/ar/...` for Arabic, `/en/...` for English), so a shared link opens in its language. The bare address `/` MUST lead to the visitor's stored language, or to Arabic when none is stored. Every other page address MUST start with a supported prefix. A page address that does not MUST return 404 (FR-008).
- **FR-006**: The system MUST remember a visitor's language choice for later visits, and an explicit language in a page address MUST take precedence over the stored choice. The choice MUST be stored only in the visitor's own browser, as a single language setting that holds nothing else and is not used for tracking. It MUST NOT be stored on the server or tied to an account.
- **FR-007**: A first-time visitor with no stored choice and no explicit language in the address MUST see Arabic, the fixed default. The browser's language preference is not used to choose the language.
- **FR-008**: A request for a page address (any path that is not the bare `/`, does not start with `/_next`, and whose last segment has no file extension) that does not start with a supported language prefix (for example `/fr`, `/fr/x` or `/about`) MUST return HTTP 404 Not Found, and the not-found page MUST be shown in Arabic, the default language. Browser language preferences MUST NOT be used. File requests are out of scope of this requirement.
- **FR-009**: All user-facing text MUST come from translation resources and MUST NOT be hardcoded in pages or logic, including validation messages, error messages, page titles and descriptions.
- **FR-010**: An automated check MUST fail when any translation entry exists in one language and not the other.
- **FR-011**: Count-dependent text MUST follow the correct plural rules for each language, including Arabic.
- **FR-012**: Dates, numbers, percentages and currency MUST be formatted according to the active language's conventions, using Western digits (0-9) in both languages.
- **FR-013**: Mixed Arabic/English and numeric text MUST keep its correct visual order in both directions.
- **FR-014**: The shell MUST include semantic page structure (landmarks, headings), a skip-to-content path, full keyboard operation, visible focus and readable contrast, in both directions.
- **FR-015**: Text and interactive elements MUST meet the accessibility conformance target, which is WCAG 2.2 level AA.
- **FR-016**: The shell MUST work across viewport sizes from narrow mobile to wide desktop in both directions without clipped or overlapping content, on the latest two stable versions of Chrome, Safari, Firefox and Edge on desktop, and on iOS Safari and Android Chrome on phones. Other browsers and older versions are not guaranteed.
- **FR-017**: The shell MUST provide translated, correctly directed loading, empty, error and not-found states.
- **FR-018**: Error states MUST NOT expose technical details, stack traces or internal identifiers to the user.
- **FR-019**: The shell MUST provide a small set of neutral reusable interface pieces (page layout, navigation, labelled form field with associated error, state displays) that later features can reuse without re-implementing language or direction handling.
- **FR-020**: All starter-template content, including the placeholder title and welcome page, MUST be removed. The product name shown anywhere MUST be "Trust Trade" only.
- **FR-021**: The shell MUST NOT contain any recommendation, endorsement, ranking, score or profitability wording, and MUST NOT introduce any feature outside the three MVP features.
- **FR-022**: The shell MUST NOT translate, rewrite, truncate or otherwise alter user-supplied content.
- **FR-023**: Page titles and descriptions MUST be provided per language. Full SEO work (alternate-language links, sitemap) is out of scope here and belongs to Phase 7.
- **FR-024**: The home page MUST show only the product name "Trust Trade", a short neutral one-line description of the platform in the active language, a subtle launch-status label ("قريبًا" in Arabic, "Coming Soon" in English), and the shared header, footer and language switch. It MUST NOT include calls to action, data, claims, or any wording that recommends, endorses or promises anything (Principle I); the launch-status label states only that the site is not yet launched and promises no feature, date or outcome. The description and label texts are those provided by the Product Lead on 2026-12-12 (see Clarifications) and MUST NOT be changed without the Product Lead.

### Key Entities

- **Language (Locale)**: One of the supported languages (Arabic, English) with its text direction and formatting conventions.
- **Translation Set**: The complete collection of user-facing text entries, each present in every supported language. Completeness is verifiable.
- **Language Preference**: A visitor's remembered choice of language, kept only in their own browser. It contains no personal data beyond the choice.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of shell pages render with the correct declared language and direction in both languages, verified by automated checks.
- **SC-002**: 0 missing translation entries between Arabic and English at release, enforced by an automated completeness check.
- **SC-003**: A visitor can switch language and see the same page in the other language in one action, and 100% of tested pages stay on the same page after switching.
- **SC-004**: 0 critical or serious issues from an automated accessibility scan on every shell page in both languages, plus a manual keyboard and screen-reader pass with no blocking issues.
- **SC-005**: 100% of tested viewport widths from 320 px to 1920 px show no clipped or overlapping content in either direction, on every supported browser listed in FR-016.
- **SC-006**: 0 hardcoded user-facing strings found by an automated scan of the shell.
- **SC-007**: Zero starter-template content, and zero occurrences of any former product name, remain in the delivered shell.
- **SC-008**: In an end-to-end run in each language, a visitor reaches the home page, switches language, and reaches the not-found page without a single untranslated or wrongly directed element.

## Assumptions

- **Product decisions** resolved by the Product Lead on 2026-12-12: fixed default language Arabic (D-02); Western digits (0-9) in both languages (D-02b); accessibility target WCAG 2.2 AA (D-12, target part only). The language URL strategy is also resolved (language prefix in the path, see Clarifications). Visual direction and Arabic font strategy (D-12) remain open for the plan or later clarification.
- Technology choices (language-support approach, test tooling, font choice) are **plan-level decisions** (D-03, D-10, D-12) and are intentionally absent from this Spec.
- Visual brand direction is not defined (D-12). The shell uses a neutral, minimal visual baseline that later design work may replace. Selecting an Arabic-capable typeface is a plan-level need, since the starter font supports only Latin characters.
- Both languages are equal in priority. "English-only" or "Arabic-only" releases are not valid outcomes.
- The one-line home page description and the launch-status label are product copy provided by the Product Lead on 2026-12-12 and recorded in Clarifications. They are not changed without the Product Lead and must keep passing the Principle I check.
- Visitors are anonymous. Accounts, sign-in and stored profile data are out of scope (Phase 2). The language preference needs no account. Whether storing it in the browser requires a notice to visitors depends on the privacy and legal decisions still pending (D-09). This Spec does not assume either way, and any required notice is added when D-09 is resolved.
- Out of scope: any product content (groups, reviews, analyzer, legal and disclaimer copy), sign-in, search-engine optimization beyond per-language titles and descriptions, deployment target and region (D-16), and analytics.
- Depends on Spec 002 (Platform Kernel & Data Foundation) only for shared quality checks. The two Specs can be developed in parallel.
