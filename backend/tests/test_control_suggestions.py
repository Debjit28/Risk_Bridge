import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

import backend.api.incidents as incidents_api
from backend.api.incidents import router as incidents_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.control import Control
from backend.models.control_mapping import ControlMapping
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.user import User
from backend.services.control_matching import ControlSuggestion

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
NIST_ID = uuid.uuid4()
FRAMEWORK = Framework(id=NIST_ID, name="NIST CSF", version="2.0")
CONTROLS = [
    Control(
        id=uuid.uuid4(),
        framework_id=NIST_ID,
        control_code=f"DE.CM-0{index}",
        category="DETECT",
        title=f"Control title {index}",
        description=f"Control description {index}",
    )
    for index in range(3)
]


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
        self.incidents: list[Incident] = []
        self.controls: list[Control] = list(CONTROLS)
        self.frameworks: list[Framework] = [FRAMEWORK]
        self.mappings: list[ControlMapping] = []

    def add(self, obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if isinstance(obj, ControlMapping):
            self.mappings.append(obj)

    def commit(self) -> None:
        pass

    def refresh(self, obj) -> None:
        pass

    def query(self, model):
        if model is Incident:
            return FakeQuery(self.incidents)
        if model is Control:
            return FakeQuery(self.controls)
        if model is Framework:
            return FakeQuery(self.frameworks)
        assert model is ControlMapping
        return FakeQuery(self.mappings)


def make_client(db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(incidents_router)
    app.dependency_overrides[get_current_db_user] = lambda: USER_A
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def make_incident(org_id: uuid.UUID) -> Incident:
    return Incident(
        id=uuid.uuid4(),
        organization_id=org_id,
        alert_id=None,
        title="SSH brute force",
        description="Failed SSH logins.",
        severity="HIGH",
        status="OPEN",
    )


def make_mapping(
    org_id: uuid.UUID, incident_id: uuid.UUID, control_id: uuid.UUID
) -> ControlMapping:
    return ControlMapping(
        id=uuid.uuid4(),
        organization_id=org_id,
        incident_id=incident_id,
        control_id=control_id,
        status="SUGGESTED",
        validated_by=None,
        ai_confidence_score=None,
        ai_explanation=None,
        ai_remediation=None,
    )


def fake_suggestions() -> list[ControlSuggestion]:
    return [
        ControlSuggestion(
            control_id=CONTROLS[0].id,
            framework="NIST CSF 2.0",
            control_code=CONTROLS[0].control_code,
            title=CONTROLS[0].title,
            logit=-2.93,
        ),
        ControlSuggestion(
            control_id=CONTROLS[1].id,
            framework="NIST CSF 2.0",
            control_code=CONTROLS[1].control_code,
            title=CONTROLS[1].title,
            logit=-2.96,
        ),
    ]


def test_suggest_controls_creates_suggested_mappings(monkeypatch) -> None:
    calls: list = []

    def fake_service(incident, controls, frameworks):
        calls.append((incident, len(controls), len(frameworks)))
        return fake_suggestions()

    monkeypatch.setattr(incidents_api, "suggest_controls", fake_service)
    db = FakeDB()
    incident = make_incident(ORG_A)
    db.incidents.append(incident)
    client = make_client(db)

    response = client.post(f"/incidents/{incident.id}/suggest-controls")
    assert response.status_code == 200
    body = response.json()
    assert [item["control_id"] for item in body] == [
        str(CONTROLS[0].id),
        str(CONTROLS[1].id),
    ]
    assert [item["logit"] for item in body] == [-2.93, -2.96]
    assert len(calls) == 1
    assert calls[0][1:] == (3, 1)
    assert len(db.mappings) == 2
    for mapping in db.mappings:
        assert mapping.organization_id == ORG_A
        assert mapping.incident_id == incident.id
        assert mapping.status == "SUGGESTED"
        assert mapping.validated_by is None
        assert mapping.ai_confidence_score is None
        assert mapping.ai_explanation is None
        assert mapping.ai_remediation is None


def test_cannot_suggest_for_another_organizations_incident(monkeypatch) -> None:
    def forbidden_service(*args, **kwargs):
        raise AssertionError("NVIDIA service must not be called")

    monkeypatch.setattr(incidents_api, "suggest_controls", forbidden_service)
    db = FakeDB()
    db.incidents.append(make_incident(ORG_B))
    client = make_client(db)
    response = client.post(f"/incidents/{db.incidents[0].id}/suggest-controls")
    assert response.status_code == 404
    assert db.mappings == []


def test_duplicate_mappings_are_not_created(monkeypatch) -> None:
    monkeypatch.setattr(
        incidents_api, "suggest_controls", lambda *args, **kwargs: fake_suggestions()
    )
    db = FakeDB()
    incident = make_incident(ORG_A)
    db.incidents.append(incident)
    db.mappings.append(make_mapping(ORG_A, incident.id, CONTROLS[0].id))
    client = make_client(db)

    response = client.post(f"/incidents/{incident.id}/suggest-controls")
    assert response.status_code == 200
    assert [item["control_id"] for item in response.json()] == [str(CONTROLS[1].id)]
    assert len(db.mappings) == 2


def test_nvidia_failure_returns_503_and_writes_nothing(monkeypatch) -> None:
    monkeypatch.setattr(
        incidents_api, "suggest_controls", lambda *args, **kwargs: []
    )
    db = FakeDB()
    incident = make_incident(ORG_A)
    db.incidents.append(incident)
    client = make_client(db)

    response = client.post(f"/incidents/{incident.id}/suggest-controls")
    assert response.status_code == 503
    assert response.json()["detail"] == "Control suggestion service unavailable"
    assert db.mappings == []


def test_get_control_mappings_is_tenant_scoped() -> None:
    db = FakeDB()
    incident_a = make_incident(ORG_A)
    incident_b = make_incident(ORG_B)
    db.incidents.extend([incident_a, incident_b])
    db.mappings.append(make_mapping(ORG_A, incident_a.id, CONTROLS[0].id))
    db.mappings.append(make_mapping(ORG_B, incident_b.id, CONTROLS[1].id))
    client = make_client(db)

    response = client.get(f"/incidents/{incident_a.id}/control-mappings")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["status"] == "SUGGESTED"
    assert body[0]["framework_name"] == "NIST CSF"
    assert body[0]["framework_version"] == "2.0"
    assert body[0]["control_code"] == CONTROLS[0].control_code
    assert body[0]["control_title"] == CONTROLS[0].title
    assert body[0]["control_description"] == CONTROLS[0].description

    response = client.get(f"/incidents/{incident_b.id}/control-mappings")
    assert response.status_code == 404
