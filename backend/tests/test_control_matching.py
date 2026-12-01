import uuid
from urllib.error import URLError

from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident
from backend.services import control_matching

NIST_ID = uuid.uuid4()
ISO_ID = uuid.uuid4()
FRAMEWORKS = {
    NIST_ID: Framework(id=NIST_ID, name="NIST CSF", version="2.0"),
    ISO_ID: Framework(id=ISO_ID, name="ISO/IEC 27001", version="2022"),
}
CONTROLS = [
    Control(
        id=uuid.uuid4(),
        framework_id=NIST_ID,
        control_code=f"GV.OC-{index:02d}",
        category="GOVERN",
        title=f"NIST title {index}",
        description=f"NIST description {index}",
    )
    for index in range(6)
] + [
    Control(
        id=uuid.uuid4(),
        framework_id=ISO_ID,
        control_code=f"A.5.{index}",
        category="ORGANIZATIONAL",
        title=f"ISO title {index}",
        description=f"ISO description {index}",
    )
    for index in range(2)
]

INCIDENT = Incident(
    id=uuid.uuid4(),
    organization_id=uuid.uuid4(),
    title="SSH brute force",
    description="Repeated failed logins from one host.",
    severity="HIGH",
    status="OPEN",
)


class FakeTransport:
    def __init__(self, response=None, error: Exception | None = None) -> None:
        self.response = response
        self.error = error
        self.calls: list[dict] = []

    def __call__(self, payload: dict) -> dict:
        self.calls.append(payload)
        if self.error is not None:
            raise self.error
        return self.response


def use_transport(monkeypatch, transport: FakeTransport) -> None:
    monkeypatch.setattr(control_matching, "_post_json", transport)


def test_query_passages_order_and_top_five(monkeypatch) -> None:
    transport = FakeTransport(
        {
            "rankings": [
                {"index": 3, "logit": 0.9},
                {"index": 0, "logit": 0.8},
                {"index": 7, "logit": 0.7},
                {"index": 1, "logit": 0.6},
                {"index": 5, "logit": 0.5},
                {"index": 2, "logit": 0.4},
                {"index": 4, "logit": 0.3},
                {"index": 6, "logit": 0.2},
            ]
        }
    )
    use_transport(monkeypatch, transport)

    result = control_matching.suggest_controls(INCIDENT, CONTROLS, FRAMEWORKS)

    payload = transport.calls[0]
    assert payload["model"] == "nvidia/nemotron-3.5-rerank-8b"
    assert payload["query"] == {
        "text": "SSH brute force. Repeated failed logins from one host."
    }
    assert len(payload["passages"]) == len(CONTROLS)
    assert payload["passages"][0]["text"] == (
        "NIST CSF 2.0 GV.OC-00: NIST title 0. NIST description 0"
    )
    assert payload["passages"][6]["text"] == (
        "ISO/IEC 27001 2022 A.5.0: ISO title 0. ISO description 0"
    )
    assert [item.control_id for item in result] == [
        CONTROLS[3].id,
        CONTROLS[0].id,
        CONTROLS[7].id,
        CONTROLS[1].id,
        CONTROLS[5].id,
    ]
    assert [item.logit for item in result] == [0.9, 0.8, 0.7, 0.6, 0.5]
    assert result[0].framework == "NIST CSF 2.0"
    assert result[0].control_code == "GV.OC-03"
    assert result[2].framework == "ISO/IEC 27001 2022"


def test_invalid_indexes_and_logits_are_ignored(monkeypatch) -> None:
    use_transport(
        monkeypatch,
        FakeTransport(
            {
                "rankings": [
                    {"index": 99, "logit": 1.0},
                    {"index": -1, "logit": 1.0},
                    {"index": "2", "logit": 1.0},
                    {"index": True, "logit": 1.0},
                    {"index": 2, "logit": 0.5},
                    {"index": 4, "logit": "not-a-number"},
                    {"index": 6, "logit": 0.1},
                ]
            }
        ),
    )
    result = control_matching.suggest_controls(INCIDENT, CONTROLS, FRAMEWORKS)
    assert [item.control_id for item in result] == [CONTROLS[2].id, CONTROLS[6].id]


def test_no_controls_skips_api_call(monkeypatch) -> None:
    transport = FakeTransport({"rankings": []})
    use_transport(monkeypatch, transport)
    assert control_matching.suggest_controls(INCIDENT, [], FRAMEWORKS) == []
    assert transport.calls == []


def test_failures_return_empty_list(monkeypatch) -> None:
    failures = [
        FakeTransport(error=URLError("network down")),
        FakeTransport(error=TimeoutError("timed out")),
        FakeTransport(error=ValueError("invalid json")),
        FakeTransport(response={"rankings": "not-a-list"}),
        FakeTransport(response={}),
        FakeTransport(response={"rankings": [{"index": 0}]}),
        FakeTransport(response=["not", "a", "dict"]),
    ]
    for transport in failures:
        use_transport(monkeypatch, transport)
        assert control_matching.suggest_controls(INCIDENT, CONTROLS, FRAMEWORKS) == []


def test_service_does_not_use_database(monkeypatch) -> None:
    def forbidden_session(*args, **kwargs):
        raise AssertionError("service must not open a database session")

    monkeypatch.setattr(
        "backend.core.database.SessionLocal", forbidden_session, raising=False
    )
    use_transport(monkeypatch, FakeTransport({"rankings": [{"index": 1, "logit": 1.0}]}))
    result = control_matching.suggest_controls(INCIDENT, CONTROLS, FRAMEWORKS)
    assert [item.control_id for item in result] == [CONTROLS[1].id]
    assert not hasattr(control_matching, "ControlMapping")
