# Diagram 09 — Deployment Diagram

## 1. Purpose
Depicts the physical/containerized runtime deployment topology of RiskBridge (`docker-compose.yml`, `backend/Dockerfile`, `client/risk_bridge/Dockerfile`) and its external cloud dependencies.

## 2. Actual Components / Actors
- **Docker Host (Linux / Developer Workstation / Server)**
  - Container `riskbridge-frontend` (`node:22-bookworm-slim`, port `3000:3000`, `npm run start`)
  - Container `riskbridge-backend` (`python:3.12-slim-bookworm`, port `8000:8000`, `uv run uvicorn backend.main:app`)
- **Cloud Node: Neon Cloud**
  - Neon Serverless PostgreSQL (`DATABASE_URL` over TLS)
  - Neon Auth Service (`NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` over HTTPS)
- **Cloud Node: NVIDIA API Cloud**
  - `ai.api.nvidia.com` (`nvidia/nemotron-3.5-rerank-8b`)
  - `integrate.api.nvidia.com` (`nvidia/nemotron-3.5-bolt-e4b`)

## 3. Mermaid Source

```mermaid
flowchart TB
    subgraph ClientDevice["Client Machine"]
        Browser["Web Browser\n(HTTPS / HTTP :3000)"]
    end

    subgraph Host["Docker Host (Docker Compose Bridge Network)"]
        subgraph FE_Node["Container: riskbridge-frontend\nnode:22-bookworm-slim (Port 3000)"]
            NextApp["Next.js 16 Production Server\nNEXT_PUBLIC_NEON_AUTH_URL\nBACKEND_URL=http://backend:8000"]
        end

        subgraph BE_Node["Container: riskbridge-backend\npython:3.12-slim-bookworm (Port 8000)"]
            Uvicorn["Uvicorn ASGI + FastAPI\nDATABASE_URL, NEON_AUTH_JWKS_URL,\nNVIDIA_AI_API_KEY"]
        end
    end

    subgraph NeonCloud["Neon Cloud"]
        NeonPG[("Neon Serverless PostgreSQL\n9 Tables · Alembic Migrated")]
        NeonAuth["Neon Auth\n(Managed Better Auth + JWKS)"]
    end

    subgraph NvidiaCloud["NVIDIA NIM Cloud"]
        RerankAPI["ai.api.nvidia.com\nnemotron-3.5-rerank-8b"]
        BoltAPI["integrate.api.nvidia.com\nnemotron-3.5-bolt-e4b"]
    end

    Browser -->|"HTTP :3000"| NextApp
    Browser <-->|"HTTPS (@neon/auth)"| NeonAuth
    NextApp -->|"Docker Internal HTTP :8000"| Uvicorn
    Uvicorn <-->|"TLS / psycopg3"| NeonPG
    Uvicorn -->|"HTTPS (JWKS)"| NeonAuth
    Uvicorn -->|"HTTPS (Bearer Key)"| RerankAPI
    Uvicorn -->|"HTTPS (Bearer Key)"| BoltAPI
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Deployment Diagram

node "Client Workstation" {
  artifact "Web Browser" as Browser
}

node "Docker Host (docker-compose.yml)" {
  node "riskbridge-frontend\n[node:22-bookworm-slim]" as FE {
    component "Next.js 16 Server (:3000)\nRewrite Proxy" as NextApp
  }
  node "riskbridge-backend\n[python:3.12-slim-bookworm]" as BE {
    component "Uvicorn + FastAPI (:8000)\nSQLAlchemy + PyJWT" as FastAPIApp
  }
}

cloud "Neon Cloud" {
  database "Neon Serverless PostgreSQL" as PG
  node "Neon Auth (Managed Better Auth)" as Auth
}

cloud "NVIDIA NIM Cloud" {
  node "ai.api.nvidia.com\n(nemotron-3.5-rerank-8b)" as NV1
  node "integrate.api.nvidia.com\n(nemotron-3.5-bolt-e4b)" as NV2
}

Browser --> NextApp : HTTP :3000
Browser <--> Auth : HTTPS (@neon/auth)
NextApp --> FastAPIApp : Internal Bridge :8000
FastAPIApp <--> PG : PostgreSQL/TLS (psycopg3)
FastAPIApp --> Auth : HTTPS (JWKS fetch)
FastAPIApp --> NV1 : HTTPS (POST Rerank)
FastAPIApp --> NV2 : HTTPS (POST Chat Completions)
@enduml
```

## 5. Plain-English Explanation
RiskBridge runs in two Docker containers: one for the Next.js frontend (port 3000) and one for the FastAPI backend (port 8000). There is no local database container—the backend connects securely over the internet to Neon's cloud PostgreSQL database, Neon Auth, and NVIDIA's cloud AI endpoints.

## 6. Viva Explanation
The frontend uses a multi-stage Dockerfile (`deps` $\rightarrow$ `builder` $\rightarrow$ `runner`) to minimize production image size and bakes in `NEXT_PUBLIC_NEON_AUTH_URL` at build time. The backend uses `uv sync --frozen --no-dev` for deterministic Python packaging and includes Linux system CA certificates needed for TLS verification to Neon and NVIDIA.

## 7. Report Caption
*Fig. 3.9 Deployment Diagram detailing Docker Compose container nodes and external Neon and NVIDIA cloud services.*

## 8. PPT Caption
*RiskBridge Containerized Deployment Topology*
