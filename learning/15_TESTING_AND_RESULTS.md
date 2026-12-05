# 15 — Testing and Verification Results

All results below were verified by inspecting and executing safe offline checks on the frozen repository without calling NVIDIA or modifying any database/source files.

---

## 1. Execution Summary

| Check | Command | Outcome | Notes |
| :--- | :--- | :--- | :--- |
| **Backend Automated Tests** | `cd backend && PYTHONPATH=src .venv/bin/python -m pytest tests -v` | **99 PASSED** (0 failed, 0 skipped) in `0.84s` | 5 minor deprecation warnings (`httpx` / Starlette `HTTP_422`/`HTTP_413` constants / `pytest_asyncio` loop scope). Uses `FakeDB`, monkeypatched NVIDIA transports, and test JWT keys—**no live Neon or NVIDIA calls made**. |
| **Frontend TypeScript Check** | `cd client/risk_bridge && npx tsc --noEmit` | **PASSED (0 errors)** | Full strict TypeScript validation across all pages, hooks, and components. |
| **Backend Ruff Lint** | `cd backend && .venv/bin/ruff check --ignore B008 src tests` | **18 lint findings** | Non-functional style/import issues: `UP017` (`timezone.utc` vs `UTC`) and `I001` (import sorting) in early model files, `SIM102` in `seed_frameworks.py`, and `I001` in unused `services/compliance.py`. |
| **Frontend ESLint** | `cd client/risk_bridge && npm run lint` | **10 ESLint errors** | `react-hooks/set-state-in-effect` rule triggers on async `load()` inside `useEffect` in 7 page components plus pre-existing shadcn `carousel.tsx` and `use-mobile.ts`. |

---

## 2. Backend Test Suite Breakdown (99 Test Cases Across 12 Files)

| Test File | Test Focus | Key Scenarios Verified (Success & Failure Cases) |
| :--- | :--- | :--- |
| `tests/test_security.py` | JWT Auth & Local User Lookup | Accepts valid `EdDSA` JWT via JWKS; rejects `RS256` JWT (`401`); rejects missing/empty/whitespace/non-string `sub` (`401`); rejects authenticated JWT with no local `User` row (`401`). |
| `tests/test_auth_provision.py` | Tenant Provisioning | Provisions `User` (`role="analyst"`) + `Organization` on first call (`200`); repeated calls are idempotent; existing user does not spawn new org; rejects invalid `sub`/`email` (`401`); ignores attacker-supplied `organization_id`/`role` in body. |
| `tests/test_alerts.py` | Alert Ingestion & Isolation | Ingests alert into own org (`201`); ignores client-supplied `organization_id`; rejects duplicate `(organization_id, wazuh_alert_id)` with `409 Conflict`; allows same `wazuh_alert_id` in different org; tenant-scoped listing & `404` on cross-tenant/unknown GET. |
| `tests/test_incidents.py` | Alert-to-Incident Conversion | Org A converts own `UNREVIEWED` alert (`201`, sets alert `CONVERTED`); prevents double conversion (`409`); blocks cross-org conversion (`404`); `404` on unknown alert; tenant-scoped `GET /incidents` & `GET /incidents/{id}`. |
| `tests/test_control_suggestions.py` | Incident Control Mapping | Creates `SUGGESTED` mappings from mocked Nemotron output with `validated_by=None` and `ai_confidence_score=None`; blocks cross-org incident (`404`, AI not called); skips duplicate mappings; returns `503` without DB writes on AI failure; tenant-scoped mapping list. |
| `tests/test_risk_scoring.py` | Deterministic Risk Math | Tests all **25** cells of the 5×5 matrix (`score = likelihood * impact`); tests all boundary values (`1,4 -> LOW`, `5,9 -> MEDIUM`, `10,16 -> HIGH`, `17,25 -> CRITICAL`); verifies labels; rejects `0` and `6`/`26` with `ValueError`. |
| `tests/test_risks.py` | Risk Register CRUD & Security | Tenant-scoped `POST/GET/PATCH/DELETE`; ignores client-supplied `organization_id`, `risk_score`, and `risk_level`; recalculates score/level on `PATCH`; rejects out-of-range values (`422`); returns `404` on cross-org/unknown access. |
| `tests/test_control_matching.py` | Nemotron Reranker Service | Verifies request format (`model`, `query`, `passages` across NIST + ISO) and top-5 truncation; ignores invalid/boolean/out-of-range indices and logits; skips API call on empty controls; returns `[]` on `URLError`/`TimeoutError`/bad JSON; confirms zero DB usage inside service. |
| `tests/test_insights.py` | Nemotron Bolt Analysis Service | Verifies grounded prompt construction (`observed_facts`, `rule_id`, `srcip`, `DE.CM-01`); strips unknown keys (`compliance_status`, `api_key`); accepts ` ```json ` fenced responses and caps list lengths (5/4/4); returns `None` on invalid JSON/network error/empty response. |
| `tests/test_demo.py` | Unauthenticated Demo & Alert Normalization | Validates top-level and `_source`-wrapped Wazuh alerts, flat alert fields, Windows `eventdata` whitelist (drops `arbitrarySecret`/`channel`), `DETAIL_KEYS` whitelist (drops `noise`); rejects malformed JSON (`400`), non-object JSON (`400`), empty context (`422`), `>256 KB` (`413`); ensures Bolt failure preserves reranker results (`analysis_available=False`), reranker failure returns `503`, and zero DB writes occur. |
| `tests/test_analysis.py` | Persisted AI Scans & History | Verifies `POST /analysis/scans` calls each AI once, persists alert + `COMPLETED` scan (`200`); `GET /analysis/scans` & `/{id}` replay persisted data with **0 AI calls**; repeated scans reuse `SecurityAlert` and add new `AnalysisScan`; reranker failure saves `FAILED` scan, skips Bolt, returns `503`; Bolt failure saves `PARTIAL` scan (`200`); enforces dual `organization_id` + `initiated_by_user_id` isolation (`404` for same-org peer and other-org user); rejects invalid context (`422`) with zero writes/AI calls. |
| `tests/test_dashboard.py` | Dashboard Metrics Aggregation | Verifies tenant-scoped risk/alert/incident counts, global framework catalog counts (`nist`, `iso`, `total`), `top_risks` descending order, `risk_matrix` count, owner-scoped `recent_scans`, and zeroed empty-org baseline. |

---

## 3. Representative UPES End-Term Evaluation Test Case Table

| Test ID | Module | Input / Action | Expected Output | Actual Result (Verified) |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Auth / Security | Present `RS256` JWT to `get_current_user` | HTTP `401 Unauthorized` (only `EdDSA` allowed) | **PASS** |
| **TC-02** | Provisioning | `POST /auth/provision` with forged `role="admin"` & `organization_id` | Ignores body; provisions `role="analyst"` in new org | **PASS** |
| **TC-03** | Alert Normalization | Upload Elastic `_source` Wazuh JSON + Windows `eventdata` with extra unknown keys | Whitelists only bounded `WIN_EVENT_KEYS`/`DETAIL_KEYS`; drops unknown keys | **PASS** |
| **TC-04** | Alert Deduplication | `POST /alerts` twice with same `wazuh_alert_id` in Org A | First `201 Created`; second `409 Conflict` | **PASS** |
| **TC-05** | Incident Conversion | `POST /alerts/{id}/convert` twice on same alert | First `201 Created` (`OPEN`); second `409 Conflict` | **PASS** |
| **TC-06** | Deterministic Risk | `POST /risks` with `likelihood=2, impact=3, risk_score=25, risk_level="CRITICAL"` | Ignores overrides; saves `risk_score=6`, `risk_level="MEDIUM"` | **PASS** |
| **TC-07** | AI Pipeline Failure | `POST /analysis/scans` when Nemotron Rerank fails (`[]`) | Preserves `SecurityAlert`, saves `FAILED` scan, skips Bolt, returns `503` | **PASS** |
| **TC-08** | Partial AI Failure | `POST /analysis/scans` when Rerank succeeds but Bolt returns `None` | Saves `PARTIAL` scan with top 5 suggestions, returns `200` (`analysis_available=False`) | **PASS** |
| **TC-09** | Scan Ownership | User A2 (same org) requests User A1's `AnalysisScan` | Returns `[]` on list and `404 Not Found` on detail | **PASS** |
| **TC-10** | Frontend Build Types | `npx tsc --noEmit` in `client/risk_bridge` | Exit code `0`, zero TypeScript errors | **PASS** |
