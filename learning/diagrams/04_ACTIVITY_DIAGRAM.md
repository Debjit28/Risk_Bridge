# Diagram 04 — Activity Diagram

## 1. Purpose
Shows the step-by-step control flow and decision branches of the RiskBridge end-to-end GRC workflow—from sign-in and Wazuh JSON alert upload through AI scanning, scan persistence, optional incident conversion, and deterministic 5×5 risk assessment.

## 2. Actual Components / Actors
- **Analyst** (Human decisions: login, JSON upload, alert triage, likelihood/impact input)
- **Next.js + FastAPI Backend** (Validation, DB persistence, deterministic risk math)
- **NVIDIA Nemotron Rerank 8B & Bolt E4B** (Advisory ranking & explanation)

## 3. Mermaid Source

```mermaid
flowchart TD
    Start([Start]) --> SignIn["Analyst Signs In via Neon Auth\n& Provisions Local User/Org"]
    SignIn --> Upload["Upload Wazuh-style JSON Alert\n(<= 256 KB) on /ai-analysis"]
    Upload --> Valid{"Valid JSON object &\nusable context?"}
    Valid -- No --> Err422["Return 400 / 413 / 422 Error\n(No DB Write, No AI Call)"]
    Err422 --> Stop([End])

    Valid -- Yes --> SaveAlert["Normalize & Commit SecurityAlert\n(Evidence preserved before AI)"]
    SaveAlert --> LoadCatalog["Load 199 Controls\n(106 NIST + 93 ISO)"]
    LoadCatalog --> Rerank["Call Nemotron 3.5 Rerank 8B\n(10s timeout, top 5)"]
    Rerank --> RerankOK{"Rerank succeeded?"}

    RerankOK -- No --> SaveFailed["Persist AnalysisScan (status=FAILED)\nSkip Bolt, Return 503"]
    SaveFailed --> Stop

    RerankOK -- Yes --> Bolt["Call Nemotron 3.5 Bolt E4B\n(45s timeout, grounded JSON)"]
    Bolt --> BoltOK{"Bolt succeeded?"}
    BoltOK -- No --> SavePartial["Persist AnalysisScan (status=PARTIAL)\nKeep Top 5 Controls, Return 200"]
    BoltOK -- Yes --> SaveComplete["Persist AnalysisScan (status=COMPLETED)\nReturn Full Report (200)"]

    SavePartial --> Review["Analyst Reviews Report / Scan History"]
    SaveComplete --> Review
    Review --> Convert{"Human converts alert\nto Incident?"}
    Convert -- Yes --> MakeInc["POST /alerts/{id}/convert\nCreate OPEN Incident"]
    Convert -- No --> RiskCheck
    MakeInc --> RiskCheck{"Human assesses\norganizational Risk?"}
    RiskCheck -- Yes --> RiskForm["Select Likelihood (1-5) & Impact (1-5)\nBackend computes Score & Level"]
    RiskForm --> Dashboard["View Risk Matrix & GRC Overview"]
    RiskCheck -- No --> Dashboard
    Dashboard --> Stop
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge End-to-End Activity Diagram
start
:Analyst signs in via Neon Auth\nand provisions local User/Org;
:Upload Wazuh JSON alert (<= 256 KB);
if (Valid JSON & usable security context?) then (no)
  :Return 400 / 413 / 422 (No AI call, no DB write);
  stop
else (yes)
  :Normalize & commit SecurityAlert before AI;
  :Load 199 Framework Controls (106 NIST + 93 ISO);
  :Call NVIDIA Nemotron 3.5 Rerank 8B;
  if (Rerank returned controls?) then (no)
    :Save AnalysisScan (FAILED), skip Bolt, return 503;
    stop
  else (yes)
    :Call NVIDIA Nemotron 3.5 Bolt E4B;
    if (Bolt returned valid JSON?) then (yes)
      :Save AnalysisScan (COMPLETED);
    else (no)
      :Save AnalysisScan (PARTIAL, keep top 5 controls);
    endif
  endif
endif
:Analyst reviews report & Scan History;
if (Analyst converts alert to Incident?) then (yes)
  :Create OPEN Incident & mark alert CONVERTED;
endif
if (Analyst creates/updates Risk?) then (yes)
  :Enter Likelihood (1-5) & Impact (1-5);
  :Backend computes Risk Score = Likelihood * Impact;
endif
:View Risk Matrix & GRC Overview;
stop
@enduml
```

## 5. Plain-English Explanation
The activity diagram shows how RiskBridge moves safely from an uploaded alert file to GRC decisions. First, the alert is checked and saved in the database so evidence is never lost. Next, the AI ranks controls and writes a business summary—degrading gracefully if either NVIDIA model fails. Finally, the human analyst decides whether to convert the alert into an incident or record a 5×5 risk.

## 6. Viva Explanation
Key engineering highlights in this activity flow: (1) early input validation rejects bad files before wasting AI quota, (2) `SecurityAlert` commits *before* external API calls (fail-safe evidence preservation), and (3) `FAILED` vs `PARTIAL` vs `COMPLETED` branches prevent total failure if Bolt times out.

## 7. Report Caption
*Fig. 3.4 Activity Diagram depicting validation, evidence-first persistence, two-stage AI inference, and human-controlled triage/risk workflows.*

## 8. PPT Caption
*End-to-End RiskBridge Activity & Failure-Handling Flow*
