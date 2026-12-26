# Contract: Pages and Emails

**Spec**: FR-001 to FR-004, FR-006, FR-008, FR-010, FR-012 | **Builds on**: [Spec 003](../../003-account-sign-up-sign-in/contracts/pages.md)

## Pages

| Path | Content |
|---|---|
| `/{lang}/sign-in` | Adds a "Forgot password?" link |
| `/{lang}/forgot-password` | Email field. After sending, "check your email" in the same page |
| `/{lang}/reset-password?token_hash=` | Valid link: one new-password field. Otherwise "this link no longer works", with links to ask for a new one and to sign in. After success: "password changed", with a link to sign in |

- Both pages are the same for visitors and signed-in people. They are `noindex`, not streamed, and work without JavaScript.
- `check_email` text: if the address has an account, an email is on its way; the link works for 1 hour; you can ask once a minute.
- `reset-password` sends `Referrer-Policy: strict-origin` and has no outside links. It never shows the account's address or name.
- The password field uses `autocomplete="new-password"`, allows pasting, and is never filled in again after an error.
- Switching language on `reset-password` keeps the token.

## Emails

| | Reset link | Password changed |
|---|---|---|
| Language | The page where it was asked for | The account's saved language |
| Content | Product name, one link, 1-hour note, "ignore this if you did not ask" | Product name, "your password was changed", and if it was not you: first change your email account's password, then reset this one |
| Link | `/{lang}/reset-password?token_hash=` | `/{lang}/forgot-password`, with no token |
| Never contains | Display name, password, tracking | The same, and no token |

## Wording

The word rules of Spec 003 apply. Arabic texts use «كلمة المرور».
