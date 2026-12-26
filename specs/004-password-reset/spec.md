# Feature Specification: Password Reset

**Feature Branch**: `004-password-reset` (to be created from `main` after Spec 003 is merged; the Spec is written on `phase-2-specs`)

**Created**: 2026-12-24

**Status**: Draft

**Phase**: 2 — Identity & Accounts (Spec 2.2 in `docs/DEVELOPMENT_PHASES.md`)

**Input**: User description: "Start Phase 2: Identity & Accounts. Email and password accounts with password reset." This is the second of two Phase 2 Specs. The first is `003-account-sign-up-sign-in`.

## Context

People forget passwords. Without a safe way back in, they lose their account and everything they wrote with it.
Password reset is also a common way to steal accounts, so it has its own Spec with its own security rules. It
uses the accounts, emails, sessions and access rules created in Spec 003.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get back into my account (Priority: P1)

A person who forgot their password opens "Forgot password?" from the sign-in page and enters their email
address. They receive an email with a reset link, choose a new password, and sign in with it.

**Why this priority**: This is the whole purpose of the Spec.

**Independent Test**: With a prepared confirmed account, ask for a reset in each language, set a new password from the email, and check that the new password works and the old one does not.

**Acceptance Scenarios**:

1. **Given** a confirmed account, **When** its email address is submitted, **Then** a "check your email" message is shown and one reset email arrives in the active language.
2. **Given** a valid reset link, **When** a new password that meets the rules is submitted, **Then** the password is changed and the person is invited to sign in.
3. **Given** a changed password, **When** the old password is used, **Then** sign-in is refused.
4. **Given** a new password that breaks the rules, **When** it is submitted, **Then** the problem is explained next to the field, the password is not changed, and the link can still be used.
5. **Given** an expired, replaced or already used link, **When** it is opened, **Then** the person sees a clear message and can ask for a new email.

---

### User Story 2 - A reset protects the account from others (Priority: P1)

Asking for a reset never tells a stranger who has an account, and completing one ends every existing session, so
someone who had access before loses it. The owner is told that the password changed.

**Why this priority**: A reset flow without these rules would weaken every account created in Spec 003.

**Independent Test**: Compare the responses for known and unknown addresses. Sign in on two browsers, reset the password, and check that both are signed out and that a notice email arrives.

**Acceptance Scenarios**:

1. **Given** an address without an account, **When** a reset is requested, **Then** the visible response is the same as for an existing account and no reset link is sent.
2. **Given** an account signed in on two browsers, **When** its password is reset, **Then** both must sign in again.
3. **Given** a completed reset, **When** the password has changed, **Then** the owner receives an email saying so, with advice on what to do if it was not them, and with no password in it.
4. **Given** many reset requests for one address, **When** the limit is reached, **Then** no more emails are sent for a limited time and the visible response does not change.

---

### Edge Cases

- A second reset is requested before the first is used: only the newest link works.
- An email security tool opens the link first: opening it does not use it up.
- The link is opened on a different device or browser: it still works.
- The account's email was never confirmed: the visible response is the same. The person is sent a confirmation email instead of a reset link.
- A signed-in person uses the reset: it works in the same way, and they must sign in again.
- The person did not ask for the reset: ignoring the email changes nothing, and the email says so.
- The account or email service is unavailable: the "temporarily unavailable" message is shown and nothing is reported as done.
- The new password was saved but the notice email could not be sent: the reset still counts as completed and the failure is recorded.
- The form is submitted twice quickly: the password is changed once and the person sees a clear result.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The sign-in page MUST offer a way to ask for a password reset with an email address.
- **FR-002**: The visible response to a reset request MUST NOT reveal whether the address has an account, whether it is confirmed, or whether a limit was reached.
- **FR-003**: A reset email MUST be sent only to the address of a confirmed account, in the language active when it was requested.
- **FR-004**: A reset link MUST work once, MUST expire within 1 hour, and MUST stop working when a newer one is issued or the password changes. Opening it alone MUST NOT use it up.
- **FR-005**: The new password MUST follow the same rules as in Spec 003 FR-003.
- **FR-006**: A reset link MUST allow only setting a new password. It MUST NOT give access to any other account data or action.
- **FR-007**: A completed reset MUST end all existing sessions of that account, and the person MUST then sign in with the new password.
- **FR-008**: The owner MUST be told by email when the password has been changed.
- **FR-009**: Repeated reset requests MUST be limited for a period of time, for each address and for each source.
- **FR-010**: Reset links, tokens, passwords and email addresses MUST NOT appear in logs or error messages, and the reset page MUST NOT pass its address on to other sites.
- **FR-011**: Reset requests that reach a limit, and completed resets, MUST be recorded as security events with no personal data.
- **FR-012**: All pages, messages and emails MUST be available in Arabic and English, meet the accessibility rules set in Spec 001, work without JavaScript, and be kept out of search engines.
- **FR-013**: Failures MUST use the error kinds from Spec 002 and show safe, translated messages.

### Key Entities

- **Reset Link**: A single-use proof, valid for at most 1 hour, that the person can read the account's mailbox. It allows one action: setting a new password.
- **Account** and **Session**: Defined in Spec 003. This Spec changes an account's password and ends its sessions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can set a new password and sign in within 2 minutes, not counting email delivery time.
- **SC-002**: The visible response is identical in 100% of tested cases for confirmed, unconfirmed, unknown and limited addresses.
- **SC-003**: 100% of used, expired and replaced links are refused.
- **SC-004**: 100% of sessions that existed before a reset are refused afterwards.
- **SC-005**: 0 passwords, tokens or email addresses appear in logs or error messages in tests that look for them.
- **SC-006**: 100% of pages, messages and emails exist in both languages, with 0 missing translations and 0 automatically detected accessibility errors.

## Assumptions

- **Decided by the Product Lead on 2026-12-24 (D-04)**: password reset by email is part of the first set of account flows.
- **Depends on Spec 003**, which must be implemented and merged first.
- The 1-hour link life is a common default and can be changed in Clarify.
- Out of scope: changing the password or email address from the account page, security questions, reset by phone, and help from support staff. A signed-in person who wants a new password can use this flow.
- A person who has lost access to their mailbox can't recover the account in the MVP.
- Email delivery uses the service chosen in Spec 003's plan.
