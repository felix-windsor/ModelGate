# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## What this is

ModelPort (crate `model-port`) is a self-hosted, multi-protocol LLM gateway. Its public data plane exposes Anthropic Messages (`POST /v1/messages`, `POST /v1/messages/count_tokens`) and a scoped OpenAI Chat Completions edge (`POST /v1/chat/completions`), plus `GET /v1/models`; behind those surfaces it authenticates, rate-limits, applies project policy, routes by model name, converts protocols, forwards to upstream providers, streams responses back, and records durable evidence. A React dashboard manages the control state.

Scope is deliberate: **a single production deployment or small trusted network**, with organization/project/environment policy boundaries, not a public SaaS control plane, chat UI, or model runtime. Backend is Rust 1.96 / edition 2024 (pinned by `rust-toolchain.toml`) on Axum + Tokio; dashboard is React 19 + TypeScript + Vite.

## The mental model: two planes

Almost everything makes sense once you split the codebase this way:

- **Data plane** — the hot path for every Messages or Chat Completions request. Fast, defensive, and attempt-scoped. This is why the gateway exists.
- **Control plane** — the `/admin/*` routes plus the React dashboard. Manages users, API keys, teams, quotas, aliases, provider overrides. It is a **client of the backend, not a second routing authority**: it changes the parameters the data plane reads, but never makes per-request routing decisions.

**One config truth:** environment/TOML config is merged with dashboard-persisted overrides into a single `RuntimeConfig` (`config.rs`). Provider/model/alias edits from the dashboard are persisted as control-plane overrides — they do **not** rewrite `.env` or `config.toml`.

## Request lifecycle — the most important invariants

A data-plane inference request passes through, in this order (`routes.rs`, with setup in `server.rs`):

1. **Middleware stack** (outermost→in): request-id → trace/logging → sensitive-header marking (keeps `authorization`/`x-api-key` out of logs) → body-size limit.
2. **Authentication** (`auth.rs`) — data-plane API key or legacy router token.
3. **Rate limit + quota preflight** (`policy.rs`) — global / IP / api-key / provider / model.
4. **Routing** (`config.rs`) — resolve model name → concrete provider + upstream model.
5. **Provider adapter** (`providers/`) — Anthropic pass-through or OpenAI-compat conversion.
6. **Outbound transport** (`http.rs`) — bounded, redirect-disabled, HTTPS-enforced.
7. **Streaming back** — SSE conversion (`providers/openai_stream.rs`), Tool Use mapping (`tool_use.rs`).
8. **Finalization and accounting** (`finalization.rs`, `enterprise_ledger.rs`, `stream_lifecycle.rs`, `pricing.rs`) — durable request/attempt evidence, usage provenance, budget settlement, and health/cooldown update.

Two invariants that govern almost every change here:

- **Fail-fast ordering:** cheap protective checks (auth, rate limit) run **before** expensive work (routing, forwarding to a paid provider). Preserve this ordering.
- **Attempt-scoped, preflight-not-billed:** only an attempt **actually sent upstream** consumes user quota / api-key / team spend. A request rejected at preflight (auth, quota, rate limit) writes no usage and charges nothing. Do not move accounting earlier or bill on preflight.

## Routing (`config.rs`)

- **Resolution order:** explicit `provider:model` → alias or smart-routing group → exact approved model → approved default provider/model. Prefix matching and unknown-model passthrough are disabled at the organization boundary.
- **Smart routing is opt-in:** `off` preserves configured order, `shadow` scores without changing egress, and `active` applies stable percentage rollout. Explicit provider/model requests remain deterministic.
- **`ProviderProtocol` has exactly two variants:** `Anthropic` (pass-through) and `OpenaiCompat` (converted). Adding a provider means classifying it into one of these, not writing a new code path.
- **Fallback is narrow:** only retryable failures (transport error, 429, 5xx) fall back, and only to eligible providers for the same requested model. Non-retryable 4xx does not fall back.
- **Cooldown is a soft skip:** a cooling provider is skipped only when an eligible alternative exists; if it is the only option, it is still tried.
- **Config is fail-closed:** startup runs `AppConfig::validation_issues()`; `Error`-severity issues refuse startup. `model-port config validate` uses the same checks. When a new misconfiguration should fail closed, add a regression test against `validation_issues()` — do not rely on the CLI wrapper alone.

## Protocol & streaming — the highest-value, highest-risk code

This is where correctness bugs hide; every change here needs regression tests.

- **`providers/anthropic.rs`** — pass-through path. Still runs `normalize_anthropic_stream` to canonicalize upstream SSE framing before relaying.
- **`providers/openai_compat.rs` + `providers/openai_stream.rs`** — Anthropic⇄OpenAI request/response conversion, and a stateful SSE machine turning OpenAI chunks into the Anthropic event sequence (`message_start` → `content_block_*` → `message_delta` → `message_stop`).
- **`tool_use.rs`** — maps Tool Use / function-calling across both dialects, including streamed argument fragments.
- **`fidelity.rs`** — buffered vs. streaming mode: buffered completes upstream first (delays first byte, more complete), streaming relays live (faster first byte, weaker post-header reconciliation).
- **Post-header failures remain in-band:** once HTTP 200 headers are sent, failures are represented in SSE and cannot trigger fallback. Stream finalizers must still record the terminal outcome, usage evidence, and provider health. Add tests for split frames, cancellation, errors-after-headers, and Tool Use causality.

## Module map (grouped by plane)

Data plane: `routes.rs` (handlers orchestrate; they must **not** absorb protocol conversion) · `config.rs` (config + routing) · `providers/` · `http.rs` (outbound transport + bounds) · `tool_use.rs` · `fidelity.rs` · `types.rs`.

Guards & accounting: `auth.rs` · `policy.rs` · `governance.rs` · `provider_credentials.rs` · `provider_status.rs` · `enterprise_ledger.rs` · `finalization.rs` · `stream_lifecycle.rs` · `pricing.rs` · `metrics.rs` · `error.rs`.

Control plane: `control.rs` (users/teams/keys/quotas) · `control_view.rs` (read-only dashboard projections) · `storage.rs` (control documents backed by PostgreSQL) · `database.rs` · `governance.rs` · `oidc.rs` · `cli.rs`.

Dashboard (`dashboard/src/`): `pages/` · `components/` · `hooks/` (TanStack Query) · `stores/` (Zustand) · `lib/api-client.ts` · `mock/` (UI-only; never evidence of backend behavior).

For every dashboard design, styling, layout, or component task, read and follow [docs/HELICONE_UI_STYLE.zh-CN.md](docs/HELICONE_UI_STYLE.zh-CN.md). It is the target visual language; [docs/DASHBOARD_UX.md](docs/DASHBOARD_UX.md) remains the product-behavior contract. Visual changes must never remove or fake backend-backed functionality.

## Commands

Backend (Rust):
```bash
scripts/config-validate.sh   # validate config before running
scripts/start.sh             # build-if-stale + run in background (.modelport/ holds pid/log)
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
VITE_MODELPORT_MOCK=1 npm run dev   # UI-only mock mode — never ship
```

Whole-repo gate before a PR: `scripts/check-all.sh` (backend + dashboard + shell + config examples). Runtime verification without upstream cost: `scripts/smoke-test.sh`, `scripts/acceptance.sh` (auth/quota control plane), `scripts/tool-use-acceptance.sh` (mock-backed Tool Use). Commands with `--upstream` and `scripts/provider-matrix.sh` make real, billable provider calls.

Dashboard login uses `MODELPORT_ADMIN_USERNAME` / `MODELPORT_ADMIN_PASSWORD`; the router token (`MODELPORT_AUTH_TOKEN`) is for data-plane clients, not dashboard login. Admin passwords are validated for length/strength at bootstrap — weak/placeholder values are rejected.

## Persistence

PostgreSQL (`MODELPORT_DATABASE_URL`) is mandatory for a running server. It stores control documents, normalized request/attempt evidence, transactional budgets, audit events, and smart-routing decisions. JSON-file and memory persistence are test-only or removed runtime paths. Rate limits, stream permits, dashboard sessions, routing EWMAs, and some scheduler counters remain process-local; do not describe them as distributed state.

## Conventions & guardrails

- **Secrets never reach logs.** Secret-bearing types need redacted `Debug` **plus** a regression test — a later derived/`Debug` wrapper can silently undo the boundary. Never log keys, auth headers, raw prompts/responses, or full provider bodies.
- **Keep the protocol boundary clean.** Conversion lives in `providers/` adapters; provider quirks live in provider configuration — not in `routes.rs` or core routing.
- **Treat control-plane changes as security-sensitive.** Verify role checks (admin/user/viewer), CSRF, Origin, IP/trusted-proxy, and ownership.
- **Never present estimates as invoices.** Logs label token provenance `upstream-returned` vs `local-estimate`; keep that distinction.
- **Do not commit** `.env`, `.modelport/`, complete backups, raw prompts/responses, or large base64/multipart payloads.

## Testing matrix

| Change | Minimum verification |
|--------|----------------------|
| Protocol / request-response mapping | Rust tests + `scripts/smoke-test.sh`; provider-matrix for the affected provider |
| SSE or Tool Use | Rust stream tests + `scripts/tool-use-acceptance.sh` (mock-backed); real upstream only for certification |
| Auth / policy / quota | Rust tests + `scripts/acceptance.sh` |
| Provider catalog / defaults | Config validation + `/v1/models` + provider-matrix + docs catalog update |
| Dashboard behavior | lint + build + affected Playwright specs |
| Persistence / backup | PostgreSQL migration tests + export/validate/restore rehearsal |

## Reference docs

Root READMEs are short entry points; maintained detail lives in `docs/` — [ARCHITECTURE.md](docs/ARCHITECTURE.md), [CONFIGURATION.md](docs/CONFIGURATION.md), [API.md](docs/API.md), [OPERATIONS.md](docs/OPERATIONS.md), [PROVIDERS.md](docs/PROVIDERS.md), [SMART_ROUTING.md](docs/SMART_ROUTING.md), [TOOL_USE_COMPATIBILITY.md](docs/TOOL_USE_COMPATIBILITY.md), and [DEVELOPMENT.md](docs/DEVELOPMENT.md). The dashboard product contract is [docs/DASHBOARD_UX.md](docs/DASHBOARD_UX.md) — keep page behavior, E2E tests, and that doc in sync.
