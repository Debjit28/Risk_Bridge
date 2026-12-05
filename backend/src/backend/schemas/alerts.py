import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class AlertCreate(BaseModel):
    wazuh_alert_id: str = Field(min_length=1, max_length=255)
    rule_id: str = Field(min_length=1, max_length=50)
    rule_level: int = Field(ge=1, le=15)
    rule_description: str = Field(min_length=1, max_length=500)
    agent_id: str | None = Field(default=None, max_length=50)
    agent_name: str | None = Field(default=None, max_length=255)
    timestamp: datetime
    raw_payload: dict[str, Any] | None = None


class AlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    wazuh_alert_id: str
    rule_id: str
    rule_level: int
    rule_description: str
    agent_id: str | None
    agent_name: str | None
    timestamp: datetime
    status: str | None = None
    raw_payload: dict[str, Any] | None
