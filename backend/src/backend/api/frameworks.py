import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.control import Control
from backend.models.framework import Framework
from backend.schemas.framework import ControlResponse, FrameworkResponse

router = APIRouter(prefix="/frameworks", tags=["frameworks"])


@router.get("", response_model=list[FrameworkResponse])
def list_frameworks(
    db: Annotated[Session, Depends(get_db)],
) -> list[FrameworkResponse]:
    """List available framework reference data (global, not tenant data)."""
    frameworks = db.query(Framework).order_by(Framework.name, Framework.version).all()
    return [FrameworkResponse.model_validate(f) for f in frameworks]


@router.get("/{framework_id}/controls", response_model=list[ControlResponse])
def list_framework_controls(
    framework_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
) -> list[ControlResponse]:
    """List controls belonging to one framework; 404 if it does not exist."""
    framework = db.get(Framework, framework_id)
    if framework is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Framework not found",
        )

    controls = (
        db.query(Control)
        .filter(Control.framework_id == framework_id)
        .order_by(Control.control_code)
        .all()
    )
    return [ControlResponse.model_validate(c) for c in controls]
