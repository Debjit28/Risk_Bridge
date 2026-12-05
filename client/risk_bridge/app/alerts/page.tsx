import type { Metadata } from "next";

import { AlertsPage } from "@/components/alerts/alerts-page";
import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Security Alerts · RiskBridge",
  description: "Tenant-scoped persisted security alerts.",
};

export default function AlertsRoute() {
  return (
    <SessionGuard>
      <DashboardShell title="Security Alerts" subtitle="Persisted security evidence">
        <AlertsPage />
      </DashboardShell>
    </SessionGuard>
  );
}
