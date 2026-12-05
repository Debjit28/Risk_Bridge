import uuid

from pydantic import BaseModel, ConfigDict


class ProvisionedUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    organization_id: uuid.UUID
    role: str
