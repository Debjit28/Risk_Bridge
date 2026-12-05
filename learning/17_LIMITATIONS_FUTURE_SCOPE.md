# 17 — Limitations and Future Scope

This document clearly separates **verified current limitations** of the frozen MVP from **short-term engineering improvements** and **long-term future scope** so nothing unimplemented is misrepresented as completed.

---

## 1. Current Limitations (Observed in Final Code)

1. **No RAG / Vector Retrieval / Embeddings:** `RAG/vector retrieval is future scope and is not part of the final MVP.` The current catalog (199 controls) is sent directly in one request to `nvidia/nemotron-3.5-rerank-8b`, which would hit token/passage limits if scaled to thousands of controls.
2. **No Live Wazuh Connection:** Alerts enter the system only via manual `.json` file upload on `/ai-analysis` (`<= 256 KB`) or `POST /alerts`. There is no live Wazuh Manager REST polling or webhook daemon.
3. **No RBAC or Organization Admin:** Every user provisioned via `POST /auth/provision` receives `role="analyst"` and a personal `"RiskBridge Demo"` organization. Multi-user team invites and role permissions (`admin`, `auditor`) are not implemented.
4. **No ControlMapping Validation / Rejection Flow:** Although `ControlMapping` stores `status="SUGGESTED"` and `validated_by=None`, there is no `PATCH`/`POST` endpoint or UI action for an analyst to `VALIDATE` or `REJECT` suggested mappings or add remediation notes.
5. **No Automatic AI Risk Scoring:** Likelihood and Impact (1–5) are selected manually by humans; `Risk.ai_suggested` is unused (`False`), and `/risks` does not link risks to `incident_id` via the UI form.
6. **No Incident Lifecycle Editing UI:** Alerts convert to `OPEN` incidents, and `/incidents` displays them as read-only records with mappings; there is no UI/API to transition `OPEN` $\rightarrow$ `INVESTIGATING` $\rightarrow$ `RESOLVED` or assign an analyst (`assigned_to`).
7. **Third-Party ISO Summaries:** Due to ISO copyright, ISO/IEC 27001:2022 uses third-party summaries rather than official normative ISO text, and RiskBridge cannot claim ISO certification or compliance percentages.
8. **JWT `iss` / `aud` Validation Disabled:** `security.py` verifies `EdDSA` signature and `exp`, but sets `verify_aud: False` and skips `iss` checking.
9. **Test Suite Uses Mocked DB & AI:** All 99 passing `pytest` tests run against in-memory `FakeDB` and monkeypatched HTTP transports rather than a live ephemeral Postgres instance; frontend `npm run lint` reports 10 `react-hooks/set-state-in-effect` errors, and backend `ruff` reports 18 minor style/import warnings.

---

## 2. Short-Term Improvements (Immediate Engineering Next Steps)

1. **Human Control Validation Endpoint & UI:** Add `PATCH /control-mappings/{id}` (`VALIDATED` / `REJECTED`) recording `validated_by = current_user.id` and displaying validated vs. suggested status on `/incidents`.
2. **Incident Status Transitions & Risk Linking:** Add `PATCH /incidents/{id}` to support `OPEN` $\rightarrow$ `INVESTIGATING` $\rightarrow$ `RESOLVED` (populating `resolved_at` for MTTR metrics) and expose optional `incident_id` selection when creating a `Risk`.
3. **JWT Issuer/Audience Hardening:** Enable `iss` validation against `NEON_AUTH_BASE_URL` in `core/security.py` and retire or rate-limit the unauthenticated `/demo/scan` route.
4. **Code Hygiene & CI Checks:** Resolve the 18 Ruff findings (`UP017`, `I001`), refactor async `useEffect` loaders to clear ESLint `set-state-in-effect` warnings, and remove unused `services/compliance.py` and `components/dashboard/dashboard-overview.tsx`.

---

## 3. Long-Term Future Scope (Architectural Extensions)

1. **RAG / Vector Retrieval (`pgvector` + Embeddings):** If RiskBridge expands to SOC 2, PCI-DSS, HIPAA, and NIST SP 800-53 (thousands of controls), store embeddings in PostgreSQL via `pgvector` to retrieve top-25 candidates before running Nemotron Rerank 8B.
2. **Live Wazuh Integrator / Indexer Polling:** Build a background connector (`wazuh-integrator` webhook or scheduled OpenSearch/Wazuh Indexer poller) with API-key/HMAC authentication and automatic deduplication.
3. **Full RBAC & Multi-User Organizations:** Implement organization creation, member invitations, and role guards (`admin`, `analyst`, `auditor`, `read_only`).
4. **Evidence Management & Object Storage:** Add an `evidence` domain (e.g., S3/Neon Object Storage) allowing analysts to attach log exports, screenshots, and configuration proofs directly to controls.
5. **Policy, Audit & Vendor Risk Modules:** Introduce policy lifecycle tracking, auditor read-only review portals, and exportable PDF/CSV audit packets.
6. **Refined Quantitative / Context-Aware Risk Rubric:** Supplement the 5×5 qualitative matrix with asset criticality weighting and FAIR-inspired financial impact ranges (still human-approved).
