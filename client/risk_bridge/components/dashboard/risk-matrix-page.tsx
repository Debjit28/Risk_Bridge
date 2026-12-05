"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { protectedFetch } from "@/lib/api";
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  levelForScore,
  type RiskRecord,
  type RiskLevel,
} from "@/lib/risk";
import { cn } from "@/lib/utils";

const levelStyles: Record<RiskLevel, string> = {
  LOW: "border-white/10 bg-white/[0.04] text-slate-300",
  MEDIUM: "border-sky-300/20 bg-sky-400/10 text-sky-200",
  HIGH: "border-amber-300/20 bg-amber-400/10 text-amber-100",
  CRITICAL: "border-rose-300/20 bg-rose-400/10 text-rose-100",
};

export function RiskMatrixPage() {
  const router = useRouter();
  const [risks, setRisks] = useState<RiskRecord[]>([]);
  const [selected, setSelected] = useState<{ likelihood: number; impact: number } | null>(
    null,
  );
  const [selectedRiskId, setSelectedRiskId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/risks");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error("Could not load risks.");
      setRisks((await response.json()) as RiskRecord[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load risks.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  function risksInCell(likelihood: number, impact: number) {
    return risks.filter(
      (risk) => risk.likelihood === likelihood && risk.impact === impact,
    );
  }

  const selectedRisks = selected
    ? risksInCell(selected.likelihood, selected.impact)
    : [];
  const focusedRisk = selectedRisks.find((risk) => risk.id === selectedRiskId);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Risk Management
        </p>
        <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
          5×5 Risk Matrix
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">
          Real stored risks placed by analyst-assessed likelihood and impact.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-slate-400">
          Loading risk matrix…
        </section>
      ) : risks.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-slate-100">
            Create or assess risks to populate the matrix.
          </p>
          <p className="mt-2 text-[12px] text-slate-500">
            Assessed risks appear in their likelihood × impact cell.
          </p>
        </section>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
          <section className="rb-glass rounded-2xl p-5">
            <div className="mb-3 text-center text-[10px] tracking-[0.14em] text-slate-500 uppercase">
              Impact →
            </div>
            <div className="space-y-1">
              {[5, 4, 3, 2, 1].map((likelihood) => (
                <div
                  key={likelihood}
                  className="grid grid-cols-[110px_repeat(5,1fr)] gap-1"
                >
                  <div className="flex items-center pr-2 text-right text-[10px] leading-tight text-slate-500">
                    {likelihood} — {LIKELIHOOD_LABELS[likelihood]}
                  </div>
                  {[1, 2, 3, 4, 5].map((impact) => {
                    const cellRisks = risksInCell(likelihood, impact);
                    const level = levelForScore(likelihood * impact);
                    const active = selected?.likelihood === likelihood && selected?.impact === impact;
                    return (
                      <button
                        type="button"
                        key={impact}
                        onClick={() => {
                          setSelected({ likelihood, impact });
                          setSelectedRiskId(cellRisks[0]?.id ?? null);
                        }}
                        className={cn(
                          "flex h-16 flex-col items-center justify-center rounded-lg border transition-colors",
                          cellRisks.length ? levelStyles[level] : "border-white/[0.05] bg-white/[0.015] text-slate-700",
                          active && "ring-1 ring-sky-300/60",
                        )}
                      >
                        <span className="font-mono text-[12px]">
                          {cellRisks.length || "·"}
                        </span>
                        <span className="text-[9px] opacity-70">
                          {likelihood * impact}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1 pl-[111px]">
              {[1, 2, 3, 4, 5].map((impact) => (
                <span key={impact} className="text-center text-[9px] text-slate-600">
                  {impact} — {IMPACT_LABELS[impact]}
                </span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 border-t border-white/[0.06] pt-4 text-[10px]">
              {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as RiskLevel[]).map((level) => (
                <span key={level} className={cn("rounded border px-2 py-1", levelStyles[level])}>
                  {level}
                </span>
              ))}
              <span className="text-slate-600">Score = Likelihood × Impact</span>
            </div>
          </section>

          <section className="rb-glass rounded-2xl p-5">
            <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
              Cell details
            </p>
            {!selected ? (
              <p className="mt-4 text-[12px] text-slate-500">
                Select a matrix cell to inspect its risks.
              </p>
            ) : (
              <>
                <h3 className="mt-2 font-heading text-[14px] text-white">
                  {LIKELIHOOD_LABELS[selected.likelihood]} ×{" "}
                  {IMPACT_LABELS[selected.impact]}
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  Score {selected.likelihood * selected.impact} ·{" "}
                  {levelForScore(selected.likelihood * selected.impact)}
                </p>
                <div className="mt-4 space-y-2">
                  {selectedRisks.map((risk) => (
                    <button
                      type="button"
                      key={risk.id}
                      onClick={() => setSelectedRiskId(risk.id)}
                      className={cn(
                        "w-full rounded-xl border p-3 text-left transition-colors",
                        selectedRiskId === risk.id
                          ? "border-sky-300/30 bg-sky-400/[0.06]"
                          : "border-white/[0.07] bg-white/[0.02]",
                      )}
                    >
                      <p className="text-[12px] text-slate-100">{risk.title}</p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        {risk.likelihood} × {risk.impact} = {risk.risk_score} ·{" "}
                        {risk.risk_level}
                      </p>
                    </button>
                  ))}
                </div>
                {focusedRisk ? (
                  <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <p className="text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                      Description
                    </p>
                    <p className="mt-2 text-[12px] leading-5 text-slate-300">
                      {focusedRisk.description}
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
