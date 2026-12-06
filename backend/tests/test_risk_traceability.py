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

    def with_for_update(self) -> "FakeQuery":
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


def _assessment_payload(likelihood: int = 4, impact: int = 5) -> dict:
    return {
        "title": "Unauthorized access to production server",
        "description": "Repeated failed SSH authentication attempts.",
        "likelihood": likelihood,
        "impact": impact,
    }


def test_one_risk_per_incident_reuses_assessment_and_open_becomes_active() -> None:
    db = FakeDB()
    source = incident(ORG_A, None)
    db.incidents.append(source)
    payload = {**_assessment_payload(), "incident_id": str(source.id)}
    client = make_client(USER_A, db)

    first = client.post("/risks", json=payload)
    assert first.status_code == 201
    assert source.status == "ACTIVE"
    original_risk_id = first.json()["id"]

    second = client.post(
        "/risks",
        json={**payload, "likelihood": 2, "impact": 3, "title": "Updated human assessment"},
    )
    assert second.status_code == 200
    assert second.json()["id"] == original_risk_id
    assert second.json()["risk_score"] == 6
    assert second.json()["risk_level"] == "MEDIUM"
    assert len(db.risks) == 1
    assert len([risk for risk in db.risks if risk.incident_id == source.id]) == 1
    assert source.status == "ACTIVE"


def test_standalone_risks_do_not_need_incident_and_are_not_duplicate_linked() -> None:
    db = FakeDB()
    response = make_client(USER_A, db).post("/risks", json=_assessment_payload(1, 1))
    assert response.status_code == 201
    assert response.json()["incident_id"] is None
    assert len(db.risks) == 1


def test_active_incident_can_be_resolved_without_deleting_traceability() -> None:
    db = FakeDB()
    source_alert = alert(ORG_A)
    db.alerts.append(source_alert)
    source = incident(ORG_A, source_alert.id)
    source.status = "ACTIVE"
    db.incidents.append(source)
    saved_scan = scan(ORG_A, USER_A.id, source_alert.id)
    db.scans.append(saved_scan)
    linked_risk = Risk(
        id=uuid.uuid4(),
        organization_id=ORG_A,
        incident_id=source.id,
        title="Human risk",
        description="Human assessed",
        likelihood=4,
        impact=5,
        risk_score=20,
        risk_level="CRITICAL",
    )
    db.risks.append(linked_risk)
    client = make_client(USER_A, db, with_incidents=True)

    response = client.post(
        f"/incidents/{source.id}/resolve",
        json={
            "resolution_category": "Remediated",
            "resolution_note": "Patched SSH configuration and verified no successful unauthorized login.",
            "resolved_by": USER_B.id,
        },
    )
    assert response.status_code == 422  # resolved_by cannot be spoofed in the request body

    response = client.post(
        f"/incidents/{source.id}/resolve",
        json={
            "resolution_category": "Remediated",
            "resolution_note": "Patched SSH configuration and verified no successful unauthorized login.",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "RESOLVED"
    assert body["resolved_at"]
    assert body["resolved_by"] == USER_A.id
    assert body["resolution_category"] == "Remediated"
    assert body["resolution_note"] == "Patched SSH configuration and verified no successful unauthorized login."
    assert source.status == "RESOLVED"
    assert source.resolved_at is not None
    assert source.resolved_by == USER_A.id
    assert db.incidents == [source]
    assert db.alerts == [source_alert]
    assert db.scans == [saved_scan]
    assert db.risks == [linked_risk]
    # Resolved incident detail and linked risk remain retrievable.
    assert client.get(f"/incidents/{source.id}").status_code == 200
    assert client.get(f"/incidents/{source.id}/analysis").status_code == 200


def test_resolution_note_and_category_are_validated_and_tenant_scoped() -> None:
    db = FakeDB()
    own = incident(ORG_A, None)
    other = incident(ORG_B, None)
    db.incidents.extend([own, other])
    client = make_client(USER_A, db, with_incidents=True)

    assert client.post(
        f"/incidents/{own.id}/resolve",
        json={"resolution_category": "Remediated", "resolution_note": "   "},
    ).status_code == 422
    assert client.post(
        f"/incidents/{own.id}/resolve",
        json={"resolution_category": "Not a category", "resolution_note": "done"},
    ).status_code == 422
    assert own.status == "OPEN"

    response = client.post(
        f"/incidents/{other.id}/resolve",
        json={"resolution_category": "Other", "resolution_note": "done"},
    )
    assert response.status_code == 404
    assert other.status == "OPEN"
    assert other.resolved_at is None


def test_opening_incident_does_not_call_nvidia(monkeypatch) -> None:
    def forbidden(*args, **kwargs):
        raise AssertionError("NVIDIA must not be called when opening an incident")

    monkeypatch.setattr(incidents_api, "suggest_controls", forbidden)
    monkeypatch.setattr(incidents_api, "analyze_event", forbidden, raising=False)
    db = FakeDB()
    source = incident(ORG_A, None)
    db.incidents.append(source)

    response = make_client(USER_A, db, with_incidents=True).get(f"/incidents/{source.id}")
    assert response.status_code == 200
