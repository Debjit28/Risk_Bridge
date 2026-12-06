import uuid
from datetime import datetime

from pydantic import BaseModel


class RiskCounts(BaseModel):
    total: int
    open: int
    low: int
    medium: int
    high: int
    critical: int
    active_critical: int = 0


class SecurityCounts(BaseModel):
    alerts: int
    incidents: int
    active_incidents: int = 0
    resolved_incidents: int = 0
    open_alerts: int = 0


class FrameworkCounts(BaseModel):
    nist: int
    iso: int
    total: int


class RiskDistributionItem(BaseModel):
    level: str
    count: int


class RiskMatrixItem(BaseModel):
    id: uuid.UUID
    title: str
    likelihood: int
    impact: int
    risk_score: int
    risk_level: str
    incident_id: uuid.UUID | None = None
    incident_title: str | None = None
    incident_status: str | None = None


class TopRiskItem(BaseModel):
    id: uuid.UUID
    title: str
    risk_score: int
    risk_level: str


class RecentAlertItem(BaseModel):
    id: uuid.UUID
    description: str
    rule_id: str
    rule_level: int
    status: str
    timestamp: datetime


class RecentScanItem(BaseModel):
    id: uuid.UUID
    description: str
    status: str
    suggestions: int
    created_at: datetime


class DashboardMetricsResponse(BaseModel):
    risks: RiskCounts
    security: SecurityCounts
    framework_catalog: FrameworkCounts
    risk_distribution: list[RiskDistributionItem]
    risk_matrix: list[RiskMatrixItem]
    top_risks: list[TopRiskItem]
    recent_activity: list[RecentAlertItem]
    recent_scans: list[RecentScanItem]
