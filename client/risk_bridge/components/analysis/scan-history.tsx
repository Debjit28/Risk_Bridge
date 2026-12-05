"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ScanReport } from "@/components/analysis/scan-report";
import { Badge } from "@/components/ui/badge";
import { protectedFetch } from "@/lib/api";
import type { AnalysisScan } from "@/lib/analysis";
import { cn } from "@/lib/utils";

type Status = AnalysisScan["status"];

const statusStyles: Record<Status, string> = {
  COMPLETED: "border-sky-300/25 bg-sky-400/10 text-sky-200!",
  PARTIAL: "border-amber-300/20 bg-amber-400/10 text-amber-100!",
  FAILED: "border-rose-300/20 bg-rose-400/10 text-rose-100!",
};

export function ScanHistory() {
  const router = useRouter();
  const [scans, setScans] = useState<AnalysisScan[]>([]);
  const [selected, setSelected] = useState<AnalysisScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/analysis/scans");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        throw new Error("Could not load scan history.");
      }
      setScans((await response.json()) as AnalysisScan[]);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not load scan history.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openScan(scanId: string) {
    setDetailLoading(true);
    setError("");
    try {
      const response = await protectedFetch(`/analysis/scans/${scanId}`);
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        throw new Error("Could not open that scan.");
      }
      setSelected((await response.json()) as AnalysisScan);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not open that scan.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Intelligence
        </p>
        <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
          Scan History
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">
          Saved analyses are reopened from the database — NVIDIA is never called.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-5 text-[12px] text-slate-400">
          Loading scans…
        </section>
      ) : scans.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-slate-100">
            No scans have been saved yet.
          </p>
          <p className="mt-2 text-[12px] text-slate-500">
            Run an analysis from AI GRC Analysis to see it here.
          </p>
        </section>
      ) : (
        <section className="rb-glass overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-5 py-3 font-medium">Rule</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                  <th className="px-5 py-3 font-medium">Suggestions</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {scans.map((scan) => (
                  <tr
                    key={scan.id}
                    onClick={() => void openScan(scan.id)}
                    className="cursor-pointer text-[12px] transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                      {new Date(scan.created_at).toLocaleString()}
                    </td>
                    <td className="max-w-[260px] truncate px-5 py-3.5 text-slate-200">
                      {scan.alert.description || `Rule ${scan.alert.rule_id ?? "unknown"}`}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-300">
                      {scan.alert.rule_id ?? "—"}
                      <span className="ml-1 text-slate-600">
                        L{scan.alert.rule_level ?? "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {scan.alert.agent_name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sky-200">
                      {scan.suggestions.length}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 px-2 text-[9px] tracking-[0.12em] uppercase",
                          statusStyles[scan.status],
                        )}
                      >
                        {scan.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {detailLoading ? (
        <section className="rb-glass rounded-2xl p-5 text-[12px] text-slate-400">
          Opening saved report…
        </section>
      ) : null}

      {selected ? (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] text-slate-500">Saved report</p>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rb-hover rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300"
            >
              Close report
            </button>
          </div>
          <ScanReport scan={selected} />
        </div>
      ) : null}
    </div>
  );
}
