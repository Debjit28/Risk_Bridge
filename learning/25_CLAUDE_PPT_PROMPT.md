# 25 — Ready-to-Copy Prompt for Claude (UPES End-Term Presentation / PPT)

Copy everything inside the code block below and give it to Claude along with the `learning/` folder.

```text
You are helping me design and generate my final B.Tech CSE (Cyber Security & Forensics) End-Term Major Project Presentation (PPT) for UPES (School of Computer Science) on **RiskBridge — Continuous GRC & Compliance Intelligence Platform**.

### STRICT FACTUAL RULES (MUST FOLLOW)
1. **Read the `learning/` folder first**—especially `00_READ_ME_FIRST.md`, `18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md`, `20_PPT_MASTER_MATERIAL.md`, `15_TESTING_AND_RESULTS.md`, `21_SCREENSHOT_CHECKLIST.md`, and `learning/diagrams/`.
2. **Use only verified facts from `learning/`**:
   - 199 framework controls: 106 active NIST CSF 2.0 outcomes + 93 third-party ISO/IEC 27001:2022 Annex A summaries.
   - Two NVIDIA models: `nvidia/nemotron-3.5-rerank-8b` (ranks all 199 controls in 1 call; returns raw logits, NOT probabilities) and `nvidia/nemotron-3.5-bolt-e4b` (grounded summary separating `observed_facts` from `potential_business_impact`).
   - **NO RAG / pgvector / embeddings**, **NO live Wazuh API**, **NO full RBAC**, **NO automatic AI risk scoring**, **NO compliance percentages or ISO certification**. Explicitly mark those as Future Scope on the Limitations/Future Scope slide.
   - Risk methodology: human-selected Likelihood (1–5) & Impact (1–5); deterministic server-side `Risk Score = Likelihood × Impact` (`1–4 LOW`, `5–9 MEDIUM`, `10–16 HIGH`, `17–25 CRITICAL`).
   - Verified tests: **99 passed** backend pytest tests (`0.84s`, mocked DB & AI transports), TypeScript `tsc --noEmit` **0 errors**.
3. **Follow the UPES End-Term Rubric priorities (`20_PPT_MASTER_MATERIAL.md`)**:
   - Highlight Core Computational Skills (EdDSA JWT + JWKS verification, 9-table PostgreSQL schema with UUIDv4 and unique constraints, Next.js rewrite proxy, atomic alert-to-incident transaction, graceful failure handling `400/401/404/409/413/422/503`, Docker Compose).
   - Include clean placeholders `[INSERT SCREENSHOT: ...]` mapped to `21_SCREENSHOT_CHECKLIST.md`, plus placeholders on Slide 1 for Student Name, Roll No, and Mentor Name (`HUMAN INPUT REQUIRED`).

### VISUAL & PRESENTATION STYLE RULES
- **Format:** 16:9 widescreen, aligned with UPES `PPT Template.pptx` (use **Avenir** font or clean sans-serif fallback, include placeholder for UPES logo on title/header).
- **Theme:** Clean light corporate theme OR restrained dark charcoal/navy (`#0B1120` / `#FFFFFF`) with restrained cyan/blue accent (`#0284C7` / `#38BDF8`).
- **Strictly Avoid:** Cyberpunk aesthetics, Matrix green-rain visuals, hooded hacker stock imagery, excessive gradients, excessive glassmorphism, fake compliance percentages, fake company logos, startup marketing hype, or walls of text.
- **Slide Density:** Maximum 3–5 crisp bullets per slide (<= 10–12 words per bullet), large legible diagrams, real screenshot slots, and concise **Speaker Notes** underneath every slide (referencing `learning/22_VIVA_CHEAT_SHEET.md`).

### OUTPUT INSTRUCTIONS
Produce all 14 slides following the exact structure in `learning/20_PPT_MASTER_MATERIAL.md` (either as structured PPTX build code / python-pptx script OR detailed slide-by-slide deck specification—tell me if you want to generate a `.pptx` file directly). Do not omit diagrams, test metrics, limitations, or speaker notes.
```
