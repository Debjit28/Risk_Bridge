# 21 — Screenshot Checklist

Capture these exact screenshots from the running RiskBridge application (`http://localhost:3000` and `http://localhost:8000`) and your terminal before finalizing the Report and PPT. Use sample alerts from `demo/` (e.g., `demo/01-clamav-virus-detected.json` or `demo/ssh-same-source-correlation.json`).

---

## Application UI Screenshots (Browser at `1280×800` or `1440×900`)

| # | Route | What to Capture | Used In |
| :---: | :--- | :--- | :--- |
| **1** | `/` | Landing page hero section + pipeline cards (`RiskBridgeLanding`) | Report Ch. 5, PPT |
| **2** | `/sign-in` | Neon Auth Sign-In screen showing `"RiskBridge never stores your password"` | Report Ch. 5 |
| **3** | `/dashboard` | Live GRC Overview showing KPI cards, `106 / 93 / 199` catalog, Recharts severity bar chart, 5×5 preview, Top Risks, Recent Scans | Report Ch. 5, PPT Slide 10 |
| **4** | `/ai-analysis` (Upload) | Drag-and-drop JSON alert upload panel with a selected `demo/*.json` file | Report Ch. 5 |
| **5** | `/ai-analysis` (Report) | Completed `ScanReport` showing **What Happened?**, **Observed Facts**, **Potential Business Impact**, and **What Should We Do?** (3 action columns) | Report Ch. 5, PPT Slide 11 |
| **6** | `/ai-analysis` (Controls) | Lower half of `ScanReport` showing **Top 5 Ranked Controls** (with raw logits + disclaimer) and **Technical Evidence** | Report Ch. 5, PPT Slide 7/11 |
| **7** | `/scan-history` | Scan History table showing saved `COMPLETED` / `PARTIAL` / `FAILED` scans + an opened saved report | Report Ch. 5, PPT Slide 11 |
| **8** | `/alerts` | Security Alerts table + open **Alert details** modal showing `raw_payload` and **Convert to Incident** button | Report Ch. 5, PPT Slide 10 |
| **9** | `/incidents` | Incidents table + open Incident modal showing linked `ControlMapping` suggestions (`SUGGESTED`) | Report Ch. 5, PPT Slide 10 |
| **10** | `/risks` | Risk Register table (with `LOW`/`MEDIUM`/`HIGH`/`CRITICAL` rows) + **New/Edit Risk** modal showing Likelihood/Impact dropdowns & preview | Report Ch. 5, PPT Slide 9 |
| **11** | `/risk-matrix` | Interactive **5×5 Risk Matrix** with a populated cell selected and its **Cell details** panel visible | Report Ch. 5, PPT Slide 9 |
| **12** | `/frameworks` | Framework Catalog showing `NIST CSF 2.0 (106)` and `ISO/IEC 27001:2022 (93)` cards + filtered control table | Report Ch. 5, PPT Slide 8 |

---

## Technical & Verification Screenshots (Terminal / Browser)

| # | Source | What to Capture | Used In |
| :---: | :--- | :--- | :--- |
| **13** | `http://localhost:8000/docs` | FastAPI Swagger / OpenAPI UI listing all routers (`auth`, `frameworks`, `alerts`, `incidents`, `risks`, `analysis`, `dashboard`, `demo`) | Report Ch. 4/5 |
| **14** | Terminal (`pytest`) | `PYTHONPATH=src .venv/bin/python -m pytest tests -v` showing **`99 passed`** | Report Ch. 6, PPT Slide 13 |
| **15** | Terminal (`tsc`) | `npx tsc --noEmit` exiting cleanly with 0 errors | Report Ch. 6 |
| **16** | Terminal (`docker compose ps`) | Running `riskbridge-backend` (`:8000`) and `riskbridge-frontend` (`:3000`) containers | Report Ch. 5 |
| **17** | Terminal (`alembic history`) | `uv run alembic history` showing the 3 migration revisions (`9119d4cbec43` $\rightarrow$ `dcc7948f68b2` $\rightarrow$ `f1a2b3c4d5e6`) | Report Ch. 4 |
| **18** | Terminal (Seeder) | Output of `seed_frameworks.py` (106 NIST) & `seed_iso_27001.py` (93 ISO) if re-run idempotently (updates existing rows safely) | Report Ch. 5 |
