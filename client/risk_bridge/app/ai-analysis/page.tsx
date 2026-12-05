import type { Metadata } from "next";

import { AiAnalysis } from "@/components/analysis/ai-analysis";
import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "AI GRC Analysis · RiskBridge",
  description: "Authenticated, persisted AI control mapping analysis.",
};

export default function AiAnalysisPage() {
  return (
    <SessionGuard>
      <DashboardShell
        title="AI GRC Analysis"
        subtitle="Persisted alert analysis and control mapping"
      >
        <AiAnalysis />
      </DashboardShell>
    </SessionGuard>
  );
}
