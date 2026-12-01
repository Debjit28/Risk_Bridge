import uuid
from datetime import UTC, datetime, timedelta

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from backend.api.alerts import router as alerts_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.security_alert import SecurityAlert
from backend.models.user import User

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")

ALERT_ID = "1710000000.123456"
PAYLOAD = {
    "wazuh_alert_id": ALERT_ID,
    "rule_id": "5501",
    "rule_level": 7,
    "rule_description": "SSH brute force attack detected.",
    "agent_id": "001",
    "agent_name": "prod-db-server",
    "timestamp": (datetime.now(UTC) - timedelta(minutes=5)).isoformat(),
    "raw_payload": {"rule": {"level": 7}, "agent": {"name": "prod-db-server"}},
}


class FakeQuery:
    def __init__(self, items: list[SecurityAlert]) -> None:
        self.items = items

    def filter(self, *criteria) -> "FakeQuery":
        items = self.items
        for criterion in criteria:
            field = criterion.left.key
            value = criterion.right.value
            items = [item for item in items if getattr(item, field) == value]
        return FakeQuery(items)

    def all(self) -> list[SecurityAlert]:
        return self.items

    def first(self) -> SecurityAlert | None:
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.items: list[SecurityAlert] = []
        self.pending: list[SecurityAlert] = []

    def add(self, alert: SecurityAlert) -> None:
        if alert.id is None:
            alert.id = uuid.uuid4()
        self.pending.append(alert)

    def commit(self) -> None:
        for alert in self.pending:
            duplicate = any(
                item.organization_id == alert.organization_id
                and item.wazuh_alert_id == alert.wazuh_alert_id
                for item in self.items
            )
            if duplicate:
                raise IntegrityError("INSERT", {}, Exception("duplicate key"))
        self.items.extend(self.pending)
        self.pending.clear()

    def rollback(self) -> None:
        self.pending.clear()

    def refresh(self, alert: SecurityAlert) -> None:
        pass

    def query(self, model):
        assert model is SecurityAlert
        return FakeQuery(self.items)


def make_client(user: User, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(alerts_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def make_alert(org_id: uuid.UUID, wazuh_alert_id: str = ALERT_ID) -> SecurityAlert:
    return SecurityAlert(
        id=uuid.uuid4(),
        organization_id=org_id,
        wazuh_alert_id=wazuh_alert_id,
        rule_id="5501",
        rule_level=7,
        rule_description="Existing alert.",
        timestamp=datetime.now(UTC),
        raw_payload={"source": "test"},
    )


def test_user_a_ingests_alert_into_own_organization() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    response = client.post("/alerts", json=PAYLOAD)
    assert response.status_code == 201
    assert response.json()["organization_id"] == str(ORG_A)
    assert response.json()["raw_payload"] == PAYLOAD["raw_payload"]
    assert len(db.items) == 1
    assert db.items[0].organization_id == ORG_A


def test_client_cannot_choose_organization_id() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    response = client.post("/alerts", json={**PAYLOAD, "organization_id": str(ORG_B)})
    assert response.status_code == 201
    assert response.json()["organization_id"] == str(ORG_A)
    assert db.items[0].organization_id == ORG_A


def test_duplicate_wazuh_alert_id_in_same_organization_returns_conflict() -> None:
    db = FakeDB()
    client = make_client(USER_A, db)
    assert client.post("/alerts", json=PAYLOAD).status_code == 201
    response = client.post("/alerts", json=PAYLOAD)
    assert response.status_code == 409
    assert response.json()["detail"] == (
        "Alert with this wazuh_alert_id already exists for this organization"
    )
    assert len(db.items) == 1


def test_same_wazuh_alert_id_allowed_in_different_organization() -> None:
    db = FakeDB()
    db.items.append(make_alert(ORG_A))
    client = make_client(USER_B, db)
    response = client.post("/alerts", json=PAYLOAD)
    assert response.status_code == 201
    assert response.json()["organization_id"] == str(ORG_B)
    assert len(db.items) == 2


def test_list_returns_only_own_organization_alerts() -> None:
    db = FakeDB()
    alert_a = make_alert(ORG_A, "org-a-alert")
    db.items.append(alert_a)
    db.items.append(make_alert(ORG_B, "org-b-alert"))
    client = make_client(USER_A, db)
    response = client.get("/alerts")
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [str(alert_a.id)]


def test_user_a_cannot_get_another_organizations_alert() -> None:
    db = FakeDB()
    alert_b = make_alert(ORG_B)
    db.items.append(alert_b)
    client = make_client(USER_A, db)
    response = client.get(f"/alerts/{alert_b.id}")
    assert response.status_code == 404
    assert response.json()["detail"] == "Alert not found"


def test_unknown_alert_returns_404() -> None:
    client = make_client(USER_A, FakeDB())
    response = client.get(f"/alerts/{uuid.uuid4()}")
    assert response.status_code == 404
