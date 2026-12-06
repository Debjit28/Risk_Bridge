"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { protectedFetch } from "@/lib/api";

const CATEGORIES = [
  "Remediated",
  "False Positive",
  "Accepted Risk",
  "Other",
] as const;

export type ResolvedIncident = {
  status?: string;
  resolved_at?: string | null;
  resolution_note?: string | null;
  resolution_category?: string | null;
  resolved_by?: string | null;
};

export function ResolveIncidentDialog({
  open,
  onOpenChange,
  incidentId,
  onResolved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  incidentId: string;
  onResolved?: (resolved: ResolvedIncident) => void;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Remediated");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim()) {
      setError("Resolution note is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await protectedFetch(`/incidents/${incidentId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolution_category: category,
          resolution_note: note.trim(),
        }),
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        throw new Error(payload?.detail ?? "Could not resolve this incident.");
      }
      const resolved = (await response.json()) as ResolvedIncident;
      onResolved?.(resolved);
      onOpenChange(false);
      setNote("");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not resolve this incident.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-ink-700 bg-[#0d1016] text-ink-100">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg text-ink-100">
            Resolve Incident
          </DialogTitle>
          <DialogDescription className="text-[12px] text-ink-300">
            Confirm resolution. Nothing is deleted; history remains available.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label
              htmlFor="resolution-category"
              className="text-[11px] tracking-[0.08em] text-ink-300 uppercase"
            >
              Resolution Category
            </label>
            <select
              id="resolution-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as (typeof CATEGORIES)[number])
              }
              className="mt-2 w-full rounded-xl border border-ink-700 bg-[#11141b] px-4 py-3 text-[13px] text-ink-100 outline-none"
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="resolution-note"
              className="text-[11px] tracking-[0.08em] text-ink-300 uppercase"
            >
              Resolution Note
            </label>
            <textarea
              id="resolution-note"
              required
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What was remediated/verified? Why false positive/accepted risk?"
              className="mt-2 w-full rounded-xl border border-ink-700 bg-white/[0.035] px-4 py-3 text-[13px] text-ink-100 outline-none"
            />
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
              className="rounded-lg border border-ink-700 bg-white/[0.03] px-4 py-2 text-[12px] text-ink-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg border border-sky-300/30 bg-sky-400/90 px-4 py-2 text-[12px] font-semibold text-[#06121c] disabled:opacity-60"
            >
              {saving ? "Resolving…" : "Confirm Resolution"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
