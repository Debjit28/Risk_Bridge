# Diagram 06 — Data Flow Diagram (DFD Level 0 & Level 1)

## 1. Purpose
Shows how data enters, transforms, and persists across RiskBridge processes and data stores (Context Level 0 and Expanded Level 1 DFD).

## 2. Actual Components / Actors
- **External Entities:** Analyst, Neon Auth, NVIDIA NIM Cloud
- **Processes (Level 1):** `1.0 Auth & Provisioning`, `2.0 Alert Normalization & Triage`, `3.0 AI Control Mapping & Summary`, `4.0 Deterministic Risk Scoring`, `5.0 Dashboard & Catalog Query`
- **Data Stores:** `D1: Tenant & User Store`, `D2: Security Alerts & Incidents`, `D3: Framework Catalog (199)`, `D4: Analysis Scans`, `D5: Risk Register`

## 3. Mermaid Source

```mermaid
flowchart LR
    %% Level 0 Context + Level 1 Flow
    Analyst(["Analyst"])
    NeonAuth(["Neon Auth"])
    Nvidia(["NVIDIA NIM"])

    P1(("1.0\nAuth &\nProvision"))
    P2(("2.0\nAlert Parse &\nIncident Triage"))
    P3(("3.0\nAI Rerank &\nBolt Summary"))
    P4(("4.0\nDeterministic\nRisk Engine"))
    P5(("5.0\nGRC Overview &\nCatalog Read"))

    D1[("D1: organizations,\nusers")]
    D2[("D2: security_alerts,\nincidents, mappings")]
    D3[("D3: frameworks,\ncontrols (199)")]
    D4[("D4: analysis_scans")]
    D5[("D5: risks")]

    Analyst <-->|"Credentials / JWT"| NeonAuth
    Analyst -->|"Bearer JWT"| P1
    NeonAuth -->|"JWKS Public Keys"| P1
    P1 <-->|"Read/Write User & Org"| D1

    Analyst -->|"Wazuh JSON (<=256 KB)\n/ Convert Request"| P2
    P2 <-->|"Normalized Alert\n& OPEN Incident"| D2

    P2 -->|"Normalized Context"| P3
    D3 -->|"199 Control Passages"| P3
    P3 <-->|"199 Passages / Top 5\nFacts / JSON Analysis"| Nvidia
    P3 -->|"Save Scan Snapshot"| D4
    D4 -->|"Saved Scan Reports"| P5

    Analyst -->|"Likelihood (1-5),\nImpact (1-5)"| P4
    P4 <-->|"Score = L x I,\nRisk Level"| D5

    D2 --> P5
    D3 --> P5
    D5 --> P5
    P5 -->|"Metrics, Matrix,\nCatalog, History"| Analyst
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Level 1 Data Flow Diagram (DFD)

rectangle "Analyst" as Analyst
rectangle "Neon Auth" as NeonAuth
rectangle "NVIDIA NIM" as Nvidia

usecase "1.0 Auth &\nProvisioning" as P1
usecase "2.0 Alert Parse &\nIncident Triage" as P2
usecase "3.0 AI Rerank &\nBolt Summary" as P3
usecase "4.0 Deterministic\nRisk Engine" as P4
usecase "5.0 Dashboard &\nCatalog Query" as P5

database "D1: Organizations & Users" as D1
database "D2: Alerts, Incidents, Mappings" as D2
database "D3: Frameworks & Controls (199)" as D3
database "D4: Analysis Scans" as D4
database "D5: Risk Register" as D5

Analyst <--> NeonAuth : Login / EdDSA JWT
Analyst --> P1 : Bearer JWT
NeonAuth --> P1 : JWKS Public Keys
P1 <--> D1 : User & Org records

Analyst --> P2 : Wazuh JSON / Convert action
P2 <--> D2 : SecurityAlert & Incident

P2 --> P3 : Bounded AlertContext
D3 --> P3 : 199 Framework Controls
P3 <--> Nvidia : Rerank + Bolt JSON
P3 --> D4 : Completed/Partial/Failed Scan

Analyst --> P4 : Title, Desc, Likelihood, Impact
P4 <--> D5 : Computed Score & Level

D2 --> P5
D3 --> P5
D4 --> P5
D5 --> P5
P5 --> Analyst : Metrics, Matrix, History, Catalog
@enduml
```

## 5. Plain-English Explanation
The Data Flow Diagram traces five main data flows: authentication tokens map to local users (`D1`); uploaded Wazuh JSON turns into normalized alerts and optional incidents (`D2`); alert context combines with the 199 controls (`D3`) inside NVIDIA AI and saves snapshots in `D4`; human risk inputs pass through the deterministic calculator into `D5`; and the dashboard reads all stores to display real-time metrics.

## 6. Viva Explanation
In a DFD, processes transform inputs into outputs without storing state themselves—state lives only in `D1`–`D5`. Notice how `3.0 AI Rerank & Bolt Summary` writes to `D4` (`analysis_scans`), while `4.0 Deterministic Risk Engine` operates independently of AI using strict mathematical rules into `D5`.

## 7. Report Caption
*Fig. 3.6 Level 1 Data Flow Diagram showing inputs, transformation processes, and persistent PostgreSQL data stores in RiskBridge.*

## 8. PPT Caption
*RiskBridge Level 1 Data Flow Diagram (DFD)*
