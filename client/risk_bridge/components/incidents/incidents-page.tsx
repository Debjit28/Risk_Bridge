"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { protectedFetch } from "@/lib/api";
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
  if (value === "CRITICAL") return "border-rose-300/20 bg-rose-400/10 text-rose-100!";
  if (value === "HIGH") return "border-amber-300/20 bg-amber-400/10 text-amber-100!";
  if (value === "MEDIUM") return "border-sky-300/20 bg-sky-400/10 text-sky-200!";
  return "border-white/10 bg-white/[0.03] text-slate-300!";
}

export function IncidentsPage() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [mappings, setMappings] = useState<MappingRecord[]>([]);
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
    setMappingLoading(true);
    try {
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
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Security
        </p>
        <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
          Incidents
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">
          Human-confirmed incidents created from security alerts.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-slate-400">
          Loading incidents…
        </section>
      ) : incidents.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-slate-100">
            No incidents have been created yet.
          </p>
          <p className="mt-2 text-[12px] text-slate-500">
            Convert a security alert from the Alerts page to create one.
          </p>
        </section>
      ) : (
        <section className="rb-glass overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  <th className="px-5 py-3 font-medium">Incident</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Alert</th>
                  <th className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {incidents.map((incident) => (
                  <tr key={incident.id} className="text-[12px]">
                    <td className="max-w-[340px] px-5 py-3.5">
                      <p className="truncate text-slate-200">{incident.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {incident.description}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="outline" className={cn("h-5 px-2 text-[9px] uppercase", severityStyle(incident.severity))}>
                        {incident.severity}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{incident.status}</td>
                    <td className="px-5 py-3.5 font-mono text-[10px] text-slate-500">
                      {incident.alert_id?.slice(0, 8) ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openIncident(incident)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300 hover:border-sky-300/25"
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
        <DialogContent className="max-w-2xl border-white/10 bg-[#0d1016] text-slate-100">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg text-white">
              {selected?.title ?? "Incident details"}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-slate-400">
              {selected?.description}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4">
              <div className="grid gap-2 text-[11px] text-slate-400 sm:grid-cols-3">
                <p>Severity: {selected.severity}</p>
                <p>Status: {selected.status}</p>
                <p>Alert: {selected.alert_id?.slice(0, 8) ?? "—"}</p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="text-[10px] tracking-[0.14em] text-slate-400 uppercase">
                  Control Mappings
                </p>
                {mappingLoading ? (
                  <p className="mt-3 text-[11px] text-slate-500">Loading mappings…</p>
                ) : mappings.length ? (
                  <div className="mt-3 space-y-2">
                    {mappings.map((mapping) => (
                      <div key={mapping.id} className="rounded-lg border border-white/[0.06] bg-[#0d1016]/70 p-3">
                        <p className="font-mono text-[11px] text-sky-200">
                          {mapping.control_code}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-200">
                          {mapping.control_title}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {mapping.framework_name} {mapping.framework_version} ·{" "}
                          {mapping.status}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[11px] text-slate-600">
                    No control mappings for this incident.
                  </p>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-[12px] text-slate-300"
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
