# Implementation Plan: Platform Kernel & Data Foundation

**Branch**: `002-platform-kernel-data-foundation` (spec directory; work is on git branch `specify`) | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-platform-kernel-data-foundation/spec.md`

**Status**: DRAFT, awaiting review. Open items 1 to 4 were decided on 2026-12-12 (Supabase CLI, Zod, postgres.js, Docker). Open item 5 (required checks on `main`) is a recorded risk.

## Summary

Give every later Spec the same base: one command that runs all checks (`npm run check`), a GitHub workflow that runs them on every pull request, a Postgres data store changed only through ordered SQL migrations, secrets that cannot reach the browser, a four-layer folder structure with lint-enforced dependency rules, one set of seven error kinds, schema-based input validation that never rewrites input, and structured logs that can only contain approved fields. Nothing here creates product data. The first migration contains only the default-deny baseline and zero tables. Technology choices are recorded in [research.md](./research.md); the Supabase CLI, Zod and the `postgres` driver are proposals pending approval (open items 1 to 3).

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19.3.1, Next.js 16.5.1 App Router (`cacheComponents` on). Node 24 in CI. Local Node is 24.11.1 (Spec 001 open item 6 covers the Vitest requirement; this plan follows its outcome).

**Primary Dependencies (existing)**: Tailwind CSS 4.3.3, ESLint 10 + `eslint-config-next`. Spec 001 adds Vitest, Playwright and axe-core. This plan reuses them and does not add another test runner (this closes analysis item D1).

**New dependencies [P]**, each tied to a Spec requirement (Constitution V):

| Dependency | Requirement it serves |
|---|---|
| `zod` (4.x) | FR-018, FR-019: schema-based validation at module boundaries, typed results, no silent change of input |
| `postgres` (the postgres.js driver) | FR-005, FR-007, FR-011, edge cases: a server-side data-access connection with parameterized queries by default and transactions; integration tests against a real Postgres (Constitution VII) |
| `supabase` (CLI, dev dependency) | FR-005, FR-006, FR-008, FR-009: versioned SQL migrations, local database, clean-store reset. Approved as D-04b (open item 1) |
| `server-only` (only if Next does not resolve it without install; see open item 11) | FR-013, FR-015: build fails if server-only code reaches browser code |

No logging library, no ORM, no dependency-graph tool and no secret-scanning service is added. Layer rules use ESLint's built-in `no-restricted-imports`. Logging is a small module over standard output. The secret scan is a Node script.

**Storage**: PostgreSQL, one per environment (local, preview, production). No product tables. Change history lives in `supabase/migrations/`. See [data-model.md](./data-model.md) and [contracts/data-store.md](./contracts/data-store.md).

**Testing**: Vitest unit tests for the kernel (errors, validation, logging, configuration) and source scans; Vitest integration tests against a real local Postgres (`tests/db/`); a build-output scan; Playwright is Spec 001's. Test mix and rationale are in research Decision 9.

**Target Platform**: Server side of the Next.js application (Node.js runtime) plus GitHub Actions on Ubuntu runners. Hosting target and region are not chosen (D-16).

**Project Type**: Web application, single Next.js project (modular monolith, Constitution V).

**Performance Goals**: The full check set completes in under 10 minutes (Spec SC-008) through parallel CI jobs, npm caching and a 10-minute timeout per job.

**Constraints**: Server Components by default; secrets server-only; no change to user input during validation; log entries only from the approved field list; no product tables, no score or identity-verification structures; Postgres-portable SQL except the baseline's role names (open item 1).

**Scale/Scope**: 7 error kinds, 2 required settings, 1 baseline migration, 1 CI workflow with 3 jobs, about 10 kernel files, 5 contract documents.

## Constitution Check

*GATE: passed before research; re-checked after design (below).*

| Principle | Assessment |
|---|---|
| **I Product Integrity** | Pass. No public copy is added. The error messages are neutral. No recommendation, ranking or profitability wording. |
| **II Evidence & Verification** | Pass. No labels, evidence or identity structures. A catalog test fails if a table or column name suggests identity verification (SC-007). No groundwork. |
| **III Analytical Independence** | Pass. No analyzer exists. A catalog test fails on score-like names. The layer-rule configuration is data-driven so the "analyzer modules must not import each other" rule is one added entry later (FR-025). |
| **IV Security & Privacy** | Pass; this Spec implements much of IV. Secrets are server-only (`server-only` marker, boundary scan, build-output scan, `NEXT_PUBLIC_` name check). Input is validated on the server and never rewritten. Queries are parameterized by the driver. New tables deny access by default. Logs allow only approved fields and redact sensitive values. RLS policies for specific tables belong to the Specs that create them. |
| **V Modular Architecture** | Pass. Four layers with one-way dependencies, enforced by lint. Cross-module use only through typed contracts. Each new dependency is justified in the table above and decided in research. |
| **VI Bilingual & Accessible** | Pass. Error messages are dictionary keys translated by Spec 001. No user-facing string is hardcoded in the kernel. No UI is added. |
| **VII Quality & Verified Completion** | Pass. Critical rules (secrets, default deny, no sensitive logging, no score structures, layer rules) each have an automated test. The test mix is stated (research Decision 9). The checks run in CI; completion needs them to run, not just exist. |
| **VIII MVP Scope** | Pass. Only enablers for the three MVP features. No module for a specific feature, no analyzer folder, no product table. Empty module folders are not created. |
| **IX Spec-Driven** | Pass. Follows an approved, clarified Spec. Unresolved items are listed, not decided. |

**Framework rules**: Next docs read for `environment-variables`, `data-security`, `instrumentation`, `proxy` (request headers). Components stay Server Components. Nothing per-user is cached: the request identifier is read only in request-time code.

**Re-check after design**: no change. No violations, so Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-platform-kernel-data-foundation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── layers-and-checks.md
│   ├── errors-and-validation.md
│   ├── logging.md
│   ├── configuration-and-secrets.md
│   └── data-store.md
└── tasks.md          # created later by /speckit-tasks
```

### Source Code (repository root)

```text
.github/workflows/ci.yml              # checks, database and (when Spec 001 delivers it) e2e jobs
.env.example                          # placeholder values only; the one env file that may be committed
instrumentation.ts                    # register(): validates required settings at server start
supabase/
├── config.toml                       # local stack settings (excluded services)
├── seed.sql                          # synthetic data only (empty for now)
└── migrations/
    └── <timestamp>_baseline_default_deny.sql   # zero tables
platform/                             # shared kernel and infrastructure
├── errors/                           # AppError, seven kinds, safe mapping (any layer may import)
├── validation/                       # Zod helpers: parseInput, no-transform rule
├── logging/                          # logger, approved fields, redaction, security events
├── boundary/                         # handleBoundary(): normalise, log, return safe result
├── config/                           # server-only: loads and validates settings
└── db/                               # server-only: connection, health check, transactions, error mapping
modules/
└── README.md                         # layout rules for later Specs; no module is created here
scripts/
├── check-migrations.mjs              # CLI: file naming, begin/commit wrapper, order against main
├── scan-secrets.mjs                  # CLI: history and build-output secret scan
└── lib/                              # pure functions the CLIs call, unit-tested
tests/
├── unit/platform/                    # kernel tests, boundary scans, layer-rule tests
├── db/                               # integration tests and helpers.ts (harness, catalog fingerprint)
└── fixtures/                         # layers/ and migrations/ sources that deliberately violate rules
vitest.db.config.mts                  # integration test project (serial, node environment)
```

Changed existing files: `eslint.config.mjs` (layer rules; shared with Spec 001's literal-string rule), `package.json` (scripts, dependencies), `.gitignore` (keep `.env*` ignored, allow `.env.example`), `proxy.ts` (adds a request identifier to forwarded request headers; Spec 001 owns the file), `README.md` (setup instructions).

**Structure Decision**: single Next.js project. `app/` and `components/` stay presentation. Product code goes in `modules/<name>/{contracts,application,data}` in later Specs. Shared kernel and infrastructure sit in `platform/`. Spec 001's `i18n/` stays as presentation-supporting code.

## Key design points

1. **One check command** ([contracts/layers-and-checks.md](./contracts/layers-and-checks.md)): `npm run check` runs lint, `next build` (includes the type check) and the unit tests. `npm run check:ci` adds everything CI runs that needs no browser, so local and CI results match. CI runs `check`, plus the database job, the secret scan and (once Spec 001 provides `test:e2e`) a Chromium e2e job. Spec 001 owns the test runner scripts and configuration; this Spec owns `check`, CI and database tests.
2. **Pull request gate**: `.github/workflows/ci.yml` runs on every pull request. Making `main` require the checks is a GitHub setting, not a file. It is a documented one-time step and a manual verification (open item 5).
3. **Layers**: the shared kernel is cross-cutting and is not a fifth layer. Presentation (`app/`, `components/`) may call application code only. Application may call its own module's data code and other modules' `contracts`. Data access may call `platform/db`. `platform/db` and `platform/config` import nothing from the product. `platform/errors`, `validation` and `logging` are shared kernel any layer may import. Rules are a table in `eslint.config.mjs`; a test lints fixture sources and expects each forbidden import to fail.
4. **Errors**: `AppError` with one of seven kinds (data-model.md). Expected failures return `Result`; anything thrown is normalised at a boundary. User-facing text is a dictionary key, never an English sentence in code. HTTP status per kind is fixed in the contract.
5. **Validation**: Zod schemas parsed by `parseInput`. Schemas for user text must not use `trim`, `transform`, `catch` or `default`-based rewriting; a source scan enforces this. Failure returns `invalid_input` with field codes.
6. **Secrets**: `.env.local` stays ignored; `.env.example` is committed with placeholders. Required settings are validated in `instrumentation.ts` `register()`, which Next runs once when the server starts, so a missing setting stops startup with its name. `platform/config` and `platform/db` carry `import "server-only"`. A scan walks every `"use client"` file's imports and fails if one reaches a server-only file. A build-output scan fails if any server-only setting value or the test sentinel appears in browser-delivered files.
7. **Data store**: baseline migration makes new tables deny-by-default (research Decision 2). `scripts/check-migrations.mjs` enforces name pattern, strictly increasing versions against `main`, and a `begin;` ... `commit;` wrapper so a failed change leaves nothing half applied. Database tests rebuild a fresh database ten times from the migration files and compare a catalog fingerprint (SC-003). CI also runs the CLI's own reset and a second `migration up` to prove a repeat is a no-op.
8. **Logging**: `logger.<level>(event, fields)` writes one JSON line to standard output. Only approved fields survive; the rest are dropped and counted. Redaction runs on approved values too. `logSecurityEvent` accepts only catalogued event names (`auth.sign_in_failed`, `access.denied`, `evidence.accessed`). The logger never throws.
9. **Request identifier**: `proxy.ts` replaces any incoming `x-request-id` with a fresh UUID in the forwarded request headers. `requestLogger()` reads it with `headers()` in request-time code and falls back to a new UUID where the proxy did not run. It is never called during prerendering.
10. **Environments**: `APP_ENV` is `local`, `preview` or `production`. Each environment has its own `DATABASE_URL`. Credentials are set in the host's configuration, never in the repository. The preview store is rebuilt from migrations and holds synthetic data only (Spec clarification).

## Dependencies and coordination

- **Spec 001 (Bilingual shell)**:
  - **Test runner ownership (closes D1)**: Spec 001 tasks T002 to T008 install and configure Vitest, Playwright and the `test` and `test:e2e` scripts. Spec 002 adds `check`, `test:db`, CI and the foundation's own tests, and starts after Spec 001's T006.
  - **Error kinds**: Spec 001 supplies the dictionary entries `errors.invalidInput`, `notSignedIn`, `notAllowed`, `notFound`, `conflict`, `temporarilyUnavailable`, `unexpected` (its T010 and T011).
  - **Validation message keys**: this Spec adds `forms.validation.*` keys (required, tooShort, tooLong, invalidFormat, invalidOption) to both dictionaries in a Spec 002 task, after Spec 001 T010 and T011.
  - **Shared files, never edited in parallel**: `eslint.config.mjs`, `package.json`, `proxy.ts`, `.gitignore`.
  - **Non-page routes**: Spec 001's proxy turns every non-prefixed page address into a 404. A later route handler such as an authentication callback needs an explicit exemption in `resolveRoute`. Recorded as open item 9 for the first Spec that adds one.
- **Spec 003 and later**: product modules follow `modules/<name>/{contracts,application,data}`, add migrations, and add allowed tables to the SC-007 allow-list through a reviewed change.

## Open items (not decided by this plan)

| # | Item | Needed from | Needed before |
|---|---|---|---|
| 1 | ~~D-04b: adopt Supabase or plain Postgres~~ **Resolved 2026-12-12**: Supabase CLI and local stack. | Product Lead | Done |
| 2 | ~~D-10: Zod as the validation library~~ **Approved 2026-12-12**: Zod validates data at module boundaries. | Maintainer | Done |
| 3 | ~~`postgres` as the server-side driver~~ **Approved 2026-12-12**: postgres.js for parameterized queries and transactions. Zod validates data; postgres.js talks to the database; their responsibilities stay separate. | Maintainer | Done |
| 4 | ~~Docker on every maintainer machine~~ **Accepted 2026-12-12**. | Maintainer | Done |
| 5 | GitHub plan and repository visibility must support required status checks on `main`. **Answer 2026-12-12: no or not sure.** Until the plan or visibility changes, the pull request gate is not enforced by GitHub (Spec FR-002 is only partly met: the workflow runs, but a failure cannot block a merge). The owner decides: upgrade the plan, change visibility, or accept review-only enforcement. | Repository owner | Release of this Spec |
| 6 | Secret scan: the Node script is proposed. Consider gitleaks later (third-party tool, licence terms for organisations). | Maintainer | Optional |
| 7 | Pull request CI runs the Chromium e2e project only; the full browser matrix runs on `main`. Confirm against SC-008. | Maintainer | When Spec 001 adds e2e |
| 8 | ~~Node version for CI~~ **Decided 2026-12-12** with Spec 001 open item 6: Node 24.15 or newer; CI uses Node 24 | Maintainer | Dependency install |
| 9 | Non-page routes (API handlers, authentication callbacks) and Spec 001's 404 rule | First Spec adding one | That Spec |
| 10 | D-16 hosting target and region, log retention and log access | Product Lead | Phase 7 or before production |
| 11 | ~~`server-only` resolution and Vitest alias~~ **Settled 2026-12-14**: Next resolves it without the package; Vitest aliases it to an empty module. | Implementer | Done |
| 12 | ~~Pin policy for GitHub Actions~~ **Applied 2026-12-14**: only first-party actions, at `@v7`; a test enforces the rule. | Maintainer | Done |

Status on 2026-12-14: items 5, 6, 7, 9 and 10 are still open. For item 7, the `e2e` job runs Chromium on pull requests and on `main`; the full browser matrix is not run in CI.

### Constitution Check against the delivered code (2026-12-14)

| Principle | Result |
|---|---|
| I to III | Pass. No public copy beyond five form messages; no score, identity or analyzer structure (name search and catalog test). |
| IV | Pass. Server-only secrets with three automatic checks, strict validation that never rewrites input, parameterized queries, default deny, approved-field logging. Table policies belong to the Specs that add tables. |
| V | Pass. Layers enforced by lint. New dependencies: `zod`, `postgres`, `supabase` (development). |
| VI | Pass. New messages are in both dictionaries. |
| VII | Pass locally (unit, database and end-to-end tests). CI has not run yet. |
| VIII | Pass. `modules/` holds only `README.md`; `public` has no tables. |
| IX | Differences from the contracts are recorded in `research.md`, "Implementation record". |

## Complexity Tracking

No Constitution violations. Nothing to justify.
