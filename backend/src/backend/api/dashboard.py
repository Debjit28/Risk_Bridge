from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.analysis_scan import AnalysisScan
from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.risk import Risk
from backend.models.security_alert import SecurityAlert
from backend.models.user import User
from backend.schemas.dashboard import (
    DashboardMetricsResponse,
    RecentAlertItem,
    RecentScanItem,
    RiskCounts,
    RiskDistributionItem,
    RiskMatrixItem,
    SecurityCounts,
    TopRiskItem,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

LEVELS = ("LOW", "MEDIUM", "HIGH", "CRITICAL")
ACTIVE_EXCLUDES = ("RESOLVED",)


@router.get("/metrics", response_model=DashboardMetricsResponse)
def metrics(
    current_user: Annotated[User, Depends(get_current_db_user)],
    db: Annotated[Session, Depends(get_db)],
) -> DashboardMetricsResponse:
    """Real tenant-scoped dashboard data. No NVIDIA calls, no fake metrics."""
    organization_id = current_user.organization_id

    risks = db.query(Risk).filter(Risk.organization_id == organization_id).all()
    incidents = (
        db.query(Incident).filter(Incident.organization_id == organization_id).all()
    )
    alerts = (
        db.query(SecurityAlert)
        .filter(SecurityAlert.organization_id == organization_id)
        .all()
    )

    level_counts = {
        level: sum(1 for risk in risks if risk.risk_level == level) for level in LEVELS
    }
    incidents_by_id = {incident.id: incident for incident in incidents}

    active_assessed: list[Risk] = []
    for risk in risks:
        incident = incidents_by_id.get(risk.incident_id) if risk.incident_id else None
        if incident is not None and incident.status not in ACTIVE_EXCLUDES:
            active_assessed.append(risk)

    active_level_counts = {
        level: sum(1 for risk in active_assessed if risk.risk_level == level)
        for level in LEVELS
    }

    active_incidents = [
        incident for incident in incidents if incident.status not in ACTIVE_EXCLUDES
    ]
    resolved_incidents = [
        incident for incident in incidents if incident.status == "RESOLVED"
    ]
    open_alerts = [
        alert
        for alert in alerts
        if alert.status not in ("CONVERTED", "DISMISSED")
    ]

    frameworks = db.query(Framework).all()
    framework_names = {framework.id: framework.name for framework in frameworks}
    controls = db.query(Control).all()
    nist_count = sum(
        1
        for control in controls
        if framework_names.get(control.framework_id) == "NIST CSF"
    )
    iso_count = sum(
        1
        for control in controls
        if framework_names.get(control.framework_id) == "ISO/IEC 27001"
    )

    sorted_risks = sorted(risks, key=lambda risk: risk.risk_score, reverse=True)
    recent_alerts = sorted(alerts, key=lambda alert: alert.timestamp, reverse=True)[:5]
    scans = (
        db.query(AnalysisScan)
        .filter(
            AnalysisScan.organization_id == organization_id,
            AnalysisScan.initiated_by_user_id == current_user.id,
        )
        .order_by(AnalysisScan.created_at.desc())
        .limit(5)
        .all()
    )
    recent_scans: list[RecentScanItem] = []
    for scan in scans:
        alert = (
            db.query(SecurityAlert)
            .filter(
                SecurityAlert.id == scan.security_alert_id,
                SecurityAlert.organization_id == organization_id,
            )
            .first()
            if scan.security_alert_id
            else None
        )
        recent_scans.append(
            RecentScanItem(
                id=scan.id,
                description=alert.rule_description
                if alert
                else "Alert no longer available",
                status=scan.status,
                suggestions=len(scan.top_suggestions or []),
                created_at=scan.created_at,
            )
        )

    return DashboardMetricsResponse(
        risks=RiskCounts(
            total=len(risks),
            open=sum(1 for risk in risks if risk.status != "CLOSED"),
            low=level_counts["LOW"],
            medium=level_counts["MEDIUM"],
            high=level_counts["HIGH"],
            critical=level_counts["CRITICAL"],
            active_critical=active_level_counts["CRITICAL"],
        ),
        security=SecurityCounts(
            alerts=len(alerts),
            incidents=len(incidents),
            active_incidents=len(active_incidents),
            resolved_incidents=len(resolved_incidents),
            open_alerts=len(open_alerts),
        ),
        framework_catalog={
            "nist": nist_count,
            "iso": iso_count,
            "total": len(controls),
        },
        risk_distribution=[
            RiskDistributionItem(level=level, count=active_level_counts[level])
            for level in LEVELS
        ],
        risk_matrix=[
            RiskMatrixItem(
                id=risk.id,
                title=risk.title,
                likelihood=risk.likelihood,
                impact=risk.impact,
                risk_score=risk.risk_score,
                risk_level=risk.risk_level,
                incident_id=risk.incident_id,
                incident_title=(
                    incidents_by_id[risk.incident_id].title
                    if risk.incident_id and risk.incident_id in incidents_by_id
                    else None
                ),
                incident_status=(
                    incidents_by_id[risk.incident_id].status
                    if risk.incident_id and risk.incident_id in incidents_by_id
                    else None
                ),
            )
            for risk in active_assessed
        ],
        top_risks=[
            TopRiskItem(
                id=risk.id,
                title=risk.title,
                risk_score=risk.risk_score,
                risk_level=risk.risk_level,
            )
            for risk in sorted_risks[:5]
        ],
        recent_activity=[
            RecentAlertItem(
                id=alert.id,
                description=alert.rule_description,
                rule_id=alert.rule_id,
                rule_level=alert.rule_level,
                status=alert.status,
                timestamp=alert.timestamp,
            )
            for alert in recent_alerts
        ],
        recent_scans=recent_scans,
    )
