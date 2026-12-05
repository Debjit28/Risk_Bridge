import hashlib
import json
from datetime import UTC, datetime

from backend.schemas.demo import AlertContext

DETAIL_KEYS = (
    "srcip",
    "dstip",
    "srcuser",
    "dstuser",
    "attempts",
    "program",
    "action",
    "status",
    "reason",
    "file",
)
WIN_EVENT_KEYS = (
    "image",
    "targetFilename",
    "subjectUserName",
    "targetUserName",
    "eventID",
    "sourceIp",
    "destinationIp",
)


def _as_dict(value: object) -> dict:
    return value if isinstance(value, dict) else {}


def _unwrap_source(payload: dict) -> dict:
    """Accept Elastic-style Wazuh exports that wrap the alert in _source."""
    source = payload.get("_source")
    return source if isinstance(source, dict) else payload


def _optional_int(value: object) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _alert_identity(source: dict, description: str, rule_id: str | None) -> str:
    for key in ("id", "wazuh_alert_id", "_id"):
        value = source.get(key)
        if value not in (None, "") and str(value).strip():
            return str(value).strip()[:255]
    if rule_id:
        return rule_id[:255]
    fingerprint = hashlib.sha256(
        "|".join([description, rule_id or "", json.dumps(source.get("data"), sort_keys=True, default=str)]).encode("utf-8")
    ).hexdigest()[:16]
    return f"generated-{fingerprint}"


def parse_alert(payload: dict) -> AlertContext:
    """Normalize a Wazuh-style JSON alert into bounded structured context."""
    source = _unwrap_source(payload)
    rule = _as_dict(source.get("rule"))
    agent = _as_dict(source.get("agent"))
    description = str(
        rule.get("description")
        or source.get("description")
        or source.get("message")
        or ""
    ).strip()
    rule_id = str(rule.get("id") or source.get("rule_id") or "").strip() or None
    level = rule.get("level") if "level" in rule else source.get("rule_level")

    data = _as_dict(source.get("data"))
    details = {
        key: str(data[key]).strip()
        for key in DETAIL_KEYS
        if key in data and data[key] not in (None, "") and str(data[key]).strip()
    }
    win_eventdata = _as_dict(_as_dict(data.get("win")).get("eventdata"))
    for key in WIN_EVENT_KEYS:
        value = win_eventdata.get(key)
        if value not in (None, "") and str(value).strip():
            details[key] = str(value).strip()
    if source.get("location") and str(source["location"]).strip():
        details["location"] = str(source["location"]).strip()

    return AlertContext(
        wazuh_alert_id=_alert_identity(source, description, rule_id),
        description=description,
        rule_id=rule_id,
        rule_level=_optional_int(level),
        agent_id=str(agent.get("id") or source.get("agent_id") or "").strip() or None,
        agent_name=str(agent.get("name") or source.get("agent_name") or "").strip()
        or None,
        timestamp=str(source.get("timestamp") or "").strip() or None,
        event_details=dict(list(details.items())[:8]),
    )


def event_timestamp(value: str | None) -> datetime:
    if value:
        try:
            return datetime.fromisoformat(value)
        except ValueError:
            pass
    return datetime.now(UTC)


def usable_context(context: AlertContext) -> bool:
    return bool(context.description or context.rule_id)
