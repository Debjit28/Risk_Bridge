import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.incident import Incident
from backend.models.security_alert import SecurityAlert
from backend.models.user import User
from backend.schemas.alerts import AlertCreate, AlertResponse
from backend.schemas.incidents import IncidentResponse

router = APIRouter(prefix="/alerts", tags=["alerts"])


def _severity_from_rule_level(level: int) -> str:
    if level >= 12:
        return "CRITICAL"
    if level >= 8:
        return "HIGH"
    if level >= 4:
        return "MEDIUM"
    return "LOW"


@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(
    payload: AlertCreate,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SecurityAlert:
    """Manually ingest a Wazuh-style alert for the current organization."""
    raw_payload = payload.raw_payload
    if raw_payload is None:
        raw_payload = payload.model_dump(exclude={"raw_payload"}, mode="json")

    alert = SecurityAlert(
        organization_id=current_user.organization_id,
        raw_payload=raw_payload,
        **payload.model_dump(exclude={"raw_payload"}),
    )
    db.add(alert)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Alert with this wazuh_alert_id already exists for this organization",
        )
    db.refresh(alert)
    return alert


@router.get("", response_model=list[AlertResponse])
def list_alerts(
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[SecurityAlert]:
    """List only alerts belonging to the current user's organization."""
    return (
        db.query(SecurityAlert)
        .filter(SecurityAlert.organization_id == current_user.organization_id)
        .all()
    )


@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(
    alert_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SecurityAlert:
    """Return an alert only if it belongs to the current organization."""
    alert = (
        db.query(SecurityAlert)
        .filter(
            SecurityAlert.id == alert_id,
            SecurityAlert.organization_id == current_user.organization_id,
        )
        .first()
    )
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found",
        )
    return alert


@router.post(
    "/{alert_id}/convert",
    response_model=IncidentResponse,
    status_code=status.HTTP_201_CREATED,
)
def convert_alert(
    alert_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Incident:
    """Convert one org-owned alert into one incident, in a single transaction."""
    alert = (
        db.query(SecurityAlert)
        .filter(
            SecurityAlert.id == alert_id,
            SecurityAlert.organization_id == current_user.organization_id,
        )
        .first()
    )
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found",
        )
    if alert.status == "CONVERTED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Alert has already been converted",
        )

    incident = Incident(
        organization_id=current_user.organization_id,
        alert_id=alert.id,
        title=f"Alert {alert.wazuh_alert_id}: {alert.rule_description}"[:255],
        description=alert.rule_description,
        severity=_severity_from_rule_level(alert.rule_level),
        status="OPEN",
    )
    alert.status = "CONVERTED"
    db.add(incident)
    db.commit()
    db.refresh(incident)
    return incident
