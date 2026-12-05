# Diagram 11 — AI Workflow Diagram

## 1. Purpose
Details the exact two-stage NVIDIA Nemotron pipeline (without RAG/pgvector), including input normalization, evidence-first DB commit, grounding boundaries, raw logit handling, failure degradation, and Scan History persistence.

## 2. Actual Components / Actors
- **Input:** Wazuh-style JSON (`<= 256 KB`)
- **Alert Normalizer:** `alert_normalization.py` (max 8 whitelisted `event_details`)
- **Framework Catalog:** 199 rows (`106` NIST CSF 2.0 + `93` ISO/IEC 27001:2022)
- **Stage 1 AI:** `nvidia/nemotron-3.5-rerank-8b` (direct full-catalog rerank, `10s` timeout)
- **Stage 2 AI:** `nvidia/nemotron-3.5-bolt-e4b` (grounded JSON explanation, `temperature=0`, `45s` timeout)
- **Persistence:** `SecurityAlert` + `AnalysisScan` (`COMPLETED` / `PARTIAL` / `FAILED`)

## 3. Mermaid Source

```mermaid
flowchart TD
    In["Wazuh-style JSON Alert\n(<= 256 KB)"] --> Parse["parse_alert() & usable_context()\nWhitelist up to 8 event_details"]
    Parse --> CommitAlert["Commit SecurityAlert to PostgreSQL\n(Evidence preserved BEFORE AI)"]
    CommitAlert --> Load199["Load ALL 199 Controls from DB\n(106 NIST CSF 2.0 + 93 ISO 27001)\nNO Vector Search / NO RAG"]

    Load199 --> Rerank["Stage 1: NVIDIA Nemotron 3.5 Rerank 8B\n1 POST Request (199 passages, 10s timeout)"]
    Rerank --> CheckR{"Top 5 valid\nrankings?"}

    CheckR -- No --> FailScan["Persist AnalysisScan (status=FAILED)\nSkip Bolt · Return HTTP 503"]

    CheckR -- Yes --> Top5["Top 5 ControlSuggestions\n(Ranked by raw logits; NOT confidence %)"]
    Top5 --> Bolt["Stage 2: NVIDIA Nemotron 3.5 Bolt E4B\nPrompt: Observed Facts + Top 5 Controls\n(temp=0, max_tokens=800, 45s timeout)"]
    Bolt --> Validate["Parse & Validate JSON via BoltAnalysis\nStrip unknown keys; cap lists (5 / 4 / 4)"]
    Validate --> CheckB{"Valid Bolt\nJSON?"}

    CheckB -- No --> PartialScan["Persist AnalysisScan (status=PARTIAL)\nPreserve Top 5 Controls · Return HTTP 200"]
    CheckB -- Yes --> CompleteScan["Persist AnalysisScan (status=COMPLETED)\nBusiness Summary, Facts, Impact, Actions\nReturn HTTP 200"]

    CompleteScan --> History["Reopen anytime on /scan-history\n(0 NVIDIA calls)"]
    PartialScan --> History
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Two-Stage Grounded AI Workflow (Direct Rerank — No RAG)

start
:Receive Wazuh JSON Alert (<= 256 KB);
:Normalize via parse_alert()\n(Whitelist max 8 event_details);
:Commit SecurityAlert to Neon PostgreSQL\n(Evidence preserved before external AI);
:Load all 199 Framework Controls\n(106 NIST CSF 2.0 + 93 ISO/IEC 27001:2022);
note right: NO embeddings, NO pgvector, NO RAG

:Stage 1: POST to nvidia/nemotron-3.5-rerank-8b\n(1 request, 199 passages, 10s timeout);
if (Rerank returned >= 1 valid control?) then (no)
  :Save AnalysisScan(status="FAILED");
  :Skip Bolt & return HTTP 503;
  stop
else (yes)
  :Slice Top 5 controls with raw logits\n(Ranking score only, NOT probability);
  :Stage 2: POST to nvidia/nemotron-3.5-bolt-e4b\n(Observed facts + Top 5, temp=0, 45s timeout);
  if (Bolt returned schema-valid JSON?) then (yes)
    :Save AnalysisScan(status="COMPLETED");
  else (no)
    :Save AnalysisScan(status="PARTIAL")\nPreserve Top 5 controls;
  endif
  :Return AnalysisScanResponse (HTTP 200)\nReopenable in Scan History with 0 AI calls;
endif
stop
@enduml
```

## 5. Plain-English Explanation
First, RiskBridge extracts clean facts from the uploaded alert and saves the alert in PostgreSQL. Next, instead of using a vector database, it sends all 199 framework controls directly to Nemotron Rerank 8B to pick the top 5 most relevant controls. Then it sends those 5 controls and the alert facts to Nemotron Bolt E4B to write a grounded business explanation and action checklist, saving the full result so Scan History never needs to call NVIDIA again.

## 6. Viva Explanation
This diagram answers three common examiner questions at once: (1) **Why no RAG?** Because 199 passages fit in a single reranker request; (2) **How do you prevent hallucinations?** By grounding Bolt strictly in whitelisted facts, stripping extra JSON keys, and separating `observed_facts` from `potential_business_impact`; (3) **How do you handle failures?** `FAILED` (`503`) vs `PARTIAL` (`200`) persistence.

## 7. Report Caption
*Fig. 4.1 Two-Stage AI Control Mapping and Grounded Business Analysis Workflow (Direct Full-Catalog Reranking without RAG).*

## 8. PPT Caption
*Two-Stage Grounded AI Pipeline (Nemotron Rerank 8B + Bolt E4B)*
