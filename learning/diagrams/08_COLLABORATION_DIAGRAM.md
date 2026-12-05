# Diagram 08 — Collaboration Diagram (Communication Diagram)

## 1. Purpose
Shows numbered object interactions and Inter-Process Communication (IPC) between frontend, proxy, backend services, database, and external cloud providers (explicitly required for Major Project by UPES Mid-Term Rubric Slide 7).

## 2. Actual Components / Actors
- `:AnalystBrowser`
- `:NextJSProxy` (`next.config.ts` rewrite)
- `:AuthClient` (`@neon/auth`)
- `:FastAPIController` (`api/analysis.py` / `core/security.py`)
- `:AlertNormalizer` (`services/alert_normalization.py`)
- `:ControlMatchingService` (`services/control_matching.py`)
- `:InsightsService` (`services/insights.py`)
- `:NeonPostgres` (SQLAlchemy + Psycopg 3)
- `:NvidiaNIM` (Rerank + Bolt)

## 3. Mermaid Source

```mermaid
flowchart LR
    B[":AnalystBrowser"]
    AC[":AuthClient / NeonAuth"]
    NX[":NextJSProxy (:3000)"]
    FA[":FastAPIController (:8000)"]
    AN[":AlertNormalizer"]
    DB[":NeonPostgres"]
    CM[":ControlMatchingService"]
    IN[":InsightsService"]
    NV[":NvidiaNIM"]

    B <-->|"1: signIn() -> EdDSA JWT"| AC
    B -->|"2: POST /api/protected/analysis/scans\n(Bearer JWT + JSON)"| NX
    NX -->|"3: Proxy HTTP -> /analysis/scans"| FA
    FA -->|"4: verify EdDSA JWT (JWKS)"| AC
    FA -->|"5: parse_alert(payload)"| AN
    FA -->|"6: commit SecurityAlert + query 199 Controls"| DB
    FA -->|"7: suggest_controls(199)"| CM
    CM -->|"8: POST rerank-8b"| NV
    FA -->|"9: analyze_event(context, top 5)"| IN
    IN -->|"10: POST bolt-e4b"| NV
    FA -->|"11: INSERT AnalysisScan"| DB
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Collaboration (Communication) Diagram - AI GRC Scan
skinparam linestyle ortho

object ":AnalystBrowser" as B
object ":NeonAuth" as Auth
object ":NextJSProxy" as Proxy
object ":FastAPIController" as API
object ":AlertNormalizer" as Norm
object ":NeonPostgres" as DB
object ":ControlMatchingService" as Rerank
object ":InsightsService" as Bolt
object ":NvidiaNIM" as NV

B -right-> Auth : 1: signIn() / getSession() -> EdDSA JWT
B -down-> Proxy : 2: POST /api/protected/analysis/scans (JWT + JSON)
Proxy -right-> API : 3: Forward HTTP over Docker bridge
API -up-> Auth : 4: Fetch JWKS & verify EdDSA signature
API -down-> Norm : 5: parse_alert(payload)
API -down-> DB : 6: Commit SecurityAlert & load 199 Controls
API -right-> Rerank : 7: suggest_controls(199)
Rerank -down-> NV : 8: POST nemotron-3.5-rerank-8b
API -right-> Bolt : 9: analyze_event(facts, top 5)
Bolt -down-> NV : 10: POST nemotron-3.5-bolt-e4b
API -down-> DB : 11: INSERT AnalysisScan (COMPLETED/PARTIAL/FAILED)
@enduml
```

## 5. Plain-English Explanation
The Collaboration Diagram numbers every message passed between software objects during a scan: browser login (1), Next.js proxy forwarding (2–3), JWT verification (4), alert normalization (5), database persistence of evidence and catalog loading (6), control reranking via NVIDIA (7–8), business analysis via NVIDIA (9–10), and final scan saving (11).

## 6. Viva Explanation
UPES evaluates **Inter-Process Communication (IPC)** specifically via the Collaboration Diagram for Major Projects. In RiskBridge, IPC spans three distinct boundaries: Browser $\leftrightarrow$ Next.js SSR/Proxy (`HTTP/JSON`), Next.js $\leftrightarrow$ FastAPI over Docker bridge networking (`HTTP`), and FastAPI $\leftrightarrow$ Neon PostgreSQL (`TCP/TLS Psycopg3`) & NVIDIA NIM (`HTTPS/REST`).

## 7. Report Caption
*Fig. 3.8 Collaboration Diagram illustrating numbered object interactions and inter-process communication across RiskBridge layers.*

## 8. PPT Caption
*RiskBridge Collaboration & IPC Flow*
