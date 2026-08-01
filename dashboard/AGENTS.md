# AGENTS.md

Dashboard-local guidance for ModelPort. The dashboard is the browser control
plane, not a chat UI and not an independent routing engine.

## Product Boundary

The dashboard manages users, API keys, teams, quotas, providers, models,
aliases, enterprise request evidence, transactional budgets, hybrid-routing
policy, approval workflows, health, logs, audit events, and diagnostic
snapshots through `/admin/*`. Runtime routing is still decided by the backend
policy and `RuntimeConfig`.

Mock mode is only for UI development. Mock data is never evidence of backend
behavior, provider compatibility, quota enforcement, or usage accounting.

## Code Shape

- `src/pages/`: page composition and user workflows.
- `src/services/`: API calls to backend endpoints.
- `src/hooks/`: TanStack Query hooks and cache boundaries.
- `src/stores/`: local app/session UI state.
- `src/features/`: page-specific view models and pure helpers.
- `src/components/`: shared layout, primitives, and reusable UI.
- `src/mock/`: mock-mode fixtures only.

Keep backend contract details in services/types and pure feature helpers. Pages
should compose workflows instead of duplicating API shape logic.

## UI Rules

Operational pages should be dense, readable, and truthful. Prefer observed
backend fields over decorative or synthetic detail.

Do not expose secrets outside the intended one-time API-key reveal. Do not put
secret values in URLs, browser logs, persistent stores, or test snapshots.

Long provider names, model IDs, request IDs, prices, and errors must remain
readable on mobile and desktop without breaking layout.

When page behavior changes, update `docs/DASHBOARD_UX.md` and the matching E2E
spec in `e2e/`. Visual work must also follow
`docs/HELICONE_UI_STYLE.zh-CN.md` without removing OIDC, enterprise,
governance, smart-routing, or provenance behavior.

## Checks

Use focused tests while iterating:

```bash
npm run test -- <pattern>
```

Use `npm run check` for broader dashboard changes and `npm run e2e` for
workflow changes.
