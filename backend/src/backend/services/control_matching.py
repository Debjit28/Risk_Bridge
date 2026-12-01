import json
import uuid
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from urllib.error import URLError
from urllib.request import Request, urlopen

from backend.core.config import settings
from backend.models.control import Control
from backend.models.framework import Framework
from backend.models.incident import Incident

RERANK_URL = (
    "https://ai.api.nvidia.com/v1/retrieval/nvidia/"
    "nemotron-3.5-rerank-8b/reranking"
)
MODEL = "nvidia/nemotron-3.5-rerank-8b"
TIMEOUT_SECONDS = 10
TOP_N = 5


@dataclass(frozen=True)
class ControlSuggestion:
    control_id: uuid.UUID
    framework: str
    control_code: str
    title: str
    logit: float


def _framework_for(
    control: Control,
    frameworks: Mapping[uuid.UUID, Framework] | None,
) -> Framework | None:
    if frameworks is not None and control.framework_id in frameworks:
        return frameworks[control.framework_id]
    return getattr(control, "framework", None)


def _passage_text(control: Control, framework: Framework | None) -> str:
    name = getattr(framework, "name", "") or ""
    version = getattr(framework, "version", "") or ""
    return (
        f"{name} {version} {control.control_code}: "
        f"{control.title}. {control.description}"
    )


def _post_json(payload: dict) -> dict:
    request = Request(
        RERANK_URL,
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


def suggest_controls(
    incident: Incident,
    controls: Sequence[Control],
    frameworks: Mapping[uuid.UUID, Framework] | None = None,
) -> list[ControlSuggestion]:
    """Return up to five reranked controls; never writes to the database."""
    if not controls:
        return []

    query = f"{incident.title}. {incident.description}"
    passages = [
        {"text": _passage_text(control, _framework_for(control, frameworks))}
        for control in controls
    ]
    payload = {
        "model": MODEL,
        "query": {"text": query},
        "passages": passages,
    }

    try:
        response = _post_json(payload)
    except (URLError, OSError, TimeoutError, ValueError):
        return []

    if not isinstance(response, dict):
        return []
    rankings = response.get("rankings")
    if not isinstance(rankings, list):
        return []

    suggestions: list[ControlSuggestion] = []
    for item in rankings:
        if not isinstance(item, dict):
            continue
        index = item.get("index")
        logit = item.get("logit")
        if (
            not isinstance(index, int)
            or isinstance(index, bool)
            or index < 0
            or index >= len(controls)
        ):
            continue
        if not isinstance(logit, (int, float)) or isinstance(logit, bool):
            continue

        control = controls[index]
        framework = _framework_for(control, frameworks)
        suggestions.append(
            ControlSuggestion(
                control_id=control.id,
                framework=_passage_framework_label(framework),
                control_code=control.control_code,
                title=control.title,
                logit=float(logit),
            )
        )
        if len(suggestions) == TOP_N:
            break
    return suggestions


def _passage_framework_label(framework: Framework | None) -> str:
    name = getattr(framework, "name", "") or ""
    version = getattr(framework, "version", "") or ""
    return f"{name} {version}".strip()
