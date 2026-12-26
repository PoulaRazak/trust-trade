# Quickstart: Checking Password Reset

Details: [data-model.md](./data-model.md), [identity-access](./contracts/identity-access.md), [pages](./contracts/pages.md).

## 1. Prepare

1. Start Docker Desktop.
2. `npm run db:stop`, then `npm run db:start`, so the new email settings are read. This keeps local data.
3. `npx supabase migration up` adds the new migration and keeps local data. (`npm run db:reset` also works, but deletes it.)
4. `npm run dev`

The local inbox is at the `MAILPIT_URL` shown by `npx supabase status -o env`.

## 2. Automatic checks

| Command | Expected |
|---|---|
| `npm run check` | Lint, build and unit tests pass |
| `npm run test:db` | Trigger, link, limit and sign-in tests pass |
| `npm run test:e2e:accounts` | Account and reset journeys pass in both languages |
| `npm run check:secrets`, `npm run check:migrations` | Pass |

## 3. Check by hand, in Arabic and English

Do these together with [section 3 of Spec 003](../003-account-sign-up-sign-in/quickstart.md).

| Do this | Expect |
|---|---|
| Ask for a reset from the sign-in page | "Check your email"; one email in the language of the page |
| Ask for an address without an account | The same message; no email |
| Ask for an account that is not confirmed | The same message; a confirmation email |
| Open the link, reload it, then enter the current password | Refused next to the field; the link still works |
| Set a new password and sign in, with a timer | Under 2 minutes, not counting email delivery (SC-001) |
| Sign in on two browsers, then reset | Both must sign in again |
| Read the "password changed" email | Clear advice, in the account's language; no token |
| Open the used link again | "This link no longer works" |
| Enter 5 wrong passwords, reset, then sign in | Works at once |
| Ask twice within a minute | The same message; one email |
| Turn JavaScript off and repeat the reset | Works |
| Use a screen reader on the form with an error | The error is announced |
