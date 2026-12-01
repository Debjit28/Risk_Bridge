import json
from urllib.error import URLError

from backend.core.config import settings
from backend.schemas.demo import AlertContext, DemoControlSuggestion
from backend.services import insights

CONTEXT = AlertContext(
    description="Repeated failed SSH authentication attempts",
    rule_id="5501",
    rule_level=7,
    agent_name="prod-db-server",
    agent_id="001",
    timestamp="2026-12-02T10:30:00Z",
    event_details={"srcip": "198.51.100.23"},
)
SUGGESTIONS = [
    DemoControlSuggestion(
        framework_name="NIST CSF",
        framework_version="2.0",
        control_code="DE.CM-01",
        title="Continuous Monitoring",
        description="Official NIST outcome text.",
        logit=-2.93,
    )
]

VALID_RESULT = {
    "business_summary": "A synthetic alert was reviewed. The evidence shows repeated failed logins. If access was gained, availability or confidentiality could be affected.",
    "observed_facts": ["Repeated failed SSH logins were detected."],
    "potential_business_impact": ["Possible service disruption if the endpoint is compromised."],
    "recommended_actions": {
        "immediate": ["Review authentication logs."],
        "investigate": ["Determine whether any login succeeded."],
        "prevent_recurrence": ["Enforce rate limiting."],
    },
    "compliance_status": "FABRICATED FIELD",
    "api_key": "FABRICATED KEY",
}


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


def chat_response(content: str) -> dict:
    return {"choices": [{"message": {"role": "assistant", "content": content}}]}


def test_bolt_analysis_is_validated_and_grounded(monkeypatch) -> None:
    transport = FakeTransport(chat_response(json.dumps(VALID_RESULT)))
    monkeypatch.setattr(insights, "_post_json", transport)
    monkeypatch.setattr(settings, "nvidia_ai_api_key", "SENTINEL_SECRET_KEY")

    analysis = insights.analyze_event(CONTEXT, SUGGESTIONS)

    assert analysis is not None
    data = analysis.model_dump()
    assert data["business_summary"].startswith("A synthetic alert")
    assert data["observed_facts"] == ["Repeated failed SSH logins were detected."]
    assert data["recommended_actions"]["immediate"] == ["Review authentication logs."]
    assert "compliance_status" not in data
    assert "api_key" not in data
    assert "SENTINEL_SECRET_KEY" not in json.dumps(data)

    payload = transport.calls[0]
    assert payload["model"] == "nvidia/nemotron-3.5-bolt-e4b"
    assert payload["stream"] is False
    assert payload["temperature"] == 0
    prompt = payload["messages"][1]["content"]
    assert "Repeated failed SSH authentication attempts" in prompt
    assert "5501" in prompt
    assert "prod-db-server" in prompt
    assert "DE.CM-01" in prompt
    assert "srcip: 198.51.100.23" in prompt


def test_fenced_json_is_accepted_and_lists_are_capped(monkeypatch) -> None:
    result = dict(VALID_RESULT)
    result["observed_facts"] = [f"fact {index}" for index in range(8)]
    result["recommended_actions"] = {
        "immediate": [f"action {index}" for index in range(9)],
        "investigate": [],
        "prevent_recurrence": [],
    }
    transport = FakeTransport(chat_response(f"```json\n{json.dumps(result)}\n```"))
    monkeypatch.setattr(insights, "_post_json", transport)

    analysis = insights.analyze_event(CONTEXT, SUGGESTIONS)

    assert analysis is not None
    assert len(analysis.observed_facts) == 5
    assert len(analysis.recommended_actions.immediate) == 4


def test_invalid_json_returns_none(monkeypatch) -> None:
    monkeypatch.setattr(
        insights, "_post_json", FakeTransport(chat_response("not json"))
    )
    assert insights.analyze_event(CONTEXT, SUGGESTIONS) is None


def test_network_failure_returns_none(monkeypatch) -> None:
    monkeypatch.setattr(
        insights, "_post_json", FakeTransport(error=URLError("offline"))
    )
    assert insights.analyze_event(CONTEXT, SUGGESTIONS) is None


def test_malformed_chat_response_returns_none(monkeypatch) -> None:
    monkeypatch.setattr(insights, "_post_json", FakeTransport(response={}))
    assert insights.analyze_event(CONTEXT, SUGGESTIONS) is None
