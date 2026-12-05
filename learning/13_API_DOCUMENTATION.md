# 13 — API Documentation

All **21 FastAPI endpoints** verified directly from `backend/src/backend/main.py` and `backend/src/backend/api/*.py`. No endpoints have been invented.

*In Docker/Next.js frontend calls, authenticated endpoints are accessed via `/api/protected<endpoint>` (rewritten by `next.config.ts` to `http://backend:8000<endpoint>`).*

---

## 1. System & Health (`main.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Global | Returns service status (`"online"`), name (`"RiskBridge GRC Engine"`), version (`"0.1.0"`). |
| `GET` | `/health` | Public | Global | Health check returning `{"status": "healthy"}`. |

---

## 2. Authentication & Provisioning (`api/auth.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/provision` | Bearer JWT (`get_current_user`) | User / Tenant | Maps verified Neon Auth `sub` + `email` to a local `User` (`role="analyst"`) and creates an `Organization("RiskBridge Demo")` if new. Idempotent; returns `ProvisionedUserResponse`. |

---

## 3. Global Framework Catalog (`api/frameworks.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/frameworks` | Public | Global Reference | Lists all seeded frameworks ordered by name and version (`NIST CSF 2.0`, `ISO/IEC 27001 2022`). |
| `GET` | `/frameworks/{framework_id}/controls` | Public | Global Reference | Lists all `Control` entries for a framework ordered by `control_code`; returns `404` if framework ID is not found. |

---

## 4. Security Alerts (`api/alerts.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/alerts` | Bearer + Local User (`get_current_db_user`) | Tenant (`organization_id`) | Ingests a Wazuh-style `AlertCreate` payload (`rule_level` 1–15). Returns `201`, or `409 Conflict` on duplicate `(organization_id, wazuh_alert_id)`. |
| `GET` | `/alerts` | Bearer + Local User | Tenant (`organization_id`) | Lists all `SecurityAlert` rows belonging to the caller's organization. |
| `GET` | `/alerts/{alert_id}` | Bearer + Local User | Tenant (`organization_id`) | Fetches one alert owned by the caller's organization; returns `404` otherwise. |
| `POST` | `/alerts/{alert_id}/convert` | Bearer + Local User | Tenant (`organization_id`) | Atomically converts an `UNREVIEWED` alert into an `OPEN` `Incident` (deriving severity from `rule_level`) and sets alert `status="CONVERTED"`. Returns `201`, or `409` if already converted, `404` if not owned. |

---

## 5. Incidents & Control Mappings (`api/incidents.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/incidents` | Bearer + Local User | Tenant (`organization_id`) | Lists all `Incident` rows for the caller's organization. |
| `GET` | `/incidents/{incident_id}` | Bearer + Local User | Tenant (`organization_id`) | Returns a single owned `Incident` (`404` if not found/not owned). |
| `POST` | `/incidents/{incident_id}/suggest-controls` | Bearer + Local User | Tenant (`organization_id`) | Sends incident title/description + all 199 controls to `nvidia/nemotron-3.5-rerank-8b`, saves new `ControlMapping` rows with `status="SUGGESTED"` and `validated_by=None`, returns top 5 with raw logits (`503` if reranker unavailable). |
| `GET` | `/incidents/{incident_id}/control-mappings` | Bearer + Local User | Tenant (`organization_id`) | Lists persisted `ControlMapping` records joined with `Control` and `Framework` metadata for an owned incident. |

*(Note: There is NO `VALIDATE` or `REJECT` endpoint for `ControlMapping` in the final codebase.)*

---

## 6. Risk Register (`api/risks.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/risks` | Bearer + Local User | Tenant (`organization_id`) | Creates a `Risk` from `title`, `description`, `likelihood` (1–5), `impact` (1–5). Backend calculates `risk_score` & `risk_level` deterministically (`201`). |
| `GET` | `/risks` | Bearer + Local User | Tenant (`organization_id`) | Lists all `Risk` records belonging to the caller's organization. |
| `GET` | `/risks/{risk_id}` | Bearer + Local User | Tenant (`organization_id`) | Fetches a single tenant-owned `Risk` (`404` otherwise). |
| `PATCH` | `/risks/{risk_id}` | Bearer + Local User | Tenant (`organization_id`) | Partially updates allowed fields (`title`, `description`, `likelihood`, `impact`) and deterministically recalculates `risk_score` & `risk_level`. |
| `DELETE` | `/risks/{risk_id}` | Bearer + Local User | Tenant (`organization_id`) | Deletes a tenant-owned `Risk` (`204 No Content`, or `404` if not owned). |

---

## 7. AI GRC Analysis & Scan History (`api/analysis.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/analysis/scans` | Bearer + Local User | Tenant + Owner | Accepts Wazuh-style JSON (`<= 256 KB`), normalizes context, persists `SecurityAlert` before AI calls, runs Nemotron Rerank 8B (199 controls $\rightarrow$ top 5) + Nemotron Bolt E4B, persists `AnalysisScan` (`COMPLETED` / `PARTIAL` / `FAILED`), returns `AnalysisScanResponse` (`503` if reranker fails). |
| `GET` | `/analysis/scans` | Bearer + Local User | Tenant + Owner (`organization_id` & `initiated_by_user_id`) | Lists up to 50 saved `AnalysisScan` reports ordered newest-first, without calling NVIDIA. |
| `GET` | `/analysis/scans/{scan_id}` | Bearer + Local User | Tenant + Owner | Retrieves a single saved `AnalysisScan` report from PostgreSQL (`404` if not owned by user & org). |

---

## 8. Dashboard Metrics (`api/dashboard.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/metrics` | Bearer + Local User | Tenant (+ Owner for `recent_scans`) | Aggregates real PostgreSQL counts for risks (`total`, `open`, `low`, `medium`, `high`, `critical`), security (`alerts`, `incidents`), global framework catalog (`nist`, `iso`, `total`), `risk_distribution`, `risk_matrix`, `top_risks` (top 5), `recent_activity` (top 5 alerts), and `recent_scans` (top 5 user scans). |

---

## 9. Unauthenticated Demo (`api/demo.py`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/demo/scan` | **Public (No Auth)** | Stateless / In-Memory | Early university demo endpoint: parses Wazuh JSON (`<= 256 KB`), runs Rerank 8B + Bolt E4B in memory, and returns `DemoScanResponse` with **zero database writes**. (Preserved in backend and Next.js `/api/demo/scan` rewrite for CLI/demo compatibility; the active UI uses `/ai-analysis` $\rightarrow$ `/analysis/scans`). |
