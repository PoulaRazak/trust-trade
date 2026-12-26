# Data Model: Platform Kernel & Data Foundation

**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

This Spec creates **no product data**. The entities below describe the foundation's own records and rules. Tasks cite constrained fields as `data-model.md <Entity>.<Field>`.

## Change History

The ordered record of data-structure changes, kept in the repository.

| Field | Rule |
|---|---|
| `Change History.Location` | `supabase/migrations/` |
| `Change History.FileName` | `<version>_<snake_case_name>.sql`, where the name matches `[a-z][a-z0-9_]*` |
| `Change History.Version` | 14-digit UTC timestamp `YYYYMMDDHHMMSS`. Unique. Strictly greater than the newest version on `main` when a change is proposed. |
| `Change History.Direction` | Forward only. A mistake is fixed by a new change, never by editing an applied one. |
| `Change History.Atomicity` | The file's first statement is `begin;` and its last is `commit;`, so a failure leaves nothing half applied |
| `Change History.AppliedOnce` | The tool records each applied version. A repeat run applies nothing. |
| `Change History.Content` | Baseline only in this Spec: default-deny privileges and the RLS event trigger. **No tables, no seed rows.** |

Rules:
- Applying all files in order to an empty database always produces the same structure (compared by catalog fingerprint).
- Seed data lives in `supabase/seed.sql`, never in migrations, and contains synthetic values only (no real personal data, `Environment.Data`).
- Later Specs add files here. They also add each new table to the allowed-tables list used by the SC-007 test, as a reviewed change.

## Environment

A separate place the application runs.

| Field | `local` | `preview` | `production` |
|---|---|---|---|
| `Environment.Name` (`APP_ENV`) | `local` | `preview` | `production` |
| `Environment.Store` | Docker database on the maintainer's machine | One shared preview database | Production database |
| `Environment.Credentials` | In the maintainer's ignored `.env.local` | In the host's preview configuration | In the host's production configuration |
| `Environment.Data` | Synthetic only | Synthetic only, rebuilt from migrations | Real data |
| `Environment.Rebuild` | `supabase db reset` any time | Rebuilt from migrations; never copied from production | Migrations applied forward only, after review |

Rules:
- Each environment has its own `DATABASE_URL`. A value is never reused between environments.
- Non-production environments hold no production credentials and no copy of production data.
- Hosting and region are not chosen here (D-16).

### Settings

| Field (setting) | Required | Allowed values | Exposure |
|---|---|---|---|
| `Environment.APP_ENV` (same value as `Environment.Name`) | Yes | `local`, `preview`, `production` | Server only |
| `Environment.DATABASE_URL` | Yes | A `postgres://` or `postgresql://` URL | Server only; secret |
| `Environment.LOG_LEVEL` | No | `debug`, `info`, `warn`, `error`; default `info` | Server only |

Rules:
- A missing or malformed required setting stops the server at start. The message names the setting and what is wrong and never includes a value.
- No setting that contains a secret has a `NEXT_PUBLIC_` name. A `NEXT_PUBLIC_` name containing `SECRET`, `PASSWORD`, `SERVICE_ROLE`, `TOKEN`, `KEY` or `DATABASE` is rejected, except a name on the reviewed allow-list of public settings (`tests/unit/platform/public-env-allowlist.ts`, empty in this Spec). A name containing `SECRET`, `PASSWORD` or `SERVICE_ROLE` is never allowed, even if listed.
- `.env.example` lists every setting with a placeholder value only. The placeholder for `Environment.DATABASE_URL` is exactly `postgresql://USER:PASSWORD@localhost:5432/DATABASE`.

## Error Kind

One of seven categories of failure, each with a safe user meaning.

| `Error Kind.Code` | `Error Kind.MessageKey` (Spec 001 dictionary) | `Error Kind.HttpStatus` | `Error Kind.LogLevel` | Typical cause |
|---|---|---|---|---|
| `invalid_input` | `errors.invalidInput` | 400 | `warn` | Failed validation; carries field codes |
| `not_signed_in` | `errors.notSignedIn` | 401 | `info` | No valid session |
| `not_allowed` | `errors.notAllowed` | 403 | `warn` | Signed in but not permitted |
| `not_found` | `errors.notFound` | 404 | `info` | Record or resource absent |
| `conflict` | `errors.conflict` | 409 | `info` | Unique violation, concurrent change |
| `temporarily_unavailable` | `errors.temporarilyUnavailable` | 503 | `error` | Data store unreachable or other short outage; user may retry |
| `unexpected` | `errors.unexpected` | 500 | `error` | Anything else; never describes the cause |

Rules:
- The set is fixed. Adding a kind needs a spec change and a dictionary entry in both languages.
- `Error Kind.FieldCodes` (only for `invalid_input`): `required`, `too_short`, `too_long`, `invalid_format`, `invalid_option`, each mapped to the dictionary key `forms.validation.<code in camelCase>`.
- A user-facing result contains the kind and field codes only. It never contains a stack trace, query text, provider message, internal identifier or the original error message.
- The `temporarily_unavailable` message suggests trying again later and never states the cause.

## Log Entry

A structured event written as one JSON line to standard output.

| Field (approved list) | Type and rule |
|---|---|
| `Log Entry.time` | ISO 8601 UTC string |
| `Log Entry.level` | `debug`, `info`, `warn`, `error` |
| `Log Entry.event` | Dotted lowercase name matching `[a-z][a-z0-9_.]*`, at most 80 characters |
| `Log Entry.requestId` | UUID v4 string; the same for every entry of one request |
| `Log Entry.errorKind` | One of the seven `Error Kind.Code` values |
| `Log Entry.outcome` | `ok`, `denied`, `failed` |
| `Log Entry.lang` | `ar` or `en` |
| `Log Entry.route` | Route pattern such as `/[lang]/groups/[id]`, never a real path or query string; at most 200 characters |
| `Log Entry.status` | Integer HTTP status |
| `Log Entry.durationMs` | Non-negative integer |
| `Log Entry.environment` | `Environment.Name` value |
| `Log Entry.securityEvent` | One of `auth.sign_in_failed`, `auth.rate_limited`, `access.denied`, `evidence.accessed` (catalogue grows by reviewed change) |
| `Log Entry.droppedFieldCount` | Integer count of fields removed because they were not on this list |

Rules:
- Only the fields above can be written. Any other key is dropped (and counted). Adding a field is a reviewed code change with a test update.
- String values are capped at 200 characters. Values matching a sensitive pattern are replaced with `[redacted]` (second layer).
- Credentials, tokens, review text, evidence contents and personal data have no field and so can never be logged.
- A logging failure never fails the user's request. It writes a minimal line to standard error.

## Relationships

None between these entities in the data store. `Error Kind` and `Log Entry` are code-level definitions. `Change History` and `Environment` are files and configuration. There are no tables in this Spec.
