import type { Metadata } from "next";

import { RiskBridgeLanding } from "@/components/landing/riskbridge-landing";

export const metadata: Metadata = {
  title: "RiskBridge — GRC Intelligence",
  description:
    "Turn security signals into compliance intelligence with tenant-scoped risk management and AI-assisted NIST CSF 2.0 and ISO/IEC 27001:2022 control mapping.",
};

export default function Home() {
  return <RiskBridgeLanding />;
}
