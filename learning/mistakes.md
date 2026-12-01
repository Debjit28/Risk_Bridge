# Mistakes

Record meaningful bugs or recurring misconceptions. Preserve the original reasoning.

## 2026-11-10: Building before Planning (The "Stack-First" Trap)

- **Problem:** Attempting to finalize a technology stack (FastAPI, Next.js, etc.) before the core problem or data model was defined.
- **Mistake:** Assuming the stack is the starting point for a design.
- **Original mental model:** "I need to know my stack to start building the project."
- **Correct mental model:** Requirements and the domain problem (how to map Wazuh events to controls) dictate the architecture, which then informs the stack.
- **Category:** Design Methodology
- **Prevention:** Always define the "decision the platform makes" and the "primary output" before committing to a framework.
- **Follow-up exercise:** Defend the choice of PostgreSQL/pgvector specifically in the context of the RAG requirements.

## 2026-11-16: Docker Networking and Environment Variables
- **Problem:** Docker build failing because the project structure wasn't detected correctly, and Postgres failing to initialize because environment variables were missing.
- **Mistake:** Assuming the container environment automatically shares credentials/configs without explicit definition, and not structuring the Dockerfile to support local development workflows (like `uv sync` needing the package to be installed).
- **Original mental model:** "Docker just needs `docker-compose.yml` to work; credentials can be handled later."
- **Correct mental model:** Containers are isolated; environment variables must be injected, and the build context must be configured to allow the language package manager (in this case `uv`) to find the project source code.
- **Category:** Infrastructure
- **Prevention:** Always include an `.env.example` file and configure Docker `depends_on` with `service_healthy`.

## 2026-12-02: Blaming NVIDIA for a local TLS failure

- **Problem:** The first real Nemotron smoke test failed with `CERTIFICATE_VERIFY_FAILED`.
- **Mistake (near-miss):** Assuming the API was broken and wanting to disable verification.
- **Original mental model:** "SSL errors mean the remote service is misconfigured."
- **Correct mental model:** The request ran on the host with `backend/.venv` (uv-managed Python), which loaded **0** CA certificates; the Docker image loaded 148 and the system Python loaded 166. The fix was `SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt`, never `verify=False`.
- **Category:** Environment debugging
- **Prevention:** Check `ssl.get_default_verify_paths()` and the loaded CA count before touching TLS verification.

## 2026-12-02: Losing a one-shot API result to shell quoting

- **Problem:** The end-to-end scan succeeded (HTTP 200) but my `python3 -c` pretty-printer had a nested-quote `SyntaxError` and never read stdin.
- **Mistake:** Combining a hard one-request limit with an untested inline parser.
- **Correct mental model:** Capture the response to a temp file first, then parse it in a separate step. Never format output with a fragile one-liner when retries are forbidden.
- **Prevention:** `-o /tmp/opencode/result.json` → parse with a heredoc script.

## 2026-12-02: Playground scripts are not services

- **Problem:** `services/compliance.py` and the original `services/insights.py` opened files, hardcoded fake keys, streamed/printed at import, and used undeclared dependencies.
- **Mistake:** Treating a copied playground snippet as reusable application code.
- **Correct mental model:** A service is a pure, callable function with injected transport, a timeout, structured validation, and failure-safe return values.
- **Prevention:** Never import a module that performs network I/O at import time.

## 2026-12-02: Misleading demo copy

- **Problem:** The dashboard said "Values shown are placeholders. No live backend connection" after the live demo was connected.
- **Correct mental model:** Demo mode can still be live. Copy must distinguish *synthetic input data* from *no backend connection*.
- **Prevention:** When a feature flips from mock to real, audit the surrounding UI text in the same change.
