<!--
Sync Impact Report
==================
Latest amendment: 2.0.0 → 2.0.1 (PATCH, clarifications only; no principles added or removed)
  - II. Evidence & Verification Integrity: The verification types are kept separate only where
    they are implemented. Not all three are required. Identity verification is not part of the
    MVP and needs Product Lead approval before any groundwork.
  - IV. Security & Privacy: "validated and sanitized" now reads as server-side validation plus
    safe handling for each context (output encoding, parameterized queries, server-side file
    checks). User content, including review text, is never rewritten destructively.

Previous amendment: 1.0.0 → 2.0.0
Bump rationale: MAJOR. The Product Lead's principles replace the earlier draft, which guessed the
domain from the project name. Several v1.0.0 principles were redefined or removed. One example is
the money-handling rule, which assumed a trading or payments product.

Principles (v1.0.0 → v2.0.0):
  - I. Read the Installed Framework Docs First → moved to "Technology & Platform Constraints"
  - II. Server-First Rendering & Explicit Caching → folded into V (Architecture) + Tech Constraints
  - III. Strict Type Safety & Validated Boundaries → folded into V (Architecture) + VII (Quality)
  - IV. Trust & Security by Default → IV. Security & Privacy (redefined; money rules removed)
  - V. Tested, Accessible, Simple → split into VI (Localization & Accessibility) + VII (Quality)
  - Added: I. Product Integrity
  - Added: II. Evidence & Verification Integrity
  - Added: III. Analytical Independence
  - Added: V. Modular, Maintainable Architecture
  - Added: VI. Bilingual (Arabic/English) & Accessible by Default
  - Added: VIII. MVP Scope Protection
  - Added: IX. Spec-Driven Development

Added sections: Technology & Platform Constraints (rewritten to separate configured technology
from proposed technology). Development Workflow & Quality Gates (rewritten).
Removed sections: none (all template sections retained).

Follow-up TODOs (unresolved product decisions; deliberately not invented here):
  - TODO(EVIDENCE_LEVELS): Define L1–L4 criteria, or decide not to use them.
  - TODO(VERIFICATION_PROCESS): Decide who reviews evidence, the review criteria, and the appeal
    or re-review flow.
  - TODO(EVIDENCE_POLICY): Decide allowed upload types, size limits, who may view private
    evidence, and evidence retention and deletion.
  - TODO(LEGAL_COMPLIANCE): Decide disclaimer wording, data retention, privacy policy, and any
    jurisdiction-specific obligations.
  - TODO(STACK_SETUP): Supabase, an i18n solution and a test runner are not installed yet. Each
    is to be chosen and justified in the first feature plan that needs it.
  - TODO(DEFAULT_LOCALE): Decide the default locale and the locale URL strategy.
-->

# Trust Trade Constitution

## Core Principles

### I. Product Integrity (NON-NEGOTIABLE)

Trust Trade is an independent platform for reviews and analytics of trading groups. It helps
users understand how transparent a trading group is, what the community has experienced, and
what trading performance information is available.

- Trust Trade MUST NOT act as, or be presented as, a broker, a signal provider, an investment
  advisor, or a service that recommends trading groups.
- No copy, label, ranking, badge, sort default or visual emphasis may recommend a group,
  endorse a group, or promise or imply profitability.
- Information MUST be presented objectively. Claims MUST be traceable to their source.
- New documentation, UI and code MUST use the product name "Trust Trade" only. The former name
  MUST NOT appear.

**Rationale**: Users rely on Trust Trade for independent, objective information. Any
implication of advice or endorsement would undermine that independence.

### II. Evidence & Verification Integrity (NON-NEGOTIABLE)

- Every review MUST carry exactly one of two labels: **Verified** or **Not Verified**.
- Evidence is optional for publishing a review. A review becomes Verified only after its
  evidence has been reviewed and accepted. Otherwise it stays Not Verified.
- A user's relationship with a group, such as membership, a subscription or a payment, MUST NOT
  verify their experience automatically.
- Account verification, identity verification and experience verification are separate
  concepts. Wherever one is implemented, it MUST have its own data, its own state and its own
  label. None may imply another.
- This separation does not require all three to be implemented. Identity verification is NOT
  an MVP requirement. Infrastructure, data models or scope for identity verification MUST NOT be
  introduced, including as groundwork, without explicit Product Lead approval.
- An evidence decision MUST assess authenticity, reliability and relevance, and the decision
  MUST be recorded.
- Verification labels describe a review's evidence only. They MUST NOT imply that a group is
  trustworthy, safe or profitable.

**Rationale**: Verification is valuable only if it means exactly one thing and cannot be
mistaken for an endorsement.

### III. Analytical Independence (NON-NEGOTIABLE)

- The Combined Analyzer has three independent dimensions: **Group Analysis**, **Review
  Analysis** and **Trading Performance Analysis**. Each MUST keep its own methodology, data
  sources, limitations and interpretation.
- The dimensions MUST NOT be merged into an overall, composite or trust score, whether in the
  UI, the API or stored data.
- Wherever performance information is shown, it MUST disclose each of the following that
  applies:
  - data source and provenance
  - measurement period
  - sample size
  - calculation methodology
  - result basis
  - verification status
  - known limitations
- Win Rate MUST NOT appear alone. Risk/Reward ratio, sample size and Drawdown MUST appear next
  to it with comparable visibility.
- If evidence levels (L1–L4) are used, they describe data provenance and how rigorously the data
  was verified. They MUST NOT represent a group's quality, safety or profitability.
- Information submitted by a group owner MUST be stored and displayed so it is clearly
  distinguishable from independently supported evidence.

**Rationale**: Combining scores or quoting metrics without context hides uncertainty and
misleads users. Independent, disclosed dimensions keep the analysis honest.

### IV. Security & Privacy (NON-NEGOTIABLE)

- Authentication and authorization MUST be enforced on the server, for every read and write of
  protected data. Hiding a UI element is not access control.
- Once Supabase is adopted, Row Level Security MUST be enabled on every table that holds user,
  review or evidence data. Policies MUST follow least privilege.
- Service-role credentials and other secrets MUST stay on the server only. They MUST NOT be
  exposed through the `NEXT_PUBLIC_` prefix, client bundles, logs or error responses, and MUST
  NOT be committed.
- All untrusted input MUST be validated on the server before it is used or stored. This
  includes form fields, review text, URLs, query parameters and uploaded files.
- Input MUST be handled safely for the context it is used in. This means encoding output for
  the context it is rendered in (HTML, attributes, URLs), using parameterized queries, and
  validating files on the server by verified type, size and content rather than by client
  claims or file extension.
- User-submitted content, especially review text, MUST NOT be silently rewritten, truncated or
  stripped to make it safe. Content that fails validation MUST be rejected with a clear error.
  Safety comes from validation and safe output handling, not from changing what the user wrote.
- Private evidence and personal user information MUST NOT be publicly accessible. File uploads
  and evidence access MUST follow a documented policy covering allowed types, size limits,
  storage access controls and who may view each item. A feature that handles evidence MUST NOT
  ship until that policy exists.

**Rationale**: Reviewers who share evidence take a personal risk. Protecting their data is a
precondition of trust.

### V. Modular, Maintainable Architecture

- The MVP MUST be a modular monolith, unless a documented technical reason justifies another
  approach.
- Code MUST separate four layers: presentation, application/business logic, data access and
  infrastructure. Business rules MUST NOT live in UI components.
- Module boundaries MUST use explicit, typed contracts. Inputs MUST be validated, and errors
  MUST be handled predictably, with no silent failures and no leaked internals.
- Every architectural decision MUST be documented and justified in the feature's plan or in a
  decision record.
- A new service, dependency or abstraction MUST NOT be introduced without a stated requirement
  it serves. Unnecessary duplication and premature complexity MUST be avoided.

**Rationale**: A small team needs a codebase that is easy to reason about and change. Clear
layers keep the integrity rules in Principles I–III enforceable in one place.

### VI. Bilingual (Arabic/English) & Accessible by Default

- Arabic and English MUST both be fully supported from the first feature onward. Neither
  language is an afterthought.
- Layouts MUST work correctly in both right-to-left and left-to-right directions. Use logical
  CSS properties and direction-aware components, and do not simply mirror layouts.
- User-facing strings MUST NOT be hardcoded. They MUST come from locale resources.
- Dates, numbers, percentages and currency MUST be formatted for the active locale.
- UI MUST provide semantic markup, accessible navigation, full keyboard operation, visible focus
  and readable contrast in both directions.

**Rationale**: The audience is bilingual. Adding RTL support or localization later is
expensive and error-prone.

### VII. Quality & Verified Completion

- Every feature MUST have testable acceptance criteria in its specification.
- Critical business rules MUST have automated tests. These include verification states,
  analyzer disclosures, the rule that dimensions are never merged, and authorization
  boundaries, including RLS policies.
- The mix of unit, integration and end-to-end tests MUST match the feature's risk, and each
  plan MUST state that mix.
- Every data-driven view MUST handle loading, empty, success and error states.
- Public pages MUST take performance, accessibility and SEO into account.
- A feature MUST NOT be reported as complete until its expected behavior has been verified,
  either by running tests or by checking the behavior directly.

**Rationale**: Integrity rules that are not tested will erode. Claiming completion without
verification hides defects.

### VIII. MVP Scope Protection

- The MVP consists of three features:
  1. Trading Groups Discovery & Profiles
  2. Community Reviews
  3. Combined Analyzer
- The following are outside the MVP:
  - experts and mentorship
  - independent trader profiles
  - trading signals
  - marketplace functionality
  - trading recommendations
  - any unified Trust Score or composite score
- An item outside the MVP MUST NOT enter specs, plans, tasks or code, whether directly or as
  "groundwork". This changes only through a documented scope change that the Product Lead has
  approved.

**Rationale**: Silent scope creep delays the MVP and can bring in features, such as
recommendations, that conflict with Principle I.

### IX. Spec-Driven Development

- Every feature MUST follow this sequence: Constitution → Specify → Clarify → Plan → Tasks →
  Implement.
- Implementation MUST NOT begin until the feature's specification has been reviewed and
  approved.
- Every plan MUST pass a Constitution Check. Every task MUST trace to an approved requirement.
- Scope changes MUST be documented. A conflict between a requirement and a technical constraint
  MUST be raised before implementation starts.
- Missing product decisions MUST NOT be invented. Mark them `[NEEDS CLARIFICATION]` and
  escalate them to the Product Lead.

**Rationale**: Product decisions belong to the Product Lead. This workflow keeps technical work
aligned with approved intent.

## Technology & Platform Constraints

**Configured now** (verified in the repository):

- Next.js 16.5 with the App Router (`app/`), React 19.3, and TypeScript in `strict` mode with
  the `@/*` alias.
- Tailwind CSS 4 through `@tailwindcss/turbopack`. Turbopack is the bundler. `cacheComponents`
  and `partialPrefetching` are enabled.
- ESLint with `eslint-config-next`. npm is the package manager, and `package-lock.json` is the
  lockfile of record.

**Proposed, not yet implemented**: Supabase (database, authentication, storage and RLS), an
i18n/RTL solution, and a test runner. Each MUST be introduced and justified by the first
approved plan that needs it. None may be treated as already available before then.

**Framework rules**:

- This Next.js version differs from older releases. Before writing code that uses a Next.js
  API, contributors MUST read the matching guide in `node_modules/next/dist/docs/`, and MUST
  follow its deprecation notices. The instructions in `AGENTS.md` remain binding.
- Components MUST be Server Components by default. Use `"use client"` only where interactivity
  requires it.
- Per-user or private data MUST NOT be cached in a way that can be served to another user.

## Development Workflow & Quality Gates

- Work MUST happen on feature branches, not directly on `main`.
- Each plan's Constitution Check MUST cover Principles I–IX explicitly. Any justified deviation
  MUST be recorded in Complexity Tracking.
- Before merging, all of the following MUST pass:
  1. `npm run lint` passes.
  2. `npm run build` succeeds, including the type check.
  3. Automated tests pass, once a test runner has been adopted.
  4. Review confirms compliance with this constitution. Changes to verification labels,
     analyzer output, authorization or evidence handling require extra scrutiny.
- Commit `AGENTS.md` updates written by `next dev` together with the related work.

## Governance

- This constitution takes precedence over all other project practices. When guidance
  conflicts with it, the constitution prevails until it is amended.
- **Amendments**: Propose amendments through `/speckit-constitution`, with a reason and an
  impact assessment for existing specs, plans and code. Amendments take effect only after the
  Product Lead approves them.
- **Versioning**: Semantic versioning applies.
  - MAJOR: a principle is removed or redefined.
  - MINOR: a principle or section is added, or guidance is materially expanded.
  - PATCH: clarifications and wording fixes.
- **Compliance**: Every plan, task list and code review MUST verify compliance. An
  unjustified violation blocks the merge.
- This constitution does not set legal, regulatory, data-retention or compliance policy. Those
  decisions are pending with the Product Lead and MUST NOT be assumed.
- `AGENTS.md` provides runtime development guidance for agents.

**Version**: 2.0.1 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
