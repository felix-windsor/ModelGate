# ModelGate Implementation Spec

This document is a step-by-step plan for building ModelGate from the current
ModelPort reference implementation. The goal is not a byte-for-byte
reproduction: ModelGate should keep the strongest gateway architecture while
renaming the product and improving the developer, operator, and dashboard
experience. It also proposes a detailed commit sequence with dates starting
around three months before 2026-07-29.

## Goals

- Rebuild the project locally from a clean repository.
- Rename the product to ModelGate in a deliberate, compatibility-aware way.
- Keep the reproduction history understandable as an implementation narrative.
- Improve areas where the reference implementation is already showing future
  needs: provider onboarding, diagnostics, streaming reconciliation, local
  runtime setup, and dashboard ergonomics.
- Avoid copying local secrets, runtime state, build artifacts, or provider logs.
- Verify each vertical slice with the lightest meaningful tests.
- Use commit metadata intentionally for the reproduction timeline.

## Non-Goals

- Do not rewrite the history of the current reference repository.
- Do not rename public configuration keys in a way that silently breaks existing
  users. Prefer new `MODELGATE_*` names with a documented `MODELPORT_*`
  compatibility window.
- Do not commit `.env`, `.env.bak`, `.modelport/`, `target/`,
  `dashboard/node_modules/`, raw prompts, provider responses, or backups.
- Do not make real upstream provider calls unless explicitly certifying a
  provider path.
- Do not present Git commit dates as independent evidence of when work happened.

## Working Directories

Use the current repository only as a reference:

```bash
/Users/felix/cowork playground/ModelPort
```

Create the reproduction repository beside it:

```bash
cd "/Users/felix/cowork playground"
rsync -a \
  --exclude .git \
  --exclude target \
  --exclude .modelport \
  --exclude .env \
  --exclude .env.bak \
  --exclude dashboard/node_modules \
  ModelPort/ ModelPort-repro/

cd ModelPort-repro
git init -b main
```

If the product rename is confirmed, use `ModelGate` as the new directory:

```bash
mv ModelPort-repro ModelGate
cd ModelGate
```

After initialization, verify that no local runtime or secret files were copied:

```bash
git status --short
find . -maxdepth 2 \( -name '.env' -o -name '.env.bak' -o -name '.modelport' \)
```

## Commit Date Helper

For a single dated commit:

```bash
GIT_AUTHOR_DATE="2026-04-29T20:15:00+08:00" \
GIT_COMMITTER_DATE="2026-04-29T20:15:00+08:00" \
git commit -m "chore: bootstrap repository metadata"
```

For repeated use, define a shell helper in the reproduction terminal session:

```bash
gcommit() {
  local when="$1"
  local msg="$2"
  shift 2
  git add "$@"
  GIT_AUTHOR_DATE="$when" GIT_COMMITTER_DATE="$when" git commit -m "$msg"
}
```

Example:

```bash
gcommit "2026-04-29T20:15:00+08:00" \
  "chore: bootstrap repository metadata" \
  Cargo.toml rust-toolchain.toml README.md .gitignore
```

Keep author dates and committer dates identical unless there is a specific
reason to show later integration.

## Product Rename Plan

Use `ModelGate` as the product name because it communicates the gateway role
more directly than `ModelPort`. Apply the rename in layers rather than through
one blind search-and-replace.

### Public Names

- Product name: `ModelGate`.
- Rust crate: `model-gate`.
- Binary: `model-gate`.
- Docker images: `modelgate:local`, `modelgate-dashboard:local`.
- Docker Compose project/service names: `modelgate`, `dashboard`, `postgres`.
- State directory: `.modelgate/` locally and `/var/lib/modelgate` for systemd.
- Primary environment prefix: `MODELGATE_*`.
- Backward-compatible environment prefix: `MODELPORT_*`, read with lower
  priority and warning output during startup/config validation.
- Dashboard CSRF header: prefer `x-modelgate-csrf`; accept
  `x-modelport-csrf` during the compatibility window.
- Request ID header can stay `x-request-id` because it is generic.
- Anthropic client variables stay `ANTHROPIC_BASE_URL`,
  `ANTHROPIC_AUTH_TOKEN`, and model variables because those belong to the
  Anthropic-compatible client contract.

### Rename Order

1. Rename package metadata, binary help text, README title, and repository URLs.
2. Rename local runtime paths and generated state paths.
3. Add `MODELGATE_*` config lookup with `MODELPORT_*` fallback.
4. Rename scripts and deploy templates while keeping migration notes.
5. Rename dashboard text, API client constants, and mock fixtures.
6. Rename docs and assets, or regenerate assets where the brand appears inside
   images/SVGs.
7. Add regression tests proving both prefixes work and the new prefix wins.
8. Add a migration guide for users moving from ModelPort to ModelGate.

### Compatibility Policy

For the initial ModelGate version:

- New docs should show only `MODELGATE_*`.
- Existing `MODELPORT_*` variables should still work.
- If both prefixes are set for the same setting, `MODELGATE_*` wins.
- `model-port` backup files should restore if their schema is otherwise valid;
  restored backups can be re-exported as `model-gate`.
- CLI help should mention the compatibility window.
- Logs should avoid printing secret-bearing env var values regardless of prefix.

## Improvement Backlog

These are good places to make ModelGate better than a straight reproduction.

### First-Version Scope

Do not put every improvement into the first ModelGate pass. The first version
should include:

- `model-gate providers doctor`, because provider setup is where users will
  most often need actionable local diagnostics.
- Provider capability profiles, shared by backend behavior and dashboard
  explanation.
- First-run setup checklist for admin password, provider credential, default
  model, and first API key.
- Client environment snippet copy actions for Claude Code and API clients.
- Late stream failure lifecycle records, because post-200 stream failures are
  otherwise hard to explain.
- Redacted effective config diff for operational debugging without leaking
  secrets.

Keep these as follow-up issues:

- Deeper local runtime auto-detection.
- Advanced quota/policy simulation.
- Full provider fixture/certification framework.
- Deep reverse-proxy hardening guides.
- Shared rate-limit/session backends beyond PostgreSQL control storage.

### Provider Onboarding

- Add `model-gate providers doctor` to validate provider URLs, auth variables,
  model names, protocol choice, and Tool Use support without making a paid
  generation call.
- Add provider capability profiles so the dashboard can explain whether a model
  supports streaming, Tool Use, JSON mode, max-token field variants, and local
  HTTP.
- Add a provider test fixture format so new provider entries can be validated
  with mock upstream responses.

### Streaming Reconciliation

- Track stream lifecycle state after HTTP 200 more explicitly:
  started, delivered content, delivered stop, delivered error, dropped.
- Record late SSE errors with request ID, provider, model, and partial usage
  provenance.
- Add dashboard badges for late stream failures versus normal HTTP failures.

### Safer Local Runtime Support

- Add a guided local runtime doc and CLI check for Ollama, vLLM, SGLang, and
  llama.cpp.
- Keep private/HTTP provider URL allowance explicit, scoped, and documented.
- Add examples that do not require real provider spend.

### Dashboard Ergonomics

- Add a first-run setup checklist for admin password, provider credential,
  default model, and first API key.
- Add inline provider health explanations instead of raw status labels only.
- Add copy buttons for client environment snippets.
- Add empty/error/loading states per page, not just generic fallback UI.

### Operations and Security

- Add config diff output that shows effective runtime config without secrets.
- Add explicit backup validation output for service name, schema version, user
  count, API key count, and whether secret material is included.
- Add rate-limit/quota simulation CLI commands for a given API key and model.
- Add docs for reverse proxy hardening and same-origin dashboard deployment.

## Implementation Phases

### Phase 0: Baseline, Rename, and Hygiene

Create only the project shell:

- Rust package metadata and toolchain pin.
- ModelGate naming for package, binary, README, Docker/service defaults, and
  dashboard title.
- `MODELGATE_*` config names with planned `MODELPORT_*` compatibility.
- License, README, contribution/security stubs.
- `.gitignore` that excludes runtime state and local secrets.
- Script directory skeleton.

Verification:

```bash
git status --short
cargo metadata --locked --format-version 1
```

### Phase 1: Backend Core

Build the minimum Rust backend without provider forwarding:

- `main.rs` and `lib.rs` entry points.
- Typed error handling.
- API types for Anthropic-compatible requests and responses.
- Basic Axum server wiring.
- Health routes: `/livez`, `/readyz`, `/health`.
- Config loading from environment and optional TOML.
- Config validation with fail-closed errors.

Verification:

```bash
cargo fmt --all -- --check
cargo test --locked config
```

### Phase 2: Data-Plane Guards

Add protective checks before any expensive work:

- Request ID and trace middleware.
- Sensitive header marking/redaction.
- Body size limits.
- Data-plane API key authentication.
- Legacy router token compatibility.
- Global, IP, API-key, provider, and model rate-limit preflight.
- Quota preflight without billing.

Verification:

```bash
cargo test --locked auth policy
scripts/acceptance.sh
```

### Phase 3: Routing and Provider Catalog

Add deterministic model resolution:

- Provider configuration model.
- `ProviderProtocol` with `Anthropic` and `OpenaiCompat`.
- Resolution order: explicit `provider:model`, alias, exact model, prefix,
  default provider.
- Provider health and cooldown state.
- Retry eligibility for fallback.
- `/v1/models` response.
- Provider capability profiles for dashboard and CLI diagnostics.

Verification:

```bash
cargo test --locked config provider_status
scripts/config-validate.sh
```

### Phase 4: Provider Adapters and Transport

Forward real data-plane attempts:

- Bounded outbound HTTP client.
- Redirect-disabled transport.
- HTTPS enforcement for remote providers.
- Anthropic pass-through adapter.
- OpenAI-compatible request conversion.
- Non-streaming OpenAI-compatible response conversion.
- Attempt-scoped accounting hooks.
- Mock upstream fixtures for provider certification without real spend.

Verification:

```bash
cargo test --locked providers http usage
scripts/smoke-test.sh
```

### Phase 5: Streaming and Tool Use

Implement the highest-risk protocol behavior with regression tests:

- Anthropic stream normalization.
- OpenAI SSE state machine.
- Event sequence:
  `message_start -> content_block_* -> message_delta -> message_stop`.
- Split SSE frame handling.
- Error events after HTTP 200.
- Tool Use / function-call mapping.
- Streamed argument fragment causality.
- Buffered versus live streaming fidelity mode.
- Late stream error lifecycle records for dashboard diagnostics.

Verification:

```bash
cargo test --locked openai_stream tool_use fidelity
scripts/tool-use-acceptance.sh
```

### Phase 6: Accounting, Pricing, and Observability

Record usage after upstream attempts only:

- Usage log model.
- Token provenance: `upstream-returned` versus `local-estimate`.
- Cost estimates with clear non-invoice wording.
- Provider health updates.
- Prometheus metrics.
- Log redaction regression tests.

Verification:

```bash
cargo test --locked usage pricing metrics
scripts/smoke-test.sh
```

### Phase 7: Control Plane

Add admin-managed state:

- Users, roles, teams, API keys, quotas.
- JSON-file storage.
- PostgreSQL storage with the same logical documents.
- Admin sessions.
- CSRF, Origin, and trusted-proxy checks.
- Read-only dashboard projections.
- Backup/export/restore CLI commands.
- Backup compatibility from `model-port` service metadata to `model-gate`.

Verification:

```bash
cargo test --locked control storage control_view
scripts/acceptance.sh
```

### Phase 8: Dashboard

Add the React dashboard as a backend client:

- Vite, TypeScript, React, router, query client.
- Login flow.
- Dashboard overview.
- Users, teams, keys, quotas.
- Providers, models, aliases, credential status.
- Logs table and details drawer.
- Settings and diagnostics views.
- First-run setup checklist.
- Client environment snippet copy actions.
- Mock mode for UI development only.

Verification:

```bash
cd dashboard
npm ci
npm run check
npm run e2e
```

### Phase 9: Operations, Packaging, and Docs

Make the project runnable and maintainable:

- Dockerfile and Docker Compose.
- systemd templates.
- `scripts/start.sh`, `stop.sh`, `restart.sh`, `status.sh`.
- `scripts/check.sh`, `check-all.sh`, `doctor.sh`.
- Config examples.
- Architecture, API, configuration, operations, dashboard UX, provider matrix,
  and Tool Use compatibility docs.
- CI workflow.
- Migration guide from ModelPort to ModelGate.

Verification:

```bash
scripts/check-all.sh
docker compose config
```

## Proposed Detailed Commit Sequence

The dates below are intentionally approximate. They give the reproduction
history a plausible three-month arc from 2026-04-29 to 2026-07-11. This version
assumes the product name is ModelGate and includes improvement work beyond a
plain reference rebuild. Adjust messages and spacing after confirming which
story you want the history to tell.

| # | Date | Commit message | Main content |
|---|---|---|---|
| 01 | 2026-04-29 | `chore: bootstrap modelgate repository metadata` | README, license, gitignore, toolchain, package metadata |
| 02 | 2026-04-29 | `chore: add backend crate skeleton` | `src/main.rs`, `src/lib.rs`, initial modules |
| 03 | 2026-05-01 | `chore(rename): establish modelgate public naming` | product name, crate name, binary name, state paths |
| 04 | 2026-05-03 | `feat(types): define anthropic message contracts` | request/response structs, validation basics |
| 05 | 2026-05-03 | `feat(error): add typed api errors` | error enum, HTTP mapping, redacted debug tests |
| 06 | 2026-05-04 | `feat(server): wire axum health routes` | server startup, `/livez`, `/readyz`, `/health` |
| 07 | 2026-05-07 | `feat(config): load modelgate environment and toml settings` | config loader, defaults, env merge |
| 08 | 2026-05-07 | `feat(config): support modelport env compatibility` | `MODELPORT_*` fallback and precedence tests |
| 09 | 2026-05-08 | `feat(config): validate fail-closed startup issues` | `validation_issues()` and tests |
| 10 | 2026-05-11 | `feat(auth): authenticate router tokens and api keys` | data-plane auth guards |
| 11 | 2026-05-11 | `feat(policy): add rate limit preflight checks` | global/IP/key/provider/model limits |
| 12 | 2026-05-12 | `feat(policy): enforce quota preflight without billing` | quota checks and regression tests |
| 13 | 2026-05-15 | `feat(config): resolve provider model routes` | explicit, alias, exact, prefix, default routing |
| 14 | 2026-05-15 | `feat(providers): add provider catalog and protocols` | Anthropic/OpenAI-compatible provider config |
| 15 | 2026-05-18 | `feat(providers): add capability profiles` | stream/tool/json/max-token capability metadata |
| 16 | 2026-05-18 | `feat(status): track provider health and cooldowns` | provider status, fallback eligibility |
| 17 | 2026-05-21 | `feat(http): add bounded upstream transport` | reqwest client, redirects off, HTTPS enforcement |
| 18 | 2026-05-21 | `feat(cli): add provider diagnostics command` | provider doctor checks without paid generation |
| 19 | 2026-05-22 | `feat(providers): forward anthropic-compatible requests` | pass-through adapter and normalization shell |
| 20 | 2026-05-25 | `feat(openai): convert anthropic requests to chat completions` | OpenAI-compatible request mapping |
| 21 | 2026-05-25 | `feat(openai): map chat completion responses` | non-streaming response conversion |
| 22 | 2026-05-27 | `test(providers): add mock upstream fixtures` | provider fixture format and adapter tests |
| 23 | 2026-05-30 | `feat(stream): convert openai sse events` | state machine and event sequencing |
| 24 | 2026-05-30 | `test(stream): cover split frames and late errors` | streaming regression tests |
| 25 | 2026-06-01 | `feat(stream): record late failure lifecycle` | post-200 stream diagnostics |
| 26 | 2026-06-04 | `feat(tool-use): map tool calls across protocols` | tool use structures and non-streaming mapping |
| 27 | 2026-06-04 | `feat(tool-use): stream argument fragments safely` | causality, fragment tests |
| 28 | 2026-06-06 | `feat(fidelity): add buffered streaming mode` | buffered/live fidelity behavior |
| 29 | 2026-06-09 | `feat(usage): record attempt-scoped usage` | usage logs only after upstream attempts |
| 30 | 2026-06-09 | `feat(pricing): estimate costs with provenance` | pricing config and non-invoice labels |
| 31 | 2026-06-10 | `feat(metrics): expose gateway metrics` | Prometheus counters/gauges |
| 32 | 2026-06-13 | `feat(cli): show redacted effective config diffs` | config inspect/diff without secrets |
| 33 | 2026-06-15 | `feat(control): add users teams and api keys` | control model, role checks |
| 34 | 2026-06-15 | `feat(storage): persist control state as json` | JSON storage and backup-safe writes |
| 35 | 2026-06-17 | `feat(storage): add postgres control state` | PostgreSQL storage parity tests |
| 36 | 2026-06-17 | `feat(storage): migrate modelport backup metadata` | restore old backups into ModelGate |
| 37 | 2026-06-19 | `feat(control): add quotas and audit views` | quota admin APIs, projections |
| 38 | 2026-06-22 | `feat(cli): add config and backup commands` | CLI validation/export/restore |
| 39 | 2026-06-22 | `feat(cli): simulate quota and policy decisions` | dry-run policy checks for key/model |
| 40 | 2026-06-24 | `chore(dashboard): bootstrap react console` | Vite, React, TypeScript, routing |
| 41 | 2026-06-25 | `feat(dashboard): add login and session handling` | auth client, login page |
| 42 | 2026-06-25 | `feat(dashboard): add first-run setup checklist` | admin/provider/key readiness flow |
| 43 | 2026-06-28 | `feat(dashboard): add gateway overview` | summary cards, health, usage charts |
| 44 | 2026-06-29 | `feat(dashboard): manage users keys and quotas` | admin CRUD screens |
| 45 | 2026-07-01 | `feat(dashboard): explain provider capabilities` | capability badges and tooltips |
| 46 | 2026-07-01 | `feat(dashboard): manage providers models and aliases` | provider catalog UI |
| 47 | 2026-07-03 | `feat(logs): add request diagnostics explorer` | logs table, filters, drawer |
| 48 | 2026-07-03 | `feat(logs): surface late stream failures` | stream lifecycle badges/details |
| 49 | 2026-07-05 | `feat(dashboard): add client environment snippets` | copyable Claude Code / API snippets |
| 50 | 2026-07-07 | `chore(scripts): add local lifecycle commands` | start/stop/status/restart/dev scripts |
| 51 | 2026-07-07 | `chore(deploy): add docker and service packaging` | Dockerfile, compose, systemd |
| 52 | 2026-07-08 | `ci: add repository quality gates` | backend, dashboard, shell, config checks |
| 53 | 2026-07-10 | `docs: document architecture and configuration` | architecture/config/API docs |
| 54 | 2026-07-10 | `docs: document operations and modelport migration` | operations, migration, provider matrix, tool use docs |
| 55 | 2026-07-11 | `fix(dashboard): normalize provider recharge status labels` | final polish and regression coverage |

## Slice Definition of Done

For each commit or small group of commits:

- The repository builds for the touched layer.
- Tests exist for protocol, auth, policy, quota, control-plane security, or
  persistence changes.
- Secrets and runtime state are absent from `git status --short`.
- Documentation is updated when behavior or public setup changes.
- The commit message describes the behavior, not just the file movement.

## Suggested Review Questions

Current decisions:

- The product name is locked as `ModelGate`.
- Dashboard work should progress in parallel with the backend instead of
  appearing only after the backend is fully stable.
- The commit history should look like faithful engineering growth: iterative
  slices, follow-up tests, polish commits, and occasional same-day batches,
  without adding meaningless noise.
- Provider-related commits should stay provider-neutral. DeepSeek can appear in
  examples, provider matrix entries, and docs, but core commit messages should
  not make the architecture look tied to one provider.
- `MODELPORT_*` compatibility should be kept for a documented migration period.
  The first version accepts it; new docs, examples, and deployments use
  `MODELGATE_*`; a later version can decide whether to remove the old prefix.
- First-version improvements follow the scope above.
