# Quickstart: Checking Sign-up & Sign-in

Details: [data-model.md](./data-model.md), [identity-access](./contracts/identity-access.md), [pages](./contracts/pages.md).

## 1. Prepare

1. Start Docker Desktop.
2. `npm ci`
3. `npm run db:start`, then `npm run db:reset`
4. Copy the new names from `.env.example` to `.env.local`. `npx supabase status -o env` shows the local values.
5. `npm run dev`

The local inbox (Mailpit) address is shown by `npx supabase status`.

## 2. Automatic checks

| Command | Expected |
|---|---|
| `npm run check` | Lint, build and unit tests pass |
| `npm run test:db` | Row policy, trigger, limits, 7-day and 30-day tests pass |
| `npm run test:e2e -- --project=chromium` | Existing pages pass without a database |
| `npm run test:e2e -- --project=accounts` | Account journeys pass in both languages |
| `npm run check:secrets`, `npm run check:migrations` | Pass |

## 3. Check by hand, in Arabic and English

| Do this | Expect |
|---|---|
| Sign up with a made-up address at `example.test` | "Check your email"; one email in the inbox, in the right language |
| Sign in before confirming | Told to confirm first |
| Open the link, reload it, then press the button | Confirmed; sent to sign in |
| Sign up again with the same address | "This email already has an account" |
| Use the name "Admin" or "Trust Trade" | Refused next to the field |
| Enter a wrong password 5 times, then the right one | "Try again later" |
| Open `/en/account` signed out | Sign-in, then back to the account page |
| Open `/en/sign-in?next=https://example.com` and sign in | Home page, not the other site |
| Turn JavaScript off and repeat sign-up, sign-in and sign-out | All work |
| Sign out, then press Back and reload | Sign-in page |
| Use a screen reader on a form with errors | The errors are announced |
