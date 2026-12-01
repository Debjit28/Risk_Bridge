# Concepts

Record durable understanding, not every definition encountered.

## 2026-11-10: The Compliance "Three-Ingredient" Model

- **Learner's explanation:** A compliance platform checks whether an organization is following defined requirements and helps identify gaps.
- **Corrected understanding:** A useful simplified model is the intersection of **Rules**, **Evidence**, and **Gaps**:
  - **Rules:** Requirements or outcomes from frameworks such as NIST CSF and ISO/IEC 27001.
  - **Evidence:** Technical or organizational information used to assess those requirements.
  - **Gaps:** Areas where available evidence does not sufficiently demonstrate that the expected outcome is being met.
- **Example:** Expected outcome: managed laptops should use appropriate data-protection measures. Evidence shows encryption is disabled on some devices. RiskBridge can surface this as a gap requiring review and remediation.
- **Related concepts:** GRC (Governance, Risk, and Compliance), evidence management, audit readiness.

## 2026-11-14: Security Events and Compliance Context

- **Learner's explanation:** The backend needs separate areas for authentication, security data, compliance, risk, and reporting.
- **Corrected understanding:** RiskBridge separates **technical security information** from **GRC interpretation**. A security alert describes what a security tool observed; framework mapping identifies which cybersecurity outcomes or controls may be relevant to that event.
- **Example:** Repeated failed SSH authentication attempts are a technical security event. RiskBridge can analyze the event and suggest relevant NIST CSF or ISO/IEC 27001 controls for analyst review.
- **Important:** A security alert does not automatically prove that a framework requirement has failed or that the organization is non-compliant.
- **Related concepts:** Separation of concerns, security monitoring, compliance mapping, human-in-the-loop review.

## 2026-11-20: Framework Retrieval and Reranking

- **Earlier understanding:** A large control catalog would require vector search before reranking.
- **Current understanding:** RiskBridge's MVP currently contains **199 framework entries**:
  - NIST CSF 2.0: **106 active outcomes**
  - ISO/IEC 27001:2022: **93 Annex A controls**
- The current NVIDIA Nemotron reranking API supports enough passages for the complete MVP catalog, so RiskBridge currently sends all 199 candidates in **one reranking request**.
- **Current pipeline:**
  - Security incident context
  - → 199 stored framework candidates
  - → Nemotron 3.5 Rerank 8B
  - → Top relevant controls/outcomes
- **Future optimization:** If the framework catalog becomes substantially larger, candidate retrieval using keyword search, embeddings, pgvector, or another retrieval mechanism can be introduced before reranking.
- **Infrastructure:** PostgreSQL is hosted on Neon, while the FastAPI backend and Next.js frontend are containerized with Docker.

## 2026-12-02: Two AI Jobs, Not One

- **Learner's explanation:** Use AI to map alerts to controls and explain the incident.
- **Corrected understanding:** These are two separate AI tasks with separate responsibilities:
  - **Nemotron 3.5 Rerank 8B** answers: *Which NIST/ISO controls are most relevant?*
  - **Nemotron 3.5 Bolt E4B** answers: *What does this security event mean to the business, and what should the organization consider doing about it?*
- **Example:** For an SSH brute-force alert:
  - Rerank 8B may surface authentication, monitoring, incident-management, and mitigation controls.
  - Bolt E4B explains the event in business language and recommends actions such as reviewing authentication logs, investigating successful access, strengthening SSH authentication, and reducing recurrence.
- **Design principle:** AI remains advisory. It assists analysts rather than making final compliance decisions.
- **Related concepts:** Separation of concerns, grounded AI, advisory AI, human-in-the-loop decision making.

## 2026-12-02: Raw Logits Are Not Confidence

- **Learner's explanation:** A relevance score could be interpreted as an AI confidence percentage.
- **Corrected understanding:** Nemotron Rerank returns **raw relevance logits**, which may be negative values such as `-2.93`.
- The logits are useful for ordering candidates: a higher logit represents a stronger ranking relative to the other candidates.
- They are **not probabilities, percentages, compliance scores, or proof that a mapping is correct**.
- **Applied decision:** RiskBridge does not store raw reranker logits as `ai_confidence_score` under the current schema. Raw logits are exposed only as ranking information in the demo response/UI.

## 2026-12-02: Grounding — Facts, Inference, and Recommendations

RiskBridge deliberately separates three types of AI output:

- **Observed Facts:** Information directly supported by the uploaded security alert.
- **Potential Business Impact:** Reasonable consequences inferred from the available evidence but not claimed as confirmed events.
- **Recommended Actions:** Practical steps that analysts or organizations should consider taking.

**Example:**

Observed fact:
`Malware was detected on a monitored endpoint.`

Acceptable potential impact:
`If the malware executed successfully, system availability or data confidentiality could be affected.`

Unsupported claim:
`Customer data was stolen.`

The final statement must not be made unless the supplied evidence actually supports it.

## 2026-12-02: Framework Data vs Tenant Data

RiskBridge separates shared reference information from organization-specific information.

**Global reference data:**
- Framework
- Control

Examples:
- NIST CSF 2.0
- ISO/IEC 27001:2022

**Tenant-owned data:**
- User
- Risk
- SecurityAlert
- Incident
- ControlMapping

Tenant-owned records carry an `organization_id`.

- **Important:** A database foreign key alone does not provide tenant isolation.
- Tenant isolation is enforced when API queries use the authenticated local user's `organization_id` to restrict which records can be accessed.
- Organization A must not be able to retrieve Organization B's risks, alerts, incidents, or mappings.

## 2026-12-02: Current RiskBridge AI Demo Flow

The current working demo is:

**Security Alert JSON**
→ FastAPI parses structured security context
→ PostgreSQL provides 199 NIST/ISO candidates
→ Nemotron 3.5 Rerank 8B ranks the candidates
→ Top 5 framework mappings are surfaced
→ Nemotron 3.5 Bolt E4B receives the grounded alert context and mapped controls
→ Business explanation and recommended actions are generated
→ Human review remains required

The AI does **not** automatically declare:
- compliance or non-compliance,
- a confirmed breach,
- data exfiltration,
- regulatory violation,
- or final organizational risk.

## Future Concept: Risk Assessment

Risk scoring is a separate concern from framework mapping and incident explanation.

The intended model is:

**Risk Score = Likelihood × Impact**

where Likelihood and Impact use a documented 1–5 assessment methodology.

The backend should calculate the final score deterministically after the assessment values are established.

AI may later **suggest** Likelihood or Impact when sufficient evidence and business context are available, but it should not invent missing business context or act as the final risk owner.

The resulting risks can later be visualized using:
- a 5×5 Likelihood × Impact heatmap,
- risk-severity distribution,
- prioritized risk lists,
- and other dashboard metrics based on real stored Risk data.