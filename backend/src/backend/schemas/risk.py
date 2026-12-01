import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class RiskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    likelihood: int = Field(ge=1, le=5)
    impact: int = Field(ge=1, le=5)
    risk_score: int = Field(ge=1, le=25)
    risk_level: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class RiskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, min_length=1)
    likelihood: int | None = Field(default=None, ge=1, le=5)
    impact: int | None = Field(default=None, ge=1, le=5)
    risk_score: int | None = Field(default=None, ge=1, le=25)
    risk_level: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] | None = None


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    title: str
    description: str
    likelihood: int
    impact: int
    risk_score: int
    risk_level: str
