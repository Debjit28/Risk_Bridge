# Questions

Keep unresolved questions concise. Add a date or context when it helps.

## 2026-11-10: Risk Calculation Methodology

- **Context:** The project requires a "cyber risk" component, but numerical scoring often feels arbitrary.
- **Current hypothesis:** Use a Qualitative Matrix (NIST 800-30 style) or a Rule-based gap system rather than arbitrary quantitative weights.
- **Alternatives still being considered:** Qualitative Matrix (5x5) vs. Rule-based "Elevated Risk" for critical gaps.
- **Evidence or research needed:** Look into NIST SP 800-30 and how it defines Likelihood/Impact.
- **Status:** resolved for MVP (2026-12-02): no new scoring framework was invented. Existing `likelihood`, `impact`, `risk_score`, `risk_level` fields remain as-is; the demo explicitly shows no risk score.

## 2026-11-14: Defining Domain Responsibilities
- **Context:** We have domains (Auth, Assets, Ingestion, Compliance, Intelligence, Reporting).
- **Current hypothesis:** These are sufficient for the MVP.
- **Evidence or research needed:** Need to determine if "Threat Intelligence" is needed in the MVP or if it's "future work."
- **Status:** resolved for MVP (2026-12-02): domains collapsed into alerts → incidents → frameworks → AI mapping. No separate Threat Intelligence domain; AI is split into rerank and explanation services.

## 2026-11-20: Neon Auth Integration with FastAPI
- **Context:** Decided to use Neon Auth for backend authentication.
- **Current hypothesis:** Use Neon Auth's supported integration pattern (JWT validation or Auth HTTP client) in FastAPI.
- **Alternatives still being considered:** Managed Better Auth vs. standard JWT bearer verification.
- **Evidence or research needed:** Test Neon Auth endpoints and review Neon Auth FastAPI patterns.
- **Status:** partially resolved (2026-12-02): EdDSA JWT verification + local User lookup (`get_current_db_user`) work. Issuer/audience validation and user provisioning are still open.
