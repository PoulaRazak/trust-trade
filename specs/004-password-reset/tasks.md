---

description: "Task list for Password Reset"
---

# Tasks: Password Reset

**Input**: Design documents from `/specs/004-password-reset/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. The code of Spec 003, which is on this branch.

**Tests**: Requested. The Constitution (VII), Spec SC-002 to SC-006 and research Decision 10 require them. Test tasks come first and must fail before the implementation.

**Organization**: Grouped by user story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 or US2, from `spec.md`
- Constrained fields are cited as `data-model.md` `<Entity>.<field>`. The rules are there, not here.
- "Contract" means `contracts/identity-access.md` and "Pages" means `contracts/pages.md`, both in this folder. "Decision" means research.md in this folder.

## Needed from the project owner

| Item (plan.md "Open items") | Needed before |
|---|---|
| Done 2026-12-26: review of the plan and this list | T001 |
| Accepted 2026-12-26: the known limit of Decision 3: if only the email service is down, the person still sees "check your email" | T013 |
| Hand checks of Specs 003 and 004, and a second security reviewer | T034, T035 |
| Hosted Supabase settings (open item 4) | Not in this task list; before any public use |

---

## Phase 1: Setup

**Purpose**: Prove the one untested fact, and have both emails ready.

- [X] T001 Re-read the installed Next.js guides on forms, `after`, `headers` and `io` in `node_modules/next/dist/docs/`, as `AGENTS.md` requires. Note any difference from the plan in `specs/004-password-reset/research.md`.
- [X] T002 Write `supabase/templates/recovery.html` and `supabase/templates/password-changed.html` in the style of `supabase/templates/confirmation.html`, following Pages "Emails". Choose the language as in Decision 8: the reset email from the redirect address, else the saved language; the notice from the saved language only.
- [X] T003 In `supabase/config.toml`, add both templates with subjects in both languages, turn on the "password changed" notice, and allow exactly the two language addresses of Decision 8. Restart with `npm run db:stop` and `npm run db:start`, which keep local data. Prove that the local sign-in service has the notice turned on, and record it in `specs/004-password-reset/research.md` under "Checked on this computer". (depends on T002)

**🛑 Stop point**: If the installed CLI refuses the notice settings, stop and tell the project owner. FR-008 then needs another way to send that email.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, limits and shared codes that both stories use.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Add failing cases for the field code `same_as_current` and the security event `auth.password_reset` to `tests/unit/platform/errors.test.ts`, `tests/unit/platform/error-keys.test.ts` and `tests/unit/platform/logging.test.ts`.
- [X] T005 Add the field code to `platform/errors/kinds.ts`, its general message to `i18n/dictionaries/ar.json` and `i18n/dictionaries/en.json`, and the event to `platform/logging/fields.ts`. (depends on T004)
- [X] T006 [P] Add the columns `encrypted_password`, `recovery_token` and `recovery_sent_at` to the test copy of `auth.users` in `tests/db/helpers.ts`.
- [X] T007 Write failing tests in `tests/db/password-reset-schema.test.ts`: changing `encrypted_password` deletes every session row of that account and of no other; an update that keeps the same value, or changes another column, deletes none; a rolled-back change deletes none; no API role may run the new function; the two new values of `data-model.md` `Attempt.kind` are accepted and an unknown one is refused; the hourly job removes the new kinds. (depends on T006)
- [X] T008 Create `supabase/migrations/<timestamp>_password_reset.sql` with `npm run db:new password_reset`, wrapped in `begin;` and `commit;`: `data-model.md` `Attempt.kind`, `Attempt.address_hash` with its index, and the trigger with its function from `data-model.md` "Account: password change". Apply it with `npx supabase migration up`, which keeps local data. (depends on T007)
- [X] T009 Add failing cases to `tests/db/attempts.test.ts`: the limits of `data-model.md` `Attempt.kind` `reset_address` and `reset_source`, including parallel requests; `undo`; `sign_in` stores `data-model.md` `Attempt.address_hash` and the other kinds leave it empty; clearing by address removes `sign_in` rows from every source, and no other address or kind. (depends on T008)
- [X] T010 Extend `modules/identity-access/data/attempts.ts` with the two kinds, `address_hash` for `sign_in`, and `clearSignInAttempts(email)`. Pass the address from `modules/identity-access/application/sign-in.ts` if the function needs it separately. (depends on T009)

**Checkpoint**: `npm run test:db` and `npm test` pass, and sign-in works as before.

---

## Phase 3: User Story 1 - Get back into my account (Priority: P1) 🎯 MVP

**Goal**: A person asks for a link, sets a new password and signs in with it.

**Independent Test**: With a confirmed account, ask for a reset in each language, set a new password from the email, and check that the new password works and the old one does not.

### Tests for User Story 1

- [X] T011 [P] [US1] Add failing cases to `tests/unit/identity-access/input.test.ts` for the reset request (`data-model.md` `Validation.Email`) and the new password form (`data-model.md` `Validation.New password`, `Validation.Token`).
- [X] T012 [P] [US1] Write failing tests in `tests/db/password-reset.test.ts`, using `tests/db/account-helpers.ts` and the local inbox: the email arrives in the language of the request, also when the saved language differs; a valid link changes the password, the new one signs in and the old one doesn't; links that are used, replaced, 1 hour old or malformed give `link_invalid`; a link just under 1 hour old works; checking a link does not use it up; a password that breaks a rule, or is the current one, is refused and the link still works; a dead link is reported before any password message; two submits at once change the password once. (FR-003 to FR-005, SC-003)

### Implementation for User Story 1

- [X] T013 [US1] Add the input schemas for `data-model.md` `Validation.Email`, `Validation.New password` and `Validation.Token` to `modules/identity-access/contracts/input.ts`, reusing the existing rules, and the result types of the Contract to `modules/identity-access/contracts/index.ts`. (depends on T005, T011)
- [X] T014 [US1] Create `modules/identity-access/data/password-reset.ts`: send a reset email with the language address (Decision 8); find the account of a valid link (Decision 2); check whether a password is the current one and end the session that opens (Decision 4); use the link, save the password and end Supabase's sessions. Map provider errors through `modules/identity-access/data/provider-errors.ts`. (depends on T003, T008, T012)
- [X] T015 [US1] Create `modules/identity-access/application/request-password-reset.ts` in the order of Decision 3: count by address and source, check the service, answer, then look up and send. Move the send step of `modules/identity-access/application/resend-confirmation.ts` to where both can use it, for unconfirmed accounts. A failed send is not counted. (depends on T010, T013, T014)
- [X] T016 [US1] Create `modules/identity-access/application/reset-password.ts` with `isResetLinkValid` and `resetPassword`, in the Contract's "Order in `resetPassword`". (depends on T013, T014)
- [X] T017 [US1] Add the texts of Pages to `i18n/dictionaries/en.json` and `i18n/dictionaries/ar.json`: sign-in link, both pages, the field message for `same_as_current`, and the dead-link text of Decision 9. (depends on T005)
- [X] T018 [US1] Add `forgotPasswordAction` and `resetPasswordAction` to `app/[lang]/(account)/actions.ts`. Send later with `after`, as `resendAction` does. A password is never returned to the browser. (depends on T015, T016)
- [X] T019 [P] [US1] Create `components/account/forgot-password-form.tsx` and `components/account/reset-password-form.tsx` from the parts in `components/account/form-parts.tsx`, following Pages. Reuse `components/account/resend-form.tsx` if only its labels would differ.
- [X] T020 [US1] Create `app/[lang]/(account)/forgot-password/page.tsx` and `app/[lang]/(account)/reset-password/page.tsx` with `instant = false`, and add the link to `app/[lang]/(account)/sign-in/page.tsx` and `components/account/sign-in-form.tsx`. The reset page checks the link when it opens. A signed-in person is not sent away. (depends on T017, T018, T019)
- [X] T021 [US1] Extend the `Referrer-Policy` rule in `next.config.ts` to `reset-password` (FR-010). (depends on T020)
- [X] T022 [US1] Write `tests/e2e/accounts/password-reset.spec.ts`, with a reset-link helper in `tests/e2e/accounts/helpers.ts`: the full journey from the sign-in page in both languages, with and without JavaScript; opening the link in another browser and reloading it; the current password refused and then a new one accepted; a used link; the referrer header; each page accessible, titled and `noindex`, in every state. (FR-001, FR-012, SC-006; depends on T020, T021)

**Checkpoint**: A person can reset a password in both languages. Don't merge yet: User Story 2 proves the protection.

---

## Phase 4: User Story 2 - A reset protects the account from others (Priority: P1)

**Goal**: A request tells a stranger nothing, a reset ends every session, and the owner is told.

**Independent Test**: Compare the answers for known and unknown addresses. Sign in on two browsers, reset the password, and check that both are signed out and that a notice email arrives.

### Tests for User Story 2

- [X] T023 [P] [US2] Write failing tests in `tests/db/password-reset-protection.test.ts`: the answer is identical for confirmed, unconfirmed, unknown and limited addresses, and comes before any lookup; only a confirmed address gets a reset link, and an unconfirmed one gets a confirmation email within its own limit; two signed-in browsers are both refused afterwards; the notice arrives in the saved language, also when the reset used the other one, with a `forgot-password` link and no token; a wait after 5 wrong passwords ends after a reset, from every source, but not after only asking or opening the link; a failure to clear the wait does not undo the reset. (FR-002, FR-007 to FR-009, SC-002, SC-004)
- [X] T024 [P] [US2] Add failing cases to `tests/db/sign-in.test.ts`: a sign-in whose password check finished just before a password change is `rejected` and leaves no session row (Decision 6).
- [X] T025 [P] [US2] Write failing tests in `tests/db/password-reset-protection.test.ts` (planned as a file of its own): over whole journeys, including refused and failed ones, captured logs hold no token, password or address; `auth.password_reset` and `auth.rate_limited` are recorded once each where due. (FR-010, FR-011, SC-005)

### Implementation for User Story 2

- [X] T026 [US2] Change `openSession` in `modules/identity-access/data/sessions.ts` to compare the password digest under a row lock before saving the session (Decision 6). (depends on T024)
- [X] T027 [US2] In `modules/identity-access/application/reset-password.ts`, clear the sign-in wait after a completed reset, log a warning if that fails, and record `auth.password_reset`. In `modules/identity-access/application/request-password-reset.ts`, record `auth.rate_limited`. (FR-007, FR-011; depends on T010, T016, T023, T025)
- [X] T028 [US2] Extend `tests/e2e/accounts/password-reset.spec.ts`: two signed-in browsers are both sent to sign-in after a reset; the page is identical for a known and an unknown address; the reset page shows no account data. Extend `tests/e2e/accounts/outage.spec.ts`: both forms show "temporarily unavailable" and report nothing as done. (FR-002, FR-006, FR-013; depends on T022, T026, T027)

**Checkpoint**: Both stories pass their independent tests.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T029 [P] Check that `tests/unit/identity-access/wording.test.ts` and `tests/unit/dictionaries.test.ts` cover the new texts and both new email templates, and extend them if not.
- [ ] T030 [P] Update `README.md` with the reset flow and the new local email settings. Update the Phase 2 status in `docs/DEVELOPMENT_PHASES.md`.
- [X] T031 If the project owner accepted the known limit of Decision 3, correct the "account or email service is unavailable" edge case in `specs/004-password-reset/spec.md` and close open item 5 in `specs/004-password-reset/plan.md`. If not, change the design before going on.
- [ ] T032 Run every command in `specs/004-password-reset/quickstart.md` section 2, plus `npm run test:e2e -- --project=chromium`. Record the results in `specs/004-password-reset/checklists/manual-review.md`. Confirm that each CI job stays under 10 minutes. (depends on T028 to T030)
- [ ] T033 Review the code against FR-001 to FR-014 and the Constitution (IV), and record each finding in `specs/004-password-reset/checklists/manual-review.md`. Then update `specs/004-password-reset/plan.md` and `specs/004-password-reset/research.md` where the code differs. (depends on T032)
- [ ] T034 A second person reviews the security parts of Specs 003 and 004 and records it in `specs/004-password-reset/checklists/manual-review.md`. (depends on T033)
- [ ] T035 A person does the hand checks of `specs/004-password-reset/quickstart.md` section 3 together with T063 of `specs/003-account-sign-up-sign-in/tasks.md`, and records them in the `checklists/manual-review.md` of each Spec. (depends on T033)

---

## Dependencies & Execution Order

### Phases

- **Setup** (T001 to T003) → **Foundational** (T004 to T010) → **User Story 1** (T011 to T022) → **User Story 2** (T023 to T028) → **Polish** (T029 to T035).
- User Story 2 checks and completes the use cases of User Story 1, so it comes second. Its T024 and T026 need only Phase 2.
- After T035: merge Spec 003 first, then Spec 004.

### Shared files (never edit in parallel)

- `i18n/dictionaries/*.json`: T005, T017
- `modules/identity-access/application/reset-password.ts` and `request-password-reset.ts`: T015, T016, T027
- `tests/e2e/accounts/password-reset.spec.ts`: T022, T028
- `specs/004-password-reset/research.md`: T001, T003, T033

### Parallel opportunities

- Phase 2: T004 with T006
- User Story 1: T011 with T012; then T019 with T014 to T018
- User Story 2: T023, T024 and T025
- Polish: T029 with T030

### Parallel example: User Story 2

```text
T023 tests/db/password-reset-protection.test.ts
T024 tests/db/sign-in.test.ts
T025 tests/db/password-reset-protection.test.ts (with T023)
```

Tests that use the local stack share one database and inbox, so write them in parallel but follow the run settings in `vitest.db.config.mts`.

---

## Implementation Strategy

### MVP first

Phases 1 to 3 give a working reset. It is **not** safe to release alone: until T026 and T027, a sign-in during the change could survive and the wait is not cleared. Release both stories together.

### Incremental delivery

1. Phases 1 and 2: nothing visible changes and sign-in still works.
2. User Story 1: try a reset by hand.
3. User Story 2: protection proven.
4. Polish, then the hand checks of all of Phase 2 at once.

### Notes

- Commit after each task or small group. Mark a task `[X]` only when its checks pass.
- If a task shows that the plan is wrong, change the plan first.
