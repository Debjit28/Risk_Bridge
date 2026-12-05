export type AlertContext = {
  wazuh_alert_id: string | null;
  description: string;
  rule_id: string | null;
  rule_level: number | null;
  agent_id: string | null;
  agent_name: string | null;
  timestamp: string | null;
  event_details: Record<string, string>;
};

export type ControlSuggestion = {
  framework_name: string;
  framework_version: string;
  control_code: string;
  title: string;
  description: string;
  logit: number;
};

export type RecommendedActions = {
  immediate: string[];
  investigate: string[];
  prevent_recurrence: string[];
};

export type BoltAnalysis = {
  business_summary: string;
  observed_facts: string[];
  potential_business_impact: string[];
  recommended_actions: RecommendedActions;
};

export type AnalysisScan = {
  id: string;
  organization_id: string;
  initiated_by_user_id: string;
  status: "COMPLETED" | "PARTIAL" | "FAILED";
  security_alert_id: string | null;
  incident_id: string | null;
  alert: AlertContext;
  candidates_evaluated: number;
  rerank_model: string;
  analysis_model: string | null;
  analysis_available: boolean;
  suggestions: ControlSuggestion[];
  analysis: BoltAnalysis | null;
  note: string;
  created_at: string;
};
