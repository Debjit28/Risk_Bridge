import json
import uuid

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import backend.api.demo as demo_api
from backend.api.demo import router as demo_router
from backend.core.database import get_db
from backend.models.control import Control
from backend.models.framework import Framework
from backend.schemas.demo import BoltAnalysis, RecommendedActions
from backend.services.control_matching import ControlSuggestion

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
        description="Third-party summary (not official ISO normative text).",
    ),
]

ALERT = {
    "timestamp": "2026-12-02T10:30:00Z",
    "rule": {"id": "5501", "level": 7, "description": "SSH brute force detected"},
    "agent": {"id": "001", "name": "prod-db-server"},
}


class FakeDB:
    def __init__(self) -> None:
        self.added: list = []

    def query(self, model):
        if model is Control:
            return FakeQuery(CONTROLS)
        assert model is Framework
        return FakeQuery(FRAMEWORKS)

    def add(self, obj) -> None:
        self.added.append(obj)


class FakeQuery:
    def __init__(self, items: list) -> None:
        self.items = items

    def all(self) -> list:
        return self.items


@pytest.fixture(autouse=True)
def stub_bolt(monkeypatch) -> None:
    monkeypatch.setattr(
        demo_api,
        "analyze_event",
        lambda context, suggestions: BoltAnalysis(
            business_summary="A synthetic alert was analyzed.",
            observed_facts=["SSH brute force detected"],
            recommended_actions=RecommendedActions(immediate=["Review the host."]),
        ),
    )


def make_client(db: FakeDB) -> TestClient:
    app = FastAPI()
    app.include_router(demo_router)
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def fake_ranked() -> list[ControlSuggestion]:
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
            framework="ISO/IEC 27001 2022",
            control_code=CONTROLS[1].control_code,
            title=CONTROLS[1].title,
            logit=-3.01,
        ),
    ]


def post_json(client: TestClient, payload) -> TestClient:
    return client.post(
        "/demo/scan",
        content=json.dumps(payload),
        headers={"Content-Type": "application/json"},
    )


def test_scan_returns_ranked_controls_without_writes(monkeypatch) -> None:
    calls: list = []

    def fake_service(incident, controls, frameworks):
        calls.append((incident.title, len(controls), len(frameworks)))
        return fake_ranked()

    monkeypatch.setattr(demo_api, "suggest_controls", fake_service)
    db = FakeDB()
    response = post_json(make_client(db), ALERT)

    assert response.status_code == 200
    body = response.json()
    assert body["alert"]["description"] == "SSH brute force detected"
    assert body["alert"]["rule_id"] == "5501"
    assert body["alert"]["rule_level"] == 7
    assert body["alert"]["agent_name"] == "prod-db-server"
    assert body["candidates_evaluated"] == 2
    assert body["model"] == "nvidia/nemotron-3.5-rerank-8b"
    assert [item["control_code"] for item in body["suggestions"]] == [
        "DE.CM-01",
        "A.5.1",
    ]
    assert body["suggestions"][0]["framework_name"] == "NIST CSF"
    assert body["suggestions"][1]["framework_version"] == "2022"
    assert body["suggestions"][0]["description"] == "Official NIST outcome text."
    assert body["suggestions"][0]["logit"] == -2.93
    assert "human validation required" in body["note"]
    assert len(calls) == 1
    assert calls[0][1:] == (2, 2)
    assert db.added == []


def test_flat_alert_fields_are_supported(monkeypatch) -> None:
    monkeypatch.setattr(
        demo_api, "suggest_controls", lambda *args, **kwargs: fake_ranked()
    )
    response = post_json(
        make_client(FakeDB()),
        {
            "description": "Failed SSH logins",
            "rule_id": "5503",
            "rule_level": 5,
            "agent_name": "edge-proxy-01",
        },
    )
    assert response.status_code == 200
    assert response.json()["alert"]["agent_name"] == "edge-proxy-01"


def test_malformed_json_returns_400() -> None:
    client = make_client(FakeDB())
    response = client.post(
        "/demo/scan", content=b"{not json", headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid JSON alert file"


def test_non_object_json_returns_400() -> None:
    response = post_json(make_client(FakeDB()), ["not", "an", "alert"])
    assert response.status_code == 400


def test_empty_context_returns_422() -> None:
    response = post_json(make_client(FakeDB()), {"agent": {"name": "host"}})
    assert response.status_code == 422


def test_oversized_file_returns_413() -> None:
    client = make_client(FakeDB())
    response = client.post(
        "/demo/scan",
        content=b"x" * (256 * 1024 + 1),
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 413


def test_nvidia_failure_returns_503_without_writes(monkeypatch) -> None:
    monkeypatch.setattr(demo_api, "suggest_controls", lambda *args, **kwargs: [])
    db = FakeDB()
    response = post_json(make_client(db), ALERT)
    assert response.status_code == 503
    assert db.added == []


def test_bolt_failure_preserves_reranker_results(monkeypatch) -> None:
    monkeypatch.setattr(
        demo_api, "suggest_controls", lambda *args, **kwargs: fake_ranked()
    )
    monkeypatch.setattr(demo_api, "analyze_event", lambda *args, **kwargs: None)
    response = post_json(make_client(FakeDB()), ALERT)
    assert response.status_code == 200
    body = response.json()
    assert body["analysis_available"] is False
    assert body["analysis"] is None
    assert [item["control_code"] for item in body["suggestions"]] == [
        "DE.CM-01",
        "A.5.1",
    ]


def test_bolt_receives_context_and_top_controls(monkeypatch) -> None:
    monkeypatch.setattr(
        demo_api, "suggest_controls", lambda *args, **kwargs: fake_ranked()
    )
    seen: dict = {}

    def fake_analysis(context, suggestions):
        seen["context"] = context
        seen["suggestions"] = suggestions
        return BoltAnalysis(business_summary="Analyzed.")

    monkeypatch.setattr(demo_api, "analyze_event", fake_analysis)
    response = post_json(make_client(FakeDB()), ALERT)
    assert response.status_code == 200
    assert response.json()["analysis"]["business_summary"] == "Analyzed."
    assert seen["context"].description == "SSH brute force detected"
    assert seen["context"].agent_name == "prod-db-server"
    assert [item.control_code for item in seen["suggestions"]] == [
        "DE.CM-01",
        "A.5.1",
    ]


def test_normal_top_level_alert_still_parses() -> None:
    context = demo_api._parse_alert(ALERT)
    assert context.description == "SSH brute force detected"
    assert context.rule_id == "5501"
    assert context.rule_level == 7
    assert context.agent_name == "prod-db-server"


def test_source_wrapped_alert_is_unwrapped() -> None:
    wrapped = {"_index": "wazuh-alerts", "_source": ALERT}
    context = demo_api._parse_alert(wrapped)
    assert context.description == "SSH brute force detected"
    assert context.rule_id == "5501"
    assert context.agent_name == "prod-db-server"


@pytest.mark.parametrize("source", ["bad", 123, None, []])
def test_non_object_source_does_not_crash(source: object) -> None:
    context = demo_api._parse_alert(
        {"_source": source, "description": "Top-level fallback"}
    )
    assert context.description == "Top-level fallback"
    assert context.rule_id is None
    assert demo_api._parse_alert({"_source": source}).description == ""


def test_windows_eventdata_whitelist_is_extracted() -> None:
    payload = {
        **ALERT,
        "data": {
            "win": {
                "system": {"eventID": "4672", "channel": "Security"},
                "eventdata": {
                    "image": "C:\\Windows\\System32\\powershell.exe",
                    "targetFilename": "C:\\Temp\\policy.ps1",
                    "subjectUserName": "svc_account",
                    "targetUserName": "root",
                    "eventID": "4672",
                    "sourceIp": "198.51.100.20",
                    "destinationIp": "198.51.100.30",
                    "arbitrarySecret": "do-not-forward",
                },
            }
        },
    }
    details = demo_api._parse_alert(payload).event_details
    assert details["image"].endswith("powershell.exe")
    assert details["targetFilename"].endswith("policy.ps1")
    assert details["subjectUserName"] == "svc_account"
    assert details["targetUserName"] == "root"
    assert details["eventID"] == "4672"
    assert details["sourceIp"] == "198.51.100.20"
    assert "arbitrarySecret" not in details
    assert "channel" not in details


def test_no_nvidia_call_without_usable_context(monkeypatch) -> None:
    def forbidden(*args, **kwargs):
        raise AssertionError("NVIDIA must not be called without usable context")

    monkeypatch.setattr(demo_api, "suggest_controls", forbidden)
    monkeypatch.setattr(demo_api, "analyze_event", forbidden)
    response = post_json(make_client(FakeDB()), {"agent": {"name": "host"}})
    assert response.status_code == 422


def test_selected_event_details_are_extracted(monkeypatch) -> None:
    monkeypatch.setattr(
        demo_api, "suggest_controls", lambda *args, **kwargs: fake_ranked()
    )
    seen: dict = {}

    def fake_analysis(context, suggestions):
        seen["context"] = context
        return BoltAnalysis(business_summary="Analyzed.")

    monkeypatch.setattr(demo_api, "analyze_event", fake_analysis)
    payload = {
        **ALERT,
        "location": "sshd",
        "data": {"srcip": "198.51.100.23", "dstuser": "root", "noise": "ignore me"},
    }
    response = post_json(make_client(FakeDB()), payload)
    assert response.status_code == 200
    details = seen["context"].event_details
    assert details["srcip"] == "198.51.100.23"
    assert details["dstuser"] == "root"
    assert details["location"] == "sshd"
    assert "noise" not in details
