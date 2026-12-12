---

description: "Task list for Platform Kernel & Data Foundation"
---

# Tasks: Platform Kernel & Data Foundation

**Input**: Design documents from `/specs/002-platform-kernel-data-foundation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. **Spec 001 must have delivered its test runner and scripts (its T002 to T008) before Phase 2 starts.**

**Tests**: Requested. The Constitution (VII) and Spec FR-004 require automated tests for the foundation's rules. Test tasks come first and must fail before the implementation.

**Organization**: Grouped by user story. This is an enabler Spec: the "users" are maintainers.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 to US5, from `spec.md`
- Constrained fields are cited as `data-model.md <Entity>.<Field>`.

## Not decided by this task list

Tasks proceed on the plan's stated proposals. These need an answer before the task shown (plan.md "Open items").

| # | Open item (plan.md) | Affects |
|---|---|---|
| 1 | ~~D-04b~~ **Resolved 2026-12-12**: Supabase CLI and local stack | Done |
| 2 | ~~D-10~~ **Approved 2026-12-12**: Zod | Done |
| 3 | ~~Driver~~ **Approved 2026-12-12**: postgres.js | Done |
| 4 | ~~Docker~~ **Accepted 2026-12-12** | Done |
| 5 | GitHub plan and visibility. **Answer 2026-12-12: no or not sure.** Required checks cannot be relied on; owner decides the remedy | T062 |
| 6 | Secret scan is a Node script; gitleaks later is optional | T040 |
| 7 | Pull request CI runs the Chromium e2e project only | T063 |
| 8 | Node version for CI follows Spec 001 open item 6 | T012 |
| 9 | Non-page routes versus Spec 001's 404 rule | Later Spec |
| 10 | D-16 hosting, region, log retention and access | Not in this Spec |
| 11 | Whether `server-only` resolves without installing the package | T004, T007 |
| 12 | GitHub Actions pin policy | T012, T030 |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Decisions recorded, prerequisites confirmed, dependencies installed.

- [ ] T001 Re-read the installed Next.js docs before writing code, as `AGENTS.md` requires: `node_modules/next/dist/docs/app/guides/instrumentation.md`, `api-reference/file-conventions/instrumentation.md`, `guides/environment-variables.md`, `guides/data-security.md`, `api-reference/file-conventions/proxy.md` (request headers), `api-reference/file-conventions/error.md`. Note any difference from `specs/002-platform-kernel-data-foundation/research.md` in that file.
- [x] T002 Record the answers to plan open items 1 to 5 (D-04b, D-10, driver, Docker, GitHub plan) in `specs/002-platform-kernel-data-foundation/research.md` under a new heading "Decisions recorded". Done 2026-12-12: items 1 to 4 approved, item 5 recorded as a risk. If open item 1 goes against Supabase, stop and revise Decision 2 and the data-store contract before continuing.
- [ ] T003 Confirm Spec 001 prerequisites exist: `test` script and `vitest.config.mts` (its T003 to T006) and the ESLint configuration in `eslint.config.mjs` (its T008). If any is missing, stop and finish Spec 001 first.
- [ ] T004 Install `zod`, `postgres` and `supabase` (dev dependency) in `package.json`. Then run the `server-only` spike: confirm whether `import "server-only"` resolves without installing the package; install `server-only` only if it does not; record the outcome under plan open item 11 in `specs/002-platform-kernel-data-foundation/research.md`. (depends on T002, T003)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The error core and the configuration loader that every story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T005 [P] Write failing unit tests in `tests/unit/platform/errors.test.ts` for the error core: the seven kinds, `statusFor`, `messageKeyFor`, `fieldKeyFor`, `toAppError` (an `AppError` passes through; any other value becomes `unexpected`), and `toPublicError` containing only the kind and field codes. Include the leak test: errors carrying a stack, SQL text, a provider message and an internal id must not appear in the serialised public error or the resolved key (Spec FR-004, FR-021, SC-005).
- [ ] T006 Create `platform/errors/` (`kinds.ts`, `app-error.ts`, `result.ts`, `index.ts`) per `contracts/errors-and-validation.md`, using `data-model.md` `Error Kind.Code`, `Error Kind.MessageKey`, `Error Kind.HttpStatus`, `Error Kind.LogLevel` and `Error Kind.FieldCodes`. The module imports nothing from `app`, `components`, `modules` or the dictionary. (depends on T005)
- [ ] T007 Create `tests/fixtures/empty-module.ts` and add a `resolve.alias` in `vitest.config.mts` that maps `server-only` to it, so server-only modules can be imported in unit tests (outcome of T004). Edit only the alias; the file is shared with Spec 001. (depends on T004)
- [ ] T008 [P] Write failing unit tests in `tests/unit/platform/config.test.ts` for `loadServerEnv`: valid settings parse; a missing `Environment.APP_ENV` or `Environment.DATABASE_URL` throws an error listing `<NAME>: missing`; an invalid value lists `<NAME>: invalid <reason>`; no setting value ever appears in the message (use a recognisable fake secret and assert it is absent); `Environment.LOG_LEVEL` defaults to `info`; the result is cached. (Spec FR-014)
- [ ] T009 Create `platform/config/env.ts` and `platform/config/index.ts` (starting with `import "server-only"`) with a Zod schema for the settings in `data-model.md` `Environment.APP_ENV`, `Environment.Name`, `Environment.DATABASE_URL` and `Environment.LOG_LEVEL`, and `loadServerEnv()` per `contracts/configuration-and-secrets.md`. Error messages come from the schema issues' paths and a fixed reason list, never from received values. (depends on T004, T007, T008)

**Checkpoint**: Error core and configuration loader exist and are unit-tested; the stories can now start.

---

## Phase 3: User Story 1 - Every change is checked automatically before it is accepted (Priority: P1) 🎯 MVP

**Goal**: One command runs lint, build with type check and tests, and the same checks run on every pull request.

**Independent Test**: Run `npm run check` on the clean project and see it pass. Introduce a style error, a type error and a failing test one at a time and see each fail with a message naming the problem (quickstart section 3, first three rows).

### Tests for User Story 1

- [ ] T010 [P] [US1] Write a failing unit test in `tests/unit/platform/ci-config.test.ts` that reads `package.json` and `.github/workflows/ci.yml` as text (no YAML dependency) and asserts: `scripts.check` runs `lint`, then `build`, then `test` in that order; `scripts.check:ci` (present once T041 adds it) also runs `check:secrets`, `check:migrations` and `test:db`; the workflow triggers on `pull_request` and on `push` to `main`; it sets `permissions: contents: read`; every job has `timeout-minutes` of 10 or less; every `uses:` line is a first-party action pinned to a major tag or a third-party action pinned to a 40-character commit SHA (Spec FR-001, FR-002, SC-008; plan open item 12).

### Implementation for User Story 1

- [ ] T011 [US1] Add the `check` script to `package.json`: `npm run lint && npm run build && npm run test`. (depends on T003)
- [ ] T012 [US1] Create `.github/workflows/ci.yml` with the `checks` job from `contracts/layers-and-checks.md`: checkout, `actions/setup-node` with Node 24 and npm cache (plan open item 8), `npm ci`, `npm run check`. `permissions: contents: read`, `timeout-minutes: 10`, triggers as in T010. Other jobs are added by T030, T041 and T063. (depends on T010, T011)
- [ ] T013 [US1] Replace the starter text in `README.md` with the setup instructions a new maintainer needs to run all checks from a fresh copy: prerequisites, `npm ci`, how to run `npm run check` and, before opening a pull request, `npm run check:ci` (added by T041), and a link to `specs/002-platform-kernel-data-foundation/quickstart.md` (Spec FR-003). Sections for database and environments are added by T031. (depends on T011)
- [ ] T014 [US1] Run `npm run check` on the clean project and fix any failure in files this Spec owns. Then perform the style, type and failing-test drills from quickstart section 3, confirming each fails with a message naming the problem, and revert each. Run this before other stories' failing tests are added, or run only the US1 tests, because later stories write failing tests first by design. (depends on T012)

**Checkpoint**: A maintainer can run one command and the same check runs on every pull request. This is the MVP slice.

---

## Phase 4: User Story 2 - Data structure changes are controlled, repeatable and safe (Priority: P1)

**Goal**: An ordered, reviewed history of changes builds the store from empty, deterministically, with default-deny and no product structures.

**Independent Test**: Build a store from empty twice and see identical results; a broken change leaves nothing half applied; a new table denies access by default; the public schema has no tables.

### Tests for User Story 2

- [ ] T015 [P] [US2] Write failing unit tests in `tests/unit/platform/migrations-check.test.ts` for the pure function `checkMigrations(files, mainVersions)` in `scripts/lib/check-migrations.mjs`. Cases: a name not matching `data-model.md` `Change History.FileName`; a duplicate version; a version not strictly greater than the newest on `main` (`Change History.Version`); a file not starting with `begin;` or not ending with `commit;` (`Change History.Atomicity`); an already-merged file that was modified (`Change History.Direction`); files outside `supabase/migrations/` (`Change History.Location`).
- [ ] T016 [US2] Create the database test harness: `vitest.db.config.mts` (node environment, serial execution, `tests/db/` only, the `server-only` alias from T007), `tests/db/helpers.ts` (admin connection from `Environment.DATABASE_URL`, create and drop a uniquely named temporary database, apply a migration file as a single simple query, `fingerprint(db)` returning a stable catalog summary of tables, columns, constraints, indexes, policies, privileges and triggers), and `tests/fixtures/migrations/broken.sql` (a valid first statement followed by an invalid one, wrapped in `begin;` and `commit;`). The harness reads `DATABASE_URL` from the environment or, if unset, from `supabase status -o env` in memory only, never writes it to a file, and refuses to run unless the host is `localhost` or `127.0.0.1` and `APP_ENV` is `local` or unset (`contracts/data-store.md`). (depends on T009)
- [ ] T017 [P] [US2] Write failing database tests in `tests/db/replay.test.ts`: build ten fresh databases by applying every file in `supabase/migrations/` in order and assert all ten fingerprints are identical and the structure has no table and no seed row (Spec FR-006, SC-003; `Change History.Content`). (depends on T016)
- [ ] T018 [P] [US2] Write failing database tests in `tests/db/atomic.test.ts`: applying `tests/fixtures/migrations/broken.sql` fails, the error names the file, and the fingerprint is the same as before (Spec FR-007; `Change History.Atomicity`). (depends on T016)
- [ ] T019 [P] [US2] Write failing database tests in `tests/db/default-deny.test.ts`: after applying the migrations, create a throwaway table in `public`; assert Row Level Security is enabled on it and the API roles cannot select, insert, update or delete; drop it afterwards (Spec FR-011, Constitution IV). (depends on T016)
- [ ] T020 [P] [US2] Write failing database tests in `tests/db/no-product-structures.test.ts` and `tests/db/allowed-tables.ts` (empty list): `public` has no table outside the list, and no table, column or index name contains `trust_score`, `composite`, `overall_score`, `identity_verif`, `kyc` or `national_id` (Spec FR-012, SC-007; Constitution II, III, VIII). (depends on T016)
- [ ] T021 [P] [US2] Write failing unit tests in `tests/unit/platform/db-errors.test.ts` for `mapDbError`: connection refused, timeout, host not found, Postgres class `08`, `57P01` and `53300` become `temporarily_unavailable`; `23505` becomes `conflict`; anything else becomes `unexpected`; the original message never appears in the public error (`contracts/errors-and-validation.md` database error mapping). (depends on T006)
- [ ] T022 [P] [US2] Write failing database tests in `tests/db/unreachable.test.ts` and `tests/db/transaction.test.ts`: `checkDatabase()` against a closed port returns `temporarily_unavailable` within its 3-second timeout; a throw inside `withTransaction` rolls back an earlier write made with a temporary table (Spec edge cases on unreachable store and partial change). (depends on T016)
- [ ] T023 [P] [US2] Write failing unit tests in `tests/unit/platform/seed-data.test.ts`: `supabase/seed.sql` and everything under `tests/fixtures/` contain no email address outside `@example.test`, no phone-number-shaped value, and no `postgres://` URL with a password (Spec FR-010; `Environment.Data`).

### Implementation for User Story 2

- [ ] T024 [US2] Create `supabase/config.toml` (run the CLI's init, then exclude every service not needed for the database so startup stays within the time budget, plan Decision 10) and an empty `supabase/seed.sql` with a comment saying seed data is synthetic only, in line with `data-model.md` `Environment.Data` and `Environment.Store`. (depends on T002, T004)
- [ ] T025 [US2] Create the baseline migration `supabase/migrations/<timestamp>_baseline_default_deny.sql` per `contracts/data-store.md`: revoke default privileges for the API roles on `public` and add the event trigger that enables Row Level Security on new tables, with no table and no row. Follow `data-model.md` `Change History.FileName`, `Change History.Version`, `Change History.Atomicity` and `Change History.Content`. Confirm the SQL against the local stack with the tests from T017 to T020. (depends on T024, T017, T018, T019, T020)
- [ ] T026 [US2] Create `scripts/lib/check-migrations.mjs` and the CLI `scripts/check-migrations.mjs` (fetches versions from `origin/main`) implementing the checks in `contracts/data-store.md` (Spec FR-005), citing `data-model.md` `Change History.Location`, `Change History.FileName`, `Change History.Version`, `Change History.Direction` and `Change History.Atomicity`. (depends on T015)
- [ ] T027 [P] [US2] Create `platform/db/errors.ts` with `mapDbError(error)` returning an `AppError` per the mapping table in `contracts/errors-and-validation.md`. (depends on T006, T021)
- [ ] T028 [US2] Create `platform/db/` (`client.ts`, `health.ts`, `transaction.ts`, `index.ts`, each starting with `import "server-only"`): `getSql()` creating the connection lazily from `loadServerEnv()`, `checkDatabase()` with a 3-second timeout returning `temporarily_unavailable` on failure, and `withTransaction(fn)` that commits on success and rolls back on any throw, per `contracts/data-store.md`. Use only the driver's parameterized templates. (depends on T009, T022, T027)
- [ ] T029 [US2] Add the scripts `db:start`, `db:stop`, `db:reset`, `db:new`, `test:db` (`vitest run --config vitest.db.config.mts`) and `check:migrations` to `package.json` per `contracts/layers-and-checks.md`. `db:reset` implements `data-model.md` `Environment.Rebuild` for the local environment. (depends on T016, T026)
- [ ] T030 [US2] Add the `database` job to `.github/workflows/ci.yml` per `contracts/layers-and-checks.md` (Spec FR-008): `fetch-depth: 0`, the database URL taken from the CLI's status output into an environment variable inside the job (never from a committed file), `npm run check:migrations`, `db:start`, `npm run test:db`, `db:reset`, then the CLI's migration-up step which must apply nothing (`data-model.md` `Change History.AppliedOnce`), then stop. Same permissions, timeout and pin policy as T012. (depends on T012, T029)
- [ ] T031 [US2] Extend `README.md` with the database section: Docker prerequisite, `db:*` commands, and the per-environment table from `data-model.md` `Environment.Store`, `Environment.Credentials`, `Environment.Data` and `Environment.Rebuild` (names only; no values). (depends on T013, T029)
- [ ] T032 [US2] Run `npm run db:start`, `npm run db:reset`, `npm run test:db` and `npm run check:migrations`; run the CLI's migration-up a second time and confirm it applies nothing; fix failures in `supabase/`, `platform/db/` and `scripts/`. Then run the migration drills from quickstart section 3 (missing `begin;`, older timestamp, a table named `trust_score`) and revert each. (depends on T025, T028, T030)

**Checkpoint**: The store rebuilds identically from the history, fails safely, denies by default and holds no product structures.

---

## Phase 5: User Story 3 - Secrets stay on the server (Priority: P1)

**Goal**: Secrets come from configuration outside the code, stay server-only, and a missing required setting stops start-up with a clear message.

**Independent Test**: Start the application without `DATABASE_URL` and see it refuse, naming the setting and printing no value. Search the build output and history for the test sentinel and find nothing.

### Tests for User Story 3

- [ ] T033 [P] [US3] Write failing unit tests in `tests/unit/platform/instrumentation.test.ts`: `register()` calls `loadServerEnv()` only when `NEXT_RUNTIME` is `nodejs`; with a required setting missing it throws an error that names the setting and contains no value (Spec FR-014). (depends on T009)
- [ ] T034 [P] [US3] Write failing unit tests in `tests/unit/platform/env-files.test.ts`: `git check-ignore` reports `.env`, `.env.local` and `.env.production` as ignored and `.env.example` as not ignored; `.env.example` lists every field in `data-model.md` `Environment.APP_ENV`, `Environment.DATABASE_URL` and `Environment.LOG_LEVEL` and holds only placeholder values (Spec FR-015).
- [ ] T035 [P] [US3] Write failing unit tests in `tests/unit/platform/server-boundary.test.ts`: read every file whose first statement is `"use client"`, follow its static imports with the TypeScript compiler API, and fail if the walk reaches a file containing `import "server-only"`. Include a fixture file proving the failure (Spec FR-015, SC-002).
- [ ] T036 [P] [US3] Write failing unit tests in `tests/unit/platform/public-env-names.test.ts`: fail on any `NEXT_PUBLIC_` name containing `SECRET`, `KEY`, `TOKEN`, `PASSWORD`, `SERVICE_ROLE` or `DATABASE` in source files and `.env.example` unless it is on the allow-list in `tests/unit/platform/public-env-allowlist.ts` (create it empty; names containing `SECRET`, `PASSWORD` or `SERVICE_ROLE` fail even if listed); fail on `process.env` use outside `platform/config` and `instrumentation.ts` except `NEXT_RUNTIME` and `NODE_ENV` (Spec FR-013, FR-015).
- [ ] T037 [P] [US3] Write failing unit tests in `tests/unit/platform/scan-secrets.test.ts` for the pure functions in `scripts/lib/scan-secrets.mjs`: find a server-only setting value and the sentinel in a set of files; find private-key headers, connection strings with a password and JWT-shaped tokens in a history text, while ignoring the placeholder `postgresql://USER:PASSWORD@localhost:5432/DATABASE` (password exactly `PASSWORD`); report the file and pattern name; never include the matched value in the report (Spec SC-004).

### Implementation for User Story 3

- [ ] T038 [US3] Create `instrumentation.ts` at the repository root exporting `register()`: when `process.env.NEXT_RUNTIME === "nodejs"`, import `platform/config` and call `loadServerEnv()`, following `node_modules/next/dist/docs/app/api-reference/file-conventions/instrumentation.md`. Spike: run `npm run build` without any settings and record in `research.md` whether `register()` runs during the build (contract: configuration and secrets, start-up check and the build). (depends on T033)
- [ ] T039 [US3] Create `.env.example` with every setting from `data-model.md` `Environment.APP_ENV`, `Environment.DATABASE_URL` and `Environment.LOG_LEVEL`, placeholder values only, and add the exception `!.env.example` to `.gitignore` (keeping `.env*` ignored). Shared file with Spec 001: edit only these lines. (depends on T034)
- [ ] T040 [US3] Create `scripts/lib/scan-secrets.mjs` and the CLI `scripts/scan-secrets.mjs` with `--build` (searches `.next/static/` and `public/` for server-only setting values and `TT_SECRET_SENTINEL`) and `--history` (searches `git log -p --all` for the sentinel and high-confidence patterns) per `contracts/configuration-and-secrets.md`, ignoring the placeholder connection string. Exit non-zero on any match and print file and pattern name only. (depends on T037)
- [ ] T041 [US3] Add the `check:secrets` and `check:ci` scripts to `package.json` (`check:ci` runs `check`, `check:secrets`, `check:migrations` and `test:db`), and add a step to the `checks` job in `.github/workflows/ci.yml` that sets a random `TT_SECRET_SENTINEL` before `npm run build` and runs `npm run check:secrets` afterwards. If the T038 spike shows the build runs `register()`, also set `APP_ENV=local` and the `.env.example` placeholder `DATABASE_URL` in that job's `env`. (depends on T012, T029, T038, T040)
- [ ] T042 [US3] Run the checks and fix failures in `instrumentation.ts`, `platform/config/` and `scripts/`. Then perform the secret drills from quickstart section 3 and revert each: remove `DATABASE_URL` and start the server and see it refuse by name; rename a setting to `NEXT_PUBLIC_API_SECRET`; temporarily reference the sentinel from a client component and see `check:secrets` fail; remove `!.env.example` from `.gitignore`. (depends on T038, T039, T041)

**Checkpoint**: Missing settings stop start-up safely and three automatic checks keep secrets out of browser code, build output and history.

---

## Phase 6: User Story 4 - Business rules are separated from the interface, and errors are predictable (Priority: P2)

**Goal**: Four layers with one-way dependencies enforced by lint, validated typed boundaries that never rewrite input, and safe translated errors.

**Independent Test**: Import data access from interface code and see the checks fail. Trigger each of the seven error kinds and see a safe translated key and no technical detail.

### Tests for User Story 4

- [ ] T043 [P] [US4] Write failing unit tests in `tests/unit/platform/validation.test.ts` for `parseInput`: success returns text unchanged (leading and trailing spaces, angle brackets); failure returns `invalid_input` with codes `required`, `too_short`, `too_long`, `invalid_format`, `invalid_option` per `data-model.md` `Error Kind.FieldCodes`; extra keys are rejected; a rejected value is never echoed (Spec FR-018, FR-019). (depends on T006)
- [ ] T044 [P] [US4] Write failing unit tests in `tests/unit/platform/no-transform.test.ts`: scan files under `modules/` and `platform/` that import `zod` and fail on `.trim(`, `.transform(`, `.catch(`, `.default(`, `.toLowerCase(` and `.toUpperCase(` unless the line carries `// allow-transform: <reason>`; include a fixture proving the failure (Spec FR-019).
- [ ] T045 [P] [US4] Write failing unit tests in `tests/unit/platform/layers.test.ts` with fixture sources in `tests/fixtures/layers/`: lint each fixture with `ESLint.lintText` and a virtual file path and assert an error for each forbidden import in `contracts/layers-and-checks.md` (for example `app/x.tsx` importing `@/platform/db`, `components/y.tsx` importing `@/modules/groups/data/queries`, `platform/errors/z.ts` importing `@/app/page`, and a relative `../` bypass); assert allowed imports pass; add a test that appends a temporary analyzer-independence row to the rule table and sees it enforced (Spec FR-016, FR-017, FR-025).
- [ ] T046 [P] [US4] Write failing unit tests in `tests/unit/platform/boundary.test.ts` for `handleBoundary`: a returned `Result` passes through; a thrown value becomes a public error of the right kind; exactly one failure line is logged with `Error Kind.LogLevel`; nothing but kind and field codes reaches the caller; a database outage gives `temporarily_unavailable`, never `unexpected` (Spec FR-020, FR-021). (depends on T006)
- [ ] T047 [P] [US4] Write failing unit tests in `tests/unit/platform/error-keys.test.ts`: both `i18n/dictionaries/en.json` and `ar.json` contain the seven `Error Kind.MessageKey` entries and one `forms.validation.*` entry for each code in `Error Kind.FieldCodes`, with the same key paths (Spec SC-005). (depends on T006)

### Implementation for User Story 4

- [ ] T048 [US4] Create `platform/validation/` (`parse-input.ts`, `codes.ts`, `index.ts`) per `contracts/errors-and-validation.md`: `parseInput(schema, raw)` returning `Result`, strict objects, Zod issue codes mapped to the field codes in `data-model.md` `Error Kind.FieldCodes`, no value echoed. (depends on T043, T004)
- [ ] T049 [US4] Add the layer rule table to `eslint.config.mjs` as data and apply it with `no-restricted-imports` (alias and `../` imports), per `contracts/layers-and-checks.md`. Edit only the new block; the file is shared with Spec 001's literal-string rule. (depends on T045)
- [ ] T050 [P] [US4] Create `modules/README.md` per `contracts/layers-and-checks.md` (folder layout, import table, contracts-only cross-module rule, allowed-tables and Row Level Security rule). It is the only file in `modules/`. No module folder is created.
- [ ] T051 [US4] Add the `forms.validation.*` keys (`required`, `tooShort`, `tooLong`, `invalidFormat`, `invalidOption`) to `i18n/dictionaries/en.json` and `ar.json` using `data-model.md` `Error Kind.FieldCodes`, and confirm both files still have the same key paths and placeholders. Needs Spec 001's dictionaries (its T010 and T011). (depends on T047)
- [ ] T052 [US4] Create `platform/boundary/handle-boundary.ts` and `index.ts` per `contracts/errors-and-validation.md`: run the function, normalise failures with `toAppError`, log one entry with `Error Kind.LogLevel`, `Error Kind.Code` and the event name, and return a public error. **Starts after T056 (the logger).** (depends on T046, T048, T056)
- [ ] T053 [US4] Run T043 to T047 and fix failures in `platform/`, `eslint.config.mjs` and `i18n/dictionaries/`. Perform the layer drills from quickstart section 3 (import `@/platform/db` from `app/`, import `@/platform/config` from a `"use client"` file) and revert each. (depends on T049, T051, T052)

**Checkpoint**: Layers, validation, error handling and the boundary adapter are in place and enforced.

---

## Phase 7: User Story 5 - Operational events are logged safely (Priority: P3)

**Goal**: Structured, request-linked log entries that can only contain approved fields, with sensitive values redacted.

**Independent Test**: Trigger a request that logs and confirm a request identifier and event. Push sensitive samples through the logger and confirm none appears.

### Tests for User Story 5

- [ ] T054 [P] [US5] Write failing unit tests in `tests/unit/platform/logging.test.ts` per the verification table in `contracts/logging.md`: the same `requestId` on every entry of one logger; unapproved fields (`reviewText`, `token`, `email`) are dropped and `droppedFieldCount` is 3; bearer tokens, JWT-shaped strings and connection strings are redacted or marked invalid; strings capped at 200 characters; a throwing sink does not throw to the caller and writes a fallback line; `logSecurityEvent` accepts only the three catalogued names and logs at `warn`; level filtering; and the SC-006 sample set (token, credential, review text, evidence content) never appears in captured output. (depends on T006)
- [ ] T055 [P] [US5] Write a failing unit test in `tests/unit/platform/proxy-request-id.test.ts` that calls Spec 001's `proxy` with a `NextRequest` carrying a client-supplied `x-request-id` and asserts the forwarded request headers carry a fresh UUID instead, and that an existing redirect or rewrite result is otherwise unchanged. If the headers cannot be inspected in the unit environment, record that and cover it with a Playwright check once Spec 001 delivers e2e (Spec FR-022).

### Implementation for User Story 5

- [ ] T056 [US5] Create `platform/logging/` (`fields.ts`, `redact.ts`, `logger.ts`, `request-logger.ts`, `security-events.ts`, `index.ts`) per `contracts/logging.md` (Spec FR-023, FR-024): only the approved fields `Log Entry.time`, `Log Entry.level`, `Log Entry.event`, `Log Entry.requestId`, `Log Entry.errorKind`, `Log Entry.outcome`, `Log Entry.lang`, `Log Entry.route`, `Log Entry.status`, `Log Entry.durationMs`, `Log Entry.environment`, `Log Entry.securityEvent` and `Log Entry.droppedFieldCount`; the processing order in the contract; `requestLogger()` reading `x-request-id` with `headers()` and falling back to a new UUID; `configureLogger({ level, environment })` so the kernel does not import `platform/config`. It never throws. (depends on T054)
- [ ] T057 [US5] Update `instrumentation.ts` so that after `loadServerEnv()` it calls `configureLogger` with `data-model.md` `Environment.LOG_LEVEL` and `Environment.Name`. (depends on T038, T056)
- [ ] T058 [US5] Edit `proxy.ts` (owned by Spec 001) so every request that passes through or is rewritten carries a freshly generated `x-request-id` in the forwarded request headers, replacing any client value, using `crypto.randomUUID()` and no shared module, per `contracts/logging.md`. Do not change the redirect, rewrite or matcher behaviour. Needs Spec 001's T015. (depends on T055)
- [ ] T059 [US5] Run T054 and T055 and fix failures in `platform/logging/` and `proxy.ts`. Perform the drill from quickstart section 3 (pass `{ reviewText }` to the logger and see it dropped and counted) and revert. If Spec 001's e2e suite exists, run it to confirm `proxy.ts` behaviour is unchanged. (depends on T056, T057, T058)

**Checkpoint**: All five stories are independently verifiable.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Verification across stories and the items that need an owner or a decision.

- [ ] T060 [P] Review for scope (Spec FR-026, SC-007): search the repository for product tables, score or composite names, identity-verification names, analyzer folders and any groundwork for features outside the three MVP features; confirm `modules/` holds only `README.md` and `public` has no tables; record the result in `specs/002-platform-kernel-data-foundation/checklists/manual-review.md`.
- [ ] T061 Perform every failure drill in `specs/002-platform-kernel-data-foundation/quickstart.md` section 3 and confirm each fails as stated, then revert each (Spec SC-002).
- [ ] T062 Have the repository owner check whether the GitHub plan and visibility support "require status checks to pass" on `main` (the answer so far is no or not sure, open item 5). If they do, enable it for the job names `checks` and `database` (and `e2e` once T063 is done), then open a test pull request that breaks lint and confirm the merge is blocked. If they do not, record the owner's decision (upgrade the plan, change visibility, or accept review-only enforcement) and note that Spec FR-002 is then only partly met. Record the result and date in `specs/002-platform-kernel-data-foundation/checklists/manual-review.md`. This changes repository settings, so the owner performs it. (Spec FR-002)
- [ ] T063 Add the `e2e` job (Chromium project of `npm run test:e2e`, same permissions and timeout) to `.github/workflows/ci.yml` once Spec 001 provides the `test:e2e` script (plan open item 7). Blocked until then.
- [ ] T064 Have a maintainer who did not write the setup follow only `README.md` on a fresh clone to a passing `npm run check`, and record who and how long (target under 30 minutes), noting separately the time spent installing Docker and pulling the database images, in `specs/002-platform-kernel-data-foundation/checklists/manual-review.md` (Spec FR-003, SC-001).
- [ ] T065 Run `npm run check`, `npm run test:db`, `npm run check:secrets` and `npm run check:migrations`; fix any failure; record the results. Time a clean CI run and record it against the 10-minute target (Spec SC-008).
- [ ] T066 Compare the settings of local, preview and production by name only and confirm each has its own `DATABASE_URL` and no production credential exists outside production (Spec FR-009; `data-model.md` `Environment.Credentials`). Production and preview hosting are not chosen yet (D-16), so record "pending hosting" for any environment that does not exist, in `specs/002-platform-kernel-data-foundation/checklists/manual-review.md`.
- [ ] T067 Commit any `AGENTS.md` update written by `next dev` together with this work, as the Constitution's Development Workflow requires.
- [ ] T068 Update `specs/002-platform-kernel-data-foundation/plan.md` "Open items" with the final status of each item and re-run the Constitution Check against the delivered code.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T002 and T003 first. T004 needs both.
- **Foundational (Phase 2)**: needs Setup and Spec 001's T002 to T008. Blocks all stories.
- **User stories (Phases 3 to 7)**: all need Phase 2.
- **Polish (Phase 8)**: needs the stories you intend to ship. T062, T063 and T066 depend on people or on Spec 001 and may stay open without blocking the rest.

### User Story Dependencies

- **US1 (P1)**: needs only Phase 2. It creates `ci.yml` and the `check` script that later stories extend.
- **US2 (P1)**: needs US1's `ci.yml` for T030; the rest needs only Phase 2.
- **US3 (P1)**: needs Phase 2; T041 extends `ci.yml` from US1.
- **US4 (P2)**: needs Phase 2. **T052 (boundary adapter) needs the US5 logger (T056).** Run T054 and T056 before T052.
- **US5 (P3)**: needs Phase 2; T057 needs US3's `instrumentation.ts` (T038); T058 needs Spec 001's `proxy.ts` (its T015).

### Shared files (never edit in parallel)

`package.json` (T004, T011, T029, T041), `.github/workflows/ci.yml` (T012, T030, T041, T063), `eslint.config.mjs` (Spec 001 T008, then T049), `vitest.config.mts` (Spec 001, then T007), `.gitignore` (T039), `proxy.ts` (Spec 001 T015, then T058), `instrumentation.ts` (T038, T057), `README.md` (T013, T031), `i18n/dictionaries/*.json` (Spec 001, then T051).

### Within each story

Tests first and failing, then implementation, then wiring into shared files, then run and fix.

### Parallel opportunities

- Foundational: T005 and T008 together.
- US1: only T010 is parallel; the rest is a chain.
- US2: T015, T021, T023 together; after T016: T017, T018, T019, T020, T022 together.
- US3: T033, T034, T035, T036, T037 together.
- US4: T043, T044, T045, T046, T047 together; T050 any time.
- US5: T054 and T055 together.
- After Phase 2: US1, US2, US3, US4 (until T052) and US5 can run in parallel except for the shared files above.

### Parallel example: User Story 2 tests

```text
Task: "Replay tests in tests/db/replay.test.ts"
Task: "Atomic failure tests in tests/db/atomic.test.ts"
Task: "Default-deny tests in tests/db/default-deny.test.ts"
Task: "No product structures tests in tests/db/no-product-structures.test.ts"
Task: "Unreachable and transaction tests in tests/db/"
```

---

## Implementation Strategy

### MVP first

1. Phase 1 Setup, Phase 2 Foundational.
2. Phase 3 (US1): one command and a workflow that run the checks.
3. Stop and validate with quickstart section 2 (first row) and the first three drills.

Because US2 and US3 are also P1, ship US1 to US3 together as the first complete foundation. Nothing in a product Spec should start before the data store, configuration and check gate exist.

### Incremental delivery

1. Setup + Foundational.
2. US1, then US2 and US3.
3. US5's logger, then US4's boundary adapter (US4 tests, validation and layer rules can run earlier).
4. Polish; then the owner and decision items (T062, T063, T066) before the first product Spec starts.

### Notes

- This Spec creates no product data and no user-facing page. If a task seems to need either, stop and raise it (Constitution VIII).
- Do not run `supabase db push` or any command against preview or production; this Spec only touches the local database and CI's throwaway database.
