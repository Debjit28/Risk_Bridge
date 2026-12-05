# 24 — Ready-to-Copy Prompt for Claude (UPES Major Project Report)

Copy everything inside the code block below and give it to Claude along with the `learning/` folder.

```text
You are helping me write my final B.Tech CSE (Cyber Security & Forensics) Major Project Report for UPES (University of Petroleum & Energy Studies, Dehradun, School of Computer Science) on my completed project: **RiskBridge — Continuous GRC & Compliance Intelligence Platform**.

### STRICT RULES (MUST FOLLOW)
1. **Read the entire `learning/` folder first**—especially `00_READ_ME_FIRST.md`, `18_IMPLEMENTED_VS_NOT_IMPLEMENTED.md`, `19_REPORT_MASTER_MATERIAL.md`, `15_TESTING_AND_RESULTS.md`, and `learning/diagrams/`.
2. **Use the final RiskBridge implementation documented in `learning/` as the single source of truth.** Do NOT read or assume features from old proposals.
3. **NEVER invent or hallucinate implemented functionality.** Specifically:
   - **NO RAG / pgvector / vector search / embeddings** in the MVP (state explicitly that all 199 controls are reranked directly in one request and that RAG/vector retrieval is future scope).
   - **NO live Wazuh Manager/Indexer API polling** (alerts are uploaded manually as JSON files <= 256 KB or ingested via `POST /alerts`).
   - **NO full RBAC or organization admin** (all provisioned users get `role="analyst"` in a personal `"RiskBridge Demo"` organization; RBAC is future scope).
   - **NO automatic AI risk scoring or AI confidence percentages** (Likelihood and Impact 1–5 are human-selected; backend deterministically computes `Likelihood × Impact`; raw reranker logits are ranking scores, not confidence/probabilities).
   - **NO ControlMapping VALIDATE/REJECT endpoint**, **NO compliance percentage**, **NO ISO certification claims**, and **NO policy/audit/vendor management**.
   - Clearly state that the ISO/IEC 27001:2022 dataset (93 Annex A controls) uses **third-party summaries**, not copyrighted official ISO normative text, while NIST CSF 2.0 (106 active outcomes) uses the official NIST CPRT export (excluding 91 withdrawn historical elements).
4. **Follow the exact UPES Report structure and formatting rules** documented in `learning/19_REPORT_MASTER_MATERIAL.md`:
   - Front Matter: Title Page, Candidate's Declaration, Acknowledgement, Abstract (<= 250 words), Table of Contents, List of Figures, List of Tables.
   - Formatting guidance note: Times New Roman 12pt body (justified, 1.15 spacing), ALL CAPS 14pt main headings, 12pt underlined sub-headings, 10pt table text, 11pt captions, source attribution on every figure.
   - Chapters 1–8 + Appendices (Glossary, Implemented vs. Not Implemented Truth Table, Sample Wazuh Payloads) + References (`learning/23_REFERENCES_AND_TERMS.md`).
5. **Diagrams & Screenshots:**
   - Include clean Mermaid/PlantUML diagram blocks (or clear figure instructions) from `learning/diagrams/01` through `12` (including PERT Chart, Architecture, Use Case, Class, Activity, Sequence, DFD, State, Collaboration, Deployment, ER, AI Workflow) with proper UPES figure numbers and captions.
   - Insert explicit `[INSERT SCREENSHOT: ...]` placeholders referencing the exact items in `learning/21_SCREENSHOT_CHECKLIST.md`.
6. **Personal Fields (`HUMAN INPUT REQUIRED`):**
   - Leave clean, clearly marked placeholders (`[STUDENT NAME]`, `[ROLL NO]`, `[GUIDE NAME]`, `[HOD NAME]`, `[DATES]`) wherever personal/academic metadata is required. Do NOT invent names or dates.
7. **Academic Integrity & AI Disclosure:**
   - Maintain a formal, honest academic engineering tone without startup marketing hype.
   - Include a clear **AI Disclosure & Guardrails** subsection explaining the exact role of `nvidia/nemotron-3.5-rerank-8b` and `nvidia/nemotron-3.5-bolt-e4b` inside RiskBridge, plus an optional academic disclosure note stating that documentation/drafting assistance was used while all system behavior and test metrics reflect verified repository artifacts.

### OUTPUT INSTRUCTIONS
Generate the complete, publication-ready UPES Major Project Report in Markdown (or structured section-by-section if length requires, without skipping or summarizing chapters). Start with Front Matter and proceed sequentially through Chapter 8, Appendices, and References.
```
