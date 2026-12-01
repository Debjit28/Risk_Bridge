import uuid

from pydantic import BaseModel, ConfigDict


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    alert_id: uuid.UUID | None
    title: str
    description: str
    severity: str
    status: str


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
