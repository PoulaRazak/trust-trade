# Feature Specification: Password Reset

**Feature Branch**: `004-password-reset` (created from `003-account-sign-up-sign-in` on 2026-12-26, so that all of Phase 2 can be tested by hand together before either Spec is merged)

**Created**: 2026-12-24

**Status**: Draft

**Phase**: 2 — Identity & Accounts (Spec 2.2 in `docs/DEVELOPMENT_PHASES.md`)

**Input**: User description: "Start Phase 2: Identity & Accounts. Email and password accounts with password reset." This is the second of two Phase 2 Specs. The first is `003-account-sign-up-sign-in`.

## Context

People forget passwords. Without a safe way back in, they lose their account and everything they wrote with it.
Password reset is also a common way to steal accounts, so it has its own Spec with its own security rules. It
uses the accounts, emails, sessions and access rules created in Spec 003.

## Clarifications

### Session 2026-12-26

- Q: If someone is locked out for 15 minutes after 5 wrong passwords, should completing a password reset let them sign in right away? → A: Yes. A completed reset clears the wait for that email address.
- Q: How many password reset emails can be requested before a person has to wait? → A: For each address, 1 per minute and 5 per hour. From one source, 10 per hour.
- Q: Can someone choose their current password again as the "new" password during a reset? → A: No. It is refused with a clear message next to the field, and the link can still be used.
- Q: May we keep a short-lived, protected record of who asked for a password reset, so the limits can work? → A: Yes, under the same rules as Spec 003: protected form only, for at most 24 hours, and only for the reset limits.
- Q: What should the "your password was changed" email tell someone to do if they didn't change it themselves? → A: First secure their email account by changing its password, then reset the Trust Trade password, with a link to the "Forgot password?" page.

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
- The person is waiting after 5 wrong passwords: the reset works, and they can sign in with the new password at once.
- The person did not ask for the reset: ignoring the email changes nothing, and the email says so.
- The account service is unavailable: the "temporarily unavailable" message is shown and nothing is reported as done.
- Only the email service is unavailable when a reset is requested: the usual "check your email" message is shown, because an error would reveal that the address has an account. The failure is recorded and the request is not counted. (Accepted by the Product Lead on 2026-12-26.)
- The new password was saved but the notice email could not be sent: the reset still counts as completed and the failure is recorded.
- The current password is entered as the new one: it is refused next to the field, nothing changes, and the link can still be used.
- The form is submitted twice quickly: the password is changed once and the person sees a clear result.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The sign-in page MUST offer a way to ask for a password reset with an email address.
- **FR-002**: The visible response to a reset request MUST NOT reveal whether the address has an account, whether it is confirmed, or whether a limit was reached.
- **FR-003**: A reset email MUST be sent only to the address of a confirmed account, in the language active when it was requested.
- **FR-004**: A reset link MUST work once, MUST expire within 1 hour, and MUST stop working when a newer one is issued or the password changes. Opening it alone MUST NOT use it up.
- **FR-005**: The new password MUST follow the same rules as in Spec 003 FR-003, and MUST be different from the current password. A refused password MUST NOT use up the link.
- **FR-006**: A reset link MUST allow only setting a new password. It MUST NOT give access to any other account data or action.
- **FR-007**: A completed reset MUST end all existing sessions of that account, and the person MUST then sign in with the new password. It MUST also clear the failed sign-in attempts for that email address, so a wait under Spec 003 FR-012 ends at once. Asking for a reset or opening the link MUST NOT clear them.
- **FR-008**: The owner MUST be told by email when the password has been changed, in the language saved for the account's emails, not the one used during the reset. The email MUST say what to do if it was not them: first change the password of their email account, then reset their Trust Trade password. It MUST link to the page for asking for a reset, and MUST NOT contain a reset link, a token or a password.
- **FR-009**: Reset requests MUST be limited to one per minute and 5 per hour for each address, and to 10 per hour from one source. The limits MUST apply in the same way to addresses without an account, and MUST end by themselves.
- **FR-010**: Reset links, tokens, passwords and email addresses MUST NOT appear in logs or error messages, and the reset page MUST NOT pass its address on to other sites.
- **FR-011**: Reset requests that reach a limit, and completed resets, MUST be recorded as security events with no personal data.
- **FR-012**: All pages, messages and emails MUST be available in Arabic and English, meet the accessibility rules set in Spec 001, work without JavaScript, and be kept out of search engines.
- **FR-013**: Failures MUST use the error kinds from Spec 002 and show safe, translated messages.
- **FR-014**: To apply the limits in FR-009, the system may keep a protected form of the address and source of recent reset requests, which can't be read back, for at most 24 hours and for no other use. This adds one use to the record allowed by Spec 003 FR-022. This Spec MUST NOT store any other new personal data.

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
- **Depends on Spec 003**, which is implemented on its own branch and must be merged before this one.
- The 1-hour link life is a common default and can be changed.
- Out of scope: changing the password or email address from the account page, security questions, reset by phone, and help from support staff. A signed-in person who wants a new password can use this flow.
- A person who has lost access to their mailbox can't recover the account in the MVP.
- Email delivery uses the service chosen in Spec 003's plan.
