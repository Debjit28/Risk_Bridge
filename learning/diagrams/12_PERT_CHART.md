# Diagram 12 — PERT Chart & Project Schedule

## 1. Purpose
Provides the Project Evaluation and Review Technique (PERT) / dependency schedule explicitly required by UPES `Projec Report Format.docx` (`Fig. 1.1 Pert Chart`) and `Report or Presentation writing guidelines.docx` (`Schedule (PERT Chart)`).

*(Note: Exact calendar dates are marked `HUMAN INPUT REQUIRED` so the student can align them with their official UPES academic semester dates.)*

## 2. Actual Project Phases (Verified from Git History & Architecture Milestones)
- **T1:** Literature Review, GRC Domain Modeling & SRS (`[DATES: HUMAN INPUT REQUIRED]`)
- **T2:** Core Infrastructure — FastAPI, Neon PostgreSQL, SQLAlchemy/Alembic & EdDSA JWT Security (`[DATES: HUMAN INPUT REQUIRED]`)
- **T3:** Database Schema (9 Tables) & Official NIST CSF 2.0 (106) + ISO 27001 (93) Seeding (`[DATES: HUMAN INPUT REQUIRED]`)
- **T4:** Alert Normalization, Incident Triage & Deterministic 5×5 Risk Engine (`[DATES: HUMAN INPUT REQUIRED]`)
- **T5:** Two-Stage NVIDIA Nemotron AI Pipeline (`rerank-8b` + `bolt-e4b`) & `AnalysisScan` Persistence (`[DATES: HUMAN INPUT REQUIRED]`)
- **T6:** Next.js 16 Frontend (11 Routes, Neon Auth, Recharts Dashboard, 5×5 Matrix, Scan History) (`[DATES: HUMAN INPUT REQUIRED]`)
- **T7:** Containerization (Docker Compose), Automated Testing (99 `pytest` + `tsc`) & Final Documentation (`[DATES: HUMAN INPUT REQUIRED]`)

## 3. Mermaid Source

```mermaid
flowchart LR
    T1["T1: Domain Analysis,\nNIST/ISO Study & SRS"] --> T2["T2: FastAPI Core,\nNeon DB & EdDSA Auth"]
    T2 --> T3["T3: 9-Table Schema &\n199-Control Seeders"]
    T3 --> T4["T4: Alert Normalization,\nIncidents & Risk Engine"]
    T3 --> T5["T5: NVIDIA Nemotron\nRerank & Bolt Pipeline"]
    T4 --> T6["T6: Next.js 16 UI,\n5x5 Matrix & Scan History"]
    T5 --> T6
    T6 --> T7["T7: Docker Compose,\n99 Pytest Cases & Report"]

    style T1 stroke:#38bdf8
    style T2 stroke:#38bdf8
    style T3 stroke:#38bdf8
    style T5 stroke:#38bdf8
    style T6 stroke:#38bdf8
    style T7 stroke:#38bdf8
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Project PERT / Dependency Network
left to right direction

rectangle "T1: GRC Research &\nSRS Specification\n[Duration: HUMAN INPUT]" as T1
rectangle "T2: FastAPI Core,\nNeon DB & JWT Auth\n[Duration: HUMAN INPUT]" as T2
rectangle "T3: 9-Table Migrations\n& 199-Control Seeders\n[Duration: HUMAN INPUT]" as T3
rectangle "T4: Alerts, Incidents &\n5x5 Risk Engine\n[Duration: HUMAN INPUT]" as T4
rectangle "T5: NVIDIA Rerank 8B\n& Bolt E4B Pipeline\n[Duration: HUMAN INPUT]" as T5
rectangle "T6: Next.js 16 Frontend\n(11 Routes + Charts)\n[Duration: HUMAN INPUT]" as T6
rectangle "T7: Docker Compose,\n99 Tests & Final Report\n[Duration: HUMAN INPUT]" as T7

T1 --> T2
T2 --> T3
T3 --> T4
T3 --> T5
T4 --> T6
T5 --> T6
T6 --> T7
@enduml
```

## 5. Plain-English Explanation
The PERT chart shows the logical order and critical path of building RiskBridge: starting from GRC research and core database/auth setup (`T1`–`T2`), moving to schema migrations and seeding 199 framework controls (`T3`), building backend risk/triage and AI services in parallel (`T4` and `T5`), integrating them in the Next.js frontend (`T6`), and finalizing Docker deployment, 99 automated tests, and the UPES report (`T7`).

## 6. Viva Explanation
The **Critical Path** runs through `T1 → T2 → T3 → T5 → T6 → T7` because frontend AI Analysis & Scan History (`T6`) depend directly on both the seeded 199-control catalog (`T3`) and the NVIDIA Nemotron integration (`T5`), while `T4` (Risk Register & Alert Conversion) could be developed in parallel after `T3`.

## 7. Report Caption
*Fig. 1.1 PERT Chart showing RiskBridge development milestones, parallel tracks, and critical path.*

## 8. PPT Caption
*Project Schedule & Critical Path (PERT Overview)*
