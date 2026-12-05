import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RiskRegister } from "@/components/dashboard/risk-register";

export const metadata: Metadata = {
  title: "Risk Register · RiskBridge",
  description: "Tenant-scoped risk assessment register.",
};

export default function RisksPage() {
  return (
    <SessionGuard>
      <DashboardShell
        title="Risk Register"
        subtitle="Assessed risks and treatment status"
      >
        <RiskRegister />
      </DashboardShell>
    </SessionGuard>
  );
}
