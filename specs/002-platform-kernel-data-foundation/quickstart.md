# Quickstart: Platform Kernel & Data Foundation

**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

How to run the foundation's checks and prove each Spec requirement. Commands become available as the tasks are implemented. Do not paste real secrets into any file.

## 1. Prerequisites and one-time setup

| Need | Why |
|---|---|
| Node 24 (see plan open item 8), npm | Run the project |
| Git, and a GitHub clone with `origin/main` fetched | Migration order check |
| Docker running | Local Postgres through the Supabase CLI (plan open item 4) |

```text
npm ci
copy .env.example .env.local        # then fill in the local values; never commit .env.local
npm run db:start
npm run db:reset
```

Expected: `.env.local` is ignored by git; `db:reset` ends with the current structure and no errors. The README repeats these steps (Spec FR-003).

## 2. Run the checks

| Command | Expected |
|---|---|
| `npm run check` | Lint, build with type check, and unit tests all pass (Spec FR-001) |
| `npm run check:migrations` | No errors |
| `npm run test:db` | All database tests pass |
| `npm run check:secrets` | Zero matches (run after the build) |
| `npm run test:e2e` | Spec 001's suite passes (once it exists) |

## 3. Failure drills (SC-002)

Introduce each problem, confirm the named check fails with a message that names the problem, then revert.

| Drill | Expected failing check |
|---|---|
| Break a lint rule that is an error, such as using `any`, in a `.ts` file (an unused variable alone is only a warning) | `npm run lint` names the file and rule |
| Assign a string to a number in `platform/errors/` | `npm run build` reports the type error and location |
| Change an expected value in a unit test | `npm run test` names the test |
| In `app/`, import `@/platform/db` | Layers test fails and names the import |
| Import `@/platform/config` from a file marked `"use client"` | Boundary test fails; the build also fails |
| Rename a setting to `NEXT_PUBLIC_API_SECRET` | The `NEXT_PUBLIC_` scan fails |
| Remove `DATABASE_URL` from `.env.local` and run `npm run dev` | Start-up stops, naming `DATABASE_URL`, with no value printed (FR-014) |
| Add a migration file without `begin;` and `commit;` | `check:migrations` fails |
| Add a migration with an older timestamp than `main` | `check:migrations` fails |
| Create a table named `trust_score` in a migration | `test:db` fails (SC-007) |
| Pass `{ reviewText: "..." }` to `logger.info` | Test shows the field is dropped and counted (SC-006) |
| Remove `!.env.example` from `.gitignore` | Env-file test fails |

## 4. Manual checks (not covered by automation)

| Check | Expected | Spec item |
|---|---|---|
| A new maintainer, following only the README on a fresh clone, reaches a passing `npm run check` in under 30 minutes. Record who and how long. | Passes | FR-003, SC-001 |
| Open a test pull request that breaks lint | The workflow runs and shows a failure; the merge button is blocked | FR-002 |
| GitHub settings for `main`: "require status checks" lists `checks`, `database` and, once added, `e2e` | Present | FR-002 |
| Compare local, preview and production settings (names only) | Each has its own `DATABASE_URL`; no production credential outside production | FR-009 |
| Review `supabase/seed.sql` and `.env.example` | Synthetic or placeholder values only | FR-010, FR-013 |
| Time a clean CI run | Under 10 minutes | SC-008 |

## 5. Sanity checks on the foundation's content

- `public` schema has no tables: `npm run test:db` passes `no-product-structures.test.ts`.
- `modules/` contains only `README.md`.
- No file in `modules/` or `platform/` mentions analyzer, score, or verification of identity.
- Spec 001's dictionaries contain the seven `errors.*` keys and the `forms.validation.*` keys in both languages.
