"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { protectedFetch } from "@/lib/api";
import { IMPACT_LABELS, LIKELIHOOD_LABELS, levelForScore } from "@/lib/risk";

export type RiskPrefill = {
  title: string;
  description: string;
  incident_id?: string | null;
};

type CreatedRisk = {
  id: string;
  title: string;
  likelihood: number;
  impact: number;
  risk_score: number;
  risk_level: string;
};

export function RiskAssessmentDialog({
  open,
  onOpenChange,
  prefill,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill: RiskPrefill;
  onCreated?: (risk: CreatedRisk) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(prefill.title);
  const [description, setDescription] = useState(prefill.description);
  const [likelihood, setLikelihood] = useState<number | null>(null);
  const [impact, setImpact] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedRisk | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(prefill.title);
      setDescription(prefill.description);
      setLikelihood(null);
      setImpact(null);
      setError("");
      setCreated(null);
    }
  }, [open, prefill.title, prefill.description, prefill.incident_id]);

  const previewScore = likelihood !== null && impact !== null ? likelihood * impact : null;
  const previewLevel = previewScore === null ? "—" : levelForScore(previewScore);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (likelihood === null || impact === null) {
      setError("Select both Likelihood and Impact before saving.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        likelihood,
        impact,
      };
      if (prefill.incident_id) body.incident_id = prefill.incident_id;
      const response = await protectedFetch("/risks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        throw new Error(payload?.detail ?? "Could not save this risk.");
      }
      const saved = (await response.json()) as CreatedRisk;
      setCreated(saved);
      onCreated?.(saved);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not save this risk.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl border-white/10 bg-[#0d1016] text-slate-100">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg text-white">
            Assess as Risk
          </DialogTitle>
          <DialogDescription className="text-[12px] text-slate-300">
            You decide Likelihood and Impact. RiskBridge calculates the final
            score and level on the server.
          </DialogDescription>
        </DialogHeader>

        {created ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-sky-300/20 bg-sky-400/[0.06] p-4">
              <Badge
                variant="outline"
                className="h-5 border-sky-300/25 bg-sky-400/10 px-2 text-[9px] text-sky-200"
              >
                Risk assessment created
              </Badge>
              <p className="mt-3 font-heading text-[14px] text-white">
                {created.title}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-[11px]">
                <div>
                  <p className="text-slate-400">Likelihood</p>
                  <p className="font-mono text-white">{created.likelihood}</p>
                </div>
                <div>
                  <p className="text-slate-400">Impact</p>
                  <p className="font-mono text-white">{created.impact}</p>
                </div>
                <div>
                  <p className="text-slate-400">Score</p>
                  <p className="font-mono text-sky-200">{created.risk_score}</p>
                </div>
                <div>
                  <p className="text-slate-400">Level</p>
                  <p className="font-mono text-white">{created.risk_level}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                href="/risks"
                onClick={() => onOpenChange(false)}
                className="rb-hover rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-[12px] text-slate-200"
              >
                View Risk Register
              </Link>
              <Link
                href="/risk-matrix"
                onClick={() => onOpenChange(false)}
                className="rb-hover rounded-lg border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-[12px] text-sky-100"
              >
                View Risk Matrix
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="assess-title"
                className="text-[11px] tracking-[0.08em] text-slate-300 uppercase"
              >
                Risk title
              </label>
              <input
                id="assess-title"
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-[13px] text-white outline-none focus:border-sky-300/40"
              />
            </div>
            <div>
              <label
                htmlFor="assess-description"
                className="text-[11px] tracking-[0.08em] text-slate-300 uppercase"
              >
                Description / context
              </label>
              <textarea
                id="assess-description"
                required
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-[13px] text-white outline-none focus:border-sky-300/40"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="assess-likelihood"
                  className="text-[11px] tracking-[0.08em] text-slate-300 uppercase"
                >
                  Likelihood — your assessment
                </label>
                <select
                  id="assess-likelihood"
                  value={likelihood ?? ""}
                  onChange={(event) =>
                      setLikelihood(event.target.value === "" ? null : Number(event.target.value))
                    }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#11141b] px-4 py-3 text-[13px] text-white outline-none focus:border-sky-300/40"
                >
                  <option value="">Select likelihood</option>
                  {Object.entries(LIKELIHOOD_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {value} — {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="assess-impact"
                  className="text-[11px] tracking-[0.08em] text-slate-300 uppercase"
                >
                  Impact — your assessment
                </label>
                <select
                  id="assess-impact"
                  value={impact ?? ""}
                  onChange={(event) =>
                      setImpact(event.target.value === "" ? null : Number(event.target.value))
                    }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#11141b] px-4 py-3 text-[13px] text-white outline-none focus:border-sky-300/40"
                >
                  <option value="">Select impact</option>
                  {Object.entries(IMPACT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {value} — {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="rounded-xl border border-sky-300/15 bg-sky-400/[0.05] p-3 text-[12px] text-slate-200">
              Preview only — backend remains authoritative
              <p className="mt-1 font-mono text-[12px] text-sky-200">
                {likelihood ?? "—"} × {impact ?? "—"} = {previewScore ?? "—"} · {previewLevel}
              </p>
            </div>
            {error ? (
              <div className="rounded-xl border border-rose-300/20 bg-rose-400/[0.05] p-3 text-[12px] text-rose-100">
                {error}
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-[12px] text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rb-hover rounded-lg border border-sky-300/30 bg-sky-400/90 px-4 py-2 text-[12px] font-semibold text-[#06121c] disabled:opacity-60"
              >
                {saving ? "Saving…" : "Create Risk"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
