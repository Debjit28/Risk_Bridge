# Diagram 05 — Sequence Diagram

## 1. Purpose
Shows the exact chronological message exchange across Browser, Next.js Proxy, FastAPI, Neon Auth, Neon PostgreSQL, and NVIDIA NIM during an authenticated AI GRC Analysis scan and subsequent Scan History retrieval.

## 2. Actual Components / Actors
- `Analyst` (Browser)
- `NextJS` (`:3000` rewrite proxy)
- `FastAPI` (`:8000` `/analysis/scans`)
- `NeonAuth` (`NEON_AUTH_JWKS_URL`)
- `NeonDB` (PostgreSQL)
- `NemotronRerank` (`nvidia/nemotron-3.5-rerank-8b`)
- `NemotronBolt` (`nvidia/nemotron-3.5-bolt-e4b`)

## 3. Mermaid Source

```mermaid
sequenceDiagram
    actor Analyst
    participant NextJS as Next.js Proxy (:3000)
    participant FastAPI as FastAPI (:8000)
    participant NeonAuth as Neon Auth (JWKS)
    participant NeonDB as Neon PostgreSQL
    participant Rerank as Nemotron Rerank 8B
    participant Bolt as Nemotron Bolt E4B

    Analyst->>NextJS: POST /api/protected/analysis/scans (Bearer JWT + JSON)
    NextJS->>FastAPI: POST /analysis/scans (Bearer JWT + JSON)
    FastAPI->>NeonAuth: Fetch/Read cached JWKS public key
    FastAPI->>FastAPI: Verify EdDSA JWT + resolve User (get_current_db_user)
    FastAPI->>FastAPI: parse_alert() & usable_context()
    FastAPI->>NeonDB: Find or insert SecurityAlert (commit evidence first)
    FastAPI->>NeonDB: SELECT 199 Controls + Frameworks
    FastAPI->>Rerank: POST query + 199 control passages
    Rerank-->>FastAPI: Top 5 indices + raw logits
    FastAPI->>Bolt: POST observed facts + top 5 controls
    Bolt-->>FastAPI: Structured JSON analysis
    FastAPI->>NeonDB: INSERT AnalysisScan (status=COMPLETED)
    FastAPI-->>NextJS: 200 OK (AnalysisScanResponse)
    NextJS-->>Analyst: Render ScanReport

    Note over Analyst,NeonDB: Later on /scan-history (Zero NVIDIA calls)
    Analyst->>NextJS: GET /api/protected/analysis/scans/{id}
    NextJS->>FastAPI: GET /analysis/scans/{id}
    FastAPI->>NeonDB: SELECT AnalysisScan WHERE org_id & initiated_by_user_id
    FastAPI-->>Analyst: 200 OK (Saved ScanReport)
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge AI Scan & History Sequence Diagram

actor Analyst
participant "Next.js Proxy" as NextJS
participant "FastAPI Backend" as FastAPI
participant "Neon Auth JWKS" as NeonAuth
database "Neon PostgreSQL" as NeonDB
participant "Nemotron Rerank 8B" as Rerank
participant "Nemotron Bolt E4B" as Bolt

Analyst -> NextJS : POST /api/protected/analysis/scans (JWT + Alert JSON)
NextJS -> FastAPI : POST /analysis/scans (JWT + Alert JSON)
FastAPI -> NeonAuth : Fetch/Cache EdDSA Public Key
FastAPI -> FastAPI : Verify JWT & resolve local User
FastAPI -> FastAPI : parse_alert() (<= 256 KB, bounded keys)
FastAPI -> NeonDB : Commit SecurityAlert (before AI)
FastAPI -> NeonDB : Query 199 Controls & Frameworks
FastAPI -> Rerank : POST query + 199 passages
Rerank --> FastAPI : Top 5 controls + raw logits
FastAPI -> Bolt : POST observed facts + top 5 controls
Bolt --> FastAPI : Validated JSON summary & actions
FastAPI -> NeonDB : INSERT AnalysisScan (COMPLETED)
FastAPI --> NextJS : 200 AnalysisScanResponse
NextJS --> Analyst : Display ScanReport

== Reopening Saved Scan History ==
Analyst -> NextJS : GET /api/protected/analysis/scans/{id}
NextJS -> FastAPI : GET /analysis/scans/{id}
FastAPI -> NeonDB : SELECT WHERE org_id AND user_id
NeonDB --> FastAPI : Saved AnalysisScan + SecurityAlert
FastAPI --> Analyst : 200 AnalysisScanResponse (No NVIDIA calls)
@enduml
```

## 5. Plain-English Explanation
When an analyst runs an AI scan, Next.js forwards the request and JWT to FastAPI. FastAPI verifies the token, saves the security alert first, loads the 199 controls, calls Nemotron Rerank to get the top 5 controls, calls Nemotron Bolt for the business summary, saves the completed scan, and returns the report. Later, when reopening Scan History, FastAPI reads directly from PostgreSQL without contacting NVIDIA.

## 6. Viva Explanation
This sequence demonstrates two critical architectural guarantees: (1) **evidence-before-inference** (the alert is committed prior to calling NVIDIA), and (2) **cost/latency isolation** (historical scans load straight from `analysis_scans` with zero external AI requests, enforced by both `organization_id` and `initiated_by_user_id`).

## 7. Report Caption
*Fig. 3.5 Sequence Diagram of the authenticated AI GRC Analysis execution and persisted Scan History retrieval.*

## 8. PPT Caption
*Request Sequence: Authenticated AI Scan & Zero-AI History Replay*
