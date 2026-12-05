"use client";

import type { ReactNode } from "react";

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
      <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
        {eyebrow}
      </p>
      <h3 className="mt-2 font-heading text-[15px] text-white">{title}</h3>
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
  if (!items.length) return <p className="mt-3 text-[12px] text-slate-600">{empty}</p>;
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex gap-2 text-[12px] leading-5 text-slate-300"
        >
          <span className="mt-1.5 size-1 shrink-0 rounded-full bg-sky-300/80" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ActionGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
      <p className="font-heading text-[12px] text-slate-100">{title}</p>
      <ol className="mt-3 space-y-2">
        {items.length ? (
          items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="flex gap-2 text-[11px] leading-5 text-slate-300"
            >
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded border border-sky-300/20 bg-sky-400/10 font-mono text-[9px] text-sky-200">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))
        ) : (
          <li className="text-[11px] text-slate-600">Not provided.</li>
        )}
      </ol>
    </div>
  );
}

function StatusBadge({ status }: { status: AnalysisScan["status"] }) {
  const styles: Record<AnalysisScan["status"], string> = {
    COMPLETED: "border-sky-300/25 bg-sky-400/10 text-sky-200!",
    PARTIAL: "border-amber-300/20 bg-amber-400/10 text-amber-100!",
    FAILED: "border-rose-300/20 bg-rose-400/10 text-rose-100!",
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

export function ScanReport({ scan }: { scan: AnalysisScan }) {
  const analysis = scan.analysis;
  const actions = analysis?.recommended_actions;
  const details = Object.entries(scan.alert.event_details ?? {});

  return (
    <div className="space-y-5">
      <div className="rb-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <p className="text-[10px] text-slate-500">
            Scan {scan.id.slice(0, 8)} · {new Date(scan.created_at).toLocaleString()}
          </p>
          <p className="mt-1 font-heading text-[15px] text-white">
            {scan.alert.description || `Rule ${scan.alert.rule_id ?? "unknown"}`}
          </p>
        </div>
        <StatusBadge status={scan.status} />
      </div>

      <Panel eyebrow="Executive summary" title="What Happened?">
        <p className="mt-3 text-[13px] leading-6 text-slate-200">
          {analysis?.business_summary ||
            "Business explanation unavailable for this scan."}
        </p>
        <div className="mt-4 rounded-xl border border-sky-300/15 bg-sky-400/[0.04] p-4">
          <p className="text-[10px] tracking-[0.14em] text-slate-400 uppercase">
            Observed facts
          </p>
          <StringList items={analysis?.observed_facts ?? []} />
        </div>
      </Panel>

      <Panel
        eyebrow="Potential business impact"
        title="Why It Matters / What Could Happen If Not Addressed?"
      >
        <StringList
          items={analysis?.potential_business_impact ?? []}
          empty="No potential impact was generated for this scan."
        />
        <p className="mt-4 text-[10px] leading-5 text-slate-500">
          These are potential, inferred outcomes — not confirmed business impact.
        </p>
      </Panel>

      <Panel eyebrow="Guidance" title="What Should We Do?">
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <ActionGroup title="Immediate" items={actions?.immediate ?? []} />
          <ActionGroup title="Investigate" items={actions?.investigate ?? []} />
          <ActionGroup
            title="Prevent Recurrence"
            items={actions?.prevent_recurrence ?? []}
          />
        </div>
        <p className="mt-4 text-[10px] text-slate-500">
          AI-assisted guidance — analyst review required.
        </p>
      </Panel>

      <Panel
        eyebrow="Framework connection"
        title="Compliance / Framework Connection"
      >
        {scan.suggestions.length ? (
          <div className="mt-4 space-y-2">
            {scan.suggestions.map((item, index) => (
              <div
                key={`${item.framework_name}-${item.control_code}-${index}`}
                className="rb-hover rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[12px] text-sky-200">
                      {item.control_code}
                    </span>
                    <span className="text-[13px] text-slate-100">{item.title}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className="h-5 border-white/10 bg-white/[0.03] px-2 text-[9px] text-slate-400! uppercase"
                  >
                    Rank {index + 1}
                  </Badge>
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  {item.framework_name} {item.framework_version}
                </p>
                <p className="mt-2 text-[11px] leading-5 text-slate-400">
                  {item.description}
                </p>
                <p className="mt-2 font-mono text-[10px] text-sky-300/70">
                  Raw relevance: {item.logit.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[12px] text-slate-600">
            No framework mappings were produced for this scan.
          </p>
        )}
        <p className="mt-4 text-[10px] text-slate-500">{scan.note}</p>
      </Panel>

      <Panel eyebrow="Lower-level context" title="Technical Evidence">
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[10px] text-slate-500">Rule</p>
            <p className="mt-1 font-mono text-[12px] text-slate-200">
              {scan.alert.rule_id ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[10px] text-slate-500">Rule level</p>
            <p className="mt-1 font-mono text-[12px] text-slate-200">
              {scan.alert.rule_level ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[10px] text-slate-500">Agent</p>
            <p className="mt-1 font-mono text-[12px] text-slate-200">
              {scan.alert.agent_name ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[10px] text-slate-500">Timestamp</p>
            <p className="mt-1 font-mono text-[11px] text-slate-200">
              {scan.alert.timestamp ?? "—"}
            </p>
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
          <p className="text-[10px] tracking-[0.14em] text-slate-400 uppercase">
            Selected event details
          </p>
          {details.length ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {details.map(([key, value]) => (
                <p key={key} className="font-mono text-[11px] text-slate-300">
                  {key}: <span className="text-slate-400">{value}</span>
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-slate-600">None provided.</p>
          )}
        </div>
        <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-[11px] text-slate-400">
          <p>Rerank model: {scan.rerank_model}</p>
          <p>Analysis model: {scan.analysis_model ?? "not available"}</p>
          <p>Candidates evaluated: {scan.candidates_evaluated}</p>
          <p className="mt-1 text-slate-600">
            Raw logits are ranking metadata, not probabilities.
          </p>
        </div>
      </Panel>
    </div>
  );
}
