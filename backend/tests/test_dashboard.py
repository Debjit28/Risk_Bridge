import uuid
from datetime import UTC, datetime, timedelta

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.api.dashboard import router as dashboard_router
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
USER_A2 = User(id="user_a2", email="a2@example.com", organization_id=ORG_A, role="analyst")
USER_B = User(id="user_b", email="b@example.com", organization_id=ORG_B, role="analyst")
NIST_ID = uuid.uuid4()
ISO_ID = uuid.uuid4()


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

    def count(self) -> int:
        return len(self.items)

    def all(self) -> list:
        return self.items

    def first(self):
        return self.items[0] if self.items else None


class FakeDB:
    def __init__(self) -> None:
        self.risks: list[Risk] = []
        self.alerts: list[SecurityAlert] = []
        self.incidents: list[Incident] = []
        self.scans: list[AnalysisScan] = []

    def query(self, model):
        if model is Risk:
            return FakeQuery(self.risks)
        if model is SecurityAlert:
            return FakeQuery(self.alerts)
        if model is Incident:
            return FakeQuery(self.incidents)
        if model is AnalysisScan:
            return FakeQuery(self.scans)
        if model is Framework:
            return FakeQuery(
                [
                    Framework(id=NIST_ID, name="NIST CSF", version="2.0"),
                    Framework(id=ISO_ID, name="ISO/IEC 27001", version="2022"),
                ]
            )
        assert model is Control
        return FakeQuery(
            [Control(id=uuid.uuid4(), framework_id=NIST_ID) for _ in range(3)]
            + [Control(id=uuid.uuid4(), framework_id=ISO_ID) for _ in range(2)]
        )


def make_client(user: User, db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(dashboard_router)
    app.dependency_overrides[get_current_db_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def risk(org, level, score, status="IDENTIFIED", title="Risk") -> Risk:
    return Risk(
        id=uuid.uuid4(),
        organization_id=org,
        title=title,
        description="desc",
        likelihood=1,
        impact=5,
        risk_score=score,
        risk_level=level,
        status=status,
    )


def alert(org, minutes_ago=0) -> SecurityAlert:
    return SecurityAlert(
        id=uuid.uuid4(),
        organization_id=org,
        wazuh_alert_id=str(uuid.uuid4()),
        rule_id="5501",
        rule_level=7,
        rule_description="SSH brute force detected",
        timestamp=datetime.now(UTC) - timedelta(minutes=minutes_ago),
        status="UNREVIEWED",
    )


def scan(org, user_id, status="COMPLETED") -> AnalysisScan:
    return AnalysisScan(
        id=uuid.uuid4(),
        organization_id=org,
        initiated_by_user_id=user_id,
        status=status,
        security_alert_id=None,
        incident_id=None,
        event_details={},
        candidates_evaluated=199,
        rerank_model="rerank",
        analysis_model="bolt",
        analysis_available=True,
        top_suggestions=[{"control_code": "DE.CM-01"}],
        created_at=datetime.now(UTC),
    )


def test_metrics_are_tenant_and_owner_scoped() -> None:
    db = FakeDB()
    db.risks.extend(
        [
            risk(ORG_A, "LOW", 4, title="A low"),
            risk(ORG_A, "CRITICAL", 20, title="A critical"),
            risk(ORG_A, "HIGH", 12, status="CLOSED", title="A closed"),
            risk(ORG_B, "CRITICAL", 25, title="B critical"),
        ]
    )
    db.alerts.extend([alert(ORG_A), alert(ORG_A, 5), alert(ORG_B)])
    db.incidents.extend(
        [
            Incident(id=uuid.uuid4(), organization_id=ORG_A, title="A incident", description="d", severity="HIGH", status="OPEN"),
            Incident(id=uuid.uuid4(), organization_id=ORG_B, title="B incident", description="d", severity="HIGH", status="OPEN"),
        ]
    )
    db.scans.extend([scan(ORG_A, USER_A.id), scan(ORG_A, USER_A2.id), scan(ORG_B, USER_B.id)])

    response = make_client(USER_A, db).get("/dashboard/metrics")
    assert response.status_code == 200
    body = response.json()
    assert body["risks"] == {
        "total": 3,
        "open": 2,
        "low": 1,
        "medium": 0,
        "high": 1,
        "critical": 1,
        "active_critical": 0,
    }
    assert body["security"] == {
        "alerts": 2,
        "incidents": 1,
        "active_incidents": 1,
        "resolved_incidents": 0,
        "open_alerts": 2,
    }
    assert body["framework_catalog"] == {"nist": 3, "iso": 2, "total": 5}
    assert [item["risk_score"] for item in body["top_risks"]] == [20, 12, 4]
    # Active Risk Matrix counts only incident-linked, non-resolved incidents.
    assert len(body["risk_matrix"]) == 0
    assert len(body["recent_activity"]) == 2
    assert len(body["recent_scans"]) == 1
    assert body["recent_scans"][0]["suggestions"] == 1


def test_active_matrix_and_severity_use_only_active_incident_linked_risks() -> None:
    db = FakeDB()
    active_open = Incident(id=uuid.uuid4(), organization_id=ORG_A, title="Open assessed", description="d", severity="HIGH", status="OPEN")
    active_legacy = Incident(id=uuid.uuid4(), organization_id=ORG_A, title="Legacy active", description="d", severity="HIGH", status="INVESTIGATING")
    resolved = Incident(id=uuid.uuid4(), organization_id=ORG_A, title="Resolved", description="d", severity="CRITICAL", status="RESOLVED")
    unassessed = Incident(id=uuid.uuid4(), organization_id=ORG_A, title="Unassessed", description="d", severity="CRITICAL", status="OPEN")
    other_org = Incident(id=uuid.uuid4(), organization_id=ORG_B, title="Other org", description="d", severity="CRITICAL", status="ACTIVE")
    db.incidents.extend([active_open, active_legacy, resolved, unassessed, other_org])

    active_critical = risk(ORG_A, "CRITICAL", 20, title="active critical")
    active_critical.incident_id = active_open.id
    active_high = risk(ORG_A, "HIGH", 12, title="legacy active high")
    active_high.incident_id = active_legacy.id
    resolved_critical = risk(ORG_A, "CRITICAL", 25, title="resolved critical")
    resolved_critical.incident_id = resolved.id
    standalone_critical = risk(ORG_A, "CRITICAL", 25, title="standalone")
    other_org_critical = risk(ORG_B, "CRITICAL", 25, title="other org")
    other_org_critical.incident_id = other_org.id
    db.risks.extend([active_critical, active_high, resolved_critical, standalone_critical, other_org_critical])

    body = make_client(USER_A, db).get("/dashboard/metrics").json()
    assert [(item["level"], item["count"]) for item in body["risk_distribution"]] == [
        ("LOW", 0),
        ("MEDIUM", 0),
        ("HIGH", 1),
        ("CRITICAL", 1),
    ]
    assert body["risks"]["active_critical"] == 1
    assert body["security"]["resolved_incidents"] == 1
    matrix = body["risk_matrix"]
    assert len(matrix) == 2
    assert {item["incident_id"] for item in matrix} == {str(active_open.id), str(active_legacy.id)}
    assert all(item["incident_status"] != "RESOLVED" for item in matrix)
    assert "standalone" not in {item["title"] for item in matrix}


def test_metrics_with_no_org_data_returns_zero_counts() -> None:
    db = FakeDB()
    response = make_client(USER_A, db).get("/dashboard/metrics")
    assert response.status_code == 200
    body = response.json()
    assert body["risks"]["total"] == 0
    assert body["security"] == {
        "alerts": 0,
        "incidents": 0,
        "active_incidents": 0,
        "resolved_incidents": 0,
        "open_alerts": 0,
    }
    assert body["risk_distribution"] == [
        {"level": "LOW", "count": 0},
        {"level": "MEDIUM", "count": 0},
        {"level": "HIGH", "count": 0},
        {"level": "CRITICAL", "count": 0},
    ]
    assert body["recent_scans"] == []
