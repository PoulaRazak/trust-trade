# Manual Review: Password Reset

## T032: quickstart section 2 (2026-12-26, Windows)

| Check | Result |
|---|---|
| Lint, types, build, 431 unit tests | Pass |
| 96 database tests | Pass, 2 min 17 s |
| 58 account browser tests | Pass, 1.9 min, no error in the server log |
| 59 public page tests in Chromium | One failed at first, see below. Fixed, then that file passed 84 of 84 repeats |
| `check:secrets`, `check:migrations` | Pass |
| Each CI job under 10 minutes | **Open**: known only after the branch is pushed |

The failed test, `tests/e2e/states.spec.ts`, is from Spec 001 and was unreliable: while the header streams, a hidden copy of the language link exists for a moment. The test now uses the visible one. The site itself was right.

## T033: security review (2026-12-26, by Claude; no second person has reviewed it yet)

| Requirement | Checked | Result |
|---|---|---|
| FR-001, FR-012, FR-013 | Both pages in both languages, with and without JavaScript, `noindex`, accessible in every state, outage message | Pass |
| FR-002, FR-009 | One answer for confirmed, unconfirmed, unknown and limited addresses. The account is looked up only after the answer. The page is identical | Pass |
| FR-003 | A reset link goes only to a confirmed account, in the language of the page | Pass |
| FR-004 | Used, replaced, 1 hour old and malformed links are refused. Opening does not use a link up. Five submits at once: one wins | Pass |
| FR-005 | Rules of sign-up, and the current password is refused. The link survives a refusal | Pass |
| FR-006 | The session a link opens is never put in a cookie or returned, and is ended. The page shows no account data | Pass |
| FR-007 | Sessions end in the transaction that saves the password. An overlapping sign-in is refused. The wait ends from every source, only after a completed reset | Pass |
| FR-008 | Notice in the saved language, with advice and no token | Pass |
| FR-010, FR-011 | No token, password or address in captured logs, also after failures. Events carry no personal data. `Referrer-Policy` is `strict-origin` | Pass |
| FR-014 | Only keyed hashes are kept, for at most 24 hours | Pass |

Found and fixed during the work:

- The sign-in service let two requests at the same moment both use one link. Each link is now locked while it is used.
- Without JavaScript the page is built again after a reset, when the link is already used. The success message now comes first.

Known limits:

- When only the email service is down, the person still sees "check your email" (accepted on 2026-12-26).
- If the service fails after using the link but before saving the password, the person must ask for a new link.
- A reset token entered on the page that confirms an address is used up there. It gives no access and changes no password.
- If the notice email can't be sent, only the sign-in service records it, not our own logs.

## T034: second security reviewer

Open. Needs another person, for Specs 003 and 004.

## T035: hand checks, quickstart section 3

Open. Needs a person, together with T063 of Spec 003.
