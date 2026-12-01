"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AlertContext = {
  description: string;
  rule_id: string | null;
  rule_level: number | null;
  agent_id: string | null;
  agent_name: string | null;
  timestamp: string | null;
  event_details?: Record<string, string>;
};

type Suggestion = {
  framework_name: string;
  framework_version: string;
  control_code: string;
  title: string;
  description: string;
  logit: number;
};

type RecommendedActions = {
  immediate: string[];
  investigate: string[];
  prevent_recurrence: string[];
};

type BoltAnalysis = {
  business_summary: string;
  observed_facts: string[];
  potential_business_impact: string[];
  recommended_actions: RecommendedActions;
};

type ScanResult = {
  alert: AlertContext;
  candidates_evaluated: number;
  model: string;
  suggestions: Suggestion[];
  analysis: BoltAnalysis | null;
  analysis_available: boolean;
  note: string;
};

type Status = "idle" | "processing" | "success" | "error";

const pipelineSteps = [
  "Parsing Alert",
  "Loading 199 Framework Controls",
  "Nemotron Reranking",
  "Preparing Suggestions",
  "Generating Business Analysis",
];

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
      {children}
    </p>
  );
}

function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rb-glass rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-[14px] font-medium text-white">{title}</h2>
        {hint ? <span className="text-[10px] text-slate-500">{hint}</span> : null}
      </div>
      {children}
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.05] py-2.5 last:border-0">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className="max-w-[65%] text-right font-mono text-[11px] text-slate-200">
        {value || "—"}
      </span>
    </div>
  );
}

function FactBlock({
  title,
  items,
  evidence,
}: {
  title: string;
  items: string[];
  evidence?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        evidence
          ? "border-sky-300/15 bg-sky-400/[0.04]"
          : "border-white/[0.07] bg-white/[0.02]",
      )}
    >
      <p className="text-[10px] tracking-[0.16em] text-slate-400 uppercase">
        {title}
      </p>
      <ul className="mt-3 space-y-2">
        {items.length ? (
          items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="flex gap-2 text-[11px] leading-5 text-slate-300"
            >
              <span
                className={cn(
                  "mt-1.5 size-1 shrink-0 rounded-full",
                  evidence ? "bg-sky-300" : "bg-white/25",
                )}
              />
              <span>{item}</span>
            </li>
          ))
        ) : (
          <li className="text-[11px] text-slate-600">Not provided.</li>
        )}
      </ul>
    </div>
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

export function DashboardOverview() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [dragging, setDragging] = useState(false);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    setErrorMessage("");
    setResult(null);

    if (!file.name.toLowerCase().endsWith(".json")) {
      setStatus("error");
      setErrorMessage("Please select a .json alert file.");
      return;
    }
    if (file.size > 256 * 1024) {
      setStatus("error");
      setErrorMessage("That file is larger than the 256 KB demo limit.");
      return;
    }

    try {
      const text = await file.text();
      JSON.parse(text);
      setFileName(file.name);
      setFileContent(text);
      setStatus("idle");
    } catch {
      setStatus("error");
      setErrorMessage("That file is not valid JSON. Choose a JSON alert file.");
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void loadFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void loadFile(event.dataTransfer.files?.[0]);
  }

  async function runScan() {
    if (!fileContent) {
      setStatus("error");
      setErrorMessage("Choose a JSON alert file first.");
      return;
    }

    setStatus("processing");
    setResult(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/demo/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: fileContent,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        const detail = payload?.detail ?? "";
        if (response.status === 503) {
          throw new Error("NVIDIA reranking is unavailable. No data was changed.");
        }
        if (response.status === 400) {
          throw new Error(detail || "Invalid JSON alert file.");
        }
        if (response.status === 422) {
          throw new Error(detail || "No useful security context found in the alert.");
        }
        if (response.status >= 500) {
          throw new Error("Backend service is unavailable.");
        }
        throw new Error(detail || `Scan failed with HTTP ${response.status}.`);
      }

      setResult((await response.json()) as ScanResult);
      setStatus("success");
    } catch (error) {
      if (error instanceof TypeError) {
        setErrorMessage(
          "Backend unavailable. Confirm Docker Compose is running and try again.",
        );
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Unexpected scan failure.",
        );
      }
      setStatus("error");
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <SectionLabel>AI Control Mapping Demo</SectionLabel>
          <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
            Analyze a security alert
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Upload a Wazuh-style JSON alert to see relevant NIST CSF 2.0 and
            ISO/IEC 27001:2022 controls.
          </p>
        </div>
        <Badge
          variant="outline"
          className="h-6 border-white/10 bg-white/[0.03] px-3 text-[10px] tracking-[0.12em] text-slate-400! uppercase"
        >
          Demo · nothing stored
        </Badge>
      </div>

      <section className="rb-glass rounded-2xl p-5">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "rounded-xl border border-dashed border-white/[0.12] bg-white/[0.015] px-6 py-10 text-center transition-colors duration-200",
            dragging && "border-sky-300/40 bg-sky-400/[0.05]",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            onChange={onFileChange}
            className="hidden"
          />
          <div className="mx-auto grid size-10 place-items-center rounded-xl border border-sky-300/20 bg-sky-400/10 font-mono text-[10px] text-sky-200">
            JSON
          </div>
          <p className="mt-4 font-heading text-[14px] text-slate-100">
            Drag &amp; drop a JSON alert here
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            or choose a file · maximum 256 KB
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rb-hover mt-4 rounded-lg border border-white/10 bg-white/[0.035] px-4 py-2 text-[12px] text-slate-200 hover:border-sky-300/25"
          >
            Choose file
          </button>
          {fileName ? (
            <p className="mt-3 font-mono text-[11px] text-sky-200">{fileName}</p>
          ) : (
            <p className="mt-3 text-[10px] text-slate-600">
              Sample: demo/ssh-bruteforce-alert.json
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] text-slate-600">
            Alerts and incidents are held in memory only for this demo.
          </p>
          <button
            type="button"
            onClick={() => void runScan()}
            disabled={!fileContent || status === "processing"}
            className="rb-hover rounded-xl border border-sky-300/30 bg-sky-400/90 px-5 py-2.5 text-[12px] font-semibold text-[#06121c] hover:bg-sky-300 disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.04] disabled:text-slate-500"
          >
            Scan with AI
          </button>
        </div>
      </section>

      {status === "processing" ? (
        <section className="rb-glass rounded-2xl p-5">
          <p className="text-[10px] tracking-[0.2em] text-sky-300/80 uppercase">
            Running analysis
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {pipelineSteps.map((step) => (
              <div
                key={step}
                className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
              >
                <span className="size-1.5 rounded-full bg-sky-300 motion-safe:animate-pulse" />
                <span className="text-[11px] leading-snug text-slate-200">{step}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {status === "error" ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5">
          <p className="font-heading text-[13px] text-rose-100">
            Scan could not be completed
          </p>
          <p className="mt-2 text-[12px] text-slate-300">{errorMessage}</p>
        </section>
      ) : null}

      {status === "idle" && !result ? (
        <p className="text-center text-[11px] text-slate-600">
          Upload a synthetic alert, then start the scan to rank the 199 seeded
          framework controls.
        </p>
      ) : null}

      {result ? (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Panel title="Alert Context">
              <div className="mt-3">
                <p className="text-[12px] leading-5 text-slate-200">
                  {result.alert.description}
                </p>
                <div className="mt-3">
                  <DetailRow label="Rule ID" value={result.alert.rule_id} />
                  <DetailRow
                    label="Rule level"
                    value={
                      result.alert.rule_level === null
                        ? null
                        : String(result.alert.rule_level)
                    }
                  />
                  <DetailRow label="Agent" value={result.alert.agent_name} />
                  <DetailRow label="Timestamp" value={result.alert.timestamp} />
                  {Object.entries(result.alert.event_details ?? {}).map(
                    ([key, value]) => (
                      <DetailRow key={key} label={key} value={value} />
                    ),
                  )}
                </div>
              </div>
            </Panel>

            <Panel title="Analysis Summary" hint="Single reranking request">
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3">
                  <span className="text-[11px] text-slate-400">
                    Controls evaluated
                  </span>
                  <span className="font-heading text-xl text-white">
                    {result.candidates_evaluated}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  NIST CSF 2.0 + ISO/IEC 27001:2022
                </p>
                <p className="font-mono text-[10px] text-sky-200">{result.model}</p>
              </div>
            </Panel>
          </div>

          <Panel title="Top Framework Matches" hint="Ranked by raw logit">
            <p className="mt-2 text-[10px] text-slate-500">
              Raw relevance score — used for ranking, not a compliance probability.
            </p>
            <div className="mt-4 space-y-2">
              {result.suggestions.map((item, index) => (
                <div
                  key={`${item.framework_name}-${item.control_code}`}
                  className="rb-hover rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 hover:border-sky-300/25"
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
                  <p className="mt-2 text-[12px] leading-5 text-slate-400">
                    {item.description}
                  </p>
                  <p className="mt-2 font-mono text-[10px] text-sky-300/70">
                    Raw relevance: {item.logit.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-sky-300/15 bg-sky-400/[0.05] p-4">
              <p className="font-heading text-[13px] text-white">
                AI-generated relevance ranking — human validation required.
              </p>
              <p className="mt-1.5 text-[11px] leading-5 text-slate-400">
                {result.note}
              </p>
            </div>
          </Panel>

          {result.analysis_available && result.analysis ? (
            <>
              <Panel title="Business Explanation" hint="Nemotron Bolt E4B">
                <p className="mt-4 text-[13px] leading-6 text-slate-200">
                  {result.analysis.business_summary}
                </p>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <FactBlock
                    title="Observed Facts"
                    items={result.analysis.observed_facts}
                    evidence
                  />
                  <FactBlock
                    title="Potential Business Impact"
                    items={result.analysis.potential_business_impact}
                  />
                </div>
                <p className="mt-4 text-[10px] leading-5 text-slate-500">
                  Observed facts come from the uploaded alert. Potential impacts are
                  AI inference and are not proven outcomes.
                </p>
              </Panel>

              <Panel
                title="Recommended Actions"
                hint="AI-assisted guidance — analyst review required"
              >
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <ActionGroup
                    title="Immediate"
                    items={result.analysis.recommended_actions.immediate}
                  />
                  <ActionGroup
                    title="Investigate"
                    items={result.analysis.recommended_actions.investigate}
                  />
                  <ActionGroup
                    title="Prevent Recurrence"
                    items={result.analysis.recommended_actions.prevent_recurrence}
                  />
                </div>
                <p className="mt-4 text-[10px] text-slate-500">
                  AI-assisted guidance — analyst review required.
                </p>
              </Panel>
            </>
          ) : (
            <section className="rb-glass rounded-2xl p-5">
              <p className="font-heading text-[13px] text-slate-100">
                Business analysis unavailable
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                Framework mappings above are still valid. The business explanation
                service did not return a result.
              </p>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}
