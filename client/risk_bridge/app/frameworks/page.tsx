import type { Metadata } from "next";

import { SessionGuard } from "@/components/auth/session-guard";
import { FrameworksPage } from "@/components/dashboard/frameworks-page";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Frameworks · RiskBridge",
  description: "NIST CSF 2.0 and ISO/IEC 27001:2022 reference catalogs.",
};

export default function FrameworksRoute() {
  return (
    <SessionGuard>
      <DashboardShell title="Frameworks" subtitle="Versioned reference catalogs">
        <FrameworksPage />
      </DashboardShell>
    </SessionGuard>
  );
}
