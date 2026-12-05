import json
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.schemas.demo import DemoControlSuggestion, DemoScanResponse
from backend.services.alert_normalization import parse_alert as _parse_alert
from backend.services.control_matching import MODEL, suggest_controls
from backend.services.insights import analyze_event

router = APIRouter(prefix="/demo", tags=["demo"])

MAX_UPLOAD_BYTES = 256 * 1024


@router.post("/scan", response_model=DemoScanResponse)
async def scan_alert(
    request: Request,
    db: Annotated[Session, Depends(get_db)],
) -> DemoScanResponse:
    """Unauthenticated demo: rerank framework controls for a JSON alert."""
    body = await request.body()
    if not body:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty alert file",
        )
    if len(body) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Alert file too large (maximum 256 KB)",
        )

    try:
        alert = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON alert file",
        )
    if not isinstance(alert, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Alert JSON must be an object",
        )

    context = _parse_alert(alert)
    if not context.description and not context.rule_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No usable security context found in alert",
        )

    # In-memory only: the demo never writes alerts, incidents, or mappings.
    incident = Incident(
        id=uuid.uuid4(),
        organization_id=uuid.uuid4(),
        title=(context.description or f"Security rule {context.rule_id}")[:255],
        description=context.description,
        severity="MEDIUM",
        status="OPEN",
    )

    controls = db.query(Control).all()
    frameworks = {framework.id: framework for framework in db.query(Framework).all()}
    ranked = suggest_controls(incident, controls, frameworks)
    if not ranked:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="NVIDIA control suggestion service unavailable",
        )

    controls_by_id = {control.id: control for control in controls}
    suggestions: list[DemoControlSuggestion] = []
    for item in ranked:
        control = controls_by_id.get(item.control_id)
        if control is None:
            continue
        framework = frameworks.get(control.framework_id)
        suggestions.append(
            DemoControlSuggestion(
                framework_name=getattr(framework, "name", "") or "",
                framework_version=getattr(framework, "version", "") or "",
                control_code=control.control_code,
                title=control.title,
                description=control.description,
                logit=item.logit,
            )
        )

    if not suggestions:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No framework controls available for analysis",
        )

    # One Bolt call only, and only after reranking produced mapping context.
    analysis = analyze_event(context, suggestions)

    return DemoScanResponse(
        alert=context,
        candidates_evaluated=len(controls),
        model=MODEL,
        suggestions=suggestions,
        analysis=analysis,
        analysis_available=analysis is not None,
        note=(
            "AI-generated relevance ranking — human validation required. "
            "Raw logit is a ranking score, not a compliance probability."
        ),
    )
