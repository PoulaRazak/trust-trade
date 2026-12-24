# Feature Specification: Platform Kernel & Data Foundation

**Feature Branch**: `002-platform-kernel-data-foundation` (spec directory name; no feature branch was created, work is on `specify`)

**Created**: 2026-12-12

**Status**: Draft

**Phase**: 1 — Platform Foundation (Spec 1.2 in `docs/DEVELOPMENT_PHASES.md`)

**Input**: User description: "Create the Specs for all features in Phase 1: Platform Foundation, based on docs/DEVELOPMENT_PHASES.md. Follow the official Spec Kit workflow and project instructions. Respect the Constitution and existing project decisions." This is the second of the two Phase 1 Specs. The first is `001-bilingual-app-shell`.

## Context

Trust Trade has no application structure, no automated tests, no data store and no secret handling yet. Every
later feature (accounts, groups, reviews, evidence, analyzer) needs the same base: a way to verify changes
automatically, a structure that keeps business rules out of the interface, predictable errors and validation,
safe logging, safe secret handling, and a data store whose structure can be changed in a controlled way.

This is a **technical-enabler Spec**. It has no end-user feature. Its "users" are the maintainers building
Trust Trade, and its value to the Product Lead is that integrity rules (Constitution Principles III, IV, V, VII)
become enforceable from the first feature rather than retrofitted. It creates **no product data** (no groups,
reviews, users or analyzer data) and introduces **nothing outside the three MVP features**.

## Clarifications

### Session 2026-12-12

- Q: Should a log entry contain only explicitly approved fields, or any field except values recognised as sensitive? → A: Only explicitly approved fields. Any other field is dropped, and sensitive values are also redacted as a second layer.
- Q: When the data store can't be reached, which error kind should the visitor see? → A: A seventh kind, "temporarily unavailable", with a safe translated message suggesting a retry later and no technical detail. "Unexpected" is not used for outages.
- Q: Where does the shared review process run, so that a failing check can block a change? → A: GitHub. Pull requests run the checks automatically, and the `main` branch requires them to pass before a change can be merged.
- Q: Does the shared preview environment use one long-lived data store or a temporary store per proposed change? → A: One shared preview store, rebuilt from the change history and filled with synthetic data only. Per-change temporary stores are not required.
- Q: Is there a minimum period for which operational logs must be kept? → A: No retention period is set in this Spec. It is decided with the hosting target (D-16) and recorded as an open item.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every change is checked automatically before it is accepted (Priority: P1)

A maintainer makes a change and runs one defined set of checks: code-style checks, a full build including type
checking, and the automated tests. The result is a clear pass or fail, the same on any maintainer's machine and
in the shared review process. A change that fails cannot be accepted.

**Why this priority**: Constitution VII and the Development Workflow require these gates before every merge, and critical rules (verification states, no composite score, authorization) can only be protected if tests can run from the first feature.

**Independent Test**: Run the check set on the unmodified project and confirm it passes. Introduce a deliberate style error, a type error and a failing test one at a time and confirm each makes the check set fail with a message that names the problem.

**Acceptance Scenarios**:

1. **Given** a clean project, **When** the check set is run, **Then** style checks, build with type checking and automated tests all pass.
2. **Given** a change that breaks any one of the three, **When** the check set is run, **Then** it fails and identifies which check failed and where.
3. **Given** a pull request on GitHub, **When** it is submitted for review, **Then** the same checks run automatically and a failure blocks merging into `main`.
4. **Given** a maintainer on a fresh copy of the project, **When** they follow the documented setup, **Then** they can run all checks without undocumented steps.

---

### User Story 2 - Data structure changes are controlled, repeatable and safe (Priority: P1)

A maintainer can create a data store from nothing and bring it to the current structure by applying an ordered
history of reviewed changes. Applying the history to an empty store always gives the same result. Local
development, shared preview and production each have their own store and their own credentials, and no real
user data is ever present outside production. The foundation includes no product tables, only the ability to add
them safely.

**Why this priority**: The first product Spec that needs data (Phase 2 onward) cannot proceed without this, and changing data structure is the riskiest kind of change to improvise.

**Independent Test**: Build a store from empty by applying the full change history, then confirm it reaches the expected version. Do it twice and confirm identical results. Confirm each environment uses separate credentials.

**Acceptance Scenarios**:

1. **Given** an empty data store, **When** the full change history is applied, **Then** it reaches the current structure with no manual steps.
2. **Given** a store at an earlier version, **When** the newer changes are applied, **Then** only the new changes are applied and existing data is preserved.
3. **Given** the three environments, **When** their configuration is compared, **Then** each has distinct credentials and no non-production environment can reach production data.
4. **Given** a data change, **When** it is proposed, **Then** it is reviewed like any other change and applied in the same automated checks against a clean store.
5. **Given** a new data structure added by a later Spec, **When** it is created, **Then** it denies all access by default until access is explicitly granted (default-deny baseline).
6. **Given** development and test data, **When** it is examined, **Then** it contains no real personal data.

---

### User Story 3 - Secrets stay on the server (Priority: P1)

Passwords, keys and tokens used by the application are supplied through configuration kept outside the code,
are available only to server-side code, and never appear in code history, browser-delivered files, logs or error
messages. A missing required secret stops the application from starting with a clear message instead of failing
later in an unsafe way.

**Why this priority**: Constitution IV states secrets MUST stay on the server and MUST NOT be committed. One leak here is hard to undo, so the protection must exist before the first secret is introduced.

**Independent Test**: Search the repository history and the built browser-delivered output for known test secrets and confirm none appear. Start the application without a required setting and confirm it refuses with a clear message that does not print any secret.

**Acceptance Scenarios**:

1. **Given** a required setting is missing, **When** the application starts, **Then** it stops with a message naming the missing setting and revealing no secret values.
2. **Given** a test secret configured on the server, **When** the browser-delivered output is inspected, **Then** the secret does not appear.
3. **Given** configuration files that hold real values, **When** a change is prepared, **Then** they are excluded from what can be committed.
4. **Given** an attempt to expose a server-only value to browser code, **When** the checks run, **Then** the build or checks fail.

---

### User Story 4 - Business rules are separated from the interface, and errors are predictable (Priority: P2)

The code is organized so that presentation, business logic, data access and infrastructure are separate layers
with one-way dependencies. Each area of the product talks to others only through explicit, typed contracts whose
inputs are validated. Failures are reported with a defined set of error kinds, shown to users as safe
translated messages, and never lost silently or leaked as technical detail.

**Why this priority**: Principle V puts all integrity rules in one enforceable place. It can be adopted cheaply now and expensively later, but it delivers less visible value on its own than P1.

**Independent Test**: Run the shared validation and error capabilities through their own automated tests, then attempt a forbidden dependency (interface code reaching directly into data access) and confirm the checks fail. Trigger each error kind and confirm a safe, translated user message with no technical detail.

**Acceptance Scenarios**:

1. **Given** the project structure, **When** interface code tries to use data-access code directly, **Then** the automated checks fail.
2. **Given** a boundary between two areas, **When** invalid input is supplied, **Then** it is rejected with a defined error kind and a clear message, and the input is not altered to make it valid.
3. **Given** each defined error kind (invalid input, not signed in, not allowed, not found, conflict, temporarily unavailable, unexpected), **When** it occurs, **Then** the user sees a safe translated message and no stack trace, query text or provider detail.
4. **Given** any failure, **When** it occurs, **Then** it is either shown to the user or recorded, and never silently dropped.
5. **Given** server-only business code, **When** browser code attempts to include it, **Then** the build fails.

---

### User Story 5 - Operational events are logged safely (Priority: P3)

The application records structured events that can be traced to a single request, so problems can be
investigated. Security-relevant events (failed sign-in attempts, access denials) can be recorded in a way later
Specs can build on. The log never contains review text, evidence contents, tokens or credentials.

**Why this priority**: Needed before real traffic and before security events exist, but nothing in this Spec depends on it for user-visible behavior.

**Independent Test**: Trigger a request that logs, then confirm the entry contains a request identifier and an event description. Feed sensitive sample values (a token, a sample review text) through the logger and confirm they never appear in output.

**Acceptance Scenarios**:

1. **Given** a request, **When** it is processed, **Then** every log entry for it carries the same request identifier.
2. **Given** a log entry carrying a field that is not on the approved list, **When** it would be logged, **Then** the field is dropped. **Given** an approved field whose value is recognised as sensitive (credential, token, review text, evidence content), **When** it would be logged, **Then** the value is redacted.
3. **Given** an error, **When** it is logged, **Then** the log contains the error kind and context but no sensitive values.

---

### Edge Cases

- The data store is unreachable at startup or mid-request: users see the safe "temporarily unavailable" message with a retry suggestion, an operator-facing event is logged, and no partial change is committed.
- A data change fails halfway: the store is not left in a half-changed state, and the failure identifies the change.
- Two maintainers add data changes at the same time and the order conflicts: the conflict is detected before acceptance, not at production.
- A data change is applied twice: it is applied once, and a repeat is a harmless no-op.
- A secret is accidentally placed in a browser-exposed setting: the check fails the change.
- Logging fails: the user request is not failed or exposed because of it, and the failure is surfaced in a way operators can see.
- The checks pass on one machine and fail on another: the documented setup is incomplete and must be corrected.
- A maintainer tries to add a product data structure, such as a score or identity-verification field, in this foundation: out of scope and rejected in review (Principles II, III, VIII).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The project MUST provide one defined set of automated checks covering code style, a full build with type checking, and automated tests, runnable the same way by any maintainer.
- **FR-002**: The same checks MUST run automatically on every pull request proposed on GitHub, and the `main` branch MUST require them to pass before a change can be merged.
- **FR-003**: The project MUST provide setup instructions that let a new maintainer run all checks from a fresh copy without undocumented steps.
- **FR-004**: The project MUST provide a way to run automated tests, with at least the foundation's own shared capabilities (validation, errors, logging, secret handling) covered by tests.
- **FR-005**: The project MUST provide a persistent data store whose structure is changed only through an ordered, reviewed, versioned history of changes kept with the code.
- **FR-006**: Applying the full change history to an empty store MUST produce the current structure with no manual steps, and the same result every time.
- **FR-007**: A failed data change MUST NOT leave the store partly changed, and a change already applied MUST NOT be applied twice.
- **FR-008**: Data changes MUST be checked automatically against a clean store as part of the same checks as other changes.
- **FR-009**: Local development, preview and production MUST each use a separate store and separate credentials, and non-production environments MUST NOT hold or reach production data. The preview environment MUST use one shared store, rebuilt from the change history and containing synthetic data only.
- **FR-010**: Development and test data MUST contain no real personal data.
- **FR-011**: New data structures MUST deny all access by default until access is explicitly granted. (This is a baseline rule; per-table access rules belong to later Specs. It satisfies the least-privilege direction of Principle IV without selecting a technology.)
- **FR-012**: The foundation MUST NOT create any product data structure (groups, reviews, evidence, users, analyzer data) and MUST NOT contain any score, composite or identity-verification data structure.
- **FR-013**: Secrets MUST be supplied by configuration outside the code, be available only to server-side code, and MUST NOT appear in committed code, browser-delivered output, logs or error responses.
- **FR-014**: The application MUST refuse to start when a required setting is missing, naming the setting and never printing secret values.
- **FR-015**: Files that hold real configuration values MUST be excluded from being committed, and an automated check MUST fail if a server-only value is exposed to browser code.
- **FR-016**: The project MUST be organized in four separate layers (presentation, application/business logic, data access, infrastructure) with dependencies running one way, and business rules MUST NOT live in interface components.
- **FR-017**: Layer and boundary rules MUST be checked automatically, so a forbidden dependency fails the checks.
- **FR-018**: Areas of the product MUST communicate only through explicit typed contracts whose inputs are validated on the server.
- **FR-019**: Invalid input MUST be rejected with a clear error and MUST NOT be silently altered, truncated or stripped.
- **FR-020**: The foundation MUST define a fixed set of error kinds (invalid input, not signed in, not allowed, not found, conflict, temporarily unavailable, unexpected) used by all later areas, each mapping to a safe, translated user message.
- **FR-021**: Errors shown to users MUST NOT include stack traces, query text, provider messages or internal identifiers. No failure may be silently dropped.
- **FR-022**: The application MUST write structured log entries carrying a per-request identifier.
- **FR-023**: Logs MUST NOT contain credentials, tokens, review text or evidence contents. A log entry MUST contain only explicitly approved fields, and any other field MUST be dropped. Sensitive values within approved fields MUST also be redacted. Adding a loggable field MUST be a reviewed change.
- **FR-024**: The foundation MUST allow later Specs to record security-relevant events (failed sign-in, access denial, evidence access) without changing the logging approach.
- **FR-025**: The structure MUST allow a rule to be added later that analyzer modules may not depend on each other (Principle III). No analyzer module is created here.
- **FR-026**: Nothing in the foundation may introduce a feature, data or "groundwork" for anything outside the three MVP features.

### Key Entities

- **Change History**: The ordered, versioned record of data-structure changes. It determines the store's current version and can be replayed on an empty store.
- **Environment**: A separate place the application runs (local, preview, production), each with its own store and credentials.
- **Error Kind**: One of the seven defined categories of failure, each with a safe user-facing meaning. "Temporarily unavailable" covers an unreachable data store or other short-lived outage.
- **Log Entry**: A structured event with a request identifier and a description. It contains only approved fields and never contains sensitive values.

No product entities (users, groups, reviews, evidence, analyzer results) are created by this Spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new maintainer can go from a fresh copy to a passing full check run by following the setup instructions alone, in under 30 minutes.
- **SC-002**: 100% of deliberate violations in a verification set (style error, type error, failing test, forbidden layer dependency, server-only value exposed to browser code) make the checks fail with a message naming the problem.
- **SC-003**: Applying the full data change history to an empty store reaches the current structure in 100% of 10 repeated runs, with identical results.
- **SC-004**: 0 secrets are found in committed history or browser-delivered output by an automated scan of the foundation.
- **SC-005**: 100% of the seven defined error kinds, when triggered, show a safe translated user message and 0 technical details.
- **SC-006**: 0 sensitive sample values (token, credential, review text, evidence content) appear in log output in a test that deliberately sends them through logging.
- **SC-007**: 0 product data structures and 0 score-like or identity-verification structures exist after the foundation is delivered, confirmed by an automated inspection of the data structure.
- **SC-008**: The full automated check set completes in under 10 minutes so it is used on every change.

## Assumptions

- **No product decisions are invented here.** This Spec has no unresolved product questions. The technology choices it depends on (data store platform, test and validation tooling, logging approach, hosting target) are **plan-level decisions** that remain open (D-04b, D-10, D-14, D-16) and are intentionally absent from this Spec.
- The data store is a relational, persistent store with strong integrity, in line with the draft plan's direction. The specific platform is not decided here. If the Supabase decision (D-04b) goes the other way, the requirements above remain valid.
- Hosting is not chosen. The Spec requires separate environments and credentials but does not define where they run or any deployment pipeline beyond the shared checks. Hosting target and region (D-16) and backup/recovery requirements (D-09) are out of scope here. Log retention period and log access are also out of scope and are decided with the hosting target (D-16).
- Row-level or table-level access rules for specific tables are defined by the Specs that create those tables. This Spec only guarantees the default-deny baseline.
- Authentication, user accounts and roles are out of scope (Phase 2). Rate limiting, malware scanning and security-event tooling choices (D-14) are Phase 7 or later. Only the ability to record such events is required now.
- The "users" of this Spec are maintainers. Its measurable outcomes concern the reliability of development and review, not visitor behavior.
- The first two Specs of Phase 1 can be developed in parallel. This Spec supplies the quality checks that Spec 001 also relies on.
- Spec 001 (the bilingual shell) is the first consumer of the error kinds: it supplies the translated states and the safe error messages.
