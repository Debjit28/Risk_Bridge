import json
from urllib.error import URLError
from urllib.request import Request, urlopen

from backend.core.config import settings
from backend.schemas.demo import (
    AlertContext,
    BoltAnalysis,
    DemoControlSuggestion,
    RecommendedActions,
)

INVOKE_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
MODEL = "nvidia/nemotron-3.5-bolt-e4b"
TIMEOUT_SECONDS = 45
MAX_TOKENS = 800

SYSTEM_PROMPT = (
    "You are a cybersecurity analyst writing for business stakeholders. "
    "Use ONLY the supplied structured alert facts and mapped framework controls. "
    "Strictly separate OBSERVED FACTS from INFERENCE / POTENTIAL IMPACT. "
    "Do not assert a confirmed breach, data theft, attacker access, regulatory "
    "violation, or compliance status unless the supplied evidence explicitly "
    "states it. Do not invent facts, assets, users, addresses, or outcomes. "
    "Return ONLY a JSON object with exactly these keys: business_summary "
    "(string, 2-4 sentences), observed_facts (array of at most 5 strings), "
    "potential_business_impact (array of at most 4 strings), recommended_actions "
    "(object with immediate, investigate, prevent_recurrence; each an array of "
    "at most 4 concise strings). Be practical and concise."
)


def _clean_text(value: object, limit: int = 400) -> str:
    return str(value).strip()[:limit] if isinstance(value, str) else ""


def _clean_list(value: object, limit: int) -> list[str]:
    if not isinstance(value, list):
        return []
    items = [str(item).strip() for item in value if isinstance(item, str) and item.strip()]
    return [item[:300] for item in items][:limit]


def _build_prompt(
    context: AlertContext,
    suggestions: list[DemoControlSuggestion],
) -> str:
    facts = [
        f"description: {context.description}",
        f"rule_id: {context.rule_id or 'not provided'}",
        f"rule_level: {context.rule_level if context.rule_level is not None else 'not provided'}",
        f"agent_name: {context.agent_name or 'not provided'}",
        f"agent_id: {context.agent_id or 'not provided'}",
        f"timestamp: {context.timestamp or 'not provided'}",
    ]
    for key, value in context.event_details.items():
        facts.append(f"{key}: {value}")

    controls = [
        f"{index}. {item.framework_name} {item.framework_version} | "
        f"{item.control_code} | {item.title} | {item.description}"
        for index, item in enumerate(suggestions, 1)
    ]

    return (
        "OBSERVED ALERT FACTS (only these are known):\n"
        + "\n".join(f"- {line}" for line in facts)
        + "\n\nTOP 5 MAPPED FRAMEWORK CONTROLS (reranked, advisory only):\n"
        + "\n".join(controls)
        + "\n\nReturn only the requested JSON object."
    )


def _post_json(payload: dict) -> dict:
    request = Request(
        INVOKE_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.nvidia_ai_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        return json.loads(response.read().decode("utf-8"))


def _extract_content(response: dict) -> str:
    choices = response.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ValueError("No choices in Bolt response")
    message = choices[0].get("message") if isinstance(choices[0], dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    if not isinstance(content, str) or not content.strip():
        raise ValueError("No content in Bolt response")
    return content


def _parse_json(content: str) -> dict:
    text = content.strip()
    if text.startswith("```"):
        parts = text.split("```")
        if len(parts) >= 2:
            text = parts[1].strip()
        if text.lower().startswith("json"):
            text = text[4:].strip()
    data = json.loads(text)
    if not isinstance(data, dict):
        raise TypeError("Bolt response is not a JSON object")
    return data


def analyze_event(
    context: AlertContext,
    suggestions: list[DemoControlSuggestion],
) -> BoltAnalysis | None:
    """Return validated business analysis, or None when NVIDIA is unavailable."""
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": _build_prompt(context, suggestions)},
        ],
        "temperature": 0,
        "top_p": 0.9,
        "max_tokens": MAX_TOKENS,
        "stream": False,
    }

    try:
        data = _parse_json(_extract_content(_post_json(payload)))
    except (URLError, OSError, TimeoutError, ValueError, TypeError, json.JSONDecodeError):
        return None

    actions = data.get("recommended_actions")
    if not isinstance(actions, dict):
        actions = {}

    return BoltAnalysis(
        business_summary=_clean_text(data.get("business_summary"), 1200),
        observed_facts=_clean_list(data.get("observed_facts"), 5),
        potential_business_impact=_clean_list(data.get("potential_business_impact"), 4),
        recommended_actions=RecommendedActions(
            immediate=_clean_list(actions.get("immediate"), 4),
            investigate=_clean_list(actions.get("investigate"), 4),
            prevent_recurrence=_clean_list(actions.get("prevent_recurrence"), 4),
        ),
    )
