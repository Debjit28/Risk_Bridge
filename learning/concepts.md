# Concepts

Record durable understanding, not every definition encountered.

## 2026-11-10: The Compliance "Three-Ingredient" Model

- **Learner's explanation:** A compliance platform is basically a system that checks if we are following rules and shows the gaps.
- **Corrected understanding:** It's the intersection of **Rules** (Frameworks like NIST/ISO), **Evidence** (Data like Wazuh logs), and **Gaps** (the difference between the two).
- **Example:** Rule: "Laptops encrypted". Evidence: "Disk encryption: off". Gap: 17 laptops identified as non-compliant.
- **Related concepts:** GRC (Governance, Risk, Compliance), Audit readiness.

## 2026-11-14: Backend Domains and Data Flow
- **Learner's explanation:** The backend needs specific domains like Auth, Assets, Ingestion, Compliance, Intelligence, and Reporting to function.
- **Corrected understanding:** A GRC platform isn't just one big script; it's a series of domains where the core separation is between **Technical Security Alerts** (raw data) and **Compliance Findings** (the regulatory meaning). The "Intelligence" domain acts as the RAG-based bridge between these two.
- **Example:** "Multiple failed logins" (Technical Alert) is processed to determine a "Failure to meet NIST AC-7" (Compliance Finding).
- **Related concepts:** Domain-Driven Design (DDD), Separation of concerns.

## 2026-11-20: RAG Reranking Pipeline and Cloud Infrastructure
- **Learner's understanding:** Recognized that a full database of 1000+ controls cannot be sent to an LLM/Reranker at once.
- **Applied concept:** Two-step retrieval pipeline: Vector search (e.g. pgvector in Neon Postgres) filters down to top candidate controls (e.g. 20), then NVIDIA Nemotron-3.5-rerank-8b reranks those candidates to find the exact NIST/ISO match for a given security log.
- **Cloud Transition:** Migrating from a local Docker Postgres container to managed Cloud Neon Postgres + Neon Auth, while keeping the FastAPI app containerized.

## 2026-12-02: Two AI jobs, not one

- **Learner's explanation:** "Use AI to map alerts to controls and explain the incident."
- **Corrected understanding:** The two answers are different jobs and use different models:
  - **Rerank 8B** answers *which* NIST/ISO controls are most relevant (ranking).
  - **Bolt E4B** answers *what it means* and *what to do* (explanation + recommendations).
- **Example:** For an SSH brute-force alert, reranking returns `DE.CM-01`/`PR.AA-03`; Bolt explains repeated failed logins in business language and suggests blocking the source and reviewing SSH logs.
- **Related concepts:** Separation of concerns, advisory AI, human-in-the-loop.

## 2026-12-02: Raw logits are not confidence

- **Learner's explanation:** A relevance score around `0.94` would be a good confidence value.
- **Corrected understanding:** The reranker returns **raw logits** (often negative, e.g. `-2.93`). They order candidates only. They are not probabilities, not compliance scores, and must not be stored as `ai_confidence_score` without redefining that column's meaning.
- **Applied decision:** Leave `ai_confidence_score = NULL` for MVP suggestions; return the raw logit only in the API response and label it in the UI.

## 2026-12-02: Grounding and tenant boundaries

- **Observed facts** come from the uploaded alert. **Potential impact** is AI inference. They must be visually and structurally separate.
- Framework reference data (`Framework`, `Control`) is global and versioned; customer data (`Risk`, `SecurityAlert`, `Incident`, `ControlMapping`) always carries `organization_id`.
- Tenant isolation is only real when every query is filtered by `get_current_db_user().organization_id` — a foreign key alone is not enforcement.
