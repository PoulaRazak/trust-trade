# Contract: Layers and Automated Checks

**Spec**: FR-001 to FR-004, FR-016, FR-017, FR-025, SC-001, SC-002, SC-008 | **Owner**: `package.json`, `.github/workflows/ci.yml`, `eslint.config.mjs`, `modules/README.md`

## Commands

| Script | What it runs | Needs |
|---|---|---|
| `npm run check` | `lint`, then `build` (includes the type check), then `test`. This is the one defined set of checks (Spec FR-001). | Node |
| `npm run check:ci` | Everything CI runs that does not need browsers: `check`, `check:secrets`, `check:migrations`, `test:db`. Local results then match CI. `test:e2e` stays separate. | Node, Docker |
| `npm run test` | Vitest unit tests (Spec 001 owns the runner and configuration) | Node |
| `npm run test:db` | Vitest database tests in `tests/db/` against the local Postgres | Docker, `db:start` |
| `npm run test:e2e` | Playwright (Spec 001) | Browsers |
| `npm run test:e2e:accounts` | Account browser tests (Spec 003), on the local stack only | Browsers, Docker, `db:start` |
| `npm run check:secrets` | `scripts/scan-secrets.mjs --build --history` | A completed build |
| `npm run check:migrations` | `scripts/check-migrations.mjs` | git, `origin/main` fetched |
| `npm run db:start` / `db:stop` / `db:reset` / `db:new <name>` | Local database control through the Supabase CLI | Docker |

`npm run check` fails with a non-zero exit code if any of the three parts fails, and the failing part's own output names the problem and location.

## CI workflow

| Job | Steps | Blocks merge |
|---|---|---|
| `checks` | checkout, setup-node 24 with npm cache, `npm ci`, `npm run check`, `npm run check:secrets` | Yes |
| `database` | checkout, setup-node, `npm ci`, `npm run check:migrations`, `db:start`, `npm run test:db`, `db:reset`, `supabase migration up` (must apply nothing), stop | Yes |
| `e2e` | `npm run test:e2e -- --project=chromium` without a database, then `db:start`, `npm run test:e2e:accounts`, stop | Yes |

- Triggers: `pull_request` and `push` to `main`.
- `permissions: contents: read`. No repository secrets used.
- Each job `timeout-minutes: 10`. Jobs run in parallel (Spec SC-008).
- First-party actions pinned by major version tag. A third-party action must be pinned by commit SHA (plan open item 12).
- The `main` branch rule "require status checks to pass" with these job names is a GitHub setting. It is enabled by the repository owner and verified by a manual checklist (quickstart section 4).

## Layers and allowed imports

The shared kernel is cross-cutting code that all four layers may use. It is not a fifth layer. This matches the `platform` shared kernel in `docs/IMPLEMENTATION_PLAN.md`.

| Layer | Folders |
|---|---|
| Presentation | `app/`, `components/` (and Spec 001's `i18n/` helpers used by them) |
| Application | `modules/<name>/application/`, `modules/<name>/contracts/` |
| Data access | `modules/<name>/data/`, `platform/db/` |
| Infrastructure | `platform/db/`, `platform/auth/` (Spec 003), `platform/config/`, `instrumentation.ts`, `proxy.ts` |
| Shared kernel (any layer may import) | `platform/errors/`, `platform/validation/`, `platform/logging/`, `platform/boundary/` |

Allowed imports (everything else is forbidden):

| From | May import |
|---|---|
| `app/**`, `components/**` | `modules/*/application`, `modules/*/contracts`, shared kernel, `i18n`, `components` |
| `modules/<m>/application/**` | Own `data`, own `contracts`, other modules' `contracts`, shared kernel |
| `modules/<m>/data/**` | `platform/db`, `platform/auth`, own `contracts`, `platform/errors`, `platform/logging` |
| `platform/db/**` | `platform/config`, `platform/errors`, `platform/logging` |
| `platform/auth/**` | `platform/config`, `platform/errors`, `platform/logging` |
| `platform/config/**` | `platform/errors`, `platform/logging` |
| Shared kernel | Each other and standard libraries |
| `instrumentation.ts`, `proxy.ts` (root files) | `instrumentation.ts`: `platform/config` and the shared kernel; `proxy.ts`: the `i18n` routing helpers and `platform/auth/refresh`, nothing else from `platform` or `modules` |

Enforcement:
- One table in `eslint.config.mjs`, applied with `no-restricted-imports`. Alias imports (`@/...`) and relative parent imports (`../`) across top-level folders are both restricted, as are `import()` calls and indirect paths such as `./../x` or `a/../x`.
- Test (`tests/unit/platform/layers.test.ts`): lints fixture sources with virtual file paths and expects an error for each forbidden import, for example `app/x.tsx` importing `@/platform/db`, `components/y.tsx` importing `@/modules/groups/data/queries`, and `platform/errors/z.ts` importing `@/app/page`.
- **Analyzer independence rule (FR-025)**: not added now. The table is data; the rule "`modules/analyzer-*` must not import each other" is one more row, and a test adds a temporary row to prove it is enforced. No analyzer folder is created in this Spec.

## Server-only boundary

- `platform/config` and `platform/db` start with `import "server-only"`.
- Test (`tests/unit/platform/server-boundary.test.ts`): reads every file whose first statement is `"use client"`, follows its static imports with the TypeScript compiler API, and fails if the walk reaches a file containing `import "server-only"`.
- Test: a source scan fails on `NEXT_PUBLIC_` names containing `SECRET`, `KEY`, `TOKEN`, `PASSWORD`, `SERVICE_ROLE` or `DATABASE`, unless the name is on the reviewed allow-list (see the configuration contract).

## Modules README

`modules/README.md` documents, for later Specs only: the folder layout `modules/<name>/{contracts,application,data}`, the import table above, "cross-module use only through `contracts`", and "add every new table to the allowed-tables list and write its Row Level Security policy in the same change". It is the only file in `modules/` in this Spec.

## Verification set (Spec SC-002)

Five deliberate violations must each make the checks fail with a message naming the problem: a style error (lint), a type error (build), a failing test (unit), a forbidden layer import (layers test), and a server-only value reachable from browser code (boundary test or `NEXT_PUBLIC_` scan). Run by hand in quickstart section 3 and automatically by the fixture-based tests above.
