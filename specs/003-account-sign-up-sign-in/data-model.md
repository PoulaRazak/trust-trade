# Data Model: Account Sign-up & Sign-in

**Spec**: [spec.md](./spec.md) | **Decisions**: [research.md](./research.md)

## Account (`auth.users`, owned by Supabase Auth)

Not changed by us except for one trigger. We use: id, email, creation time, confirmation time.

| State | Meaning | Leaves when |
|---|---|---|
| Unconfirmed | Created, can't sign in | Confirmed by the person, or deleted 7 days after creation |
| Confirmed | Can sign in | Never by a rule in this Spec |

## User Profile (`public.user_profile`)

| Column | Type | Rules |
|---|---|---|
| `user_id` | uuid, primary key | References `auth.users`, deleted with it |
| `display_name` | text | 2 to 50 characters |
| `role` | text | Only `user` is accepted; default `user` |
| `language` | text | `ar` or `en` |
| `created_at` | timestamptz | Default now |

| Role | Select | Insert, update, delete |
|---|---|---|
| Visitor (`anon`) | None | None |
| User (`authenticated`) | Own row | None |
| `service_role` | None | None |

Created only by the trigger on `auth.users`. The name `user_profile` is added to `tests/db/allowed-tables.ts`.

## Session Activity (`internal.session_activity`)

| Column | Type | Rules |
|---|---|---|
| `session_id` | uuid, primary key | The Supabase session |
| `user_id` | uuid | References `auth.users`, deleted with it |
| `last_seen_at` | timestamptz | Updated at most once an hour |

A session is valid only if its row exists and `last_seen_at` is within 30 days. Sign-in creates the row and sign-out deletes it.

## Attempt (`internal.auth_attempt`)

| Column | Type | Rules |
|---|---|---|
| `id` | bigint, primary key | Generated |
| `kind` | text | `sign_in`, `sign_up` or `confirmation_email` |
| `key_hash` | bytea | HMAC of the values below; never the values themselves |
| `attempted_at` | timestamptz | Index on kind, key and time |

| Kind | Key | Limit |
|---|---|---|
| `sign_in` | Address and source | 5 failures in 15 minutes, then refused for 15 minutes |
| `sign_up` | Source | 10 an hour |
| `confirmation_email` | Address | 1 a minute and 5 an hour, counting the first email. Recorded only when an email is really sent |

Kept for at most 24 hours: an hourly job removes those older than 23 hours.

No API role can use the `internal` schema. Row Level Security is also on for `session_activity` and `auth_attempt`, with no policy, so every API role is refused twice.

## Validation

| Field | Rule | Field code |
|---|---|---|
| Display name | 2 to 50 characters, not only spaces | `required`, `too_short`, `too_long` |
| | No control or direction-changing characters | `invalid_format` |
| | Not on the official-looking list | `reserved` (new) |
| Email | Valid address, at most 254 characters | `required`, `invalid_format`, `too_long` |
| | No account yet (sign-up only) | `already_used` (new) |
| Password (sign-up) | At least 8 characters | `required`, `too_short` |
| | At most 72 bytes | `too_long` |
| Password (sign-in) | Not empty | `required` |

## Settings

| Name | Secret | Rule |
|---|---|---|
| `SUPABASE_URL` | No, server only | A URL, `https` unless `APP_ENV` is `local` |
| `SUPABASE_PUBLISHABLE_KEY` | Treated as secret | Not empty |
| `ATTEMPT_HASH_KEY` | Yes | At least 32 characters |
| `CLIENT_IP_HEADER` | No | Required unless `APP_ENV` is `local` |
