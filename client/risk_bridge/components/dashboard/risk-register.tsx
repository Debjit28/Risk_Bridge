"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { protectedFetch } from "@/lib/api";
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  levelForScore,
  type RiskRecord,
} from "@/lib/risk";
import { cn } from "@/lib/utils";

type RiskForm = {
  title: string;
  description: string;
  likelihood: number;
  impact: number;
};

const emptyForm: RiskForm = {
  title: "",
  description: "",
  likelihood: 3,
  impact: 3,
};

async function errorDetail(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as {
    detail?: string;
  } | null;
  return data?.detail ?? `Request failed (${response.status})`;
}

function LevelBadge({ level }: { level: string }) {
  const styles: Record<string, string> = {
    LOW: "border-white/10 bg-white/[0.03] text-slate-300!",
    MEDIUM: "border-sky-300/20 bg-sky-400/10 text-sky-200!",
    HIGH: "border-amber-300/20 bg-amber-400/10 text-amber-100!",
    CRITICAL: "border-rose-300/20 bg-rose-400/10 text-rose-100!",
  };
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-5 px-2 text-[9px] tracking-[0.1em] uppercase",
        styles[level] ?? styles.LOW,
      )}
    >
      {level}
    </Badge>
  );
}

export function RiskRegister() {
  const router = useRouter();
  const [risks, setRisks] = useState<RiskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RiskRecord | null>(null);
  const [form, setForm] = useState<RiskForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmRisk, setConfirmRisk] = useState<RiskRecord | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/risks");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        throw new Error(await errorDetail(response));
      }
      setRisks((await response.json()) as RiskRecord[]);
    } catch (caught) {
      if (caught instanceof Error && /session|auth/i.test(caught.message)) {
        router.replace("/sign-in");
        return;
      }
      setError(
        caught instanceof Error ? caught.message : "Could not load risks.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setDialogOpen(true);
  }

  function openEdit(risk: RiskRecord) {
    setEditing(risk);
    setForm({
      title: risk.title,
      description: risk.description,
      likelihood: risk.likelihood,
      impact: risk.impact,
    });
    setFormError("");
    setDialogOpen(true);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const title = form.title.trim();
    const description = form.description.trim();
    if (!title || !description) {
      setFormError("Title and description are required.");
      return;
    }

    setSaving(true);
    try {
      const response = await protectedFetch(
        editing ? `/risks/${editing.id}` : "/risks",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description,
            likelihood: Number(form.likelihood),
            impact: Number(form.impact),
          }),
        },
      );
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        throw new Error(await errorDetail(response));
      }
      const saved = (await response.json()) as RiskRecord;
      setRisks((current) =>
        editing
          ? current.map((risk) => (risk.id === saved.id ? saved : risk))
          : [saved, ...current],
      );
      setDialogOpen(false);
      setEditing(null);
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Could not save the risk.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteRisk() {
    if (!confirmRisk) return;
    setError("");
    try {
      const response = await protectedFetch(`/risks/${confirmRisk.id}`, {
        method: "DELETE",
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok && response.status !== 404) {
        throw new Error(await errorDetail(response));
      }
      setRisks((current) => current.filter((risk) => risk.id !== confirmRisk.id));
      setConfirmRisk(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not delete the risk.",
      );
    }
  }

  const previewScore = Number(form.likelihood) * Number(form.impact);
  const previewLevel = levelForScore(previewScore);
  const sortedRisks = [...risks].sort((a, b) => b.risk_score - a.risk_score);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
            Risk management
          </p>
          <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
            Risk Register
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Tenant-scoped risks assessed with the documented 5×5 matrix.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rb-hover rounded-xl border border-sky-300/30 bg-sky-400/90 px-5 py-2.5 text-[12px] font-semibold text-[#06121c] hover:bg-sky-300"
        >
          New Risk
        </button>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      <section className="rb-glass rounded-2xl p-5">
        {loading ? (
          <p className="py-10 text-center text-[12px] text-slate-400">
            Loading risks…
          </p>
        ) : sortedRisks.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-heading text-[15px] text-slate-100">
              No risks have been assessed yet.
            </p>
            <p className="mt-2 text-[12px] text-slate-500">
              Assess a risk to see it here.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="rb-hover mt-5 rounded-lg border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-[12px] text-sky-100 hover:border-sky-300/45"
            >
              Create your first risk
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  <th className="pb-3 font-medium">Risk</th>
                  <th className="pb-3 font-medium">Likelihood</th>
                  <th className="pb-3 font-medium">Impact</th>
                  <th className="pb-3 font-medium">Score</th>
                  <th className="pb-3 font-medium">Level</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {sortedRisks.map((risk) => (
                  <tr key={risk.id} className="text-[12px]">
                    <td className="max-w-[280px] py-3.5 pr-4">
                      <p className="font-medium text-slate-100">{risk.title}</p>
                      <p
                        className="mt-0.5 truncate text-[11px] text-slate-500"
                        title={risk.description}
                      >
                        {risk.description}
                      </p>
                    </td>
                    <td className="py-3.5 text-slate-300">
                      {risk.likelihood} — {LIKELIHOOD_LABELS[risk.likelihood]}
                    </td>
                    <td className="py-3.5 text-slate-300">
                      {risk.impact} — {IMPACT_LABELS[risk.impact]}
                    </td>
                    <td className="py-3.5 font-mono text-sky-200">
                      {risk.risk_score}
                    </td>
                    <td className="py-3.5">
                      <LevelBadge level={risk.risk_level} />
                    </td>
                    <td className="py-3.5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(risk)}
                          className="rb-hover rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-300 hover:border-sky-300/25"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRisk(risk)}
                          className="rb-hover rounded-lg border border-rose-300/15 bg-rose-400/[0.05] px-3 py-1.5 text-[11px] text-rose-100 hover:border-rose-300/35"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rb-glass rounded-2xl p-5">
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Risk methodology
        </p>
        <p className="mt-3 font-heading text-[14px] text-white">
          Risk Score = Likelihood × Impact
        </p>
        <p className="mt-2 text-[12px] leading-5 text-slate-400">
          Likelihood represents how likely the risk scenario is to occur. Impact
          represents the severity of business consequences if it occurs. These
          are RiskBridge&apos;s documented MVP assessment bands; the backend
          calculates the final score and level.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-slate-300">
            1–4 LOW
          </span>
          <span className="rounded-lg border border-sky-300/20 bg-sky-400/10 px-3 py-1.5 text-sky-200">
            5–9 MEDIUM
          </span>
          <span className="rounded-lg border border-amber-300/20 bg-amber-400/10 px-3 py-1.5 text-amber-100">
            10–16 HIGH
          </span>
          <span className="rounded-lg border border-rose-300/20 bg-rose-400/10 px-3 py-1.5 text-rose-100">
            17–25 CRITICAL
          </span>
        </div>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg border-white/10 bg-[#0d1016] text-slate-100">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg text-white">
              {editing ? "Edit risk" : "New risk"}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-slate-400">
              Assess likelihood and impact. The backend calculates the final
              score and level.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submitForm} className="space-y-4">
            <div>
              <label
                htmlFor="risk-title"
                className="text-[11px] tracking-[0.08em] text-slate-400 uppercase"
              >
                Title
              </label>
              <input
                id="risk-title"
                required
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-3 text-[13px] text-slate-100 outline-none focus:border-sky-300/40"
              />
            </div>

            <div>
              <label
                htmlFor="risk-description"
                className="text-[11px] tracking-[0.08em] text-slate-400 uppercase"
              >
                Description
              </label>
              <textarea
                id="risk-description"
                required
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-3 text-[13px] text-slate-100 outline-none focus:border-sky-300/40"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="risk-likelihood"
                  className="text-[11px] tracking-[0.08em] text-slate-400 uppercase"
                >
                  Likelihood
                </label>
                <select
                  id="risk-likelihood"
                  value={form.likelihood}
                  onChange={(event) =>
                    setForm({ ...form, likelihood: Number(event.target.value) })
                  }
                  className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#11141b] px-4 py-3 text-[13px] text-slate-100 outline-none focus:border-sky-300/40"
                >
                  {Object.entries(LIKELIHOOD_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {value} — {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="risk-impact"
                  className="text-[11px] tracking-[0.08em] text-slate-400 uppercase"
                >
                  Impact
                </label>
                <select
                  id="risk-impact"
                  value={form.impact}
                  onChange={(event) =>
                    setForm({ ...form, impact: Number(event.target.value) })
                  }
                  className="mt-2 w-full rounded-xl border border-white/[0.1] bg-[#11141b] px-4 py-3 text-[13px] text-slate-100 outline-none focus:border-sky-300/40"
                >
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
                Likelihood {form.likelihood} × Impact {form.impact} ={" "}
                {previewScore} · {previewLevel}
              </p>
            </div>

            {formError ? (
              <div className="rounded-xl border border-rose-300/20 bg-rose-400/[0.05] p-3 text-[12px] text-rose-100">
                {formError}
              </div>
            ) : null}

            <DialogFooter className="gap-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="rb-hover rounded-lg border border-white/[0.1] bg-white/[0.03] px-4 py-2 text-[12px] text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rb-hover rounded-lg border border-sky-300/30 bg-sky-400/90 px-4 py-2 text-[12px] font-semibold text-[#06121c] disabled:opacity-60"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Create risk"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmRisk !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmRisk(null);
        }}
      >
        <AlertDialogContent className="border-white/10 bg-[#0d1016] text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-base text-white">
              Delete this risk?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] text-slate-400">
              {confirmRisk?.title} will be removed from the tenant-scoped risk
              register. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="border-white/10 bg-white/[0.03] text-slate-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void deleteRisk()}
              className="border-rose-300/20 bg-rose-400/15 text-rose-100"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
