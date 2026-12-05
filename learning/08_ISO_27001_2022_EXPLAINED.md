# 08 — ISO/IEC 27001:2022 Explained

## Conceptual Overview

- **What is ISO?** The **International Organization for Standardization (ISO)** develops voluntary, consensus-based international standards. **IEC** is the International Electrotechnical Commission.
- **What is ISO/IEC 27001?** The world's leading international standard for establishing, implementing, maintaining, and continually improving an **Information Security Management System (ISMS)**.
- **What is an ISMS?** A systematic, risk-based management framework of policies, procedures, roles, and technical controls that protects an organization's information assets (confidentiality, integrity, and availability).
- **What is Certification?** Formal accreditation granted only after an independent external accredited auditor performs a multi-stage ISMS audit (Stage 1 documentation review + Stage 2 operational effectiveness audit) against ISO/IEC 27001 clauses 4–10 and Annex A.

---

## Annex A & the 93 Controls (2022 Edition)

In the 2022 revision of ISO/IEC 27001, **Annex A** was reorganized from 114 controls across 14 domains into **93 controls grouped into 4 clear themes**:

| Theme Code in RiskBridge | Theme Name | Focus Area | Control Count in RiskBridge DB | Example Codes |
| :--- | :--- | :--- | :---: | :--- |
| `ORGANIZATIONAL` | **Organizational Controls** | Policies, roles, segregation of duties, threat intelligence, incident management, supplier security (`A.5.*`) | **37** | `A.5.1`, `A.5.24`, `A.5.25` |
| `PEOPLE` | **People Controls** | Screening, terms of employment, security awareness training, disciplinary process (`A.6.*`) | **8** | `A.6.1`, `A.6.3` |
| `PHYSICAL` | **Physical Controls** | Physical security perimeters, entry controls, equipment protection (`A.7.*`) | **14** | `A.7.1`, `A.7.4` |
| `TECHNOLOGICAL` | **Technological Controls** | Endpoint devices, privileged access, authentication, malware protection, logging, network security (`A.8.*`) | **34** | `A.8.5`, `A.8.7`, `A.8.15`, `A.8.16` |
| | **Total** | **ISO/IEC 27001:2022 Annex A** | **93** | |

*(Verified directly from `backend/src/backend/data/iso-27001-annex-a.json` and `backend/src/backend/scripts/seed_iso_27001.py`.)*

---

## How RiskBridge Uses ISO/IEC 27001:2022 (and Legal/Copyright Honesty)

1. **Third-Party Summarized Dataset:** Official ISO/IEC 27001:2022 normative text is copyrighted by ISO. Therefore, `seed_iso_27001.py` loads `iso-27001-annex-a.json`—a **third-party summarized dataset** with example evidence ideas—and explicitly prefixes every description with:
   `"Third-party summary (not official ISO normative text): ..."`
   and marks the framework description: `"Third-party summarized dataset; not official ISO normative text."`
2. **Strict Validation on Seeding:** `seed_iso_27001.py` validates that there are **exactly 93** controls, zero duplicate IDs, and only the 4 valid themes (`organizational`, `people`, `physical`, `technological`) before committing.
3. **Dual-Framework AI Reranking:** The 93 ISO controls sit alongside the 106 NIST CSF 2.0 outcomes in PostgreSQL (**199 total**), allowing Nemotron Rerank 8B to surface relevant controls from *both* frameworks for any uploaded Wazuh alert.

---

## ISO/IEC 27001:2022 vs. NIST CSF 2.0

| Dimension | NIST CSF 2.0 | ISO/IEC 27001:2022 |
| :--- | :--- | :--- |
| **Origin** | U.S. NIST (Public, freely downloadable) | International ISO/IEC (Paid/copyrighted standard) |
| **Primary Nature** | Outcome-based cybersecurity risk framework | Certifiable management system specification (ISMS) |
| **Structure** | 6 Functions (`GV, ID, PR, DE, RS, RC`), **106** outcomes | Clauses 4–10 + **93** Annex A controls across 4 themes |
| **Certification** | No formal certification | Yes — third-party accredited ISMS certification |
| **In RiskBridge** | Official NIST CPRT export text | Third-party summaries + example evidence |

### How Organizations Use Both Together
Organizations often use **NIST CSF 2.0** to structure day-to-day cyber risk posture, detection, and response programs, while using **ISO/IEC 27001:2022** to run a formal auditable ISMS for international enterprise customers. RiskBridge surfaces candidate controls from both catalogs side by side from a single security alert.

---

## Why RiskBridge Does NOT Claim ISO Certification

- A software tool cannot grant ISO/IEC 27001 certification—only an accredited external certification body can do that.
- Ranking a control like `A.8.7` (Protection against malware) during an alert scan only indicates **topical relevance for analyst investigation**, not ISMS Clause 4–10 conformity, Statement of Applicability (SoA) completeness, or audit readiness.
- Both `/frameworks` and `/dashboard` explicitly display disclaimers: `"Catalog size is not compliance coverage"` and `"Catalog entries are reference text. They do not indicate assessment results or certification."`
