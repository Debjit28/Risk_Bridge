import uuid
from datetime import UTC, datetime

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api.alerts import router as alerts_router
from backend.api.incidents import router as incidents_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.incident import Incident
from backend.models.security_alert import SecurityAlert
from backend.models.user import User

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")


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

    def all(self) -> list:
        return self.items

    def first(self):
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.alerts: list[SecurityAlert] = []
        self.incidents: list[Incident] = []

    def add(self, obj) -> None:
        if obj.id is None:
            obj.id = uuid.uuid4()
        if isinstance(obj, Incident):
            self.incidents.append(obj)
        elif isinstance(obj, SecurityAlert):
            self.alerts.append(obj)

    def commit(self) -> None:
        pass

    def refresh(self, obj) -> None:
        pass

    def query(self, model):
        if model is SecurityAlert:
            return FakeQuery(self.alerts)
        assert model is Incident
        return FakeQuery(self.incidents)


def make_client(user: User, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(alerts_router)
    app.include_router(incidents_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def make_alert(org_id: uuid.UUID, wazuh_id: str = "alert-1") -> SecurityAlert:
    return SecurityAlert(
        id=uuid.uuid4(),
        organization_id=org_id,
        wazuh_alert_id=wazuh_id,
        rule_id="5501",
        rule_level=7,
        rule_description="SSH brute force attack detected.",
        timestamp=datetime.now(UTC),
        status="UNREVIEWED",
    )


def make_incident(org_id: uuid.UUID, alert_id: uuid.UUID | None = None) -> Incident:
    return Incident(
        id=uuid.uuid4(),
        organization_id=org_id,
        alert_id=alert_id,
        title="Existing incident",
        description="Existing description.",
        severity="MEDIUM",
        status="OPEN",
    )


def test_org_a_converts_its_own_alert() -> None:
    db = FakeDB()
    alert = make_alert(ORG_A)
    db.alerts.append(alert)
    client = make_client(USER_A, db)
    response = client.post(f"/alerts/{alert.id}/convert")
    assert response.status_code == 201
    body = response.json()
    assert body["organization_id"] == str(ORG_A)
    assert body["alert_id"] == str(alert.id)
    assert alert.status == "CONVERTED"
    assert len(db.incidents) == 1


def test_same_alert_cannot_be_converted_twice() -> None:
    db = FakeDB()
    alert = make_alert(ORG_A)
    db.alerts.append(alert)
    client = make_client(USER_A, db)
    assert client.post(f"/alerts/{alert.id}/convert").status_code == 201
    response = client.post(f"/alerts/{alert.id}/convert")
    assert response.status_code == 409
    assert response.json()["detail"] == "Alert has already been converted"
    assert len(db.incidents) == 1


def test_org_a_cannot_convert_org_b_alert() -> None:
    db = FakeDB()
    alert_b = make_alert(ORG_B)
    db.alerts.append(alert_b)
    client = make_client(USER_A, db)
    response = client.post(f"/alerts/{alert_b.id}/convert")
    assert response.status_code == 404
    assert db.incidents == []
    assert alert_b.status == "UNREVIEWED"


def test_unknown_alert_conversion_returns_404() -> None:
    client = make_client(USER_A, FakeDB())
    response = client.post(f"/alerts/{uuid.uuid4()}/convert")
    assert response.status_code == 404


def test_list_incidents_returns_only_own_organization() -> None:
    db = FakeDB()
    incident_a = make_incident(ORG_A)
    db.incidents.append(incident_a)
    db.incidents.append(make_incident(ORG_B))
    client = make_client(USER_A, db)
    response = client.get("/incidents")
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [str(incident_a.id)]


def test_org_a_cannot_get_org_b_incident() -> None:
    db = FakeDB()
    incident_b = make_incident(ORG_B)
    db.incidents.append(incident_b)
    client = make_client(USER_A, db)
    response = client.get(f"/incidents/{incident_b.id}")
    assert response.status_code == 404
    assert response.json()["detail"] == "Incident not found"


def test_owner_can_get_own_incident() -> None:
    db = FakeDB()
    incident_a = make_incident(ORG_A)
    db.incidents.append(incident_a)
    client = make_client(USER_A, db)
    response = client.get(f"/incidents/{incident_a.id}")
    assert response.status_code == 200
    assert response.json()["organization_id"] == str(ORG_A)
