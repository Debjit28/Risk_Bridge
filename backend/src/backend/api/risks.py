import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.incident import Incident
from backend.models.risk import Risk
from backend.models.user import User
from backend.schemas.risk import RiskCreate, RiskResponse, RiskUpdate
from backend.services.risk_scoring import assess_risk

router = APIRouter(prefix="/risks", tags=["risks"])


@router.post("", response_model=RiskResponse, status_code=status.HTTP_201_CREATED)
def create_risk(
    payload: RiskCreate,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
    response: Response,
) -> Risk:
    """Create a risk, or update the single incident-linked assessment."""
    values = payload.model_dump()
    incident_id = values.get("incident_id")
    incident: Incident | None = None
    if incident_id is not None:
        incident = (
            db.query(Incident)
            .filter(
                Incident.id == incident_id,
                Incident.organization_id == current_user.organization_id,
            )
            .with_for_update()
            .first()
        )
        if incident is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found",
            )

    score, level = assess_risk(values["likelihood"], values["impact"])

    if incident is not None:
        existing = (
            db.query(Risk)
            .filter(
                Risk.incident_id == incident.id,
                Risk.organization_id == current_user.organization_id,
            )
            .first()
        )
        if existing is not None:
            existing.title = values["title"]
            existing.description = values["description"]
            existing.likelihood = values["likelihood"]
            existing.impact = values["impact"]
            existing.risk_score = score
            existing.risk_level = level
            if incident.status != "RESOLVED":
                incident.status = "ACTIVE"
            db.commit()
            db.refresh(existing)
            response.status_code = status.HTTP_200_OK
            return existing

        risk = Risk(
            organization_id=current_user.organization_id,
            risk_score=score,
            risk_level=level,
            **values,
        )
        db.add(risk)
        if incident.status != "RESOLVED":
            incident.status = "ACTIVE"
        db.commit()
        db.refresh(risk)
        return risk

    risk = Risk(
        organization_id=current_user.organization_id,
        risk_score=score,
        risk_level=level,
        **values,
    )
    db.add(risk)
    db.commit()
    db.refresh(risk)
    return risk


@router.get("", response_model=list[RiskResponse])
def list_risks(
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[Risk]:
    """List only risks belonging to the current user's organization."""
    return (
        db.query(Risk)
        .filter(Risk.organization_id == current_user.organization_id)
        .all()
    )


@router.get("/{risk_id}", response_model=RiskResponse)
def get_risk(
    risk_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Risk:
    """Return a risk only if it belongs to the current user's organization."""
    risk = (
        db.query(Risk)
        .filter(
            Risk.id == risk_id,
            Risk.organization_id == current_user.organization_id,
        )
        .first()
    )
    if risk is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Risk not found",
        )
    return risk


def _get_owned_risk(
    risk_id: uuid.UUID,
    current_user: User,
    db: Session,
) -> Risk:
    risk = (
        db.query(Risk)
        .filter(
            Risk.id == risk_id,
            Risk.organization_id == current_user.organization_id,
        )
        .first()
    )
    if risk is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Risk not found",
        )
    return risk


@router.patch("/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: uuid.UUID,
    payload: RiskUpdate,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Risk:
    """Update allowed fields and recalculate the authoritative score/level."""
    risk = _get_owned_risk(risk_id, current_user, db)
    values = payload.model_dump(exclude_unset=True)
    # Defensive: calculated fields are not part of the request schema.
    values.pop("risk_score", None)
    values.pop("risk_level", None)
    for field, value in values.items():
        setattr(risk, field, value)
    risk.risk_score, risk.risk_level = assess_risk(risk.likelihood, risk.impact)
    db.commit()
    db.refresh(risk)
    return risk


@router.delete("/{risk_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_risk(
    risk_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> None:
    """Delete a risk owned by the current organization."""
    risk = _get_owned_risk(risk_id, current_user, db)
    db.delete(risk)
    db.commit()
