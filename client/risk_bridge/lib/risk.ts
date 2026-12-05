export const LIKELIHOOD_LABELS: Record<number, string> = {
  1: "Rare",
  2: "Unlikely",
  3: "Possible",
  4: "Likely",
  5: "Almost Certain",
};

export const IMPACT_LABELS: Record<number, string> = {
  1: "Insignificant",
  2: "Minor",
  3: "Moderate",
  4: "Major",
  5: "Severe",
};

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export function levelForScore(score: number): RiskLevel {
  if (score <= 4) return "LOW";
  if (score <= 9) return "MEDIUM";
  if (score <= 16) return "HIGH";
  return "CRITICAL";
}

export type RiskRecord = {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  likelihood: number;
  impact: number;
  risk_score: number;
  risk_level: string;
};
