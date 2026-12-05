# 22 — Viva Cheat Sheet (UPES End-Term & Core Computational Skills)

Each question includes a **Short Answer** (15-second crisp reply) and a **Deeper Answer** (technical depth for panel follow-ups and the 15-mark Core Computational Skills rubric).

---

## 1. Project & GRC Fundamentals

### Q1: What does RiskBridge do in one line, and how is it different from Wazuh?
- **Short Answer:** RiskBridge takes Wazuh-style security alerts, maps them to relevant NIST CSF 2.0 and ISO/IEC 27001:2022 controls using AI, explains business impact, and tracks 5×5 risks—while keeping humans in charge.
- **Deeper Answer:** Wazuh is a SIEM/EDR that detects technical endpoint events (SSH brute force, file integrity changes, malware). RiskBridge is a GRC intelligence layer *above* the alert: it normalizes the alert, preserves raw evidence, evaluates 199 compliance controls via Nemotron reranking, translates technical fields into executive impact via Nemotron Bolt, and lets analysts convert reviewed alerts into incidents and deterministic 5×5 risk register entries.

### Q2: Why does RiskBridge separate Security Alerts from Incidents?
- **Short Answer:** Because not every security alert is a real incident—a noisy scan or false positive shouldn't pollute incident records.
- **Deeper Answer:** In SOC operations, alerts are raw telemetry (`UNREVIEWED` in `security_alerts`). An analyst inspects the alert (`raw_payload`) and manually triggers `POST /alerts/{id}/convert` to create an `OPEN` `Incident` in a single atomic transaction, marking the alert `CONVERTED` (`409` prevents duplicate conversion).

### Q3: Does mapping an alert to a NIST or ISO control mean the organization is compliant or non-compliant?
- **Short Answer:** No. Mapping only identifies which controls are *relevant* for human review; it never declares compliance or certification.
- **Deeper Answer:** Compliance requires verifying policies, technical implementation, and continuous evidence across the entire organization—not just looking at a single alert. That is why RiskBridge labels AI mappings as `"SUGGESTED"` with `validated_by=None` and explicitly states `"Catalog size is not compliance coverage"`.

---

## 2. AI Pipeline & RAG Status

### Q4: Are you using RAG (Retrieval-Augmented Generation) or pgvector?
- **Short Answer:** **No.** RAG and `pgvector` are **not** implemented in the MVP—they are future scope.
- **Deeper Answer:** Our catalog has **199** controls total (106 NIST CSF 2.0 + 93 ISO/IEC 27001:2022). Because 199 short passages fit inside a single `nvidia/nemotron-3.5-rerank-8b` API request, we directly rerank the entire catalog in one call without embedding generation or vector search overhead. If we scale to thousands of controls across SOC 2/HIPAA/PCI-DSS, adding `pgvector` pre-retrieval before reranking is straightforward.

### Q5: Why do you use two different NVIDIA models (`rerank-8b` and `bolt-e4b`) instead of one chatbot?
- **Short Answer:** Because ranking 199 structured controls and generating grounded executive summaries are two different tasks.
- **Deeper Answer:** `nvidia/nemotron-3.5-rerank-8b` is a cross-encoder retrieval reranker optimized to score relevance across 199 passages simultaneously (`10s` timeout). We pass only the top 5 controls plus bounded observed alert facts to `nvidia/nemotron-3.5-bolt-e4b` (`temperature=0`, `45s` timeout) to produce validated JSON separating `observed_facts` from `potential_business_impact`.

### Q6: What is a raw logit, and why don't you show it as an "AI Confidence %"?
- **Short Answer:** A logit is an uncalibrated raw neural score (even negative, like `-2.93`) used only to order candidates—it is NOT a probability or confidence percentage.
- **Deeper Answer:** Displaying `-2.93` or converting an uncalibrated logit into `"87% confident"` misleads analysts into trusting AI blindly. RiskBridge intentionally leaves `ControlMapping.ai_confidence_score = None` and shows raw logits strictly as relative ranking metadata alongside a human-validation warning.

### Q7: What happens if NVIDIA's API goes down during a scan?
- **Short Answer:** The alert evidence is saved *before* calling NVIDIA, and failures degrade gracefully (`FAILED` `503` if reranker fails; `PARTIAL` `200` if only Bolt fails).
- **Deeper Answer:** In `POST /analysis/scans`, `_find_or_create_alert()` commits the `SecurityAlert` first. If Rerank fails, we save `AnalysisScan(status="FAILED")`, skip Bolt completely, and return `503`. If Rerank succeeds but Bolt fails, we save `AnalysisScan(status="PARTIAL", analysis_available=False)` with the top 5 controls intact and return `200`.

### Q8: How do you prevent prompt injection or unbounded log data from hitting the LLM?
- **Short Answer:** We cap alert files at 256 KB, extract only whitelisted fields, cap lists, and strictly validate the LLM's JSON output with Pydantic.
- **Deeper Answer:** `alert_normalization.py` only extracts specific `DETAIL_KEYS` and `WIN_EVENT_KEYS` (up to 8 key-value pairs) and `insights.py` strips unknown keys returned by Bolt (verified by `test_bolt_analysis_is_validated_and_grounded`).

---

## 3. Frameworks (NIST & ISO)

### Q9: Why did `csf-export.json` have 308 subcategory records, and why did you seed 106?
- **Short Answer:** The official NIST JSON includes 91 withdrawn/historical CSF 1.1 transition items (`WR-*`) and duplicate reference entries; after filtering those out, there are exactly **106** active NIST CSF 2.0 outcomes.
- **Deeper Answer:** `seed_frameworks.py` inspects `relationships` for `WR-*` `withdraw_reason` targets (like `ID.BE-01` $\rightarrow$ `WR-ID.BE-01`), excludes withdrawn sources, filters to the 6 CSF 2.0 functions (`GV:31, ID:21, PR:22, DE:11, RS:13, RC:8`), and deduplicates by `control_code`.

### Q10: Why is your ISO/IEC 27001:2022 data labeled "third-party summary"?
- **Short Answer:** Official ISO standard text is copyrighted, so we use open third-party summaries of the 93 Annex A controls and label them transparently.
- **Deeper Answer:** `seed_iso_27001.py` verifies exact count (`93`), unique IDs, and the 4 2022 themes (`ORGANIZATIONAL:37, PEOPLE:8, PHYSICAL:14, TECHNOLOGICAL:34`), prefixing descriptions so no copyrighted text is misrepresented.

---

## 4. Risk Methodology

### Q11: How does RiskBridge calculate risk scores, and does AI set them?
- **Short Answer:** `Risk Score = Likelihood × Impact` calculated deterministically on the backend from human-selected 1–5 inputs. AI does NOT score risks.
- **Deeper Answer:** `risk_scoring.py` enforces `1 <= likelihood <= 5` and `1 <= impact <= 5`, multiplying them into a 1–25 score mapped to `1–4 LOW`, `5–9 MEDIUM`, `10–16 HIGH`, `17–25 CRITICAL`. Even if an attacker sends `risk_score=25` in the API JSON, `RiskCreate`/`RiskUpdate` ignore it and recalculate server-side.

---

## 5. Auth, Tenancy, Database & Infrastructure (Core Computational Skills)

### Q12: How does authentication work, and does RiskBridge store user passwords?
- **Short Answer:** Neon Auth handles passwords and issues **EdDSA** JWTs; FastAPI verifies the JWT signature using Neon's public JWKS keys. RiskBridge stores zero passwords.
- **Deeper Answer:** `core/security.py` uses `PyJWKClient` to fetch/cache Ed25519 public keys by `kid` and enforces `algorithms=["EdDSA"]` (explicitly rejecting `RS256` tokens). `POST /auth/provision` maps the JWT `sub` to a local `User` and `Organization`.

### Q13: What is the difference between Authentication, Tenant Isolation, and RBAC in your app?
- **Short Answer:** Authentication and Tenant Isolation are **implemented**; full RBAC is **not implemented** yet.
- **Deeper Answer:** AuthN proves who the user is (`get_current_db_user`). Tenant isolation filters every query by `organization_id` (and `AnalysisScan` additionally filters by `initiated_by_user_id`), returning `404` on cross-org access. However, every user currently gets `role="analyst"` and no role-based endpoint guards exist.

### Q14: Why did you use UUIDv4 primary keys instead of auto-incrementing integers?
- **Short Answer:** To prevent IDOR/enumeration attacks (`/risks/1`, `/risks/2`) and avoid hardware MAC address leaks (associated with UUIDv1).

### Q15: Explain your PostgreSQL connection handling and database constraints.
- **Short Answer:** We use SQLAlchemy 2.x with `psycopg` v3, `pool_pre_ping=True` for Neon serverless sleep/wake resilience, `expire_on_commit=False`, and composite unique/index constraints.
- **Deeper Answer:** `database.py` rewrites `postgres://`/`postgresql://` to `postgresql+psycopg://`. `SecurityAlert` enforces `UniqueConstraint("organization_id", "wazuh_alert_id")` so duplicate alerts return `409 Conflict` within one tenant while remaining allowed across different tenants. `AnalysisScan` has a composite index `(organization_id, created_at)` for fast history queries.

### Q16: How do Next.js and FastAPI communicate inside Docker Compose?
- **Short Answer:** Next.js proxies browser calls from `/api/protected/*` to `http://backend:8000/*` over Docker's internal bridge network, keeping backend secrets and internal URLs hidden from the browser.

### Q17: How did you test the backend without calling NVIDIA or Neon on every test run?
- **Short Answer:** Using dependency overrides (`get_db`, `get_current_db_user`), `FakeDB`, and monkeypatched `_post_json` transports—all **99** pytest cases run offline in under 1 second.
