# Contract: Logging

**Spec**: FR-022 to FR-024, SC-006 | **Owner**: `platform/logging/`, `proxy.ts` (request identifier only)

## API

```text
logger.debug|info|warn|error(event: string, fields?: LogFields): void
requestLogger(): Promise<RequestLogger>      // request-time code only; same methods, requestId already set
logSecurityEvent(name: SecurityEvent, fields?: LogFields): void
type SecurityEvent = "auth.sign_in_failed" | "auth.rate_limited" | "access.denied" | "evidence.accessed"
```

- Output: one JSON object per line on standard output.
- The logger never throws. If writing or formatting fails it writes a minimal fallback line to standard error.
- `LOG_LEVEL` (default `info`) sets the lowest level written.

## Approved fields

Exactly the list in `data-model.md` Log Entry: `time`, `level`, `event`, `requestId`, `errorKind`, `outcome`, `lang`, `route`, `status`, `durationMs`, `environment`, `securityEvent`, `droppedFieldCount`.

Processing order for every call:
1. Build the entry from the approved fields only. Each other key is removed and `droppedFieldCount` is set to how many were removed.
2. Validate shapes (for example `requestId` must be a UUID, `route` must not contain `?` or an actual id segment). An invalid value is replaced with `[invalid]`.
3. Redact: values matching a sensitive pattern become `[redacted]`. Patterns: `Bearer ...` tokens, JWT-shaped strings (three base64url parts), connection strings with a password, `-----BEGIN ... PRIVATE KEY-----`, and runs of 32 or more base64-like characters.
4. Cap string values at 200 characters.
5. Serialise and write.

Adding an approved field, a security event name or a redaction pattern is a code change that must update this contract and its tests (the "reviewed change" in Spec FR-023).

## Request identifier

- `proxy.ts` sets `x-request-id` to a freshly generated UUID in the **forwarded request headers**, replacing any client-supplied value. It uses `crypto.randomUUID()` only and imports no shared module (proxy must not rely on shared modules).
- The proxy skips paths whose last segment contains a dot. A Route Handler at such a path would receive the client's own `x-request-id`, so it must not use `requestLogger()` unless the matcher in `proxy.ts` is changed to cover it.
- `requestLogger()` reads the header with `headers()`. If it is missing or not a UUID, it generates one. It is called only from Server Actions, Route Handlers, error paths and dynamic components. It is never called while prerendering, because `headers()` is a request-time API under `cacheComponents`.
- Every entry from one `RequestLogger` carries the same `requestId`.
- The identifier is never shown to users (Spec FR-021).

## Security events (Spec FR-024)

- `logSecurityEvent` writes `level: "warn"`, `securityEvent: <name>` and the approved fields. It does not write who the user is or what they tried to read.
- Only the four catalogued names are accepted by type and at run time. A later Spec adds a name to the catalogue; the logging approach does not change.
- Later Specs decide when to call it (failed sign-in, authorization denial, evidence access).

## Not in this contract

OpenTelemetry and external tools (D-14), log retention and who can read logs (D-16).

## Verification

| Item | Test (`tests/unit/platform/logging.test.ts`) |
|---|---|
| Same identifier on every entry of one request logger | Two calls, same `requestId` |
| Unapproved fields dropped and counted | Pass `reviewText`, `token`, `email`; none appear; `droppedFieldCount` is 3 |
| Sensitive values in approved fields redacted | A bearer token in `event` text, a JWT and a connection string in `route` become `[redacted]` or `[invalid]` |
| Errors logged with kind and context only | `handleBoundary` failure line has `errorKind`, no message, no stack |
| Logging failure does not fail the request | A throwing sink; the caller continues; fallback line written |
| Security event accepted and shaped correctly | One line with `securityEvent` and level `warn`; an unknown name is a type error and rejected at run time |
| Level filter | `debug` omitted at `info` |
| Sensitive sample set (SC-006) | Token, credential, review text and evidence content samples sent through every method; none appears in captured output |
