import json
import uuid
from datetime import UTC, datetime

from fastapi import FastAPI
from fastapi.testclient import TestClient

import backend.api.analysis as analysis_api
from backend.api.analysis import router as analysis_router
from backend.core.database import get_db
from backend.core.security import get_current_db_user
from backend.models.analysis_scan import AnalysisScan
from backend.models.control import Control
from backend.models.control_mapping import ControlMapping
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.models.risk import Risk
from backend.models.security_alert import SecurityAlert
from backend.models.user import User
from backend.schemas.demo import BoltAnalysis, RecommendedActions
from backend.services.control_matching import ControlSuggestion

ORG_A = uuid.uuid4()
ORG_B = uuid.uuid4()
USER_A = User(id="user_a", email="a@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")
USER_A2 = User(id="user_a2", email="a2@example.com", organization_id=ORG_A, role="analyst")

NIST_ID = uuid.uuid4()
ISO_ID = uuid.uuid4()
FRAMEWORKS = [
    Framework(id=NIST_ID, name="NIST CSF", version="2.0"),
    Framework(id=ISO_ID, name="ISO/IEC 27001", version="2022"),
]
CONTROLS = [
    Control(
        id=uuid.uuid4(),
        framework_id=NIST_ID,
        control_code="DE.CM-01",
        category="DETECT",
        title="Continuous Monitoring",
        description="Official NIST outcome text.",
    ),
    Control(
        id=uuid.uuid4(),
        framework_id=ISO_ID,
        control_code="A.5.1",
        category="ORGANIZATIONAL",
        title="Organizational (A.5.1)",
        description="Third-party summary.",
    ),
]

PAYLOAD = {
    "timestamp": "2026-12-05T10:30:00Z",
    "rule": {"id": "5501", "level": 7, "description": "SSH brute force detected"},
    "agent": {"id": "001", "name": "prod-db-server"},
    "data": {"srcip": "198.51.100.23", "dstuser": "root"},
}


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

    def limit(self, count: int) -> "FakeQuery":
        return FakeQuery(self.items[:count])

    def all(self) -> list:
        return self.items

    def first(self):
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.alerts: list[SecurityAlert] = []
        self.scans: list[AnalysisScan] = []
        self.incidents: list[Incident] = []
        self.mappings: list[ControlMapping] = []
        self.risks: list[Risk] = []

    def add(self, obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()
        if isinstance(obj, SecurityAlert):
            self.alerts.append(obj)
        elif isinstance(obj, AnalysisScan):
            if getattr(obj, "created_at", None) is None:
                obj.created_at = datetime.now(UTC)
            self.scans.append(obj)
        elif isinstance(obj, Incident):
            self.incidents.append(obj)
        elif isinstance(obj, ControlMapping):
            self.mappings.append(obj)
        elif isinstance(obj, Risk):
            self.risks.append(obj)

    def commit(self) -> None:
        pass

    def refresh(self, obj) -> None:
        pass

    def flush(self) -> None:
        pass

    def rollback(self) -> None:
        pass

    def query(self, model):
        if model is SecurityAlert:
            return FakeQuery(self.alerts)
        if model is AnalysisScan:
            return FakeQuery(self.scans)
        if model is Control:
            return FakeQuery(CONTROLS)
        if model is Framework:
            return FakeQuery(FRAMEWORKS)
        if model is Incident:
            return FakeQuery(self.incidents)
        if model is ControlMapping:
            return FakeQuery(self.mappings)
        assert model is Risk
        return FakeQuery(self.risks)


def make_client(user: User, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(analysis_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def ranked() -> list[ControlSuggestion]:
    return [
        ControlSuggestion(
            control_id=CONTROLS[0].id,
            framework="NIST CSF 2.0",
            control_code="DE.CM-01",
            title="Continuous Monitoring",
            logit=-2.93,
        ),
        ControlSuggestion(
            control_id=CONTROLS[1].id,
            framework="ISO/IEC 27001 2022",
            control_code="A.5.1",
            title="Organizational (A.5.1)",
            logit=-3.01,
        ),
    ]


def analysis() -> BoltAnalysis:
    return BoltAnalysis(
        business_summary="Repeated failed SSH logins were reviewed.",
        observed_facts=["Failed logins were detected."],
        potential_business_impact=["Possible unauthorized access."],
        recommended_actions=RecommendedActions(immediate=["Review SSH logs."]),
    )


def post_scan(client: TestClient, payload=PAYLOAD):
    return client.post(
        "/analysis/scans",
        content=json.dumps(payload),
        headers={"Content-Type": "application/json"},
    )


def patch_ai(monkeypatch, ranked_result, analysis_result, calls: dict) -> None:
    def fake_rerank(incident, controls, frameworks):
        calls["rerank"] += 1
        return ranked_result

    def fake_bolt(context, suggestions):
        calls["bolt"] += 1
        return analysis_result

    monkeypatch.setattr(analysis_api, "suggest_controls", fake_rerank)
    monkeypatch.setattr(analysis_api, "analyze_event", fake_bolt)


def test_successful_scan_persists_and_calls_each_ai_once(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, ranked(), analysis(), calls)
    db = FakeDB()
    response = post_scan(make_client(USER_A, db))
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "COMPLETED"
    assert body["analysis_available"] is True
    assert body["alert"]["description"] == "SSH brute force detected"
    assert body["alert"]["wazuh_alert_id"] == "5501"
    assert [item["control_code"] for item in body["suggestions"]] == ["DE.CM-01", "A.5.1"]
    assert calls == {"rerank": 1, "bolt": 1}
    assert len(db.alerts) == 1
    assert db.alerts[0].organization_id == ORG_A
    assert db.alerts[0].raw_payload == PAYLOAD
    assert len(db.scans) == 1
    assert db.scans[0].initiated_by_user_id == USER_A.id
    assert db.scans[0].status == "COMPLETED"
    assert db.incidents == [] and db.mappings == [] and db.risks == []


def test_history_returns_persisted_data_without_ai_calls(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, ranked(), analysis(), calls)
    db = FakeDB()
    client = make_client(USER_A, db)
    created = post_scan(client).json()

    listing = client.get("/analysis/scans")
    detail = client.get(f"/analysis/scans/{created['id']}")
    assert listing.status_code == 200
    assert detail.status_code == 200
    assert detail.json()["analysis"]["business_summary"] == (
        "Repeated failed SSH logins were reviewed."
    )
    assert detail.json()["suggestions"][0]["logit"] == -2.93
    assert calls == {"rerank": 1, "bolt": 1}


def test_repeated_scan_reuses_alert_and_creates_new_scan(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, ranked(), analysis(), calls)
    db = FakeDB()
    client = make_client(USER_A, db)
    assert post_scan(client).status_code == 200
    assert post_scan(client).status_code == 200
    assert len(db.alerts) == 1
    assert len(db.scans) == 2
    assert calls == {"rerank": 2, "bolt": 2}


def test_reranker_failure_creates_failed_scan_and_skips_bolt(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, [], analysis(), calls)
    db = FakeDB()
    response = post_scan(make_client(USER_A, db))
    assert response.status_code == 503
    assert calls == {"rerank": 1, "bolt": 0}
    assert len(db.alerts) == 1
    assert len(db.scans) == 1
    assert db.scans[0].status == "FAILED"
    assert db.scans[0].analysis_available is False
    assert db.scans[0].top_suggestions == []


def test_bolt_failure_keeps_suggestions_as_partial(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, ranked(), None, calls)
    db = FakeDB()
    response = post_scan(make_client(USER_A, db))
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "PARTIAL"
    assert body["analysis_available"] is False
    assert body["analysis"] is None
    assert len(body["suggestions"]) == 2
    assert calls == {"rerank": 1, "bolt": 1}


def test_ownership_and_tenant_isolation(monkeypatch) -> None:
    calls = {"rerank": 0, "bolt": 0}
    patch_ai(monkeypatch, ranked(), analysis(), calls)
    db = FakeDB()
    owner_client = make_client(USER_A, db)
    scan_id = post_scan(owner_client).json()["id"]

    same_org_other_user = make_client(USER_A2, db)
    other_org = make_client(USER_B, db)
    assert same_org_other_user.get("/analysis/scans").json() == []
    assert same_org_other_user.get(f"/analysis/scans/{scan_id}").status_code == 404
    assert other_org.get("/analysis/scans").json() == []
    assert other_org.get(f"/analysis/scans/{scan_id}").status_code == 404


def test_invalid_context_does_not_write_or_call_ai(monkeypatch) -> None:
    def forbidden(*args, **kwargs):
        raise AssertionError("AI must not be called")

    monkeypatch.setattr(analysis_api, "suggest_controls", forbidden)
    monkeypatch.setattr(analysis_api, "analyze_event", forbidden)
    db = FakeDB()
    response = post_scan(make_client(USER_A, db), {"agent": {"name": "host"}})
    assert response.status_code == 422
    assert db.alerts == [] and db.scans == []


def test_opening_scan_history_does_not_call_nvidia(monkeypatch) -> None:
    def forbidden(*args, **kwargs):
        raise AssertionError("NVIDIA must not be called when opening Scan History")

    monkeypatch.setattr(analysis_api, "suggest_controls", forbidden)
    monkeypatch.setattr(analysis_api, "analyze_event", forbidden)
    db = FakeDB()
    scan = AnalysisScan(
        id=uuid.uuid4(),
        organization_id=ORG_A,
        initiated_by_user_id=USER_A.id,
        status="COMPLETED",
        security_alert_id=None,
        incident_id=None,
        event_details={},
        candidates_evaluated=199,
        rerank_model="saved-rerank",
        analysis_model="saved-analysis",
        analysis_available=False,
        top_suggestions=[],
        created_at=datetime.now(UTC),
    )
    db.scans.append(scan)
    client = make_client(USER_A, db)

    assert client.get("/analysis/scans").status_code == 200
    assert client.get(f"/analysis/scans/{scan.id}").status_code == 200
