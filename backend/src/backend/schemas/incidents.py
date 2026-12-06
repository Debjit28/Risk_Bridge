import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    alert_id: uuid.UUID | None
    title: str
    description: str
    severity: str
    status: str
    assigned_to: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    resolved_at: datetime | None = None
    resolution_note: str | None = None
    resolution_category: str | None = None
    resolved_by: str | None = None


class IncidentResolve(BaseModel):
    model_config = ConfigDict(extra="forbid")

    resolution_category: Literal[
        "Remediated", "False Positive", "Accepted Risk", "Other"
    ]
    resolution_note: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class SuggestedControlResponse(BaseModel):
    id: uuid.UUID
    control_id: uuid.UUID
    framework: str
    control_code: str
    title: str
    logit: float


class ControlMappingResponse(BaseModel):
    id: uuid.UUID
    status: str
    framework_name: str
    framework_version: str
    control_code: str
    control_title: str
    control_description: str
