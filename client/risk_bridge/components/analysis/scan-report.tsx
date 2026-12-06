"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { RiskAssessmentDialog } from "@/components/risk/risk-assessment-dialog";
import { Badge } from "@/components/ui/badge";
import type { AnalysisScan } from "@/lib/analysis";
import { cn } from "@/lib/utils";

function Panel({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rb-glass rounded-2xl p-5">
      <p className="text-[9px] tracking-[0.22em] text-ink-100 uppercase">
        {eyebrow}
      </p>
      <h3 className="mt-2 font-sans text-[15px] text-ink-100">{title}</h3>
      {children}
    </section>
  );
}

function StringList({
  items,
  empty = "Not provided.",
}: {
  items: string[];
  empty?: string;
}) {
  if (!items.length) return <p className="mt-3 text-[12px] text-ink-300">{empty}</p>;
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex gap-2 text-[12px] leading-5 text-ink-300"
        >
          <span className="mt-1.5 size-1 shrink-0 rounded-full bg-ink-500" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ActionGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900 p-4">
      <p className="font-sans text-[12px] text-ink-100">{title}</p>
      <ol className="mt-3 space-y-2">
        {items.length ? (
          items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="flex gap-2 text-[11px] leading-5 text-ink-300"
            >
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded border border-ink-600 bg-ink-800 font-mono text-[9px] text-ink-100">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))
        ) : (
          <li className="text-[11px] text-ink-300">Not provided.</li>
        )}
      </ol>
    </div>
  );
}

function StatusBadge({ status }: { status: AnalysisScan["status"] }) {
  const styles: Record<AnalysisScan["status"], string> = {
    COMPLETED: "border-ink-500 bg-ink-700 text-ink-100!",
    PARTIAL: "border-ink-600 bg-ink-850 text-ink-300!",
    FAILED: "border-ink-700 bg-ink-900 text-ink-300!",
  };
  return (
    <Badge
      variant="outline"
      className={cn("h-5 px-2 text-[9px] tracking-[0.12em] uppercase", styles[status])}
    >
      {status}
    </Badge>
  );
}

export function ScanReport({
  scan,
  incidentId = null,
  showAssessRisk = true,
  showViewIncident = false,
}: {
  scan: AnalysisScan;
  incidentId?: string | null;
  showAssessRisk?: boolean;
  showViewIncident?: boolean;
}) {
  const analysis = scan.analysis;
  const actions = analysis?.recommended_actions;
  const details = Object.entries(scan.alert.event_details ?? {});
  const [assessOpen, setAssessOpen] = useState(false);

  const summary = analysis?.business_summary?.trim() || scan.alert.description;
  const firstSentence = summary.split(/[.!?]/)[0]?.trim() || summary;
  const prefill = {
    title: `Risk: ${firstSentence}`.slice(0, 255),
    description: [
      summary,
      ...(analysis?.potential_business_impact ?? []).map((item) => `Potential impact: ${item}`),
    ]
      .join("\n")
      .slice(0, 2000),
    incident_id: incidentId,
  };

  return (
    <div className="space-y-5">
      <div className="rb-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <p className="text-[10px] text-ink-300">
            Scan {scan.id.slice(0, 8)} · {new Date(scan.created_at).toLocaleString()}
          </p>
          <p className="mt-1 font-sans text-[15px] text-ink-100">
            {scan.alert.description || `Rule ${scan.alert.rule_id ?? "unknown"}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {showAssessRisk && !incidentId ? (
            <button
              type="button"
              onClick={() => setAssessOpen(true)}
              className="rb-hover rounded-lg border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-[11px] font-medium text-sky-100 hover:bg-sky-400/20"
            >
              Assess as Risk
            </button>
          ) : null}
          {showViewIncident && incidentId ? (
            <Link
              href={`/incidents?incident=${incidentId}`}
              className="rb-hover rounded-lg border border-sky-300/30 bg-sky-400/10 px-3 py-1.5 text-[11px] font-medium text-sky-100 hover:bg-sky-400/20"
            >
              View Incident
            </Link>
          ) : null}
          <StatusBadge status={scan.status} />
        </div>
      </div>

      <RiskAssessmentDialog
        open={assessOpen}
        onOpenChange={setAssessOpen}
        prefill={prefill}
      />

      <Panel eyebrow="Executive Summary" title="Executive Summary">
        <p className="mt-3 text-[13px] leading-6 text-ink-200">
          {analysis?.business_summary ||
            "Business explanation unavailable for this scan."}
        </p>
        <div className="mt-4 rounded-xl border border-ink-700 bg-ink-900 p-4">
          <p className="text-[10px] tracking-[0.14em] text-ink-400 uppercase">
            Observed Evidence
          </p>
          <StringList items={analysis?.observed_facts ?? []} />
        </div>
      </Panel>

      <Panel
        eyebrow="Potential Business Impact"
        title="Potential Business Impact"
      >
        <StringList
          items={analysis?.potential_business_impact ?? []}
          empty="No potential impact was generated for this scan."
        />
        <p className="mt-4 text-[10px] leading-5 text-ink-300">
          These are potential, inferred outcomes — not confirmed business impact.
        </p>
      </Panel>

      <Panel eyebrow="Recommended Actions" title="Recommended Actions">
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <ActionGroup title="Immediate" items={actions?.immediate ?? []} />
          <ActionGroup title="Investigate" items={actions?.investigate ?? []} />
          <ActionGroup
            title="Prevent Recurrence"
            items={actions?.prevent_recurrence ?? []}
          />
        </div>
        <p className="mt-4 text-[10px] text-ink-300">
          AI-assisted guidance — analyst review required.
        </p>
      </Panel>

      <Panel
        eyebrow="Framework connection"
        title="Relevant / Potentially Impacted Controls"
      >
        <p className="mt-2 text-[10px] text-ink-400">
          AI Suggested · Human Validation Required
        </p>
        {scan.suggestions.length ? (
          <div className="mt-4 space-y-2">
            {scan.suggestions.map((item, index) => (
              <div
                key={`${item.framework_name}-${item.control_code}-${index}`}
                className="rb-hover rounded-xl border border-ink-700 bg-ink-900 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[12px] text-ink-100">
                      {item.control_code}
                    </span>
                    <span className="text-[13px] text-ink-100">{item.title}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="h-5 border-sky-300/20 bg-sky-400/10 px-2 text-[9px] text-sky-200! uppercase"
                  >
                    AI Suggested
                  </Badge>
                </div>
                <p className="mt-1 text-[10px] text-ink-400">
                  {item.framework_name} {item.framework_version} · Rank {index + 1}
                </p>
                <p className="mt-2 text-[11px] leading-5 text-ink-300">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[12px] text-ink-300">
            No framework mappings were produced for this scan.
          </p>
        )}
        <p className="mt-4 text-[10px] text-ink-300">{scan.note}</p>
      </Panel>

      <Panel eyebrow="Lower-level context" title="Technical Evidence">
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-3">
            <p className="text-[10px] text-ink-300">Rule</p>
            <p className="mt-1 font-mono text-[12px] text-ink-200">
              {scan.alert.rule_id ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-3">
            <p className="text-[10px] text-ink-300">Rule level</p>
            <p className="mt-1 font-mono text-[12px] text-ink-200">
              {scan.alert.rule_level ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-3">
            <p className="text-[10px] text-ink-300">Agent</p>
            <p className="mt-1 font-mono text-[12px] text-ink-200">
              {scan.alert.agent_name ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-900 p-3">
            <p className="text-[10px] text-ink-300">Timestamp</p>
            <p className="mt-1 font-mono text-[11px] text-ink-200">
              {scan.alert.timestamp ?? "—"}
            </p>
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-ink-700 bg-ink-900 p-4">
          <p className="text-[10px] tracking-[0.14em] text-ink-400 uppercase">
            Selected event details
          </p>
          {details.length ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {details.map(([key, value]) => (
                <p key={key} className="font-mono text-[11px] text-ink-300">
                  {key}: <span className="text-ink-400">{value}</span>
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-ink-300">None provided.</p>
          )}
        </div>
        <div className="mt-3 rounded-xl border border-ink-700 bg-ink-900 p-4 text-[11px] text-ink-400">
          <p>Rerank model: {scan.rerank_model}</p>
          <p>Analysis model: {scan.analysis_model ?? "not available"}</p>
          <p>Candidates evaluated: {scan.candidates_evaluated}</p>
          {scan.suggestions.length ? (
            <div className="mt-2 space-y-1">
              {scan.suggestions.map((item, index) => (
                <p key={`${item.control_code}-${index}`} className="font-mono text-[10px] text-ink-400">
                  {item.control_code}: {item.logit.toFixed(2)}
                </p>
              ))}
            </div>
          ) : null}
          <p className="mt-2 text-ink-400">
            Raw logits are ranking metadata, not probabilities or compliance confidence.
          </p>
        </div>
      </Panel>
    </div>
  );
}
