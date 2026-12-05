# 23 — Glossary, Acronyms & Official References

## 1. Glossary & Acronyms

| Term / Acronym | Meaning |
| :--- | :--- |
| **API** | Application Programming Interface |
| **ASGI** | Asynchronous Server Gateway Interface (used by FastAPI + Uvicorn) |
| **AuthN / AuthZ** | Authentication (identity verification) / Authorization (access permission) |
| **BOLA / IDOR** | Broken Object Level Authorization / Insecure Direct Object Reference (OWASP API1:2023) |
| **CORS** | Cross-Origin Resource Sharing |
| **CPRT** | Cybersecurity and Privacy Reference Tool (official NIST structured export portal) |
| **CSF** | Cybersecurity Framework (NIST CSF 2.0) |
| **DDL** | Data Definition Language (`CREATE TABLE`, `ALTER TABLE` managed via Alembic) |
| **DFD** | Data Flow Diagram |
| **EdDSA** | Edwards-curve Digital Signature Algorithm (used by Neon Auth JWTs) |
| **ERD** | Entity-Relationship Diagram |
| **GRC** | Governance, Risk, and Compliance |
| **HTTP** | Hypertext Transfer Protocol |
| **IdP** | Identity Provider (Neon Auth / Managed Better Auth) |
| **ISMS** | Information Security Management System (ISO/IEC 27001) |
| **ISO/IEC** | International Organization for Standardization / International Electrotechnical Commission |
| **JSON** | JavaScript Object Notation |
| **JWKS** | JSON Web Key Set (public keys exposed for JWT signature verification) |
| **JWT** | JSON Web Token |
| **LLM** | Large Language Model (`nvidia/nemotron-3.5-bolt-e4b`) |
| **Logit** | Uncalibrated raw score output by a neural reranker (used for relative ordering, not probability) |
| **MVP** | Minimum Viable Product |
| **NIM** | NVIDIA Inference Microservices (`ai.api.nvidia.com` / `integrate.api.nvidia.com`) |
| **NIST** | National Institute of Standards and Technology |
| **ORM** | Object-Relational Mapping (SQLAlchemy 2.x) |
| **PERT** | Program Evaluation and Review Technique |
| **RAG** | Retrieval-Augmented Generation *(Future scope in RiskBridge; NOT implemented in MVP)* |
| **RBAC** | Role-Based Access Control *(Future scope in RiskBridge; NOT implemented in MVP)* |
| **REST** | Representational State Transfer |
| **SIEM** | Security Information and Event Management (e.g., Wazuh) |
| **SOC** | Security Operations Center |
| **SRS** | Software Requirements Specification |
| **SWOT** | Strengths, Weaknesses, Opportunities, Threats |
| **TLS** | Transport Layer Security |
| **UUIDv4** | Universally Unique Identifier Version 4 (cryptographically random 128-bit ID) |

---

## 2. Official Standards & Technical References

*(Verified real, official sources—no fabricated citations.)*

1. **National Institute of Standards and Technology (NIST).** *The NIST Cybersecurity Framework (CSF) 2.0* (NIST CSWP 29), February 26, 2024. Available at: https://www.nist.gov/cyberframework and https://doi.org/10.6028/NIST.CSWP.29
2. **NIST Cybersecurity and Privacy Reference Tool (CPRT).** *CSF 2.0 Reference Data Export*. Available at: https://csrc.nist.gov/projects/cprt
3. **NIST.** *Guide for Conducting Risk Assessments* (NIST SP 800-30 Rev. 1), September 2012. Available at: https://csrc.nist.gov/pubs/sp/800/30/r1/final
4. **International Organization for Standardization (ISO).** *ISO/IEC 27001:2022 — Information security, cybersecurity and privacy protection — Information security management systems — Requirements* (Overview). Available at: https://www.iso.org/standard/27001
5. **OWASP Foundation.** *OWASP API Security Top 10 (2023) — API1:2023 Broken Object Level Authorization*. Available at: https://owasp.org/API-Security/
6. **Wazuh Documentation.** *Wazuh Alerts & Ruleset Concepts*. Available at: https://documentation.wazuh.com/
7. **FastAPI Documentation.** *FastAPI Framework & Security Dependencies*. Available at: https://fastapi.tiangolo.com/
8. **SQLAlchemy Documentation.** *SQLAlchemy 2.0 ORM & PostgreSQL (`psycopg`) Dialect*. Available at: https://docs.sqlalchemy.org/en/20/
9. **Alembic Documentation.** *Database Migrations for SQLAlchemy*. Available at: https://alembic.sqlalchemy.org/
10. **Next.js Documentation.** *App Router & Rewrites*. Available at: https://nextjs.org/docs
11. **Neon Documentation.** *Serverless Postgres & Neon Auth (Managed Better Auth)*. Available at: https://neon.com/docs/auth/overview
12. **NVIDIA NIM / API Documentation.** *Nemotron Reranking & Chat Completions APIs*. Available at: https://build.nvidia.com/
13. **RFC 7519 & RFC 7517.** *JSON Web Token (JWT)* and *JSON Web Key (JWK)* (IETF). Available at: https://datatracker.ietf.org/doc/html/rfc7519 and https://datatracker.ietf.org/doc/html/rfc7517
