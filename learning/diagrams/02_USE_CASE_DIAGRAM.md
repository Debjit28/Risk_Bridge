# Diagram 02 — Use Case Diagram

## 1. Purpose
Defines all user-facing and system-actor interactions implemented in the final RiskBridge application (Level 2 Use Case view required by UPES SRS Section 2.4 & Chapter 3).

## 2. Actual Components / Actors
- **Analyst (Primary Actor):** Authenticated user (`role="analyst"`) interacting through the Next.js UI.
- **Neon Auth (External Actor):** Issues EdDSA JWTs and serves JWKS public keys.
- **NVIDIA NIM Services (External Actor):** Provides `nemotron-3.5-rerank-8b` and `nemotron-3.5-bolt-e4b` inference.

*(Note: No separate Admin or Auditor actor exists in the final MVP because RBAC is not implemented.)*

## 3. Mermaid Source

```mermaid
flowchart LR
    Analyst(["Security / GRC Analyst"])
    NeonAuth(["Neon Auth (IdP)"])
    Nvidia(["NVIDIA NIM APIs"])

    subgraph RB["RiskBridge Platform"]
        UC1["Sign Up / Sign In & Provision Tenant"]
        UC2["View GRC Overview Dashboard"]
        UC3["Browse & Search Framework Catalog\n(106 NIST + 93 ISO)"]
        UC4["Upload Wazuh JSON & Run AI Analysis"]
        UC5["View Saved Scan History"]
        UC6["View Alerts & Convert to Incident"]
        UC7["Inspect Incidents & Suggested Mappings"]
        UC8["Create / Edit / Delete Risks (5x5)"]
        UC9["Inspect Interactive 5x5 Risk Matrix"]
    end

    Analyst --> UC1
    Analyst --> UC2
    Analyst --> UC3
    Analyst --> UC4
    Analyst --> UC5
    Analyst --> UC6
    Analyst --> UC7
    Analyst --> UC8
    Analyst --> UC9

    UC1 -.->|"verifies identity"| NeonAuth
    UC4 -.->|"reranks 199 controls\n& summarizes impact"| Nvidia
```

## 4. PlantUML Source

```plantuml
@startuml
left to right direction
title RiskBridge Use Case Diagram

actor "Security / GRC Analyst" as Analyst
actor "Neon Auth (IdP)" as NeonAuth
actor "NVIDIA NIM Services" as Nvidia

rectangle "RiskBridge System" {
  usecase "Sign Up / Sign In & Provision Account" as UC1
  usecase "View GRC Overview Dashboard" as UC2
  usecase "Browse & Search 199 Framework Controls" as UC3
  usecase "Upload Wazuh JSON & Run AI GRC Analysis" as UC4
  usecase "Reopen Saved Scan History" as UC5
  usecase "Inspect Security Alerts & Convert to Incident" as UC6
  usecase "View Incidents & Suggested Control Mappings" as UC7
  usecase "Manage Risk Register (Create/Edit/Delete)" as UC8
  usecase "Inspect Interactive 5x5 Risk Matrix" as UC9
}

Analyst --> UC1
Analyst --> UC2
Analyst --> UC3
Analyst --> UC4
Analyst --> UC5
Analyst --> UC6
Analyst --> UC7
Analyst --> UC8
Analyst --> UC9

UC1 ..> NeonAuth : <<uses>>
UC4 ..> Nvidia : <<uses>>
@enduml
```

## 5. Plain-English Explanation
The diagram shows everything a RiskBridge analyst can actually do: sign in, view dashboard metrics, search NIST/ISO controls, upload Wazuh alerts for AI analysis, review past scans, triage alerts into incidents, inspect suggested control mappings, and manage risks on the 5×5 matrix. Neon Auth and NVIDIA NIM act as supporting external systems.

## 6. Viva Explanation
Notice there is only one human actor (`Security / GRC Analyst`) because full multi-role RBAC (`admin`, `auditor`) is future scope. Also notice `Scan History` does **not** connect to NVIDIA NIM because saved reports are loaded strictly from Neon PostgreSQL.

## 7. Report Caption
*Fig. 3.2 Use Case Diagram illustrating implemented analyst workflows and external integrations with Neon Auth and NVIDIA NIM.*

## 8. PPT Caption
*RiskBridge Use Case Model (Implemented MVP Scope)*
