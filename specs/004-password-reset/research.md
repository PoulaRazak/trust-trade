# Research: Password Reset

**Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Checked on this computer

Run against the Supabase Auth version of the local stack (v2.199.0), in throwaway copies with made-up accounts that were deleted afterwards.

| Fact | Result |
|---|---|
| The token in the email is the value in `auth.users.recovery_token` | Yes, so a link can be checked without using it |
| A newer link stops the older one, and a link works once | Yes. Both failures give `otp_expired` |
| Changing the password stops a pending link | Yes |
| Changing to the current password | Refused (`same_password`), but **only after the link is used up**. See Decision 4 |
| Sessions after a password change | Supabase ends the others and keeps the one opened by the link. A global sign-out ends that too |
| Notice email after a change | Sent by Supabase, and its template knows the account's saved language |
| Notice email can't be sent | The password is still changed. Supabase logs a warning without the address |
| Reset email can't be sent | Supabase answers 500 |
| Reset asked for an unconfirmed account | Supabase **would** send a reset link, so we must check first |
| Language of the request in the reset email | Works through the redirect address. See Decision 8 |
| `for share` lock and a trigger on `auth.users` | Allowed for our database user |
| The installed CLI accepts the notice settings in `config.toml` | Yes: after a restart the sign-in service has the notice turned on, with our template |

The installed Next.js guides were read again on 2026-12-26. Nothing differs from the plan.

## Decision 1: Who does what

- **Decision**: Supabase Auth issues links, stores passwords and sends both emails. Our module decides whether a link may be sent or used.
- **Rationale**: the same split as Spec 003, with no new package and no secret key.
- **Alternatives**: our own reset tokens (more security code, and setting a password would need Supabase's secret key); sending emails ourselves (a new dependency).

## Decision 2: Checking a link

- **Decision**: look the token up in `auth.users`, with a confirmed address and `recovery_sent_at` less than 1 hour old. Do this when the page opens and again when the form is sent.
- **Rationale**: the link life setting (24 hours) is shared by all email types, so the 1 hour of FR-004 must be ours. The lookup changes nothing, so mail scanners don't use up a link, and a dead link is reported at once.

## Decision 3: Asking for a link

- **Decision**: check that the sign-in service answers, count the request, reply, and only then look the address up and send. A confirmed account gets a reset email. An unconfirmed one gets a confirmation email under the limits of Spec 003. Otherwise nothing is sent.
- **Rationale**: everything before the reply is the same for every address, so neither text nor time tells who has an account (FR-002).
- **Known limit**: a failure of only the email service happens after the reply. It is logged and the request is not counted, but the person sees "check your email". Showing it would reveal that the address has an account. "Send again" in Spec 003 works the same way.

## Decision 4: Refusing the current password

- **Decision**: before using the link, try to sign in with the account's address and the new password, without cookies. If that works, end that session and refuse the password.
- **Rationale**: FR-005 says a refused password must not use up the link, and Supabase's own check comes too late. The other password rules are also checked first.
- **Alternative**: compare hashes in the database. Rejected: it sends the password to the database, where statement logs could keep it.

- **One at a time**: the service lets two requests at the same moment both use one link, which a test showed on 2026-12-26. So our code locks each link while it is used and checks it again inside the lock. The others get "this link no longer works".

## Decision 5: Ending every session

- **Decision**: a trigger on `auth.users` deletes the account's rows in `internal.session_activity` when `encrypted_password` changes. Afterwards the code also ends Supabase's own sessions.
- **Rationale**: our table decides who is signed in (Spec 003, Decision 5). In the same transaction, a changed password with a live old session can't exist, even if the server stops right after.
- **Alternative**: delete from the application afterwards. Rejected: a failure would leave old sessions open.

## Decision 6: Signing in while the password changes

- **Problem**: a sign-in with the old password could pass the check just before the change and save its session just after.
- **Decision**: read a digest of the stored password hash before the check. When saving the session, lock the account row (`for share`) and compare. If it differs, the sign-in is refused as a wrong password.

## Decision 7: Limits and clearing the wait

- **Decision**: two new kinds in `internal.auth_attempt`: `reset_address` (1 a minute, 5 an hour) and `reset_source` (10 an hour). Both count every valid request, with or without an account. A failed send is not counted.
- **Clearing the wait** (FR-007): a sign-in attempt is stored under a hash of address and source together, so it can't be found by address. A new column, `address_hash`, holds a keyed hash of the address alone. A completed reset deletes the `sign_in` rows with that hash, from every source.
- If clearing fails, the reset still counts and a warning is logged. At worst the person waits 15 minutes.
- **Accepted**: a stranger can use up the limit of an address. The owner then has the newest of those emails, which works.

## Decision 8: Email language

- **Reset email**: the language of the request (FR-003). Supabase passes only a redirect address to the template, so we send `https://language.invalid/ar` or `/en`. It is only a label: `.invalid` never exists, it is never shown, and the link uses the site address. Both are on the allow list. Any other value falls back to the account's saved language.
- **Notice email**: the account's saved language (FR-008).
- **Alternative**: change the saved language before sending. Rejected: a stranger could change it.

## Decision 9: After the change

- **Decision**: the same page shows "password changed" with a link to sign-in. There is no automatic sign-in.
- If the form is sent twice, the second answer is "this link no longer works". That text also says: if you have just changed your password, sign in.
- If the service fails between using the link and saving the password, the person sees "temporarily unavailable" and must ask for a new link. Nothing was changed.
- Both pages also work for a signed-in person and don't send them away.

## Decision 10: Test mix

| Kind | Covers |
|---|---|
| Unit | Input, field code, outcomes and their order, wording scan |
| Database | Trigger, link lookup and its 1 hour, limits, clearing by address, sign-in during a change |
| Browser, `accounts` project | Both languages, with and without JavaScript, both emails, two signed-in browsers, dead links, equal answers, accessibility, captured logs |

The empty test databases use a small copy of `auth.users`, which gets three more columns: `encrypted_password`, `recovery_token` and `recovery_sent_at`.
