# Feature Specification: Account Sign-up & Sign-in

**Feature Branch**: `003-account-sign-up-sign-in` (to be created from `main` when implementation starts; the Spec is written on `phase-2-specs`)

**Created**: 2026-12-24

**Status**: Approved by the Product Lead on 2026-12-24

**Phase**: 2 — Identity & Accounts (Spec 2.1 in `docs/DEVELOPMENT_PHASES.md`)

**Input**: User description: "Start Phase 2: Identity & Accounts. Sign-up and sign-in with email and password, with email confirmation. Google sign-in is added later." This is the first of two Phase 2 Specs. The second is `004-password-reset`.

## Context

Anyone can read public information on Trust Trade without an account. Later features need to know who is
acting: a person must be signed in to write a review, attach evidence or manage a group. This Spec lets people
create an account, confirm their email address, sign in and sign out, and it sets the rule that every protected
action is refused on the server unless it is explicitly allowed.

A confirmed email address proves only that a person can read that mailbox. It says nothing about who they are
or whether their experience with a group is real (Constitution Principle II). The word "Verified" and its
Arabic equivalent are therefore never used for accounts.

## Clarifications

### Session 2026-12-24

- Q: Should sign-up ask for a public display name? → A: Yes. One display name, which does not have to be the person's real name.
- Q: How long does a person stay signed in without visiting the site? → A: 30 days.
- Q: Which roles are needed now? → A: Only visitor and user. An admin role is added in Phase 3; other roles come with the Specs that need them.
- Q: What happens when someone signs up with an email address that already has an account? → A: The sign-up page says that the address already has an account. The Product Lead accepts that this lets anyone check whether an address is registered.
- Q: What happens to an account whose email is never confirmed? → A: It is deleted 7 days after sign-up, and the address can be used again.
- Q: How many wrong passwords are allowed before a person must wait? → A: 5 within 15 minutes, then a 15-minute wait.
- Q: Are display names that look official blocked? → A: Yes. A short list of Arabic and English names is refused with a clear message. Names do not have to be unique.
- Q: May the sign-in service and our own session record keep technical session data? → A: Yes: last sign-in and last visit times, and an IP address and browser name for each session, only to keep sessions safe and to end them (FR-022).
- Q: May the address of the confirmation link contain its single-use token? → A: Yes. It is the only exception in SC-006, because the link can't work without it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account and confirm the email address (Priority: P1)

A visitor enters a display name, an email address and a password. Trust Trade sends an email with a confirmation link, in the
language the visitor is using. The visitor opens the link, confirms, and can then sign in.

**Why this priority**: Nothing else in this Spec works without an account, and confirming the address prevents accounts being used with someone else's email.

**Independent Test**: Create an account in each language with a new address, read the email, confirm, and check that the account can sign in only after confirmation.

**Acceptance Scenarios**:

1. **Given** a visitor with an unused email address, **When** they submit a valid display name, email and password, **Then** they see a "check your email" message and receive one confirmation email in the active language.
2. **Given** a confirmation email, **When** the person opens the link and confirms, **Then** the address is marked as confirmed and they are invited to sign in.
3. **Given** an email address that already has an account, **When** someone tries to sign up with it, **Then** they see "this email already has an account" with links to sign in and to ask for a new confirmation email, no email is sent, no second account is created, and the existing account is unchanged.
4. **Given** a missing display name, an invalid email or a password that breaks the rules, **When** the form is submitted, **Then** each problem is explained next to its field, the display name and email stay filled in, and no account is created.
5. **Given** an expired or already used link, **When** it is opened, **Then** the person sees a clear message and can ask for a new email.

---

### User Story 2 - Sign in and sign out (Priority: P1)

A person with a confirmed account signs in with their email and password, stays signed in while moving around
the site and changing language, and can sign out from any page.

**Why this priority**: This is the core value of the phase. Every later protected feature depends on it.

**Independent Test**: With a prepared confirmed account, sign in, visit several pages in both languages, reload, sign out, and check that the account page can no longer be read.

**Acceptance Scenarios**:

1. **Given** a confirmed account, **When** the correct email and password are submitted, **Then** the person is signed in and the site shows that they are signed in.
2. **Given** a wrong password or an unknown email, **When** the form is submitted, **Then** the same message is shown in both cases and it does not reveal whether the account exists.
3. **Given** an account whose email is not confirmed, **When** the correct password is submitted, **Then** the person is not signed in, is told to confirm their email, and can ask for a new confirmation email.
4. **Given** a signed-in person, **When** they switch language or reload, **Then** they stay signed in.
5. **Given** 5 wrong passwords for one address within 15 minutes, **When** a sixth attempt is made from the same place, **Then** it is refused with a "try again later" message, and works again after 15 minutes.
6. **Given** a signed-in person, **When** they sign out, **Then** protected pages are no longer available in that browser, including with the browser's Back button after a reload.

---

### User Story 3 - Protected pages and actions are refused without permission (Priority: P1)

A visitor who opens a page that needs an account is sent to sign in, and returns to that page afterwards. Every
protected read and write is checked on the server, whatever the interface shows.

**Why this priority**: Constitution IV requires server-side enforcement for every protected read and write. Later features rely on this rule being correct from the start.

**Independent Test**: Request the account page and account data as a visitor, as the owner, and as a different user. Only the owner succeeds, including when the interface is bypassed.

**Acceptance Scenarios**:

1. **Given** a visitor, **When** they open a page that needs an account, **Then** they are taken to sign-in in the same language and returned to that page after signing in.
2. **Given** a return address that points outside Trust Trade, **When** the person signs in, **Then** it is ignored and they go to the home page.
3. **Given** a request made without the interface, **When** a visitor calls a protected action directly, **Then** it is refused with "not signed in" and nothing changes.
4. **Given** two users, **When** one tries to read or change the other's account data, **Then** it is refused.
5. **Given** an action that has no access rule, **When** anyone attempts it, **Then** it is refused by default.

---

### User Story 4 - See my own account (Priority: P2)

A signed-in person opens a simple account page showing their own account information and a way to sign out.

**Why this priority**: It gives the first protected page, which proves the access rules, but it adds little value alone.

**Independent Test**: Sign in as two different users and check that each sees only their own information.

**Acceptance Scenarios**:

1. **Given** a signed-in person, **When** they open the account page, **Then** they see their own display name, email address and the date the account was created, formatted for the active language.
2. **Given** the account page, **When** its wording is checked in both languages, **Then** a confirmed email is described as "email confirmed" and never as "Verified".

---

### Edge Cases

- The session ends while a person is filling in a form: the action is refused with a message asking them to sign in again, and is not reported as successful. This Spec has no protected form, so it checks the refusal itself. The first Spec with such a form checks the message in the form.
- The confirmation email does not arrive: the person can ask for another, at most once a minute. A newer link replaces the older one.
- An email security tool opens the confirmation link before the person does: opening the link alone does not use it up. The person confirms with an explicit action.
- The link is opened on a different device or browser: it still works.
- Someone signs up with another person's email address: the account can't be used unless the mailbox owner confirms it, and the email says to ignore it if they did not ask for it. The address becomes free again after 7 days.
- The same address is typed with different capital letters or with spaces around it: it is treated as the same address.
- A display name looks official, such as "Trust Trade" or "ADMIN": it is refused next to the field and the person can choose another. A name that only contains such a word inside a longer word is allowed.
- The form is submitted twice quickly: one account is created.
- Many wrong passwords are tried: after 5 within 15 minutes, further attempts are refused for 15 minutes. The owner can still sign in from another place and is never locked out permanently.
- The account or email service is unavailable: the person sees the "temporarily unavailable" message and is not told that the action succeeded.
- A signed-in person opens the sign-in or sign-up page: they are taken to their account page.
- JavaScript is turned off or has not loaded yet: sign-up, sign-in and sign-out still work.

## Requirements *(mandatory)*

### Functional Requirements

**Sign-up and confirmation**

- **FR-001**: Visitors MUST be able to create an account with a display name, an email address and a password.
- **FR-002**: The display name MUST be 2 to 50 characters long, MUST accept Arabic and English, and does not have to be unique. The form MUST say that the name can be shown publicly and does not have to be a real name. The name MUST be stored as entered and shown safely as text. A name that matches a reviewed list of official-looking names in Arabic and English (at least the product name, "admin", "support" and "moderator", with their Arabic equivalents) MUST be refused with a clear message, ignoring letter case and extra spaces.
- **FR-003**: Passwords MUST be at least 8 characters long, MUST accept any character including Arabic letters and spaces, and MUST NOT be silently changed or shortened. A password over the supported maximum MUST be rejected with a clear message.
- **FR-004**: The system MUST send a confirmation email in the language active at sign-up, and MUST NOT allow sign-in until the address is confirmed.
- **FR-005**: A confirmation link MUST work once, MUST expire within 24 hours, and MUST need an explicit action by the person after opening it.
- **FR-006**: A person MUST be able to ask for a new confirmation email. The response MUST be the same whether or not the address has an unconfirmed account.
- **FR-007**: Each email address MUST belong to at most one account, ignoring letter case and surrounding spaces. An account that is not confirmed within 7 days of sign-up MUST be deleted with all its data, and its address MUST then be free to use again. Asking for a new confirmation email MUST NOT extend the 7 days. A confirmed account MUST never be deleted by this rule.

**Sign-in, sessions and sign-out**

- **FR-008**: A person with a confirmed account MUST be able to sign in with email and password, and sign out from every page.
- **FR-009**: Sign-up MUST say when an email address already has an account, and MUST NOT show anything else about that account. Sign-in and requests for a new confirmation email MUST NOT reveal whether an address has an account.
- **FR-010**: A signed-in session MUST last until 30 days pass without a visit, and MUST end immediately in that browser on sign-out.
- **FR-011**: Session credentials MUST NOT be readable by scripts running in the page and MUST NOT appear in addresses, logs or error messages.
- **FR-012**: After 5 wrong passwords within 15 minutes for one email address from one source, further sign-in attempts for that address from that source MUST be refused for 15 minutes, even with the correct password. The message MUST say to try again later, and MUST be the same for addresses without an account. The wait MUST end by itself. Confirmation emails MUST be limited to one per minute and 5 per hour for each address, and sign-ups to 10 per hour from one source.

**Access rules**

- **FR-013**: Every protected read and write MUST be authorized on the server. Hiding something in the interface MUST NOT be the only protection.
- **FR-014**: Access MUST be refused unless a rule explicitly allows it, both in the application and in the data store.
- **FR-015**: A person MUST be able to read only their own account data, and MUST NOT be able to change their own role.
- **FR-016**: The system MUST support exactly two roles: visitor (not signed in) and user. Every new account MUST be a user. Sign-up MUST NOT offer or accept any other role.
- **FR-017**: A visitor who opens a protected page MUST be sent to sign-in in the same language and returned to the page afterwards. Only addresses inside Trust Trade MUST be accepted for the return.
- **FR-018**: Account data MUST NOT be stored in any shared copy that could be shown to another person.

**Interface, privacy and records**

- **FR-019**: All pages, messages and emails MUST be fully available in Arabic and English, with correct direction, and MUST meet the accessibility rules set in Spec 001.
- **FR-020**: Sign-up, sign-in and sign-out MUST work without JavaScript.
- **FR-021**: Account pages, including sign-up and sign-in, MUST NOT be offered to search engines for listing.
- **FR-022**: The system MUST store only the personal data this Spec names: email address, a protected form of the password that can't be read back, language for emails, role, creation and confirmation dates, and display name. To keep sessions safe and to end them, and for no other use, it may also keep technical session data: last sign-in time, last visit time, and an IP address and browser name for each session. To apply the limits in FR-012 it may also keep a protected form of the address and source of recent attempts, for at most 24 hours and for no other use.
- **FR-023**: Failed sign-ins and refused access MUST be recorded as security events without the email address, password or any token.
- **FR-024**: A confirmed email MUST NOT be shown with the word "Verified", its Arabic equivalent, or the visual style reserved for review labels, and MUST NOT affect any review label.
- **FR-025**: This Spec MUST NOT add identity verification, or any data or groundwork for it.
- **FR-026**: Failures MUST use the error kinds from Spec 002 and show safe, translated messages.

### Key Entities

- **Account**: The means of signing in. It has an email address, a protected password and a confirmation date. It starts as unconfirmed and becomes confirmed, or is deleted after 7 days.
- **User Profile**: Trust Trade's own minimal record for one account: display name, role, language for emails and creation date. Later Specs refer to it.
- **Session**: A period in which one browser is signed in to one account.
- **Confirmation Link**: A single-use, expiring proof that a person can read a mailbox.
- **Access Rule**: A statement that a role may perform an action on something. Without a rule, the action is refused.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new visitor can create an account, confirm the email and sign in within 3 minutes, not counting email delivery time.
- **SC-002**: A returning user can sign in within 30 seconds.
- **SC-003**: 100% of tested protected reads and writes are refused for visitors and for other users, including when the interface is bypassed.
- **SC-004**: For known and unknown addresses, the visible response of failed sign-in and "send again" is identical in 100% of tested cases.
- **SC-005**: 100% of the pages, messages and emails in this Spec exist in both languages, with 0 missing translations and 0 automatically detected accessibility errors.
- **SC-006**: 0 passwords, tokens or email addresses appear in logs, page addresses or error messages in tests that look for them. The only exception is the single-use token in the address of the confirmation link itself.
- **SC-007**: 0 external return addresses are followed in a test set of at least 10 unsafe examples.
- **SC-008**: 0 uses of the review label wording appear for account status in either language.

## Assumptions

- **Decided by the Product Lead on 2026-12-24 (D-04)**: email and password with email confirmation and password reset. Google sign-in comes later and is out of scope, with no groundwork here.
- Out of scope: password reset (Spec 004), changing the email address or the password while signed in, magic links, two-step sign-in, and profile pictures.
- **Deletion of confirmed accounts and data export are out of scope** because retention and privacy rules are not decided (D-09). They, together with any terms, privacy or minimum-age text at sign-up, must be settled before real users are invited.
- After confirming, the person signs in themselves. Confirmation alone does not sign them in, because the link may be opened by someone else or on another device.
- **Roles (D-13, decided for this phase on 2026-12-24)**: the admin role is added by a Phase 3 Spec, which also defines what an admin may do and how the first one is appointed. Reviewer and moderator roles come with the Specs that need them.
- The time of the last visit may be saved at most once an hour, so a session can end up to one hour before the 30 days in FR-010.
- Changing the display name later is not part of this Spec. The 2 to 50 character limit is a default and can be changed.
- The limits for confirmation emails and sign-ups in FR-012 are defaults and can be changed.
- The 8-character minimum and the 24-hour link life are common defaults and can be changed in Clarify.
- The tool that delivers emails is chosen in the plan. Real delivery needs a sending service and a sending address supplied by the project owner. Local and automated tests use captured emails and made-up addresses only.
- FR-012 covers basic limits only. Wider abuse protection stays in Phase 7 (D-14).
- Depends on Spec 001 (languages, layout, states) and Spec 002 (error kinds, validation, logging, data changes, default refusal), both merged into `main`.
