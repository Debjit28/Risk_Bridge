# 10 — Risk Methodology

*(Verified directly against `backend/src/backend/services/risk_scoring.py`, `backend/src/backend/schemas/risk.py`, `backend/src/backend/api/risks.py`, and `client/risk_bridge/lib/risk.ts`.)*

---

## Core Formula & Authority Model

RiskBridge implements a **deterministic 5×5 qualitative risk matrix**:

$$\text{Risk Score} = \text{Likelihood} \times \text{Impact}$$

### Server-Side Authority
- Even though the frontend displays a live preview (`Likelihood × Impact = Score · Level`) inside the New/Edit Risk modal (`risk-register.tsx`), the UI explicitly notes: `"Preview only — backend remains authoritative"`.
- In `backend/src/backend/schemas/risk.py`, `RiskCreate` and `RiskUpdate` **only accept** `title`, `description`, `likelihood` (`1..5`), and `impact` (`1..5`).
- In `backend/src/backend/api/risks.py`, `create_risk()` and `update_risk()` call `assess_risk(likelihood, impact)` on the server and defensively strip `risk_score` and `risk_level` if a client attempts to inject them (`test_client_cannot_override_calculated_fields_on_create` / `_on_update`).

---

## Scales & Severity Bands

### Likelihood Scale (1–5)
| Value | Label (`LIKELIHOOD_LABELS`) | Meaning |
| :---: | :--- | :--- |
| **1** | **Rare** | Highly unlikely under normal operating conditions. |
| **2** | **Unlikely** | Could occur occasionally but not expected soon. |
| **3** | **Possible** | Reasonable chance of occurring given current exposure. |
| **4** | **Likely** | Expected to occur unless controls are strengthened. |
| **5** | **Almost Certain** | Active or recurring threat condition observed. |

### Impact Scale (1–5)
| Value | Label (`IMPACT_LABELS`) | Meaning |
| :---: | :--- | :--- |
| **1** | **Insignificant** | Minimal operational or data effect. |
| **2** | **Minor** | Localized disruption; limited recovery effort. |
| **3** | **Moderate** | Noticeable service degradation or bounded sensitive exposure. |
| **4** | **Major** | Significant business disruption, regulatory attention, or data loss. |
| **5** | **Severe** | Catastrophic impact on core operations, availability, or trust. |

### Severity Bands (`RISK_BANDS` in `risk_scoring.py`)
| Score Range | Risk Level | UI Badge / Matrix Styling |
| :---: | :--- | :--- |
| **1 – 4** | `LOW` | Neutral slate (`border-white/10`) |
| **5 – 9** | `MEDIUM` | Sky blue (`border-sky-300/20`) |
| **10 – 16** | `HIGH` | Amber (`border-amber-300/20`) |
| **17 – 25** | `CRITICAL` | Rose red (`border-rose-300/20`) |

---

## Complete 5×5 Matrix

*(Rows = Likelihood 5 down to 1; Columns = Impact 1 to 5)*

| Likelihood \ Impact | 1 (Insignificant) | 2 (Minor) | 3 (Moderate) | 4 (Major) | 5 (Severe) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **5 — Almost Certain** | 5 (`MEDIUM`) | 10 (`HIGH`) | 15 (`HIGH`) | 20 (`CRITICAL`) | 25 (`CRITICAL`) |
| **4 — Likely** | 4 (`LOW`) | 8 (`MEDIUM`) | 12 (`HIGH`) | 16 (`HIGH`) | 20 (`CRITICAL`) |
| **3 — Possible** | 3 (`LOW`) | 6 (`MEDIUM`) | 9 (`MEDIUM`) | 12 (`HIGH`) | 15 (`HIGH`) |
| **2 — Unlikely** | 2 (`LOW`) | 4 (`LOW`) | 6 (`MEDIUM`) | 8 (`MEDIUM`) | 10 (`HIGH`) |
| **1 — Rare** | 1 (`LOW`) | 2 (`LOW`) | 3 (`LOW`) | 4 (`LOW`) | 5 (`MEDIUM`) |

---

## How Are Likelihood and Impact Decided?

> **Honest Implementation Truth:**  
> Likelihood and Impact in the final RiskBridge application are **100% human-selected** by the analyst when creating or editing a risk on `/risks` (or calling `POST /risks` / `PATCH /risks/{risk_id}`).  
> **Automatic AI risk scoring is NOT IMPLEMENTED / FUTURE SCOPE.** Although the `risks` table contains an `ai_suggested` boolean column (default `False`), no backend endpoint or service populates `likelihood`, `impact`, or `ai_suggested` using AI.

### Concrete Examples
1. **Weak SSH Authentication on Public Server:** Analyst selects `Likelihood = 4 (Likely)` and `Impact = 4 (Major)` $\rightarrow$ Backend computes `risk_score = 16`, `risk_level = "HIGH"`.
2. **Legacy Test Host Without MFA (Isolated Lab):** Analyst selects `Likelihood = 2 (Unlikely)` and `Impact = 2 (Minor)` $\rightarrow$ Backend computes `risk_score = 4`, `risk_level = "LOW"`.
3. **Unpatched Critical RCE on Production Customer DB:** Analyst selects `Likelihood = 4 (Likely)` and `Impact = 5 (Severe)` $\rightarrow$ Backend computes `risk_score = 20`, `risk_level = "CRITICAL"`.

---

## Limitations of Qualitative 5×5 Risk Matrices

1. **Subjectivity:** Two analysts may rate the same threat as Likelihood 3 vs 4 without a quantitative calibration rubric.
2. **Range Compression:** Very different scenarios (e.g., `1×5=5` rare catastrophic event vs `2×3=6` unlikely moderate event) map to similar `MEDIUM` scores despite requiring very different mitigation strategies.
3. **Ordinal Multiplication:** Multiplying ordinal ranks (1–5) is a pragmatic GRC convention rather than true financial expected loss ($\text{ALE} = \text{SLE} \times \text{ARO}$).
4. **No Automated Asset Criticality Weighting:** Current MVP risks are standalone tenant records (optional `incident_id` FK in DB, not yet linked via `/risks` UI form).
