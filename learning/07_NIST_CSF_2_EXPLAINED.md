# 07 — NIST CSF 2.0 Explained

## Beginner & Conceptual Explanation

- **What is NIST?** The **National Institute of Standards and Technology (NIST)** is a non-regulatory U.S. government agency that publishes globally recognized cybersecurity standards and guidelines.
- **What is CSF 2.0?** The **Cybersecurity Framework (CSF) 2.0**, released in February 2024, is a voluntary, outcome-based framework designed to help organizations of any size or industry understand, assess, prioritize, and communicate cybersecurity risks.
- **Who uses it?** Enterprises, banks, healthcare providers, government agencies, startups, and security auditors worldwide—because it provides a shared vocabulary between technical security teams and executive leadership.

---

## The 6 Core Functions & Actual RiskBridge Catalog Counts

Unlike CSF 1.1 (which had 5 functions), **NIST CSF 2.0 introduced a 6th overarching function: GOVERN (`GV`)**. RiskBridge seeds all **106 active subcategories** directly from the official NIST CPRT JSON (`backend/src/backend/data/csf-export.json`) using `seed_frameworks.py`, which filters out **91** historical/withdrawn CSF 1.1 elements (`WR-*` links).

| Code | Function | Purpose | Active Outcomes in RiskBridge DB |
| :---: | :--- | :--- | :---: |
| **GV** | **GOVERN** | Establish and monitor cybersecurity risk management strategy, policy, roles, and supply-chain oversight. | **31** |
| **ID** | **IDENTIFY** | Understand current cybersecurity risks to systems, assets, data, and capabilities (`ID.AM`, `ID.RA`, `ID.IM`). | **21** |
| **PR** | **PROTECT** | Use safeguards to manage cybersecurity risk, including identity/access (`PR.AA`), data security (`PR.DS`), and platform security (`PR.PS`). | **22** |
| **DE** | **DETECT** | Find and analyze possible cybersecurity attacks and compromises (`DE.CM`, `DE.AE`). | **11** |
| **RS** | **RESPOND** | Take action regarding a detected cybersecurity incident (`RS.MA`, `RS.AN`, `RS.CO`, `RS.MI`). | **13** |
| **RC** | **RECOVER** | Restore assets and operations affected by a cybersecurity incident (`RC.RP`, `RC.CO`). | **8** |
| | **Total** | **Official NIST CSF 2.0 Catalog** | **106** |

---

## Understanding NIST Codes (Using Actual Catalog Examples)

NIST CSF 2.0 uses a hierarchical identifier: **`FUNCTION.CATEGORY-SUBCATEGORY`**:

- **`PR.AA-01`** (*Protect → Identity Management, Authentication, and Access Control*):  
  *"Identities and credentials for authorized users, services, and hardware are managed by the organization."*  
  *(Relevant when alerts show invalid/unauthorized user login attempts or service account misuse.)*
- **`PR.AA-05`** (*Protect → Identity Management, Authentication, and Access Control*):  
  *"Access permissions, entitlements, and authorizations are defined in a policy, managed, enforced, and reviewed, and incorporate the principles of least privilege and separation of duties."*  
  *(Relevant to Windows `eventID: 4672` special privileges assigned to new logon.)*
- **`DE.CM-01`** (*Detect → Continuous Monitoring*):  
  *"Networks and network services are monitored to find potentially adverse events."*  
  *(Relevant when Wazuh flags SSH brute-force or network intrusion patterns.)*
- **`DE.AE-02`** (*Detect → Adverse Event Analysis*):  
  *"Potentially adverse events are analyzed to better understand associated activities."*
- **`RS.MA-01` / `RS.AN-03`** (*Respond → Incident Management / Analysis*):  
  Covers executing the incident response plan and performing technical analysis when an alert is escalated.

---

## How RiskBridge Uses NIST CSF 2.0

1. **Reference Catalog (`/frameworks`):** Loaded globally into `frameworks` (`name="NIST CSF"`, `version="2.0"`) and `controls` (106 rows) with zero duplication and full official outcome text.
2. **AI Candidate Pool (`/ai-analysis`, `/incidents/{id}/suggest-controls`):** Combined with 93 ISO controls (199 total) and sent to `nvidia/nemotron-3.5-rerank-8b` whenever an alert or incident is analyzed.
3. **Grounded Context:** Top-ranked NIST controls are passed to `nvidia/nemotron-3.5-bolt-e4b` so recommended actions align with standard cybersecurity practices.

---

## Why Mapping $\neq$ Compliance

- **Simple Explanation:** Showing that a fire alarm triggered and relates to *"Fire Safety Rule 101"* does not prove the building passes its annual fire inspection.
- **Technical / GRC Explanation:** Control mapping in RiskBridge links an observed security alert or incident to **potentially relevant** NIST outcomes. It does **not** test whether the organization's policy, implementation, and continuous evidence satisfy the outcome across all assets. Therefore, RiskBridge **never** generates compliance percentages or "compliant/non-compliant" verdicts.

---

## Viva Questions on NIST CSF 2.0

1. **Q: Why did your seeder need to exclude `WR-` elements from `csf-export.json`?**  
   **A:** NIST's official CPRT JSON includes CSF 1.1 transition/withdrawn records (91 items like `ID.BE-01` linked via `WR-ID.BE-01` `withdraw_reason` relationships) plus duplicate cross-reference entries. Filtering `relationships` for `WR-*` ensures exactly the **106** active CSF 2.0 outcomes are seeded.
2. **Q: What is the difference between NIST CSF 1.1 and 2.0?**  
   **A:** CSF 2.0 (2024) added the 6th core function **GOVERN (`GV`)** to emphasize organizational leadership, policy, and supply-chain risk governance alongside Identify, Protect, Detect, Respond, and Recover.
3. **Q: Does RiskBridge tell an organization it is "NIST compliant"?**  
   **A:** No. Mapping identifies relevant controls for analyst review; compliance requires formal organizational evidence and human validation.
