# 06 — AI Pipeline

## Overview: Two Separate AI Jobs, Not One

RiskBridge deliberately splits AI assistance into **two specialized NVIDIA Nemotron API calls** with strict input boundaries, schema validation, and failure isolation:

1. **Stage 1 — Control Relevance Reranking (`nvidia/nemotron-3.5-rerank-8b`)**  
   Answers: *"Which of our 199 cataloged NIST CSF 2.0 and ISO/IEC 27001:2022 controls are most relevant to this security event?"*
2. **Stage 2 — Grounded Business Explanation (`nvidia/nemotron-3.5-bolt-e4b`)**  
   Answers: *"What happened in plain language, what could the potential business impact be, and what actions should an analyst consider?"*

---

## Stage 1: Nemotron Reranker (`control_matching.py`)

### API & Parameters
- **Model:** `nvidia/nemotron-3.5-rerank-8b`
- **Endpoint:** `POST https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking`
- **Timeout:** `10` seconds (`TIMEOUT_SECONDS = 10`)
- **Top-K Returned:** `5` (`TOP_N = 5`)

### What Goes In
- **Query:** `{"text": f"{incident.title}. {incident.description}"}` (in `/analysis/scans`, derived from normalized `context.description` or `Rule {context.rule_id}`).
- **Passages:** Every row from the `controls` table (**199** total: 106 NIST CSF 2.0 + 93 ISO/IEC 27001:2022), formatted as:
  `"{framework.name} {framework.version} {control.control_code}: {control.title}. {control.description}"`

### What Comes Out
A ranked list of up to 5 `ControlSuggestion` items containing:
- `control_id` (UUID), `framework` / `framework_name` + `framework_version`, `control_code`, `title`, `description`, and `logit` (float).
- **Index & Type Guard:** `suggest_controls()` explicitly rejects non-integer or boolean indices, out-of-range indices (`< 0` or `>= len(controls)`), and non-numeric or boolean logits.

### Why Framework Controls Are Ranked Directly
With 199 concise control passages, passing the entire catalog in one cross-encoder reranking request gives every NIST and ISO control an equal opportunity to be scored directly against the security event without risking embedding-retrieval misses.

### What Raw Logits Mean (and Why They Are NOT Probabilities)
- **Simple Explanation:** A logit is an uncalibrated raw score from the neural network used purely to sort items from most relevant to least relevant. It can even be negative (for example, `-2.93` ranks higher than `-3.50`).
- **Technical Explanation:** Cross-encoder rerankers output raw real-valued scores prior to any softmax or logistic calibration across a fixed closed distribution. Unlike calibrated probabilities `[0, 1]`, raw logits cannot be interpreted as `"95% confidence"` or `"80% compliant"`.
- **Implementation Proof:** In `backend/src/backend/api/incidents.py`, `ControlMapping` deliberately sets `ai_confidence_score=None`, and both `/demo/scan` and `/analysis/scans` append the warning note:  
  `"AI-generated relevance ranking — human validation required. Raw logit is a ranking score, not a compliance probability."`

---

## Stage 2: Nemotron Bolt Business Analysis (`insights.py`)

### API & Parameters
- **Model:** `nvidia/nemotron-3.5-bolt-e4b`
- **Endpoint:** `POST https://integrate.api.nvidia.com/v1/chat/completions`
- **Parameters:** `temperature=0`, `top_p=0.9`, `max_tokens=800`, `stream=False`, `timeout=45` seconds.

### Grounding Prompt & Structured Output
The system prompt enforces strict epistemic boundaries:
- Use **ONLY** the supplied structured alert facts (`description`, `rule_id`, `rule_level`, `agent_name`, `agent_id`, `timestamp`, and up to 8 whitelisted `event_details`) and the top 5 mapped controls.
- **Strictly separate `observed_facts` from `potential_business_impact`**.
- Do **not** assert a confirmed breach, data theft, attacker access, regulatory violation, or compliance status unless explicitly stated in the supplied evidence.

Bolt must return JSON parsed and validated into `BoltAnalysis`:
- **`business_summary`**: 2–4 sentence executive overview (cleaned and capped at `1200` characters).
- **`observed_facts`**: Direct facts from the alert (array of up to **5** strings, `<= 300` chars each).
- **`potential_business_impact`**: Reasonable inferred consequences if unaddressed, never stated as confirmed (array of up to **4** strings).
- **`recommended_actions`**:
  - `immediate`: Up to **4** short-term containment/triage steps.
  - `investigate`: Up to **4** forensic/log verification checks.
  - `prevent_recurrence`: Up to **4** longer-term hardening steps.

Any extra/hallucinated JSON keys returned by the model (such as `"compliance_status"` or `"api_key"`, explicitly tested in `tests/test_insights.py`) are silently discarded by Pydantic schema construction.

---

## Human-in-the-Loop Controls

1. **Advisory Only:** AI outputs never create incidents, never change risk scores (`Likelihood × Impact`), and never mark a control as compliant or validated.
2. **No Auto-Validation:** When `POST /incidents/{id}/suggest-controls` saves `ControlMapping` rows, `status` is hardcoded to `"SUGGESTED"` and `validated_by` is hardcoded to `None`.
3. **Explicit UI Warnings:** Both `ScanReport` (`scan-report.tsx`) and `AiAnalysis` display disclaimers that potential impact is inferred and analyst review is required.

---

## Failure Behavior & Resilience

| Failure Scenario | System Behavior | Persisted State | HTTP Response |
| :--- | :--- | :--- | :--- |
| **Invalid / Empty / Oversized Alert (`> 256 KB`)** | Rejected before DB write and before any NVIDIA call. | Nothing written. | `400`, `413`, or `422` |
| **Reranker Failure** (network error, timeout, bad JSON, empty rankings) | `suggest_controls()` returns `[]`. Evidence alert is preserved; Bolt is **NOT** called. | `SecurityAlert` saved; `AnalysisScan` saved with `status="FAILED"`, `analysis_available=False`, `top_suggestions=[]`. | `503 Service Unavailable` |
| **Bolt Failure** (reranker succeeded, Bolt times out or outputs invalid JSON) | `analyze_event()` returns `None`. Reranked controls are preserved intact. | `SecurityAlert` saved; `AnalysisScan` saved with `status="PARTIAL"`, `analysis_available=False`, `top_suggestions=[...5]`. | `200 OK` (with `analysis: null`) |
| **Both Succeed** | Full report returned to UI. | `SecurityAlert` saved; `AnalysisScan` saved with `status="COMPLETED"`, `analysis_available=True`. | `200 OK` |

---

## Persistence (`AnalysisScan`)

Every authenticated scan on `/ai-analysis` (`POST /analysis/scans`) stores the full snapshot in `analysis_scans` (alert link, `event_details`, `candidates_evaluated`, `rerank_model`, `analysis_model`, `top_suggestions`, `business_summary`, `observed_facts`, `potential_business_impact`, `recommended_actions`). When the user opens `/scan-history`, `GET /analysis/scans` and `GET /analysis/scans/{scan_id}` read strictly from PostgreSQL—**NVIDIA is never called when viewing history**.

---

## RAG Status (Source-Code Verification)

> **Is RAG implemented in final RiskBridge?**  
> **No.** `RAG/vector retrieval is future scope and is not part of the final MVP.`

### Code Evidence
1. `backend/pyproject.toml` contains **no** embedding library, **no** `pgvector`, **no** LangChain/LlamaIndex, and **no** vector database client.
2. `backend/src/backend/models/control.py` contains **no** vector/embedding column—only `id`, `framework_id`, `control_code`, `category`, `title`, `description`, and `created_at`.
3. `backend/src/backend/api/analysis.py` (line 184), `api/demo.py` (line 70), and `api/incidents.py` (line 79) run `controls = db.query(Control).all()` and pass **all 199 controls** directly to `control_matching.suggest_controls()`.
4. `backend/src/backend/services/compliance.py` is an unused leftover playground snippet (with `image_0.jpg`) not imported by any module.

**Viva Defense:** Using full-catalog cross-encoder reranking over 199 controls avoids unnecessary infrastructure complexity and embedding recall loss for an MVP catalog, while leaving vector retrieval (`pgvector`) as a clean future optimization if the catalog grows to thousands of multi-framework controls.
