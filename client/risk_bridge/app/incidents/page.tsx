import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { IncidentsPage } from "@/components/incidents/incidents-page";

export const metadata: Metadata = {
  title: "Incidents · RiskBridge",
  description: "Tenant-scoped incident triage records.",
};

export default function IncidentsRoute() {
  return (
    <SessionGuard>
      <DashboardShell title="Incidents" subtitle="Human-confirmed security incidents">
        <IncidentsPage />
      </DashboardShell>
    </SessionGuard>
  );
}
