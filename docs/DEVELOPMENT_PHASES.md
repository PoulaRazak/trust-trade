# Trust Trade — Development Phases

| | |
|---|---|
| **Status** | DRAFT — awaiting Product Lead review and approval |
| **Date** | 2026-12-12 |
| **Governed by** | Trust Trade Constitution v2.0.1 (`.specify/memory/constitution.md`) |
| **Derived from** | [`PROJECT_ROADMAP.md`](./PROJECT_ROADMAP.md) (summary) and [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) (technical detail). Neither is modified by this document. |
| **Purpose** | Development management reference: breaks the implementation plan into ordered phases and identifies the Specs each phase is likely to need. |
| **Not this document** | Not a Spec, not a Plan, not a task list. It defines no user stories, fields, screens, metrics or schemas, and starts no implementation. |

Workflow each Spec follows: **Phase → Feature → Spec → Clarification → Plan → Tasks → Implementation → Review.**

---

## 1. How to read this document

### 1.1 Classification tags

Every scope item and dependency carries one tag so approved facts are never confused with proposals.

| Tag | Meaning | Source of authority |
|---|---|---|
| **[C] Confirmed** | A requirement or constraint stated in the ratified Constitution v2.0.1 | Constitution only |
| **[P] Proposed** | A technical or structural approach from the draft Roadmap / Implementation Plan, or from this document. Not yet approved. | Draft documents |
| **[U] Unresolved** | A product decision that has not been made. Referenced by its ID (`D-xx`) from `IMPLEMENTATION_PLAN.md` §6. | Product Lead |

**Important:** the Roadmap and Implementation Plan are themselves DRAFTs. Only the Constitution is ratified, so
anything that appears *only* in those drafts is **[P]** here, even when stated firmly there. Where a [P] item
below is the plan's own proposal (for example Supabase, `app/[lang]` routing, module names), it stays [P] until
approved in a plan or ADR.

### 1.2 What a "Spec" means here

A Spec is a meaningful, independently reviewable and testable capability that cuts through Frontend, Backend and
Database together (vertical slice). The Specs listed are **candidates**: names and boundaries are proposals and
may be merged, split or renamed during `/speckit-specify` and `/speckit-clarify`. Phases and Specs are not
one-to-one: some phases hold one Spec, some several, and Phase 0 holds none.

### 1.3 Standing constraints on every phase

These are **[C]** and apply to every Spec below. Each plan's Constitution Check must cover them.

1. **No Composite Score, Trust Score or overall score** in UI, API or stored data (Principles III, VIII).
2. **No recommendation, endorsement or profitability implication**: copy, labels, rankings, badges, default sorts, visual emphasis (Principle I).
3. **Exactly two review labels, Verified / Not Verified.** Membership, subscription or payment never verifies. Labels describe evidence only (Principle II).
4. **Owner-submitted information stays distinguishable** from independently supported evidence (Principle III).
5. **Arabic and English with genuine RTL/LTR from the first feature**; no hardcoded strings; locale formatting (Principle VI).
6. **No identity verification**, even as groundwork, without explicit Product Lead approval. Out-of-MVP items (experts and mentorship, independent trader profiles, signals, marketplace, recommendations) do not enter any Spec (Principles II, VIII).
7. **Server-side authorization and validation**; private evidence never public; review text never silently rewritten (Principle IV).
8. **Every data view handles loading, empty, success and error states**; critical rules have automated tests (Principle VII).
9. **No invented product decisions**: mark `[NEEDS CLARIFICATION]` and escalate (Principle IX).

### 1.4 Technology status

Per Constitution and verified in the plan: Next.js, React, TypeScript, Tailwind, Turbopack and ESLint are
**configured**. Supabase, an i18n/RTL solution, a test runner, authentication, storage and hosting are **not
installed and not chosen**. Nothing in this document treats them as available.

---

## 2. Phase map at a glance

| Phase | Name | Specs (candidate) | Maps to plan milestone | Blocked by (decisions) | Hard gate |
|---|---|---|---|---|---|
| **0** | Preparation & Decisions | none (decision records) | G0 | — (it produces the decisions) | — |
| **1** | Platform Foundation | 1.1, 1.2 | M1 | D-02, D-03, D-04b, D-10, D-12, D-16 | — |
| **2** | Identity & Accounts | 2.1, 2.2 | part of M2 | D-04, D-13 | — |
| **3** | Trading Groups Discovery & Profiles | 3.1, 3.2, 3.3 | M2 | D-06, D-07, D-09 (placement) | — |
| **4** | Community Reviews | 4.1, 4.2, 4.3 | M3 | D-05, D-07, D-11, D-13 | — |
| **5** | Evidence & Verification | 5.1, 5.2 | M4 | D-05, D-08, D-09, D-13 | **Approved evidence policy (D-08)** |
| **6** | Combined Analyzer | 6.1, 6.2, 6.3, 6.4 | M5 | D-01, D-15 | **Approved methodologies and data source (D-01)** |
| **7** | Hardening & Launch Readiness | 7.1, 7.2, 7.3, 7.4 | M6 | D-09, D-14, D-16 | Approved legal copy (D-09) |

### 2.1 Dependency view

```mermaid
flowchart LR
  P0["0 Preparation<br/>& Decisions"] --> P1["1 Platform<br/>Foundation"]
  P1 --> P2["2 Identity<br/>& Accounts"]
  P1 --> P3["3 Groups Discovery<br/>& Profiles"]
  P2 --> P3b["3.3 Ownership &<br/>owner info"]
  P3 --> P3b
  P2 --> P4["4 Community<br/>Reviews"]
  P3 --> P4
  P4 --> P5["5 Evidence &<br/>Verification"]
  P3 --> P6["6 Combined<br/>Analyzer"]
  P4 --> P6
  P5 -. "evidence-dependent inputs only" .-> P6
  P5 --> P7["7 Hardening &<br/>Launch"]
  P6 --> P7
  G8(["Evidence policy D-08<br/>HARD GATE"]) --> P5
  G1(["Methodologies + data<br/>source D-01 HARD GATE"]) --> P6
```

Reading it: Phases 2 and 3 can run in parallel after Phase 1, except Spec 3.3 (ownership) which needs both.
Phase 6 may partly overlap Phases 4 and 5 for dimensions that do not depend on evidence; that sequencing is a
plan-time call, as `IMPLEMENTATION_PLAN.md` §5.1 states.

### 2.2 Differences from the Roadmap's five phases (flagged for approval)

The Roadmap has five phases. This document refines them. These are **[P]** structural changes, listed so they
are visible and approvable rather than silent:

| Change | Reason |
|---|---|
| Roadmap Phase 2 sign-in flows → separate **Phase 2 Identity & Accounts** | Auth is needed by Reviews and Ownership but not by public browsing, so it is an independent reviewable capability with its own blocking decisions (D-04, D-13). |
| Roadmap Phase 3 Reviews → split into **Phase 4 Reviews** and **Phase 5 Evidence & Verification** | Evidence is behind a hard gate (D-08). Splitting lets Reviews proceed without waiting for the evidence policy. Mirrors the plan's M3 / M4 split. |
| **Phase 0 Preparation & Decisions** added | The Roadmap (§7) requires specs and decisions before Phase 1. Making that a named phase makes the gate trackable. |
| Roadmap Phase 5 → **Phase 7** | Renumbered only. |

---

## 3. Phases

### Phase 0 — Preparation & Decisions

**Objective.** Produce the approvals and decisions that every later phase depends on. No product code.

| Area | Scope |
|---|---|
| **Main work** | **[C]** Specs must be approved before implementation (Principle IX). **[P]** Approve Roadmap, Implementation Plan and this document. **[P]** Record technical decisions as ADRs (D-03, D-04b, D-10 and others, each justified in the first plan that needs it, per Constitution). **[U]** Obtain Product Lead decisions listed below. |
| **Frontend / Backend / Database** | None. No code or schema in this phase. |
| **Dependencies** | None. |
| **Decisions needed before Phase 1** | D-02 default locale and URL strategy (resolved) · D-03 i18n solution · D-04b Supabase vs. alternative (resolved) · D-10 test runner and validation library · D-12 visual direction, Arabic font strategy, accessibility target · D-16 hosting target and region |
| **Expected outcome** | This document approved; decisions above resolved or explicitly deferred with an approved fallback; ADRs accepted for the technical ones. |

**Specs:** none. Phase 0 outputs are approvals and decision records, not a feature.

**Open question for the Product Lead (not resolved here).** `IMPLEMENTATION_PLAN.md` Gate G0 says nothing
downstream starts until "an approved spec for each of the three MVP features" exists. This document proposes
each Spec below be gated on its own approval and decisions instead (so Phase 1 does not wait on, for example,
analyzer methodologies). **[U]** Confirm whether G0 means (a) all three feature-level specs before Phase 1, or
(b) per-Spec gating. This document assumes neither and works under both.

---

### Phase 1 — Platform Foundation

**Objective.** Make the project ready for feature work: a working, empty, bilingual application with the
quality pipeline running and a database ready to receive the first schema.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Arabic and English from the first feature, RTL/LTR. **[C]** Modular monolith with four layers and typed contracts. **[P]** Quality gates (lint, build, tests) running. |
| **Frontend** | **[C]** Locale-aware root layout (`lang`/`dir`), logical CSS properties, strings from locale resources, locale formatting. **[P]** Locale routing pattern from Next docs (`app/[lang]`, `proxy.ts` redirect). **[P]** Arabic-capable font strategy, base UI primitives, loading/error/not-found boundaries. Replaces the `create-next-app` placeholders. |
| **Backend** | **[P]** Module skeleton with typed contracts; shared `platform` kernel (typed errors, validation helpers, logging); server-only boundaries; env/secret handling; CI gates. |
| **Database** | **[P]** Database provisioned per the D-04b decision; versioned migration process; environment separation (local, preview, production); baseline security rules. No product tables. |
| **Dependencies** | Phase 0 decisions: D-02, D-03, D-04b, D-10, D-12, D-16. |
| **Blocked by** | **[U]** Those same decisions. |
| **Expected outcome** | An empty app renders correctly in Arabic/RTL and English/LTR; lint, build and tests run green; migrations apply to a clean database; no secrets exposed. |

**Candidate Specs**

| Spec | Capability | Independently testable by | Notes |
|---|---|---|---|
| **1.1 Bilingual Application Shell** | Locale routing, `lang`/`dir`, fonts, base layout and primitives, locale resources and formatting | Both locales render the shell with correct direction; missing-key detection; accessibility checks | FE-heavy; backend/DB touch is minimal (locale formatting helper). Technical-enabler Spec: acceptance criteria are about behavior, not user stories, so its shape should be confirmed in Clarify. |
| **1.2 Platform Kernel & Data Foundation** | Module skeleton, error/validation/logging kernel, database + migration pipeline, CI quality gates | Migrations apply from empty; lint/build/test pipeline green; secret-leak check | BE/DB-heavy. Enabler Spec with no end-user feature. May be merged into 1.1 if the Product Lead prefers fewer Specs. |

---

### Phase 2 — Identity & Accounts

**Objective.** Let people sign up, sign in and out, and establish who is acting, so later phases can enforce
authorization on the server.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Authentication and authorization enforced on the server for every protected read and write. **[C]** Account verification is separate from experience verification and from identity verification; no identity-verification groundwork. |
| **Frontend** | **[P]** Sign-up, sign-in, sign-out, session-expiry handling, return-to redirects, both languages. **[C]** "Account verified" must never resemble the Verified review label. **[U]** Exact flow set (email confirmation, password reset, magic link, social) per D-04. |
| **Backend** | **[P]** Auth provider integration; `identity-access` policies (deny-by-default, `can(user, action, resource)`); session handling that respects `cacheComponents`; `proxy.ts` for optimistic redirects only. **[U]** Role set beyond anonymous/user (D-13). |
| **Database** | **[P]** App-level user profile keyed to the auth user; role storage; row-level rules on user data (**[C]** RLS on user data once Supabase is adopted). No identity-verification fields. |
| **Dependencies** | Phase 1. |
| **Blocked by** | **[U]** D-04 auth methods and flows · D-13 roles and how they are provisioned (reviewer/moderator/admin are needed later but shape the policy model now). |
| **Expected outcome** | A user can create an account and sign in/out in both languages; server rejects protected actions from anonymous callers; tests prove no cross-user data access. |

**Candidate Specs**

| Spec | Capability | Notes |
|---|---|---|
| **2.1 Account Sign-up & Sign-in** | Registration, email confirmation, authentication, sessions, minimal profile, role foundation | [Spec 003](../specs/003-account-sign-up-sign-in/spec.md), built and tested locally; hand checks and review are open. If D-13 introduces multiple provisioned roles, role management may split into its own Spec. |
| **2.2 Password Reset** | Account recovery by email | [Spec 004](../specs/004-password-reset/spec.md), built and tested locally; hand checks and review are open. Separate so that each pull request stays small. Depends on 2.1. |

---

### Phase 3 — Trading Groups Discovery & Profiles

**Objective.** MVP feature 1. Let users find trading groups and read objective, clearly sourced profile
information.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Discovery and profiles are an MVP feature. **[C]** Information objective and traceable to source; no endorsement via sort, badge or copy. **[C]** Owner-submitted information clearly distinguishable. |
| **Frontend** | **[P]** Group listing, search/filter, profile page, owner area; owner-submitted marker on profile content. **[U]** Filter dimensions (D-06); default ordering, which **[C]** must be neutral but whose value is unresolved (D-07). Disclaimer placements pending (D-09). |
| **Backend** | **[P]** `groups` module: list/search/read contracts as typed DTOs; ownership rules; owner-submitted info stored with its source marker; audited ownership changes; cache tags for public reads. |
| **Database** | **[P]** Group, ownership and owner-submitted-info tables with row-level access rules; search indexes. **[U]** Arabic/English search configuration needs prototyping (D-06). |
| **Dependencies** | 3.1 and 3.2: Phase 1. 3.3: Phases 1 and 2. |
| **Blocked by** | **[U]** D-06 how groups are created, how ownership is established, listing consent, filters and search. **[U]** D-07 neutral default sort and whether any aggregate is ever shown. **[U]** D-09 disclaimer wording and placement. **Risk R9:** ownership claim must not become identity verification; that needs explicit Product Lead approval before any design. |
| **Expected outcome** | Public group browsing and profiles in both languages with neutral ordering; owners can manage owner-submitted information, visibly marked; authorization and RLS tests green. |

**Candidate Specs**

| Spec | Capability | Depends on | Blocked by |
|---|---|---|---|
| **3.1 Group Directory** | Listing, search, filter, neutral ordering, pagination, empty/error states | Phase 1 | D-06, D-07. Also needs a source of group records (creation path undecided, D-06), so seed data alone may be needed for early review. |
| **3.2 Group Profile** | Public profile page, owner-submitted marker, placeholders for reviews and analyzer sections (not built here) | 3.1 | D-06, D-09 |
| **3.3 Group Ownership & Owner-Submitted Information** | Establishing ownership, owner edit area, source marker, audit | 3.2, Phase 2 | D-06, D-13, **R9 (Product Lead approval if identity checks are implied)** |

3.1 and 3.2 may merge if the Clarify step finds them inseparable. 3.3 is the riskiest and may be deferred
within the phase without blocking Phases 4 to 6 (reviews do not need owners).

---

### Phase 4 — Community Reviews

**Objective.** MVP feature 2, first half. Let signed-in users publish reviews of groups, shown with exactly one
honest label.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Every review carries exactly one of Verified / Not Verified. **[C]** Evidence is optional for publishing. **[C]** Review text is never silently rewritten, truncated or stripped; invalid input is rejected with a clear error. **[C]** Membership/payment never verifies. |
| **Frontend** | **[P]** Submission form with field-level server errors; review list and detail on the group profile; `VerificationLabel` that accepts only the two states. **[U]** Fields, limits, whether reviews carry ratings (D-07), own-review edit/withdraw, language display of user content (D-11). |
| **Backend** | **[P]** `reviews` module: validate, authorize, persist, publish; new reviews start **Not Verified**; cache invalidation after writes. **[P]** Verification state kept as two separate concepts: public label vs. internal workflow state. **[U]** Who may review, one review per user per group or many (D-05). |
| **Database** | **[P]** Review table with label constrained to the two values, default Not Verified; body stored exactly as submitted; RLS (**[C]** required on review data). **[U]** Uniqueness and delete behavior depend on D-05 and D-09. |
| **Dependencies** | Phase 2 (authenticated authors), Phase 3 (a group to review; at minimum 3.2). |
| **Blocked by** | **[U]** D-05 review rules · D-07 ratings and aggregates · D-11 UGC language handling · D-13 moderation roles. |
| **Expected outcome** | A signed-in user publishes a review in either language; it displays as Not Verified; text round-trips unchanged; invalid input is rejected; authorization/RLS tests green. At this point **no review can be Verified**; that arrives in Phase 5. |

**Candidate Specs**

| Spec | Capability | Blocked by |
|---|---|---|
| **4.1 Review Submission & Display** | Submit, publish, list and show reviews with the Not Verified label on group profiles | D-05, D-07, D-11 |
| **4.2 Own-Review Management** | Edit and withdraw one's own review, with defined effects | D-05 (including effect on a Verified label, which only matters once Phase 5 exists). **[U]** Existence of edit/withdraw is itself unconfirmed in the plan. |
| **4.3 Review Moderation** | A path to handle reviews that violate rules | D-05, D-13. **[U]** The plan says "moderation basics" and "moderation path defined" but defines no grounds or roles. Whether this is an MVP Spec is a Product Lead call; do not specify it until confirmed. |

---

### Phase 5 — Evidence & Verification

**Objective.** MVP feature 2, second half. Let reviewers attach optional evidence, have it reviewed by a
recorded decision, and earn the Verified label only through accepted evidence.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** A review becomes Verified only after its evidence is reviewed and accepted. **[C]** Each decision assesses authenticity, reliability and relevance and is recorded. **[C]** Labels describe evidence only. **[C]** No evidence feature ships before the evidence policy is documented and approved. **[C]** Private evidence never publicly accessible. |
| **Frontend** | **[P]** Upload UI, evidence status display, reviewer queue and decision screen. **[U]** Whether users see an "evidence under review" note (D-05). |
| **Backend** | **[P]** `evidence` module: server-side validation by verified type, size and content; private storage with generated identifiers; short-lived signed access after authorization; append-only decisions; label set only by recording an accepted decision. **[U]** Reviewer process and criteria, appeal/re-review (`TODO(VERIFICATION_PROCESS)`). |
| **Database** | **[P]** Evidence metadata, append-only decision records, DB-level guard so Verified cannot be set any other way, audit events; private storage policies. **[C]** RLS on evidence data. |
| **Dependencies** | Phase 4. **Hard gate:** approved evidence policy. |
| **Blocked by** | **[U]** **D-08 evidence policy** (allowed types, size limits, who views what, retention/deletion). **[U]** D-05 verification rules. **[U]** D-09 retention/legal. **[U]** D-13 reviewer role provisioning. |
| **Expected outcome** | A user attaches evidence privately; a reviewer records a decision; accepted evidence yields Verified, otherwise the review stays Not Verified; access-control tests prove nobody else can read the file. |

**Candidate Specs**

| Spec | Capability | Notes |
|---|---|---|
| **5.1 Evidence Submission & Private Storage** | Attach, validate, store privately, access rules, retention behavior | Entirely behind D-08. Cannot be specified in detail until the policy exists. |
| **5.2 Evidence Review & Verification Decisions** | Reviewer queue, recorded decisions, label transition, audit trail, concurrency handling | Depends on 5.1; blocked by D-05 and D-13. This Spec introduces the first Verified labels. |

---

### Phase 6 — Combined Analyzer

**Objective.** MVP feature 3. Show three independent analysis dimensions side by side, each with its own
methodology and full disclosures, and never merged.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Three dimensions: Group Analysis, Review Analysis, Trading Performance Analysis, each with its own methodology, data sources, limitations and interpretation. **[C]** No overall, composite or trust score in UI, API or stored data. **[C]** Performance shows source/provenance, period, sample size, methodology, result basis, verification status and limitations, as applicable. **[C]** Win Rate never alone; Risk/Reward, sample size and Drawdown shown with comparable visibility. **[C]** L1–L4, if used, describe provenance only. |
| **Frontend** | **[P]** Three separate panels; required disclosure block; performance metric set with no standalone Win Rate; explicit empty, low-sample and error states; text alternatives for any chart. |
| **Backend** | **[P]** Three analyzer modules that do not import each other; disclosure fields as required types; "insufficient data" instead of a number when disclosures cannot be supplied; no function that combines dimensions. **[U]** Compute strategy, on-read vs. precomputed (D-15). |
| **Database** | **[P]** Separate input and result tables per dimension with disclosure columns; provenance/source column; no score column and no combining view. **[U]** Shape depends on D-01. |
| **Dependencies** | Phase 3 (groups); Phase 4 (reviews, for Review Analysis). Phase 5 only for any input that depends on verified evidence. |
| **Blocked by** | **[U]** **D-01** evidence levels L1–L4 (adopt or not), methodologies for all three dimensions, and where performance data comes from. **[U]** D-15 compute strategy (needs data volumes). **Risk R10:** the plan deliberately does not define these methodologies and neither does this document. |
| **Expected outcome** | The analyzer view shows three independent, disclosed analyses; contract and schema-inspection tests prove no composite score exists anywhere. |

**Candidate Specs**

| Spec | Capability | Blocked by |
|---|---|---|
| **6.1 Analyzer Disclosure Framework & Side-by-Side View** | Required disclosure types, three-panel layout, insufficient-data states, no-composite enforcement, tests | Disclosure field list is **[C]**, so the contract can be specified. Per-dimension content is not. May be delivered together with the first dimension Spec if a vertical slice needs real data (decide in Clarify). |
| **6.2 Group Analysis** | Dimension 1 | D-01 (methodology and data not defined anywhere) |
| **6.3 Review Analysis** | Dimension 2 | D-01, D-07 (whether any aggregate of review data may be shown without becoming a de-facto score) |
| **6.4 Trading Performance Analysis** | Dimension 3, including Win Rate bundling and provenance | D-01 (central unresolved input is where performance data comes from; owner-submitted data must stay distinguishable), D-09 if performance wording needs legal review |

Each dimension is a separate Spec so each can be reviewed, tested and, if necessary, delayed independently.
Delaying one must not change the others' contracts.

---

### Phase 7 — Hardening & Launch Readiness

**Objective.** Make the MVP safe to release. This phase verifies and polishes; **security, authorization and
integrity tests are built in Phases 1–6**, not first introduced here.

| Area | Scope |
|---|---|
| **Main capabilities** | **[C]** Public pages take performance, accessibility and SEO into account. **[C]** Features reported complete only after verification. **[P]** Security review, abuse protection, audit-log review, backup/restore rehearsal, RTL polish. |
| **Frontend** | **[P]** Accessibility audit in both directions, performance budgets, SEO (metadata per locale, `hreflang`, sitemap, `noindex` for private pages; structured data only where truthful and never implying endorsement), RTL polish. Approved legal and disclaimer copy in place. |
| **Backend** | **[P]** Rate limiting for sign-in, review submission and uploads; security review; error-path and audit-logging review; dependency audit. **[U]** Tooling choices (D-14). |
| **Database** | **[P]** Index tuning with real query plans; RLS audit; backup and restore drill including evidence files in object storage. **[U]** RPO/RTO, retention (D-09). |
| **Dependencies** | Phases 1–6 complete (or the Product Lead explicitly scopes launch without a deferred Spec). |
| **Blocked by** | **[U]** D-09 legal and compliance · D-14 abuse/observability tooling · D-16 hosting and region. |
| **Expected outcome** | Launch-ready MVP: security review, accessibility audit and restore drill reports; approved legal copy; deployment target defined. |

**Candidate Specs**

| Spec | Capability | Blocked by |
|---|---|---|
| **7.1 Abuse Protection & Security Hardening** | Rate limiting, audit-log completeness, security review findings | D-14 |
| **7.2 Accessibility, Performance & SEO Pass** | Audit, budgets, metadata, RTL polish across all public routes | None beyond earlier phases |
| **7.3 Legal & Disclosure Content** | About, disclaimer and privacy pages, disclaimer placements | **D-09 (copy is the Product Lead's; do not draft policy)**. See cross-phase note below. |
| **7.4 Backup, Recovery & Release Readiness** | Backup and restore rehearsal, environments, deployment target | D-09, D-16 |

---

## 4. Cross-phase concerns

| Concern | Note |
|---|---|
| **Legal copy needed earlier than Phase 7** | Disclaimer placement (D-09) affects group profiles (Phase 3) and the analyzer (Phase 6). Spec 7.3 is placed last, but Specs 3.2 and 6.1 must reserve the placements and Clarify must ask whether legal copy is required before they can be reviewed. |
| **Audit logging** | Built where events originate (ownership changes in 3.3, decisions in 5.2), not retrofitted. Phase 7 only reviews it. |
| **Verified label visible only from Phase 5** | Between Phases 4 and 5 all reviews show Not Verified. Product Lead should confirm this interim state is acceptable if there is any public release before Phase 5 (**[U]**; the plan defines no staged release). |
| **Caching and per-user data** | Applies to Phases 2–6: no cached entry containing session or private data may be shared across users (**[C]**). Each plan includes two-user tests. |
| **Test runner** | Chosen in Phase 0/1 (D-10) and used from Phase 1 onward; tests accompany each Spec, not a later test phase. |

---

## 5. Blocking decisions by phase

IDs and owners are from `IMPLEMENTATION_PLAN.md` §6. None are decided here; decisions resolved elsewhere link to their record.

| Decision | Summary | Blocks |
|---|---|---|
| **D-00** | Approved Specs (see the G0 question in Phase 0) | Every phase, per Spec |
| D-01 | Evidence levels L1–L4; analyzer methodologies; performance data source | **Phase 6** (hard gate) |
| D-02 | Default locale, URL strategy, numeral system. **Resolved 2026-12-12**: Arabic default, language prefix in the path, Western digits ([Spec 001](../specs/001-bilingual-app-shell/spec.md)) | Phase 1 |
| D-03 | i18n solution (technical) | Phase 1 |
| D-04 | Auth methods and account flows. **Resolved 2026-12-24**: email and password with email confirmation and password reset; Google sign-in later ([Spec 003](../specs/003-account-sign-up-sign-in/spec.md)) | Phase 2 |
| D-04b | Supabase vs. alternative (technical). **Resolved 2026-12-12**: Supabase ([Spec 002 plan](../specs/002-platform-kernel-data-foundation/plan.md)) | Phase 1 |
| D-05 | Review and verification rules: who reviews, one-per-group, edit/withdraw, effect on Verified, "under review" visibility, appeal, reviewer process | Phases 4, 5 |
| D-06 | Group creation, ownership, listing consent, filters, Arabic search | Phase 3 |
| D-07 | Neutral default sort; ratings; any aggregate | Phases 3, 4, 6.3 |
| D-08 | Evidence policy | **Phase 5** (hard gate) |
| D-09 | Legal, disclaimer, privacy, retention, residency, backup RPO/RTO | Phase 7; parts of 3, 5, 6 |
| D-10 | Test runner, validation library (technical) | Phase 1 |
| D-11 | Language handling of user-generated content | Phase 4 |
| D-12 | Visual direction, Arabic fonts, accessibility target | Phase 1 |
| D-13 | Roles beyond owner/user and how they are provisioned. **Partly resolved 2026-12-24**: visitor and user only in Phase 2, admin added in Phase 3 ([Spec 003](../specs/003-account-sign-up-sign-in/spec.md)); the rest is open | Phases 2, 4, 5 |
| D-14 | Rate limiting, observability, malware scanning (technical) | Phase 7 (and Phase 1 logging) |
| D-15 | Analyzer compute strategy | Phase 6 |
| D-16 | Hosting target and region | Phases 1 (environment plan), 7 |

**Earliest unblocked work:** after Phase 0 decisions, Phase 1 and the public-browse Specs 3.1/3.2 (once D-06/D-07
are answered). **Longest-lead items:** D-08 (Phase 5) and D-01 (Phase 6). Both are Product Lead decisions with no
technical workaround, so they should be started early even though their phases come late.

---

## 6. What this document deliberately does not do

- Create Specs, Tasks, plans or any code.
- Resolve any `D-xx` decision, choose Supabase, an i18n library, a test runner, or a hosting target.
- Define analyzer methodologies, evidence criteria, review rules, roles, or legal wording.
- Introduce anything outside the three MVP features, including identity verification as groundwork.
- Modify the Constitution, the Roadmap or the Implementation Plan.

## 7. Next step

Product Lead review of this document, including the three flagged items: (1) the structural changes in §2.2,
(2) the G0 interpretation question in Phase 0, and (3) whether Spec 4.3 (moderation) belongs in the MVP.
After approval, Specs are created per Phase in order, starting with Phase 1, via `/speckit-specify` →
`/speckit-clarify`.
