# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## What this is

ModelGate (crate `model-gate`) is a self-hosted, Anthropic-compatible LLM gateway. Its public contract is the Anthropic Messages API (`POST /v1/messages`, `GET /v1/models`); behind that one surface it authenticates, rate-limits, routes by model name, converts protocols, forwards to upstream providers, streams responses back, and records usage. A React dashboard manages the control state.

Scope is deliberate: **a single host or small trusted network**, not a public multi-tenant platform, not a chat UI, not a model runtime. Backend is Rust 1.96 / edition 2024 (pinned by `rust-toolchain.toml`) on Axum + Tokio; dashboard is React 19 + TypeScript + Vite.

## The mental model: two planes

Almost everything makes sense once you split the codebase this way:

- **Data plane** — the hot path for every `/v1/messages` request. Fast, defensive, stateless per request. This is why the gateway exists.
- **Control plane** — the `/admin/*` routes plus the React dashboard. Manages users, API keys, teams, quotas, aliases, provider overrides. It is a **client of the backend, not a second routing authority**: it changes the parameters the data plane reads, but never makes per-request routing decisions.

**One config truth:** environment/TOML config is merged with dashboard-persisted overrides into a single `RuntimeConfig` (`config.rs`). Provider/model/alias edits from the dashboard are persisted as control-plane overrides — they do **not** rewrite `.env` or `config.toml`.

## Request lifecycle — the most important invariants

A `/v1/messages` request passes through, in this order (`routes.rs`, with setup in `server.rs`):

1. **Middleware stack** (outermost→in): request-id → trace/logging → sensitive-header marking (keeps `authorization`/`x-api-key` out of logs) → body-size limit.
2. **Authentication** (`auth.rs`) — data-plane API key or legacy router token.
3. **Rate limit + quota preflight** (`policy.rs`) — global / IP / api-key / provider / model.
4. **Routing** (`config.rs`) — resolve model name → concrete provider + upstream model.
5. **Provider adapter** (`providers/`) — Anthropic pass-through or OpenAI-compat conversion.
6. **Outbound transport** (`http.rs`) — bounded, redirect-disabled, HTTPS-enforced.
7. **Streaming back** — SSE conversion (`providers/openai_stream.rs`), Tool Use mapping (`tool_use.rs`).
8. **Accounting** (`usage.rs`, `pricing.rs`) — usage log, cost estimate, health/cooldown update.

Two invariants that govern almost every change here:

- **Fail-fast ordering:** cheap protective checks (auth, rate limit) run **before** expensive work (routing, forwarding to a paid provider). Preserve this ordering.
- **Attempt-scoped, preflight-not-billed:** only an attempt **actually sent upstream** consumes user quota / api-key / team spend. A request rejected at preflight (auth, quota, rate limit) writes no usage and charges nothing. Do not move accounting earlier or bill on preflight.

## Routing (`config.rs`)

- **Resolution order (deterministic):** explicit `provider:model` → alias → exact model match → prefix match → default provider. Same input always resolves the same way — no random load-balancing.
- **`ProviderProtocol` has exactly two variants:** `Anthropic` (pass-through) and `OpenaiCompat` (converted). Adding a provider means classifying it into one of these, not writing a new code path.
- **Fallback is narrow:** only retryable failures (transport error, 429, 5xx) fall back, and only to eligible providers for the same requested model. Non-retryable 4xx does not fall back.
- **Cooldown is a soft skip:** a cooling provider is skipped only when an eligible alternative exists; if it is the only option, it is still tried.
- **Config is fail-closed:** startup runs `AppConfig::validation_issues()`; `Error`-severity issues refuse startup. `model-gate config validate` uses the same checks. When a new misconfiguration should fail closed, add a regression test against `validation_issues()` — do not rely on the CLI wrapper alone.

## Protocol & streaming — the highest-value, highest-risk code

This is where correctness bugs hide; every change here needs regression tests.

- **`providers/anthropic.rs`** — pass-through path. Still runs `normalize_anthropic_stream` to canonicalize upstream SSE framing before relaying.
- **`providers/openai_compat.rs` + `providers/openai_stream.rs`** — Anthropic⇄OpenAI request/response conversion, and a stateful SSE machine turning OpenAI chunks into the Anthropic event sequence (`message_start` → `content_block_*` → `message_delta` → `message_stop`).
- **`tool_use.rs`** — maps Tool Use / function-calling across both dialects, including streamed argument fragments.
- **`fidelity.rs`** — buffered vs. streaming mode: buffered completes upstream first (delays first byte, more complete), streaming relays live (faster first byte, weaker post-header reconciliation).
- **Known limit:** a stream can fail via SSE `event: error` *after* HTTP 200. Final usage/cost, provider health, and fallback are not fully reconciled once response headers are sent. Add tests for split SSE frames, errors-after-headers, and Tool Use causality.

## Module map (grouped by plane)

Data plane: `routes.rs` (handlers orchestrate; they must **not** absorb protocol conversion) · `config.rs` (config + routing) · `providers/` · `http.rs` (outbound transport + bounds) · `tool_use.rs` · `fidelity.rs` · `types.rs`.

Guards & accounting: `auth.rs` · `policy.rs` · `provider_credentials.rs` (credential pools, cooldown) · `provider_status.rs` (health, fallback eligibility) · `usage.rs` · `pricing.rs` · `metrics.rs` · `error.rs` (typed errors → HTTP; redacted `Debug`).

Control plane: `control.rs` (users/teams/keys/quotas — largest module) · `control_view.rs` (read-only dashboard projections) · `storage.rs` (JSON-file or PostgreSQL) · `cli.rs`.

Dashboard (`dashboard/src/`): `pages/` · `components/` · `hooks/` (TanStack Query) · `stores/` (Zustand) · `lib/api-client.ts` · `mock/` (UI-only; never evidence of backend behavior).

For every dashboard design, styling, layout, or component task, read and follow [docs/HELICONE_UI_STYLE.zh-CN.md](docs/HELICONE_UI_STYLE.zh-CN.md). It is the target visual language; [docs/DASHBOARD_UX.md](docs/DASHBOARD_UX.md) remains the product-behavior contract. Visual changes must never remove or fake backend-backed functionality.

## Commands

Backend (Rust):
```bash
scripts/config-validate.sh   # validate config before running
scripts/start.sh             # build-if-stale + run in background (.modelgate/ holds pid/log)
scripts/check.sh             # fast gate: cargo fmt --check, test, clippy -D warnings (all --locked)
cargo test --locked                       # all tests
cargo test --locked <substring>           # a single test by name
```

Dashboard (`cd dashboard`):
```bash
npm ci
npm run dev                  # Vite on 127.0.0.1:5173, proxies /admin /v1 /livez /readyz /health /metrics → :17878
npm run check                # typecheck + lint + vitest + build
npm run test                 # unit tests (Vitest); single: npm run test -- <pattern>
npm run e2e                  # Playwright
VITE_MODELGATE_MOCK=1 npm run dev   # UI-only mock mode — never ship
```

Whole-repo gate before a PR: `scripts/check-all.sh` (backend + dashboard + shell + config examples). Runtime verification without upstream cost: `scripts/smoke-test.sh`, `scripts/acceptance.sh` (auth/quota control plane), `scripts/tool-use-acceptance.sh` (mock-backed Tool Use). Commands with `--upstream` and `scripts/provider-matrix.sh` make real, billable provider calls.

Dashboard login uses `MODELGATE_ADMIN_USERNAME` / `MODELGATE_ADMIN_PASSWORD`; the router token (`MODELGATE_AUTH_TOKEN`) is for data-plane clients, not dashboard login. Admin passwords are validated for length/strength at bootstrap — weak/placeholder values are rejected.

## Persistence

Control/auth state lives under `.modelgate/` as JSON, or in PostgreSQL (`MODELGATE_DATABASE_URL`) — both store the **same logical documents**. Writes are synchronous, full-document JSON; this suits the small-team profile but is not a high-throughput store. Rate limits, stream permits, and dashboard sessions are **process-local**, so multiple instances don't share them and a tight quota can be overshot under concurrency.

## Conventions & guardrails

- **Secrets never reach logs.** Secret-bearing types need redacted `Debug` **plus** a regression test — a later derived/`Debug` wrapper can silently undo the boundary. Never log keys, auth headers, raw prompts/responses, or full provider bodies.
- **Keep the protocol boundary clean.** Conversion lives in `providers/` adapters; provider quirks live in provider configuration — not in `routes.rs` or core routing.
- **Treat control-plane changes as security-sensitive.** Verify role checks (admin/user/viewer), CSRF, Origin, IP/trusted-proxy, and ownership.
- **Never present estimates as invoices.** Logs label token provenance `upstream-returned` vs `local-estimate`; keep that distinction.
- **Do not commit** `.env`, `.modelgate/`, complete backups, raw prompts/responses, or large base64/multipart payloads.

## Testing matrix

| Change | Minimum verification |
|--------|----------------------|
| Protocol / request-response mapping | Rust tests + `scripts/smoke-test.sh`; provider-matrix for the affected provider |
| SSE or Tool Use | Rust stream tests + `scripts/tool-use-acceptance.sh` (mock-backed); real upstream only for certification |
| Auth / policy / quota | Rust tests + `scripts/acceptance.sh` |
| Provider catalog / defaults | Config validation + `/v1/models` + provider-matrix + docs catalog update |
| Dashboard behavior | lint + build + affected Playwright specs |
| Persistence / backup | File and PostgreSQL tests + export/validate/restore rehearsal |

## Reference docs

Root READMEs are short entry points; maintained detail lives in `docs/` — [ARCHITECTURE.md](docs/ARCHITECTURE.md) (technical core + backend boundaries), [CONFIGURATION.md](docs/CONFIGURATION.md), [API.md](docs/API.md), [OPERATIONS.md](docs/OPERATIONS.md), [PROVIDER_MATRIX.md](docs/PROVIDER_MATRIX.md), [TOOL_USE_COMPATIBILITY.md](docs/TOOL_USE_COMPATIBILITY.md), [DEVELOPMENT.md](docs/DEVELOPMENT.md). The dashboard product contract is [docs/DASHBOARD_UX.md](docs/DASHBOARD_UX.md) — keep page behavior, E2E tests, and that doc in sync.
