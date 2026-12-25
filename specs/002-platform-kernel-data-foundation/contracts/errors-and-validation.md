# Contract: Errors and Validation

**Spec**: FR-018 to FR-021, SC-005 | **Owner**: `platform/errors/`, `platform/validation/`, `platform/boundary/`

## Errors

```text
type ErrorKind = "invalid_input" | "not_signed_in" | "not_allowed" | "not_found"
               | "conflict" | "temporarily_unavailable" | "unexpected"

class AppError { kind: ErrorKind; fieldErrors?: Record<string, FieldCode>; cause?: unknown }
  // cause is internal: never serialised, never shown

type Result<T> = { ok: true, data: T } | { ok: false, error: PublicError }
type PublicError = { kind: ErrorKind; fieldErrors?: Record<string, FieldCode> }   // safe to send to the browser
type FieldCode = "required" | "too_short" | "too_long" | "invalid_format" | "invalid_option"
               | "reserved" | "already_used"   // set by a use case, never by a schema (Spec 003)

statusFor(kind): number                 // table in data-model.md Error Kind.HttpStatus
messageKeyFor(kind): string             // table in data-model.md Error Kind.MessageKey
fieldKeyFor(code): string               // "forms.validation.<camelCase code>"
toAppError(value: unknown): AppError    // known AppError passes; everything else -> unexpected
toPublicError(e: AppError): PublicError
```

Rules:
- The seven kinds are fixed (Spec FR-020). `platform/errors` does not import the dictionary or any UI code. Presentation turns `messageKeyFor(kind)` into text through Spec 001's dictionary.
- `toPublicError` returns the kind and field codes only. A test throws errors that carry a stack, SQL text, a provider message and an internal id, and asserts that none of those strings appears in `JSON.stringify` of the public error or in the resolved message.
- `temporarily_unavailable` is used for an unreachable data store (Spec edge case). `unexpected` is never used for an outage.
- No failure is dropped silently: a failure is either returned as a `Result` error to the caller or logged by `handleBoundary`.

## Boundary adapter

```text
handleBoundary<T>(event: string, fn: () => Promise<Result<T> | T>): Promise<Result<T>>
```

Behaviour:
1. Gets a request logger.
2. Runs `fn`. A returned `Result` passes through. Any returned object with `ok: false` counts as a failure; if its error kind is not one of the seven, the caller gets `unexpected`. A thrown value goes through `toAppError`.
3. Logs failures with `errorKind`, `outcome: "failed"`, `event` and the level from `data-model.md` `Error Kind.LogLevel`. Nothing else from the error is logged.
4. Returns `{ ok: false, error: toPublicError(e) }`. It never rethrows internal detail.

It is used by Server Actions and Route Handlers. Pages use `error.tsx` (Spec 001) for unexpected render failures.

## Validation

```text
parseInput<S extends ZodType>(schema: S, raw: unknown): Result<z.infer<S>>
```

Behaviour:
- Success returns the parsed value exactly as given for text fields (no trimming, case change, stripping or truncation).
- Failure returns `invalid_input` with `fieldErrors` keyed by field path. Mapping from Zod issue codes: missing value to `required`; string shorter than minimum to `too_short`; string longer than maximum to `too_long`; a pattern or type mismatch to `invalid_format`; a value outside an enum to `invalid_option`.
- Unknown extra keys are rejected (schemas are strict) so input is never silently dropped.

Rules for schemas:
1. Validation happens on the server, in `application` or `contracts` code, before the data is used or stored (Constitution IV).
2. User-content fields must not use `.trim()`, `.transform()`, `.catch()`, `.default()`, `.toLowerCase()` or `.toUpperCase()`. Test (`tests/unit/platform/no-transform.test.ts`) scans files under `modules/` and `platform/` that import `zod` and fails on those calls, except where the line carries `// allow-transform: <reason>`.
3. Length limits count characters, not bytes, and are stated in the owning Spec's data model.
4. A rejected value is never echoed in an error message.

## Database error mapping (`platform/db`)

The shared kernel cannot import `platform/db`, so `toAppError` does not recognise raw driver errors. `withTransaction` and `checkDatabase` call `mapDbError` themselves; a module's `data` layer that queries through `getSql()` directly must call it before the error leaves that layer.

| Condition | Kind |
|---|---|
| Connection refused, timed out, host not found, Postgres error class `08`, `57P01`, `53300` | `temporarily_unavailable` |
| Unique violation `23505` | `conflict` |
| Anything else | `unexpected` |

Modules may map further constraint codes in their own `data` layer.

## Verification

| Item | Test |
|---|---|
| All seven kinds give a safe key and status | `tests/unit/platform/errors.test.ts` (SC-005) |
| No stack, query, provider text or id in the public error | same file |
| Database outage maps to `temporarily_unavailable` | `tests/unit/platform/db-errors.test.ts` (error objects) and `tests/db/unreachable.test.ts` (real closed port) |
| `parseInput` never alters text; strict objects | `tests/unit/platform/validation.test.ts` |
| Forbidden transform calls | `tests/unit/platform/no-transform.test.ts` |
| `handleBoundary` returns a public error and logs once | `tests/unit/platform/boundary.test.ts` |
