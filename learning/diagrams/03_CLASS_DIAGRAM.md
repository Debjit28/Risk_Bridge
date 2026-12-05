# Diagram 03 — Class Diagram

## 1. Purpose
Documents the SQLAlchemy 2.x domain classes, attributes, methods/services, and cardinality relationships implemented in `backend/src/backend/models/` and `services/`.

## 2. Actual Components / Actors
- **Models (`models/`):** `Organization`, `User`, `SecurityAlert`, `Incident`, `Risk`, `Framework`, `Control`, `ControlMapping`, `AnalysisScan`
- **Core Services (`services/`):** `RiskScoringService` (`risk_scoring.py`), `AlertNormalizationService` (`alert_normalization.py`), `ControlMatchingService` (`control_matching.py`), `InsightsService` (`insights.py`)

## 3. Mermaid Source

```mermaid
classDiagram
    class Organization {
        +UUID id
        +str name
        +datetime created_at
    }
    class User {
        +str id
        +str email
        +UUID organization_id
        +str role
        +datetime created_at
    }
    class SecurityAlert {
        +UUID id
        +UUID organization_id
        +str wazuh_alert_id
        +str rule_id
        +int rule_level
        +str rule_description
        +str agent_id
        +str agent_name
        +str status
        +dict raw_payload
        +datetime timestamp
        +datetime created_at
    }
    class Incident {
        +UUID id
        +UUID organization_id
        +UUID alert_id
        +str title
        +str description
        +str severity
        +str status
        +str assigned_to
        +datetime created_at
        +datetime updated_at
        +datetime resolved_at
    }
    class Risk {
        +UUID id
        +UUID organization_id
        +UUID incident_id
        +str title
        +str description
        +str category
        +int likelihood
        +int impact
        +int risk_score
        +str risk_level
        +bool ai_suggested
        +str status
    }
    class Framework {
        +UUID id
        +str name
        +str version
        +str description
    }
    class Control {
        +UUID id
        +UUID framework_id
        +str control_code
        +str category
        +str title
        +str description
    }
    class ControlMapping {
        +UUID id
        +UUID organization_id
        +UUID incident_id
        +UUID control_id
        +float ai_confidence_score
        +str ai_explanation
        +str ai_remediation
        +str status
        +str validated_by
    }
    class AnalysisScan {
        +UUID id
        +UUID organization_id
        +str initiated_by_user_id
        +str status
        +UUID security_alert_id
        +UUID incident_id
        +dict event_details
        +int candidates_evaluated
        +str rerank_model
        +str analysis_model
        +bool analysis_available
        +list top_suggestions
        +str business_summary
        +list observed_facts
        +list potential_business_impact
        +dict recommended_actions
        +datetime created_at
    }

    Organization "1" --> "0..*" User : owns
    Organization "1" --> "0..*" SecurityAlert : owns
    Organization "1" --> "0..*" Incident : owns
    Organization "1" --> "0..*" Risk : owns
    Organization "1" --> "0..*" ControlMapping : owns
    Organization "1" --> "0..*" AnalysisScan : owns
    SecurityAlert "0..1" <-- "0..*" Incident : originates
    SecurityAlert "0..1" <-- "0..*" AnalysisScan : analyzed_in
    Incident "0..1" <-- "0..*" Risk : associated_with
    Incident "1" --> "0..*" ControlMapping : has
    Framework "1" --> "0..*" Control : contains
    Control "1" --> "0..*" ControlMapping : mapped_in
    User "1" --> "0..*" AnalysisScan : initiates
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge Domain Class Diagram

class Organization {
  +id: UUID
  +name: str
  +created_at: datetime
}

class User {
  +id: str
  +email: str
  +organization_id: UUID
  +role: str
  +created_at: datetime
}

class SecurityAlert {
  +id: UUID
  +organization_id: UUID
  +wazuh_alert_id: str
  +rule_id: str
  +rule_level: int
  +rule_description: str
  +status: str
  +raw_payload: JSON
  +timestamp: datetime
}

class Incident {
  +id: UUID
  +organization_id: UUID
  +alert_id: UUID?
  +title: str
  +severity: str
  +status: str
  +assigned_to: str?
}

class Risk {
  +id: UUID
  +organization_id: UUID
  +incident_id: UUID?
  +likelihood: int
  +impact: int
  +risk_score: int
  +risk_level: str
  +status: str
}

class Framework {
  +id: UUID
  +name: str
  +version: str
}

class Control {
  +id: UUID
  +framework_id: UUID
  +control_code: str
  +category: str
  +title: str
  +description: str
}

class ControlMapping {
  +id: UUID
  +organization_id: UUID
  +incident_id: UUID
  +control_id: UUID
  +status: str
  +validated_by: str?
}

class AnalysisScan {
  +id: UUID
  +organization_id: UUID
  +initiated_by_user_id: str
  +status: str
  +security_alert_id: UUID?
  +candidates_evaluated: int
  +top_suggestions: JSON
  +analysis_available: bool
}

Organization "1" --> "*" User
Organization "1" --> "*" SecurityAlert
Organization "1" --> "*" Incident
Organization "1" --> "*" Risk
Organization "1" --> "*" ControlMapping
Organization "1" --> "*" AnalysisScan
SecurityAlert "0..1" <-- "*" Incident
SecurityAlert "0..1" <-- "*" AnalysisScan
Incident "0..1" <-- "*" Risk
Incident "1" --> "*" ControlMapping
Framework "1" --> "*" Control
Control "1" --> "*" ControlMapping
User "1" --> "*" AnalysisScan
@enduml
```

## 5. Plain-English Explanation
The Class Diagram maps out the 9 core data structures in RiskBridge. `Framework` and `Control` hold shared global standards, while `Organization` acts as the parent tenant for `User`, `SecurityAlert`, `Incident`, `Risk`, `ControlMapping`, and `AnalysisScan`.

## 6. Viva Explanation
All 9 model classes inherit from SQLAlchemy 2.0's `DeclarativeBase` (`Base`) using `Mapped` and `mapped_column`. Notice the deliberate design boundary: `Framework` and `Control` do **not** have an `organization_id` because they are global reference data, whereas all operational classes do.

## 7. Report Caption
*Fig. 3.3 Class Diagram representing RiskBridge SQLAlchemy 2.0 domain entities and cardinalities.*

## 8. PPT Caption
*RiskBridge Domain Class Model (9 SQLAlchemy Entities)*
