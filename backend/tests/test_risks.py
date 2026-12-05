import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api.risks import router as risks_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.risk import Risk
from backend.models.user import User

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")

PAYLOAD = {
    "title": "Weak access controls",
    "description": "Admin panel reachable without MFA.",
    "likelihood": 2,
    "impact": 3,
}


class FakeQuery:
    def __init__(self, items: list[Risk]) -> None:
        self.items = items

    def filter(self, *criteria) -> "FakeQuery":
        items = self.items
        for criterion in criteria:
            field = criterion.left.key
            value = criterion.right.value
            items = [item for item in items if getattr(item, field) == value]
        return FakeQuery(items)

    def all(self) -> list[Risk]:
        return self.items

    def first(self) -> Risk | None:
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.items: list[Risk] = []

    def add(self, risk: Risk) -> None:
        if risk.id is None:
            risk.id = uuid.uuid4()
        self.items.append(risk)

    def commit(self) -> None:
        pass

    def refresh(self, risk: Risk) -> None:
        pass

    def delete(self, risk: Risk) -> None:
        self.items.remove(risk)

    def query(self, model):
        assert model is Risk
        return FakeQuery(self.items)


def make_client(user: User, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(risks_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def make_risk(org_id: uuid.UUID, title: str = "Existing risk") -> Risk:
    return Risk(
        id=uuid.uuid4(),
        organization_id=org_id,
        title=title,
        description="Existing risk description.",
        category="OPERATIONAL",
        likelihood=2,
        impact=3,
        risk_score=6,
        risk_level="MEDIUM",
    )


def test_user_a_creates_risk_for_organization_a() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    response = client.post("/risks", json=PAYLOAD)
    assert response.status_code == 201
    assert response.json()["organization_id"] == str(ORG_A)
    assert response.json()["risk_score"] == 6
    assert response.json()["risk_level"] == "MEDIUM"
    assert len(db.items) == 1
    assert db.items[0].organization_id == ORG_A


def test_client_cannot_choose_organization_id() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    response = client.post("/risks", json={**PAYLOAD, "organization_id": str(ORG_B)})
    assert response.status_code == 201
    assert response.json()["organization_id"] == str(ORG_A)
    assert db.items[0].organization_id == ORG_A


def test_list_returns_only_own_organization_risks() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A, "Org A risk")
    db.items.append(risk_a)
    db.items.append(make_risk(ORG_B, "Org B risk"))
    client = make_client(USER_A, db)
    response = client.get("/risks")
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [str(risk_a.id)]


def test_cannot_get_another_organizations_risk() -> None:
    db = FakeDB()
    risk_b = make_risk(ORG_B)
    db.items.append(risk_b)
    client = make_client(USER_A, db)
    response = client.get(f"/risks/{risk_b.id}")
    assert response.status_code == 404
    assert response.json()["detail"] == "Risk not found"


def test_unknown_risk_returns_404() -> None:
    client = make_client(USER_A, FakeDB())
    response = client.get(f"/risks/{uuid.uuid4()}")
    assert response.status_code == 404


def test_owner_can_get_own_risk() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.get(f"/risks/{risk_a.id}")
    assert response.status_code == 200
    assert response.json()["id"] == str(risk_a.id)
    assert response.json()["organization_id"] == str(ORG_A)


def test_user_a_can_update_own_risk() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.patch(
        f"/risks/{risk_a.id}",
        json={"title": "Updated title"},
    )
    assert response.status_code == 200
    assert response.json()["title"] == "Updated title"
    assert response.json()["risk_score"] == 6
    assert response.json()["risk_level"] == "MEDIUM"
    assert risk_a.title == "Updated title"
    assert risk_a.risk_score == 6


def test_user_a_cannot_update_another_organizations_risk() -> None:
    db = FakeDB()
    risk_b = make_risk(ORG_B, "Org B risk")
    db.items.append(risk_b)
    client = make_client(USER_A, db)
    response = client.patch(f"/risks/{risk_b.id}", json={"title": "Hacked"})
    assert response.status_code == 404
    assert risk_b.title == "Org B risk"


def test_unknown_risk_update_returns_404() -> None:
    client = make_client(USER_A, FakeDB())
    response = client.patch(f"/risks/{uuid.uuid4()}", json={"title": "New title"})
    assert response.status_code == 404


def test_update_rejects_invalid_field_values() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.patch(f"/risks/{risk_a.id}", json={"likelihood": 9})
    assert response.status_code == 422


def test_user_a_can_delete_own_risk() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.delete(f"/risks/{risk_a.id}")
    assert response.status_code == 204
    assert response.content == b""
    assert db.items == []
    assert client.get(f"/risks/{risk_a.id}").status_code == 404


def test_user_a_cannot_delete_another_organizations_risk() -> None:
    db = FakeDB()
    risk_b = make_risk(ORG_B)
    db.items.append(risk_b)
    client = make_client(USER_A, db)
    response = client.delete(f"/risks/{risk_b.id}")
    assert response.status_code == 404
    assert db.items == [risk_b]


def test_unknown_risk_delete_returns_404() -> None:
    client = make_client(USER_A, FakeDB())
    response = client.delete(f"/risks/{uuid.uuid4()}")
    assert response.status_code == 404


def test_client_cannot_override_calculated_fields_on_create() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    response = client.post(
        "/risks",
        json={
            **PAYLOAD,
            "risk_score": 25,
            "risk_level": "CRITICAL",
        },
    )
    assert response.status_code == 201
    assert response.json()["risk_score"] == 6
    assert response.json()["risk_level"] == "MEDIUM"
    assert db.items[0].risk_score == 6
    assert db.items[0].risk_level == "MEDIUM"


def test_client_cannot_override_calculated_fields_on_update() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.patch(
        f"/risks/{risk_a.id}",
        json={"risk_score": 25, "risk_level": "CRITICAL"},
    )
    assert response.status_code == 200
    assert response.json()["risk_score"] == 6
    assert response.json()["risk_level"] == "MEDIUM"
    assert risk_a.risk_score == 6
    assert risk_a.risk_level == "MEDIUM"


def test_update_recalculates_score_and_level() -> None:
    db = FakeDB()
    risk_a = make_risk(ORG_A)
    db.items.append(risk_a)
    client = make_client(USER_A, db)
    response = client.patch(
        f"/risks/{risk_a.id}",
        json={"likelihood": 5, "impact": 5},
    )
    assert response.status_code == 200
    assert response.json()["risk_score"] == 25
    assert response.json()["risk_level"] == "CRITICAL"
    assert risk_a.risk_score == 25
    assert risk_a.risk_level == "CRITICAL"


def test_create_rejects_out_of_range_assessments() -> None:
    client = make_client(USER_A, FakeDB())
    assert client.post("/risks", json={**PAYLOAD, "likelihood": 0}).status_code == 422
    assert client.post("/risks", json={**PAYLOAD, "impact": 6}).status_code == 422
