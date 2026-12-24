# Research: Platform Kernel & Data Foundation

**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md) | **Date**: 2026-12-12

Facts below come from the installed Next.js docs in `node_modules/next/dist/docs/` unless marked **[P]** (a proposal) or **[V]** (to be verified when implementing). No NEEDS CLARIFICATION markers remain. Technology choices are proposals until the open items in plan.md are approved.

## Decision 1: One check command and a GitHub workflow

- **Decision [P]**: `npm run check` = `npm run lint` + `npm run build` + `npm run test`. `next build` runs the type check, so no separate `tsc` step is needed. CI (`.github/workflows/ci.yml`) has three jobs that run in parallel: `checks` (check + secret scan), `database` (local Postgres tests) and `e2e` (added when Spec 001 provides `test:e2e`).
- **Rationale**: FR-001 asks for one defined set that runs the same way everywhere. A single script is also what the Constitution's merge gate lists (lint, build, tests). Parallel jobs keep the run under 10 minutes (SC-008).
- **Alternatives**: a separate `typecheck` script (duplicates what the build does); a task runner such as Turborepo or Make (new dependency, no stated need); running everything in one job (slower).
- **Facts**: `AGENTS.md` and the Constitution require lint, build and tests before merge. `package.json` today has only `dev`, `build`, `start`, `lint`.
- **Risk**: the branch rule that makes the checks mandatory is a GitHub setting. It cannot be committed. Private repositories on a free plan may not support it (plan open item 5).

## Decision 2: Data store and migrations

- **Decision [P]**: PostgreSQL through the **Supabase CLI** (`supabase` dev dependency). Migrations are SQL files in `supabase/migrations/<timestamp>_<name>.sql`, forward-only. Local database through `supabase start`. The first migration is a baseline with zero tables that sets default-deny.
- **Rationale**: the Constitution anticipates Supabase and requires RLS once it is adopted; the draft implementation plan (section 4.4) names CLI migrations. The Spec only needs "ordered, reviewed, versioned changes kept with code" (FR-005), which the CLI provides, including a tracked history so a change applies once (FR-007).
- **Default-deny baseline (FR-011) [V]**: the baseline migration (a) revokes default table privileges for the API roles on the `public` schema so a new table grants nothing, and (b) adds an event trigger that enables Row Level Security on every table created in `public`. With RLS on and no policy, access is denied. The exact SQL is confirmed against the local stack in a test that creates a throwaway table and checks that the API roles cannot read it.
- **Atomic change (FR-007)**: every migration file starts with `begin;` and ends with `commit;`, checked by `scripts/check-migrations.mjs`. A failed file then leaves no partial change. A database test applies a deliberately broken fixture and checks the catalog is unchanged and the error names the file.
- **Replay (FR-006, SC-003)**: a Vitest database test creates ten fresh databases on the local server, applies the files in order, and compares a catalog fingerprint (tables, columns, constraints, policies, privileges, triggers). CI also runs `supabase db reset` once and `supabase migration up` a second time, which must report nothing to apply (a repeat is a no-op).
- **Ordering conflicts**: the check script compares new file versions with those on `origin/main` and fails when a version is duplicated or not greater than the newest on `main`.
- **Environments (FR-009)**: one database per environment. `DATABASE_URL` is set per environment in the host's configuration. The preview database is rebuilt from migrations and holds synthetic data only (Spec clarification).
- **Alternatives**: plain Postgres in Docker with `dbmate` or `node-pg-migrate` (portable, but the role names and RLS defaults then differ from the Supabase target, and a later move means re-plumbing); an ORM with migrations such as Drizzle or Prisma (a larger dependency and a second schema language, no stated need); a hosted store shared by all developers (violates separate-environment intent and needs network for tests).
- **If D-04b goes the other way**: keep the SQL, replace the CLI with another runner, and replace only the role names in the baseline migration.
- **Cost**: Docker must run on every maintainer machine (plan open item 4).

## Decision 3: Server-side data access

- **Decision [P]**: the `postgres` driver (postgres.js), used only inside `platform/db` and later modules' `data` folders. `platform/db` provides a lazily created connection, `checkDatabase()` (a `select 1` with a 3-second timeout), `withTransaction(fn)` and `mapDbError(error)`.
- **Rationale**: the Spec's edge cases need a data-store failure to become the `temporarily_unavailable` kind and a failed request to leave no partial change. Constitution IV requires parameterized queries; the driver's tagged-template API parameterizes by default. Integration tests need a direct connection to a real Postgres.
- **Mapping**: connection errors (refused, timed out, host not found, Postgres class 08, `57P01`, `53300`) become `temporarily_unavailable`. Unique violation `23505` becomes `conflict`. Anything else becomes `unexpected`. Modules may refine later.
- **Alternatives**: `pg` (older callback style, no tagged templates); `@supabase/supabase-js` (goes through the REST layer, not suitable for transactions and local integration tests); an ORM (see Decision 2).
- **Startup**: an unreachable database does **not** stop startup (only a missing required setting does, FR-014). Requests then return `temporarily_unavailable`.

## Decision 4: Configuration and secrets

- **Decision [P]**: required settings are `APP_ENV` (`local`, `preview`, `production`) and `DATABASE_URL`. Optional: `LOG_LEVEL` (default `info`). Parsed once by a Zod schema in `platform/config` (server-only). `instrumentation.ts` calls it from `register()` when `NEXT_RUNTIME` is `nodejs`.
- **Facts**: `register` runs once when a new server instance starts and must finish before the server handles requests (`guides/instrumentation`); it is called in every runtime, so the Node check is needed. Variables without `NEXT_PUBLIC_` are not available in the browser; `NEXT_PUBLIC_` values are inlined at build time (`guides/environment-variables`). `.env.local` is not loaded under the `test` environment.
- **Error output**: the failure message lists setting names and what is wrong (missing, wrong format) and never prints a value.
- **Git (FR-015)**: `.gitignore` already ignores `.env*`. `.env.example` needs an explicit exception to be committed. A unit test uses `git check-ignore` to assert `.env`, `.env.local` and `.env.production` are ignored and `.env.example` is not, and that `.env.example` holds only placeholders.
- **Browser exposure (FR-015, SC-002)**: three automatic checks. (1) `import "server-only"` in `platform/config` and `platform/db`: Next fails the build if a client bundle imports them (`guides/data-security`). (2) A unit test walks the static imports of every `"use client"` file using the TypeScript compiler API (already installed) and fails if the walk reaches a file that imports `server-only`. (3) A source scan fails on any `NEXT_PUBLIC_` name containing `SECRET`, `KEY`, `TOKEN`, `PASSWORD`, `SERVICE_ROLE` or `DATABASE`.
- **Build-output scan (SC-004)**: `scripts/scan-secrets.mjs --build` reads the values of the server-only settings from the environment plus a project-controlled test sentinel (`TT_SECRET_SENTINEL`), then searches `.next/static/` and `public/` for them. CI sets a sentinel value during the build.
- **History scan (SC-004)**: `scripts/scan-secrets.mjs --history` searches `git log -p` for high-confidence patterns (private key headers, connection strings with a password, JWT-shaped tokens, the sentinel). Gitleaks is an optional later upgrade (plan open item 6).
- **Public names**: the `NEXT_PUBLIC_` name scan has a reviewed allow-list (empty now) so a later Spec can add a public value, such as a publishable key if Supabase is adopted, without disabling the scan. Names with `SECRET`, `PASSWORD` or `SERVICE_ROLE` can never be listed.
- **Build and `register`**: whether `next build` runs `register()` is checked in a spike. If it does, CI gives the `checks` job placeholder settings.
- **Alternatives**: validation at first use (can run after unsafe work has begun); a library such as `t3-env` (a dependency for a small need); React taint APIs (experimental; may be added later, not required by the Spec).
- **[V]** whether `server-only` resolves without installing the package; the Vitest alias that maps it to an empty module for tests.

## Decision 5: Layers and boundary enforcement

- **Decision [P]**: folders as in plan.md. Rules are written once as a table in `eslint.config.mjs` and applied through ESLint's built-in `no-restricted-imports` (alias imports) with relative parent imports across top-level folders also restricted, so the rule cannot be bypassed with `../`.
- **Rules**:

| Importing from | May import | Must not import |
|---|---|---|
| `app/**`, `components/**` | `modules/*/application`, `modules/*/contracts`, `platform/errors`, `platform/validation`, `platform/logging`, `platform/boundary`, `i18n`, `components` | `modules/*/data`, `platform/db`, `platform/config` |
| `modules/<m>/application/**` | own `data`, own `contracts`, other modules' `contracts`, `platform/errors`, `validation`, `logging`, `boundary` | `app`, `components`, `platform/db`, `platform/config`, other modules' `application` or `data` |
| `modules/<m>/data/**` | `platform/db`, `platform/errors`, `platform/logging`, own `contracts` | `app`, `components`, any `application` |
| `platform/db/**`, `platform/config/**` | `platform/errors`, `platform/logging` | anything in `app`, `components`, `modules` |
| `platform/errors`, `validation`, `logging` | each other and standard libraries | anything in `app`, `components`, `modules`, `platform/db`, `platform/config` |

  Root files `instrumentation.ts` and `proxy.ts` are exempt and may import `platform/config`.
- **Analyzer independence (FR-025)**: the table is data. Adding "`modules/analyzer-*` must not import each other" later is one more row. No analyzer folder is created.
- **Test**: `ESLint.lintText` is run on fixture sources with virtual file paths (for example code in `app/x.tsx` importing `@/platform/db`). Each forbidden import must report an error. This proves the rule without putting forbidden code in the product folders.
- **Alternatives**: `eslint-plugin-boundaries` or `dependency-cruiser` (richer reports, new dependencies, no stated need beyond what built-in rules do); TypeScript project references (heavy for one project); review only (fails SC-002).
- **Limitation**: a built-in rule matches import paths, not the module graph. Dynamic imports with computed paths are not caught. Review covers that; the scan tests cover `"use client"` reachability.

## Decision 6: Errors and result type

- **Decision [P]**: `platform/errors` exports `AppError` (fields: `kind`, `fieldErrors?`, internal `cause`), the seven kinds, `statusFor(kind)`, `messageKeyFor(kind)` and `toAppError(unknown)`. Use cases return `Result<T>` for expected failures; thrown values are normalised at a boundary by `handleBoundary`.
- **Kinds and mapping**: see data-model.md (Error Kind). Messages are dictionary keys (`errors.invalidInput` and so on) provided by Spec 001. `platform/errors` never imports the dictionary, so the kernel stays free of presentation.
- **No leakage (FR-021)**: `AppError` serialises to `{ kind, fieldErrors? }` only. `cause`, `stack` and `message` are never serialised. A test throws errors carrying a stack, SQL text and a provider message, then asserts none appears in the serialised output or the rendered key.
- **No silent failure**: `handleBoundary` always either returns the failure result or logs it, and `unexpected` and `temporarily_unavailable` are logged at `error`.
- **Alternatives**: thrown errors only (hard to type, easy to leak); a library such as `neverthrow` (a dependency for a small type).

## Decision 7: Validation

- **Decision [P]**: Zod 4. `parseInput(schema, raw)` returns `Result<T>`. A failure returns `invalid_input` with `fieldErrors` as a map from field path to one of the codes `required`, `too_short`, `too_long`, `invalid_format`, `invalid_option`. The mapping from Zod issues to codes is in `platform/validation`.
- **No alteration (FR-019, Constitution IV)**: schemas must not use `.trim()`, `.transform()`, `.catch()`, `.default()`, `.toLowerCase()` or `.toUpperCase()` on user-content fields. A source scan over `modules/**` and `platform/**` fails on these calls in files that import `zod`, unless a line carries an explicit, reviewed `// allow-transform: <reason>` comment (for example for a non-content identifier). A unit test also feeds text with leading spaces, trailing spaces and angle brackets and checks it is either accepted unchanged or rejected, never altered.
- **Server side only**: schemas live in `application` or `contracts` code. Boundaries validate on the server; client checks may duplicate them but are never trusted.
- **Alternatives**: Valibot (smaller, less common with Next server actions); ArkType; hand-written validators (more code, no typed inference); `zod` with `@hookform/resolvers` (no forms in this Spec).

## Decision 8: Logging

- **Decision [P]**: a small module over `console.log` writing one JSON line per event to standard output. No library.
- **Approved fields only (clarification Q1)**: the approved list is a constant in `platform/logging` (see data-model.md, Log Entry). Any other key is dropped and counted in `droppedFieldCount`. Adding a field is a code change with a test update, which is the reviewed change FR-023 requires.
- **Redaction (second layer)**: values of approved fields are checked against patterns (bearer tokens, JWT-shaped strings, connection strings with passwords, private key headers, long base64-like strings) and replaced with `[redacted]`. Strings are capped at 200 characters. Because only approved fields are written, review text and evidence contents cannot appear even if passed in.
- **Security events (FR-024)**: `logSecurityEvent(name, fields)` accepts only the catalogued names `auth.sign_in_failed`, `access.denied`, `evidence.accessed`. Later Specs add names to the catalogue; the logging approach does not change.
- **Failure safety**: logging runs in a try/catch. If it fails it writes a minimal fallback line to standard error and never throws, so a user request is not failed by logging (edge case).
- **Request identifier**: `proxy.ts` overwrites `x-request-id` with a fresh UUID in the forwarded request headers (a client-supplied value is never trusted). `requestLogger()` reads it with `headers()`; it falls back to a new UUID where the proxy did not run. Because `headers()` is a request-time API under `cacheComponents`, `requestLogger()` is only called from Server Actions, Route Handlers, error paths and dynamic components, never during prerendering. A unit test asserts the same identifier appears on every entry from one logger instance.
- **Not in this Spec**: OpenTelemetry and external log tools (D-14), log retention and access (D-16).
- **Alternatives**: `pino` (fast, redaction built in; but the redaction there is path-based deny-listing, not the approved-field rule the Spec now requires, and the volume does not need it); `winston`; AsyncLocalStorage context (hidden state; the explicit logger argument is simpler to test).

## Decision 9: Test mix

| Layer of risk | Test type | Tool | Why |
|---|---|---|---|
| Kernel logic (errors, validation, logging, config) | Unit | Vitest | Pure, fast, covers FR-004, SC-005, SC-006 |
| Source rules (layers, `"use client"` reachability, forbidden transforms, `NEXT_PUBLIC_` names, `.gitignore`, seed data) | Unit-style scans | Vitest | Cheap, deterministic, SC-002 |
| Data store (replay, atomic failure, default deny, no product tables, no score names) | Integration against a real local Postgres | Vitest, `tests/db/` | Constitution VII requires real Postgres for data rules, not mocks |
| Browser-delivered output | Build-output scan | Node script after `next build` | SC-004 |
| Pull request gate | Manual verification of the GitHub setting | Checklist | Settings are not in the repo |
| End-to-end | Spec 001's Playwright suite | Playwright | Not extended here |

Database tests run in a separate Vitest project (`vitest.db.config.mts`, serial, node environment) so `npm run test` stays fast and needs no Docker. `npm run test:db` needs the local database.

## Decision 10: CI design

- **Decision [P]**: GitHub Actions on `ubuntu-latest`. `checks` job: checkout, `setup-node` (24, npm cache), `npm ci`, `npm run check`, `npm run check:secrets`, with the sentinel set during the build. `database` job: checkout, setup-node, `npm ci`, `npx supabase start` (unneeded services excluded in `config.toml`), `npm run test:db`, `npx supabase db reset`, `npx supabase migration up`, then stop. `e2e` job: runs the Chromium project of `npm run test:e2e` once Spec 001 provides it. Each job has a 10-minute timeout. First-party actions pinned by major tag; any third-party action pinned by commit SHA.
- **Permissions**: workflow `permissions: contents: read` only. No secrets are used by these jobs.
- **Alternatives**: running all steps in one job (slower); using a hosted CI other than GitHub (the clarified answer is GitHub).
- **[V]** the time of `supabase start` on the runner. If the database job alone exceeds the budget, services are trimmed further or a plain Postgres service container is used for `test:db` while the CLI path is verified in a separate, non-blocking job.

## Gap list

| Item | Why it matters | Who |
|---|---|---|
| D-04b, D-10, driver and Docker acceptance | Dependencies and local setup cannot be installed before approval | Product Lead / maintainer |
| GitHub plan supports required checks | FR-002 cannot be enforced otherwise | Repository owner |
| Supabase default-privilege and event-trigger SQL behavior | Baseline migration is only proven by the local-stack test | Implementer |
| `server-only` resolution and Vitest alias | Affects T-level setup | Implementer |
| Hosting target, region, log retention and access (D-16) | Out of scope here; needed before production | Product Lead |

## Check mapping

| Spec item | How it is checked | Tool |
|---|---|---|
| FR-001, FR-003, SC-001 | `npm run check` from a fresh clone following the README; timed by a new maintainer | Manual |
| FR-002 | Workflow runs on a pull request; `main` rule verified in GitHub settings | Manual + CI |
| FR-004 | Kernel unit tests exist and run in `npm run test` | Vitest |
| FR-005 to FR-008, SC-003 | Replay x10, broken-fixture atomicity, order check, CLI reset and repeat | Vitest (`test:db`), script, CI |
| FR-009, FR-010 | `.env.example` and seed scans; per-environment variable list reviewed | Vitest + review |
| FR-011, FR-012, SC-007 | Throwaway table is denied to API roles; public schema has no tables; no score or identity-verification names | Vitest (`test:db`) |
| FR-013 to FR-015, SC-004 | Missing-setting startup test, boundary scan, `NEXT_PUBLIC_` scan, `.gitignore` test, build-output and history scan | Vitest + script |
| FR-016, FR-017, SC-002 | Fixture sources linted; each forbidden import fails | Vitest |
| FR-018, FR-019 | `parseInput` tests; no-transform scan | Vitest |
| FR-020, FR-021, SC-005 | Each of seven kinds produces a safe key and no leakage | Vitest |
| FR-022 to FR-024, SC-006 | Logger tests: shared identifier, dropped fields, redaction, security events | Vitest |
| FR-025 | Layer table is data; test adds a temporary analyzer rule row and sees it enforced | Vitest |
| FR-026, SC-007 | Review plus the catalog guard | Review + Vitest |
| SC-002 | Verification set of five deliberate violations each fails the checks | Quickstart drills |
| SC-008 | CI duration of a clean run | CI |

## Decisions recorded

Recorded 2026-12-12 from the Product Lead and maintainer answers (task T002).

| Item | Answer |
|---|---|
| D-04b: data store tooling | Supabase CLI with the local stack (Decision 2 stands as written) |
| D-10: validation library | Zod, for runtime validation at API and module boundaries; schemas are reusable and validate before data is processed or stored |
| Server-side driver | postgres.js, for parameterized SQL queries and transactions |
| Separation of duties | Zod validates data. postgres.js communicates with the database. Neither does the other's job |
| Docker | Accepted on every maintainer machine |
| GitHub required status checks on `main` | **No or not sure.** Recorded as a risk: the workflow runs on every pull request, but GitHub may not block a failing merge until the plan or repository visibility supports it. The owner decides the remedy (task T062) |

## Implementation record

Recorded 2026-12-14.

- **T001, installed Next.js docs re-read**: no difference from the facts above. `register()` runs in every runtime (the Node check is needed), and request headers are forwarded with `NextResponse.next({ request: { headers } })` (and the same option on `rewrite`).
- **Open item 11, `server-only`**: not installed. A build with `import "server-only"` in `instrumentation.ts` passes, and the Next.js data security guide says Next handles the import itself. Vitest maps it to `tests/fixtures/empty-module.ts`.
- **Installed versions**: `zod` 4.6.7, `postgres` 4.3.0, `supabase` CLI 3.6.0 (pinned exactly).
- **CLI 3.x difference**: `supabase init` now writes `config.jsonc`. `config.toml` is still read, so this Spec keeps the `config.toml` the tasks name, written by hand.
- **T038 spike**: `next build` does not run `register()`, so CI needs no placeholder settings.
- **Refusing to start (FR-014)**: in Next 16.5.1 a throwing `register()` leaves `next start` running and answering 500. `platform/config` therefore ends the process (`requireServerEnv`).
- **Build-output scan**: it also reads prerendered pages (`.next/server/app/**/*.{html,rsc,body}`). The sentinel drill leaked only into those, not into `.next/static/`. It searches for `DATABASE_URL` and the sentinel; `APP_ENV` and `LOG_LEVEL` are not secrets, and words such as `production` would always match.
- **Layer table**: `platform/db` may import `platform/config` (the contract's table omits it, but `getSql` reads `DATABASE_URL` through `loadServerEnv`). Parent-relative imports are forbidden inside `platform/`. Inside a module, other folders are reached relatively, never through `@/`.
- **Database errors**: the shared kernel cannot import `platform/db`, so `toAppError` does not call `mapDbError`. `checkDatabase` and `withTransaction` map their own failures; a module's `data` code maps any other query (stated in `modules/README.md`).
- **No-transform scan**: it also fails on `.overwrite(`, `.preprocess(`, `z.coerce`, `z.object(` and `z.looseObject(`, since a nested non-strict object would silently drop keys.
- **Baseline**: the API roles are `anon`, `authenticated` and `service_role`. EXECUTE for `PUBLIC` on new functions is revoked too.
- **Local database**: `db:start` excludes the API gateway (`-x kong`). CI passes `--agent no` to the CLI so its output does not depend on who runs it.
