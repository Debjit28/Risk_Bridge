# Diagram 10 — Database Entity-Relationship (ER) Diagram

## 1. Purpose
Documents the normalized relational schema implemented across the 9 PostgreSQL tables and 3 Alembic migrations in Neon PostgreSQL.

## 2. Actual Components / Actors
- **Global Reference Tables:** `frameworks`, `controls`
- **Tenant-Scoped Tables:** `organizations`, `users`, `security_alerts`, `incidents`, `risks`, `control_mappings`, `analysis_scans`

## 3. Mermaid Source

```mermaid
erDiagram
    organizations ||--o{ users : "contains"
    organizations ||--o{ security_alerts : "owns"
    organizations ||--o{ incidents : "owns"
    organizations ||--o{ risks : "owns"
    organizations ||--o{ control_mappings : "owns"
    organizations ||--o{ analysis_scans : "owns"

    users ||--o{ incidents : "assigned_to"
    users ||--o{ control_mappings : "validated_by"
    users ||--o{ analysis_scans : "initiated_by"

    security_alerts ||--o{ incidents : "converted_to"
    security_alerts ||--o{ analysis_scans : "analyzed_in"

    incidents ||--o{ risks : "linked_risks"
    incidents ||--o{ control_mappings : "mapped_controls"
    incidents ||--o{ analysis_scans : "linked_scans"

    frameworks ||--o{ controls : "defines"
    controls ||--o{ control_mappings : "target_control"

    organizations {
        uuid id PK
        varchar name
        timestamptz created_at
    }
    users {
        varchar id PK
        varchar email UK
        uuid organization_id FK
        varchar role
        timestamptz created_at
    }
    security_alerts {
        uuid id PK
        uuid organization_id FK
        varchar wazuh_alert_id
        varchar rule_id
        int rule_level
        varchar rule_description
        varchar agent_id
        varchar agent_name
        varchar status
        json raw_payload
        timestamptz timestamp
        timestamptz created_at
    }
    incidents {
        uuid id PK
        uuid organization_id FK
        uuid alert_id FK
        varchar title
        text description
        varchar severity
        varchar status
        varchar assigned_to FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz resolved_at
    }
    risks {
        uuid id PK
        uuid organization_id FK
        uuid incident_id FK
        varchar title
        text description
        varchar category
        int likelihood
        int impact
        int risk_score
        varchar risk_level
        bool ai_suggested
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
    frameworks {
        uuid id PK
        varchar name
        varchar version
        text description
        timestamptz created_at
    }
    controls {
        uuid id PK
        uuid framework_id FK
        varchar control_code
        varchar category
        varchar title
        text description
        timestamptz created_at
    }
    control_mappings {
        uuid id PK
        uuid organization_id FK
        uuid incident_id FK
        uuid control_id FK
        float ai_confidence_score
        text ai_explanation
        text ai_remediation
        varchar status
        varchar validated_by FK
        timestamptz created_at
        timestamptz updated_at
    }
    analysis_scans {
        uuid id PK
        uuid organization_id FK
        varchar initiated_by_user_id FK
        varchar status
        uuid security_alert_id FK
        uuid incident_id FK
        json event_details
        int candidates_evaluated
        varchar rerank_model
        varchar analysis_model
        bool analysis_available
        json top_suggestions
        text business_summary
        json observed_facts
        json potential_business_impact
        json recommended_actions
        timestamptz created_at
    }
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Database ER Diagram (9 Tables)
hide circle
skinparam linetype ortho

entity "organizations" as org {
  *id : uuid <<PK>>
  --
  *name : varchar(255)
  *created_at : timestamptz
}

entity "users" as usr {
  *id : varchar(255) <<PK>>
  --
  *email : varchar(255) <<UQ>>
  *organization_id : uuid <<FK>>
  *role : varchar(50)
  *created_at : timestamptz
}

entity "security_alerts" as alert {
  *id : uuid <<PK>>
  --
  *organization_id : uuid <<FK, UQ>>
  *wazuh_alert_id : varchar(255) <<UQ>>
  *rule_id : varchar(50)
  *rule_level : int
  *rule_description : varchar(500)
  *status : varchar(50)
  raw_payload : json
  *timestamp : timestamptz
}

entity "incidents" as inc {
  *id : uuid <<PK>>
  --
  *organization_id : uuid <<FK>>
  alert_id : uuid <<FK>>
  *title : varchar(255)
  *description : text
  *severity : varchar(50)
  *status : varchar(50)
  assigned_to : varchar(255) <<FK>>
}

entity "risks" as risk {
  *id : uuid <<PK>>
  --
  *organization_id : uuid <<FK>>
  incident_id : uuid <<FK>>
  *title : varchar(255)
  *likelihood : int
  *impact : int
  *risk_score : int
  *risk_level : varchar(50)
  *status : varchar(50)
}

entity "frameworks" as fw {
  *id : uuid <<PK>>
  --
  *name : varchar(100) <<UQ>>
  *version : varchar(50) <<UQ>>
}

entity "controls" as ctrl {
  *id : uuid <<PK>>
  --
  *framework_id : uuid <<FK, UQ>>
  *control_code : varchar(50) <<UQ>>
  *category : varchar(100)
  *title : varchar(255)
  *description : text
}

entity "control_mappings" as cm {
  *id : uuid <<PK>>
  --
  *organization_id : uuid <<FK>>
  *incident_id : uuid <<FK, UQ>>
  *control_id : uuid <<FK, UQ>>
  *status : varchar(50)
  validated_by : varchar(255) <<FK>>
}

entity "analysis_scans" as scan {
  *id : uuid <<PK>>
  --
  *organization_id : uuid <<FK>>
  *initiated_by_user_id : varchar(255) <<FK>>
  *status : varchar(50)
  security_alert_id : uuid <<FK>>
  incident_id : uuid <<FK>>
  *candidates_evaluated : int
  *top_suggestions : json
  *analysis_available : boolean
}

org ||--o{ usr
org ||--o{ alert
org ||--o{ inc
org ||--o{ risk
org ||--o{ cm
org ||--o{ scan
usr ||--o{ inc
usr ||--o{ cm
usr ||--o{ scan
alert |o--o{ inc
alert |o--o{ scan
inc |o--o{ risk
inc ||--o{ cm
inc |o--o{ scan
fw ||--o{ ctrl
ctrl ||--o{ cm
@enduml
```

## 5. Plain-English Explanation
The ER diagram shows all 9 database tables in Neon PostgreSQL. `frameworks` and `controls` store the shared 199 compliance controls. Every other table links back to `organizations` so each organization's alerts, incidents, risks, control mappings, and AI scan history stay isolated.

## 6. Viva Explanation
Key integrity constraints to point out in viva: (1) `uq_org_wazuh_alert` prevents duplicate alert ingestion per tenant, (2) `uq_framework_control_code` makes framework seeding idempotent, (3) `uq_incident_control` prevents duplicate control suggestions per incident, and (4) `ON DELETE SET NULL` on `incidents.alert_id` and `analysis_scans.security_alert_id` preserves incident/scan records even if raw alerts are purged.

## 7. Report Caption
*Fig. 3.10 Entity-Relationship Diagram of the 9-table Neon PostgreSQL schema.*

## 8. PPT Caption
*Normalized 9-Table Relational Database ER Diagram*
