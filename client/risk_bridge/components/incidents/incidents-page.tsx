"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ScanReport } from "@/components/analysis/scan-report";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RiskAssessmentDialog } from "@/components/risk/risk-assessment-dialog";
import { ResolveIncidentDialog } from "@/components/incidents/resolve-incident-dialog";
import { protectedFetch } from "@/lib/api";
import type { AnalysisScan } from "@/lib/analysis";
import { IMPACT_LABELS, LIKELIHOOD_LABELS } from "@/lib/risk";
import { cn } from "@/lib/utils";

type IncidentRecord = {
  id: string;
  organization_id: string;
  alert_id: string | null;
  title: string;
  description: string;
  severity: string;
  status: string;
  assigned_to?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  resolved_at?: string | null;
  resolution_note?: string | null;
  resolution_category?: string | null;
  resolved_by?: string | null;
};

type RiskRecord = {
  id: string;
  incident_id: string | null;
  title: string;
  likelihood: number;
  impact: number;
  risk_score: number;
  risk_level: string;
};

type OriginatingAlert = {
  id: string;
  wazuh_alert_id: string;
  rule_id: string;
  rule_level: number;
  rule_description: string;
  status: string;
  timestamp: string;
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

type Mode = "active" | "historical";

const isActive = (incident: IncidentRecord) => incident.status !== "RESOLVED";

function severityStyle(value: string): string {
  if (value === "CRITICAL") return "border-rose-300/20 bg-rose-400/10 text-rose-100!";
  if (value === "HIGH") return "border-amber-300/20 bg-amber-400/10 text-amber-100!";
  if (value === "MEDIUM") return "border-sky-300/20 bg-sky-400/10 text-sky-200!";
  return "border-ink-700 bg-white/[0.03] text-ink-300!";
}

function statusStyle(value: string): string {
  if (value === "RESOLVED") return "border-ink-700 bg-white/[0.03] text-ink-300!";
  if (value === "ACTIVE") return "border-sky-300/25 bg-sky-400/10 text-sky-200!";
  return "border-amber-300/20 bg-amber-400/10 text-amber-100!";
}

export function IncidentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [risks, setRisks] = useState<RiskRecord[]>([]);
  const [selected, setSelected] = useState<IncidentRecord | null>(null);
  const [mappings, setMappings] = useState<MappingRecord[]>([]);
  const [savedAnalysis, setSavedAnalysis] = useState<AnalysisScan | null>(null);
  const [originatingAlert, setOriginatingAlert] = useState<OriginatingAlert | null>(null);
  const [mode, setMode] = useState<Mode>("active");
  const [loading, setLoading] = useState(true);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [assessOpen, setAssessOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [incidentResponse, riskResponse] = await Promise.all([
        protectedFetch("/incidents"),
        protectedFetch("/risks"),
      ]);
      if (incidentResponse.status === 401 || riskResponse.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!incidentResponse.ok) throw new Error("Could not load incidents.");
      setIncidents((await incidentResponse.json()) as IncidentRecord[]);
      if (riskResponse.ok) setRisks((await riskResponse.json()) as RiskRecord[]);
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
    setOriginatingAlert(null);
    setMappingLoading(true);
    try {
      const requests = [
        protectedFetch(`/incidents/${incident.id}/analysis`),
        protectedFetch(`/incidents/${incident.id}/control-mappings`),
      ];
      if (incident.alert_id) requests.push(protectedFetch(`/alerts/${incident.alert_id}`));
      const [analysisResponse, mappingResponse, alertResponse] = await Promise.all(requests);
      if (analysisResponse.ok) {
        setSavedAnalysis((await analysisResponse.json()) as AnalysisScan | null);
      }
      if (mappingResponse.ok) setMappings((await mappingResponse.json()) as MappingRecord[]);
      if (alertResponse?.ok) setOriginatingAlert((await alertResponse.json()) as OriginatingAlert);
    } catch {
      setError("Could not load incident details.");
    } finally {
      setMappingLoading(false);
    }
  }

  useEffect(() => {
    const incidentId = searchParams.get("incident");
    if (!incidentId) return;
    const target = incidents.find((incident) => incident.id === incidentId);
    if (target) void openIncident(target);
  }, [incidents, searchParams]);

  const visible = incidents.filter((incident) =>
    mode === "historical" ? !isActive(incident) : isActive(incident),
  );
  const riskForSelected = selected
    ? risks.find((risk) => risk.incident_id === selected.id) ?? null
    : null;

  const prefill = selected
    ? {
        title: `Risk: ${selected.title}`.slice(0, 255),
        description: [
          selected.description,
          savedAnalysis?.analysis?.business_summary ?? "",
          ...(savedAnalysis?.analysis?.potential_business_impact ?? []).map(
            (item) => `Potential impact: ${item}`,
          ),
        ]
          .filter(Boolean)
          .join("\n")
          .slice(0, 2000),
        incident_id: selected.id,
      }
    : { title: "", description: "", incident_id: null };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">Security</p>
          <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-ink-100">Incidents</h2>
          <p className="mt-1 text-[12px] text-ink-300">Ticket-driven incidents with human risk assessment.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("active")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11px]",
              mode === "active"
                ? "border-sky-300/30 bg-sky-400/10 text-sky-100"
                : "border-ink-700 text-ink-300",
            )}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setMode("historical")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11px]",
              mode === "historical"
                ? "border-sky-300/30 bg-sky-400/10 text-sky-100"
                : "border-ink-700 text-ink-300",
            )}
          >
            Historical
          </button>
        </div>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-ink-300">Loading incidents…</section>
      ) : visible.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-ink-100">
            {mode === "historical" ? "No resolved incidents yet." : "No incidents have been created yet."}
          </p>
          <p className="mt-2 text-[12px] text-ink-300">
            {mode === "active" ? "Convert a security alert to create one." : "Resolved incidents remain retrievable here."}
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
                  <th className="px-5 py-3 font-medium">Risk</th>
                  <th className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {visible.map((incident) => {
                  const risk = risks.find((item) => item.incident_id === incident.id);
                  return (
                    <tr key={incident.id} className="text-[12px]">
                      <td className="max-w-[340px] px-5 py-3.5">
                        <p className="truncate text-ink-100">{incident.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-ink-300">{incident.description}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="outline" className={cn("h-5 px-2 text-[9px] uppercase", severityStyle(incident.severity))}>
                          {incident.severity}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="outline" className={cn("h-5 px-2 text-[9px] uppercase", statusStyle(incident.status))}>
                          {incident.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-ink-300">
                        {risk ? `${risk.risk_score} · ${risk.risk_level}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void openIncident(incident)}
                          className="rounded-lg border border-ink-700 bg-white/[0.03] px-3 py-1.5 text-[11px] text-ink-200 hover:border-sky-300/25"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto border-ink-700 bg-[#161617] text-ink-100">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg text-ink-100">{selected?.title ?? "Incident details"}</DialogTitle>
            <DialogDescription className="text-[12px] text-ink-300">{selected?.description}</DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4">
              <p className="text-[10px] tracking-[0.14em] text-ink-300 uppercase">Incident</p>
              <div className="grid gap-2 text-[11px] text-ink-300 sm:grid-cols-4">
                <p>Status: {selected.status}</p>
                <p>Severity: {selected.severity}</p>
                <p>Alert: {selected.alert_id?.slice(0, 8) ?? "—"}</p>
                <p>Created: {selected.created_at ? new Date(selected.created_at).toLocaleString() : "—"}</p>
                {selected.resolved_at ? (
                  <p>Resolved: {new Date(selected.resolved_at).toLocaleString()}</p>
                ) : null}
              </div>
              <div className="rounded-xl border border-ink-700 bg-ink-900 p-4 text-[11px] text-ink-300">
                <p className="text-[10px] tracking-[0.14em] text-ink-300 uppercase">Originating Alert</p>
                {originatingAlert ? (
                  <>
                    <p className="mt-2 text-ink-100">{originatingAlert.rule_description}</p>
                    <p className="mt-1 font-mono">
                      Wazuh {originatingAlert.wazuh_alert_id} · Rule {originatingAlert.rule_id} · Level {originatingAlert.rule_level} · {originatingAlert.status}
                    </p>
                    <p className="mt-1">{new Date(originatingAlert.timestamp).toLocaleString()}</p>
                  </>
                ) : (
                  <p className="mt-2">{selected.alert_id ? "Loading originating alert…" : "No originating alert."}</p>
                )}
              </div>

              <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
                <p className="text-[10px] tracking-[0.14em] text-ink-300 uppercase">Human Risk Assessment</p>
                {riskForSelected ? (
                  <div className="mt-3 space-y-1 text-[12px] text-ink-200">
                    <p className="text-[10px] tracking-[0.12em] text-sky-300 uppercase">Analyst Assessed</p>
                    <p>Likelihood: {riskForSelected.likelihood} — {LIKELIHOOD_LABELS[riskForSelected.likelihood]}</p>
                    <p>Impact: {riskForSelected.impact} — {IMPACT_LABELS[riskForSelected.impact]}</p>
                    <p>Score: {riskForSelected.risk_score}</p>
                    <p>Level: {riskForSelected.risk_level}</p>
                    <p>Matrix Position: L{riskForSelected.likelihood} × I{riskForSelected.impact}</p>
                    <Link href={`/risk-matrix?likelihood=${riskForSelected.likelihood}&impact=${riskForSelected.impact}&incident=${selected.id}&mode=${selected.status === "RESOLVED" ? "historical" : "active"}`} className="mt-2 inline-block text-sky-200 hover:underline">
                      View on Risk Matrix
                    </Link>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 text-[12px] font-medium text-ink-100">Human Risk Assessment Required</p>
                    <p className="mt-1 text-[11px] leading-5 text-ink-300">
                      AI does not assign the final risk level. Select Likelihood and Impact to assess this incident.
                    </p>
                    {selected.status !== "RESOLVED" ? (
                      <button
                        type="button"
                        onClick={() => setAssessOpen(true)}
                        className="mt-3 rounded-lg border border-sky-300/30 bg-sky-400/10 px-4 py-2 text-[12px] font-medium text-sky-100"
                      >
                        Assess as Risk
                      </button>
                    ) : null}
                  </>
                )}
              </div>

              {selected.status === "RESOLVED" ? (
                <div className="rounded-xl border border-ink-700 bg-ink-900 p-4 text-[12px] text-ink-300">
                  <p>Category: {selected.resolution_category ?? "—"}</p>
                  <p className="mt-1">Resolution: {selected.resolution_note ?? "—"}</p>
                </div>
              ) : riskForSelected ? (
                <button
                  type="button"
                  onClick={() => setResolveOpen(true)}
                  className="rounded-lg border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-[12px] text-sky-100"
                >
                  Resolve Incident
                </button>
              ) : null}

              {mappingLoading ? (
                <p className="text-[11px] text-ink-300">Loading saved analysis…</p>
              ) : savedAnalysis ? (
                <ScanReport
                  scan={savedAnalysis}
                  incidentId={selected.id}
                />
              ) : (
                <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
                  <p className="text-[12px] text-ink-300">No saved AI analysis is associated with this incident.</p>
                </div>
              )}

              <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
                <p className="text-[10px] tracking-[0.14em] text-ink-300 uppercase">Persisted Control Mappings</p>
                {mappings.length ? (
                  <div className="mt-3 space-y-2">
                    {mappings.map((mapping) => (
                      <div key={mapping.id} className="rounded-lg border border-ink-700 bg-[#161617]/70 p-3">
                        <p className="font-mono text-[11px] text-ink-100">{mapping.control_code}</p>
                        <p className="mt-1 text-[12px] text-ink-200">{mapping.control_title}</p>
                        <p className="mt-1 text-[10px] text-ink-300">
                          {mapping.framework_name} {mapping.framework_version} · {mapping.status}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[11px] text-ink-300">No control mappings for this incident.</p>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {selected ? (
        <>
          <RiskAssessmentDialog
            open={assessOpen}
            onOpenChange={setAssessOpen}
            prefill={prefill}
            onCreated={() => {
              setAssessOpen(false);
              setSelected((current) => current ? { ...current, status: "ACTIVE" } : current);
              void load();
            }}
          />
          <ResolveIncidentDialog
            open={resolveOpen}
            onOpenChange={setResolveOpen}
            incidentId={selected.id}
            onResolved={(resolved) => {
              setResolveOpen(false);
              setSelected((current) =>
                current ? { ...current, ...resolved, status: "RESOLVED" } : current,
              );
              void load();
            }}
          />
        </>
      ) : null}
    </div>
  );
}
