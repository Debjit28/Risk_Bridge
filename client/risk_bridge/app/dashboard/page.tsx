import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { GrcOverview } from "@/components/dashboard/grc-overview";

export const metadata: Metadata = {
  title: "Overview · RiskBridge",
  description: "Authenticated GRC overview from real tenant data.",
};

export default function DashboardPage() {
  return (
    <SessionGuard>
      <DashboardShell title="Overview" subtitle="Security & compliance posture">
        <GrcOverview />
      </DashboardShell>
    </SessionGuard>
  );
}
