import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from typing import Annotated

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from fastapi.testclient import TestClient

from backend.core import security
from backend.core.database import get_db
from backend.core.security import get_current_db_user, get_current_user
from backend.models.user import User

ORG_ID = uuid.uuid4()
LOCAL_USER = User(
    id="user_123",
    email="analyst@example.com",
    organization_id=ORG_ID,
    role="analyst",
)


class FakeDB:
    def get(self, model, pk):
        if model is User and pk == LOCAL_USER.id:
            return LOCAL_USER
        return None


def client_for_payload(payload: dict) -> TestClient:
    app = FastAPI()

    @app.get("/me")
    def me(user: Annotated[User, Depends(get_current_db_user)]):
        return {
            "id": user.id,
            "organization_id": str(user.organization_id),
            "role": user.role,
        }

    app.dependency_overrides[get_current_user] = lambda: payload
    app.dependency_overrides[get_db] = lambda: FakeDB()
    return TestClient(app)


def test_valid_subject_returns_local_user() -> None:
    response = client_for_payload(
        {"sub": LOCAL_USER.id, "email": LOCAL_USER.email}
    ).get("/me")
    assert response.status_code == 200
    assert response.json() == {
        "id": LOCAL_USER.id,
        "organization_id": str(ORG_ID),
        "role": "analyst",
    }


@pytest.mark.parametrize(
    "payload",
    [{}, {"sub": None}, {"sub": ""}, {"sub": "   "}, {"sub": 12345}],
)
def test_missing_or_invalid_subject_is_rejected(payload: dict) -> None:
    response = client_for_payload(payload).get("/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Token is missing a valid subject"


def test_authenticated_identity_without_local_user_is_rejected() -> None:
    response = client_for_payload({"sub": "user_unknown"}).get("/me")
    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Authenticated user is not registered in RiskBridge"
    )


class FakeJWKS:
    def __init__(self, key) -> None:
        self.key = key

    def get_signing_key_from_jwt(self, token: str):
        return SimpleNamespace(key=self.key)


def token_signed_with(key, algorithm: str) -> str:
    claims = {
        "sub": LOCAL_USER.id,
        "exp": datetime.now(UTC) + timedelta(minutes=15),
    }
    return jwt.encode(claims, key, algorithm=algorithm)


def credentials_for(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


def test_get_current_user_accepts_eddsa_token(monkeypatch) -> None:
    private_key = Ed25519PrivateKey.generate()
    monkeypatch.setattr(security, "jwks_client", FakeJWKS(private_key.public_key()))
    payload = security.get_current_user(
        credentials=credentials_for(token_signed_with(private_key, "EdDSA"))
    )
    assert payload["sub"] == LOCAL_USER.id


def test_get_current_user_rejects_rs256_token(monkeypatch) -> None:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(security, "jwks_client", FakeJWKS(private_key.public_key()))
    with pytest.raises(HTTPException) as exc_info:
        security.get_current_user(
            credentials=credentials_for(token_signed_with(private_key, "RS256"))
        )
    assert exc_info.value.status_code == 401
