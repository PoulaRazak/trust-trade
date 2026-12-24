# Trust Trade — Project Roadmap

| | |
|---|---|
| **Status** | DRAFT — for owner review |
| **Governed by** | Trust Trade Constitution v2.0.1 |
| **Detail** | Technical depth lives in [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md); this document is the summary view |
| **Legend** | **Proposed** = not yet approved or installed. Nothing marked Proposed exists in the repository today. |

---

## 1. Project Overview

**Trust Trade** is an independent platform for reviews and analytics of trading groups. It helps users
understand how transparent a group is, what the community has experienced, and what performance information
is available. It is **not** a broker, signal provider or advisor, and it never recommends a group.

**MVP scope — three capabilities:**

| # | Capability | What it provides |
|---|---|---|
| 1 | **Trading Groups Discovery & Profiles** | Find groups and view objective profile information |
| 2 | **Community Reviews** | User reviews, each labeled **Verified** or **Not Verified** based on reviewed evidence |
| 3 | **Combined Analyzer** | Three independent analysis dimensions shown side by side, with full disclosures |

---

## 2. Architecture Overview

All architecture below is **proposed** and subject to approval. The system is a **modular monolith**: one
Next.js application with clearly separated layers, not a set of separate services.

### A. System Architecture

```mermaid
flowchart LR
  U["User / Browser<br/>(Arabic · English, RTL/LTR)"]

  subgraph APP["Trust Trade application — Next.js App Router (configured)"]
    FE["Frontend<br/>Pages and UI<br/>no business rules"]
    BE["Backend / Application Layer<br/>business logic · validation<br/>authentication · authorization"]
  end

  subgraph INFRA["Infrastructure — proposed"]
    DB[("PostgreSQL<br/>Row Level Security")]
    AUTH["Authentication Provider"]
    FS[("Private File Storage<br/>evidence — subject to<br/>approved evidence policy")]
  end

  SUP["Supabase<br/>PROPOSED option for the<br/>database, auth and storage<br/>(not adopted or installed)"]

  U -- "requests" --> FE
  FE -- "calls typed contracts" --> BE
  BE -- "reads / writes" --> DB
  BE -- "sign-in, sessions" --> AUTH
  BE -- "validated uploads,<br/>short-lived access" --> FS
  BE -- "results" --> FE
  FE -- "rendered pages" --> U

  SUP -.-> DB
  SUP -.-> AUTH
  SUP -.-> FS
```

**How to read it**
- The browser talks only to the frontend. The frontend never touches data directly.
- Every protected read or write goes through the backend layer, which enforces authentication,
  authorization and validation on the server.
- Evidence files sit in private storage and are never publicly reachable.
- Supabase is one proposed way to provide the three infrastructure boxes. The choice is pending.

### B. Feature Architecture

```mermaid
flowchart TB
  subgraph F1["1. Groups Discovery & Profiles"]
    G["Groups<br/>listing · profiles · owner info"]
  end

  subgraph F2["2. Community Reviews"]
    R["Reviews<br/>submit · publish · label"]
    E["Evidence<br/>optional · reviewed · decision recorded"]
  end

  subgraph F3["3. Combined Analyzer — three independent dimensions"]
    A1["Group Analysis"]
    A2["Review Analysis"]
    A3["Trading Performance Analysis"]
  end

  V["Analyzer view<br/>shows the three side by side<br/>no composite score · no trust score"]

  G --> R
  R --> E
  G --> A1
  R --> A2
  G --> A3
  A1 --> V
  A2 --> V
  A3 --> V
```

**Key points**
- Each analyzer dimension has its own methodology, data, limitations and interpretation.
- The view only places the dimensions side by side. It never merges, weights or reduces them to one number.
- Reviews carry exactly one label, **Verified** or **Not Verified**. A label describes a review's evidence only,
  never the quality of a group.
- Where performance information appears, its source, period, sample size, methodology, result basis,
  verification status and limitations are disclosed. Win Rate never appears alone.

---

## 3. Development Roadmap

Phases run in order. Each delivers a complete, tested slice across all three layers.

| Phase | Main Objective | Frontend | Backend | Database | Completion Outcome |
|---|---|---|---|---|---|
| **1. Project Foundation** | Make the project ready for feature work | Bilingual (Arabic/English) RTL/LTR shell; base UI building blocks | Module structure; shared validation, errors and logging; authentication wired in | Database set up; migration process; baseline security rules | Empty but working app in both languages; lint, build and tests running |
| **2. Trading Groups Discovery & Profiles** | Let users find groups and view profiles | Group listing, search/filter, profile pages; sign-in flows | Group data and ownership rules; owner-submitted information kept distinct | Users, groups and ownership data with access rules | Public group browsing in both languages, neutral ordering |
| **3. Community Reviews** | Let users review groups, with honest labels | Review form and list; Verified / Not Verified labels; evidence upload and reviewer screens | Review rules; evidence handling; recorded verification decisions | Reviews, evidence and decision records; private evidence storage rules | Reviews published; a review is Verified only after accepted evidence |
| **4. Combined Analyzer** | Show three independent analyses with disclosures | Three separate panels with required disclosures; honest empty and low-data states | Three independent analysis modules | Analysis inputs and results, one set per dimension | Analyzer live; no combined score anywhere |
| **5. Security, Testing & Launch Preparation** | Make the MVP safe to release | Accessibility, performance and SEO pass; RTL polish | Security review; abuse protection; audit logging | Backup and restore rehearsal; access-rule audit | Launch-ready MVP |

**Dependencies in brief:** Reviews need Groups. Evidence needs Reviews, and **no evidence feature ships until the
evidence policy is approved**. The Analyzer needs Groups and Reviews, plus approved methodologies and a
defined performance data source.

---

## 4. Development Approach

| Practice | What it means |
|---|---|
| **Vertical slices** | Each feature is built across frontend, backend and database together, never layer by layer |
| **Spec-driven** | A feature is specified, clarified, planned and broken into tasks before any code, and approved first |
| **Incremental delivery** | One meaningful slice is finished and tested before the next begins |
| **Security and integrity throughout** | Authorization, validation, verification rules and no-composite-score checks are built and tested in every slice, not added at the end |

```mermaid
flowchart LR
  S["Specification"] --> C["Clarification"] --> P["Technical Planning"] --> T["Tasks"] --> I["Implementation"] --> X["Testing"] --> R["Review"]
  R -. "next slice" .-> S
```

---

## 5. Technology Overview

Status was checked against `package.json`, `next.config.ts` and the repository on this date.

| Layer | Technology | Purpose | Status |
|---|---|---|---|
| Framework | Next.js 16.5.1, App Router | Frontend and server-side application | **Installed and configured** |
| UI runtime | React 19.3.1 | Component rendering | **Installed and configured** |
| Language | TypeScript (strict) | Type safety | **Installed and configured** |
| Styling | Tailwind CSS 4.3.3 via `@tailwindcss/turbopack` | Styling, with logical properties for RTL | **Installed and configured** |
| Bundler / caching | Turbopack; `cacheComponents` and `partialPrefetching` enabled | Build and rendering performance | **Configured** |
| Code quality | ESLint 10 with `eslint-config-next`; npm | Linting and package management | **Installed and configured** |
| Database | PostgreSQL | Relational data with strong integrity | **Proposed** |
| Backend platform | Supabase (database, auth, storage, Row Level Security) | Managed infrastructure | **Proposed**, not adopted or installed |
| Authentication | Auth provider and methods | Sign-in and sessions | **Proposed**, pending decision |
| File storage | Private object storage | Evidence files | **Proposed**; blocked on approved evidence policy |
| Localization | i18n / RTL solution | Arabic and English | **Decision pending**; not installed |
| Testing | Test runner and end-to-end tooling | Automated verification | **Decision pending**; not installed |
| Hosting | Deployment target and region | Running the product | **Decision pending**; no deployment config exists |

---

## 6. Key Principles & Constraints

From Constitution v2.0.1. These are boundaries on every phase.

1. **No Composite Score or Trust Score.** The three analyzer dimensions stay independent in the UI, API and stored data.
2. **No recommendations or profitability promises.** No copy, ranking, badge or default sort may endorse a group.
3. **Verified and Not Verified stay distinct.** Membership, subscription or payment never verifies a review automatically.
4. **Owner-submitted information is always distinguishable** from independently supported information.
5. **Arabic and English, with genuine RTL/LTR support**, from the first feature. Layouts are not just mirrored.
6. **Identity Verification and other out-of-MVP features need explicit approval**, even as groundwork. Out of MVP: experts and mentorship, independent trader profiles, trading signals, marketplace, trading recommendations.
7. **Security by default.** Authorization on the server, private evidence never public, user review text never silently rewritten.

---

## 7. Current Status & Next Steps

### Current status (repository inspection)

| Area | Status |
|---|---|
| Project foundation | Fresh Next.js scaffold. `app/` still holds the default starter page and layout. No product code, modules, tests, database, authentication or deployment configuration exists. |
| Constitution | v2.0.1 ratified |
| Product specifications | **None exist yet for the MVP features.** Two foundation specs exist, both marked Draft: [001](../specs/001-bilingual-app-shell/spec.md) and [002](../specs/002-platform-kernel-data-foundation/spec.md). |
| Planning documents | `docs/IMPLEMENTATION_PLAN.md` is drafted, awaiting owner approval |
| Implementation | **Not started** |

### Immediate next steps

1. **Review and approve** this roadmap and `IMPLEMENTATION_PLAN.md`.
2. **Write and approve a specification** for each of the three MVP features (`/speckit-specify`, then `/speckit-clarify`).
3. **Resolve the blocking product decisions**, listed in `IMPLEMENTATION_PLAN.md` §6. The main ones are the review and verification rules, the evidence policy, analyzer methodologies and data sources, the default locale, and legal wording.
4. **Confirm the proposed technology** (Supabase or alternative, i18n solution, test runner) through documented decisions in the first plan that needs each.
5. **Start Phase 1** only after steps 1 to 4 are complete.
