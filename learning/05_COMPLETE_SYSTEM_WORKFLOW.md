# 05 — Complete System Workflow

This document traces the exact end-to-end execution path of RiskBridge in the final frozen codebase, classifying every stage by execution nature:
- `AUTOMATIC` — System-executed deterministic infrastructure/pipeline steps without human intervention per action.
- `AI-ASSISTED` — Probabilistic inference by NVIDIA Nemotron models (advisory only).
- `HUMAN DECISION` — Explicit judgment or action by the security/GRC analyst.
- `DETERMINISTIC` — Rule-based or mathematical computation producing identical output for identical inputs.

---

## End-to-End Stage Breakdown

### Stage 1: User Authentication & Tenant Provisioning
- **Trigger:** User opens `/sign-up` or `/sign-in` and submits email/password.
- **Classification:** `HUMAN DECISION` (initiates login) $\rightarrow$ `AUTOMATIC` (Neon Auth authentication & local provisioning).
- **Execution:**
  1. `@neon/auth` authenticates credentials against Neon Auth (`NEXT_PUBLIC_NEON_AUTH_URL`) and returns a session containing an **EdDSA** JWT.
  2. Frontend calls `POST /api/protected/auth/provision` with `Authorization: Bearer <jwt>`.
  3. FastAPI verifies JWT via Neon JWKS (`get_current_user`), extracts `sub` and `email`, and idempotently creates a local `User` (`role="analyst"`) linked to an `Organization` (`name="RiskBridge Demo"`).

### Stage 2: Wazuh JSON Alert Upload & Validation
- **Trigger:** Analyst navigates to `/ai-analysis`, drops or selects a `.json` alert file (`<= 256 KB`), and clicks **Scan with AI**.
- **Classification:** `HUMAN DECISION` (selects alert evidence) $\rightarrow$ `DETERMINISTIC` (payload validation).
- **Execution:**
  1. Frontend verifies `.json` extension, `<= 256 KB` size, and valid JSON syntax before sending `POST /api/protected/analysis/scans`.
  2. Backend checks body non-empty (`400`), `<= 256 KB` (`413`), valid JSON object (`400`), and calls `parse_alert()` + `usable_context()` (`422` if neither `description` nor `rule_id` is present).

### Stage 3: Security Event Normalization & Evidence Persistence
- **Classification:** `DETERMINISTIC` & `AUTOMATIC`.
- **Execution:**
  1. `alert_normalization.py` unwraps optional Elastic `_source`, extracts `rule.id`, `rule.level`, `rule.description`, `agent.id`, `agent.name`, `timestamp`, and whitelists up to **8** `event_details` keys from `DETAIL_KEYS` (`srcip`, `dstip`, `srcuser`, `dstuser`, `attempts`, `program`, `action`, `status`, `reason`, `file`) and `WIN_EVENT_KEYS` (`image`, `targetFilename`, `subjectUserName`, `targetUserName`, `eventID`, `sourceIp`, `destinationIp`) plus `location`.
  2. `_find_or_create_alert()` commits (or reuses by `(organization_id, wazuh_alert_id)`) a `SecurityAlert` row **before** calling any NVIDIA API—guaranteeing forensic evidence is never lost if AI fails.

### Stage 4: Framework Catalog Loading
- **Classification:** `AUTOMATIC` & `DETERMINISTIC`.
- **Execution:**
  1. Backend queries all seeded `Control` and `Framework` rows from Neon PostgreSQL (**106** NIST CSF 2.0 + **93** ISO/IEC 27001:2022 = **199** controls).
  2. Formats each control into a standardized text passage: `"{name} {version} {control_code}: {title}. {description}"`.

### Stage 5: Control Reranking (NVIDIA Nemotron Rerank 8B)
- **Classification:** `AI-ASSISTED`.
- **Execution:**
  1. `control_matching.suggest_controls()` sends **one** HTTPS POST request (`10s` timeout) to `nvidia/nemotron-3.5-rerank-8b` with `query = "{title}. {description}"` and all 199 passages.
  2. Validates returned indices and numeric logits, slicing the **top 5** controls.
  3. **If reranking fails or returns empty:** Backend persists `AnalysisScan(status="FAILED", analysis_available=False, top_suggestions=[])`, skips Bolt, and returns HTTP `503`.

### Stage 6: Grounded Business Explanation (NVIDIA Nemotron Bolt E4B)
- **Classification:** `AI-ASSISTED`.
- **Execution:**
  1. `insights.analyze_event()` builds a prompt containing ONLY the normalized alert facts and the top 5 controls, instructing Bolt to strictly separate `observed_facts` from `potential_business_impact`.
  2. Sends **one** HTTPS POST (`45s` timeout, `temperature=0`, `max_tokens=800`) to `nvidia/nemotron-3.5-bolt-e4b`.
  3. Strips optional markdown code fences, parses JSON, ignores unexpected fields, and caps list lengths (`observed_facts <= 5`, `potential_business_impact <= 4`, each action category `<= 4`).
  4. **If Bolt fails:** Returns `None`; reranked controls are preserved and scan status becomes `"PARTIAL"`.

### Stage 7: AnalysisScan Persistence & Scan History Replay
- **Classification:** `AUTOMATIC`.
- **Execution:**
  1. `_persist_scan()` saves an `AnalysisScan` row (`COMPLETED` or `PARTIAL`) tied to `organization_id`, `initiated_by_user_id`, and `security_alert_id`.
  2. Analyst views the structured report immediately on `/ai-analysis` and can reopen it anytime on `/scan-history` (`GET /analysis/scans` and `GET /analysis/scans/{id}`) with **zero NVIDIA calls**.

### Stage 8: Optional Human Alert-to-Incident Conversion & Control Suggestions
- **Classification:** `HUMAN DECISION` (triage) $\rightarrow$ `DETERMINISTIC` (conversion & severity mapping) $\rightarrow$ `AI-ASSISTED` (optional API control mapping).
- **Execution:**
  1. On `/alerts`, the analyst inspects an ingested `SecurityAlert` (and its collapsible raw JSON payload) and decides whether it warrants an incident.
  2. Clicking **Convert to Incident** calls `POST /alerts/{id}/convert`, atomically setting `alert.status = "CONVERTED"` and creating an `OPEN` `Incident` whose initial severity is deterministically mapped from `rule_level` (`>=12 CRITICAL`, `>=8 HIGH`, `>=4 MEDIUM`, `<4 LOW`).
  3. Analysts can view incidents on `/incidents` along with any `ControlMapping` rows (created via API `POST /incidents/{id}/suggest-controls` with `status="SUGGESTED"` and `validated_by=None`).

### Stage 9: Human Risk Assessment & Deterministic Risk Calculation
- **Classification:** `HUMAN DECISION` (Likelihood & Impact selection) $\rightarrow$ `DETERMINISTIC` (score & severity band calculation).
- **Execution:**
  1. On `/risks`, the analyst creates or edits a risk by entering `title`, `description`, `likelihood` (1–5), and `impact` (1–5).
  2. Frontend shows a non-authoritative preview; the FastAPI backend (`risk_scoring.assess_risk`) discards any client-supplied `risk_score`/`risk_level` and deterministically computes `risk_score = likelihood * impact` and `risk_level` (`1–4 LOW`, `5–9 MEDIUM`, `10–16 HIGH`, `17–25 CRITICAL`).

### Stage 10: Visualization on Risk Matrix & GRC Overview
- **Classification:** `DETERMINISTIC` & `AUTOMATIC`.
- **Execution:**
  1. `/risk-matrix` fetches `GET /risks` and places stored risks into the interactive 5×5 grid so analysts can inspect cell details.
  2. `/dashboard` fetches `GET /dashboard/metrics` to display live tenant KPIs (Total Risks, Critical Risks, Security Alerts, Incidents), Framework Catalog counts (106 NIST / 93 ISO / 199 Total), Recharts severity bar chart, 5×5 preview grid, Top 5 Risks, recent alerts, and the signed-in user's recent AI scans.

---

## Stage Classification Summary Table

| # | Workflow Stage | Type | Endpoint / Component |
| :---: | :--- | :--- | :--- |
| 1 | Sign-in & Neon Auth Session | `HUMAN DECISION` + `AUTOMATIC` | `/sign-in`, `/sign-up`, `POST /auth/provision` |
| 2 | Upload Wazuh JSON Alert | `HUMAN DECISION` | `/ai-analysis` (`AiAnalysis`) |
| 3 | Alert Parsing & `SecurityAlert` Save | `DETERMINISTIC` + `AUTOMATIC` | `alert_normalization.py`, `POST /analysis/scans` |
| 4 | Load 199 Framework Controls | `AUTOMATIC` | `Control` + `Framework` tables |
| 5 | Rerank 199 Controls $\rightarrow$ Top 5 | `AI-ASSISTED` | `control_matching.py` (`nemotron-3.5-rerank-8b`) |
| 6 | Generate Grounded Business Analysis | `AI-ASSISTED` | `insights.py` (`nemotron-3.5-bolt-e4b`) |
| 7 | Persist & Replay `AnalysisScan` | `AUTOMATIC` | `analysis_scans`, `/scan-history` |
| 8 | Convert Alert to `Incident` | `HUMAN DECISION` + `DETERMINISTIC` | `/alerts`, `POST /alerts/{id}/convert` |
| 9 | Assess Risk (`Likelihood × Impact`) | `HUMAN DECISION` + `DETERMINISTIC` | `/risks`, `risk_scoring.py`, `POST/PATCH /risks` |
| 10 | Render Matrix & GRC Overview | `DETERMINISTIC` | `/risk-matrix`, `/dashboard`, `GET /dashboard/metrics` |
