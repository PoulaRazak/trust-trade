# Trust Trade — Technical Implementation Plan (Roadmap)

| | |
|---|---|
| **Status** | DRAFT — awaiting Product Lead / owner approval. Not an implementation task list. |
| **Governing document** | Trust Trade Constitution v2.0.1 (`.specify/memory/constitution.md`) |
| **Date** | 2026-12-11 |
| **Scope** | The three MVP features only: Trading Groups Discovery & Profiles, Community Reviews, Combined Analyzer (Constitution VIII) |
| **Structure** | Exactly three technical pillars: **Frontend**, **Backend**, **Database** |

This is a technical roadmap. It contains no application code, installs nothing, and starts no implementation.
Per the constitution, each feature still has to pass Specify → Clarify → Plan → Tasks before any code (Principle IX).
This document is the cross-cutting technical frame those per-feature plans will sit inside.

---

## 0. Read this first

### 0.1 Missing prerequisite: no approved product specification

**No approved product specification exists in this repository.** `specs/` holds only two foundation specs,
both marked Draft: [001](../specs/001-bilingual-app-shell/spec.md) and
[002](../specs/002-platform-kernel-data-foundation/spec.md). Neither covers an MVP feature. Principle IX forbids implementation before a reviewed,
approved spec, and forbids inventing product decisions.

Consequences for this plan:

- It describes **technical structure, responsibilities and sequencing** only. It does not define user
  stories, fields, screens, metrics or rules that the Product Lead has not approved.
- Anything below that depends on an unmade product decision is marked **`[NEEDS CLARIFICATION]`** and
  collected in §6. Table and field names in §4 are **provisional placeholders** to show shape, not an
  approved schema.
- **Gate G0 (nothing downstream starts until it passes):** an approved spec for each of the three MVP
  features, plus resolution of the blocking decisions in §6.

### 0.2 Existing capabilities vs proposed technology

Verified in the repository on 2026-12-11 (`package.json`, `next.config.ts`, `app/`).

| Status | Item |
|---|---|
| **Configured now** | Next.js 16.5.1 App Router (`app/`), React 19.3.1, TypeScript `strict`, Tailwind CSS 4 via `@tailwindcss/turbopack`, Turbopack, ESLint 10 + `eslint-config-next`, npm + `package-lock.json` |
| **Configured now (next.config.ts)** | `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` |
| **Present but placeholder** | `app/layout.tsx` and `app/page.tsx` are unmodified `create-next-app` output (`lang="en"`, title "Create Next App", Geist fonts). Nothing product-specific exists. |
| **Not present** | Any module code, tests, test runner, i18n library, auth, database, storage, CI config, deployment config, `.env` handling |
| **Proposed, not installed** | Supabase (Postgres, Auth, Storage, RLS), an i18n/RTL solution, a test runner. Each must be chosen and justified in the first approved feature plan that needs it (Constitution, Technology & Platform Constraints). |

Nothing in "Proposed" is treated as available. Where this plan says "Supabase", read "Supabase, if adopted";
§4.1 states the alternative and the open decision.

### 0.3 Framework facts that shape this plan

Read from the installed docs (`node_modules/next/dist/docs/`), as `AGENTS.md` requires. Re-read the exact page
before writing any code that uses these APIs.

- **`middleware` is now `proxy`** (`proxy.ts` at the project root). It is documented as *not* a full
  authorization mechanism, so it may do optimistic redirects only. Real authorization lives in the data
  access layer (`getting-started/proxy`, `guides/authentication`).
- **`cacheComponents: true` is on.** Session reads are request-time and cannot be in the static shell; they
  stream behind `<Suspense>`. Session-derived data caches only through documented patterns
  (`guides/authentication-with-cache-components`). This directly serves the constitution rule that
  per-user/private data must never be served to another user.
- **Data Access Layer + server-only guidance** is the documented pattern for keeping data access on the server
  (`guides/data-security`). It maps onto Constitution V's four layers.
- **Internationalization** is documented as `app/[lang]` sub-path routing with a `proxy.ts` locale redirect
  and server-only dictionaries (`guides/internationalization`). This is a reference pattern, not a decision.
- Test runners documented by Next: Jest, Vitest, Playwright, Cypress (`guides/testing`). None installed.

### 0.4 Constitution Check (plan level)

| Principle | How this plan complies |
|---|---|
| I Product Integrity | No recommendation, endorsement, ranking-as-advice or profitability implication anywhere. Default sort/ordering is an open decision that must be neutral (§6, D-07). Product name "Trust Trade" only. |
| II Evidence & Verification | Two labels only (Verified / Not Verified). Evidence optional. Verified only after recorded evidence decision (authenticity, reliability, relevance). Account, identity, experience verification kept as separate concepts; **no identity-verification groundwork**. |
| III Analytical Independence | Three analyzer dimensions are separate modules, contracts and stored data. **No composite/overall/trust score** in UI, API or storage; enforced by contract tests (§3.11). Mandatory disclosure fields; Win Rate never alone. |
| IV Security & Privacy | Server-side authN/authZ on every protected read/write, RLS on every user/review/evidence table once Supabase is adopted, secrets server-only, server-side validation, no destructive rewrite of review text, evidence policy gate before any evidence feature ships. |
| V Modular Architecture | Modular monolith inside the one Next.js app; four layers; typed module contracts. No separate services. Every decision recorded as an ADR (§8). |
| VI Bilingual & Accessible | Arabic + English from the first feature; logical CSS; locale resources; locale formatting; keyboard/focus/contrast. |
| VII Quality | Acceptance criteria come from specs; critical rules get automated tests; each data view has loading/empty/success/error states. |
| VIII MVP Scope | Only the three MVP features. Outside-MVP list excluded (§1.0). |
| IX Spec-Driven | Gate G0; unknowns marked `[NEEDS CLARIFICATION]`, not invented. |

---

## 1. Cross-pillar overview

### 1.0 Explicitly out of scope (Constitution VIII)

Experts and mentorship; independent trader profiles; trading signals; marketplace functionality; trading
recommendations; any unified Trust Score or composite score. Also out: identity verification (needs Product
Lead approval even as groundwork), payments, and any broker/advisor behavior. None of these may appear as
"groundwork" in any pillar below.

### 1.1 Architecture at a glance

One deployable Next.js application, structured as a **modular monolith**. No second service is justified by
any current requirement (Constitution V), so none is proposed.

```mermaid
flowchart TB
  subgraph Presentation["Presentation layer — Frontend pillar"]
    RSC["app/ routes (Server Components by default)"]
    UI["components/ (UI-only, no business rules)"]
    I18N["Locale resources + RTL/LTR"]
  end
  subgraph Application["Application / business layer — Backend pillar"]
    ACT["Server Actions + Route Handlers (thin adapters)"]
    MOD["Domain modules: groups · reviews · evidence · analyzer · identity-access"]
    POL["Authorization policies + validation schemas"]
  end
  subgraph Data["Data-access layer — Backend + Database pillars"]
    DAL["Repositories / Data Access Layer (server-only)"]
  end
  subgraph Infra["Infrastructure layer"]
    DB[("Postgres (Supabase, proposed)")]
    STO[("Private object storage (proposed)")]
    AUTH["Auth provider (proposed)"]
    OBS["Logging / error reporting"]
  end
  RSC --> ACT
  UI --> RSC
  ACT --> MOD
  MOD --> POL
  MOD --> DAL
  DAL --> DB
  DAL --> STO
  ACT --> AUTH
  MOD --> OBS
```

Dependency direction is one-way: presentation → application → data access → infrastructure. Business rules
(verification state transitions, disclosure requirements, "no composite score", ownership checks) live only
in the application layer.

### 1.2 Proposed module boundaries (provisional)

Module names reflect the three MVP features and the cross-cutting needs they force. Each module exposes a typed
public contract (inputs validated, errors typed) and nothing else; other modules may not reach into its tables
or internals.

| Module | Responsibility | Owns data |
|---|---|---|
| `identity-access` | Sessions, current user, roles, authorization policies | profiles/roles |
| `groups` | Group records, profile content, ownership, owner-submitted information | groups, ownership |
| `reviews` | Review submission, validation, publication, labels | reviews |
| `evidence` | Evidence upload, storage policy, review queue, decisions | evidence, decisions |
| `analyzer-group` | Group Analysis dimension | its own inputs/results |
| `analyzer-review` | Review Analysis dimension | its own inputs/results |
| `analyzer-performance` | Trading Performance Analysis dimension | its own inputs/results |
| `platform` | Shared kernel only: validation helpers, error types, logging, locale formatting | none |

The three analyzer modules **must not import each other** (Principle III). A thin `analyzer-view` composer may
place the three results side by side for display, and it is forbidden to combine, weight or reduce them.
The proposed folder layout (e.g. `modules/<name>/{contracts,application,data}`) is an ADR to be confirmed in the
first plan; `app/` stays routing and composition only.

### 1.3 Milestones and gates (all pillars)

| Gate / Milestone | Meaning | Exit criteria |
|---|---|---|
| **G0 — Specs & decisions** | Product prerequisites exist | Approved spec per MVP feature; blocking decisions in §6 resolved or explicitly deferred with an approved fallback |
| **M1 — Foundations** | Platform chosen and wired | ADRs for stack choices accepted; local dev works; lint+build+test pipeline green on an empty skeleton |
| **M2 — Discovery & Profiles vertical slice** | Public groups are browseable in both languages | Spec acceptance criteria pass; RLS + authz tests pass; a11y/RTL checks pass |
| **M3 — Reviews vertical slice** | Reviews can be submitted and shown with correct labels | Verification-state rules tested; text never rewritten; moderation path defined |
| **M4 — Evidence & verification** | Evidence submitted, reviewed, decided, labeled | **Evidence policy approved first (hard gate)**; access-control tests pass |
| **M5 — Combined Analyzer** | Three independent dimensions displayed with disclosures | Disclosure contract tests pass; no-composite tests pass |
| **M6 — Hardening & release readiness** | MVP shippable | Security review, accessibility audit, performance/SEO pass, backup/restore rehearsed, legal copy approved |

Slices are ordered so each depends only on earlier ones: Reviews need Groups; Evidence needs Reviews; Analyzer
needs Groups, Reviews and (for performance) an approved data source.

### 1.4 Cross-pillar dependency matrix

Rows depend on columns. **Arrows are blocking** unless marked "soft".

| Needs → | Frontend | Backend | Database |
|---|---|---|---|
| **Frontend** | — | Typed module contracts and error shapes (DTOs); Server Action / Route Handler surface; session and role info. Soft: mocked contracts allow UI work to start early. | Indirect only. Frontend never touches the DB. |
| **Backend** | Soft: UX decisions (form fields, flows) from specs | — | Schema, constraints, RLS policies, migration tooling, local DB for integration tests |
| **Database** | None | Domain rules that must also be enforced as constraints (e.g. label values, one-review-per-user rules if specced) | — |

Critical path: **specs (G0) → DB engine & auth decision → Database Phase D1 (schema for the slice) →
Backend slice → Frontend slice.** The frontend can run ahead against typed contracts with fixtures but cannot
exit a milestone before the backend and database slice behind it is complete.

---

## 2. Pillar 1 — Frontend

### 2.1 Purpose and boundaries

The frontend renders approved product behavior and collects input. It contains **no business logic**: it does
not decide verification labels, compute analyzer values, check ownership, or apply disclosure rules. It consumes
typed results from the Backend pillar and displays them. Showing or hiding a control is presentation, never
access control (Constitution IV).

### 2.2 Application structure and routing

- **Next.js App Router in `app/`**, Server Components by default; `"use client"` only for real interactivity
  (forms with live validation feedback, upload widgets, locale/theme switchers, disclosure toggles).
- **Locale routing:** reference pattern is a locale segment (`app/[lang]/…`) with `proxy.ts` redirecting to a
  supported locale and server-only dictionaries (see §0.3). **Decision D-02:** default locale and URL strategy
  (sub-path vs. domain vs. cookie-only) is unresolved (`TODO(DEFAULT_LOCALE)`).
- **Route inventory (provisional, derived from the three features; final list comes from specs):**

| Area | Likely routes | Access |
|---|---|---|
| Discovery | groups listing, search/filter | Public |
| Group profile | group detail; its reviews; its analyzer view | Public |
| Review flow | submit review for a group; edit/withdraw own review `[NEEDS CLARIFICATION]` | Authenticated |
| Evidence | attach evidence to own review | Authenticated (owner of review) |
| Account | sign-in, sign-up, session, own reviews | Public / authenticated |
| Group management | owner area for owner-submitted information | Authenticated + group owner |
| Moderation / evidence review | reviewer queue | Authenticated + reviewer role `[NEEDS CLARIFICATION]` |
| Static/legal | about, disclaimer, privacy | Public (copy pending, D-09) |

- **`proxy.ts`** is used for locale redirect and optimistic session redirect only, never as the authorization
  boundary.
- Required boundary files per segment: `loading`, `error`, `not-found`, so every data view has loading / empty /
  success / error states (Constitution VII).

### 2.3 UI architecture and reusable components

- **Layering inside the frontend:** `app/` (routes, composition) → feature components → shared UI primitives.
  Components take already-computed, typed props; they import from module *contracts*, never from module
  internals or the data layer.
- **Shared primitives (needs-driven, not speculative):** layout shell, navigation, form field set with error
  association, label/badge, empty/error/loading states, pagination, table/list, dialog, file-input,
  disclosure panel.
- **Neutral-presentation components (constitution-driven):**
  - `VerificationLabel` renders exactly **Verified** or **Not Verified** and takes no other input; it has no
    "trusted/safe/recommended" styling variants.
  - `OwnerSubmittedMarker` makes group-owner-submitted information visibly distinct from independently
    supported evidence (Principle III).
  - `DisclosureBlock` renders the mandatory disclosure fields (§2.7). It is a required child of any metric
    display, so a metric cannot be rendered without it.
  - `PerformanceMetricSet` renders Win Rate only together with Risk/Reward, sample size and Drawdown at
    comparable visual weight; it has no API to render Win Rate alone.
- **Styling:** Tailwind 4 (configured). Use **logical properties** (`ms-*`, `me-*`, `ps-*`, `pe-*`,
  `text-start`, etc.) from the start; do not hand-mirror layouts (Principle VI).
- **Design system scope:** minimal and need-driven. No component library is proposed; adding one needs a
  stated requirement (Principle V). **Decision D-12:** visual design/brand direction is not specified.

### 2.4 Arabic / English localization and RTL/LTR

- Both languages are fully supported from the first feature. Strings come from locale resources only
  (no hardcoded user-facing text), including validation and error messages.
- `<html lang>` and `dir` are set per locale at the root layout. The current `lang="en"` placeholder is
  replaced as part of Frontend F1.
- **Formatting:** dates, numbers, percentages and currency go through locale-aware formatting
  (`Intl`-based helper in `platform`). Metric formatting for the analyzer (e.g. percentages, ratios) is
  locale-aware, and the numeral system (Western vs. Arabic-Indic digits) is a product choice (**D-02b**).
- **Content localization model:** UI strings are in locale resources. **User-generated content (review text,
  group descriptions) is not translated or rewritten**; it is shown as submitted with its language noted if the
  spec requires it `[NEEDS CLARIFICATION]` (D-11).
- **i18n solution:** not installed and not chosen. Options to evaluate in the first plan: Next's documented
  hand-rolled dictionary pattern vs. a maintained library. Evaluation criteria: Server Component support,
  `cacheComponents` compatibility, ICU plural rules for Arabic, type-safe keys, bundle size. **Decision D-03.**
- **Bidirectional text:** mixed Arabic/English content (group names, tickers, numbers) needs explicit
  bidi handling (`dir="auto"` / `<bdi>`) for user-supplied strings.
- Fonts: the Geist placeholder covers Latin only. An Arabic-capable font strategy is required (**D-12**).

### 2.5 State management and data fetching strategy

- **Reads:** Server Components fetch through module contracts (server-only). No client-side data library is
  adopted by default. Add one only if an approved interaction needs it, with a stated requirement
  (Principle V).
- **Writes:** forms submit to Server Actions (documented in `guides/forms` and `guides/server-actions`), which
  are thin adapters that call a module command, validate, authorize and return a typed result. Route Handlers
  are reserved for what actions can't do well (file upload endpoints, signed-URL issuance, webhooks if ever
  specced).
- **Client state:** local and minimal (form state, disclosure toggles, locale/theme). No global store proposed.
  URL search params hold shareable state (filters, sort, page).
- **Caching with `cacheComponents` (high-risk area):** public, non-user data (group list, public profile
  content) may be cached/prerendered with explicit tags and revalidation after writes. **Anything per-user or
  private is request-time and must never share a cache entry across users.** Pitfalls are documented in
  `guides/authentication-with-cache-components`. Rule for the team: *no `use cache` on a function that reads
  session or private data except via the documented private/pass-the-id patterns.*
- **Mutations → freshness:** after a review or decision changes public data, the Backend invalidates tagged
  cache entries; the frontend does not hand-sync.

### 2.6 Authentication and user-facing flows

(Authentication mechanics are in §3.4; this covers what the user sees.)

- **Flows:** sign-up, sign-in, sign-out, session expiry handling, password reset/email confirmation (exact set
  depends on provider and spec `[NEEDS CLARIFICATION]`, D-04).
- **Account verification is not experience verification.** The UI must never present "account verified" in a
  way that resembles the Verified review label. They are different words, different components, different
  data.
- **No identity verification UI** and no hooks for one (Constitution II).
- Auth-dependent UI streams in behind `<Suspense>`; signed-out and signed-in shells are both valid initial
  states.
- Protected-route UX: unauthenticated users hitting a protected action are redirected with return-to; the
  *server* still rejects the request regardless of what the UI did.

### 2.7 Feature interfaces

**Trading Groups Discovery & Profiles**
- Listing with search and filters (filter dimensions come from the spec `[NEEDS CLARIFICATION]`, D-06).
- **Default ordering must be neutral.** Candidates: alphabetical, newest, or user-chosen. Any default or
  badge that implies a group is better, safer or recommended violates Principle I. Sorting by an aggregate of
  review ratings is a specific risk (see §6, D-07).
- Profile page: owner-submitted info, clearly marked as owner-submitted; sections for reviews and analyzer.
  Owner-submitted content is visually distinct from independently supported evidence.
- Required copy/disclaimer placements are pending legal decisions (D-09).

**Community Reviews**
- Submission form: server-validated; field-level errors; **rejection with a clear error rather than silently
  trimming/sanitizing user text** (Principle IV). Evidence attachment is optional.
- Review list/detail shows exactly one label, **Verified** or **Not Verified**, never anything that implies
  group trustworthiness.
- The state after evidence submission but before a decision is still shown as **Not Verified**; whether to
  show an "evidence under review" note is a product call (D-05).
- Own-review management (edit/withdraw) is subject to spec; effects on verification when a review is edited
  are an open question (D-05).

**Combined Analyzer**
- Three **separate panels/sections**: Group Analysis, Review Analysis, Trading Performance Analysis. No
  summary tile, no overall number, no combined badge, no single color/rank derived from all three.
- Every metric appears with its disclosures wherever it applies: data source and provenance, measurement
  period, sample size, calculation methodology, result basis, verification status, known limitations.
- **Win Rate never alone:** shown with Risk/Reward, sample size and Drawdown, at comparable prominence.
- Evidence levels L1–L4, if adopted, are shown as data-provenance labels, never as quality indicators
  (D-01).
- Loading, empty ("no data / insufficient sample"), partial and error states are designed explicitly; an empty
  or low-sample result is shown honestly and never filled or smoothed.
- Charts, if any, must have text alternatives (accessibility) and not use color alone.

### 2.8 Responsive design, accessibility, performance, SEO

- **Responsive:** mobile-first; test at narrow widths in both directions.
- **Accessibility:** semantic landmarks and headings, full keyboard operation, visible focus, readable
  contrast in both directions, form errors programmatically associated, status announcements for async
  results, reduced-motion respect, text alternatives for charts. Target conformance level (e.g. WCAG 2.2 AA) is
  a stated assumption to confirm (D-12).
- **Performance:** prerender/stream public pages with the static shell; keep client JS minimal by default
  (Server Components); lazy-load heavy widgets; `next/image` and `next/font` per Next docs; budgets set in
  Phase F5.
- **SEO:** metadata per route and locale, canonical + `hreflang` alternates for ar/en, sitemap and robots,
  structured data only where truthful (never review/rating markup that implies endorsement or inflates
  claims; evaluate carefully), Open Graph images. The placeholder metadata ("Create Next App") is replaced in
  F1. Private/evidence/account pages are `noindex`.

### 2.9 Frontend testing strategy

Test mix is matched to risk (Constitution VII); a runner is not installed (D-10).

| Level | Targets |
|---|---|
| Unit / component | `VerificationLabel` accepts only two states; `PerformanceMetricSet` cannot render Win Rate alone; `DisclosureBlock` required; locale formatting helpers |
| Rendering/contract | Snapshot-free assertions that no "overall / score / rank / recommended / best" element exists on analyzer views (grep-style + DOM assertions) |
| i18n | Missing-key detection; Arabic and English both render every route; `dir` and `lang` correct |
| Accessibility | Automated axe-style checks per route in both directions; keyboard walkthrough scripts |
| End-to-end | Discovery → profile → submit review → see label; sign-in redirect; error and empty states; run in ar/RTL and en/LTR |
| Manual | Screen-reader pass, RTL visual review, mobile review (checklist per milestone) |

### 2.10 Frontend phases, milestones and deliverables

| Phase | Depends on | Work | Deliverables |
|---|---|---|---|
| **F0 — Prerequisites** | G0 | Approved specs, copy/legal direction, design direction, locale decisions | Decisions D-02, D-03, D-12 recorded |
| **F1 — Foundation** | F0, B1 | Locale routing, root layout with `lang`/`dir`, Arabic-capable fonts, base primitives, error/loading boundaries, test runner wired | Skeleton app in ar + en/RTL + LTR; a11y/lint/build green; placeholders removed |
| **F2 — Discovery & Profiles** | F1, B2, D1 | Listing, filters, profile pages, owner-submitted marker | M2 slice |
| **F3 — Auth & account flows** | F1, B2 (auth) | Sign-up/in/out, session UX, protected routes | Auth flows in both languages |
| **F4 — Reviews** | F2, F3, B3, D2 | Submission form, list/detail, labels, own-review management | M3 slice |
| **F4b — Evidence & reviewer UI** | F4, B4, D3, **evidence policy** | Upload UI, status display, reviewer queue | M4 slice |
| **F5 — Combined Analyzer** | F2, B5, D4 | Three panels, disclosure blocks, metric set, states | M5 slice |
| **F6 — Hardening** | all | A11y audit, perf budgets, SEO, RTL polish | M6 readiness report |

**Frontend technical risks:** `cacheComponents` per-user cache leakage; RTL regressions from physical CSS
properties; Arabic pluralization/format correctness; UI accidentally implying endorsement (default sort, color
semantics such as green=good on a group); Win Rate shown without context; i18n library vs. `cacheComponents`
compatibility.

---

## 3. Pillar 2 — Backend

### 3.1 Purpose and boundaries

The backend is the **application/business layer and data-access layer inside the same Next.js app**. It owns
every business rule, every authorization decision and every write. It is invoked through Server Actions, Route
Handlers and Server Component data calls. It is **not** a separate service (Constitution V); see ADR-001.

### 3.2 Application architecture and server-side logic

- **Per-module layers:** `contracts` (typed inputs/outputs, error types) → `application` (use-cases, rules,
  authorization calls) → `data` (repositories; only code allowed to touch the DB/storage client).
- **Adapters:** Server Actions and Route Handlers are thin: parse → authorize → call use-case → map to typed
  result. No rules in adapters or components.
- **Server-only boundary:** modules are marked server-only so accidental client imports fail at build time
  (documented `server-only` / tainting guidance in `guides/data-security`).
- **Typed contracts and validation:** a single schema approach for inputs and outputs, enforced at the module
  boundary. Library choice (e.g. a schema validator) is **D-10** and must be justified by a requirement.
- **Cross-module calls** go only through contracts. Analyzer modules never call one another (§1.2).
- **Background work:** none assumed. Evidence-review is human work in a queue. If asynchronous processing
  (e.g. file scanning, analyzer recomputation) proves necessary, it is a plan-time decision with its own ADR;
  Next documents a background-jobs guide for the options (`guides/background-jobs`).

### 3.3 API design and endpoint responsibilities

- **Default to Server Actions for mutations from our own UI; Server Components call module read contracts
  directly.** Route Handlers exist only where HTTP is genuinely needed.
- **Responsibilities (provisional):**

| Surface | Responsibility | Auth |
|---|---|---|
| Read: groups list / profile | Return public group data via `groups` contract | Public |
| Read: reviews for a group | Public reviews with exactly one label each | Public |
| Read: analyzer view | Three separate dimension results with disclosures | Public (policy per spec) |
| Write: review submit/update/withdraw | Validate, authorize, persist, label = Not Verified initially | Authenticated |
| Write: evidence upload | Validate file server-side, store privately, link to review | Authenticated, review owner |
| Read: evidence file | Signed, short-lived access if permitted | Policy-based (D-08) |
| Write: evidence decision | Record decision + rationale; set label | Reviewer role |
| Write: group owner info | Update owner-submitted information | Group owner |
| Auth endpoints | Provider-handled flows and callbacks | Provider |

- **Contract rules:** responses are explicit DTOs, never raw table rows (no leaked internals or private
  columns). Errors are typed (validation, unauthenticated, forbidden, not-found, conflict, unexpected) and map
  to clear user-facing messages via locale keys. A public JSON API for third parties is **not** in the MVP and
  is not designed here.
- **Analyzer response shape (rule):** each dimension returns its own object. There is **no field** named or
  functioning as overall/composite/trust/total score, and no endpoint that returns the three combined into one
  number (Principle III). The shape is enforced by types and a contract test (§3.11).

### 3.4 Authentication and authorization

- **Authentication provider:** proposed Supabase Auth if Supabase is adopted; otherwise an alternative must be
  chosen. Not installed. **Decision D-04** (providers/methods such as email+password, magic link, social)
  needs product input.
- **Session handling:** secure, httpOnly cookies; session read at request time inside `<Suspense>`, per
  `guides/authentication-with-cache-components`. Token/refresh handling follows the chosen provider's
  documented SSR guidance, which must be read from the provider's current docs at plan time.
- **Authorization model:** server-side, deny-by-default, centralized policy functions in
  `identity-access` (`can(user, action, resource)`), invoked by every use-case and *also* mirrored by RLS in the
  database as defense in depth (§4.7). Roles (provisional): anonymous, authenticated user, group owner,
  evidence reviewer/moderator, administrator `[NEEDS CLARIFICATION]` (D-05, D-13).
- **`proxy.ts`** does optimistic checks only (redirect unauthenticated users). It is never the authorization
  decision (Next docs).
- **Three verification concepts stay separate:** *account* verification (provider-level, e.g. email
  confirmation) is handled by the auth provider; *experience* verification is the review-evidence workflow;
  *identity* verification is **out of MVP**, no code, tables or flows.
- **Secrets:** service-role / admin credentials exist only in server-side code and server environment variables.
  Never in `NEXT_PUBLIC_*`, client bundles, logs or error bodies; never committed (`.env*` handling to be
  verified in `.gitignore` at F1/B1).
- **Rate limiting / abuse:** sign-in, review submission, and upload endpoints need throttling. Mechanism TBD
  (D-14).

### 3.5 Business rules and validation

Rules live in module `application` code, are unit-tested, and are mirrored as DB constraints where the DB can
enforce them.

- **Server-side validation on all untrusted input:** form fields, review text, URLs, query params, uploaded
  files. Client validation is UX only.
- **Review text is never silently rewritten, truncated or stripped** to make it safe. Invalid input is
  rejected with a clear error. Safety comes from validation plus context-correct output encoding and
  parameterized queries.
- **Verification rules:**
  1. A review has exactly one of two labels: Verified | Not Verified.
  2. Evidence is optional for publishing.
  3. A review becomes Verified only after its evidence is reviewed and **accepted**; otherwise Not Verified.
  4. Membership/subscription/payment never verifies a review automatically.
  5. Verification describes the review's evidence only. No code path derives group quality from it.
- **Ownership rules:** only a group's owner edits owner-submitted information; owner-submitted data is stored
  and returned with its source marker.
- **Rules that the spec must supply (not invented here):** who may review a group; one review per user per
  group or multiple; edit/withdraw behavior and its effect on a Verified label; review length/format limits;
  what happens to labels when evidence is replaced; whether owners can respond; moderation grounds. All
  `[NEEDS CLARIFICATION]` (§6).

### 3.6 Review submission and verification workflows

```mermaid
stateDiagram-v2
  [*] --> Published_NotVerified: submit review (evidence optional)
  Published_NotVerified --> EvidenceSubmitted: attach evidence
  EvidenceSubmitted --> UnderReview: reviewer picks up
  UnderReview --> Published_Verified: decision = accepted (recorded)
  UnderReview --> Published_NotVerified: decision = not accepted (recorded)
  Published_Verified --> [*]
```

- **Two separate fields, never one:** the public **label** (Verified | Not Verified) and the internal
  **evidence-review workflow state** (none / submitted / under review / decided). The workflow state is not a
  third label and never appears as one. Whether the user sees "under review" is **D-05**.
- **Decision record (mandatory):** each evidence decision stores reviewer, time, outcome and an assessment of
  **authenticity, reliability and relevance**, with rationale. Decisions are append-only; changing an outcome
  creates a new decision record (audit trail). Appeal / re-review flow is **undecided**
  (`TODO(VERIFICATION_PROCESS)`, D-05).
- **Transitions are enforced in the application layer and guarded by DB constraints**; the label cannot be set
  to Verified by any path other than recording an accepted decision. This invariant gets an automated test.
- **Idempotency and concurrency:** decision and submission commands are transactional; double-submit and
  concurrent reviewers are handled by constraint + conflict error, not silent last-write-wins.

### 3.7 Group management and ownership

- Group records are the subject of the Discovery feature. **How groups get created** (admin-curated, owner
  submitted, or both), **how ownership is established**, and **whether group listing needs owner consent** are
  product decisions not present in the constitution (D-06).
- **Important constraint:** a group-ownership claim flow must not become a de-facto **identity-verification**
  system. If proving ownership would require identity checks, that is out of MVP and needs explicit Product Lead
  approval before any groundwork (Constitution II). Flagged as a risk (§5.3).
- Owner-submitted information (including any self-reported performance data) is stored with a
  `source = owner_submitted` marker and is surfaced as such everywhere (Principle III).
- Ownership changes and edits are audited.

### 3.8 Analyzer processing and calculation logic

- **Three independent modules** with separate methodology documents, data sources, limitations and
  interpretation (Principle III). Each exposes only its own result type.
- **Disclosure is part of the type, not a UI afterthought.** Every metric type carries: data source/provenance,
  measurement period, sample size, calculation methodology, result basis, verification status, known
  limitations, each as required fields where applicable. A result that cannot supply them is
  `insufficient data` and says so; it is never rendered as a number.
- **Win Rate bundling:** Win Rate's type is part of a performance metric set that also requires Risk/Reward,
  sample size and Drawdown. No exported API returns Win Rate on its own.
- **No cross-dimension aggregation:** no function takes more than one dimension's result and returns a single
  value. There is no composite/trust score stored, cached, computed, logged or exposed.
- **Compute strategy (D-15):** compute on read (simple, always fresh) vs. precomputed/materialized (cheaper per
  read). Choice depends on data volume and update frequency, which the specs don't yet state. Whichever is
  chosen stores each dimension's output independently.
- **Provenance of performance data is the central unresolved input.** What data exists (owner-submitted,
  third-party-sourced, platform-verified), how it enters, who can verify it, and whether L1–L4 evidence levels
  apply are all undecided (`TODO(EVIDENCE_LEVELS)`, D-01). Until then Trading Performance Analysis cannot be
  specified, and this plan deliberately does **not** define its metrics beyond the constitution's named
  requirements (Win Rate, Risk/Reward, sample size, Drawdown, disclosures).
- **Methodologies for Group Analysis and Review Analysis are not defined anywhere** (D-01). They need Product
  Lead approval before design. This plan does not invent them.

### 3.9 Evidence handling and access control

**Hard gate (Constitution IV): no evidence feature ships until the evidence policy is documented and
approved** (`TODO(EVIDENCE_POLICY)`, D-08). The policy must cover allowed file types, size limits, storage
access controls, who may view each item, and retention/deletion.

Planned mechanics, independent of the policy's final values:

- Evidence files live in **private storage** only; never a public bucket or public URL.
- **Server-side file validation** by verified type, size and content, not by client claims or extension.
  Filenames are not trusted; stored under generated identifiers.
- Access through **short-lived signed URLs** issued after an authorization check; each issuance logged.
- Viewing is limited to the policy's roles (likely: the submitting user, assigned reviewer(s), administrator;
  **to be confirmed**). Evidence is never exposed to the public, group owners or other users unless the
  approved policy says so.
- Deletion/retention follows the policy (legal pending, D-09). Deleting evidence's effect on a Verified label
  must be defined (D-05).
- Malware scanning and image metadata (EXIF) stripping are considered risks to decide on (§5.3).

### 3.10 Security, error handling and logging

- **Security baseline:** authN/authZ on every protected read/write; validated input; parameterized access;
  context-aware output encoding; CSRF protection through Server Action built-ins (`guides/data-security`);
  security headers/CSP evaluated per `guides/content-security-policy`; dependency auditing in CI; no secrets in
  client bundles.
- **Error handling:** typed errors from modules; adapters map to safe user messages (localized). No stack
  traces, SQL or provider errors in responses. No silent failures: every failure is either surfaced to the user
  or logged with context.
- **Logging/observability:** structured server logs with request id and actor id; **never** log review text,
  evidence contents, tokens or credentials. Security-relevant events (auth failures, authorization denials,
  evidence access, decisions, ownership changes) are audit-logged. Next's `instrumentation` and
  OpenTelemetry guides document hooks. Tooling is **D-14**.
- **Privacy:** personal data minimized; private evidence and personal info never publicly reachable.
  Retention/deletion/privacy policy pending (D-09).

### 3.11 Backend testing strategy

| Level | Targets |
|---|---|
| Unit | Verification state machine; "label becomes Verified only via accepted decision"; validation rejects rather than rewrites review text; ownership rules; disclosure completeness; Win Rate bundling |
| Contract | Analyzer response types contain **no** composite/overall/trust field (type-level and runtime schema assertion); disclosure fields required |
| Integration | Real Postgres (local) with migrations applied: repositories, transactions, constraints, concurrent decisions |
| Authorization | Matrix: each role × each protected action, allowed and denied; both app-level policy tests and RLS tests (§4.9) |
| Security | Upload validation (spoofed extension/type, oversize, malformed), injection-style inputs, cross-user access attempts, secret-leak checks in bundles |
| End-to-end | Shared with Frontend e2e; includes negative authorization paths |

### 3.12 Backend phases, milestones and deliverables

| Phase | Depends on | Work | Deliverables |
|---|---|---|---|
| **B0 — Prerequisites** | G0 | ADRs: monolith confirmation, auth provider, validation approach, logging approach | Accepted ADRs; resolved D-04, D-10, D-14 |
| **B1 — Foundation** | B0, D0 | Module skeleton, `platform` kernel (errors, validation, logging), server-only boundaries, env/secret handling, CI gates | Empty modules with contracts; lint/build/test pipeline |
| **B2 — Identity & Groups** | B1, D1 | Auth integration, `identity-access` policies, `groups` read/write, owner info with source marker | Auth works; public group reads; authorization tests green |
| **B3 — Reviews** | B2, D2 | Submit/read/update/withdraw, validation, labeling, moderation basics | Review rules + state-machine tests |
| **B4 — Evidence** | B3, D3, **approved evidence policy** | Private storage integration, upload validation, signed access, reviewer queue, decisions with audit trail | M4 access-control tests |
| **B5 — Analyzer** | B2, B3, D4, approved methodologies | Three independent modules, disclosure types, compute strategy | M5 contract tests (no composite, disclosures) |
| **B6 — Hardening** | all | Rate limiting, audit logging review, security review, error-path review | Security review report |

**Backend technical risks:** authorization drift between app policy and RLS; ownership flow drifting into
identity verification; verification label set through a side path; evidence leakage (public URL, log, cache);
analyzer methodology undefined; concurrency on decisions; provider lock-in for auth; Server Actions
caching/revalidation mistakes exposing stale or private data.

---

## 4. Pillar 3 — Database

### 4.1 Technology selection and justification

**Proposed (not installed): Supabase**, i.e. managed PostgreSQL with Auth, Storage and Row Level Security.

Why it is a reasonable proposal (to be confirmed in the first plan that needs it, per the constitution):

- The constitution already anticipates it and its RLS requirement (IV).
- Relational data with strong integrity needs: reviews, labels, evidence decisions and analyzer inputs are
  highly relational and benefit from constraints, transactions and auditability, which fits Postgres.
- RLS gives defense in depth beneath application authorization.
- Auth + private Storage + Postgres in one platform reduce moving parts for a small team, consistent with
  Principle V (no premature services).

Honest trade-offs and the alternative:

- **Alternative:** self-managed or other-hosted Postgres + a separate auth library + a separate object store.
  More control and portability, but more components to build, secure and operate.
- **Risks of Supabase:** auth/storage/RLS coupling to one vendor; RLS correctness burden; local dev/CI needs
  the Supabase local stack; SSR cookie handling with `cacheComponents` needs care; plan/region/backup
  features vary by tier. Hosting region and legal/data-residency implications are pending (D-09).
- **Decision D-04b:** adopt Supabase vs. alternative. This plan is written so the *schema, constraints,
  policies and tests* remain valid on any Postgres; only RLS-via-`auth.uid()` and Storage policies are
  Supabase-specific.
- **Not assumed:** no project, credentials, CLI, client library or environment exists yet.

### 4.2 Entity Relationship Diagram (provisional)

> **Provisional:** shows the *shape* required by the constitution's named concepts. Entity names, columns and
> cardinalities are placeholders until specs are approved. Notably absent on purpose: any score table or column,
> any identity-verification table, and anything for out-of-MVP features.

```mermaid
erDiagram
  USER_PROFILE ||--o{ GROUP_OWNERSHIP : "owns (if spec allows)"
  TRADING_GROUP ||--o{ GROUP_OWNERSHIP : "has owner(s)"
  TRADING_GROUP ||--o{ GROUP_OWNER_INFO : "owner-submitted info"
  USER_PROFILE ||--o{ REVIEW : "writes"
  TRADING_GROUP ||--o{ REVIEW : "receives"
  REVIEW ||--o{ EVIDENCE_ITEM : "optionally supported by"
  EVIDENCE_ITEM ||--o{ EVIDENCE_DECISION : "decided by"
  USER_PROFILE ||--o{ EVIDENCE_DECISION : "made by reviewer"
  TRADING_GROUP ||--o{ PERFORMANCE_DATASET : "performance inputs"
  PERFORMANCE_DATASET ||--o{ PERFORMANCE_RESULT : "computed into"
  TRADING_GROUP ||--o{ GROUP_ANALYSIS_RESULT : "dimension 1"
  TRADING_GROUP ||--o{ REVIEW_ANALYSIS_RESULT : "dimension 2"
  USER_PROFILE ||--o{ AUDIT_EVENT : "actor"

  USER_PROFILE { uuid id PK "mirrors auth user id" text display_name text role }
  TRADING_GROUP { uuid id PK text name text status }
  GROUP_OWNERSHIP { uuid group_id FK uuid user_id FK }
  GROUP_OWNER_INFO { uuid id PK uuid group_id FK text source "owner_submitted" }
  REVIEW { uuid id PK uuid group_id FK uuid author_id FK text body text label "Verified|Not Verified" text evidence_state }
  EVIDENCE_ITEM { uuid id PK uuid review_id FK text storage_path text mime_type int size_bytes }
  EVIDENCE_DECISION { uuid id PK uuid evidence_id FK uuid reviewer_id FK text outcome text authenticity text reliability text relevance text rationale }
  PERFORMANCE_DATASET { uuid id PK uuid group_id FK text source_kind "owner_submitted|independent" text period }
  PERFORMANCE_RESULT { uuid id PK uuid dataset_id FK text disclosures "required fields" }
  GROUP_ANALYSIS_RESULT { uuid id PK uuid group_id FK text disclosures }
  REVIEW_ANALYSIS_RESULT { uuid id PK uuid group_id FK text disclosures }
  AUDIT_EVENT { uuid id PK uuid actor_id FK text action text subject }
```

Deliberate modeling choices that follow from the constitution:

- **Three analyzer result tables, no join/rollup entity** that combines them; no "score" column anywhere.
- `label` and `evidence_state` are separate columns (public label vs. internal workflow).
- Evidence decisions are append-only rows, not edits of the review.
- `source_kind`/`source` on owner-supplied data so it is always distinguishable.
- The auth provider's user table is referenced, not duplicated; `USER_PROFILE` holds app-level fields only.
- No identity-verification, no payment, no membership-as-verification entities.

### 4.3 Schema and table responsibilities (provisional)

| Table | Responsibility | Notes |
|---|---|---|
| `user_profile` | App-level user data and role, keyed to the auth user | Minimal personal data (privacy) |
| `trading_group` | Group identity and public profile fields | Public read |
| `group_ownership` | Which users own which groups | Mechanism for establishing ownership is undecided (D-06) |
| `group_owner_info` | Owner-submitted descriptive info | Always marked owner-submitted |
| `review` | Review content, author, group, public label, evidence workflow state | Text stored exactly as submitted |
| `evidence_item` | Metadata of a private file (path, type, size), never the file itself | File in private storage |
| `evidence_decision` | Append-only decision record with authenticity/reliability/relevance, outcome, rationale, reviewer, time | Source of truth for Verified |
| `performance_dataset` | Inputs for Trading Performance Analysis, with provenance, period, sample size, source kind | Shape depends on D-01 |
| `performance_result` / `group_analysis_result` / `review_analysis_result` | Stored dimension outputs (if precomputed) with disclosure fields | Three tables kept separate, by design |
| `audit_event` | Security-relevant audit trail | Append-only; no sensitive payloads |

### 4.4 Relationships, constraints, indexes and migrations

**Constraints (principle-driven; exact columns pending spec):**
- `review.label` restricted to exactly `Verified` / `Not Verified` (CHECK or enum); default `Not Verified`.
- **Verified invariant:** a review may be `Verified` only if an accepted `evidence_decision` exists. Enforced by
  application transition + DB-level guard (constraint, trigger or restricted function) so no other write path
  can set it. Exact mechanism is an ADR; whichever is chosen gets a test.
- `evidence_decision` rows are immutable (no UPDATE/DELETE grants), `outcome` constrained, assessment fields
  required.
- Referential integrity with explicit `ON DELETE` behavior chosen per relationship (e.g., what happens to
  reviews when a user deletes an account is a legal/product matter, D-09).
- NOT NULL on provenance/disclosure fields for performance/analyzer results; `sample_size` non-negative.
- Uniqueness rules (e.g. one review per user per group) **only if the spec says so** (D-05).
- No column or view named/serving as composite, overall, trust score or rank (enforced by a schema-inspection
  test).

**Indexes (starting hypotheses, validated with query plans on realistic data):** foreign keys; groups
listing/filter/search columns once filters are specced (plus full-text/trigram if search needs it; Arabic text
search configuration needs evaluation, D-06); reviews by `(group_id, created_at)`; decisions by `evidence_id`;
queue index on evidence awaiting review.

**Migrations:** versioned, forward-only SQL migrations kept in the repository, reviewed like code, applied in
CI to a clean database, and rehearsed on a copy before production. Expand/contract for destructive changes.
Tooling is tied to D-04b (e.g. Supabase CLI migrations if adopted). Seed data for dev/test is separate from
migrations and contains no real personal data.

### 4.5 Users, groups, reviews, evidence and analyzer data

- **Users:** auth-provider identities plus `user_profile`. No identity-verification fields. Account
  verification state lives with the provider and is never copied into anything labeled like review
  verification.
- **Groups:** public descriptive data; owner-submitted data separated into `group_owner_info`.
- **Reviews:** body stored byte-for-byte as submitted (validated, never rewritten). Language tag only if the
  spec needs it (D-11).
- **Evidence:** metadata in table, file in private object storage; decisions append-only.
- **Analyzer data:** per-dimension inputs and (optionally) results, each with its own disclosure columns.
  Provenance column distinguishes owner-submitted from independently supported data. L1–L4 provenance level
  column is added **only if** adopted (D-01).

### 4.6 Data integrity and verification states

- Single source of truth for "Verified" is the existence of an accepted decision; the `label` column is a
  guarded, derived-by-rule field (or a computed view; choice is an ADR) so it cannot drift.
- Evidence replacement / review edit semantics (does Verified persist?) must be decided before schema freeze
  (D-05).
- Transactions wrap multi-row changes (submit review + evidence rows; decision + label change).
- Audit rows for label changes, decisions and ownership changes.

### 4.7 Database-level security: Row Level Security (if Supabase is adopted)

RLS is mandatory on **every table holding user, review or evidence data** once Supabase is adopted
(Constitution IV), with least-privilege policies. RLS is **defense in depth beneath, not instead of,**
server-side authorization.

Policy intent matrix (provisional; each row becomes tested policies):

| Table | Anonymous | Authenticated user | Author / owner | Group owner | Reviewer | Admin |
|---|---|---|---|---|---|---|
| `trading_group` | read public | read | — | update own owner info only | read | manage |
| `group_owner_info` | read | read | — | create/update own group's | read | manage |
| `review` | read published | read published; insert own | update/withdraw own (per spec) | read; **no** label control | read; label only via decision path | manage |
| `evidence_item` | **none** | **none** (others'), own only | read own | **none** | read assigned/queue | per policy |
| `evidence_decision` | **none** | own review's decision visibility per spec | read per spec | **none** | insert; no update/delete | read |
| analyzer result tables | read (per spec) | read | — | none | read | manage |
| `audit_event` | none | none | none | none | none | read |

Notes: default-deny; separate policies per command (SELECT/INSERT/UPDATE/DELETE); no policy relies on
client-supplied claims that users can modify; **service-role key is server-only and used sparingly**, with
every use justified because it bypasses RLS; storage bucket policies mirror the evidence policy; policy
functions that read other tables are checked for recursion and performance. The matrix cells marked
"per spec/policy" are open until the evidence and review specs exist (D-05, D-08).

### 4.8 Data access patterns and performance considerations

- **Expected read-heavy public traffic** (listing, profiles, reviews) and **low-volume writes** (reviews,
  evidence, decisions). Public reads are candidates for `cacheComponents` caching with tag invalidation
  after writes; private reads are never cached across users.
- Pagination by keyset on large lists; avoid unbounded queries; explicit column selection (no `SELECT *` leak
  into DTOs).
- Connection management suited to serverless-style execution (pooling) is confirmed against the chosen host's
  documentation when hosting is decided (D-16).
- Analyzer reads: either compute on read (query cost grows with data) or precomputed tables refreshed on
  write/schedule (staleness trade-off). Decided in D-15 with measured data.
- Search quality for Arabic and English (normalization, diacritics, mixed script) is a recognized risk to
  prototype early (D-06).

### 4.9 Database testing and backup considerations

- **Testing:** migrations apply cleanly from empty and from previous version; constraint tests (label values,
  Verified invariant, append-only decisions, no score column); **RLS tests** per role × table × command, both
  positive and negative (explicitly required by Constitution VII); query-plan checks on the main reads;
  seed-data integrity. RLS tests must run against a real Postgres, not mocks.
- **Backup & recovery:** requirements (RPO/RTO, retention) are **not defined** (D-09). Needs: automated backups
  appropriate to the selected plan, point-in-time recovery availability to be verified against the provider's
  current documentation, **separate backup consideration for evidence files in object storage** (database
  backups may not include them), a documented and rehearsed restore, and handling of deleted data in backups
  per legal retention/deletion policy.
- **Environments:** local, preview/staging, production kept separate with distinct credentials; no production
  data in non-production.

### 4.10 Database phases, milestones and deliverables

| Phase | Depends on | Work | Deliverables |
|---|---|---|---|
| **D0 — Prerequisites** | G0 | Decide Supabase vs. alternative (ADR); resolve D-05, D-06 schema-shaping questions | Accepted ADR; environment plan |
| **D1 — Core schema** | D0 | Users/profile, groups, ownership, owner info; RLS baseline; migration pipeline; seeds | Migrations + RLS tests green; supports B2/F2 |
| **D2 — Reviews** | D1 | Reviews, label constraint, indexes | Constraint + RLS tests; supports B3/F4 |
| **D3 — Evidence** | D2, **approved evidence policy** | Evidence items, decisions (append-only), private storage policies, Verified invariant, audit events | Access-control tests; supports B4/F4b |
| **D4 — Analyzer data** | D1, D2, approved methodologies and data provenance | Dimension input/result tables with disclosure columns; provenance/source | Schema-inspection (no score) test; supports B5/F5 |
| **D5 — Hardening** | all | Index tuning with real plans, backup/restore rehearsal, RLS audit | Restore drill report; RLS audit |

**Database technical risks:** RLS gaps or recursion/perf problems; label drift if the Verified invariant is only
in app code; schema churn from unresolved product decisions (mitigate by freezing each table only after its
spec is approved); vendor coupling; evidence files outside DB backups; Arabic search quality; migration mistakes
on live data.

---

## 5. Consolidated cross-pillar view

### 5.1 Phase timeline by milestone

| Milestone | Database | Backend | Frontend |
|---|---|---|---|
| G0 | — (decisions) | — | — |
| M1 Foundations | D0 | B0, B1 | F0, F1 |
| M2 Discovery & Profiles | D1 | B2 | F2, F3 |
| M3 Reviews | D2 | B3 | F4 |
| M4 Evidence & verification | D3 | B4 | F4b |
| M5 Combined Analyzer | D4 | B5 | F5 |
| M6 Hardening | D5 | B6 | F6 |

M5 (analyzer) can partly overlap M3/M4 for non-evidence-dependent dimensions once methodologies are approved;
sequencing is a plan-time call. Durations are intentionally **not estimated**, because no approved scope exists
to estimate against.

### 5.2 Deliverables summary

- ADRs: monolith structure; Supabase vs. alternative; i18n approach; validation approach; test runner;
  verification-label enforcement mechanism; analyzer compute strategy; logging/observability.
- Per milestone: working slice in ar/en, test suites for the critical rules, migrations and RLS policies,
  accessibility/security notes.
- Release readiness: security review, accessibility audit, backup/restore rehearsal, approved legal copy.

### 5.3 Consolidated technical risks

| # | Risk | Pillar(s) | Mitigation |
|---|---|---|---|
| R1 | No approved specs: schema/contracts churn | All | Gate G0; freeze per slice only after spec approval |
| R2 | Per-user/private data leaks via caching with `cacheComponents` | FE, BE | Documented patterns, review checklist, tests with two users |
| R3 | UI or API implies endorsement (default sort, colors, copy) | FE, BE | Neutral defaults; copy review; Principle I check in every plan |
| R4 | A composite/trust score creeps in (UI, API, DB, logs) | All | Type-level + schema-inspection + DOM tests; code-review rule |
| R5 | Win Rate shown without context | FE, BE | Bundled type; component has no standalone API |
| R6 | Verified label set via a side path | BE, DB | DB-level guard + state-machine tests |
| R7 | Evidence leakage | BE, DB | Private storage, signed URLs, RLS, no logging of contents, policy gate |
| R8 | Authorization drift between app and RLS | BE, DB | Shared policy matrix; both layers tested against it |
| R9 | Ownership claim becomes identity verification | BE, DB | Product Lead decision before any design; no groundwork |
| R10 | Analyzer methodologies and performance data source undefined | BE, DB | Block analyzer slice on approved methodologies |
| R11 | Arabic/RTL regressions and search quality | FE, DB | Logical CSS from F1, RTL in e2e, early search prototype |
| R12 | i18n / auth library incompatibility with `cacheComponents` | FE, BE | Evaluate with a spike inside the first plan, per criteria in §2.4 |
| R13 | Backups exclude evidence files; undefined retention | DB, BE | Separate backup plan; legal decision D-09 |
| R14 | Malicious uploads | BE | Server-side validation, private storage, scanning decision |
| R15 | Scope creep ("groundwork" for out-of-MVP features) | All | Principle VIII check in each plan |

---

## 6. Unresolved decisions and open prerequisites

Marked per Principle IX. Items marked **Blocker** gate the milestone named; none are decided here.

| ID | Decision / prerequisite | Owner | Blocks |
|---|---|---|---|
| **D-00** | Approved product specs for the three MVP features | Product Lead | **G0 (everything)** |
| D-01 | Evidence levels L1–L4: adopt or not; criteria. Methodologies and data sources for Group, Review and Trading Performance Analysis; where performance data comes from | Product Lead | M5, D4/B5 |
| D-02 | Default locale and locale URL strategy; numeral system. **Resolved 2026-12-12**: Arabic default, language prefix in the path, Western digits ([Spec 001](../specs/001-bilingual-app-shell/spec.md)) | Product Lead | F1 |
| D-03 | i18n solution selection (technical, to be justified in plan) | Tech lead | F1 |
| D-04 | Auth methods/providers and account flows. **Resolved 2026-12-24**: email and password with email confirmation and password reset; Google sign-in later ([Spec 003](../specs/003-account-sign-up-sign-in/spec.md)) | Product Lead + Tech | B2, F3 |
| D-04b | Adopt Supabase vs. alternative Postgres stack. **Resolved 2026-12-12**: Supabase ([Spec 002 plan](../specs/002-platform-kernel-data-foundation/plan.md)) | Tech lead, ADR | D0/B0 |
| D-05 | Review rules: who may review, one-per-group, edit/withdraw, effect of edits/evidence replacement on Verified, "under review" visibility, appeal/re-review, reviewer process (`TODO(VERIFICATION_PROCESS)`) | Product Lead | M3, M4 |
| D-06 | Group creation, ownership establishment, listing consent; discovery filters and search; Arabic search needs | Product Lead | M2 |
| D-07 | Neutral default sort; whether reviews carry ratings, and whether any aggregate may be shown (risk of a de-facto score under Principle III) | Product Lead | M2, M3 |
| D-08 | Evidence policy: types, size limits, who views what, retention/deletion (`TODO(EVIDENCE_POLICY)`) | Product Lead | **M4 hard gate** |
| D-09 | Legal/compliance: disclaimer wording, privacy policy, retention, jurisdiction, data residency, backup RPO/RTO (`TODO(LEGAL_COMPLIANCE)`) | Product Lead | M6, partly D3 |
| D-10 | Test runner and validation library selection (technical) | Tech lead | F1/B1 |
| D-11 | Language handling of user-generated content (tagging, display) | Product Lead | M3 |
| D-12 | Visual design direction, Arabic font strategy, accessibility conformance target | Product Lead + Design | F1 |
| D-13 | Roles beyond owner/user: reviewer, moderator, admin, and how they are provisioned. **Partly resolved 2026-12-24**: visitor and user only in Phase 2, admin added in Phase 3 ([Spec 003](../specs/003-account-sign-up-sign-in/spec.md)); the rest is open | Product Lead | B2/B4 |
| D-14 | Rate limiting, logging/observability tooling, malware scanning | Tech lead | B1, B6 |
| D-15 | Analyzer compute strategy (on-read vs. precomputed) | Tech lead, with data | B5 |
| D-16 | Hosting/deployment target and region (not assumed; the project has no deployment config) | Tech lead + Product Lead | M1 (env plan), M6 |

---

## 7. What this plan deliberately does not do

- Invent product requirements, metrics, analyzer methodologies, evidence criteria or legal policy.
- Define a composite/overall/Trust Score, ranking-as-recommendation, or any out-of-MVP feature.
- Treat Supabase, i18n or a test runner as installed.
- Provide application code, install packages, scaffold modules, or estimate durations.

## 8. Decision records and next step

Every choice in §6 marked "technical" becomes an ADR in `docs/adr/` (proposed location) when made, with the
alternative considered and the constitution principle it serves.

**Next step after approval of this roadmap:** obtain approved specs (D-00) via `/speckit-specify` →
`/speckit-clarify` for each MVP feature, resolve blocking decisions in §6, then run `/speckit-plan` per feature
with a Constitution Check against this roadmap. No implementation until then.
