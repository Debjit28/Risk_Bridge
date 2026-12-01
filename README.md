# RiskBridge

**Continuous GRC & Compliance Intelligence** — a university demo of a cybersecurity governance, risk, and compliance platform.

RiskBridge turns a security alert into a shortlist of relevant NIST CSF 2.0 / ISO/IEC 27001:2022 controls and a plain-language business explanation. AI only **ranks and explains**; a human validates any compliance decision.

---

## What works today

- **Framework catalog** — NIST CSF 2.0 (106 active outcomes) and ISO/IEC 27001:2022 (93 Annex A controls), seeded into PostgreSQL.
- **Read-only framework API** — `/frameworks`, `/frameworks/{id}/controls`.
- **Tenant-scoped GRC APIs** — risks, alerts, incidents, and control mappings, all filtered by the authenticated user's `organization_id`.
- **Authentication** — Neon Auth JWT (EdDSA) verified by FastAPI, then resolved to a local RiskBridge `User`; no local provisioning or RBAC yet.
- **One end-to-end demo** — JSON alert upload → parse → rerank 199 framework controls with `nvidia/nemotron-3.5-rerank-8b` → top 5 suggestions → business explanation and actions with `nvidia/nemotron-3.5-bolt-e4b`.
- **Next.js frontend** — landing page and `/dashboard` AI Control Mapping Demo screen.
- **Docker Compose** — backend on `8000`, frontend on `3000`, both on the default Compose network.

---

## Architecture

```
Browser (Next.js :3000)
   │  /api/demo/scan  ── Next.js rewrite ──▶  http://backend:8000/demo/scan
   ▼
FastAPI backend (:8000)
   ├── parse alert (in memory only)
   ├── PostgreSQL / Neon  ── 199 Control + Framework rows
   ├── NVIDIA Rerank 8B    ── one request, one query + 199 passages
   ├── NVIDIA Bolt E4B     ── one request, structured explanation + actions
   └── response (no database writes)
```

Protected endpoints use the same backend directly with a bearer token. The NVIDIA API key stays server-side.

---

## Repository layout

| Path | Purpose |
|---|---|
| `backend/src/backend/api/` | FastAPI routers: `frameworks`, `risks`, `alerts`, `incidents`, `demo` |
| `backend/src/backend/models/` | SQLAlchemy models (tenant data + global framework reference data) |
| `backend/src/backend/schemas/` | Pydantic request/response schemas |
| `backend/src/backend/services/control_matching.py` | Nemotron reranker service (one request, top 5) |
| `backend/src/backend/services/insights.py` | Nemotron Bolt business-analysis service |
| `backend/src/backend/core/` | Settings, database engine/session, JWT verification |
| `backend/migrations/` | Alembic migrations |
| `backend/src/backend/scripts/` | NIST and ISO seeders |
| `backend/src/backend/data/` | Seeder datasets (gitignored; see below) |
| `client/risk_bridge/app/` | Next.js App Router pages: `/`, `/dashboard` |
| `client/risk_bridge/components/dashboard/` | Demo screen and application shell |
| `demo/ssh-bruteforce-alert.json` | Synthetic Wazuh-style sample alert |
| `learning/` | Durable notes, mistakes, open questions, session reviews |

---

## Quick start

1. **Configure environment**

   ```bash
   cp .env.example .env
   # fill DATABASE_URL, NEON_AUTH_BASE_URL, NEON_AUTH_JWKS_URL, NVIDIA_AI_API_KEY
   ```

   `NVIDIA_AI_API_KEY_2` exists in the example file from an early playground script; current code does **not** use it.

2. **Start both services**

   ```bash
   docker compose up --build
   ```

   - Landing page: <http://localhost:3000>
   - Demo dashboard: <http://localhost:3000/dashboard>
   - Backend health: <http://localhost:8000/health>
   - Swagger docs: <http://localhost:8000/docs>

3. **Seed the framework catalog** (only needed on a fresh database)

   Place `csf-export.json` (official NIST CSF Reference Tool export) and `iso-27001-annex-a.json` (third-party summaries) in `backend/src/backend/data/`. This directory is gitignored.

   ```bash
   cd backend
   PYTHONPATH=src .venv/bin/python src/backend/scripts/seed_frameworks.py
   PYTHONPATH=src .venv/bin/python src/backend/scripts/seed_iso_27001.py
   ```

   Both seeders are idempotent. The ISO dataset is **third-party summarized data, not official ISO normative text**.

---

## Running the demo

Open <http://localhost:3000/dashboard>, upload `demo/ssh-bruteforce-alert.json`, and click **Scan with AI**.

The single scan performs exactly:

1. one `nvidia/nemotron-3.5-rerank-8b` request (`POST https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking`) ranking all 199 controls;
2. one `nvidia/nemotron-3.5-bolt-e4b` request (`POST https://integrate.api.nvidia.com/v1/chat/completions`) producing a validated, structured business explanation.

Equivalent curl through the frontend proxy:

```bash
curl -X POST http://localhost:3000/api/demo/scan \
  -H 'Content-Type: application/json' \
  --data-binary @demo/ssh-bruteforce-alert.json
```

Direct backend equivalent: `http://localhost:8000/demo/scan`.

The frontend rewrite is defined in `client/risk_bridge/next.config.ts` and can be pointed at a different backend with `BACKEND_URL` (defaults to `http://backend:8000` inside Docker).

---

## API overview

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/`, `/health` | no | Status |
| GET | `/frameworks` | no | List frameworks |
| GET | `/frameworks/{framework_id}/controls` | no | List controls for one framework |
| POST | `/alerts` | bearer | Manually ingest a Wazuh-style alert |
| GET | `/alerts`, `/alerts/{alert_id}` | bearer | List / read tenant alerts |
| POST | `/alerts/{alert_id}/convert` | bearer | Convert an alert into an incident |
| GET | `/incidents`, `/incidents/{incident_id}` | bearer | List / read tenant incidents |
| POST | `/incidents/{id}/suggest-controls` | bearer | Rerank and save `SUGGESTED` mappings |
| GET | `/incidents/{id}/control-mappings` | bearer | Read suggested mappings |
| GET/POST/PATCH/DELETE | `/risks`, `/risks/{risk_id}` | bearer | Tenant-scoped risk register |
| POST | `/demo/scan` | **no** | Demo-only alert analysis; no database writes |

Protected endpoints require `Authorization: Bearer <Neon Auth JWT>`, and the token's `sub` must match a row in the local `users` table. `/demo/scan` is intentionally unauthenticated for the university demo; authentication was **not** removed from any other endpoint.

---

## AI guardrails

- The reranker answers **"Which controls are most relevant?"** and returns raw logits. A logit is a ranking score, **not** a probability or compliance confidence.
- Bolt answers **"What does this mean, and what should we do?"** It must separate `observed_facts` from `potential_business_impact` and return only `recommended_actions`.
- The backend validates the structured JSON, caps list lengths, and ignores unsupported fields.
- No compliance verdict, breach claim, data-theft claim, or regulatory violation is generated.
- Mappings are always `SUGGESTED`; `validated_by` stays `NULL` until a human reviews them. There is no VALIDATE/REJECT endpoint yet.
- A reranker failure yields 503 and Bolt is not called. A Bolt failure preserves the valid reranker results and marks analysis unavailable.
- Demo scans do not write alerts, incidents, risks, or mappings.

---

## Tests and checks

```bash
# Backend (from repo root)
cd backend
PYTHONPATH=src .venv/bin/python -m pytest tests -q
.venv/bin/ruff check --ignore B008 src tests

# Frontend
cd ../client/risk_bridge
npx tsc --noEmit
npm run build
```

`npm run lint` currently reports two pre-existing shadcn hook warnings in `components/ui/carousel.tsx` and `hooks/use-mobile.ts`; they are not part of the demo flow.

---

## Current limitations / next steps

- No user provisioning screen: a valid Neon Auth identity must already have a local `User` row.
- No frontend login; bearer tokens are not wired into the Next.js client.
- No real Wazuh connection — upload is manual and synthetic.
- No VALIDATE/REJECT workflow or remediation tracking UI.
- No embeddings, vector search, or RAG; the full 199-control catalog is reranked in one request.
- No risk scoring/heatmaps in the demo.
- Neon Auth issuer/audience verification is not yet enabled (only signature, expiry, and EdDSA algorithm are checked).

See `learning/` for the reasoning behind these decisions and the open questions.

---

## Security notes

- Secrets live only in `.env` / container environment and are never committed.
- The demo endpoint never returns the NVIDIA API key.
- Multi-tenant tables carry `organization_id`; framework reference data is global by design.
- Local host Python from `backend/.venv` needs `SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt` for HTTPS verification on this machine; the Docker backend image already has a valid CA bundle.
