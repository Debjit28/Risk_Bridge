import type { Metadata } from "next";

import { ScanHistory } from "@/components/analysis/scan-history";
import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Scan History · RiskBridge",
  description: "Saved AI GRC analyses.",
};

export default function ScanHistoryPage() {
  return (
    <SessionGuard>
      <DashboardShell
        title="Scan History"
        subtitle="Saved analyses — reopened without calling NVIDIA"
      >
        <ScanHistory />
      </DashboardShell>
    </SessionGuard>
  );
}
