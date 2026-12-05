import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Overview · RiskBridge",
  description: "RiskBridge authenticated GRC overview.",
};

export default function DashboardPage() {
  return (
    <SessionGuard>
      <DashboardShell>
        <DashboardOverview />
      </DashboardShell>
    </SessionGuard>
  );
}
