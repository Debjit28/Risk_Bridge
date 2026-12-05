import json
import uuid
from contextlib import suppress
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.analysis_scan import AnalysisScan
from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.security_alert import SecurityAlert
from backend.models.user import User
from backend.schemas.analysis import AnalysisScanResponse
from backend.schemas.demo import (
    AlertContext,
    BoltAnalysis,
    DemoControlSuggestion,
    RecommendedActions,
)
from backend.services.alert_normalization import (
    event_timestamp,
    parse_alert,
    usable_context,
)
from backend.services.control_matching import MODEL as RERANK_MODEL
from backend.services.control_matching import suggest_controls
from backend.services.insights import MODEL as ANALYSIS_MODEL
from backend.services.insights import analyze_event

router = APIRouter(prefix="/analysis", tags=["analysis"])

MAX_UPLOAD_BYTES = 256 * 1024
NOTE = (
    "AI-generated relevance ranking — human validation required. "
    "Raw logit is a ranking score, not a compliance probability."
)


def _scope_filter(query, model, user: User):
    return query.filter(
        model.organization_id == user.organization_id,
        model.initiated_by_user_id == user.id,
    )


def _find_or_create_alert(
    db: Session,
    user: User,
    context: AlertContext,
    payload: dict,
) -> SecurityAlert:
    wazuh_id = context.wazuh_alert_id or f"generated-{uuid.uuid4()}"
    existing = (
        db.query(SecurityAlert)
        .filter(
            SecurityAlert.organization_id == user.organization_id,
            SecurityAlert.wazuh_alert_id == wazuh_id,
        )
        .first()
    )
    if existing is not None:
        return existing

    alert = SecurityAlert(
        organization_id=user.organization_id,
        wazuh_alert_id=wazuh_id,
        rule_id=context.rule_id or "UNKNOWN",
        rule_level=context.rule_level if context.rule_level is not None else 0,
        rule_description=context.description or f"Rule {context.rule_id or 'unknown'}",
        agent_id=context.agent_id,
        agent_name=context.agent_name,
        raw_payload=payload,
        timestamp=event_timestamp(context.timestamp),
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


def _to_response(scan: AnalysisScan, db: Session) -> AnalysisScanResponse:
    alert = (
        db.query(SecurityAlert)
        .filter(
            SecurityAlert.id == scan.security_alert_id,
            SecurityAlert.organization_id == scan.organization_id,
        )
        .first()
        if scan.security_alert_id
        else None
    )
    context = AlertContext(
        wazuh_alert_id=alert.wazuh_alert_id if alert else None,
        description=alert.rule_description if alert else "",
        rule_id=alert.rule_id if alert else None,
        rule_level=alert.rule_level if alert else None,
        agent_id=alert.agent_id if alert else None,
        agent_name=alert.agent_name if alert else None,
        timestamp=alert.timestamp.isoformat() if alert else None,
        event_details=scan.event_details or {},
    )

    suggestions: list[DemoControlSuggestion] = []
    for item in scan.top_suggestions or []:
        with suppress(ValueError, TypeError):
            suggestions.append(DemoControlSuggestion.model_validate(item))

    analysis: BoltAnalysis | None = None
    if scan.analysis_available:
        analysis = BoltAnalysis(
            business_summary=scan.business_summary or "",
            observed_facts=scan.observed_facts or [],
            potential_business_impact=scan.potential_business_impact or [],
            recommended_actions=RecommendedActions.model_validate(
                scan.recommended_actions or {}
            ),
        )

    return AnalysisScanResponse(
        id=scan.id,
        organization_id=scan.organization_id,
        initiated_by_user_id=scan.initiated_by_user_id,
        status=scan.status,
        security_alert_id=scan.security_alert_id,
        incident_id=scan.incident_id,
        alert=context,
        candidates_evaluated=scan.candidates_evaluated,
        rerank_model=scan.rerank_model,
        analysis_model=scan.analysis_model,
        analysis_available=scan.analysis_available,
        suggestions=suggestions,
        analysis=analysis,
        note=NOTE,
        created_at=scan.created_at,
    )


@router.post("/scans", response_model=AnalysisScanResponse)
async def scan_and_persist(
    request: Request,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> AnalysisScanResponse:
    """Authenticated, persisted one-button Wazuh analysis."""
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
        payload = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON alert file",
        )
    if not isinstance(payload, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Alert JSON must be an object",
        )

    context = parse_alert(payload)
    if not usable_context(context):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No usable security context found in alert",
        )

    # Evidence is committed before any external AI call, so NVIDIA failure
    # cannot destroy the uploaded alert.
    alert = _find_or_create_alert(db, current_user, context, payload)

    controls = db.query(Control).all()
    frameworks = {framework.id: framework for framework in db.query(Framework).all()}
    incident_context = Incident(
        id=uuid.uuid4(),
        organization_id=current_user.organization_id,
        title=(context.description or f"Rule {context.rule_id}")[:255],
        description=context.description,
        severity="MEDIUM",
        status="OPEN",
    )

    ranked = suggest_controls(incident_context, controls, frameworks)
    suggestions: list[DemoControlSuggestion] = []
    controls_by_id = {control.id: control for control in controls}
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
        _persist_scan(
            db,
            current_user,
            alert,
            context,
            len(controls),
            "FAILED",
            None,
            False,
            [],
            None,
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="NVIDIA control suggestion service unavailable",
        )

    analysis = analyze_event(context, suggestions)
    status_value = "COMPLETED" if analysis is not None else "PARTIAL"
    scan = _persist_scan(
        db,
        current_user,
        alert,
        context,
        len(controls),
        status_value,
        ANALYSIS_MODEL,
        analysis is not None,
        [item.model_dump() for item in suggestions],
        analysis,
    )
    return _to_response(scan, db)


def _persist_scan(
    db: Session,
    user: User,
    alert: SecurityAlert,
    context: AlertContext,
    candidates: int,
    status_value: str,
    analysis_model: str | None,
    analysis_available: bool,
    suggestions: list[dict],
    analysis: BoltAnalysis | None,
) -> AnalysisScan:
    scan = AnalysisScan(
        organization_id=user.organization_id,
        initiated_by_user_id=user.id,
        status=status_value,
        security_alert_id=alert.id,
        incident_id=None,
        event_details=context.event_details,
        candidates_evaluated=candidates,
        rerank_model=RERANK_MODEL,
        analysis_model=analysis_model,
        analysis_available=analysis_available,
        top_suggestions=suggestions,
        business_summary=analysis.business_summary if analysis else None,
        observed_facts=analysis.observed_facts if analysis else None,
        potential_business_impact=analysis.potential_business_impact if analysis else None,
        recommended_actions=analysis.recommended_actions.model_dump() if analysis else None,
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)
    return scan


@router.get("/scans", response_model=list[AnalysisScanResponse])
def list_scans(
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[AnalysisScanResponse]:
    scans = (
        _scope_filter(db.query(AnalysisScan), AnalysisScan, current_user)
        .order_by(AnalysisScan.created_at.desc())
        .limit(50)
        .all()
    )
    return [_to_response(scan, db) for scan in scans]


@router.get("/scans/{scan_id}", response_model=AnalysisScanResponse)
def get_scan(
    scan_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> AnalysisScanResponse:
    scan = (
        _scope_filter(db.query(AnalysisScan), AnalysisScan, current_user)
        .filter(AnalysisScan.id == scan_id)
        .first()
    )
    if scan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found",
        )
    return _to_response(scan, db)
