# Contract: `modules/identity-access`

**Spec**: FR-001 to FR-018, FR-023, FR-025, FR-026 | **Layers**: [Spec 002](../../002-platform-kernel-data-foundation/contracts/layers-and-checks.md)

## Use cases (`application/`)

```text
getRequestContext(lang): Context              // server only; the pages' only way to get the source
signUp(input, context): Result<{ status: "check_email" | "wait" }>
resendConfirmation(input, later): Result<{ status: "check_email" }>   // `later` runs a task after the answer
confirmEmail(input): Result<{ status: "confirmed" | "link_invalid" }>
signIn(input, context): Result<{ status: "signed_in" | "rejected" | "confirm_first" | "wait" }>
signOut(): Result<{ status: "signed_out" }>
getCurrentUser(): CurrentUser | null
requireUser(): CurrentUser                    // throws not_signed_in
getOwnAccount(): Result<OwnAccount>
can(actor, action, resource): boolean

Context     = { source: string, lang: "ar" | "en" }
CurrentUser = { id, role: "user" }            // server only, never sent to the browser
OwnAccount  = { displayName, email, createdAt }
```

An expected outcome is a `status`, because the seven error kinds of Spec 002 are fixed. A failure is an error.

| Situation | Outcome |
|---|---|
| Invalid field | `invalid_input` with field codes |
| Address already has an account, confirmed or not | `invalid_input`, `email: already_used`. No email is sent |
| Wrong password or unknown address | `rejected` |
| Right password, address not confirmed | `confirm_first` |
| Limit reached (sign-in or sign-up) | `wait`, the same for known and unknown addresses |
| Limit reached (confirmation email), on resend | `check_email`, and no email is sent |
| Limit reached (confirmation email), on sign-up | `wait`. No account is created and no email is sent |
| Link expired, used or replaced | `link_invalid` |
| Auth service or database unavailable | `temporarily_unavailable` |

## Rules

- `confirm_first` is returned only after the right password, so it tells a stranger nothing.
- `resendConfirmation` gives the same answer for every valid address. It looks the address up and sends the email only after answering, so the time tells nothing either. It records an attempt only when the address has an unconfirmed account.
- A refused sign-in takes at least half a second, because checking a password takes longer than finding no account.
- `signOut` ends our own session record without needing the Auth service. If that record can't be removed, the cookie stays and the person is told that they are still signed in.
- `check_email` after sign-up always means that an account was created.
- Provider messages are never passed on. Provider error codes are mapped in one file; an unknown code is `unexpected`.
- `can` has a table of rules. An action not in the table is refused. This Spec has one rule: a user may do `account.read` on their own account.
- Every protected use case calls `requireUser` and `can` itself. A page or proxy redirect is never the only check.
- A read for a person uses `withUserTransaction`. Queries on `internal` tables and `auth.users` exist only in this module's `data/`.
- `getCurrentUser` returns null without any connection when there is no session cookie. It is read once per request and never stored in a shared cache.

## Changes to Spec 002 contracts

| Contract | Change |
|---|---|
| Layers | New `platform/auth` (Supabase server client, session refresh). `modules/*/data` may import it. `proxy.ts` may import only `platform/auth/refresh` |
| Errors | Field codes `reserved` and `already_used`, with messages in both languages |
| Logging | Security events `auth.rate_limited` and `auth.sign_in_failed`, `access.denied` now in use. No new fields |
| Configuration | The four settings in [data-model.md](../data-model.md) |
| Data store | `withUserTransaction(userId, fn)`; test databases get a minimal `auth` schema |
| Secret scan | Also looks for the new secret values |
