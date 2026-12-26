# Manual Review: Account Sign-up & Sign-in

## T061: security review (2026-12-25, by Claude; no second person has reviewed it yet)

| Requirement | Checked | Result |
|---|---|---|
| FR-009 | Sign-in and resend give one answer for known and unknown addresses, in the use case and on the page. Response times measured, see below | Pass |
| FR-010, FR-018 | A copied cookie stops working after sign-out. 30-day edge tested. Refreshed cookies are sent with `no-store` | Pass |
| FR-011 | Cookie is `httpOnly`, `lax`, and `secure` outside local. No address, password or token in captured logs. Nothing of the sign-in service in `.next/static` | Pass |
| FR-012 | 20 attempts at once let 5 through. Only the header named in the settings gives the source | Pass |
| FR-013 to FR-016 | `account.read` is the only rule; the rest is refused. A role sent at sign-up is ignored. API roles can't write profiles or use `internal` | Pass |
| FR-017 | Outside return addresses are ignored, also when the form is changed | Pass |
| FR-022, FR-023 | Attempts hold a keyed hash only. Events carry no personal data | Pass |
| FR-024, FR-025 | Wording test. No identity data added | Pass |

The only `security definer` function is the profile trigger: empty `search_path`, no API role may run it, and it reads only the name and language.

Found and fixed during the work:

- `Referrer-Policy: no-referrer` stopped the confirm button when JavaScript was off. It is now `strict-origin`, which never passes on the token.
- An empty field said "wrong format". It now says "enter it".

CodeRabbit review of pull request 4 (2026-12-25), each point checked against the code. Fixed:

- Sign-out could leave the session open when a service failed, so a copied cookie still worked.
- The time of an answer showed which addresses have an account: resend 37 ms against 1 ms, and sign-in 87 ms against 17 ms (the second was found while checking the first).
- `SUPABASE_URL` could be `http` outside local.
- An error after a right password, although the person was signed in.
- Attempts could be kept up to 25 hours.
- A slow session renewal could finish after its cookies could no longer be sent.

Not changed: a session can end up to an hour early, which the Spec allows. A used address already returns an error with the installed Supabase version; plan open item 7 checks the hosted one.

Known limits: the email of a resend is lost if the server stops right after answering; the person can ask again after a minute. signing in again in the same browser leaves the older session record until it expires. A name can still imitate an official one with look-alike letters from another alphabet.

## T062: quickstart section 2 (2026-12-25, Windows)

| Check | Result |
|---|---|
| Lint, types, build | Pass |
| Unit tests | 420 passed |
| Database tests | 61 passed |
| Public pages in Chromium | 59 passed, with placeholder database and key settings |
| Account pages in Chromium | 46 passed |
| Secret scan, migration check | Pass |

Not run: Firefox, WebKit, Edge and phone browsers; `npm run db:reset`; the CI workflow itself.

## T063: hand checks, quickstart section 3

Open. Needs a person, including the screen reader, the times in SC-001 and SC-002, the Arabic wording and the blocked names in `modules/identity-access/application/names.ts`.
