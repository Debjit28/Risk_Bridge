# 02 — Problem Statement, Objectives, SWOT & Scope

*(Prepared in academic UPES Report / SRS style based strictly on the final RiskBridge implementation.)*

---

## 1. Problem Statement

Modern organizations rely on endpoint and host-based intrusion detection systems such as **Wazuh** to monitor infrastructure. While these tools generate rich technical alerts (rule IDs, severity levels, IP addresses, process paths, and file checksums), security and compliance teams face three practical gaps:

1. **Semantic Gap Between Alerts and Compliance:** Raw SIEM JSON alerts describe low-level technical events, whereas governance frameworks such as **NIST CSF 2.0** (106 outcomes) and **ISO/IEC 27001:2022** (93 Annex A controls) are written in abstract control language. Manually cross-referencing every alert against 199 controls is time-consuming and inconsistent.
2. **Communication Gap with Business Stakeholders:** Non-technical leadership cannot easily interpret raw Wazuh fields (e.g., `rule_level: 10`, `eventID: 4672`) to understand observed facts, potential business impact, and immediate response priorities.
3. **Uncontrolled AI & Unstructured Risk Tracking:** Using unguarded general-purpose LLMs on security logs risks hallucinated breach claims and fabricated compliance verdicts. Furthermore, alerts are often treated in isolation without linking them to structured incidents, deterministic risk registers, or tenant-isolated audit history.

**RiskBridge** addresses this problem by combining bounded alert normalization, full-catalog AI control reranking, grounded business-impact summarization, deterministic 5×5 risk scoring, and strict human-in-the-loop oversight inside a multi-tenant web platform.

---

## 2. Motivation

- **Bridging SecOps and GRC:** Creating a unified workflow where security signals inform incident triage, compliance control visibility, and risk posture.
- **Responsible AI Design:** Demonstrating that AI can accelerate control discovery and stakeholder communication while remaining strictly advisory (separating facts from inference, exposing raw logits honestly instead of fake percentages, and never claiming automated certification).
- **Cybersecurity Engineering Rigor:** Applying server-side tenant isolation, EdDSA JWT verification via JWKS, idempotent database seeding, deterministic server-side risk computation, and graceful degradation when external AI APIs fail.

---

## 3. Objectives (SMART)

1. **Standardized Framework Repository:** Build and idempotently seed a relational PostgreSQL catalog containing **106 active NIST CSF 2.0 outcomes** (excluding withdrawn historical elements) and **93 third-party ISO/IEC 27001:2022 Annex A control summaries** (199 total candidates).
2. **Secure Multi-Tenant Access:** Implement authentication via Neon Auth (EdDSA JWTs) with server-side user provisioning and strict `organization_id` tenant isolation across all alerts, incidents, risks, and scan records.
3. **Bounded Alert Normalization:** Parse and persist Wazuh-style JSON alerts (including Elastic `_source`-wrapped and Windows Sysmon `eventdata` payloads) up to 256 KB with per-organization duplicate detection (`wazuh_alert_id`).
4. **Two-Stage Grounded AI Pipeline:** Integrate `nvidia/nemotron-3.5-rerank-8b` to rank all 199 controls in a single request and `nvidia/nemotron-3.5-bolt-e4b` to produce structured, fact-grounded business explanations and action plans, persisting every scan (`AnalysisScan`) so history loads without redundant AI calls.
5. **Deterministic Risk & Incident Lifecycle:** Provide analyst-controlled conversion of alerts to incidents and full CRUD risk management using a deterministic 5×5 qualitative matrix (`Risk Score = Likelihood × Impact`, bands `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) computed exclusively on the backend.
6. **Containerized Delivery & Verification:** Package the Next.js frontend and FastAPI backend using Docker Compose and verify core logic, security boundaries, and failure handling through automated tests (`pytest` and TypeScript type-checking).

---

## 4. Target Beneficiaries

- **Security Operations (SOC) Analysts:** Faster triage of Wazuh JSON alerts and immediate visibility into relevant NIST/ISO controls and investigation steps.
- **GRC & Compliance Analysts:** Clear mapping context between security incidents and framework controls, plus a tenant-scoped Risk Register and 5×5 Risk Matrix.
- **IT Managers / Business Stakeholders:** Concise, jargon-free summaries distinguishing verified `observed_facts` from `potential_business_impact`.
- **Cybersecurity Students / Academic Evaluators:** A transparent reference architecture illustrating multi-tenant SaaS security, deterministic vs. probabilistic system boundaries, and responsible AI integration.

---

## 5. SWOT Analysis (Required by UPES SRS & Synopsis Rubric)

| Category | RiskBridge Final Implementation Analysis |
| :--- | :--- |
| **Strengths** | • Clear separation between deterministic backend logic (risk scoring, tenant filtering) and advisory AI.<br>• Real official NIST CSF 2.0 (106 outcomes) + ISO/IEC 27001:2022 (93 summaries) dataset.<br>• Persistent `AnalysisScan` history prevents duplicate AI API costs.<br>• Graceful degradation (`COMPLETED` / `PARTIAL` / `FAILED` scan states) and 99 automated backend tests. |
| **Weaknesses** | • Manual JSON file upload rather than live Wazuh Manager/Indexer polling.<br>• Single `"analyst"` role per provisioned personal organization; no RBAC or multi-user org admin.<br>• No `VALIDATE`/`REJECT` endpoint/UI yet for `ControlMapping` records.<br>• ISO dataset uses third-party summaries rather than licensed official ISO normative text. |
| **Opportunities** | • Adding `pgvector` embeddings and RAG when scaling to thousands of controls across SOC 2, HIPAA, or PCI-DSS.<br>• Connecting live Wazuh webhook/API ingestion and automated evidence attachment.<br>• Adding full RBAC (`admin`, `analyst`, `auditor`) and PDF/CSV audit export reports. |
| **Threats** | • External dependency on NVIDIA NIM API availability and latency.<br>• Risk of users misinterpreting AI-suggested controls or raw logits as formal audit certification without proper disclaimers.<br>• Qualitative 5×5 risk matrix subjectivity if analysts assign Likelihood/Impact inconsistently. |

---

## 6. Project Scope

### In Scope (Implemented in Final MVP)
- Neon Auth email/password sign-up and sign-in; EdDSA JWT verification via JWKS; idempotent user/organization provisioning.
- Tenant-scoped persistence of `SecurityAlert`, `Incident`, `Risk`, `ControlMapping`, and `AnalysisScan` records.
- Global reference catalog of 199 controls (NIST CSF 2.0 + ISO/IEC 27001:2022) with search/filter UI.
- Manual upload and normalization of Wazuh-style JSON alerts (<= 256 KB) and REST alert ingestion (`POST /alerts`).
- Single-pass full-catalog reranking (`nvidia/nemotron-3.5-rerank-8b`) and structured explanation (`nvidia/nemotron-3.5-bolt-e4b`).
- Persistent Scan History (`/scan-history`) and live tenant dashboard (`/dashboard`) with Recharts visualization and 5×5 Risk Matrix (`/risk-matrix`).
- Manual alert-to-incident conversion and deterministic server-side risk scoring CRUD (`/risks`).
- Containerized deployment via Docker Compose (`backend` + `frontend` connected to Neon cloud).

### Out of Scope (Not Implemented / Future Scope)
- **RAG / Vector Search / Embeddings / `pgvector`** (full 199-control catalog is reranked directly).
- **Live Wazuh Manager / Indexer API polling** or real-time syslog streaming.
- **Full RBAC, organization admin consoles, or multi-user org invitations**.
- **Automated AI risk scoring** (AI does not set Likelihood or Impact).
- **ControlMapping `VALIDATE` / `REJECT` endpoints and remediation workflow tracking**.
- **Policy management, audit management, vendor risk management, evidence object storage**.
- **Automated compliance percentages, audit readiness scores, or regulatory certification claims**.
- **SOC 2, HIPAA, PCI-DSS, or custom framework upload**.

---

## 7. Constraints, Assumptions & Ethical Boundaries

### Technical & Operational Constraints
- **Upload Size Limit:** Alert JSON uploads are capped at **256 KB** (`MAX_UPLOAD_BYTES = 256 * 1024`).
- **Reranker Context:** Full-catalog reranking assumes the seeded framework catalog fits within NVIDIA's single-request passage limit (verified for 199 controls).
- **TLS Certificate Environment:** Local host execution via `backend/.venv` requires `SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt` on Linux hosts where uv-managed Python lacks default CA paths; the Docker image includes valid CA certificates.
- **Third-Party ISO Text:** Because ISO/IEC 27001:2022 normative text is copyrighted, the project uses third-party summarized Annex A descriptions and explicitly labels them as non-normative.

### Assumptions
- Operators provide valid Neon PostgreSQL, Neon Auth, and NVIDIA API credentials via environment variables (`.env`).
- Analysts understand that Wazuh JSON files represent security telemetry requiring human triage before creating formal incidents or risks.

### Ethical Boundaries
- **Human-in-the-Loop Accountability:** AI never declares a confirmed breach, data exfiltration, or compliance violation unless explicitly stated in evidence, and never auto-validates controls.
- **Transparency Over Hype:** Raw reranker logits (often negative floats like `-2.93`) are displayed as *raw relevance scores* rather than disguised as misleading accuracy/confidence percentages.
- **Data Isolation & Secret Protection:** API keys (`NVIDIA_AI_API_KEY`) and database credentials never leave the server or enter client bundles.
