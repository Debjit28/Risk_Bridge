# Diagram 01 — System Architecture

## 1. Purpose
Illustrates the runtime architecture of RiskBridge, showing how the Next.js frontend, FastAPI backend, Neon Auth, Neon PostgreSQL, and NVIDIA NIM cloud APIs interact across container and cloud boundaries.

## 2. Actual Components / Actors
- **Analyst Browser** (Client)
- **Next.js 16 Frontend (`riskbridge-frontend`, `:3000`)** with `/api/protected/*` and `/api/demo/*` server rewrites
- **FastAPI Backend (`riskbridge-backend`, `:8000`)** containing `core/security.py`, `services/alert_normalization.py`, `services/risk_scoring.py`, `services/control_matching.py`, `services/insights.py`
- **Neon Auth** (Managed Better Auth + JWKS endpoint)
- **Neon PostgreSQL** (9 tables: 2 global framework reference + 7 tenant-scoped operational)
- **NVIDIA Nemotron 3.5 Rerank 8B** (`ai.api.nvidia.com`)
- **NVIDIA Nemotron 3.5 Bolt E4B** (`integrate.api.nvidia.com`)

## 3. Mermaid Source

```mermaid
flowchart TB
    User["Security / GRC Analyst\n(Web Browser)"]

    subgraph Docker["Docker Compose Network"]
        FE["Next.js 16 Frontend (:3000)\nApp Router · SessionGuard · Recharts\nRewrite: /api/protected/* -> backend:8000/*"]
        BE["FastAPI Backend (:8000)\nEdDSA JWT Guard · Alert Normalizer\nDeterministic Risk Engine · AI Orchestrator"]
    end

    subgraph Cloud["Managed Cloud Services"]
        NA["Neon Auth\n(Managed Better Auth + JWKS)"]
        DB[("Neon PostgreSQL\n9 Tables (199 Controls + Tenant Data)")]
        NV_R["NVIDIA NIM Reranker\nnvidia/nemotron-3.5-rerank-8b"]
        NV_B["NVIDIA NIM LLM\nnvidia/nemotron-3.5-bolt-e4b"]
    end

    User <-->|"Sign-in / Sign-up\n(@neon/auth)"| NA
    User <-->|"HTTP / JSON\n+ Bearer EdDSA JWT"| FE
    FE <-->|"Internal HTTP"| BE
    BE -->|"Fetch Public Keys (JWKS)"| NA
    BE <-->|"SQLAlchemy + Psycopg 3 (TLS)"| DB
    BE -->|"1 POST: Query + 199 Controls"| NV_R
    BE -->|"1 POST: Facts + Top 5 Controls"| NV_B
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Final System Architecture
skinparam componentStyle rectangle

actor "Security / GRC Analyst" as Analyst

node "Docker Compose" {
  component "Next.js 16 Frontend (:3000)\nApp Router & /api/protected Proxy" as FE
  component "FastAPI Backend (:8000)\nJWT Guard, Risk Engine, AI Orchestrator" as BE
}

cloud "External Cloud Services" {
  component "Neon Auth\n(Better Auth + JWKS)" as NA
  database "Neon PostgreSQL\n(9 Tables: 199 Controls + Tenant Data)" as DB
  component "NVIDIA NIM\nnemotron-3.5-rerank-8b" as Rerank
  component "NVIDIA NIM\nnemotron-3.5-bolt-e4b" as Bolt
}

Analyst <--> NA : Sign-Up / Sign-In (EdDSA JWT)
Analyst <--> FE : HTTPS / JSON + Bearer Token
FE <--> BE : Internal Rewrite Proxy
BE --> NA : JWKS Public Key Fetch
BE <--> DB : SQLAlchemy / Psycopg3 (TLS)
BE --> Rerank : 1 POST (199 Passages)
BE --> Bolt : 1 POST (Facts + Top 5)
@enduml
```

## 5. Plain-English Explanation
The user signs in with Neon Auth and interacts with the Next.js frontend. Next.js forwards protected API calls to FastAPI inside Docker, attaching the user's bearer token. FastAPI verifies the token using Neon Auth's public keys, reads and writes tenant-isolated data in Neon PostgreSQL, and makes server-side calls to NVIDIA Nemotron models using secret API keys stored only on the backend.

## 6. Viva Explanation
This architecture separates presentation (Next.js), deterministic business logic and security enforcement (FastAPI), managed identity (Neon Auth), relational storage (Neon PostgreSQL), and stateless advisory AI (NVIDIA NIM). Secrets like `DATABASE_URL` and `NVIDIA_AI_API_KEY` never leave the backend container, and no local PostgreSQL or vector database container is required.

## 7. Report Caption
*Fig. 3.1 Final System Architecture of RiskBridge showing containerized Next.js/FastAPI services and cloud integrations with Neon Auth, Neon PostgreSQL, and NVIDIA NIM.*

## 8. PPT Caption
*RiskBridge Containerized Architecture (Next.js 16 + FastAPI + Neon + NVIDIA Nemotron)*
