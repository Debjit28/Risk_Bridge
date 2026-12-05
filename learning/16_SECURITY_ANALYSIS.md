# 16 — Security Analysis

This security review covers the **implemented security controls** and **remaining security risks** in the frozen RiskBridge application, from an engineering and Cybersecurity & Forensics (CSF) perspective.

---

## 1. Implemented Security Controls

| Control Area | Implementation Details | Threat Mitigated |
| :--- | :--- | :--- |
| **Asymmetric JWT Verification** | `core/security.py` uses `PyJWKClient` against `NEON_AUTH_JWKS_URL` and enforces `algorithms=["EdDSA"]` + `exp` verification. | Prevents forged tokens, algorithm-confusion attacks (`alg=none` or `RS256`/HMAC downgrade), and expired session reuse. |
| **Zero Password Storage** | Authentication is delegated to Neon Auth (`@neon/auth`); `users` table contains no password hashes or reset tokens. | Eliminates credential-stuffing/database-dump password exposure inside RiskBridge. |
| **Strict Tenant Isolation** | All `/alerts`, `/incidents`, `/risks`, and `/dashboard/metrics` queries filter by `current_user.organization_id`. Cross-org access returns `404`. | Mitigates **OWASP API1:2023 Broken Object Level Authorization (BOLA / IDOR)**. |
| **UUIDv4 Resource Identifiers** | `organizations`, `security_alerts`, `incidents`, `risks`, `frameworks`, `controls`, `control_mappings`, and `analysis_scans` use random UUIDv4 primary keys. | Prevents sequential ID enumeration and hardware MAC leakage (associated with UUIDv1). |
| **Server-Side Identity & Org Binding** | `POST /auth/provision`, `POST /alerts`, and `POST /risks` ignore client-supplied `organization_id`, `role`, or `user_id` fields. | Prevents mass-assignment privilege escalation and cross-tenant injection. |
| **AnalysisScan Dual Ownership** | `GET /analysis/scans` and `GET /analysis/scans/{id}` filter by **both** `organization_id` and `initiated_by_user_id`. | Prevents lateral viewing of personal AI scan history even among peers in the same organization. |
| **Server-Side Risk Authority** | `risk_scoring.py` computes `risk_score` and `risk_level` on the server; schema rejects `likelihood`/`impact` outside `1..5` and ignores client score fields. | Prevents tampering with risk severity bands (`LOW`–`CRITICAL`) via modified HTTP payloads. |
| **Bounded Input & Prompt Injection Hygiene** | `/analysis/scans` and `/demo/scan` cap uploads at **256 KB** (`413`), require JSON objects (`400`), extract only whitelisted `DETAIL_KEYS`/`WIN_EVENT_KEYS` (max 8), and validate Bolt's JSON response against strict Pydantic schemas with list caps. | Mitigates Denial-of-Service via oversized payloads and limits arbitrary log noise/prompt injection reaching the LLM. |
| **Evidence-First Persistence** | In `POST /analysis/scans`, `_find_or_create_alert` commits the normalized + raw `SecurityAlert` to PostgreSQL **before** calling NVIDIA APIs. | Preserves forensic log evidence even when external AI services are unreachable (`503`). |
| **Server-Side Secret Containment** | `NVIDIA_AI_API_KEY` and `DATABASE_URL` exist only in `.env` / backend container env; Next.js proxies via rewrites and never accesses AI keys. | Prevents API key leakage in browser JavaScript bundles or network tabs. |

---

## 2. Remaining Security Gaps & Honest Risks

1. **Issuer (`iss`) & Audience (`aud`) Claims Not Validated:** `security.py` sets `options={"verify_aud": False}` and does not check `iss` against `NEON_AUTH_BASE_URL`. Any token signed by the configured JWKS endpoint is accepted if `exp` is valid.
2. **Unauthenticated `/demo/scan` Endpoint Still Active:** `POST /demo/scan` (and `/api/demo/scan` rewrite) has no authentication or rate limiting. Although it writes nothing to the database, an exposed public endpoint could trigger outbound NVIDIA API calls if deployed publicly without gateway rate limiting.
3. **No RBAC / Role Enforcement:** All provisioned users receive `role="analyst"`, and no endpoint checks `current_user.role`.
4. **No Rate Limiting on `/analysis/scans`:** Authenticated users can repeatedly call `POST /analysis/scans` (each call triggers up to 2 NVIDIA API calls).
5. **CORS & Hardcoded Localhost Links:** `main.py` allows `http://localhost:3000`, and `riskbridge-landing.tsx` links API docs to `http://localhost:8000/docs`—appropriate for local/Docker demo, must be parameterized for public cloud deployment.
6. **Personal-Org Provisioning Model:** Each new user in `POST /auth/provision` receives their own `"RiskBridge Demo"` `Organization`, meaning multi-analyst team collaboration within a single shared organization is not yet supported via UI.
7. **TLS CA Bundle on Host Python:** Running `backend/.venv` directly on host Linux requires `SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt`; the Docker container already has a valid CA store (never disable TLS verification).
