---

description: "Task list for Account Sign-up & Sign-in"
---

# Tasks: Account Sign-up & Sign-in

**Input**: Design documents from `/specs/003-account-sign-up-sign-in/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. Specs 001 and 002 are merged into `main`.

**Tests**: Requested. The Constitution (VII), Spec SC-003 to SC-008 and research Decision 13 require them. Test tasks come first and must fail before the implementation.

**Organization**: Grouped by user story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 to US4, from `spec.md`
- Constrained fields are cited as `data-model.md <Entity>.<field>`. The rules are there, not here.
- "Contract" without a path means `contracts/identity-access.md` in this folder.

## Needed from the project owner

| Item (plan.md "Open items") | Needed before |
|---|---|
| Docker Desktop running, with other programs closed to free memory | T003 |
| Review of the Arabic and English blocked names | T063 |
| Supabase project, email service, domain, visitor address forwarding, privacy decisions | Not in this task list; before any public use |

---

## Phase 1: Setup and proof of the risky parts

**Purpose**: Find out early if the plan can't work. Nothing is built on an unproven fact.

- [X] T001 Create branch `003-account-sign-up-sign-in` from `phase-2-specs`, which holds these documents and all of `main`. Re-read the installed Next.js guides listed in the last line of `specs/003-account-sign-up-sign-in/research.md`, as `AGENTS.md` requires, and note any difference there.
- [X] T002 Install `@supabase/supabase-js` 2.121.0 and `@supabase/ssr` 0.12.7 as exact versions in `package.json` and `package-lock.json`. Confirm both versions exist and support Node 24 first.
- [X] T003 Turn on auth, the API gateway and the local inbox in `supabase/config.toml`, and remove `-x kong` from `db:start` in `package.json`. Set email confirmation on, `otp_expiry` per research Decision 2, a minimum password length matching `data-model.md` `Validation.Password (sign-up)`, and local limits high enough for the browser tests. Turn on nothing else. Start the stack, measure its memory with `docker stats --no-stream`, and record the result in `specs/003-account-sign-up-sign-in/research.md`. (depends on T002)
- [X] T004 Prove these facts with throwaway code that is not committed, and record each result in `specs/003-account-sign-up-sign-in/research.md`, replacing its **[V]** marks: (a) a page with `export const instant = false`, outside `loading.tsx`, shows its content and submits a Server Action with JavaScript off; (b) a `server-only` import works in `proxy.ts`; (c) the language condition works in the email subject; (d) Supabase reports "email not confirmed" only when the password is right; (e) `getClaims()` returns the session id, and whether it makes a network call with the local keys; (f) `next build` works without the new settings. (depends on T003)

**Result 2026-12-25**: all checks pass, except that a page's `redirect()` needs JavaScript. T053 uses the replacement in research Decision 12.

**🛑 Stop point**: If the stack does not fit in memory, or (a), (b) or (d) fails, stop and tell the project owner. Change the plan before continuing.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Settings, database, sign-in client, shared types and page groups that every story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Settings and shared kernel

- [X] T005 [P] Extend `tests/unit/platform/config.test.ts` and `tests/unit/platform/env-files.test.ts` with failing cases for `data-model.md` `Settings.SUPABASE_URL`, `Settings.SUPABASE_PUBLISHABLE_KEY`, `Settings.ATTEMPT_HASH_KEY` and `Settings.CLIENT_IP_HEADER`: valid, missing, invalid, and no value ever shown in a message.
- [X] T006 Add the four settings to `platform/config/env.ts` and `.env.example`, following `data-model.md` `Settings.SUPABASE_URL`, `Settings.SUPABASE_PUBLISHABLE_KEY`, `Settings.ATTEMPT_HASH_KEY` and `Settings.CLIENT_IP_HEADER`. Give `playwright.config.ts` fake fallback values, so the existing browser tests still start without a database. (depends on T005)
- [X] T007 [P] Extend `tests/unit/platform/errors.test.ts`, `tests/unit/platform/error-keys.test.ts` and `tests/unit/platform/logging.test.ts` with failing cases for the field codes `reserved` and `already_used` and the security event `auth.rate_limited`.
- [X] T008 Add the two field codes to `platform/errors/kinds.ts`, their messages to `i18n/dictionaries/ar.json` and `i18n/dictionaries/en.json`, and the event to `platform/logging/fields.ts`. (depends on T007)
- [X] T009 [P] Extend `tests/unit/platform/scan-secrets.test.ts` with failing cases for the new secret values, then extend `scripts/lib/scan-secrets.mjs` and `scripts/scan-secrets.mjs` until they pass.
- [X] T010 Extend `tests/unit/platform/layers.test.ts` and `tests/fixtures/layers/cases.ts` with failing cases, then update `eslint.config.mjs`: `platform/auth` may import `platform/config`, `errors` and `logging`; `modules/*/data` may also import `platform/auth`; `proxy.ts` may import only `platform/auth/refresh`; `app`, `components` and `application` may not import `platform/auth`. (Contract, "Changes to Spec 002 contracts")

### Database

- [X] T011 Extend `tests/db/helpers.ts`: before the migrations run in an empty test database, create a minimal `auth` schema with `auth.users` and `auth.uid()`. It must never run against the main local database, which has the real schema. (depends on T003)
- [X] T012 [P] Write failing tests in `tests/db/accounts-schema.test.ts`: the trigger creates one profile with the sign-up name and language and always the role `user`, even when the sign-up data asks for another role; bad values are refused; `anon`, `authenticated` and `service_role` have exactly the access in the `data-model.md` User Profile table; one user can't read another's row; nobody can change a role; no API role can use `internal` or call its functions; Row Level Security is on for all three tables, and `internal.session_activity` and `internal.auth_attempt` have no policy; deleting an account deletes its profile and activity. (FR-014 to FR-016; depends on T011)
- [X] T013 [P] Write failing tests in `tests/db/account-expiry.test.ts` for `internal.delete_expired_accounts()`: an unconfirmed account is kept just before 7 days and deleted after; a confirmed account is never deleted; attempts older than 24 hours and activity older than 30 days are removed. (FR-007, FR-022; depends on T011)
- [X] T014 Create `supabase/migrations/<timestamp>_accounts.sql` with `npm run db:new accounts`, wrapped in `begin;` and `commit;`: tables with `data-model.md` `User Profile.user_id`, `User Profile.display_name`, `User Profile.role`, `User Profile.language`, `User Profile.created_at`, `Session Activity.session_id`, `Session Activity.user_id`, `Session Activity.last_seen_at`, `Attempt.id`, `Attempt.kind`, `Attempt.key_hash` and `Attempt.attempted_at`; the select policy and grant for own row; Row Level Security turned on explicitly for `internal.session_activity` and `internal.auth_attempt`, with no policy (the automatic rule covers only `public`); the `security definer` trigger function with an empty `search_path`; the clean-up function; and the daily `pg_cron` job, only in the database where `pg_cron` runs (research Decision 7). (depends on T012, T013)
- [X] T015 Add `user_profile` to `tests/db/allowed-tables.ts` and update the "no table" expectation in `tests/db/replay.test.ts`. Run `npm run db:reset`, `npm run test:db` and `npm run check:migrations` and fix failures. Confirm on the real local stack that the trigger works and the daily job is scheduled once. Extend `tests/unit/platform/ci-config.test.ts`, then give the `database` job in `.github/workflows/ci.yml` the settings the account tests need, without printing them, so it stays green from here on. (depends on T006, T014)
- [X] T016 Write failing tests in `tests/db/user-transaction.test.ts`, then add `withUserTransaction(userId, fn)` to `platform/db/transaction.ts` and `platform/db/index.ts`: it switches to `authenticated` for one transaction only, the next query on the same connection is not affected, and a throw rolls back. (research Decision 4; depends on T014)

### Sign-in client and session refresh

- [X] T017 [P] Write failing unit tests in `tests/unit/platform/auth-refresh.test.ts`: no session cookie means no Supabase call; an expired token is refreshed and the new cookie reaches both the page and the browser; cookies have the flags in `contracts/pages.md` "Session cookie"; the response is not storable in a shared cache; if the service is down the cookie is kept. Extend `tests/unit/platform/proxy-request-id.test.ts` so that redirects and rewrites keep working.
- [X] T018 Create `platform/auth/` (all `server-only`): `server-client.ts` (a client tied to the request cookies, and one that never writes cookies), `refresh.ts`, `attempt-key.ts` (HMAC-SHA-256 for `data-model.md` `Attempt.key_hash`), `request-source.ts` (reads only the header named by `data-model.md` `Settings.CLIENT_IP_HEADER`, with a fixed value in local) and `index.ts`. Add unit tests for the last two in `tests/unit/platform/auth-helpers.test.ts`, including a faked forwarded header that is ignored. (depends on T004, T006, T010, T017)
- [X] T019 Call the refresh from `proxy.ts`, keeping the request id, language and 404 behaviour. (depends on T018)

### Module and pages base

- [X] T020 [P] Create `modules/identity-access/contracts/index.ts` with the types in the Contract and no server code. Update `modules/README.md` if it says no module exists.
- [X] T021 Create `modules/identity-access/data/provider-errors.ts`, which maps Supabase error codes in one place, with failing tests first in `tests/unit/identity-access/provider-errors.test.ts`: outages become `temporarily_unavailable`, an unknown code becomes `unexpected`, and no provider message passes through. (depends on T020)
- [X] T022 Write failing tests in `tests/db/attempts.test.ts`, then create `modules/identity-access/data/attempts.ts` with record, remove and blocked checks for `data-model.md` `Attempt.kind`, `Attempt.key_hash` and `Attempt.attempted_at`, using the limits in the `data-model.md` Attempt table. Cases: the fifth and sixth sign-in attempt, the end of the wait, refused attempts not recorded, 20 parallel attempts letting only 5 through, separate sources, and removal after success or a service failure. Also create `modules/identity-access/data/request-source.ts`, which calls `platform/auth`, and `modules/identity-access/application/request-context.ts` with `getRequestContext(lang)`, so `app` gets the source without importing `platform/auth`. (research Decision 6; depends on T014, T018, T020)
- [X] T023 Move `app/[lang]/page.tsx`, `app/[lang]/loading.tsx` and `app/[lang]/[...rest]/page.tsx` into `app/[lang]/(site)/`, and update the import in `tests/unit/translated-states.test.tsx`. Create `app/[lang]/(account)/layout.tsx` with `noindex`. Run the existing browser tests in Chromium and confirm that no address, 404 or loading behaviour changed. (research Decision 12, FR-021)
- [X] T024 [P] Create the shared form parts in `components/account/`: `error-summary.tsx` (receives focus), `password-field.tsx` and `submit-button.tsx` (pending state), using `components/ui/form-field.tsx`. Write failing tests first in `tests/unit/identity-access/form-parts.test.tsx`. No text in the code: labels arrive as props.
- [X] T025 Set up browser tests for accounts: a new `accounts` project in `playwright.config.ts` that covers only `tests/e2e/accounts/`, exclude that folder from the other projects, and `tests/e2e/accounts/helpers.ts` with a unique `example.test` address, reading an email from Mailpit, and creating a ready confirmed account by signing up through Supabase and confirming with the token from Mailpit. Create `tests/db/account-helpers.ts` for the tests that use the real local stack (T027, T039, T049): an in-memory replacement for the cookies of `next/headers`, one per simulated browser, the same ready account, and removal of each test's accounts and attempts afterwards. Both helpers must refuse any server that is not local. (depends on T003, T006, T014)

**Checkpoint**: Settings, tables, limits, session refresh and page groups work and are tested. Stories can start.

---

## Phase 3: User Story 1 - Create an account and confirm the email address (Priority: P1) 🎯 MVP

**Goal**: A visitor signs up, receives an email in their language and confirms the address with a button.

**Independent Test**: In each language, sign up with a new address, read the email, confirm, and check in the local database that the address was unconfirmed before the button and confirmed after it.

### Tests for User Story 1

- [X] T026 [P] [US1] Write failing unit tests in `tests/unit/identity-access/names.test.ts` and `tests/unit/identity-access/input.test.ts` for `data-model.md` `Validation.Display name`, `Validation.Email` and `Validation.Password (sign-up)`: limits at each edge, Arabic and English, hidden characters, blocked names with other case, spaces or Arabic marks, an allowed longer word that contains a blocked one, 72 and 73 bytes with Arabic letters, and no input changed.
- [X] T027 [P] [US1] Write failing tests on the local stack in `tests/db/sign-up.test.ts` for `signUp`, `resendConfirmation` and `confirmEmail`: every matching row of the Contract's outcome table; no email for an existing account; two sign-ups at once create one account; an unconfirmed account older than 7 days frees its address; resending never extends the 7 days; many resend requests for an address with no account don't stop its owner from signing up; `check_email` after sign-up only when an account exists; a newer link replaces the older; an expired or used link; and a confirmed person has no session afterwards.
- [X] T028 [P] [US1] Write failing browser tests in `tests/e2e/accounts/sign-up.spec.ts`, in both languages: User Story 1 scenarios 1 to 5; opening the link twice without the button does not use it up; the link works in another browser; sign-up and confirm work with JavaScript off; name and email stay filled in after an error and the password does not; all account pages ask search engines not to list them (FR-021); 0 accessibility errors.

### Implementation for User Story 1

- [X] T029 [P] [US1] Create `modules/identity-access/application/names.ts` with the reviewed blocked list and the simplified comparison (research Decision 9), used for `data-model.md` `Validation.Display name`. (depends on T026)
- [X] T030 [P] [US1] Create `modules/identity-access/contracts/sign-up-input.ts` with the schemas for `data-model.md` `Validation.Display name`, `Validation.Email` and `Validation.Password (sign-up)`, and `modules/identity-access/application/normalize-email.ts`. Schemas must not change input. (depends on T026)
- [X] T031 [US1] Create `modules/identity-access/data/accounts.ts`: look up an address, delete one expired unconfirmed account, sign up, resend and confirm through Supabase. Confirming uses the client that never writes cookies and ends the session at once (research Decision 11). (depends on T018, T021)
- [X] T032 [US1] Create `modules/identity-access/application/sign-up.ts`, `resend-confirmation.ts` and `confirm-email.ts` per the Contract. Record the confirmation email attempt under its lock before Supabase is called, so two quick sign-ups can't both send; a blocked sign-up returns `wait`. On resend, record it only when the address has an unconfirmed account. Remove it if the service fails. Log `auth.rate_limited` without address or source. (depends on T022, T029, T030, T031)
- [X] T033 [P] [US1] Create `supabase/templates/confirmation.html` and its entry in `supabase/config.toml` per `contracts/pages.md` "Confirmation email", with the correct direction for each language and no display name.
- [X] T034 [US1] Add the sign-up, "check your email", resend and confirm texts to the `account` group in `i18n/dictionaries/ar.json` and `i18n/dictionaries/en.json`, including the note that the display name can be public and does not have to be real (FR-002). (depends on T008)
- [X] T035 [US1] Create the sign-up, resend and confirm actions in `app/[lang]/(account)/actions.ts`. They get the source from `getRequestContext`, check the language against the supported list, and never return a password. (depends on T032)
- [X] T036 [US1] Create `components/account/sign-up-form.tsx`, `resend-form.tsx` and `confirm-form.tsx`, and the pages `sign-up/page.tsx`, `resend-confirmation/page.tsx` and `confirm-email/page.tsx` in `app/[lang]/(account)/`, per `contracts/pages.md`. (depends on T024, T034, T035)
- [X] T037 [US1] Send `Referrer-Policy: strict-origin` (research Decision 11) for both language addresses of `confirm-email` in `next.config.ts`, and check it in `tests/e2e/accounts/sign-up.spec.ts`. (depends on T028)
- [X] T038 [US1] Run the tests of T026 to T028 (`tests/unit/identity-access/`, `tests/db/sign-up.test.ts`, `tests/e2e/accounts/sign-up.spec.ts`) and fix failures. (depends on T036, T037)

**Checkpoint**: A visitor can create and confirm an account in both languages.

---

## Phase 4: User Story 2 - Sign in and sign out (Priority: P1)

**Goal**: A person with a confirmed account signs in, stays signed in for up to 30 days without a visit, and signs out from any page.

**Independent Test**: With a ready confirmed account from the test helper, sign in, visit pages in both languages, reload and sign out. The header shows the right state each time.

### Tests for User Story 2

- [X] T039 [P] [US2] Write failing tests on the local stack in `tests/db/sign-in.test.ts`: every sign-in row of the Contract's outcome table; the same result for a wrong password and an unknown address; the right password is refused during the wait; `confirm_first` only with the right password; one session row on sign-in and none after sign-out; a copied cookie stops working after sign-out; a session at just under and just over 30 days; at most one time update an hour; no cookie means no connection; and no email, password or token in the captured logs (FR-010 to FR-012, FR-023, SC-006).
- [X] T040 [P] [US2] Write failing browser tests in `tests/e2e/accounts/sign-in.spec.ts`, in both languages: User Story 2 scenarios 1 to 5; the same visible answer for known and unknown addresses (SC-004); sign-out from the home page; sign-in with JavaScript off; page scripts can't read the session cookie; 0 accessibility errors.

### Implementation for User Story 2

- [X] T041 [US2] Create `modules/identity-access/data/sessions.ts` for `data-model.md` `Session Activity.session_id`, `Session Activity.user_id` and `Session Activity.last_seen_at`, and `modules/identity-access/data/sign-in.ts` for the Supabase sign-in and sign-out calls. Use `getClaims()`, never `getSession()`, for a decision. (research Decisions 3 and 5; depends on T018, T021)
- [X] T042 [US2] Create `modules/identity-access/contracts/sign-in-input.ts` (`data-model.md` `Validation.Password (sign-in)` and `Validation.Email`) and `modules/identity-access/application/sign-in.ts` and `sign-out.ts` per the Contract. Sign-out deletes our session row and the cookie even if Supabase is down. Log `auth.sign_in_failed` and `auth.rate_limited`. (depends on T022, T041)
- [X] T043 [US2] Create `getCurrentUser()` in `modules/identity-access/application/current-user.ts`, read once per request and never put in a shared cache (FR-018). (depends on T041)
- [X] T044 [US2] Add the sign-in, sign-out and header texts to the `account` group in `i18n/dictionaries/ar.json` and `i18n/dictionaries/en.json`. (depends on T034)
- [X] T045 [US2] Add the sign-in and sign-out actions to `app/[lang]/(account)/actions.ts`, and create `components/account/sign-in-form.tsx` and `app/[lang]/(account)/sign-in/page.tsx`. A successful sign-in goes to the home page; T051 adds the return path. (depends on T024, T035, T042, T044)
- [X] T046 [US2] Create `components/layout/account-nav.tsx` and use it in `app/[lang]/layout.tsx` inside `Suspense`, with the placeholder in `contracts/pages.md` "Header". Public pages must stay static around it and the header must not jump. (depends on T043, T045)
- [X] T047 [US2] Run `tests/db/sign-in.test.ts` and `tests/e2e/accounts/sign-in.spec.ts` and fix failures. Run the existing Chromium tests with no database to confirm that public pages still work alone. (depends on T046)

**Checkpoint**: Sign-in and sign-out work in both languages.

---

## Phase 5: User Story 3 - Protected pages and actions are refused without permission (Priority: P1)

**Goal**: Everything protected is refused on the server unless a rule allows it. A visitor returns to the page they wanted after signing in.

**Independent Test**: Request the account page and account data as a visitor, as the owner and as another user, also without the interface. Only the owner succeeds.

### Tests for User Story 3

- [X] T048 [P] [US3] Write failing unit tests in `tests/unit/identity-access/can.test.ts` (visitor, owner, other user, unknown action, unknown role) and `tests/unit/identity-access/return-path.test.ts` (the valid forms in `contracts/pages.md` "Safe return path" and at least 10 unsafe examples, SC-007).
- [X] T049 [P] [US3] Write failing tests in `tests/db/own-account.test.ts`: `getOwnAccount` refuses a visitor with `not_signed_in`, returns only the caller's data for two users, records `access.denied` without personal data, and changes nothing when refused; after the session has ended, `requireUser` refuses with `not_signed_in` (FR-013 to FR-015, SC-003).
- [X] T050 [P] [US3] Write failing browser tests in `tests/e2e/accounts/protected.spec.ts`, in both languages: a visitor goes to sign-in and back to the account page; an outside `next` is ignored; a direct request without the interface is refused; Back and reload after sign-out show sign-in; sign-out with JavaScript off, using the button on the account page, and a visitor sent to sign-in with JavaScript off (FR-020); a signed-in person who opens sign-in or sign-up goes to their account page.

### Implementation for User Story 3

- [X] T051 [US3] Create `modules/identity-access/application/return-path.ts` and use it in the sign-in action and page (`app/[lang]/(account)/actions.ts`, `app/[lang]/(account)/sign-in/page.tsx`). Check it again on submit, because the form value can be changed. (depends on T045, T048)
- [X] T052 [US3] Create `modules/identity-access/application/can.ts` (one rule, `account.read` on one's own account) and `require-user.ts`, then `modules/identity-access/data/profiles.ts` using `withUserTransaction` and `modules/identity-access/application/own-account.ts`, per the Contract. (depends on T016, T043, T048, T049)
- [X] T053 [US3] Create `app/[lang]/(account)/account/page.tsx` with only a heading and the sign-out button, and `components/account/go-to.tsx` (research Decision 12), which every "send" in this task uses instead of `redirect()`: a visitor is sent to sign-in with `next`. Send signed-in people away from `sign-in`, `sign-up` and `resend-confirmation`. (depends on T051, T052)
- [X] T054 [US3] Run `tests/unit/identity-access/`, `tests/db/own-account.test.ts` and `tests/e2e/accounts/protected.spec.ts` and fix failures. (depends on T053)

**Checkpoint**: The access rules that later Specs rely on are proven.

---

## Phase 6: User Story 4 - See my own account (Priority: P2)

**Goal**: A signed-in person sees their own name, email address and creation date.

**Independent Test**: Sign in as two users and check that each sees only their own information, in both languages.

- [X] T055 [P] [US4] Write failing browser tests in `tests/e2e/accounts/account.spec.ts`, in both languages: two users each see only their own data; the date follows the language format; "email confirmed" is shown; a name with HTML in it appears as plain text; 0 accessibility errors. Write a failing wording test in `tests/unit/identity-access/wording.test.ts` for the `account` dictionary group and `supabase/templates/confirmation.html`, using the forbidden words in `contracts/pages.md` "Wording" (FR-024, SC-008).
- [X] T056 [US4] Add the account page texts to `i18n/dictionaries/ar.json` and `i18n/dictionaries/en.json`, and show the data from `getOwnAccount()` in `app/[lang]/(account)/account/page.tsx`, using `components/ui/user-text.tsx` for the name and `i18n/format.ts` for the date. (depends on T053, T055)
- [X] T057 [US4] Run `tests/e2e/accounts/account.spec.ts` and `tests/unit/identity-access/wording.test.ts` and fix failures. (depends on T056)

**Checkpoint**: All four stories work.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T058 Extend `tests/unit/platform/ci-config.test.ts`, then update the `e2e` job in `.github/workflows/ci.yml` (T015 already updated `database`): it runs the `chromium` project without a database, then starts the stack, sets the settings from `supabase status` without printing them, runs the `accounts` project and stops the stack. Each job stays under 10 minutes; if `e2e` does not, split it in two.
- [X] T059 [P] Write tests in `tests/e2e/accounts/outage.spec.ts`: with the sign-in service unreachable, sign-up and sign-in show "temporarily unavailable", the account page shows the outage state and no account data, nothing is reported as done, the cookie is kept and public pages still work (FR-026).
- [X] T060 [P] Update `README.md` (start the stack, new settings, local inbox, memory advice) and apply the Contract's "Changes to Spec 002 contracts" to `specs/002-platform-kernel-data-foundation/contracts/` (`layers-and-checks.md`, `errors-and-validation.md`, `logging.md`, `configuration-and-secrets.md`, `data-store.md`).
- [X] T061 Run a security review of the whole change against FR-009 to FR-018 and FR-022 to FR-025: secrets in browser output, cookies, redirects, row policies, `security definer` functions and stored personal data. Fix findings and record the result in `specs/003-account-sign-up-sign-in/checklists/manual-review.md`.
- [X] T062 Run every command in `specs/003-account-sign-up-sign-in/quickstart.md` section 2, one at a time to save memory. Fix failures and record the results in `specs/003-account-sign-up-sign-in/checklists/manual-review.md`.
- [ ] T063 A person does the hand checks in `specs/003-account-sign-up-sign-in/quickstart.md` section 3, including the screen reader check, the times in SC-001 and SC-002, the Arabic wording and the blocked names, and records the result in `specs/003-account-sign-up-sign-in/checklists/manual-review.md`.
- [X] T064 Update the open items in `specs/003-account-sign-up-sign-in/plan.md`, check the Constitution again against the finished code, record the Phase 2 progress in `docs/DEVELOPMENT_PHASES.md`, and include any `AGENTS.md` update written by `next dev`.

---

## Dependencies & Execution Order

### Phases

- **Phase 1** comes first, in order. Its stop point can change the plan.
- **Phase 2** needs Phase 1 and blocks all stories.
- **US1** needs only Phase 2.
- **US2** comes after US1, because it extends the `account` texts (T034) and `actions.ts` (T035). It can still be tested alone with a ready account from the test helper.
- **US3** needs US2 (sign-in page and `getCurrentUser`).
- **US4** needs US3 (the account page and `getOwnAccount`).
- **Phase 7** needs all stories. T060 can start earlier.

### Shared files (never edit in parallel)

`i18n/dictionaries/*.json` (T008, T034, T044, T056), `app/[lang]/(account)/actions.ts` (T035, T045, T051), `app/[lang]/(account)/sign-in/page.tsx` (T045, T051, T053), `app/[lang]/(account)/account/page.tsx` (T053, T056), `supabase/config.toml` (T003, T033), `package.json` (T002, T003), `.github/workflows/ci.yml` and `tests/unit/platform/ci-config.test.ts` (T015, T058), `playwright.config.ts` (T006, T025), `tests/e2e/accounts/sign-up.spec.ts` (T028, T037).

### Parallel opportunities

- Phase 2: T005, T007, T009, T017, T020 and T024 together; then T012 and T013 after T011.
- US1: T026, T027 and T028 together; then T029, T030 and T033.
- US2: T039 and T040 together.
- US3: T048, T049 and T050 together.
- Phase 7: T059 and T060 together.
- On an 8 GB computer, tasks can be *written* in parallel, but run the build, database tests and browser tests one at a time.

### Parallel example: User Story 1

```text
Task: "Name and input tests in tests/unit/identity-access/"
Task: "Sign-up tests on the local stack in tests/db/sign-up.test.ts"
Task: "Browser tests in tests/e2e/accounts/sign-up.spec.ts"
```

---

## Implementation Strategy

### MVP first

1. Phase 1, then respect its stop point.
2. Phase 2.
3. Phase 3 (US1), then stop and check it by hand.

US1 alone shows the sign-up journey, but an account is only useful with sign-in and safe access. **Merge US1, US2 and US3 together.** US4 is small and can go in the same pull request.

### Incremental delivery

Commit after each phase, when its tests pass: Setup, Foundational, US1, US2, US3, US4, Polish. Each commit is easy to review and easy to return to if the computer stops again.

### Notes

- Some files were joined or named differently while building: all input schemas are in `contracts/input.ts`; the sign-in and sign-out calls are in `data/sessions.ts`; the password field and submit button are in `components/account/form-parts.tsx`; the T049 tests are in `tests/db/sign-in.test.ts`. T015 needed no change to the CI `database` job, because the tests read the local stack's settings themselves.
- This Spec adds no Google sign-in, password reset, admin role or identity data. If a task seems to need one, stop and raise it (Constitution VIII, FR-025).
- Use only the local stack. Never run `supabase db push` or link a hosted project in this Spec.
