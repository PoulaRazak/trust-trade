# Manual Review: Bilingual Application Shell

## Automated results (2026-12-13, Node 24.11.1, Windows)

| Check | Result |
|---|---|
| `npm run lint` | Pass |
| `npm run build` | Pass |
| `npm run test` | 62 of 62 passed |
| `npm run test:e2e` (Chromium, Firefox, WebKit, Edge, iPhone, Pixel) | 350 passed, 4 skipped (Tab order on WebKit and iPhone) |
| Drill: remove an Arabic key | Build and parity test failed, as expected |
| Drill: add `ml-4` | Source scan failed, as expected |
| Drill: literal in JSX and in `aria-label` | Lint failed, as expected |
| Drill: cookie `tt-lang=xx`, JavaScript disabled | Covered by `tests/e2e/routing.spec.ts` |

## Product Lead wording (T069)

The Product Lead provided `site.description` and `site.status` in Arabic and English on 2026-12-12. `i18n/dictionaries/ar.json` and `en.json` match it exactly; `tests/unit/dictionaries.test.ts` checks this.

## Manual checks (quickstart section 3), pending

- [ ] Screen-reader pass (NVDA or VoiceOver) in Arabic and English
- [ ] Visual RTL review at phone and desktop widths
- [ ] Mixed Arabic, Latin and digit text through `UserText` reads correctly
- [ ] 200% zoom and reduced motion
- [ ] Every dictionary entry read in both languages: no recommendation, ranking, score or profitability wording
- [ ] Tab order on real Safari (macOS and iOS)

## Native Arabic review of `ar.json` (T067)

Reviewer: Poula Razak
Date: 2026-12-24

Result: approved, no changes requested.
