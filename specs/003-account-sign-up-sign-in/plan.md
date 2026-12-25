# Implementation Plan: Account Sign-up & Sign-in

**Branch**: `003-account-sign-up-sign-in` (created from `main` when implementation starts) | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-account-sign-up-sign-in/spec.md`

**Status**: Direction approved by the Product Lead on 2026-12-24 (Supabase Auth and its two packages).

## Summary

People create an account with a name, email and password, confirm the email, sign in and out, and see their own account page. Supabase Auth keeps passwords, links and tokens. A new module, `modules/identity-access`, holds our rules: limits, blocked names, the 7-day and 30-day rules, and access that is refused unless a rule allows it. Reasons are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript (strict), React 19.3.1, Next.js 16.5.1 App Router with `cacheComponents`, Node 24

**Primary Dependencies**: existing `zod`, `postgres`, `supabase` CLI. New: `@supabase/supabase-js` 2.121.0 (FR-001, FR-004, FR-008) and `@supabase/ssr` 0.12.7 (FR-010, FR-011)

**Storage**: PostgreSQL. One public table, `user_profile`, and two private tables. See [data-model.md](./data-model.md)

**Testing**: Vitest unit and database tests, Playwright with the local inbox (research Decision 13)

**Target Platform**: Next.js server on Node.js. Hosting is not chosen (D-16)

**Project Type**: Web application, one Next.js project

**Performance Goals**: a visitor without a session causes no database or auth call; at most one session lookup per request; each CI job stays under 10 minutes

**Constraints**: works without JavaScript; Arabic and English; no session data readable by page scripts; no personal data in logs; local development within about 8 GB of memory

**Scale/Scope**: 5 pages, 1 email, 3 tables, 1 module, 4 settings

## Constitution Check

*Checked before research and again after design. No violation.*

| Principle | Assessment |
|---|---|
| **I Product Integrity** | Pass. Official-looking names are refused, so nobody can pose as the platform. Neutral copy |
| **II Evidence & Verification** | Pass. "Email confirmed" only, with a wording test. No link to review labels and no identity data |
| **III Analytical Independence** | Pass. Nothing related is added |
| **IV Security & Privacy** | Pass. Checks on the server and in the database, Row Level Security on all three tables: one policy on `user_profile`, and none on the two private tables, so they refuse every API role, server-only secrets, hashed attempt keys, no input rewritten |
| **V Modular Architecture** | Pass. First module follows `contracts`, `application`, `data`. Two packages, each tied to requirements. Contract changes to Spec 002 are listed |
| **VI Bilingual & Accessible** | Pass. Pages, messages and the email in both languages, tested in both directions |
| **VII Quality** | Pass. Access rules and row policies have tests for each role |
| **VIII MVP Scope** | Pass. Accounts serve Community Reviews. No Google, admin or profile extras |
| **IX Spec-Driven** | Pass. Spec clarified and approved on 2026-12-24 |

**Framework rules**: the bundled Next.js guides were read. No per-user data goes into a server cache.

## Project Structure

### Documentation (this feature)

```text
specs/003-account-sign-up-sign-in/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── identity-access.md
│   └── pages.md
├── checklists/requirements.md
└── tasks.md          # created later by /speckit-tasks
```

### Source Code (repository root)

```text
modules/identity-access/
├── contracts/        # types and input schemas
├── application/      # use cases, can(), names, password and return-path rules
└── data/             # Supabase calls, provider error mapping, queries
platform/
├── auth/             # NEW, server only: Supabase client, refresh for the proxy
├── db/               # + withUserTransaction
├── config/           # + 4 settings
├── errors/           # + 2 field codes
└── logging/          # + 1 security event
app/[lang]/
├── (site)/           # existing home and catch-all pages with loading.tsx, moved
└── (account)/        # sign-up, resend-confirmation, confirm-email, sign-in, account, actions.ts
components/
├── account/          # forms
└── layout/           # header account link
i18n/dictionaries/    # + `account` group in ar.json and en.json
proxy.ts              # + session refresh
supabase/
├── config.toml       # auth and local inbox on, limits, link life
├── templates/confirmation.html
└── migrations/<timestamp>_accounts.sql
tests/
├── unit/identity-access/
├── db/               # + account tests, minimal auth schema in helpers.ts
└── e2e/accounts/     # new Playwright project `accounts`
```

Also changed: `eslint.config.mjs`, `package.json`, `.env.example`, `.github/workflows/ci.yml` (the e2e job starts the stack), `README.md`.

**Structure Decision**: the layout set by Spec 002. `platform/auth` is new because both the module and `proxy.ts` need the Supabase client.

## Order of work

1. **Prove the risky parts first**: the local stack with auth and inbox fits in memory; pages render without JavaScript; the `[V]` facts in research. If one fails, stop and report before building on it.
2. Settings, database migration and its tests.
3. `platform/auth`, session check and `can()`.
4. Sign up and confirm (User Story 1).
5. Sign in and out (User Story 2), then protected pages (User Story 3) and the account page (User Story 4).
6. Header, browser tests, CI, documents.

## Open items

| # | Item | Needed from | Needed before |
|---|---|---|---|
| 1 | Done: Docker Desktop running | Project owner | Implementation |
| 2 | Supabase project, email-sending service, sending address and domain | Project owner | Any shared or public environment |
| 3 | Forward visitor addresses to Supabase so its limits count each visitor. Needs a secret key and the hosting choice (D-16). It also stores visitor addresses, so it needs the privacy decision (D-09). Until then all visitors share Supabase's limits: 30 sign-ups or resends, and 150 password sign-ins or session refreshes, in 5 minutes | Project owner | Public launch |
| 4 | Deleting confirmed accounts, how long session records are kept, privacy and terms text, minimum age (D-09) | Product Lead | Real users |
| 5 | Final Arabic and English list of blocked names | Product Lead | Review of the pull request |
| 7 | On the hosted project, check that signing up with a used address still returns an error, and that nobody outside can call the Auth service directly with our key | Project owner | Any shared or public environment |
| 6 | Hand checks (`checklists/manual-review.md`, T063) | A person | Merge |

## Complexity Tracking

No Constitution violations. Nothing to justify. Checked again against the finished code on 2026-12-25.
