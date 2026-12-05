# 03 — Final System Architecture

## Architectural Overview

RiskBridge follows a **containerized three-tier cloud-backed architecture**:

1. **Presentation Layer (Next.js 16 Frontend — Port `3000`):**  
   Serves the public landing page, Neon Auth sign-in/sign-up screens, and the authenticated GRC workspace (`/dashboard`, `/risks`, `/risk-matrix`, `/alerts`, `/incidents`, `/frameworks`, `/ai-analysis`, `/scan-history`). All protected API calls pass through `protectedFetch()` (`lib/api.ts`), which attaches the Neon Auth JWT in the `Authorization: Bearer <token>` header and forwards requests via Next.js server-side rewrites (`/api/protected/*` $\rightarrow$ `http://backend:8000/*`).
2. **Application & Intelligence Layer (FastAPI Backend — Port `8000`):**  
   Provides RESTful APIs, EdDSA JWT verification (`PyJWKClient`), bounded Wazuh alert normalization, deterministic 5×5 risk calculation, SQLAlchemy ORM persistence, and server-side orchestration of the two NVIDIA NIM endpoints (`nemotron-3.5-rerank-8b` and `nemotron-3.5-bolt-e4b`). All secrets (`DATABASE_URL`, `NVIDIA_AI_API_KEY`) remain strictly server-side.
3. **Data & Managed Services Layer (Cloud):**
   - **Neon Serverless PostgreSQL:** Stores 9 tables across two logical zones—**Global Reference Catalog** (`frameworks`, `controls`) and **Tenant-Scoped Operational Data** (`organizations`, `users`, `security_alerts`, `incidents`, `risks`, `control_mappings`, `analysis_scans`).
   - **Neon Auth (Managed Better Auth):** Handles user credential storage, session lifecycle, and EdDSA JWT signing, exposing public verification keys via `NEON_AUTH_JWKS_URL`.
   - **NVIDIA NIM Cloud APIs:** Stateless external inference endpoints for passage reranking and structured chat completion.

---

## Component Responsibilities

| Component | Runtime / Location | Key Responsibilities |
| :--- | :--- | :--- |
| **Browser** | Client browser | Renders React UI, stores Neon Auth session, uploads Wazuh JSON (`<= 256 KB`), displays charts/matrices/reports. |
| **Next.js App** | `riskbridge-frontend` container (`:3000`) | Serves SSR/CSR App Router pages, integrates `@neon/auth`, proxies `/api/protected/*` and `/api/demo/*` to FastAPI. |
| **FastAPI API** | `riskbridge-backend` container (`:8000`) | Enforces JWT auth + local `User` lookup, applies `organization_id` filters, executes deterministic risk math, orchestrates AI calls. |
| **Neon Auth** | External managed service (`NEON_AUTH_BASE_URL`) | Registers/authenticates users, issues EdDSA JWTs, publishes public keys at `NEON_AUTH_JWKS_URL`. |
| **Neon PostgreSQL** | External serverless Postgres (`DATABASE_URL`) | Persists all 9 relational tables via SQLAlchemy 2.x + `psycopg` v3 and Alembic migrations. |
| **Framework Catalog** | `frameworks` + `controls` tables | Holds **106** NIST CSF 2.0 outcomes and **93** ISO/IEC 27001:2022 Annex A summaries (**199** total). |
| **NVIDIA Rerank 8B** | `ai.api.nvidia.com` | Ranks all 199 control passages against the alert/incident query in a single POST request and returns top 5 indices + raw logits. |
| **NVIDIA Bolt E4B** | `integrate.api.nvidia.com` | Generates structured JSON (`business_summary`, `observed_facts`, `potential_business_impact`, `recommended_actions`). |
| **AnalysisScan Persistence** | `analysis_scans` table | Stores complete scan results (`COMPLETED` / `PARTIAL` / `FAILED`) per `(organization_id, initiated_by_user_id)` so history needs zero AI calls. |

---

## Complete Data Flow Explanation

1. **Authentication Flow:** Browser signs in directly against Neon Auth (`NEXT_PUBLIC_NEON_AUTH_URL`) $\rightarrow$ receives session token $\rightarrow$ frontend calls `POST /api/protected/auth/provision` $\rightarrow$ FastAPI validates EdDSA signature via Neon JWKS $\rightarrow$ creates/loads local `User` + `Organization` in Neon PostgreSQL.
2. **Protected GRC Read/Write Flow:** Browser calls `protectedFetch(path)` $\rightarrow$ Next.js rewrites `/api/protected/*` to `http://backend:8000/*` $\rightarrow$ FastAPI runs `get_current_db_user` $\rightarrow$ queries/mutates PostgreSQL filtered by `current_user.organization_id`.
3. **AI Analysis & Persistence Flow:** Browser uploads Wazuh JSON to `POST /api/protected/analysis/scans` $\rightarrow$ FastAPI validates size/JSON and normalizes context $\rightarrow$ commits `SecurityAlert` *before* external AI calls (preserving evidence even if NVIDIA fails) $\rightarrow$ queries all 199 `Control` rows $\rightarrow$ calls Nemotron Rerank 8B $\rightarrow$ calls Nemotron Bolt E4B $\rightarrow$ persists `AnalysisScan` $\rightarrow$ returns `AnalysisScanResponse`.
4. **History Replay Flow:** Browser visits `/scan-history` $\rightarrow$ calls `GET /api/protected/analysis/scans` and `GET /api/protected/analysis/scans/{id}` $\rightarrow$ FastAPI fetches saved `AnalysisScan` + linked `SecurityAlert` from PostgreSQL with **zero external NVIDIA API calls**.

---

## System Architecture Diagram (Mermaid)

```mermaid
flowchart LR
    subgraph Client["User Browser"]
        UI["Next.js Web UI\n(App Router + Recharts)"]
    end

    subgraph Docker["Docker Compose Network (riskbridge)"]
        FE["Next.js Server (:3000)\nRewrite Proxy:\n/api/protected/* -> backend:8000/*\n/api/demo/* -> backend:8000/demo/*"]
        BE["FastAPI Backend (:8000)\nJWT Guard · Alert Normalizer\nRisk Engine · AI Orchestrator"]
    end

    subgraph Cloud["External Cloud Services"]
        NA["Neon Auth\n(Managed Better Auth + JWKS)"]
        DB[("Neon PostgreSQL\n9 Tables via SQLAlchemy/Alembic\n199 Controls + Tenant Data")]
        NV1["NVIDIA NIM Reranker\nnvidia/nemotron-3.5-rerank-8b"]
        NV2["NVIDIA NIM LLM\nnvidia/nemotron-3.5-bolt-e4b"]
    end

    UI <-->|"Sign-in / Sign-up\n(@neon/auth)"| NA
    UI <-->|"HTTPS / JSON + Bearer JWT"| FE
    FE <-->|"Internal Docker HTTP"| BE
    BE -->|"Fetch Public Keys (JWKS)"| NA
    BE <-->|"SQL / TLS (psycopg3)"| DB
    BE -->|"1 POST: Query + 199 Controls"| NV1
    BE -->|"1 POST: Facts + Top 5 Controls"| NV2
```

---

## Docker Compose Topology (`docker-compose.yml`)

- **`backend` (`riskbridge-backend`)**: Built from `backend/Dockerfile` (`python:3.12-slim-bookworm` + `uv sync --frozen --no-dev`), runs `uvicorn backend.main:app --host 0.0.0.0 --port 8000`. Receives `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NVIDIA_AI_API_KEY`.
- **`frontend` (`riskbridge-frontend`)**: Multi-stage build from `client/risk_bridge/Dockerfile` (`node:22-bookworm-slim`), injects build-arg `NEXT_PUBLIC_NEON_AUTH_URL`, runs `npm run start -- -H 0.0.0.0 -p 3000`, `depends_on: [backend]`.
- Note: No local PostgreSQL container is used; `docker-compose.yml` was explicitly transitioned to cloud-hosted Neon PostgreSQL.
