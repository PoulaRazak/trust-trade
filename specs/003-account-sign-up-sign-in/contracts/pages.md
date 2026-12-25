# Contract: Pages, Session and Email

**Spec**: FR-004 to FR-006, FR-008 to FR-011, FR-017 to FR-024 | **Routing**: [Spec 001](../../001-bilingual-app-shell/contracts/routing.md)

## Pages

All are under `/ar` and `/en`, so the routing rules of Spec 001 don't change.

| Path | Visitor | Signed-in person |
|---|---|---|
| `/{lang}/sign-up` | Form. After success, "check your email" in the same page | Sent to `/account` |
| `/{lang}/resend-confirmation` | Form with an email field | Sent to `/account` |
| `/{lang}/confirm-email?token_hash=` | Button. Then sent to sign-in with a "confirmed" message | The same |
| `/{lang}/sign-in?next=` | Form | Sent to `next` or `/account` |
| `/{lang}/account` | Sent to `sign-in?next=/{lang}/account` | Name, email, creation date, "email confirmed", sign out |

- Every page is `noindex`, works without JavaScript and is not streamed.
- "Sent to" in the table works without JavaScript (research Decision 12). The page never contains protected data for someone who is sent away.
- A successful sign-in goes to `next` if it is safe. Otherwise it goes to the home page.
- After an error, the name and email stay filled in. A password is never sent back.
- The error summary receives focus, and each error is linked to its field through `FormField`.
- Inputs use `autocomplete`: `email`, `new-password`, `current-password` and `nickname`. Pasting a password is allowed.
- Switching language on `confirm-email` or `sign-in` keeps the query string (Spec 001 rule; needs JavaScript).

## Safe return path

`next` is accepted only if it starts with `/ar/` or `/en/`, or is exactly `/ar` or `/en`; is at most 500 characters; has no backslash or control character; and still has our own origin after parsing. Anything else is ignored.

## Header

Shows "Sign in" for a visitor and "Account" for a signed-in person. The placeholder is "Account", linking to `/{lang}/account`, and it takes the same space. "Sign out" is in the header when signed in, and on the account page.

## Session cookie

`httpOnly`, `sameSite=lax`, `path=/`, `secure` outside local. A response that sets it is never stored in a shared cache. `proxy.ts` refreshes it only when it is present. If the refresh fails because the service is down, the cookie is kept and the page shows the outage state.

## Confirmation email

| Item | Rule |
|---|---|
| Language and direction | The sign-up language |
| Content | Product name, one link, 24-hour note, "ignore this if you did not ask for it" |
| Never contains | Display name, password, tracking |
| Format | Readable without images |

## Wording

The dictionary group `account` and the email never use "verified", "verify", «موثّق», «موثوق» or «تم التحقق». They use "confirm" and «تأكيد». A test checks this.
