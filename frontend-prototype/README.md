# ModelGate backend-driven UI prototype

> THROWAWAY PROTOTYPE — do not promote directly to production.

Question: what should a ModelGate control plane look and feel like when its
information architecture is derived only from the Rust backend contracts?

Three structurally different variants live on one route:

- `?variant=A` — Signal Deck, an executive operations cockpit
- `?variant=B` — Route Canvas, a topology-first operations workbench
- `?variant=C` — Gateway Studio, an IDE-like routing and diagnostics surface

Run from the repository root:

```bash
python3 -m http.server 4174 --directory frontend-prototype
```

Then open <http://127.0.0.1:4174/?variant=A>.

All displayed values are intentionally labelled demo data. The prototype is
read-only and has no connection to mutation endpoints.
