import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from backend.schemas.demo import AlertContext, BoltAnalysis, DemoControlSuggestion


class AnalysisScanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    initiated_by_user_id: str
    status: str
    security_alert_id: uuid.UUID | None
    incident_id: uuid.UUID | None
    alert: AlertContext
    candidates_evaluated: int
    rerank_model: str
    analysis_model: str | None
    analysis_available: bool
    suggestions: list[DemoControlSuggestion]
    analysis: BoltAnalysis | None
    note: str
    created_at: datetime
