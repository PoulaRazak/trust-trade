# Contract: Configuration and Secrets

**Spec**: FR-009, FR-010, FR-013 to FR-015, SC-004 | **Owner**: `platform/config/`, `instrumentation.ts`, `.env.example`, `.gitignore`, `scripts/scan-secrets.mjs`

## Settings

Defined in `data-model.md` (Environment, Settings): `APP_ENV` (required), `DATABASE_URL` (required, secret), `LOG_LEVEL` (optional). Spec 003 adds `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ATTEMPT_HASH_KEY` (secret) and `CLIENT_IP_HEADER` (required outside local), defined in its `data-model.md`. All are server-only.

## Loading and start-up check

```text
loadServerEnv(): ServerEnv        // platform/config, server-only; parsed once, then cached
```

- `instrumentation.ts` exports `register()`. When `process.env.NEXT_RUNTIME === "nodejs"` it imports `platform/config` and calls `loadServerEnv()`. Next runs `register` once when the server starts, before it handles requests.
- On failure it throws an error whose message lists each problem as `<NAME>: missing` or `<NAME>: invalid <reason>` (reasons such as "not one of local, preview, production" or "not a postgres URL"). It never includes a setting's value, and the parser's own message is not passed through.
- Code that needs a setting calls `loadServerEnv()`. It never reads `process.env` directly (a source scan fails on `process.env` use outside `platform/config` and `instrumentation.ts`, apart from `NEXT_RUNTIME` and `NODE_ENV`).
- An unreachable database does not stop start-up. Requests receive `temporarily_unavailable`.

## Server-only rules

1. `platform/config` and `platform/db` begin with `import "server-only"`.
2. No setting that carries a secret has a `NEXT_PUBLIC_` name. Rejected name fragments: `SECRET`, `KEY`, `TOKEN`, `PASSWORD`, `SERVICE_ROLE`, `DATABASE`. A later Spec that needs a public value (for example a public URL or a publishable key) adds its exact name to the reviewed allow-list `tests/unit/platform/public-env-allowlist.ts`, which is empty now. Names containing `SECRET`, `PASSWORD` or `SERVICE_ROLE` can never be listed.
3. Browser code never imports server-only modules (reachability test in `layers-and-checks.md`).
4. Errors and logs never contain setting values (logging contract, errors contract).

## Files

| File | Committed? | Rule |
|---|---|---|
| `.env.example` | Yes | Every setting, placeholder values only, for example `DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE`. A realistic-looking connection string with a password is not allowed. |
| `.env`, `.env.local`, `.env.*.local`, `.env.production` | No | Ignored by `.gitignore` |
| `supabase/seed.sql` | Yes | Synthetic values only |
| `.gitignore` | Yes | Keeps `.env*` ignored and adds the exception `!.env.example` |

Tests (`tests/unit/platform/env-files.test.ts`):
- `git check-ignore` reports `.env`, `.env.local` and `.env.production` as ignored and `.env.example` as not ignored.
- `.env.example` has every setting from the schema and no value matching a credential pattern.
- A separate test (`tests/unit/platform/seed-data.test.ts`, task in the data-store story) checks that `supabase/seed.sql` and `tests/fixtures/` contain no email address outside `@example.test`, no phone-number-shaped value and no `postgres://` URL with a password (Spec FR-010).

## Secret scan

`node scripts/scan-secrets.mjs --build --history` (`npm run check:secrets`):

| Mode | Searches | For |
|---|---|---|
| `--build` | `.next/static/**` and `public/**` | The value of every server-only setting present in the environment (length 8 or more) and the sentinel `TT_SECRET_SENTINEL` |
| `--history` | `git log -p --all` | The sentinel and high-confidence patterns: private key headers, connection strings with a password, JWT-shaped tokens, Supabase secret keys |

- CI sets `TT_SECRET_SENTINEL` to a random value during the build, so a leak into browser output is detected.
- The scan prints the file and the pattern name that matched, never the matched value.
- Exit code is non-zero on any match. Zero matches is the SC-004 result.
- The placeholder connection string `postgresql://USER:PASSWORD@localhost:5432/DATABASE` (password exactly `PASSWORD`) is ignored by the history scan, so `.env.example`, the docs and CI placeholders are not reported. Any other password is reported.
- Optional later: gitleaks for broader detection (plan open item 6).

## Start-up check and the build

Whether `next build` also runs `register()` is checked in a spike (task T038). If it does, the CI `checks` job sets `APP_ENV=local` and the placeholder `DATABASE_URL` above in its `env`, so the build does not fail for a missing setting.

## Per-environment rules (Spec FR-009)

- Credentials are set in the host's configuration for `preview` and `production`, and in each maintainer's `.env.local` for `local`. They are never in the repository.
- Production credentials are only available to the production environment's configuration. A reviewer checks this in the hosting settings once hosting is chosen (D-16).
- CI uses its own throwaway local database and no repository secrets.
