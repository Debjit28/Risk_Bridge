from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_user
from backend.models.organisation import Organization
from backend.models.user import User
from backend.schemas.auth import ProvisionedUserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/provision", response_model=ProvisionedUserResponse)
def provision_user(
    claims: Annotated[dict, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """Map a verified Neon Auth identity to a local tenant user (idempotent)."""
    subject = claims.get("sub")
    email = claims.get("email")
    if not isinstance(subject, str) or not subject.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing a valid subject",
        )
    if not isinstance(email, str) or not email.strip() or "@" not in email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing a valid email",
        )

    subject = subject.strip()
    email = email.strip()

    user = db.query(User).filter(User.id == subject).first()
    if user is not None:
        return user

    organization = Organization(name="RiskBridge Demo")
    db.add(organization)
    db.flush()

    user = User(
        id=subject,
        email=email,
        organization_id=organization.id,
        role="analyst",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
