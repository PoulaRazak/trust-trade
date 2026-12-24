# Contract: Language Routing

**Spec**: FR-002, FR-004 to FR-008, FR-020 | **Owner**: `proxy.ts`, `i18n/resolve.ts`, `i18n/config.ts`, `app/[lang]/`, `app/(system)/`

Rule: every page address other than the bare `/` starts with `/ar` or `/en`. Anything else is HTTP 404, shown in Arabic (Spec FR-008, Product Lead decision 2026-12-12).

## Decision table for `proxy.ts`

Input: request path and the `tt-lang` cookie. `Accept-Language` is never read. First-segment matching is exact (`/arx` and `/en-US` do not match `ar` or `en`).

| # | Request path | Cookie `tt-lang` | Outcome |
|---|---|---|---|
| 1 | `/` | none or invalid | Redirect to `/ar` |
| 2 | `/` | `en` | Redirect to `/en` |
| 3 | `/` | `ar` | Redirect to `/ar` |
| 4 | `/ar`, `/en`, `/ar/...`, `/en/...` | any | Pass through. The prefix wins over the cookie (FR-006). |
| 5 | Any other path: `/fr`, `/fr/x`, `/en-US/x`, `/arx`, `/about`, `/unsupported-route` | any | Rewrite to the reserved route (below). HTTP 404, page in Arabic. The cookie is ignored. |
| 6 | File requests: `/_next/...` and any path whose last segment contains a `.` (assets, `favicon.ico`, `/missing.txt`, `/en/file.pdf`) | any | Not matched by the proxy. A missing file gets the platform's default 404, which is not required to be Arabic (Spec FR-008 covers page addresses only). |

The query string is preserved on the redirect in rows 1 to 3.

## Reserved 404 route

| Item | Rule |
|---|---|
| Path | `RESERVED_NOT_FOUND_PATH = "/unsupported-route"`, defined once in `i18n/config.ts` |
| Files | `app/(system)/layout.tsx` (root layout fixed to `<html lang="ar" dir="rtl">`), `app/(system)/unsupported-route/page.tsx` (calls `notFound()` with no request-time data), `app/(system)/not-found.tsx` (Arabic `StateMessage`, link to `/ar`) |
| Response | HTTP 404; `lang="ar"`, `dir="rtl"`; text from the Arabic dictionary; no cookie set |
| Visible URL | The visitor's own requested URL is kept. The rewrite is internal. |
| Direct request | `/unsupported-route` is itself row 5, so it is rewritten to itself and always returns the same 404. It is never a normal page. |

### Why it cannot conflict with existing or future routes

1. Every product route lives under `app/[lang]/`, so it is only reachable as `/ar/...` or `/en/...`. No product route can sit at a top-level path.
2. The reserved route is a top-level **static** segment. A static segment always takes precedence over the `[lang]` dynamic segment, so `[lang]` can never capture it.
3. The proxy rewrites every path whose first segment is not exactly `ar` or `en`, so nothing outside the two prefixes reaches the router as a normal page.
4. A source-scan test (task T017) fails if `app/` contains any top-level routable folder other than `[lang]` and the route group `(system)`, and fails if `(system)` contains any page other than the reserved one. A future route added at the top level is therefore caught in review and CI.
5. The path name is not a language code, and `ar`/`en` can never equal it.

### Why a reserved route and not a check in the page

With `cacheComponents`, a `notFound()` raised at request time (for example because `[lang]` is `fr`) happens after streaming starts, so the status stays 200 (Next docs: `file-conventions/loading`, "Status codes"). `dynamicParams` is not available with Cache Components. A route that is prerendered and always calls `notFound()` gets a real 404.

**Verification (task T053)**: request `/fr`, `/fr/x`, `/about` and `/unsupported-route` through the running app and confirm status 404 and Arabic content. **Fallback** if a rewrite does not give 404: `app/global-not-found.tsx` with `experimental.globalNotFound: true` (documented in `file-conventions/not-found`), keeping the same Arabic content. Record the change in `research.md` Decision 2.

## Unknown pages under a supported prefix

`/ar/does-not-exist` and `/en/does-not-exist` match the catch-all `app/[lang]/[...rest]/page.tsx`, which calls `notFound()` and renders `app/[lang]/not-found.tsx` in the prefix's language (Spec US5 scenario 1). This is separate from the reserved route.

## Redirect response requirements (rows 1 to 3)

- Status 307 (temporary), because the target depends on the cookie.
- `Cache-Control: no-store` and `Vary: Cookie`, so no shared cache serves one visitor's redirect to another.
- The proxy sets no cookies. In particular it never sets `tt-lang`.

## Pure function (unit-tested)

Precondition: `resolveRoute` is only called for page addresses. The matcher in `proxy.ts` enforces this; it must stay a literal in `proxy.ts` (Next reads it statically), not be moved to `i18n/config.ts`.

```text
resolveRoute(pathname: string, cookieValue: string | undefined)
  -> { kind: "pass" }
   | { kind: "redirect", to: string }      // pathname "/" only; query string added by the proxy
   | { kind: "notFound" }                  // proxy rewrites to RESERVED_NOT_FOUND_PATH
```

## Language switch contract

- The switcher renders a link to the **same path** with the other language prefix (`/ar/x` ↔ `/en/x`), keeping the query string.
- On activation it sets `tt-lang` to the target language, then navigation happens.
- Without JavaScript the link still navigates, but the choice is not remembered and the query string is dropped, because prerendered HTML cannot know it. Where the path is also unknown while prerendering (the `[...rest]` route), the link goes to the other language's home page.

## Page-level contract

| Item | Rule |
|---|---|
| `<html lang>` | `ar` or `en`, from the validated `[lang]` |
| `<html dir>` | `rtl` for `ar`, `ltr` for `en` |
| Unsupported `[lang]` value reaching the layout (defence in depth) | Layout uses `ar`; page calls `notFound()` |
| `generateStaticParams` | Returns exactly `ar` and `en` |
| New product routes | Always under `app/[lang]/`. Never add a top-level routable folder. |
