import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RiskMatrixPage } from "@/components/dashboard/risk-matrix-page";

export const metadata: Metadata = {
  title: "Risk Matrix · RiskBridge",
  description: "5×5 risk matrix from real tenant risks.",
};

export default function RiskMatrixRoute() {
  return (
    <SessionGuard>
      <DashboardShell title="Risk Matrix" subtitle="Likelihood × Impact assessment">
        <RiskMatrixPage />
      </DashboardShell>
    </SessionGuard>
  );
}
