"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { protectedFetch } from "@/lib/api";
import { IMPACT_LABELS, LIKELIHOOD_LABELS, type RiskLevel } from "@/lib/risk";
import { cn } from "@/lib/utils";

type RiskRecord = {
  id: string;
  incident_id: string | null;
  title: string;
  description: string;
  likelihood: number;
  impact: number;
  risk_score: number;
  risk_level: RiskLevel;
};

type IncidentRecord = { id: string; title: string; status: string };

type MatrixRisk = RiskRecord & {
  incident_title: string | null;
  incident_status: string | null;
};

type Mode = "active" | "historical";

const levelStyles: Record<RiskLevel, string> = {
  LOW: "border-ink-700 bg-white/[0.04] text-ink-300",
  MEDIUM: "border-sky-300/20 bg-sky-400/10 text-sky-200",
  HIGH: "border-amber-300/20 bg-amber-400/10 text-amber-100",
  CRITICAL: "border-rose-300/20 bg-rose-400/10 text-rose-100",
};

export function RiskMatrixPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode") === "historical" ? "historical" : "active";
  const focusedIncident = searchParams.get("incident");
  const requestedLikelihood = Number(searchParams.get("likelihood"));
  const requestedImpact = Number(searchParams.get("impact"));
  const [risks, setRisks] = useState<RiskRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [mode, setMode] = useState<Mode>(requestedMode);
  const [selected, setSelected] = useState<{ likelihood: number; impact: number } | null>(
    requestedLikelihood >= 1 && requestedLikelihood <= 5 && requestedImpact >= 1 && requestedImpact <= 5
      ? { likelihood: requestedLikelihood, impact: requestedImpact }
      : null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [riskResponse, incidentResponse] = await Promise.all([
        protectedFetch("/risks"),
        protectedFetch("/incidents"),
      ]);
      if (riskResponse.status === 401 || incidentResponse.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!riskResponse.ok) throw new Error("Could not load risks.");
      setRisks((await riskResponse.json()) as RiskRecord[]);
      if (incidentResponse.ok) setIncidents((await incidentResponse.json()) as IncidentRecord[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load risks.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setMode(requestedMode);
  }, [requestedMode]);

  useEffect(() => {
    if (
      requestedLikelihood >= 1 && requestedLikelihood <= 5 &&
      requestedImpact >= 1 && requestedImpact <= 5
    ) {
      setSelected({ likelihood: requestedLikelihood, impact: requestedImpact });
    }
  }, [requestedLikelihood, requestedImpact]);

  const incidentsById = new Map(incidents.map((incident) => [incident.id, incident]));
  const assessed: MatrixRisk[] = risks
    .filter((risk) => risk.incident_id && incidentsById.has(risk.incident_id))
    .map((risk) => {
      const incident = incidentsById.get(risk.incident_id!)!;
      return {
        ...risk,
        incident_title: incident.title,
        incident_status: incident.status,
      };
    });
  const visible = assessed.filter((risk) =>
    mode === "historical"
      ? risk.incident_status === "RESOLVED"
      : risk.incident_status !== "RESOLVED",
  );

  function inCell(likelihood: number, impact: number) {
    return visible.filter(
      (risk) => risk.likelihood === likelihood && risk.impact === impact,
    );
  }

  const selectedRisks = selected ? inCell(selected.likelihood, selected.impact) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">Risk Management</p>
          <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-ink-100">
            {mode === "active" ? "Active Risk Matrix" : "Historical Risk Matrix"}
          </h2>
          <p className="mt-1 text-[12px] text-ink-300">
            Counts are assessed incidents at Likelihood × Impact. Resolved incidents are excluded when active.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("active")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11px]",
              mode === "active" ? "border-sky-300/30 bg-sky-400/10 text-sky-100" : "border-ink-700 text-ink-300",
            )}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setMode("historical")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11px]",
              mode === "historical" ? "border-sky-300/30 bg-sky-400/10 text-sky-100" : "border-ink-700 text-ink-300",
            )}
          >
            Historical
          </button>
        </div>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">{error}</section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-ink-300">Loading risk matrix…</section>
      ) : visible.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-ink-100">
            {mode === "active" ? "Create or assess risks to populate the matrix." : "No resolved assessed incidents yet."}
          </p>
          <p className="mt-2 text-[12px] text-ink-300">
            {mode === "active"
              ? "Assessed active incidents appear in their likelihood × impact cell."
              : "Resolved assessed incidents remain in historical view."}
          </p>
        </section>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
          <section className="rb-glass rounded-2xl p-5">
            <div className="mb-3 text-center text-[10px] tracking-[0.14em] text-ink-300 uppercase">Impact →</div>
            <div className="space-y-1">
              {[5, 4, 3, 2, 1].map((likelihood) => (
                <div key={likelihood} className="grid grid-cols-[110px_repeat(5,1fr)] gap-1">
                  <div className="flex items-center pr-2 text-right text-[10px] leading-tight text-ink-300">
                    {likelihood} — {LIKELIHOOD_LABELS[likelihood]}
                  </div>
                  {[1, 2, 3, 4, 5].map((impact) => {
                    const cell = inCell(likelihood, impact);
                    const active = selected?.likelihood === likelihood && selected?.impact === impact;
                    return (
                      <button
                        type="button"
                        key={impact}
                        onClick={() => setSelected({ likelihood, impact })}
                        className={cn(
                          "flex h-16 flex-col items-center justify-center rounded-lg border transition-colors",
                          cell.length ? levelStyles[cell[0].risk_level] : "border-ink-800 bg-white/[0.015] text-ink-600",
                          active && "ring-1 ring-sky-300/60",
                        focusedIncident && cell.some((risk) => risk.incident_id === focusedIncident) && "ring-1 ring-sky-300",
                        )}
                      >
                        <span className="font-mono text-[12px]">{cell.length || "·"}</span>
                        <span className="text-[9px] opacity-70">{likelihood * impact}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1 pl-[111px]">
              {[1, 2, 3, 4, 5].map((impact) => (
                <span key={impact} className="text-center text-[9px] text-ink-300">
                  {impact} — {IMPACT_LABELS[impact]}
                </span>
              ))}
            </div>
          </section>

          <section className="rb-glass rounded-2xl p-5">
            <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">Cell details</p>
            {!selected ? (
              <p className="mt-4 text-[12px] text-ink-300">Select a matrix cell to inspect its incidents.</p>
            ) : (
              <>
                <h3 className="mt-2 font-heading text-[14px] text-ink-100">
                  {LIKELIHOOD_LABELS[selected.likelihood]} × {IMPACT_LABELS[selected.impact]}
                </h3>
                <p className="mt-1 text-[11px] text-ink-300">Score {selected.likelihood * selected.impact}</p>
                <div className="mt-4 space-y-2">
                  {selectedRisks.map((risk) => (
                    <div key={risk.id} className="rounded-xl border border-ink-700 bg-white/[0.02] p-3">
                      <p className="text-[12px] text-ink-100">{risk.incident_title ?? risk.title}</p>
                      <p className="mt-1 font-mono text-[10px] text-ink-300">
                        {risk.risk_score} · {risk.risk_level} · {risk.incident_status}
                      </p>
                      <Link href={`/incidents?incident=${risk.incident_id}`} className="mt-2 inline-block text-[11px] text-sky-200 hover:underline">
                        Open Incident
                      </Link>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
