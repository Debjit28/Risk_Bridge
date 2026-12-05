# 12 — Authentication, Tenant Isolation & Security

*(Verified directly from `backend/src/backend/core/security.py`, `backend/src/backend/api/auth.py`, `client/risk_bridge/lib/auth-client.ts`, `client/risk_bridge/lib/api.ts`, and `client/risk_bridge/components/auth/session-guard.tsx`.)*

---

## 1. Neon Auth & JWT Verification

1. **Identity Provider (IdP):** RiskBridge delegates user registration, password hashing, and session management to **Neon Auth** (Managed Better Auth). RiskBridge **never handles or stores passwords**.
2. **Frontend Flow:**
   - `/sign-up` calls `client.signUp.email({ name, email, password })`, verifies a token exists (`currentJwt()`), and calls `POST /api/protected/auth/provision`.
   - `/sign-in` calls `client.signIn.email({ email, password })` and calls `POST /api/protected/auth/provision`.
   - Protected routes wrap content in `<SessionGuard>`, which checks `authClient.getSession()` and redirects unauthenticated users to `/sign-in`.
   - `protectedFetch()` attaches `Authorization: Bearer <token>` on every protected request.
3. **Backend JWT Verification (`core/security.py`):**
   - `http_bearer = HTTPBearer(auto_error=True)` extracts the bearer token.
   - `jwks_client = PyJWKClient(settings.neon_auth_jwks_url)` fetches and caches public keys by `kid`.
   - `jwt.decode(token, signing_key.key, algorithms=["EdDSA"], options={"verify_aud": False})` strictly enforces **EdDSA** asymmetric signature verification and expiration (`exp`), rejecting RSA/symmetric tokens (verified by `test_get_current_user_rejects_rs256_token`).
   - **Limitation:** `iss` (issuer) and `aud` (audience) claim verification are not yet enabled (`verify_aud: False`).

---

## 2. User Provisioning (`POST /auth/provision`)

- Depends on `get_current_user` (valid Neon Auth JWT) and `get_db`.
- Extracts `sub` (required non-empty string) and `email` (required string containing `@`); rejects missing/invalid claims with `401`.
- Looks up `User` by `User.id == subject`.
- **If existing:** Returns the existing `User` (idempotent; repeated calls never create duplicate organizations).
- **If new:** Atomically creates `Organization(name="RiskBridge Demo")` and `User(id=subject, email=email, organization_id=organization.id, role="analyst")`.
- **Anti-spoofing:** Any client-supplied body fields (`organization_id`, `role`, `id`) are completely ignored (`test_request_body_cannot_choose_tenant_or_role`).

---

## 3. Tenant Isolation & AnalysisScan Ownership

### Tenant Isolation (`organization_id`)
Every operational endpoint depends on `get_current_db_user`, which resolves JWT `sub` $\rightarrow$ local `User` (`401` if not provisioned). Every query across `/alerts`, `/incidents`, `/risks`, and `/dashboard/metrics` filters explicitly by:
`Model.organization_id == current_user.organization_id`

- On creation (`POST /alerts`, `POST /risks`), `organization_id` is assigned exclusively from `current_user.organization_id`; client-supplied `organization_id` values are ignored.
- Cross-tenant single-record reads/updates/deletes return **`404 Not Found`** (preventing ID existence oracle leaks).

### AnalysisScan Dual Ownership (`organization_id` + `initiated_by_user_id`)
In `backend/src/backend/api/analysis.py` (`_scope_filter`) and `api/dashboard.py` (`recent_scans`):
```python
model.organization_id == user.organization_id,
model.initiated_by_user_id == user.id,
```
Thus, `/analysis/scans` and `/analysis/scans/{scan_id}` are isolated **both** to the tenant organization **and** to the user who initiated the scan (`test_ownership_and_tenant_isolation`).

---

## 4. Clear Distinction: AuthN vs AuthZ vs Tenant Isolation vs RBAC

| Security Concept | Meaning | Implemented in Final RiskBridge? |
| :--- | :--- | :--- |
| **Authentication (AuthN)** | *"Who are you?"* — Proving identity via cryptographic credentials. | **YES** — Neon Auth issues EdDSA JWTs; FastAPI `get_current_user` + `get_current_db_user` verify signature, expiry, and local `User` registration. |
| **Authorization (AuthZ)** | *"Are you allowed to access this resource?"* | **PARTIAL (Tenant & Owner level)** — Every authenticated local user can access their own organization's resources (and own `AnalysisScan`s). |
| **Tenant Isolation** | Preventing Organization A from reading/modifying Organization B's data. | **YES** — Enforced server-side on all tenant endpoints and verified by unit tests. |
| **Role-Based Access Control (RBAC)** | Restricting actions by role (e.g., `admin` vs `analyst` vs `auditor`). | **NOT IMPLEMENTED / FUTURE SCOPE** — Although `users.role` column exists (default `"analyst"`), there are **no** role-checking dependencies, **no** admin endpoints, and **no** multi-user organization management. |

---

## 5. Server-Side Secrets

- `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, and `NVIDIA_AI_API_KEY` live strictly in `.env` / backend container environment variables.
- Only `NEXT_PUBLIC_NEON_AUTH_URL` (the public Neon Auth endpoint) is exposed to the Next.js client build.
- `NVIDIA_AI_API_KEY` is never sent to the browser or returned in any API payload.
