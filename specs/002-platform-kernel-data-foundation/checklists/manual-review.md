# Manual Review: Platform Kernel & Data Foundation

## T060: scope (2026-12-14)

Pass. `modules/` holds only `README.md`. The local `public` schema has 0 tables. A search of `app`, `components`, `i18n`, `platform`, `modules`, `scripts`, `supabase` and `eslint.config.mjs` for score, identity-verification, analyzer and out-of-MVP names found nothing.

## T061: failure drills, quickstart section 3 (2026-12-14)

All failed as stated and were reverted. The older-timestamp drill ran in a throwaway repository, because `main` has no migration yet. The dropped-field drill is covered by `logging.test.ts`.

## T062: required status checks on `main`

Open. The repository owner decides. Job names: `checks`, `database`, `e2e`.

## T064: fresh clone by another maintainer

Open.

## T065: full run (2026-12-14, Windows, Node 24.22.3)

`npm run check:ci` passed: lint, build, 251 unit tests, secret scan, migration check, 7 database tests. The Chromium end-to-end suite passed (59 tests). A clean CI run has not happened yet, so SC-008 (under 10 minutes) is unmeasured.

## T066: environment settings, names only (2026-12-14)

| Environment | Settings | Status |
|---|---|---|
| local | `APP_ENV`, `DATABASE_URL`, `LOG_LEVEL` in the ignored `.env.local` | Its own database in Docker; no production credential |
| preview | not set | Pending hosting (D-16) |
| production | not set | Pending hosting (D-16) |
