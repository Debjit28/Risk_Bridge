# 01 — Project Overview

## Multi-Level Explanations

### One Sentence
**RiskBridge** is a multi-tenant, AI-assisted Governance, Risk, and Compliance (GRC) web platform that ingests Wazuh-style security alerts, ranks relevant NIST CSF 2.0 and ISO/IEC 27001:2022 controls using NVIDIA Nemotron, generates grounded business explanations, and manages deterministic 5×5 organizational risks while keeping all compliance decisions human-controlled.

### Simple Explanation
Security tools like Wazuh generate technical alerts (for example, *"SSH invalid user"* or *"ClamAV virus detected"*) that are hard for non-technical managers to interpret and hard to connect to compliance standards. RiskBridge lets an analyst upload a security alert JSON file, automatically highlights the top 5 most relevant cybersecurity controls from NIST CSF 2.0 and ISO/IEC 27001:2022, explains in plain English what happened and what to do next, saves the report to Scan History, and provides a workspace to track incidents and calculate risk scores (`Likelihood × Impact`). AI only suggests and explains; a human analyst always makes the final decision.

### Technical Explanation
RiskBridge is a containerized two-tier web application composed of a **Next.js 16 (React 19, TypeScript)** frontend and a **FastAPI (Python 3.12+, SQLAlchemy 2.x)** backend connected to **Neon Serverless PostgreSQL** (via `psycopg` v3 and Alembic migrations) and **Neon Auth** (Managed Better Auth issuing **EdDSA** JWTs). Authenticated requests carry a bearer token verified via JWKS (`PyJWKClient`), resolved to a tenant-scoped `User` and `Organization`. On alert submission (`POST /analysis/scans`), the backend normalizes bounded security fields, persists the raw `SecurityAlert`, evaluates all **199** cataloged framework controls (**106** NIST CSF 2.0 outcomes + **93** ISO/IEC 27001:2022 Annex A summaries) via a single `nvidia/nemotron-3.5-rerank-8b` API call, passes the alert context and top-5 ranked controls to `nvidia/nemotron-3.5-bolt-e4b` for schema-validated structured JSON analysis, and persists an `AnalysisScan` record. Risk assessment uses a strictly deterministic backend engine (`assess_risk`) computing `risk_score = likelihood * impact` (1–25) across `LOW`, `MEDIUM`, `HIGH`, and `CRITICAL` bands.

### Business Explanation
Small and mid-sized organizations often struggle to bridge the gap between **Security Operations (SecOps)** and **Governance, Risk, and Compliance (GRC)**. Analysts see raw log alerts, while executives and auditors care about business impact, risk exposure, and alignment with standards like NIST CSF 2.0 and ISO/IEC 27001:2022. RiskBridge reduces triage friction by translating technical alerts into plain-language executive summaries, actionable next steps, and relevant control references—while enforcing strict tenant data isolation and human accountability so AI never fabricates compliance status or automatically alters risk ratings.

---

## Motivation

1. **Alert-to-Compliance Gap:** SIEM tools detect technical anomalies (e.g., rule IDs, IP addresses, file checksums) but do not explain which governance controls or risk categories are impacted.
2. **Complexity of Compliance Frameworks:** Navigating 106 NIST CSF 2.0 subcategories and 93 ISO/IEC 27001:2022 Annex A controls manually during an incident is slow and error-prone.
3. **AI Hallucination Risk in GRC:** Generic chatbots frequently invent facts, confuse potential impact with confirmed breaches, or claim "non-compliance" without proof. RiskBridge enforces strict grounding (`observed_facts` vs `potential_business_impact`) and advisory-only AI outputs.
4. **Need for Multi-Tenant Separation & Auditability:** Organizations need their alerts, incidents, scans, and risks isolated per organization (`organization_id`) and persisted for later review without re-running expensive AI inference.

---

## Intended Users

| User Role | Current Implementation Status | How They Use RiskBridge |
| :--- | :--- | :--- |
| **Security / GRC Analyst** | **Implemented** (`role="analyst"`, default for all provisioned users) | Signs in via Neon Auth, uploads Wazuh-style JSON alerts, reviews AI-ranked controls and Bolt analysis, inspects Scan History, converts alerts to incidents, and creates/updates 5×5 risk assessments. |
| **Engineering / Audit Reviewer** | Partial (via shared analyst workspace) | Inspects the GRC Overview dashboard, 5×5 Risk Matrix, Risk Register, and the 199-control Framework Catalog. |
| **Organization Admin / Multi-User Roles** | **NOT IMPLEMENTED / FUTURE SCOPE** | Currently every signed-up user provisions a personal `"RiskBridge Demo"` organization with role `"analyst"`. |

---

## Major Implemented Features

1. **Neon Auth & Idempotent User Provisioning:** Sign-up and sign-in via Neon Auth (`@neon/auth`), EdDSA JWT verification, and automatic provisioning (`POST /auth/provision`) into local `users` and `organizations` tables.
2. **Global Reference Framework Catalog:** Seeded PostgreSQL tables for **NIST CSF 2.0** (106 active outcomes) and **ISO/IEC 27001:2022** (93 third-party Annex A summaries), browsable and searchable at `/frameworks`.
3. **Wazuh-Style Alert Normalization & Ingestion:** Bounded parser (`alert_normalization.py`) supporting raw and Elastic `_source`-wrapped Wazuh JSON as well as Windows/Sysmon `eventdata`, persisted with duplicate protection per tenant (`(organization_id, wazuh_alert_id)`).
4. **Two-Stage Grounded AI GRC Analysis (`/ai-analysis`):**
   - **Nemotron 3.5 Rerank 8B** ranks all 199 controls in one pass and surfaces the top 5 with raw logits.
   - **Nemotron 3.5 Bolt E4B** generates a validated JSON business summary, observed facts, potential impact, and immediate/investigative/preventive recommendations.
5. **Persistent Scan History (`/scan-history`):** Every scan (`COMPLETED`, `PARTIAL`, or `FAILED`) is saved in `analysis_scans` and reopened directly from PostgreSQL without calling NVIDIA again.
6. **Incident Triage (`/alerts` → `/incidents`):** Analysts manually convert an `UNREVIEWED` alert into an `OPEN` incident in an atomic database transaction (`POST /alerts/{id}/convert`), preventing duplicate conversion (`409 Conflict`).
7. **Deterministic Risk Register & 5×5 Matrix (`/risks`, `/risk-matrix`):** Full tenant-scoped CRUD for risks where `risk_score = likelihood * impact` and `risk_level` are computed authoritatively on the server.
8. **Live GRC Overview Dashboard (`/dashboard`):** Displays real tenant counts, severity distribution bar chart (Recharts), interactive 5×5 matrix preview, top 5 risks, recent alerts, and owner-scoped recent scans.

---

## Final Outcome

A complete, containerized, end-to-end **GRC & Compliance Intelligence MVP** backed by 9 PostgreSQL tables, 21 FastAPI endpoints, 11 Next.js routes, and 99 passing backend automated tests—demonstrating how security telemetry can be safely connected to compliance frameworks and deterministic risk management with human-in-the-loop oversight.

---

## Why This Is a GRC Project (Not Just a SIEM or Chatbot)

- **Governance:** Aligns operational security events with recognized governance frameworks (**NIST CSF 2.0** `GOVERN`–`RECOVER` and **ISO/IEC 27001:2022** Annex A themes) and preserves human decision authority.
- **Risk:** Maintains a structured, tenant-scoped **Risk Register** and **5×5 Risk Matrix** using deterministic scoring (`Likelihood × Impact`) to prioritize business exposure.
- **Compliance:** Maps technical evidence (`SecurityAlert` and `Incident`) to versioned compliance controls (`Control`, `ControlMapping`, `AnalysisScan`) while explicitly separating technical observations from compliance certification claims.
