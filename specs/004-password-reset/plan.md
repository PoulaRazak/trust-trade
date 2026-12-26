# Implementation Plan: Password Reset

**Branch**: `004-password-reset` (created from `003-account-sign-up-sign-in`) | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-password-reset/spec.md`

**Status**: Approved by the Product Lead on 2026-12-26

## Summary

A person asks for a link on `/forgot-password`, opens it on `/reset-password`, sets a new password and signs in. Supabase Auth issues the link, stores the password and sends both emails. The module `modules/identity-access` adds our rules: the limits, the 1-hour life, refusing the current password without using up the link, and ending every session in the same transaction as the password change. Reasons and test results are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript (strict), React 19.3.1, Next.js 16.5.1 App Router with `cacheComponents`, Node 24

**Primary Dependencies**: the existing ones. No new package

**Storage**: PostgreSQL. No new table: one new column, two new attempt kinds and one trigger. See [data-model.md](./data-model.md)

**Testing**: Vitest unit and database tests, Playwright `accounts` project with the local inbox (research Decision 10)

**Target Platform**: Next.js server on Node.js. Hosting is not chosen (D-16)

**Project Type**: Web application, one Next.js project

**Performance Goals**: the answer to a reset request does not wait for the account lookup or the email; each CI job stays under 10 minutes

**Constraints**: works without JavaScript; Arabic and English; no token, password or address in logs; no secret Supabase key

**Scale/Scope**: 2 pages, 2 emails, 1 migration, 2 use cases, no new setting

## Constitution Check

*Checked before research and again after design. No violation.*

| Principle | Assessment |
|---|---|
| **I Product Integrity** | Pass. Neutral copy, nothing about groups |
| **II Evidence & Verification** | Pass. No review label or identity data. The wording test of Spec 003 also covers the new texts |
| **III Analytical Independence** | Pass. Nothing related is added |
| **IV Security & Privacy** | Pass. Every check is on the server. The new column holds a keyed hash and sits in a table no API role can read. Passwords are refused, never changed |
| **V Modular Architecture** | Pass. Same module and layers. No new dependency, service or setting |
| **VI Bilingual & Accessible** | Pass. Pages, messages and emails in both languages, tested in both directions |
| **VII Quality** | Pass. Session ending, limits and link rules have automated tests |
| **VIII MVP Scope** | Pass. Completes the account flows of D-04. No password change from the account page |
| **IX Spec-Driven** | Pass. Clarified on 2026-12-26. Code starts after this plan and its tasks are reviewed |

**Framework rules**: before writing code, read the bundled guides on forms, `after` and `headers` again.

## Project Structure

### Documentation (this feature)

```text
specs/004-password-reset/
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
├── contracts/        # + input schemas and result types
├── application/      # + request-password-reset.ts, reset-password.ts
│                     #   resend-confirmation.ts: its send step is shared
└── data/             # + password-reset.ts; attempts.ts: 2 kinds, clear by address
                      #   sessions.ts: sign-in is refused if the password just changed
platform/
├── errors/           # + field code `same_as_current`
└── logging/          # + security event `auth.password_reset`
app/[lang]/(account)/ # + forgot-password/, reset-password/; actions.ts; link on sign-in
components/account/   # + reset-password-form.tsx (asking for a link reuses resend-form.tsx)
i18n/dictionaries/    # + texts in ar.json and en.json
next.config.ts        # Referrer-Policy also for reset-password
supabase/
├── config.toml       # 2 email templates, change notice on, 2 language addresses
├── templates/        # + recovery.html, password-changed.html
└── migrations/<timestamp>_password_reset.sql
tests/
├── unit/identity-access/
├── db/               # + reset tests; helpers.ts: 3 more columns in the test `auth.users`
└── e2e/accounts/     # + password-reset.spec.ts
```

**Structure Decision**: the layout of Specs 002 and 003, with nothing new at the top level.

## Order of work

1. Supabase settings, both email templates, and the migration with its database tests.
2. Limits and the sign-in change (research Decisions 5 to 7).
3. Ask for a link: use case, page and email (User Story 1).
4. Set the new password: use case and page (User Stories 1 and 2).
5. Browser tests, documents, security review.
6. Hand checks for Specs 003 and 004 together, then merge 003 and after it 004.

## Open items

| # | Item | Needed from | Needed before |
|---|---|---|---|
| 1 | Done: review of this plan, 2026-12-26 | Product Lead | Implementation |
| 2 | Hand checks of Specs 003 and 004 | A person | Merge |
| 3 | Second review of the security parts of both Specs | A second person | Merge |
| 4 | On the hosted project: both templates, the change notice and the two language addresses. Link checks also share Supabase's per-IP limits (Spec 003 open item 3) | Project owner | Any shared or public environment |
| 5 | Accepted on 2026-12-26: when only the email service is down, the person still sees "check your email" (research Decision 3) | Product Lead | Done |

A fix made on the Spec 003 branch must also be merged into this one.

## Complexity Tracking

No Constitution violations. Nothing to justify.
