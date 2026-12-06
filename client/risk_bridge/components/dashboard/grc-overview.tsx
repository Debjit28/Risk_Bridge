"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { protectedFetch } from "@/lib/api";
import type { DashboardMetrics, RiskLevel } from "@/lib/dashboard";
import { IMPACT_LABELS, LIKELIHOOD_LABELS } from "@/lib/risk";
import { cn } from "@/lib/utils";

const levelStyles: Record<RiskLevel, string> = {
  LOW: "border-ink-700 bg-ink-900 text-ink-400",
  MEDIUM: "border-ink-600 bg-ink-850 text-ink-300",
  HIGH: "border-ink-500 bg-ink-700 text-ink-100",
  CRITICAL: "border-ink-400 bg-ink-600 text-ink-100",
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
          <p className="text-[9px] tracking-[0.22em] text-ink-100 uppercase">
            {eyebrow}
          </p>
          <h3 className="mt-2 font-sans text-[15px] text-ink-100">{title}</h3>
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
      <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-ink-400">
        Loading GRC overview…
      </section>
    );
  }

  if (error || !metrics) {
    return (
      <section className="rounded-2xl border border-ink-600 bg-ink-900 p-5 text-[12px] text-ink-100">
        {error || "Dashboard data is unavailable."}
      </section>
    );
  }

  const cards = [
    { label: "Active Incidents", value: metrics.security.active_incidents ?? 0, href: "/incidents" },
    { label: "Critical Active Risks", value: metrics.risks.active_critical ?? 0, href: "/risk-matrix" },
    { label: "Open Security Alerts", value: metrics.security.open_alerts ?? metrics.security.alerts, href: "/alerts" },
    { label: "Resolved Incidents", value: metrics.security.resolved_incidents ?? 0, href: "/incidents" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-ink-100 uppercase">
            GRC Overview
          </p>
          <h2 className="mt-2 font-sans text-2xl tracking-[-0.03em] text-ink-100">
            Security &amp; compliance posture
          </h2>
          <p className="mt-1 text-[12px] text-ink-500">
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
            <p className="text-[11px] tracking-[0.08em] text-ink-400 uppercase">
              {card.label}
            </p>
            <p className="mt-4 font-sans text-4xl tracking-[-0.04em] text-ink-100">
              {card.value}
            </p>
          </Link>
        ))}
      </div>

      <Panel
        eyebrow="Framework reference"
        title="Cataloged controls"
        action={
          <Link href="/frameworks" className="text-[11px] text-ink-100 hover:underline">
            Inspect catalog
          </Link>
        }
      >
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
            <p className="text-[11px] text-ink-500">NIST CSF 2.0</p>
            <p className="mt-2 font-sans text-2xl text-ink-100">
              {metrics.framework_catalog.nist}
            </p>
            <p className="text-[10px] text-ink-500">active outcomes</p>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
            <p className="text-[11px] text-ink-500">ISO/IEC 27001:2022</p>
            <p className="mt-2 font-sans text-2xl text-ink-100">
              {metrics.framework_catalog.iso}
            </p>
            <p className="text-[10px] text-ink-500">Annex A controls</p>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
            <p className="text-[11px] text-ink-400">Total candidates</p>
            <p className="mt-2 font-sans text-2xl text-ink-100">
              {metrics.framework_catalog.total}
            </p>
            <p className="text-[10px] text-ink-500">reference catalog size</p>
          </div>
        </div>
        <p className="mt-3 text-[10px] text-ink-500">
          Catalog size is not compliance coverage.
        </p>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel eyebrow="Risk analysis" title="Active Incidents by Risk Level">
          <div className="mt-4 flex h-56 items-stretch gap-3">
            {metrics.risk_distribution.map((item) => {
              const max = Math.max(1, ...metrics.risk_distribution.map((d) => d.count));
              return (
                <div
                  key={item.level}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${item.level}: ${item.count}`}
                >
                  <span className="text-[11px] text-ink-300">{item.count}</span>
                  <div className="flex h-full w-full max-w-12 items-end rounded-t bg-ink-900">
                    <div
                      className="w-full rounded-t bg-ink-500"
                      style={{ height: `${Math.round((item.count / max) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-ink-500">{item.level}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel
          eyebrow="Risk assessment"
          title="Active Risk Matrix"
          action={
            <Link href="/risk-matrix" className="text-[11px] text-ink-100 hover:underline">
              Open matrix
            </Link>
          }
        >
          <div className="mt-4 space-y-1">
            {[5, 4, 3, 2, 1].map((likelihood) => (
              <div key={likelihood} className="grid grid-cols-[70px_repeat(5,1fr)] gap-1">
                <span className="text-[9px] text-ink-500">{likelihood}</span>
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
                        count ? levelStyles[level] : "border-ink-700 bg-ink-900 text-ink-500",
                      )}
                    >
                      {count || "·"}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-ink-500">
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
                  className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-900 p-3"
                >
                  <span className="font-mono text-[10px] text-ink-500">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-ink-200">
                    {risk.title}
                  </span>
                  <span className="font-mono text-[11px] text-ink-100">
                    {risk.risk_score}
                  </span>
                  <BadgeLevel level={risk.risk_level} />
                </div>
              ))
            ) : (
              <p className="text-[12px] text-ink-500">No risks assessed yet.</p>
            )}
          </div>
        </Panel>

        <Panel eyebrow="Recent" title="Security activity & AI scans">
          <div className="mt-4 space-y-3">
            {metrics.recent_activity.length ? (
              metrics.recent_activity.slice(0, 3).map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-ink-500" />
                  <div>
                    <p className="text-[12px] text-ink-200">{item.description}</p>
                    <p className="text-[10px] text-ink-500">
                      rule {item.rule_id} · level {item.rule_level} · {item.status}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[12px] text-ink-500">No alerts ingested yet.</p>
            )}
            {metrics.recent_scans.length ? (
              <div className="border-t border-ink-700 pt-3">
                <p className="text-[10px] tracking-[0.12em] text-ink-500 uppercase">
                  Your recent scans
                </p>
                {metrics.recent_scans.slice(0, 2).map((scan) => (
                  <p key={scan.id} className="mt-2 text-[11px] text-ink-400">
                    {scan.description} · {scan.status} · {scan.suggestions} mappings
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-ink-500">No saved AI scans yet.</p>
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
