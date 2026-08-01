# AGENTS.md

Backend-local guidance for ModelPort. The root `AGENTS.md` is authoritative;
this file adds boundaries for changes under `src/`.

## Backend Shape

Treat the Rust backend as a single bounded gateway pipeline:

- `lib.rs` and `main.rs` only bootstrap CLI/server execution.
- `server.rs` builds shared runtime state and starts Axum.
- `routes.rs` and `routes/` assemble HTTP endpoints and enforce request order.
- `config.rs` owns configuration, runtime overrides, and model resolution.
- `providers/` owns protocol adaptation.
- `control.rs`, `auth.rs`, `policy.rs`, `governance.rs`, `storage.rs`,
  `enterprise_ledger.rs`, and `finalization.rs` own control state, identity,
  quotas, durable persistence, and accounting.

Do not introduce a second routing authority outside `config.rs`/control-plane
overrides. The dashboard changes configuration data; data-plane requests still
resolve through the same runtime config path.

## Data Plane Rules

For both public protocol edges, preserve this ordering: authentication, validation,
rate/quota preflight, model resolution, provider attempt construction,
credential/policy checks, upstream transport, response mapping, then accounting.

Only attempts actually sent upstream can consume quota or spend. Preflight
rejections should not create billable usage.

Keep protocol conversion out of route handlers. Routes may orchestrate, validate
and select an adapter; Anthropic/OpenAI request, response, stream, and Tool Use
translation belongs in `providers/` and `tool_use.rs`.

## Security And Observability

Secrets must stay redacted in logs, `Debug`, metrics, and diagnostics. Any new
secret-bearing type needs an explicit redaction test.

Request logs, token counts, and cost fields are operational estimates unless
their provenance says upstream-returned. Do not present local estimates as exact
provider invoices.

Use typed errors through `AppError` and keep user-facing errors sanitized. Full
provider bodies, prompts, completions, auth headers, and API keys do not belong
in logs or persisted diagnostic snapshots.

## Tests

Add focused Rust regression tests for changes to:

- config validation and routing;
- auth, policy, quota, or ownership checks;
- request/response conversion;
- streaming/SSE frame handling;
- Tool Use mapping;
- secret redaction.

Use the smallest relevant command while iterating, then `scripts/check.sh` when
the backend behavior is broadly affected.
