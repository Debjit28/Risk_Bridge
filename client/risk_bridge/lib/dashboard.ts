export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type DashboardMetrics = {
  risks: {
    total: number;
    open: number;
    low: number;
    medium: number;
    high: number;
    critical: number;
    active_critical?: number;
  };
  security: {
    alerts: number;
    incidents: number;
    active_incidents?: number;
    resolved_incidents?: number;
    open_alerts?: number;
  };
  framework_catalog: { nist: number; iso: number; total: number };
  risk_distribution: { level: RiskLevel; count: number }[];
  risk_matrix: {
    id: string;
    title: string;
    likelihood: number;
    impact: number;
    risk_score: number;
    risk_level: RiskLevel;
    incident_id?: string | null;
    incident_title?: string | null;
    incident_status?: string | null;
  }[];
  top_risks: {
    id: string;
    title: string;
    risk_score: number;
    risk_level: RiskLevel;
  }[];
  recent_activity: {
    id: string;
    description: string;
    rule_id: string;
    rule_level: number;
    status: string;
    timestamp: string;
  }[];
  recent_scans: {
    id: string;
    description: string;
    status: string;
    suggestions: number;
    created_at: string;
  }[];
};
