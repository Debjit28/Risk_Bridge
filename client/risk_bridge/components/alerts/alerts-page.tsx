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

type AlertRecord = {
  id: string;
  organization_id: string;
  wazuh_alert_id: string;
  rule_id: string;
  rule_level: number;
  rule_description: string;
  agent_id: string | null;
  agent_name: string | null;
  timestamp: string;
  status: string | null;
  raw_payload: Record<string, unknown> | null;
};

function levelLabel(level: number): string {
  if (level >= 12) return "CRITICAL";
  if (level >= 8) return "HIGH";
  if (level >= 4) return "MEDIUM";
  return "LOW";
}

function levelStyle(level: string): string {
  if (level === "CRITICAL") return "border-rose-300/20 bg-rose-400/10 text-rose-100!";
  if (level === "HIGH") return "border-amber-300/20 bg-amber-400/10 text-amber-100!";
  if (level === "MEDIUM") return "border-sky-300/20 bg-sky-400/10 text-sky-200!";
  return "border-white/10 bg-white/[0.03] text-slate-300!";
}

export function AlertsPage() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [selected, setSelected] = useState<AlertRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [converting, setConverting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/alerts");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error("Could not load alerts.");
      setAlerts((await response.json()) as AlertRecord[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load alerts.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function convert(alert: AlertRecord) {
    setConverting(true);
    setError("");
    try {
      const response = await protectedFetch(`/alerts/${alert.id}/convert`, {
        method: "POST",
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (response.status === 409) {
        await load();
        setSelected(null);
        return;
      }
      if (!response.ok) throw new Error("Could not convert this alert.");
      await load();
      setSelected(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Conversion failed.");
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Security
        </p>
        <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
          Security Alerts
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">
          Persisted tenant-scoped alerts from Wazuh-style JSON.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-slate-400">
          Loading alerts…
        </section>
      ) : alerts.length === 0 ? (
        <section className="rb-glass rounded-2xl p-12 text-center">
          <p className="font-heading text-[15px] text-slate-100">
            No security alerts have been ingested yet.
          </p>
          <p className="mt-2 text-[12px] text-slate-500">
            Run an AI GRC Analysis or ingest an alert through the API.
          </p>
        </section>
      ) : (
        <section className="rb-glass overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  <th className="px-5 py-3 font-medium">Rule</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="text-[12px]">
                    <td className="max-w-[300px] px-5 py-3.5">
                      <p className="truncate text-slate-200">{alert.rule_description}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-600">
                        rule {alert.rule_id} · {alert.wazuh_alert_id}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {alert.agent_name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                      {new Date(alert.timestamp).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="outline" className={cn("h-5 px-2 text-[9px] uppercase", levelStyle(levelLabel(alert.rule_level)))}>
                        {levelLabel(alert.rule_level)} · {alert.rule_level}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-[11px] text-slate-400">
                      {alert.status ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(alert)}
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
              Alert details
            </DialogTitle>
            <DialogDescription className="text-[12px] text-slate-400">
              Preserved Wazuh-style evidence for this tenant.
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="text-[12px] leading-5 text-slate-200">
                  {selected.rule_description}
                </p>
                <div className="mt-3 grid gap-2 text-[11px] text-slate-400 sm:grid-cols-2">
                  <p>Rule ID: {selected.rule_id}</p>
                  <p>Level: {selected.rule_level}</p>
                  <p>Agent: {selected.agent_name ?? "—"}</p>
                  <p>Status: {selected.status ?? "—"}</p>
                  <p>Timestamp: {new Date(selected.timestamp).toLocaleString()}</p>
                  <p>Alert ID: {selected.wazuh_alert_id}</p>
                </div>
              </div>

              {selected.raw_payload ? (
                <details className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <summary className="cursor-pointer text-[11px] text-slate-300">
                    Raw payload (secondary evidence)
                  </summary>
                  <pre className="mt-3 max-h-64 overflow-auto text-[10px] leading-4 text-slate-500">
                    {JSON.stringify(selected.raw_payload, null, 2)}
                  </pre>
                </details>
              ) : null}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-[12px] text-slate-300"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={selected.status === "CONVERTED" || converting}
                  onClick={() => void convert(selected)}
                  className="rb-hover rounded-lg border border-sky-300/30 bg-sky-400/90 px-4 py-2 text-[12px] font-semibold text-[#06121c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {selected.status === "CONVERTED"
                    ? "Already converted"
                    : converting
                      ? "Converting…"
                      : "Convert to Incident"}
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
