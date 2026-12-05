# 19 — UPES Major Project Report Master Material

This document maps RiskBridge directly into the official **UPES School of Computer Science** templates found in `forms and templates/`:
- `Projec Report Format.docx` & `AC Documents/Project End-Term Report Format.docx`
- `Report or Presentation writing guidelines.docx`
- `Project SRS Template (Mid Term).docx`
- `AC Documents/Rubrics For Project Evaluation Explained_pdf.pdf`

---

## Mandatory UPES Formatting Specifications

*(From `Project SRS Template (Mid Term).docx` & `Report or Presentation writing guidelines.docx`)*

| Element | Required Style |
| :--- | :--- |
| **Body Font** | Times New Roman, **12 pt** |
| **Main Chapter Heading** | **ALL CAPITAL**, Times New Roman, **14 pt** |
| **Sub-Heading** | Times New Roman, **12 pt**, **Underlined** |
| **Line Spacing** | **1.15** |
| **Paragraph Alignment** | **Justified** |
| **Table Content Font** | Times New Roman, **10 pt** |
| **Table & Figure Captions** | Times New Roman, **11 pt** (number by chapter, e.g., `Fig. 3.1`, `Table 4.1`) |
| **Image Attribution** | Add source / "Author-generated" below all figures/images |
| **Abstract Limit** | Maximum **250 words** |
| **Submission Rule** | Upload softcopies to Project Directory 24 hours prior to evaluation |

---

## Front Matter (Before Chapter 1)

1. **Title Page** (`HUMAN INPUT REQUIRED`)
   - Title: *RiskBridge: Continuous GRC & Compliance Intelligence Platform*
   - Subtitle: *A Project Report submitted in partial fulfillment of the requirements for the award of the degree of BACHELOR OF TECHNOLOGY in COMPUTER SCIENCE & ENGINEERING (Specialization: Cyber Security & Forensics)*
   - Submitted by: `<Student Name(s)>`, `<Roll No(s)>` (`HUMAN INPUT REQUIRED`)
   - Under the guidance of: `<Guide Name, Designation>` (`HUMAN INPUT REQUIRED`)
   - School of Computer Science, University of Petroleum & Energy Studies, Bidholi, Via Prem Nagar, Dehradun, Uttarakhand — `<Month – Year>`
2. **Candidate's Declaration** (`HUMAN INPUT REQUIRED`)
   - Certifies work carried out during `<Month, Year>` to `<Month, Year>` under `<Guide Name>`, submitted to Department of Systemics / School of Computer Science, UPES.
3. **Acknowledgement** (`HUMAN INPUT REQUIRED`)
   - Expresses gratitude to Project Guide, Head of Department, Dean SoCS UPES, Course Coordinator, Activity Coordinator, friends, and parents.
4. **Abstract (<= 250 Words — Ready Draft)**
   - Summarize: Challenge of translating technical Wazuh alerts into NIST CSF 2.0 / ISO/IEC 27001:2022 controls and business risk; RiskBridge architecture (Next.js 16, FastAPI, Neon PostgreSQL, Neon Auth); 199-control catalog (106 active NIST outcomes + 93 third-party ISO summaries); two-stage NVIDIA Nemotron pipeline (`nemotron-3.5-rerank-8b` + `nemotron-3.5-bolt-e4b`) with persistent `AnalysisScan` history; deterministic 5×5 qualitative risk engine (`Likelihood × Impact`); strict tenant isolation and human-in-the-loop guardrails; 99 passing backend unit/API tests and 0 TypeScript errors.
   - **Factual Warning:** Do NOT mention RAG, pgvector, live Wazuh polling, automated AI risk scoring, or certification in the abstract.
5. **Table of Contents**, **List of Figures**, **List of Tables** (auto-generated in final Word document).

---

## Chapter-by-Chapter Content Blueprint

### CHAPTER 1: INTRODUCTION
- **Required Sections (UPES Format):** `1.1 History / Background`, `1.2 Requirement Analysis`, `1.3 Main Objective & Sub Objectives`, `1.4 PERT Chart & Legend`
- **Source Files:** `01_PROJECT_OVERVIEW.md`, `02_PROBLEM_OBJECTIVES_SCOPE.md`, `09_GRC_AND_COMPLIANCE_CONCEPTS.md`, `diagrams/12_PERT_CHART.md`
- **Diagrams:** `Fig. 1.1 PERT Chart` (adapted from `diagrams/12_PERT_CHART.md`; `HUMAN INPUT REQUIRED` for exact calendar dates)
- **Tables:** `Table 1.1 Project Objectives Alignment`, `Table 1.2 Hardware & Software Requirements` (from `04_TECHNOLOGY_STACK.md`)
- **Factual Warnings:** Explain why RiskBridge is a GRC & Compliance Intelligence MVP, distinct from a SIEM or vulnerability scanner.

### CHAPTER 2: SYSTEM ANALYSIS
- **Required Sections (UPES Format):** `2.1 Existing System & Literature Review`, `2.2 Motivations`, `2.3 Proposed System`, `2.4 SWOT Analysis`, `2.5 Modules`
- **Source Files:** `01_PROJECT_OVERVIEW.md`, `02_PROBLEM_OBJECTIVES_SCOPE.md`, `07_NIST_CSF_2_EXPLAINED.md`, `08_ISO_27001_2022_EXPLAINED.md`, `09_GRC_AND_COMPLIANCE_CONCEPTS.md`
- **Modules to Document (Exact Codebase Modules):**
  - `2.5.1` Authentication & Tenant Provisioning (`Neon Auth` + `POST /auth/provision`)
  - `2.5.2` Framework Reference Catalog (`106` NIST CSF 2.0 + `93` ISO/IEC 27001:2022)
  - `2.5.3` Alert Normalization & Incident Triage (`alert_normalization.py`, `/alerts`, `/incidents`)
  - `2.5.4` AI Control Mapping & Grounded Business Analysis (`control_matching.py`, `insights.py`, `analysis.py`)
  - `2.5.5` Deterministic 5×5 Risk Register & Matrix (`risk_scoring.py`, `/risks`, `/risk-matrix`, `/dashboard`)
- **Tables:** `Table 2.1 Existing Tools vs. RiskBridge`, `Table 2.2 SWOT Analysis`, `Table 2.3 NIST CSF 2.0 vs. ISO/IEC 27001:2022`.

### CHAPTER 3: DESIGN
- **Required Sections (UPES Format + SRS/Major Project Rubric):**
  - `3.1 System Architecture` (`diagrams/01_SYSTEM_ARCHITECTURE.md`)
  - `3.2 Use Case Model` (`diagrams/02_USE_CASE_DIAGRAM.md`)
  - `3.3 Data Flow Diagram (DFD Level 0 & Level 1)` (`diagrams/06_DATA_FLOW_DIAGRAM.md`)
  - `3.4 Class Diagram` (`diagrams/03_CLASS_DIAGRAM.md`)
  - `3.5 Sequence Diagram` (`diagrams/05_SEQUENCE_DIAGRAM.md`)
  - `3.6 Activity Diagram` (`diagrams/04_ACTIVITY_DIAGRAM.md`)
  - `3.7 State Transition Diagrams` (`diagrams/07_STATE_DIAGRAM.md`)
  - `3.8 Collaboration Diagram (IPC — Required for Major Project)` (`diagrams/08_COLLABORATION_DIAGRAM.md`)
  - `3.9 Deployment Diagram` (`diagrams/09_DEPLOYMENT_DIAGRAM.md`)
  - `3.10 Database ER Diagram` (`diagrams/10_DATABASE_ER_DIAGRAM.md`, `11_DATABASE_DESIGN.md`)
- **Factual Warnings:** All diagrams must reflect the real 9-table schema and direct 199-control reranking (no vector DB / no Wazuh server agent).

### CHAPTER 4: SYSTEM SPECIFICATIONS & CORE ENGINEERING
- **Required Sections:** Technology Stack, Database Schema & Constraints (`9` tables, `3` Alembic migrations), API Interface (`21` endpoints), AI Pipeline Specification (`diagrams/11_AI_WORKFLOW_DIAGRAM.md`), Security & Tenant Isolation (`EdDSA` JWT, `organization_id` filtering), Core Computational Skills (UPES End-Term 15-mark rubric item: HTTP/REST proxy, asymmetric EdDSA JWKS verification, atomic DB transactions, relational FKs/unique constraints, deterministic risk matrix, Docker multi-stage containers).
- **Source Files:** `03_FINAL_SYSTEM_ARCHITECTURE.md`, `04_TECHNOLOGY_STACK.md`, `06_AI_PIPELINE.md`, `10_RISK_METHODOLOGY.md`, `11_DATABASE_DESIGN.md`, `12_AUTH_TENANCY_SECURITY.md`, `13_API_DOCUMENTATION.md`, `16_SECURITY_ANALYSIS.md`.
- **Tables:** Tech Stack, 9-Entity Database Dictionary, 21-Endpoint API Reference, 5×5 Risk Matrix & Severity Bands, Security Controls Matrix.

### CHAPTER 5: IMPLEMENTATION & OUTPUT SCREENS
- **Required Sections:** `5.1 Seeding & Normalization Algorithms`, `5.2 AI Reranking & Grounded Analysis Pipeline`, `5.3 Deterministic Risk Scoring Implementation`, `5.4 User Interface Walkthrough & Output Screens`
- **Source Files:** `05_COMPLETE_SYSTEM_WORKFLOW.md`, `06_AI_PIPELINE.md`, `10_RISK_METHODOLOGY.md`, `14_FRONTEND_FEATURES.md`, `21_SCREENSHOT_CHECKLIST.md`
- **Screenshots (`HUMAN INPUT REQUIRED`):** Insert captured screenshots for `/`, `/sign-in`, `/dashboard`, `/ai-analysis`, `/scan-history`, `/alerts`, `/incidents`, `/risks`, `/risk-matrix`, `/frameworks`, plus Swagger `/docs`.

### CHAPTER 6: TESTING & RESULTS
- **Required Sections:** Test Strategy, Success & Failure Scenarios, Exception Handling (`400`, `401`, `404`, `409`, `413`, `422`, `503`), Automated Test Results (**99 passed pytest**, **0 TypeScript errors**), Static Lint Findings (18 Ruff, 10 ESLint).
- **Source Files:** `15_TESTING_AND_RESULTS.md`
- **Factual Warnings:** Explicitly note that backend tests mock PostgreSQL (`FakeDB`) and NVIDIA HTTP transport (`FakeTransport`) and did not execute live NVIDIA calls during test runs.

### CHAPTER 7: LIMITATIONS AND FUTURE ENHANCEMENTS
- **Source Files:** `17_LIMITATIONS_FUTURE_SCOPE.md`, `18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md`
- **Must Explicitly Include:** Absence of RAG/`pgvector`, manual Wazuh JSON upload vs. live polling, lack of RBAC/org admin, lack of `VALIDATE`/`REJECT` endpoint for `ControlMapping`, human-selected risk inputs (no AI risk scoring), and third-party ISO summary caveat.

### CHAPTER 8: CONCLUSION
- Summarize how RiskBridge achieves its MVP objective: bridging technical Wazuh alerts to NIST CSF 2.0 / ISO 27001:2022 controls, grounded executive explanations, persistent scan history, and deterministic 5×5 risk governance under strict multi-tenant and human-in-the-loop boundaries.

### APPENDICES & REFERENCES
- **Appendix A: Glossary & Acronyms** (`23_REFERENCES_AND_TERMS.md`)
- **Appendix B: Implemented vs. Not Implemented Truth Matrix** (`18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md`)
- **Appendix C: Sample Wazuh Alert Structures (`demo/*.json`)**
- **References:** Official NIST CSF 2.0, ISO/IEC 27001:2022 overview, FastAPI, SQLAlchemy, Next.js, Neon Auth, NVIDIA NIM, Docker docs (`23_REFERENCES_AND_TERMS.md`).
