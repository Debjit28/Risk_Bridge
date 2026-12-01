import uuid

from pydantic import BaseModel, ConfigDict


class FrameworkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    version: str
    description: str | None


class ControlResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    control_code: str
    category: str
    title: str
    description: str
