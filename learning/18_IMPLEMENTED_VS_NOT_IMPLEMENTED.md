# 18 — Implemented vs. Not Implemented (Truth Table for Report & PPT)

> **CRITICAL FOR CLAUDE:** Use this table as an absolute anti-hallucination gate. Any item marked **NO (Future Scope)** MUST NEVER be described as an implemented feature in the final report, SRS, PPT, or viva answers.

| Capability | Implemented? | Evidence in Final Repository | Notes / Exact Behavior |
| :--- | :---: | :--- | :--- |
| **Neon Auth Sign-In & Sign-Up** | **YES** | `client/risk_bridge/app/sign-in/page.tsx`, `app/sign-up/page.tsx`, `lib/auth-client.ts` | Uses `@neon/auth` email/password auth and session tokens. |
| **EdDSA JWT Verification via JWKS** | **YES** | `backend/src/backend/core/security.py`, `tests/test_security.py` | Verifies signature (`EdDSA`) and `exp`; `verify_aud` is `False`; `iss` not checked. |
| **Idempotent Local User & Org Provisioning** | **YES** | `backend/src/backend/api/auth.py` (`POST /auth/provision`) | Maps JWT `sub` + `email` to `User(role="analyst")` + `Organization("RiskBridge Demo")`. |
| **Tenant Isolation (`organization_id`)** | **YES** | `api/alerts.py`, `api/incidents.py`, `api/risks.py`, `api/dashboard.py`, `api/analysis.py` | Enforced in all tenant queries; cross-org access returns `404`. |
| **Owner-Scoped Scan History** | **YES** | `api/analysis.py` (`_scope_filter`), `api/dashboard.py` | Filters `AnalysisScan` by BOTH `organization_id` and `initiated_by_user_id`. |
| **NIST CSF 2.0 Catalog (106 outcomes)** | **YES** | `data/csf-export.json`, `scripts/seed_frameworks.py` | Official NIST CPRT JSON; excludes 91 withdrawn `WR-*` historical items. |
| **ISO/IEC 27001:2022 Catalog (93 controls)** | **YES** | `data/iso-27001-annex-a.json`, `scripts/seed_iso_27001.py` | Third-party summarized Annex A dataset (explicitly labeled non-normative). |
| **Framework Catalog Search UI (`/frameworks`)** | **YES** | `components/dashboard/frameworks-page.tsx`, `api/frameworks.py` | Read-only browsing and search across all 199 controls. |
| **Wazuh-Style JSON Normalization** | **YES** | `services/alert_normalization.py`, `tests/test_demo.py` | Supports flat, nested, Elastic `_source`, and bounded Windows `eventdata` keys (`<= 256 KB`). |
| **Alert Ingestion & Deduplication (`POST /alerts`)** | **YES** | `api/alerts.py`, `models/security_alert.py` (`uq_org_wazuh_alert`) | Persists `raw_payload` and returns `409 Conflict` on duplicate `wazuh_alert_id` per org. |
| **Manual Alert-to-Incident Conversion** | **YES** | `api/alerts.py` (`POST /alerts/{id}/convert`), `components/alerts/alerts-page.tsx` | Atomic transaction setting alert `CONVERTED` and creating `OPEN` incident. |
| **NVIDIA Nemotron 3.5 Rerank 8B** | **YES** | `services/control_matching.py` | Single POST passing all 199 controls; returns top 5 with raw logits. |
| **NVIDIA Nemotron 3.5 Bolt E4B** | **YES** | `services/insights.py` | Grounded structured JSON (`business_summary`, `observed_facts`, `potential_business_impact`, `recommended_actions`). |
| **Persistent `AnalysisScan` & Scan History** | **YES** | `models/analysis_scan.py`, `api/analysis.py`, `/scan-history`, `/ai-analysis` | Saves `COMPLETED`/`PARTIAL`/`FAILED` scans; history loads from DB with 0 NVIDIA calls. |
| **Deterministic 5×5 Risk Register & Matrix** | **YES** | `services/risk_scoring.py`, `api/risks.py`, `/risks`, `/risk-matrix` | Human selects Likelihood/Impact (1–5); server calculates `Likelihood × Impact` & `LOW/MEDIUM/HIGH/CRITICAL`. |
| **Live GRC Overview Dashboard** | **YES** | `api/dashboard.py`, `components/dashboard/grc-overview.tsx` | Real tenant KPIs, Recharts severity bar chart, 5×5 matrix preview, top 5 risks, recent alerts/scans. |
| **Docker Compose Multi-Container Setup** | **YES** | `docker-compose.yml`, `backend/Dockerfile`, `client/risk_bridge/Dockerfile` | Runs `backend` (`:8000`) and `frontend` (`:3000`) against Neon cloud. |
| **RAG / pgvector / Vector Embeddings** | **NO (Future Scope)** | Verified absent in `pyproject.toml`, `control.py`, `control_matching.py` | All 199 controls are reranked directly in one request. |
| **Live Wazuh Manager / Indexer Integration** | **NO (Future Scope)** | Verified absent in `backend/src/` | Manual JSON file upload or manual `POST /alerts` only. |
| **Full RBAC / Organization Admin / Team Invites** | **NO (Future Scope)** | Verified in `api/auth.py` & `core/security.py` | Every user gets `role="analyst"` in a personal org; no role checks exist. |
| **Automatic AI Risk Scoring** | **NO (Future Scope)** | `services/risk_scoring.py`, `schemas/risk.py` | `Risk.ai_suggested` is unused (`False`); humans choose Likelihood & Impact. |
| **AI Confidence Percentages** | **NO (Deliberately Excluded)** | `api/incidents.py` (`ai_confidence_score=None`), `api/analysis.py` | Raw logits are exposed strictly as ranking scores, not confidence %. |
| **ControlMapping VALIDATE / REJECT Workflow** | **NO (Future Scope)** | `api/incidents.py` | Mappings remain `"SUGGESTED"` with `validated_by=None`; no validate/reject endpoint exists. |
| **Incident Status Update UI (`INVESTIGATING`/`RESOLVED`)** | **NO (Future Scope)** | `api/incidents.py`, `components/incidents/incidents-page.tsx` | Incidents are created `OPEN` and viewed read-only in UI. |
| **Compliance Percentage / Certification / Audit-Ready Claims** | **NO (Explicitly Disclaimed)** | `grc-overview.tsx`, `frameworks-page.tsx` | Explicitly states `"Catalog size is not compliance coverage"`. |
| **Policy Management, Audit Management, Vendor Risk, Evidence Storage** | **NO (Future Scope)** | Verified absent across models, APIs, and frontend | Parked outside MVP scope. |
