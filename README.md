# Trust Trade

An independent platform for reviews and analytics of trading groups. Built with Next.js, in Arabic and English.

## Set up

You need:

- Node.js 24.15 or newer, with npm
- Git
- Docker, running (the local database)

From a fresh clone:

```bash
npm ci
npm run check
```

`npm run check` runs lint, the production build (which includes the type check) and the unit tests. It is the same set that runs on every pull request. If it fails, the failing part names the problem and where it is.

Before opening a pull request, run everything CI runs that needs no browser:

```bash
npm run check:ci
```

To run the application, start the database (below), copy `.env.example` to `.env.local` (ignored by git) and fill it in:

| Setting | Local value |
|---|---|
| `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | `DB_URL`, `API_URL` and `PUBLISHABLE_KEY` from `npx supabase status -o env` |
| `ATTEMPT_HASH_KEY` | At least 32 random characters, for example from `openssl rand -hex 32` |
| `CLIENT_IP_HEADER` | Empty locally. Required in every other environment |

Then run `npm run dev` and open <http://localhost:3000>. The server refuses to start, naming the setting, if one is missing or malformed.

## Database

Postgres and the sign-in service run locally in Docker through the Supabase CLI, which `npm ci` installs. No Supabase account is needed. The first start downloads the database image.

| Command | What it does |
|---|---|
| `npm run db:start` | Starts the local database |
| `npm run db:reset` | Rebuilds it from the migrations, then seeds |
| `npm run db:new <name>` | Creates a new migration file |
| `npm run db:stop` | Stops it |
| `npm run test:db` | Runs the database tests (needs the database started) |
| `npm run check:migrations` | Checks migration names, order and transactions against `origin/main` |

Migrations live in `supabase/migrations/`, are wrapped in `begin;` and `commit;`, and are never edited once merged: a mistake is fixed by a new one. After pulling new migrations, run `npm run db:reset`.

No email leaves your computer: confirmation and password reset emails arrive in a local inbox, at the `MAILPIT_URL` shown by `npx supabase status -o env`. After a change in `supabase/config.toml` or `supabase/templates/`, run `npm run db:stop` and `npm run db:start`, which keep your data.

On a computer with 8 GB of memory, run the build, the database tests and the browser tests one at a time.

The local ports (54321, 54322 and 54324) use a default password, so do not run the database on a network you do not trust.

### Environments

| | `local` | `preview` | `production` |
|---|---|---|---|
| Store | Docker database on your machine | One shared preview database | Production database |
| Credentials | Your ignored `.env.local` | The host's preview settings | The host's production settings |
| Data | Synthetic only | Synthetic only | Real |
| Rebuild | `npm run db:reset` at any time | From migrations, never copied from production | Forward-only, after review |

Each environment has its own values, and a value is never reused between them. Hosting is not chosen yet.

The end-to-end tests are separate and need the Playwright browsers:

- `npm run test:e2e` tests the public pages, without a database.
- `npm run test:e2e:accounts` tests the account pages. It needs the database started and uses only the local one.

More detail: [foundation](specs/002-platform-kernel-data-foundation/quickstart.md), [accounts](specs/003-account-sign-up-sign-in/quickstart.md) and [password reset](specs/004-password-reset/quickstart.md) quickstarts.
