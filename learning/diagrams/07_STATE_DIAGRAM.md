# Diagram 07 — State Transition Diagrams

## 1. Purpose
Documents the actual implemented state transitions for `SecurityAlert`, `AnalysisScan`, `Incident`, and `ControlMapping` in the final RiskBridge codebase (and marks states defined in schemas/models that do not yet have UI/API transitions).

## 2. Actual Components / Actors
- **`SecurityAlert.status`:** `UNREVIEWED` $\rightarrow$ `CONVERTED` (via `POST /alerts/{id}/convert`)
- **`AnalysisScan.status`:** `COMPLETED`, `PARTIAL`, `FAILED` (terminal scan outcomes written in `api/analysis.py`)
- **`Incident.status`:** Created as `OPEN` (`INVESTIGATING` / `RESOLVED` are model lifecycle values not yet wired to an update endpoint)
- **`ControlMapping.status`:** Created as `SUGGESTED` (`VALIDATED` / `REJECTED` are future scope)

## 3. Mermaid Source

```mermaid
stateDiagram-v2
    state "SecurityAlert Lifecycle" as AlertState {
        [*] --> UNREVIEWED : POST /alerts or /analysis/scans
        UNREVIEWED --> CONVERTED : POST /alerts/{id}/convert\n(creates OPEN Incident)
        CONVERTED --> CONVERTED : Subsequent convert -> 409 Conflict
    }

    state "AnalysisScan Outcome States" as ScanState {
        [*] --> Validating : POST /analysis/scans
        Validating --> FAILED : Reranker fails / returns empty\n(503 returned, Bolt skipped)
        Validating --> PARTIAL : Reranker OK, Bolt returns None\n(200 returned, top 5 saved)
        Validating --> COMPLETED : Reranker OK & Bolt JSON valid\n(200 returned, full report saved)
    }

    state "Incident & ControlMapping (Current MVP)" as IncState {
        [*] --> OPEN : Created from Alert conversion
        [*] --> SUGGESTED : Created by /incidents/{id}/suggest-controls\n(validated_by = NULL)
    }
```

## 4. PlantUML Source

```plantuml
@startuml
title RiskBridge State Transition Diagrams

package "SecurityAlert Lifecycle" {
  [*] --> UNREVIEWED : Alert ingested\n(POST /alerts or /analysis/scans)
  UNREVIEWED --> CONVERTED : Human clicks Convert to Incident\n(POST /alerts/{id}/convert)
  CONVERTED --> [*]
}

package "AnalysisScan Execution Outcomes" {
  [*] --> Evaluating : Valid Wazuh JSON\n(SecurityAlert committed)
  Evaluating --> FAILED : Nemotron Rerank fails\n(HTTP 503, Bolt skipped)
  Evaluating --> PARTIAL : Rerank OK, Bolt fails\n(HTTP 200, top 5 kept)
  Evaluating --> COMPLETED : Rerank OK & Bolt valid\n(HTTP 200, full report)
}

package "Incident & ControlMapping (MVP Scope)" {
  [*] --> OPEN : Incident created on conversion
  [*] --> SUGGESTED : AI mapping saved (validated_by=NULL)
}
@enduml
```

## 5. Plain-English Explanation
A Security Alert starts as `UNREVIEWED` and moves to `CONVERTED` once a human analyst turns it into an `OPEN` Incident (and cannot be converted twice). Meanwhile, every AI Analysis Scan settles into one of three saved states: `COMPLETED` (both AI stages succeeded), `PARTIAL` (control ranking succeeded, business summary failed), or `FAILED` (control ranking failed).

## 6. Viva Explanation
Unlike idealized proposals that show `OPEN -> INVESTIGATING -> RESOLVED` or `SUGGESTED -> VALIDATED` transitions, the final MVP code implements `UNREVIEWED -> CONVERTED` and the three deterministic `AnalysisScan` terminal states (`COMPLETED`, `PARTIAL`, `FAILED`), while leaving `INVESTIGATING`/`RESOLVED` and `VALIDATED`/`REJECTED` transitions as future scope.

## 7. Report Caption
*Fig. 3.7 State Transition Diagrams for SecurityAlert, AnalysisScan, Incident, and ControlMapping entities.*

## 8. PPT Caption
*Entity State Transitions & Scan Failure Outcomes*
