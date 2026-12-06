import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.api.analysis import _to_response
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.analysis_scan import AnalysisScan
from backend.models.control import Control
from backend.models.control_mapping import ControlMapping
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.user import User
from backend.schemas.analysis import AnalysisScanResponse
from backend.schemas.incidents import (
    ControlMappingResponse,
    IncidentResolve,
    IncidentResponse,
    SuggestedControlResponse,
)
from backend.services.control_matching import suggest_controls

router = APIRouter(prefix="/incidents", tags=["incidents"])


def _get_owned_incident(
    incident_id: uuid.UUID,
    current_user: User,
    db: Session,
) -> Incident:
    incident = (
        db.query(Incident)
        .filter(
            Incident.id == incident_id,
            Incident.organization_id == current_user.organization_id,
        )
        .first()
    )
    if incident is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found",
        )
    return incident


@router.get("", response_model=list[IncidentResponse])
def list_incidents(
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[Incident]:
    """List only incidents belonging to the current user's organization."""
    return (
        db.query(Incident)
        .filter(Incident.organization_id == current_user.organization_id)
        .all()
    )


@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Incident:
    """Return an incident only if it belongs to the current organization."""
    return _get_owned_incident(incident_id, current_user, db)


@router.post("/{incident_id}/resolve", response_model=IncidentResponse)
def resolve_incident(
    incident_id: uuid.UUID,
    payload: IncidentResolve,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Incident:
    """Human-resolve a tenant-owned incident; never delete anything."""
    incident = _get_owned_incident(incident_id, current_user, db)
    if incident.status == "RESOLVED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Incident has already been resolved",
        )
    incident.status = "RESOLVED"
    incident.resolved_at = datetime.now(UTC)
    incident.resolved_by = current_user.id
    incident.resolution_category = payload.resolution_category
    incident.resolution_note = payload.resolution_note.strip()
    db.commit()
    db.refresh(incident)
    return incident


@router.get("/{incident_id}/analysis", response_model=AnalysisScanResponse | None)
def get_incident_analysis(
    incident_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> AnalysisScanResponse | None:
    """Return the saved AI analysis linked to this incident's source alert."""
    incident = _get_owned_incident(incident_id, current_user, db)
    if incident.alert_id is None:
        return None
    scan = (
        db.query(AnalysisScan)
        .filter(
            AnalysisScan.organization_id == current_user.organization_id,
            AnalysisScan.security_alert_id == incident.alert_id,
        )
        .order_by(AnalysisScan.created_at.desc())
        .first()
    )
    return _to_response(scan, db) if scan is not None else None


@router.post(
    "/{incident_id}/suggest-controls",
    response_model=list[SuggestedControlResponse],
)
def suggest_incident_controls(
    incident_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[dict]:
    """Create SUGGESTED control mappings from one Nemotron reranking call."""
    incident = _get_owned_incident(incident_id, current_user, db)
    controls = db.query(Control).all()
    frameworks = {framework.id: framework for framework in db.query(Framework).all()}

    suggestions = suggest_controls(incident, controls, frameworks)
    if not suggestions:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Control suggestion service unavailable",
        )

    existing_ids = {
        mapping.control_id
        for mapping in db.query(ControlMapping)
        .filter(ControlMapping.incident_id == incident.id)
        .all()
    }
    created: list[tuple[ControlMapping, object]] = []
    for suggestion in suggestions:
        if suggestion.control_id in existing_ids:
            continue
        mapping = ControlMapping(
            organization_id=incident.organization_id,
            incident_id=incident.id,
            control_id=suggestion.control_id,
            status="SUGGESTED",
            validated_by=None,
            ai_confidence_score=None,
            ai_explanation=None,
            ai_remediation=None,
        )
        db.add(mapping)
        created.append((mapping, suggestion))

    db.commit()
    for mapping, _ in created:
        db.refresh(mapping)

    return [
        {
            "id": mapping.id,
            "control_id": suggestion.control_id,
            "framework": suggestion.framework,
            "control_code": suggestion.control_code,
            "title": suggestion.title,
            "logit": suggestion.logit,
        }
        for mapping, suggestion in created
    ]


@router.get(
    "/{incident_id}/control-mappings",
    response_model=list[ControlMappingResponse],
)
def get_control_mappings(
    incident_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[dict]:
    """List suggested mappings for a tenant-owned incident."""
    incident = _get_owned_incident(incident_id, current_user, db)
    mappings = (
        db.query(ControlMapping)
        .filter(
            ControlMapping.incident_id == incident.id,
            ControlMapping.organization_id == current_user.organization_id,
        )
        .all()
    )
    controls = {control.id: control for control in db.query(Control).all()}
    frameworks = {framework.id: framework for framework in db.query(Framework).all()}

    result: list[dict] = []
    for mapping in mappings:
        control = controls.get(mapping.control_id)
        if control is None:
            continue
        framework = frameworks.get(control.framework_id)
        result.append(
            {
                "id": mapping.id,
                "status": mapping.status,
                "framework_name": getattr(framework, "name", "") or "",
                "framework_version": getattr(framework, "version", "") or "",
                "control_code": control.control_code,
                "control_title": control.title,
                "control_description": control.description,
            }
        )
    return result
