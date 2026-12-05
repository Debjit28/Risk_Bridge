from pydantic import BaseModel, Field


class AlertContext(BaseModel):
    wazuh_alert_id: str | None = None
    description: str
    rule_id: str | None = None
    rule_level: int | None = None
    agent_id: str | None = None
    agent_name: str | None = None
    timestamp: str | None = None
    event_details: dict[str, str] = Field(default_factory=dict)


class DemoControlSuggestion(BaseModel):
    framework_name: str
    framework_version: str
    control_code: str
    title: str
    description: str
    logit: float


class RecommendedActions(BaseModel):
    immediate: list[str] = Field(default_factory=list)
    investigate: list[str] = Field(default_factory=list)
    prevent_recurrence: list[str] = Field(default_factory=list)


class BoltAnalysis(BaseModel):
    business_summary: str = ""
    observed_facts: list[str] = Field(default_factory=list)
    potential_business_impact: list[str] = Field(default_factory=list)
    recommended_actions: RecommendedActions = Field(
        default_factory=RecommendedActions
    )


class DemoScanResponse(BaseModel):
    alert: AlertContext
    candidates_evaluated: int
    model: str
    suggestions: list[DemoControlSuggestion]
    analysis: BoltAnalysis | None = None
    analysis_available: bool = False
    note: str
