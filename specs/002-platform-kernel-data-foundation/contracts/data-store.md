# Contract: Data Store and Change History

**Spec**: FR-005 to FR-012, SC-003, SC-007 | **Owner**: `supabase/`, `platform/db/`, `scripts/check-migrations.mjs`, `tests/db/`

## Change files

Rules are in `data-model.md` Change History (location, name, version, forward-only, atomic, applied once).

`scripts/check-migrations.mjs` (`npm run check:migrations`) fails when:
1. A file name does not match `<14 digits>_<snake_case>.sql`.
2. Two files share a version.
3. The first statement is not `begin;`, the last is not `commit;`, or any statement between them starts or ends a transaction.
4. A version is not strictly greater than the newest version on `origin/main` (new files only).
5. An already-merged file is modified (compared with `origin/main`).

## Baseline migration

`supabase/migrations/<timestamp>_baseline_default_deny.sql` contains only:
- a revoke of default privileges on tables, sequences and functions created later in `public` for the API roles, so new objects grant nothing;
- an event trigger that enables Row Level Security on every table created in `public`.

Postgres applies default privileges only to objects created by the role that ran this file, so every migration must run as that same role. If another role may ever create objects in `public`, it needs the same revokes first.

It creates no table and inserts no row. The exact SQL is verified by the default-deny test below (research Decision 2). If the roles differ because the platform is not Supabase (plan open item 1), only the role names change.

## Local database

| Command | Effect |
|---|---|
| `npm run db:start` | Starts the local stack with only the database services needed (`supabase/config.toml` excludes the others) |
| `npm run db:reset` | Drops and rebuilds the local database from all migrations, then seeds |
| `npm run db:new <name>` | Creates a new migration file with a current timestamp |
| `npm run db:stop` | Stops the stack |

Each environment uses its own database. See `data-model.md` Environment.

## Data access (`platform/db`)

```text
getSql(): Sql                           // lazily created connection from DATABASE_URL; server-only
checkDatabase(): Promise<Result<void>>  // select 1, 3-second timeout; failure -> temporarily_unavailable
withTransaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>   // commit on success, roll back on any throw
withUserTransaction<T>(userId: string, fn: (tx: Sql) => Promise<T>): Promise<T>   // Spec 003: as one person, with Row Level Security
mapDbError(error: unknown): AppError    // table in errors-and-validation.md
```

- All queries use the driver's parameterized tagged templates. String-built SQL is forbidden (a source scan fails on `sql.unsafe` outside `platform/db` and `tests/db`).
- `withTransaction` guarantees a failed request leaves no partial change (Spec edge case).
- No product query exists in this Spec.

## Database tests (`tests/db/`, `npm run test:db`)

Connection: the harness reads `DATABASE_URL` from the environment. If it is unset it runs `supabase status -o env` and uses the local database URL from that output, in memory only. It never writes the URL to a file, and CI does the same inside the job. The harness refuses to run unless the host is `localhost` or `127.0.0.1` and `APP_ENV` is `local` or unset, so it can never create test databases on a preview or production store.

| Test | Spec item | Check |
|---|---|---|
| `replay.test.ts` | FR-006, SC-003 | Ten fresh databases built by applying the files in order; the catalog fingerprint (tables, columns, constraints, indexes, policies, privileges, triggers) is identical in all ten |
| `atomic.test.ts` | FR-007 | A deliberately broken fixture migration fails, the error names the file, and the catalog fingerprint is unchanged |
| `default-deny.test.ts` | FR-011 | A throwaway table created in `public` has RLS enabled and the API roles cannot select, insert, update or delete; the table is dropped afterwards |
| `no-product-structures.test.ts` | FR-012, SC-007 | `public` has no tables beyond the allowed list (empty now). No table, column or index name contains `trust_score`, `composite`, `overall_score`, `identity_verif`, `kyc` or `national_id` |
| `unreachable.test.ts` | Edge case | A connection to a closed port makes `checkDatabase()` return `temporarily_unavailable` within the timeout and `withTransaction` leaves no change |
| `transaction.test.ts` | Edge case | A throw inside `withTransaction` rolls back an earlier write in the same transaction (using a temporary table) |

CI also runs `db:reset`, then `supabase migration up`, which must report nothing to apply (a repeat is a no-op, FR-007).

Temporary test databases get a minimal copy of the `auth` schema (`auth.users`, `auth.uid()`), because migrations refer to it. The account tests use the real local stack (Spec 003).

## Allowed-tables list

`tests/db/allowed-tables.ts` exports the list of tables permitted in `public`. It is empty in this Spec. Tables outside `public` are listed next to it (Spec 003). A later Spec that creates a table adds its name there, in the same change as the migration and the table's Row Level Security policy. Reviewers treat any edit to this list as a scope check (Constitution II, III, VIII).

## Out of scope

Row Level Security policies for specific tables, backups and recovery (D-09), hosting target and region (D-16), seed data beyond an empty file, any product table.
