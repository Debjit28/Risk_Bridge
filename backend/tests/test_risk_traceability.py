import uuid
from datetime import UTC, datetime

from fastapi import FastAPI
from fastapi.testclient import TestClient

import backend.api.incidents as incidents_api
from backend.api.incidents import router as incidents_router
from backend.api.risks import router as risks_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.analysis_scan import AnalysisScan
from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.risk import Risk
from backend.models.security_alert import SecurityAlert
from backend.models.user import User

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")
NIST_ID = uuid.uuid4()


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

    def order_by(self, *criteria) -> "FakeQuery":
        return self

    def all(self) -> list:
        return self.items

    def first(self):
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.risks: list[Risk] = []
        self.incidents: list[Incident] = []
        self.alerts: list[SecurityAlert] = []
        self.scans: list[AnalysisScan] = []

    def add(self, obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if isinstance(obj, Risk):
            self.risks.append(obj)
        elif isinstance(obj, Incident):
            self.incidents.append(obj)

    def commit(self) -> None:
        pass

    def refresh(self, obj) -> None:
        pass

    def query(self, model):
        if model is Risk:
            return FakeQuery(self.risks)
        if model is Incident:
            return FakeQuery(self.incidents)
        if model is SecurityAlert:
            return FakeQuery(self.alerts)
        if model is AnalysisScan:
            return FakeQuery(self.scans)
        if model is Control:
            return FakeQuery(
                [
                    Control(
                        id=CONTROL_ID,
                        framework_id=NIST_ID,
                        control_code="DE.CM-01",
                        category="DETECT",
                        title="Continuous Monitoring",
                        description="Official NIST outcome text.",
                    )
                ]
            )
        assert model is Framework
        return FakeQuery([Framework(id=NIST_ID, name="NIST CSF", version="2.0")])


CONTROL_ID = uuid.uuid4()


def make_client(user: User, db: FakeDB, with_incidents: bool = False) -> TestClient:
    app = FastAPI()
    app.include_router(risks_router)
    if with_incidents:
        app.include_router(incidents_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def incident(org: uuid.UUID, alert_id: uuid.UUID | None) -> Incident:
    return Incident(
        id=uuid.uuid4(),
        organization_id=org,
        alert_id=alert_id,
        title="SSH incident",
        description="Repeated failed SSH logins.",
        severity="HIGH",
        status="OPEN",
    )


def alert(org: uuid.UUID) -> SecurityAlert:
    return SecurityAlert(
        id=uuid.uuid4(),
        organization_id=org,
        wazuh_alert_id="5501",
        rule_id="5501",
        rule_level=7,
        rule_description="Repeated failed SSH authentication attempts",
        agent_name="prod-db-server",
        timestamp=datetime.now(UTC),
        status="UNREVIEWED",
    )


def scan(org: uuid.UUID, user_id: str, alert_id: uuid.UUID) -> AnalysisScan:
    return AnalysisScan(
        id=uuid.uuid4(),
        organization_id=org,
        initiated_by_user_id=user_id,
        status="COMPLETED",
        security_alert_id=alert_id,
        incident_id=None,
        event_details={"srcip": "198.51.100.23"},
        candidates_evaluated=199,
        rerank_model="nvidia/nemotron-3.5-rerank-8b",
        analysis_model="nvidia/nemotron-3.5-bolt-e4b",
        analysis_available=True,
        top_suggestions=[
            {
                "framework_name": "NIST CSF",
                "framework_version": "2.0",
                "control_code": "DE.CM-01",
                "title": "Continuous Monitoring",
                "description": "Official NIST outcome text.",
                "logit": -2.93,
            }
        ],
        business_summary="Repeated failed SSH logins were observed.",
        observed_facts=["Failed SSH logins were detected."],
        potential_business_impact=["Possible unauthorized access."],
        recommended_actions={
            "immediate": ["Review SSH logs."],
            "investigate": ["Determine whether a login succeeded."],
            "prevent_recurrence": ["Enforce key-based authentication."],
        },
        created_at=datetime.now(UTC),
    )


def test_risk_links_to_same_org_incident_and_engine_calculates() -> None:
    db = FakeDB()
    db.incidents.append(incident(ORG_A, None))
    response = make_client(USER_A, db).post(
        "/risks",
        json={
            "title": "Unauthorized access to production server",
            "description": "Repeated failed SSH authentication attempts.",
            "likelihood": 4,
            "impact": 5,
            "incident_id": str(db.incidents[0].id),
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["incident_id"] == str(db.incidents[0].id)
    assert body["risk_score"] == 20
    assert body["risk_level"] == "CRITICAL"
    assert db.risks[0].incident_id == db.incidents[0].id


def test_risk_cannot_link_to_other_org_incident() -> None:
    db = FakeDB()
    db.incidents.append(incident(ORG_B, None))
    response = make_client(USER_A, db).post(
        "/risks",
        json={
            "title": "Cross-tenant risk",
            "description": "Should be rejected.",
            "likelihood": 3,
            "impact": 3,
            "incident_id": str(db.incidents[0].id),
        },
    )
    assert response.status_code == 404
    assert db.risks == []


def test_incident_analysis_uses_saved_analysis_without_ai(monkeypatch) -> None:
    def forbidden(*args, **kwargs):
        raise AssertionError("AI must not be called when opening incident analysis")

    monkeypatch.setattr(incidents_api, "suggest_controls", forbidden)
    monkeypatch.setattr(incidents_api, "analyze_event", forbidden, raising=False)

    db = FakeDB()
    source_alert = alert(ORG_A)
    db.alerts.append(source_alert)
    db.scans.append(scan(ORG_A, USER_A.id, source_alert.id))
    db.incidents.append(incident(ORG_A, source_alert.id))

    response = make_client(USER_A, db, with_incidents=True).get(
        f"/incidents/{db.incidents[0].id}/analysis"
    )
    assert response.status_code == 200
    body = response.json()
    assert body["analysis"]["business_summary"] == (
        "Repeated failed SSH logins were observed."
    )
    assert body["suggestions"][0]["control_code"] == "DE.CM-01"
    assert body["analysis"]["recommended_actions"]["immediate"] == ["Review SSH logs."]


def test_incident_analysis_empty_and_tenant_scoped() -> None:
    db = FakeDB()
    db.incidents.append(incident(ORG_A, None))
    db.incidents.append(incident(ORG_B, None))
    client = make_client(USER_A, db, with_incidents=True)
    assert client.get(f"/incidents/{db.incidents[0].id}/analysis").json() is None
    assert client.get(f"/incidents/{db.incidents[1].id}/analysis").status_code == 404
