# 04 — Technology Stack

Every technology listed below was verified directly from `backend/pyproject.toml`, `client/risk_bridge/package.json`, `docker-compose.yml`, and `backend/src/` / `client/risk_bridge/`. Unused technologies (such as local pgvector, embeddings, or Celery/Redis) are intentionally omitted.

---

## Verified Technology Matrix

| Technology | Version / Spec | Layer | Purpose | Why RiskBridge Uses It |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js** | `16.4.6` (App Router) | Frontend | Web application framework & server-side API rewrite proxy | Provides clean multi-page routing, SSR/CSR support, and `/api/protected/*` proxy rewriting to hide internal Docker backend routing. |
| **React** | `19.3.0` | Frontend | Component-based UI rendering | Powers interactive modals, drag-and-drop alert upload, 5×5 matrix selection, and stateful dashboards. |
| **TypeScript** | `^5` | Frontend | Static type checking | Prevents API contract mismatches between FastAPI responses and frontend state (`tsc --noEmit` passes with 0 errors). |
| **Tailwind CSS** | `4.3.3` (`@tailwindcss/turbopack`) | Frontend | Utility-first styling | Rapidly builds a dark, restrained security operations UI without heavy CSS overhead. |
| **shadcn/ui + Base UI** | `shadcn ^4.23.1`, `@base-ui/react ^1.9.0` | Frontend | Accessible UI primitives (Dialogs, AlertDialogs, Badges, Tables) | Ensures consistent, accessible modal workflows for Risk CRUD, Alert conversion, and confirmation dialogs. |
| **Recharts** | `^3.8.0` | Frontend | Data visualization | Renders the **Risks by Severity** bar chart on `/dashboard` from real tenant risk counts. |
| **@neon/auth** | `^0.8.2` | Frontend / Auth | Managed Better Auth client SDK | Handles user sign-up, sign-in, sign-out, and session JWT retrieval without storing passwords in RiskBridge. |
| **Python** | `>=3.12` (Docker `3.12-slim-bookworm`; host `3.14.2`) | Backend | Core backend language | Strong ecosystem for FastAPI, SQLAlchemy, Pydantic validation, and JSON/AI orchestration. |
| **uv** | `uv_build >= 0.12.0` | Backend Tooling | Fast Python package & lockfile manager (`uv.lock`) | Provides deterministic dependency resolution and fast reproducible Docker builds (`uv sync --frozen --no-dev`). |
| **FastAPI** | `>=0.162.4` | Backend API | High-performance REST API framework | Automatic OpenAPI/Swagger docs (`/docs`), dependency injection (`Depends`), and strict Pydantic request/response validation. |
| **Uvicorn** | `>=0.54.0` (`[standard]`) | Backend Server | ASGI web server | Runs FastAPI cleanly in Docker on port `8000`. |
| **Pydantic / pydantic-settings** | `>=2.16.2` | Backend Validation / Config | Schema validation & `.env` settings loading | Enforces strict input bounds (e.g., `likelihood`/`impact` 1–5, 256 KB limits) and validates AI JSON outputs. |
| **SQLAlchemy** | `>=2.1.8` (2.x ORM) | Backend Data Access | Declarative ORM (`Mapped`, `mapped_column`) & connection pooling | Type-safe relational mapping, `pool_pre_ping=True` for serverless Neon stability, and `expire_on_commit=False`. |
| **Alembic** | `>=1.20.1` | Database Migrations | Version-controlled schema migrations | Tracks all 9 tables and indexes across 3 reproducible migration revisions. |
| **psycopg[binary]** | `>=3.3.8` (Psycopg 3) | Database Driver | Modern PostgreSQL driver | High-performance native PostgreSQL protocol communication with Neon over TLS. |
| **PyJWT[crypto]** | `>=2.15.1` | Backend Security | JWT decoding & `PyJWKClient` JWKS verification | Verifies Neon Auth **EdDSA** JWT signatures and token expiration (`exp`) using cached public keys. |
| **urllib.request (stdlib)** | Python stdlib | Backend HTTP Client | Outbound HTTPS calls to NVIDIA NIM endpoints | Zero-dependency, timeout-enforced (`10s` rerank, `45s` Bolt) JSON HTTP transport easily monkeypatched in unit tests. |
| **Neon PostgreSQL** | Cloud Serverless Postgres | Database | Primary persistent relational store | Serverless PostgreSQL hosting both the 199-control reference catalog and tenant-scoped operational tables. |
| **Neon Auth** | Managed Better Auth | Identity Provider | Authentication & JWKS key distribution | Offloads password hashing, user registration, and JWT issuance so RiskBridge stores zero credentials. |
| **NVIDIA Nemotron 3.5 Rerank 8B** | `nvidia/nemotron-3.5-rerank-8b` | AI Layer (Stage 1) | Cross-encoder passage reranking | Ranks all 199 NIST/ISO controls against an alert/incident in one API call without requiring a vector database. |
| **NVIDIA Nemotron 3.5 Bolt E4B** | `nvidia/nemotron-3.5-bolt-e4b` | AI Layer (Stage 2) | Grounded business analysis LLM | Generates structured plain-language summaries, observed facts, potential impact, and tiered action plans. |
| **Docker & Docker Compose** | Multi-container setup | Infrastructure | Containerization & service orchestration | Runs `backend` (`:8000`) and `frontend` (`:3000`) consistently across environments. |
| **pytest & httpx** | `pytest >= 9.2.0`, `httpx >= 0.28.1` | Testing | Automated unit & API integration tests | Runs 99 deterministic offline tests using FastAPI `TestClient` and mocked transports/databases. |
| **Ruff & ESLint** | `ruff >= 0.17.4`, `eslint ^9` | Code Quality | Static linting & formatting checks | Audits Python and TypeScript/React code quality. |

---

## Note on Legacy / Unused Items in Repository

- Root `package.json` (`@neon/config`, `@neon/neon-js`) and `neon.ts` (`auth: true`) exist from initial Neon CLI provisioning.
- `backend/src/backend/services/compliance.py` is an unreferenced early NVIDIA multimodal playground script and is **not** imported by any active API or service.
- `NVIDIA_AI_API_KEY_2` in `.env.example` is unused by current source code.
