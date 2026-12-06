"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ScanReport } from "@/components/analysis/scan-report";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { protectedFetch } from "@/lib/api";
import type { AnalysisScan } from "@/lib/analysis";
import { cn } from "@/lib/utils";

type IncidentRecord = {
  id: string;
  organization_id: string;
  alert_id: string | null;
  title: string;
  description: string;
  severity: string;
  status: string;
};

type MappingRecord = {
  id: string;
  status: string;
  framework_name: string;
  framework_version: string;
  control_code: string;
  control_title: string;
  control_description: string;
};

function severityStyle(value: string): string {
  if (value === "CRITICAL") return "border-ink-600 bg-ink-800 text-ink-100!";
  if (value === "HIGH") return "border-ink-600 bg-ink-800 text-ink-100!";
  if (value === "MEDIUM") return "border-ink-600 bg-ink-800 text-ink-100!";
  return "border-ink-700 bg-ink-900 text-ink-300!";
}

export function IncidentsPage() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [mappings, setMappings] = useState<MappingRecord[]>([]);
  const [savedAnalysis, setSavedAnalysis] = useState<AnalysisScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/incidents");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error("Could not load incidents.");
      setIncidents((await response.json()) as IncidentRecord[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load incidents.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openIncident(incident: IncidentRecord) {
    setSelected(incident);
    setMappings([]);
    setSavedAnalysis(null);
    setMappingLoading(true);
    try {
      const analysisResponse = await protectedFetch(
        `/incidents/${incident.id}/analysis`,
      );
      if (analysisResponse.ok) {
        setSavedAnalysis((await analysisResponse.json()) as AnalysisScan | null);
      }
      const response = await protectedFetch(
        `/incidents/${incident.id}/control-mappings`,
      );
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (response.ok) setMappings((await response.json()) as MappingRecord[]);
    } catch {
      setError("Could not load control mappings for this incident.");
    } finally {
      setMappingLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] tracking-[0.22em] text-ink-100 uppercase">
          Security
        </p>
        <h2 className="mt-2 font-sans text-2xl tracking-[-0.03em] text-ink-100">
          Incidents
        </h2>
        <p className="mt-1 text-[12px] text-ink-300">
          Human-confirmed incidents created from security alerts.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-ink-600 bg-ink-900 p-5 text-[12px] text-ink-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-ink-400">
          Loading incidents…
        </section>
      ) : incidents.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-sans text-[15px] text-ink-100">
            No incidents have been created yet.
          </p>
          <p className="mt-2 text-[12px] text-ink-300">
            Convert a security alert from the Alerts page to create one.
          </p>
        </section>
      ) : (
        <section className="rb-glass overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink-700 text-[10px] tracking-[0.12em] text-ink-300 uppercase">
                  <th className="px-5 py-3 font-medium">Incident</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Alert</th>
                  <th className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-700">
                {incidents.map((incident) => (
                  <tr key={incident.id} className="text-[12px]">
                    <td className="max-w-[340px] px-5 py-3.5">
                      <p className="truncate text-ink-200">{incident.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-300">
                        {incident.description}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="outline" className={cn("h-5 px-2 text-[9px] uppercase", severityStyle(incident.severity))}>
                        {incident.severity}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-ink-400">{incident.status}</td>
                    <td className="px-5 py-3.5 font-mono text-[10px] text-ink-300">
                      {incident.alert_id?.slice(0, 8) ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openIncident(incident)}
                        className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-[11px] text-ink-300 hover:border-ink-600"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto border-ink-700 bg-[#161617] text-ink-100">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg text-ink-100">
              {selected?.title ?? "Incident details"}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-ink-400">
              {selected?.description}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4">
              <div className="grid gap-2 text-[11px] text-ink-400 sm:grid-cols-3">
                <p>Severity: {selected.severity}</p>
                <p>Status: {selected.status}</p>
                <p>Alert: {selected.alert_id?.slice(0, 8) ?? "—"}</p>
              </div>
              {mappingLoading ? (
                <p className="text-[11px] text-ink-400">
                  Loading saved analysis…
                </p>
              ) : savedAnalysis ? (
                <ScanReport scan={savedAnalysis} incidentId={selected.id} />
              ) : (
                <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
                  <p className="text-[12px] text-ink-300">
                    No saved AI analysis is associated with this incident.
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
                <p className="text-[10px] tracking-[0.14em] text-ink-400 uppercase">
                  Persisted Control Mappings
                </p>
                {mappingLoading ? (
                  <p className="mt-3 text-[11px] text-ink-300">Loading mappings…</p>
                ) : mappings.length ? (
                  <div className="mt-3 space-y-2">
                    {mappings.map((mapping) => (
                      <div key={mapping.id} className="rounded-lg border border-ink-700 bg-[#161617]/70 p-3">
                        <p className="font-mono text-[11px] text-ink-100">
                          {mapping.control_code}
                        </p>
                        <p className="mt-1 text-[12px] text-ink-200">
                          {mapping.control_title}
                        </p>
                        <p className="mt-1 text-[10px] text-ink-300">
                          {mapping.framework_name} {mapping.framework_version} ·{" "}
                          {mapping.status}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[11px] text-ink-300">
                    No control mappings for this incident.
                  </p>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-ink-700 bg-ink-900 px-4 py-2 text-[12px] text-ink-300"
                >
                  Close
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
