# Data Model: Password Reset

**Spec**: [spec.md](./spec.md) | **Decisions**: [research.md](./research.md) | **Builds on**: [Spec 003](../003-account-sign-up-sign-in/data-model.md)

No new table. One migration, `<timestamp>_password_reset.sql`.

## Reset Link (`auth.users`, owned by Supabase Auth)

We read `recovery_token`, `recovery_sent_at`, `email_confirmed_at` and `email`. Supabase writes them.

| State | Meaning | Leaves when |
|---|---|---|
| Valid | Token matches, address confirmed, sent less than 1 hour ago | Used, replaced by a newer link, password changed, or 1 hour passes |
| Invalid | Anything else | Never. The person asks for a new one |

A refused password leaves the link valid.

## Account: password change

A new trigger on `auth.users` runs after an update of `encrypted_password`, only if the value differs. It deletes every `internal.session_activity` row of that account in the same transaction. Its function follows the rules of `internal.create_user_profile()`: `security definer`, empty `search_path`, and no API role may run it.

## Attempt (`internal.auth_attempt`)

| Column | Change |
|---|---|
| `kind` | Also accepts `reset_address` and `reset_source` |
| `address_hash` | New, bytea, may be empty. HMAC of the address alone. Set only for `sign_in`. Indexed |

| Kind | Key | Limit |
|---|---|---|
| `reset_address` | Address | 1 a minute and 5 an hour |
| `reset_source` | Source | 10 an hour |

- Every valid request counts, whether or not the address has an account. Refused requests are not recorded.
- A completed reset deletes all `sign_in` rows with the account's `address_hash`.
- The existing hourly job removes the new rows too, within 24 hours (FR-014).

## Validation

| Field | Rule | Field code |
|---|---|---|
| Email | As in Spec 003 | `required`, `invalid_format`, `too_long` |
| New password | As at sign-up in Spec 003 | `required`, `too_short`, `too_long` |
| | Not the current password | `same_as_current` (new) |
| Token | 1 to 200 letters, digits, `_` or `-` | None: a bad token is an invalid link |

## Settings

No new environment setting.
