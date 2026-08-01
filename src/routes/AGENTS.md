# AGENTS.md

Route-layer guidance for ModelPort. Routes are orchestration and HTTP boundary
code; avoid moving domain authority into handlers.

## Route Groups

- `client_api.rs`: public Anthropic Messages and OpenAI Chat Completions data-plane endpoints.
- `admin_*`: browser/control-plane mutations for providers, users, and keys.
- `*_view.rs`: read models for dashboard pages.
- `ops.rs`: health, readiness, metrics, and operational endpoints.
- `routes.rs`: router assembly, shared middleware, rate limits, CSRF/origin
  helpers, trusted-proxy parsing, and shared `AppState`.

## Data Plane

Keep cheap checks before expensive work. For `/v1/messages`, auth, validation,
rate/quota preflight, and provider capability checks should happen before an
upstream attempt is sent.

Route handlers should not perform Anthropic/OpenAI conversion directly. They
choose the configured provider path and delegate protocol behavior to
`providers/` and `tool_use.rs`.

Fallback should stay narrow: transport failures, protocol failures, 429, and
5xx can retry eligible providers. Normal 4xx failures should not silently fall
back.

## Control Plane

Treat `/admin/*` changes as security-sensitive. Check role, ownership, session,
CSRF, Origin/Referer expectations, and persistence rollback behavior.

Dashboard-visible data should be projections of backend state. Do not make the
dashboard or a view module a second source of routing truth.

Provider/model/alias updates are runtime overrides. They do not rewrite `.env`
or `config.toml`.

## Tests

Add route tests for changed authorization boundaries, preflight rejection
semantics, CSRF/origin behavior, quota/spend handling, and dashboard projection
contracts. If a user-visible dashboard workflow changes, update the matching
Playwright spec under `dashboard/e2e/`.
