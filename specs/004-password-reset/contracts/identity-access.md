# Contract: `modules/identity-access` (additions)

**Spec**: FR-001 to FR-011, FR-013, FR-014 | **Builds on**: [Spec 003](../../003-account-sign-up-sign-in/contracts/identity-access.md)

## Use cases (`application/`)

```text
requestPasswordReset(input, context, later): Result<{ status: "check_email" }>
isResetLinkValid(input): boolean                  // changes nothing
resetPassword(input): Result<{ status: "changed" | "link_invalid" }>
```

| Situation | Outcome |
|---|---|
| Invalid field | `invalid_input` with field codes |
| Reset asked for a confirmed, unconfirmed or unknown address, or limit reached | `check_email` |
| Link expired, used, replaced or malformed | `link_invalid`, before any password message |
| New password breaks a rule | `invalid_input`; the link still works |
| New password is the current one | `invalid_input`, `password: same_as_current`; the link still works |
| Sign-in service or database unavailable | `temporarily_unavailable` |

## Order in `resetPassword`

1. Check the link, then the password rules, then that it is not the current password.
2. Use the link and save the password. The database ends our sessions in the same transaction.
3. End Supabase's sessions and clear the sign-in wait. A failure here is logged and does not undo the reset.
4. Record `auth.password_reset`.

## Rules

- The email that is sent is decided only after the answer: reset link, confirmation email or nothing.
- The session that a link opens is never written to a cookie or returned.
- `signIn` answers `rejected` if the password changed while it was being checked.
- A limit that is reached records `auth.rate_limited`.

## Changes to earlier contracts

| Contract | Change |
|---|---|
| Errors (Spec 002) | Field code `same_as_current`, with messages in both languages |
| Logging (Spec 002) | Security event `auth.password_reset`. No new fields |
| Attempts (Spec 003) | Two kinds and `address_hash` |
