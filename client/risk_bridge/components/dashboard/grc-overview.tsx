"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { protectedFetch } from "@/lib/api";
import type { DashboardMetrics, RiskLevel } from "@/lib/dashboard";
import { IMPACT_LABELS, LIKELIHOOD_LABELS } from "@/lib/risk";
import { cn } from "@/lib/utils";

const levelStyles: Record<RiskLevel, string> = {
  LOW: "border-white/10 bg-white/[0.04] text-slate-300",
  MEDIUM: "border-sky-300/20 bg-sky-400/10 text-sky-200",
  HIGH: "border-amber-300/20 bg-amber-400/10 text-amber-100",
  CRITICAL: "border-rose-300/20 bg-rose-400/10 text-rose-100",
};

const chartConfig = {
  count: { label: "Risks", color: "#7dd3fc" },
};

function Panel({
  eyebrow,
  title,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rb-glass rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
            {eyebrow}
          </p>
          <h3 className="mt-2 font-heading text-[15px] text-white">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function GrcOverview() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/dashboard/metrics");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error("Could not load dashboard metrics.");
      setMetrics((await response.json()) as DashboardMetrics);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-slate-400">
        Loading GRC overview…
      </section>
    );
  }

  if (error || !metrics) {
    return (
      <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
        {error || "Dashboard data is unavailable."}
      </section>
    );
  }

  const cards = [
    { label: "Total Risks", value: metrics.risks.total, href: "/risks" },
    { label: "Critical Risks", value: metrics.risks.critical, href: "/risks" },
    { label: "Security Alerts", value: metrics.security.alerts, href: "/alerts" },
    { label: "Incidents", value: metrics.security.incidents, href: "/incidents" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
            GRC Overview
          </p>
          <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
            Security &amp; compliance posture
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Real tenant data — no placeholder metrics.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rb-glass rb-hover rounded-2xl p-5"
          >
            <p className="text-[11px] tracking-[0.08em] text-slate-400 uppercase">
              {card.label}
            </p>
            <p className="mt-4 font-heading text-4xl tracking-[-0.04em] text-white">
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      <Panel
        eyebrow="Framework reference"
        title="Cataloged controls"
        action={
          <Link href="/frameworks" className="text-[11px] text-sky-200 hover:underline">
            Inspect catalog
          </Link>
        }
      >
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
            <p className="text-[11px] text-slate-500">NIST CSF 2.0</p>
            <p className="mt-2 font-heading text-2xl text-white">
              {metrics.framework_catalog.nist}
            </p>
            <p className="text-[10px] text-slate-500">active outcomes</p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
            <p className="text-[11px] text-slate-500">ISO/IEC 27001:2022</p>
            <p className="mt-2 font-heading text-2xl text-white">
              {metrics.framework_catalog.iso}
            </p>
            <p className="text-[10px] text-slate-500">Annex A controls</p>
          </div>
          <div className="rounded-xl border border-sky-300/15 bg-sky-400/[0.05] p-4">
            <p className="text-[11px] text-slate-400">Total candidates</p>
            <p className="mt-2 font-heading text-2xl text-white">
              {metrics.framework_catalog.total}
            </p>
            <p className="text-[10px] text-slate-500">reference catalog size</p>
          </div>
        </div>
        <p className="mt-3 text-[10px] text-slate-600">
          Catalog size is not compliance coverage.
        </p>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel eyebrow="Risk analysis" title="Risks by severity">
          <ChartContainer config={chartConfig} className="mt-4 h-56 w-full">
            <BarChart data={metrics.risk_distribution}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="level" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "#0d1016",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  fontSize: 11,
                }}
              />
              <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel
          eyebrow="Risk assessment"
          title="5×5 Risk Matrix"
          action={
            <Link href="/risk-matrix" className="text-[11px] text-sky-200 hover:underline">
              Open matrix
            </Link>
          }
        >
          <div className="mt-4 space-y-1">
            {[5, 4, 3, 2, 1].map((likelihood) => (
              <div key={likelihood} className="grid grid-cols-[70px_repeat(5,1fr)] gap-1">
                <span className="text-[9px] text-slate-600">{likelihood}</span>
                {[1, 2, 3, 4, 5].map((impact) => {
                  const score = likelihood * impact;
                  const level: RiskLevel =
                    score <= 4
                      ? "LOW"
                      : score <= 9
                        ? "MEDIUM"
                        : score <= 16
                          ? "HIGH"
                          : "CRITICAL";
                  const count = metrics.risk_matrix.filter(
                    (risk) => risk.likelihood === likelihood && risk.impact === impact,
                  ).length;
                  return (
                    <div
                      key={impact}
                      title={`${LIKELIHOOD_LABELS[likelihood]} × ${IMPACT_LABELS[impact]} · ${score}`}
                      className={cn(
                        "grid h-8 place-items-center rounded border text-[10px] font-mono",
                        count ? levelStyles[level] : "border-white/[0.05] bg-white/[0.015] text-slate-700",
                      )}
                    >
                      {count || "·"}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-slate-600">
            Rows: likelihood · Columns: impact. Counts are real stored risks.
          </p>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel eyebrow="Priority" title="Top Risks">
          <div className="mt-4 space-y-2">
            {metrics.top_risks.length ? (
              metrics.top_risks.map((risk, index) => (
                <div
                  key={risk.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
                >
                  <span className="font-mono text-[10px] text-slate-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-slate-200">
                    {risk.title}
                  </span>
                  <span className="font-mono text-[11px] text-sky-200">
                    {risk.risk_score}
                  </span>
                  <BadgeLevel level={risk.risk_level} />
                </div>
              ))
            ) : (
              <p className="text-[12px] text-slate-600">No risks assessed yet.</p>
            )}
          </div>
        </Panel>

        <Panel eyebrow="Recent" title="Security activity & AI scans">
          <div className="mt-4 space-y-3">
            {metrics.recent_activity.length ? (
              metrics.recent_activity.slice(0, 3).map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-sky-300/80" />
                  <div>
                    <p className="text-[12px] text-slate-200">{item.description}</p>
                    <p className="text-[10px] text-slate-500">
                      rule {item.rule_id} · level {item.rule_level} · {item.status}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[12px] text-slate-600">No alerts ingested yet.</p>
            )}
            {metrics.recent_scans.length ? (
              <div className="border-t border-white/[0.06] pt-3">
                <p className="text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  Your recent scans
                </p>
                {metrics.recent_scans.slice(0, 2).map((scan) => (
                  <p key={scan.id} className="mt-2 text-[11px] text-slate-400">
                    {scan.description} · {scan.status} · {scan.suggestions} mappings
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-600">No saved AI scans yet.</p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function BadgeLevel({ level }: { level: RiskLevel }) {
  return (
    <span
      className={cn(
        "rounded border px-2 py-0.5 text-[9px] tracking-[0.1em] uppercase",
        levelStyles[level],
      )}
    >
      {level}
    </span>
  );
}
