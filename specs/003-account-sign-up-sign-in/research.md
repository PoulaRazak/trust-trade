# Research: Account Sign-up & Sign-in

**Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

The facts the design depends on were run here on 2026-12-25 with throwaway code (tasks T003 and T004).

## Checked on this computer

| Fact | Result |
|---|---|
| Memory of the local stack | Passes. Database about 72 MB, gateway 113 MB, sign-in 11 MB, inbox 8 MB, just after the start. First start with downloads: 43 seconds |
| Page and form without JavaScript | Passes in Chromium with `instant = false` outside `loading.tsx`: content shows, an error keeps the typed value, and the redirect after a Server Action works |
| `redirect()` in a page without JavaScript | **Fails.** The answer is a 200 with an empty page, because Next.js has already started it. No protected content is sent. See Decision 12 |
| `server-only` in `proxy.ts` | Works |
| Language condition in the email subject | Works, and in the body |
| "Email not confirmed" only with the right password | Yes: `email_not_confirmed`. A wrong password and an unknown address both give `invalid_credentials` |
| Confirmation links | A newer link stops the older one, and a link works once. Both failures give `otp_expired` |
| Sign-up with a confirmed address | Supabase answers `user_already_exists` |
| `getClaims()` | Returns the session id. It checks the token locally (ES256) and fetches the public keys once per server process, not per request |
| `next build` without any setting | Works while settings are read only when a request arrives |

Not checked: other browsers, and the refresh of an expired session (T017 to T019).

## Decision 1: Sign-in service

- **Decision**: Supabase Auth, called only from the server through `@supabase/supabase-js` 2.121.0 and `@supabase/ssr` 0.12.7, pinned exactly. Approved by the Product Lead on 2026-12-24.
- **Rationale**: Spec 002 already adopted Supabase. It hashes passwords (bcrypt), issues single-use links and rotates session tokens, and Google can be added later without moving accounts.
- **Alternatives**: our own password and session code (more security code to own); another auth library (a second vendor next to Supabase).

## Decision 2: What Supabase does and what we do

| Rule | Supabase Auth | Our code |
|---|---|---|
| Password hash, link tokens, session tokens | Yes | |
| 24-hour link (FR-005) | `auth.email.otp_expiry = 86400` | |
| 5 wrong passwords per address and source (FR-012) | Only per-IP limits | Decision 6 |
| 30 days without a visit (FR-010) | Paid plan only | Decision 5 |
| "Already has an account" (FR-009) | Hides it on purpose | Look the address up on the server before sign-up |
| Unconfirmed accounts deleted after 7 days (FR-007) | No | Decision 7 |
| Official-looking names (FR-002) | No | A reviewed list in the module |

## Decision 3: Where the session lives

- **Decision**: `@supabase/ssr` cookies with `httpOnly`, `sameSite=lax`, `path=/`, and `secure` outside local. No Supabase client in the browser and no `NEXT_PUBLIC_` setting.
- **Rationale**: FR-011 forbids page scripts from reading session credentials. Supabase's guide calls `httpOnly` unnecessary because it expects a browser client; we have none.
- **Refresh**: Server Components can't write cookies, so `proxy.ts` refreshes an expired token. It does this only when a session cookie is present, so visitors without one pay nothing. It copies the library's cache headers to the response, so no shared cache can keep one person's cookie.
- **Never** use `getSession()` for a decision: it does not check the token. Use `getClaims()`.

## Decision 4: Who may read what

- **Decision**: two layers. `can(actor, action, resource)` in the application refuses anything without a rule. In the database, `user_profile` has one policy: a signed-in person may select their own row.
- `DATABASE_URL` connects as the table owner, which skips row policies. So reads on behalf of a person run in `withUserTransaction(userId, fn)`, which switches to the `authenticated` role for that transaction only.
- Nobody gets insert, update or delete on `user_profile`, so a person can't change their role (FR-015).
- The automatic Row Level Security rule from Spec 002 covers only the `public` schema. The migration therefore turns it on for both `internal` tables itself, with no policy. Our own code still reaches them as the table owner.
- User metadata is written by the person, so it is never used for access.

## Decision 5: 30 days without a visit

- **Problem**: the token is refreshed in the proxy before any page runs. Supabase's own "last refreshed" time is therefore always fresh when we look at it.
- **Decision**: our table `internal.session_activity` stores the last visit per session. `getCurrentUser()` refuses a session with no row or a visit older than 30 days, and otherwise updates the time at most once an hour. A session can therefore end up to one hour early, which the Spec accepts.
- **Also gives**: immediate sign-out, because deleting the row ends the session even if the auth service is down. Spec 004 can end every session of an account the same way.
- **Alternative**: only a 30-day cookie. Rejected: a copied cookie would keep working.

## Decision 6: Limits

- **Decision**: table `internal.auth_attempt` holds a keyed hash (HMAC-SHA-256) of the address and source, with a time. An attempt is recorded before the password is checked, under a lock for that key, and removed when it succeeds or the service fails. Parallel guesses can't slip past.
- **Blocked** when the newest 5 failures lie within 15 minutes and the fifth is less than 15 minutes old. Refused attempts are not recorded, so the wait ends by itself.
- **Source address**: read from one header named by the setting `CLIENT_IP_HEADER`. Any other forwarded header is ignored because a visitor can fake it. The setting is required outside local. Its value depends on the hosting choice (D-16).
- **Supabase's own limits** see our server as one visitor: 30 sign-ups or resends in 5 minutes for the whole site, and 150 password sign-ins or session refreshes together. Enough for now; open item 3 covers launch.
- **Confirmation emails** are counted only when one is really sent, so asking for emails to an address with no account can't block its owner from signing up.
- **Alternative**: a separate cache service. Rejected: a new service with no stated need.

## Decision 7: Deleting unconfirmed accounts

- **Decision**: a function `internal.delete_expired_accounts()`, run daily by `pg_cron`. Sign-up also applies the rule to the address being used, so it is free exactly after 7 days.
- `pg_cron` works in one database per server. The migration schedules the job only there, because the replay tests build ten other databases.
- The same job removes attempts older than 24 hours and activity older than 30 days.

## Decision 8: Creating the profile

- **Decision**: a trigger on `auth.users` creates `user_profile` in the same transaction, so an account without a profile can't exist. It takes the name and language from sign-up data and always sets the role to `user`.
- The function is `security definer`, lives in `internal`, and can't be called through any API.

## Decision 9: Passwords, names and addresses

- **Password**: 8 characters minimum. The maximum is **72 bytes** because of bcrypt: 72 English letters or about 36 Arabic letters. We check bytes ourselves and show a clear message, so nothing is cut silently.
- **Address**: compared without spaces around it and in lower case. This happens in a named function after validation, because Spec 002 forbids schemas that change input.
- **Name**: stored exactly as entered. Hidden control and direction-changing characters are refused, because they can disguise a name. The blocked list compares a simplified copy (case, spaces, Arabic marks) and matches whole names only.

## Decision 10: Emails

- **Decision**: one confirmation template, `supabase/templates/confirmation.html`, that chooses Arabic or English from the sign-up language. Its link opens our page with the token.
- The display name is **not** put in the email. Otherwise anyone could send their own text to a stranger's inbox through us.
- **Local and CI**: Mailpit, part of the Supabase stack, catches every email. Tests read it through its API.
- **Real sending**: needs an SMTP service. Supabase's built-in one sends 2 emails an hour, and new free projects can't change its templates.

## Decision 11: Confirming with a button

- The link opens `/{lang}/confirm-email?token_hash=...`. Opening it changes nothing. The button sends the token in a form, which confirms the address. Email scanners therefore don't use the link up.
- The page sends `Referrer-Policy: strict-origin`, which never includes the path or token, and has no outside links. `no-referrer` was tried first: browsers then send `Origin: null` with the form, and Next refuses it when JavaScript is off.
- Confirming creates a Supabase session. We end it at once and send the person to sign in (Spec, Assumptions).

## Decision 12: Working without JavaScript

- Forms use Server Actions with `useActionState`, which submit without JavaScript.
- Streamed content needs a small script to appear. So the account pages must not stream: they block on the server (`export const instant = false`) and sit outside `app/[lang]/loading.tsx`, which moves into a route group with the other pages.
- The header streams its account link. Its placeholder is a working link to `/account`, which sends visitors to sign-in and has the sign-out button. No page depends on the script.
- **Sending people to another page**: `redirect()` in a page needs JavaScript here. So a page that sends people away returns one shared component, `components/account/go-to.tsx`: a refresh tag, a visible link, and a script that moves at once when JavaScript is on. It is a convenience only; the server has already refused the data. `redirect()` inside a Server Action works without JavaScript and stays.

## Decision 13: Test mix

| Kind | Covers |
|---|---|
| Unit | Names, passwords, addresses, return paths, `can()`, error mapping, wording scan |
| Database | Row policy per role, trigger, limits (including parallel attempts), 7-day and 30-day rules |
| Browser, `accounts` project | Full journeys in both languages with Mailpit, no JavaScript, accessibility, two users |

- The replay tests create empty databases with no `auth` schema. The test helper adds a minimal `auth.users` table and `auth.uid()` first. The real schema is covered by the tests that run on the local stack.
- The existing browser tests stay independent of the database: with no session cookie, nothing connects.

## Findings to carry forward

- **Spec 004**: the 24-hour link setting is shared by every email type. Its 1-hour limit must be checked in our code.
- **Personal data (FR-022, which allows this since 2026-12-25)**: Supabase's tables also hold technical fields: last sign-in time, and an IP address and browser name per session. These are our server's, not the visitor's, unless IP forwarding is enabled (open item 3).

## Sources

Supabase docs read on 2026-12-24: passwords, sessions, rate limits, email templates, server-side client and advanced guide, password security, cron, CLI config, error codes, changelog. Next.js 16.5.1 bundled docs: authentication with cache components, forms, streaming, instant navigation, data security, proxy.
