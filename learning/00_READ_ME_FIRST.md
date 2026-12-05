# RiskBridge Documentation Handoff Pack — Read Me First

This directory (`learning/`) contains the complete, verified technical handoff pack for the **FINAL, FROZEN** RiskBridge Major Project repository. It was generated directly from the final source code, database models, Alembic migrations, automated test suite, Docker configuration, and UPES university templates (`forms and templates/`).

> **CRITICAL SOURCE-OF-TRUTH RULE FOR CLAUDE:**  
> Treat the files in `learning/` as the authoritative representation of the final RiskBridge implementation. **Do NOT** invent features from earlier proposals, **do NOT** claim RAG/vector search/pgvector is implemented, **do NOT** claim automated AI risk scoring or full RBAC exists, and **do NOT** claim ISO certification or live Wazuh API polling is implemented.

---

## Master Index

| File | Purpose | Report / PPT / Viva |
| :--- | :--- | :--- |
| [00_READ_ME_FIRST.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/00_READ_ME_FIRST.md) | Master index, final truth summary, university checklist | All |
| [01_PROJECT_OVERVIEW.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/01_PROJECT_OVERVIEW.md) | Multi-level overview (1-sentence, simple, technical, business) & GRC context | Report Ch. 1–2, PPT, Viva |
| [02_PROBLEM_OBJECTIVES_SCOPE.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/02_PROBLEM_OBJECTIVES_SCOPE.md) | Problem statement, motivation, SMART objectives, SWOT, scope, ethical boundaries | Report Ch. 1–2, SRS, PPT |
| [03_FINAL_SYSTEM_ARCHITECTURE.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/03_FINAL_SYSTEM_ARCHITECTURE.md) | Actual architecture (Next.js, FastAPI, Neon Auth, Neon Postgres, NVIDIA, Docker) | Report Ch. 3–4, PPT, Viva |
| [04_TECHNOLOGY_STACK.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/04_TECHNOLOGY_STACK.md) | Verified stack table with versions, layers, and engineering justifications | Report Ch. 4, SRS, PPT |
| [05_COMPLETE_SYSTEM_WORKFLOW.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/05_COMPLETE_SYSTEM_WORKFLOW.md) | End-to-end flow labeled `AUTOMATIC`, `AI-ASSISTED`, `HUMAN DECISION`, `DETERMINISTIC` | Report Ch. 5, PPT, Viva |
| [06_AI_PIPELINE.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/06_AI_PIPELINE.md) | Nemotron Rerank 8B, Nemotron Bolt E4B, logits vs confidence, guardrails, RAG status | Report Ch. 4–5, PPT, Viva |
| [07_NIST_CSF_2_EXPLAINED.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/07_NIST_CSF_2_EXPLAINED.md) | NIST CSF 2.0 beginner-to-viva guide, 106 active outcomes, RiskBridge mappings | Report Ch. 2/4, Viva |
| [08_ISO_27001_2022_EXPLAINED.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/08_ISO_27001_2022_EXPLAINED.md) | ISO/IEC 27001:2022 Annex A (93 third-party summaries), NIST vs ISO, non-certification | Report Ch. 2/4, Viva |
| [09_GRC_AND_COMPLIANCE_CONCEPTS.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/09_GRC_AND_COMPLIANCE_CONCEPTS.md) | GRC terminology and comparison vs SIEM, scanners, chatbots, enterprise suites | Report Ch. 1–2, Viva |
| [10_RISK_METHODOLOGY.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/10_RISK_METHODOLOGY.md) | Deterministic 5×5 qualitative risk scoring (`Likelihood × Impact`), bands, limitations | Report Ch. 3/5, PPT, Viva |
| [11_DATABASE_DESIGN.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/11_DATABASE_DESIGN.md) | All 9 SQLAlchemy entities, 3 Alembic migrations, constraints, ER diagram | Report Ch. 3–4, SRS, Viva |
| [12_AUTH_TENANCY_SECURITY.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/12_AUTH_TENANCY_SECURITY.md) | Neon Auth EdDSA JWTs, provisioning, tenant isolation, scan ownership, RBAC status | Report Ch. 4–5, Viva |
| [13_API_DOCUMENTATION.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/13_API_DOCUMENTATION.md) | Complete inventory of all 21 FastAPI routes grouped by domain | Report Ch. 4–5, SRS |
| [14_FRONTEND_FEATURES.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/14_FRONTEND_FEATURES.md) | All 11 Next.js App Router routes, UI components, data sources, user actions | Report Ch. 5, PPT |
| [15_TESTING_AND_RESULTS.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/15_TESTING_AND_RESULTS.md) | Verified pytest (99 passed), TypeScript (0 errors), lint/ruff findings, test cases | Report Ch. 6, PPT, Viva |
| [16_SECURITY_ANALYSIS.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/16_SECURITY_ANALYSIS.md) | Implemented security controls, threat mitigations, and remaining security gaps | Report Ch. 4/6, Viva |
| [17_LIMITATIONS_FUTURE_SCOPE.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/17_LIMITATIONS_FUTURE_SCOPE.md) | Current limitations, short-term fixes, and long-term future scope (RAG, live Wazuh, RBAC) | Report Ch. 7, PPT, Viva |
| [18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md) | Strict truth table separating verified capabilities from unimplemented proposals | All (Anti-hallucination gate) |
| [19_REPORT_MASTER_MATERIAL.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/19_REPORT_MASTER_MATERIAL.md) | Exact UPES End-Term Report chapter-by-chapter mapping and formatting rules | Report |
| [20_PPT_MASTER_MATERIAL.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/20_PPT_MASTER_MATERIAL.md) | UPES End-Term PPT slide-by-slide plan aligned with evaluation rubrics | PPT |
| [21_SCREENSHOT_CHECKLIST.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/21_SCREENSHOT_CHECKLIST.md) | Exact UI and terminal screenshots the student must capture | Report, PPT |
| [22_VIVA_CHEAT_SHEET.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/22_VIVA_CHEAT_SHEET.md) | Comprehensive viva Q&A (short + deep answers) covering CSF, AI, DB, Docker | Viva |
| [23_REFERENCES_AND_TERMS.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/23_REFERENCES_AND_TERMS.md) | Verified glossary, acronyms, official NIST/ISO/tech references | Report, SRS |
| [24_CLAUDE_REPORT_PROMPT.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/24_CLAUDE_REPORT_PROMPT.md) | Ready-to-copy prompt for Claude to generate the UPES Major Project Report | Claude Handoff |
| [25_CLAUDE_PPT_PROMPT.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/25_CLAUDE_PPT_PROMPT.md) | Ready-to-copy prompt for Claude to generate the UPES End-Term PPT | Claude Handoff |
| `diagrams/01`–`12` | System, Use Case, Class, Activity, Sequence, DFD, State, Collaboration, Deployment, ER, AI Workflow, PERT Chart | Report Ch. 1/3, PPT |

*(Note: Pre-existing study notes `concepts.md`, `mistakes.md`, `questions.md`, and `review.md` remain untouched in `learning/` for historical learning context.)*

---

## FINAL IMPLEMENTATION TRUTH

Verified directly against the frozen repository:
1. **Authentication & Multi-Tenancy:** Neon Auth (Managed Better Auth) handles sign-up/sign-in and issues **EdDSA** JWTs verified by FastAPI via `PyJWKClient`. `POST /auth/provision` idempotently creates a local `User` (`role="analyst"`) and a dedicated `Organization` (`name="RiskBridge Demo"`). Tenant-owned tables filter by `organization_id`.
2. **Framework Catalog:** PostgreSQL (hosted on Neon) stores **199 global framework controls**: **106** active NIST CSF 2.0 outcomes (from official NIST CPRT JSON, excluding 91 historical/withdrawn elements) and **93** ISO/IEC 27001:2022 Annex A controls (from third-party summarized JSON, explicitly labeled non-normative).
3. **Wazuh-Style Alert Ingestion & Normalization:** Analysts upload Wazuh-style JSON alert files (<= 256 KB, supporting raw and Elastic `_source`-wrapped payloads plus bounded Windows/Sysmon `eventdata` keys) via `/ai-analysis` (`POST /analysis/scans`) or ingest directly via `POST /alerts`. Alerts are persisted in `security_alerts` with per-organization deduplication (`uq_org_wazuh_alert`).
4. **Two-Stage Grounded AI Pipeline (No RAG):**
   - Stage 1: `nvidia/nemotron-3.5-rerank-8b` evaluates all **199** controls in a single HTTP request and returns the **top 5** ranked suggestions with raw relevance logits (ranking scores, NOT probabilities).
   - Stage 2: `nvidia/nemotron-3.5-bolt-e4b` receives observed alert facts + top 5 controls and returns validated JSON (`business_summary`, `observed_facts`, `potential_business_impact`, `recommended_actions`).
   - `POST /analysis/scans` persists `AnalysisScan` (`COMPLETED`, `PARTIAL`, or `FAILED`) so `/scan-history` reopens saved reports from PostgreSQL without calling NVIDIA.
5. **Incident & Risk Management:** Human analysts convert `UNREVIEWED` alerts to `OPEN` incidents (`POST /alerts/{id}/convert`), view AI-suggested `ControlMapping` records (`POST /incidents/{id}/suggest-controls`, `GET /incidents/{id}/control-mappings`), and manage risks (`/risks`, `/risk-matrix`) using a **deterministic 5×5 matrix** (`Risk Score = Likelihood × Impact`, server-side bands: `1–4 LOW`, `5–9 MEDIUM`, `10–16 HIGH`, `17–25 CRITICAL`).
6. **Frontend & Deployment:** Next.js 16.4.6 App Router (`client/risk_bridge`) with 11 routes, Recharts severity chart, interactive 5×5 risk matrix, and Docker Compose orchestrating `backend` (:8000) and `frontend` (:3000) backed by Neon PostgreSQL & Neon Auth.
7. **Automated Verification:** **99 backend pytest tests pass** (using mocked DB/AI transports), TypeScript `tsc --noEmit` passes with **0 errors**.

---

## IMPORTANT CORRECTIONS FROM OLD PROPOSALS

Earlier design notes, proposals, and `README.md` (dated Dec 2) mention concepts that are **NOT** in the final frozen MVP:
- **RAG / pgvector / Embeddings / Vector Search:** **NOT IMPLEMENTED.** Because the catalog is 199 controls, all 199 candidates are passed directly to `nvidia/nemotron-3.5-rerank-8b` in one call. RAG is strictly **future scope**.
- **Live Wazuh Manager / Indexer API Integration:** **NOT IMPLEMENTED.** Alerts enter via manual JSON upload in the UI or `POST /alerts`.
- **Full RBAC / Organization Admin / Multi-User Invitations:** **NOT IMPLEMENTED.** Every provisioned user gets `role="analyst"` and their own `Organization`. No role guards or admin management exist.
- **Automated AI Risk Scoring:** **NOT IMPLEMENTED.** Likelihood and Impact (1–5) are chosen manually by humans; the backend calculates `Likelihood × Impact` deterministically. (`Risk.ai_suggested` defaults to `False` and is not populated by AI).
- **Control Mapping Validation/Rejection Workflow:** **NOT IMPLEMENTED.** Mappings created via `POST /incidents/{id}/suggest-controls` stay `"SUGGESTED"` with `validated_by=None`; there is no `VALIDATE` or `REJECT` API endpoint or UI button yet.
- **Compliance Percentage / Audit Readiness / Certification Claims:** **NOT IMPLEMENTED.** Explicitly disclaimed throughout the UI (`"Catalog size is not compliance coverage"`).
- **Policy Management, Audit Management, Vendor Risk, Evidence File Storage:** **NOT IMPLEMENTED.**

---

## UNIVERSITY REQUIREMENTS MATRIX (`forms and templates/`)

Extracted from UPES School of Computer Science templates (`Projec Report Format.docx`, `AC Documents/Project End-Term Report Format.docx`, `Project SRS Template (Mid Term).docx`, `Report or Presentation writing guidelines.docx`, `PPT Template.pptx`, `AC Documents/Rubrics For Project Evaluation Explained_pdf.pdf`, `Project Form (Pg1-AC, Pg2-Mentor).pdf`):

| University Requirement | Documentation File | Status |
| :--- | :--- | :--- |
| Title Page (UPES, B.Tech CSE, Specialization, Student Name, Roll No, Guide, Month-Year) | `19_REPORT_MASTER_MATERIAL.md` | `HUMAN INPUT REQUIRED` (personal fields) |
| Candidate's Declaration & Project Guide Certification | `19_REPORT_MASTER_MATERIAL.md` | `HUMAN INPUT REQUIRED` (names/roll/dates) |
| Acknowledgement (Guide, HoD, Dean SoCS UPES, Course & Activity Coordinators) | `19_REPORT_MASTER_MATERIAL.md` | `HUMAN INPUT REQUIRED` (faculty names) |
| Abstract (<= 250 words) | `19_REPORT_MASTER_MATERIAL.md` | Ready |
| Table of Contents, List of Figures, List of Tables | `19_REPORT_MASTER_MATERIAL.md` | Template ready |
| Ch. 1: Introduction, History, Requirement Analysis, Objectives, PERT Chart | `01`, `02`, `19`, `diagrams/12_PERT_CHART.md` | Ready (`HUMAN INPUT REQUIRED` for exact dates) |
| Ch. 2: System Analysis (Existing vs Proposed, Motivations, Modules, SWOT) | `01`, `02`, `09`, `19` | Ready |
| Ch. 3: Design & UML Diagrams (Use Case, Class, Activity, Sequence, DFD, State, Collaboration, Deployment, ER) | `diagrams/01`–`11` | Ready |
| Ch. 4: System / Technology Specifications & Architecture (SRS alignment) | `03`, `04`, `06`–`13`, `16`, `19` | Ready |
| Ch. 5: Implementation, Algorithms, Output Screens | `05`, `06`, `10`, `14`, `19`, `21` | Ready (`HUMAN INPUT REQUIRED` to capture screenshots) |
| Ch. 6: Testing & Results (Success/Failure test cases, Exception Handling, Core Computational Skills) | `15_TESTING_AND_RESULTS.md`, `19` | Ready (99 tests verified) |
| Ch. 7–8: Limitations, Future Enhancements, Conclusion | `17`, `18`, `19` | Ready |
| Appendices (Glossary, Analysis Model, Issues List) & References | `23_REFERENCES_AND_TERMS.md`, `19` | Ready |
| End-Term Presentation (PPT with UPES Logo, Avenir font, Rubric alignment) | `20_PPT_MASTER_MATERIAL.md`, `25_CLAUDE_PPT_PROMPT.md` | Ready (`HUMAN INPUT REQUIRED` for screenshots & personal slide 1) |
| Viva & Core Computational Skills Defense (15 unmoderated marks) | `22_VIVA_CHEAT_SHEET.md` | Ready |

---

## Fields Marked `HUMAN INPUT REQUIRED`

Before submitting the final report or PPT, the student must fill in:
1. Project Title formatting & exact UPES specialization (`Computer Science & Engineering (Cyber Security & Forensics)`).
2. Student Name(s), Roll Number(s), SAP ID(s), Enrollment Number(s).
3. Project Guide / Mentor Name, Designation, HoD Name, Course Coordinator Name, Activity Coordinator Name, Dean SoCS name.
4. Academic session / project start-to-end months (for Declaration & PERT chart dates).
5. Live screenshots captured per [21_SCREENSHOT_CHECKLIST.md](file:///home/mr_fool/major_project/Risk_Bridge/learning/21_SCREENSHOT_CHECKLIST.md).
