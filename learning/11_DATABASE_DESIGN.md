# 11 — Database Design

Verified directly from `backend/src/backend/models/*.py` and the 3 Alembic migrations in `backend/migrations/versions/`:
1. `9119d4cbec43_create_organizations_and_users_tables.py`
2. `dcc7948f68b2_create_remaining_mvp_tables.py`
3. `f1a2b3c4d5e6_add_analysis_scans.py`

---

## Logical Separation: Global Reference vs. Tenant-Scoped Data

RiskBridge enforces a clean architectural boundary across its **9 PostgreSQL tables**:
- **Global Reference Catalog (2 tables):** `frameworks`, `controls` — shared across all organizations, read-only at runtime, seeded via idempotent CLI scripts.
- **Tenant-Scoped Operational Data (7 tables):** `organizations`, `users`, `security_alerts`, `incidents`, `risks`, `control_mappings`, `analysis_scans` — every record belongs to an `organization_id`.

---

## Complete Entity Table

| Entity (Table) | Scope | Purpose | Key Fields & Constraints | Relationships |
| :--- | :--- | :--- | :--- | :--- |
| **Organization** (`organizations`) | Tenant Root | Represents a tenant workspace | `id` (UUID PK), `name` (str 255), `created_at` (TZ DateTime) | Has many `User`, `SecurityAlert`, `Incident`, `Risk`, `ControlMapping`, `AnalysisScan` |
| **User** (`users`) | Tenant-scoped | Maps Neon Auth `sub` to a local tenant & role | `id` (str 255 PK = JWT `sub`), `email` (unique, indexed), `organization_id` (FK `organizations.id` CASCADE), `role` (default `"analyst"`), `created_at` | Belongs to `Organization`; referenced by `Incident.assigned_to`, `ControlMapping.validated_by`, `AnalysisScan.initiated_by_user_id` |
| **SecurityAlert** (`security_alerts`) | Tenant-scoped | Preserves normalized + raw Wazuh-style alert evidence | `id` (UUID PK), `organization_id` (FK CASCADE, idx), `wazuh_alert_id` (str 255), `rule_id` (idx), `rule_level` (int, idx), `rule_description` (str 500), `agent_id`, `agent_name`, `status` (default `"UNREVIEWED"`, idx), `raw_payload` (JSON), `timestamp`, `created_at`. **UniqueConstraint:** `(organization_id, wazuh_alert_id)` | Belongs to `Organization`; referenced by `Incident.alert_id` (`SET NULL`) and `AnalysisScan.security_alert_id` (`SET NULL`) |
| **Incident** (`incidents`) | Tenant-scoped | Human-confirmed security incident from alert triage | `id` (UUID PK), `organization_id` (FK CASCADE, idx), `alert_id` (UUID FK `security_alerts.id` SET NULL, idx), `title`, `description` (Text), `severity` (default `"MEDIUM"`, idx), `status` (default `"OPEN"`, idx), `assigned_to` (FK `users.id` SET NULL, idx), `created_at`, `updated_at`, `resolved_at` | Belongs to `Organization`, optionally linked to `SecurityAlert` & `User`; has many `Risk`, `ControlMapping`, `AnalysisScan` |
| **Risk** (`risks`) | Tenant-scoped | Assessed organizational risk in the 5×5 matrix | `id` (UUID PK), `organization_id` (FK CASCADE, idx), `incident_id` (FK `incidents.id` CASCADE, nullable, idx), `title`, `description` (Text), `category` (default `"OPERATIONAL"`, idx), `likelihood` (int), `impact` (int), `risk_score` (int, idx), `risk_level` (idx), `ai_suggested` (bool, default `False`), `status` (default `"IDENTIFIED"`, idx), `created_at`, `updated_at` | Belongs to `Organization`, optionally `Incident` |
| **Framework** (`frameworks`) | Global Reference | Versioned compliance framework definition | `id` (UUID PK), `name` (str 100), `version` (str 50), `description` (Text), `created_at`. **UniqueConstraint:** `(name, version)` | Has many `Control` |
| **Control** (`controls`) | Global Reference | Individual framework outcome / control | `id` (UUID PK), `framework_id` (FK `frameworks.id` CASCADE, idx), `control_code` (idx), `category` (idx), `title`, `description` (Text), `created_at`. **UniqueConstraint:** `(framework_id, control_code)` | Belongs to `Framework`; referenced by `ControlMapping.control_id` |
| **ControlMapping** (`control_mappings`) | Tenant-scoped | Links an `Incident` to a suggested `Control` | `id` (UUID PK), `organization_id` (FK CASCADE, idx), `incident_id` (FK `incidents.id` CASCADE, idx), `control_id` (FK `controls.id` CASCADE, idx), `ai_confidence_score` (Float, nullable — kept `None`), `ai_explanation` (Text, nullable), `ai_remediation` (Text, nullable), `status` (default `"SUGGESTED"`, idx), `validated_by` (FK `users.id` SET NULL, idx), `created_at`, `updated_at`. **UniqueConstraint:** `(incident_id, control_id)` | Belongs to `Organization`, `Incident`, `Control`; optionally `User` |
| **AnalysisScan** (`analysis_scans`) | Tenant- & Owner-scoped | Persisted AI GRC analysis snapshot for Scan History | `id` (UUID PK), `organization_id` (FK CASCADE, idx), `initiated_by_user_id` (FK `users.id` RESTRICT, idx), `status` (`COMPLETED`/`PARTIAL`/`FAILED`, idx), `security_alert_id` (FK `security_alerts.id` SET NULL, idx), `incident_id` (FK `incidents.id` SET NULL, idx), `event_details` (JSON), `candidates_evaluated` (int), `rerank_model` (str 120), `analysis_model` (str 120, nullable), `analysis_available` (bool), `top_suggestions` (JSON), `business_summary` (Text), `observed_facts` (JSON), `potential_business_impact` (JSON), `recommended_actions` (JSON), `created_at` (idx). **Composite Index:** `(organization_id, created_at)` | Belongs to `Organization` and initiating `User`; optionally linked to `SecurityAlert` & `Incident` |

---

## Mermaid ER Diagram

```mermaid
erDiagram
    organizations ||--o{ users : "has"
    organizations ||--o{ security_alerts : "owns"
    organizations ||--o{ incidents : "owns"
    organizations ||--o{ risks : "owns"
    organizations ||--o{ control_mappings : "owns"
    organizations ||--o{ analysis_scans : "owns"

    users ||--o{ incidents : "assigned_to"
    users ||--o{ control_mappings : "validated_by"
    users ||--o{ analysis_scans : "initiates"

    security_alerts ||--o{ incidents : "converted_to"
    security_alerts ||--o{ analysis_scans : "analyzed_in"

    incidents ||--o{ risks : "raises"
    incidents ||--o{ control_mappings : "mapped_to"
    incidents ||--o{ analysis_scans : "linked_to"

    frameworks ||--o{ controls : "contains"
    controls ||--o{ control_mappings : "referenced_by"

    organizations {
        uuid id PK
        string name
        datetime created_at
    }
    users {
        string id PK
        string email UK
        uuid organization_id FK
        string role
        datetime created_at
    }
    security_alerts {
        uuid id PK
        uuid organization_id FK
        string wazuh_alert_id
        string rule_id
        int rule_level
        string status
        json raw_payload
        datetime timestamp
    }
    incidents {
        uuid id PK
        uuid organization_id FK
        uuid alert_id FK
        string title
        string severity
        string status
        string assigned_to FK
    }
    risks {
        uuid id PK
        uuid organization_id FK
        uuid incident_id FK
        int likelihood
        int impact
        int risk_score
        string risk_level
        bool ai_suggested
        string status
    }
    frameworks {
        uuid id PK
        string name
        string version
    }
    controls {
        uuid id PK
        uuid framework_id FK
        string control_code
        string category
        string title
        text description
    }
    control_mappings {
        uuid id PK
        uuid organization_id FK
        uuid incident_id FK
        uuid control_id FK
        string status
        string validated_by FK
    }
    analysis_scans {
        uuid id PK
        uuid organization_id FK
        string initiated_by_user_id FK
        string status
        uuid security_alert_id FK
        int candidates_evaluated
        json top_suggestions
        text business_summary
        json recommended_actions
        datetime created_at
    }
```

---

## Notable Schema Design Decisions

1. **UUIDv4 Primary Keys (except `users.id`):** Prevents ID enumeration (BOLA/IDOR) and hardware/timestamp leaks (unlike sequential integers or UUIDv1).
2. **`users.id` Stores Neon Auth `sub`:** Direct 1:1 foreign-key-ready identity linkage without storing passwords or duplicate auth tables.
3. **Deduplication Constraint `uq_org_wazuh_alert`:** Prevents the same `wazuh_alert_id` from being ingested twice in the same organization while allowing two different tenants to ingest alerts with the same Wazuh ID.
4. **Connection Resilience (`database.py`):** Normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://` (Psycopg 3), enables `pool_pre_ping=True` for Neon serverless sleep/wake cycles, and sets `expire_on_commit=False` for safe FastAPI serialization.
