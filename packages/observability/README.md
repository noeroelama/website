# @website/observability

Structured logging and security events.

## Responsibilities

- JSON logger with automatic redaction of secrets
- Request ID handling
- Security event logging (logins, role changes, reverts, exports)
- Optional `sink` of `createLogger`: warnings and errors also go to the admin Logs page (`logEntries`), one row per `signature` (level + message + first stack frame, put the stack in the `stack` field). A failing sink writes to stderr only: it never throws and never logs itself; a sink that logs does not re-enter itself.

## Structure

| Export               | Purpose                              |
| -------------------- | ------------------------------------ |
| `createLogger()`     | Structured logger (optional `sink`)  |
| `resolveRequestId()` | Safe inbound request ID or a new one |
| `logSecurityEvent()` | Alertable security log entry         |

## Slow-request tracing (step 17.1, DEC-32)

`@website/observability/tracing`: `registerSlowRequestTracing()` (once per process, from each app's
`instrumentation.ts` via `src/server/tracing.ts`), `traceCall()` (child span, used for database
calls through `setQueryTrace` of `@website/db/sql`), `traceRequest()` (root span for the gateway).
A request over `SLOW_REQUEST_MS` logs `slow_request <route>` with its three slowest steps. Nothing
is sent anywhere. Span names are cut to hosts (`safeSpanName`); the route is the pattern, never the URL.

## Rules

- Never log personal data or credentials.
- Tracing never fails a request: errors inside it are swallowed.

## Commands

```bash
pnpm --filter @website/observability lint
pnpm --filter @website/observability typecheck
```

## Documentation

Feature docs for this workspace: [`docs/`](docs/README.md).
Project-wide guides: [../../docs/](../../docs/README.md).
