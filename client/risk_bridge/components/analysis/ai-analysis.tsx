"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { ScanReport } from "@/components/analysis/scan-report";
import { protectedFetch } from "@/lib/api";
import type { AnalysisScan } from "@/lib/analysis";
import { cn } from "@/lib/utils";

const pipelineSteps = [
  "Parsing Alert",
  "Loading 199 Framework Controls",
  "Nemotron Reranking",
  "Bolt Business Analysis",
  "Preparing Saved Report",
];

function errorDetail(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const value = (payload as { detail?: unknown }).detail;
    if (typeof value === "string") return value;
  }
  return fallback;
}

export function AiAnalysis() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<AnalysisScan | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setResult(null);
    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Please select a .json alert file.");
      return;
    }
    if (file.size > 256 * 1024) {
      setError("That file is larger than the 256 KB limit.");
      return;
    }
    try {
      const text = await file.text();
      JSON.parse(text);
      setFileName(file.name);
      setFileContent(text);
    } catch {
      setError("That file is not valid JSON. Choose a JSON alert file.");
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
      setError("Choose a JSON alert file first.");
      return;
    }
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const response = await protectedFetch("/analysis/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: fileContent,
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) {
        const fallback =
          response.status === 503
            ? "NVIDIA analysis is unavailable. The alert evidence was still saved."
            : "The scan could not be completed.";
        throw new Error(errorDetail(payload, fallback));
      }
      setResult(payload as AnalysisScan);
    } catch (caught) {
      if (caught instanceof TypeError) {
        setError("Backend unavailable. Confirm Docker Compose is running.");
      } else {
        setError(
          caught instanceof Error ? caught.message : "Unexpected scan failure.",
        );
      }
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-ink-100 uppercase">
            AI GRC Analysis
          </p>
          <h2 className="mt-2 font-sans text-2xl tracking-[-0.03em] text-ink-100">
            Analyze Security Alert
          </h2>
          <p className="mt-1 text-[12px] text-ink-500">
            Persisted analysis with human-controlled validation.
          </p>
        </div>
        <Badge
          variant="outline"
          className="h-6 border-ink-600 bg-ink-800 px-3 text-[10px] text-ink-100! uppercase"
        >
          Saved to Scan History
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
            "rounded-xl border border-dashed border-ink-700 bg-ink-900 px-6 py-10 text-center transition-colors duration-200",
            dragging && "border-ink-600 bg-ink-900",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            onChange={onFileChange}
            className="hidden"
          />
          <div className="mx-auto grid size-10 place-items-center rounded-xl border border-ink-600 bg-ink-800 font-mono text-[10px] text-ink-100">
            JSON
          </div>
          <p className="mt-4 font-sans text-[14px] text-ink-100">
            Drag &amp; drop a Wazuh-style JSON alert
          </p>
          <p className="mt-1 text-[11px] text-ink-500">
            or choose a file · maximum 256 KB
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rb-hover mt-4 rounded-lg border border-ink-700 bg-ink-900 px-4 py-2 text-[12px] text-ink-200 hover:border-ink-600"
          >
            Choose file
          </button>
          {fileName ? (
            <p className="mt-3 font-mono text-[11px] text-ink-100">{fileName}</p>
          ) : (
            <p className="mt-3 text-[10px] text-ink-500">
              Sample: demo/ssh-bruteforce-alert.json
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] text-ink-500">
            Alerts are persisted; risks and incidents remain human-controlled.
          </p>
          <button
            type="button"
            onClick={() => void runScan()}
            disabled={!fileContent || processing}
            className="rb-hover rounded-xl border border-ink-600 bg-ink-200 px-5 py-2.5 text-[12px] font-semibold text-[#101011] hover:bg-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {processing ? "Scanning…" : "Scan with AI"}
          </button>
        </div>
      </section>

      {processing ? (
        <section className="rb-glass rounded-2xl p-5">
          <p className="text-[10px] tracking-[0.2em] text-ink-100 uppercase">
            Running analysis
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {pipelineSteps.map((step) => (
              <div
                key={step}
                className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3"
              >
                <span className="size-1.5 rounded-full bg-ink-900 motion-safe:animate-pulse" />
                <span className="text-[11px] leading-snug text-ink-200">{step}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {error ? (
        <section className="rounded-2xl border border-ink-600 bg-ink-900 p-5">
          <p className="font-sans text-[13px] text-ink-100">Scan failed</p>
          <p className="mt-2 text-[12px] text-ink-300">{error}</p>
        </section>
      ) : null}

      {result ? <ScanReport scan={result} showViewSecurityAlert /> : null}
    </div>
  );
}
