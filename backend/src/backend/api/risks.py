import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.risk import Risk
from backend.models.user import User
from backend.schemas.risk import RiskCreate, RiskResponse, RiskUpdate

router = APIRouter(prefix="/risks", tags=["risks"])


@router.post("", response_model=RiskResponse, status_code=status.HTTP_201_CREATED)
def create_risk(
    payload: RiskCreate,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Risk:
    """Create a risk owned by the current user's organization."""
    risk = Risk(
        organization_id=current_user.organization_id,
        **payload.model_dump(),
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
    """Update allowed fields on a risk owned by the current organization."""
    risk = _get_owned_risk(risk_id, current_user, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(risk, field, value)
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
