import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api.auth import router as auth_router
from backend.core.database import get_db
from backend.core.security import get_current_user
from backend.models.organisation import Organization
from backend.models.user import User

SUB = "user_demo_001"
EMAIL = "demo@riskbridge.local"


class FakeQuery:
    def __init__(self, items: list) -> None:
        self.items = items

    def filter(self, *criteria) -> "FakeQuery":
        items = self.items
        for criterion in criteria:
            field = criterion.left.key
            value = criterion.right.value
            items = [item for item in items if getattr(item, field) == value]
        return FakeQuery(items)

    def first(self):
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.users: list[User] = []
        self.organizations: list[Organization] = []

    def add(self, obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if isinstance(obj, User):
            self.users.append(obj)
        elif isinstance(obj, Organization):
            self.organizations.append(obj)

    def flush(self) -> None:
        pass

    def commit(self) -> None:
        pass

    def refresh(self, obj) -> None:
        pass

    def query(self, model):
        if model is User:
            return FakeQuery(self.users)
        assert model is Organization
        return FakeQuery(self.organizations)


def make_client(claims: dict, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(auth_router)
    app.dependency_overrides[get_current_user] = lambda: claims
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def test_valid_identity_provisions_user_and_organization() -> None:
    db = FakeDB()
    response = make_client({"sub": SUB, "email": EMAIL}, db).post("/auth/provision")
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == SUB
    assert body["email"] == EMAIL
    assert body["role"] == "analyst"
    assert len(db.organizations) == 1
    assert len(db.users) == 1
    assert db.users[0].organization_id == db.organizations[0].id


def test_repeated_provisioning_is_idempotent() -> None:
    db = FakeDB()
    client = make_client({"sub": SUB, "email": EMAIL}, db)
    first = client.post("/auth/provision")
    second = client.post("/auth/provision")
    assert first.status_code == second.status_code == 200
    assert first.json()["id"] == second.json()["id"] == SUB
    assert len(db.organizations) == 1
    assert len(db.users) == 1


def test_existing_user_does_not_create_another_organization() -> None:
    db = FakeDB()
    org = Organization(id=uuid.uuid4(), name="Existing Org")
    db.organizations.append(org)
    db.users.append(
        User(
            id=SUB,
            email=EMAIL,
            organization_id=org.id,
            role="analyst",
        )
    )
    response = make_client({"sub": SUB, "email": EMAIL}, db).post("/auth/provision")
    assert response.status_code == 200
    assert len(db.organizations) == 1
    assert len(db.users) == 1
    assert response.json()["organization_id"] == str(org.id)


def test_missing_or_invalid_sub_is_rejected() -> None:
    for claims in [{}, {"sub": "", "email": EMAIL}, {"sub": 123, "email": EMAIL}]:
        db = FakeDB()
        response = make_client(claims, db).post("/auth/provision")
        assert response.status_code == 401
        assert db.users == [] and db.organizations == []


def test_missing_or_invalid_email_is_rejected() -> None:
    for claims in [
        {"sub": SUB},
        {"sub": SUB, "email": ""},
        {"sub": SUB, "email": "not-an-email"},
        {"sub": SUB, "email": 123},
    ]:
        db = FakeDB()
        response = make_client(claims, db).post("/auth/provision")
        assert response.status_code == 401
        assert db.users == [] and db.organizations == []


def test_request_body_cannot_choose_tenant_or_role() -> None:
    db = FakeDB()
    forged_org = uuid.uuid4()
    response = make_client({"sub": SUB, "email": EMAIL}, db).post(
        "/auth/provision",
        json={
            "id": "attacker",
            "email": "attacker@example.com",
            "organization_id": str(forged_org),
            "role": "admin",
            "user_id": "attacker",
        },
    )
    assert response.status_code == 200
    assert response.json()["id"] == SUB
    assert response.json()["email"] == EMAIL
    assert response.json()["role"] == "analyst"
    assert db.users[0].organization_id != forged_org
