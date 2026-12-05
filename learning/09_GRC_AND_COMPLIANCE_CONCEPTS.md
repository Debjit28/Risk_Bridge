# 09 — GRC and Compliance Concepts

## Core Terminology (Simple, Technical, and Viva Definitions)

| Concept | Simple Meaning | Technical / RiskBridge Implementation |
| :--- | :--- | :--- |
| **Governance (G)** | Rules, leadership direction, and accountability for security. | Represented by **NIST CSF `GOVERN` (31 outcomes)**, **ISO `ORGANIZATIONAL` (37 controls)**, and human validation boundaries. |
| **Risk (R)** | The likelihood and business impact of something going wrong. | Managed via the `risks` table, `risk_scoring.py` (`Likelihood × Impact`), `/risks` register, and `/risk-matrix` 5×5 grid. |
| **Compliance (C)** | Following external standards, laws, or security frameworks. | Supported by the global `frameworks` & `controls` catalog (199 entries) and `control_mappings` / `analysis_scans` suggestions. |
| **GRC** | Governance, Risk, and Compliance working together as one system. | RiskBridge connects technical security events (`SecurityAlert`) $\rightarrow$ `Incident` $\rightarrow$ `Risk` & `Control` mapping. |
| **Framework** | A published catalog of security best practices or requirements. | `Framework` model (`NIST CSF 2.0` and `ISO/IEC 27001:2022`). |
| **Control** | A specific security measure or outcome within a framework. | `Control` model (`control_code`, `category`, `title`, `description`). |
| **Security Alert** | A raw technical warning reported by a monitoring tool (like Wazuh). | `SecurityAlert` model preserving `rule_id`, `rule_level`, `agent_name`, `timestamp`, and `raw_payload` JSON. |
| **Incident** | A security alert confirmed by a human analyst to require investigation. | `Incident` model created via `POST /alerts/{id}/convert`; alerts are **not** automatically incidents. |
| **Risk Register** | Central log of assessed organizational risks, scores, and statuses. | `/risks` UI backed by `/risks` CRUD API (`Risk` table). |
| **Risk Matrix** | A 5×5 visual grid plotting Likelihood (rows) against Impact (columns). | `/risk-matrix` interactive UI and `/dashboard` preview matrix. |
| **Control Mapping** | Linking a security event/incident to relevant framework controls. | `ControlMapping` table (status `"SUGGESTED"`, `validated_by=None`) and `AnalysisScan.top_suggestions`. |
| **Evidence** | Unaltered technical records supporting security or audit review. | `SecurityAlert.raw_payload` + `timestamp`, committed to PostgreSQL **before** AI calls run. |
| **Tenant Isolation** | Ensuring Organization A can never read or modify Organization B's data. | Every operational query filters by `current_user.organization_id` (plus `initiated_by_user_id` on `AnalysisScan`). |
| **Human-in-the-Loop** | Keeping humans in charge of final decisions while AI assists. | Humans choose Likelihood/Impact, humans convert alerts to incidents, and AI mappings remain `"SUGGESTED"`. |

---

## How RiskBridge Differs from Related Tools

| Tool Category | Primary Job | How RiskBridge Is Different |
| :--- | :--- | :--- |
| **SIEM (e.g., Wazuh, Splunk)** | Collects logs, correlates events across agents, and fires technical alerts. | RiskBridge does **not** replace Wazuh or run log agents. It **consumes** Wazuh-style alert JSON and translates it into GRC context (frameworks, business impact, and risk register entries). |
| **Vulnerability Scanner (e.g., Nessus, Trivy)** | Scans hosts/containers for CVEs, open ports, and missing patches. | RiskBridge does not scan networks or software packages; it evaluates security event alerts against governance controls and qualitative business risk. |
| **Generic AI Chatbot (e.g., ChatGPT)** | Answers free-form prompts without persistent tenant schema or deterministic guardrails. | RiskBridge binds AI to a fixed 199-control database catalog, enforces strict JSON schemas (`observed_facts` vs `potential_business_impact`), exposes raw reranker logits honestly, persists scan history, and isolates tenants. |
| **Enterprise GRC Suite (e.g., Vanta, Drata, ServiceNow GRC)** | Full compliance automation with continuous cloud integrations, auditor portals, policy editors, vendor risk, and automated evidence collection. | RiskBridge is a focused **academic MVP** proving the alert-to-control-and-risk workflow without claiming policy management, auditor portals, or compliance certification. |
