"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { protectedFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type FrameworkRecord = {
  id: string;
  name: string;
  version: string;
  description: string | null;
};

type ControlRecord = {
  id: string;
  control_code: string;
  category: string;
  title: string;
  description: string;
};

export function FrameworksPage() {
  const router = useRouter();
  const [frameworks, setFrameworks] = useState<FrameworkRecord[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [controls, setControls] = useState<ControlRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [controlsLoading, setControlsLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await protectedFetch("/frameworks");
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error("Could not load frameworks.");
      const data = (await response.json()) as FrameworkRecord[];
      setFrameworks(data);
      const nextCounts: Record<string, number> = {};
      await Promise.all(
        data.map(async (framework) => {
          const result = await protectedFetch(`/frameworks/${framework.id}/controls`);
          if (result.ok) {
            const items = (await result.json()) as ControlRecord[];
            nextCounts[framework.id] = items.length;
          }
        }),
      );
      setCounts(nextCounts);
      setSelectedId(data[0]?.id ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load frameworks.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) {
      setControls([]);
      return;
    }
    let active = true;
    setControlsLoading(true);
    protectedFetch(`/frameworks/${selectedId}/controls`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load controls.");
        const data = (await response.json()) as ControlRecord[];
        if (active) setControls(data);
      })
      .catch(() => {
        if (active) setError("Could not load controls for this framework.");
      })
      .finally(() => {
        if (active) setControlsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return controls;
    return controls.filter((control) =>
      `${control.control_code} ${control.title} ${control.description}`
        .toLowerCase()
        .includes(term),
    );
  }, [controls, search]);

  const selected = frameworks.find((framework) => framework.id === selectedId);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
          Compliance
        </p>
        <h2 className="mt-2 font-heading text-2xl tracking-[-0.03em] text-white">
          Framework Catalog
        </h2>
        <p className="mt-1 text-[12px] text-slate-500">
          Reference data for mapping and analysis — not compliance coverage.
        </p>
      </div>

      {error ? (
        <section className="rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-5 text-[12px] text-rose-100">
          {error}
        </section>
      ) : null}

      {loading ? (
        <section className="rb-glass rounded-2xl p-10 text-center text-[12px] text-slate-400">
          Loading framework catalog…
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {frameworks.map((framework) => (
            <button
              type="button"
              key={framework.id}
              onClick={() => setSelectedId(framework.id)}
              className={cn(
                "rb-glass rb-hover rounded-2xl p-5 text-left",
                selectedId === framework.id && "border-sky-300/30 ring-1 ring-sky-300/30",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading text-[15px] text-white">
                  {framework.name} {framework.version}
                </h3>
                <Badge
                  variant="outline"
                  className="h-5 border-sky-300/20 bg-sky-400/10 px-2 text-[9px] text-sky-200! uppercase"
                >
                  Reference
                </Badge>
              </div>
              <p className="mt-5 font-heading text-3xl text-white">
                {counts[framework.id] ?? "—"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">stored entries</p>
              <p className="mt-3 text-[11px] leading-5 text-slate-400">
                {framework.description ?? "Versioned framework reference data."}
              </p>
            </button>
          ))}
        </div>
      )}

      <section className="rb-glass rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[9px] tracking-[0.22em] text-sky-300/80 uppercase">
              Stored entries
            </p>
            <h3 className="mt-2 font-heading text-[15px] text-white">
              {selected ? `${selected.name} ${selected.version}` : "Framework"}
            </h3>
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search code, title, description"
            className="w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-2.5 text-[12px] text-slate-100 outline-none focus:border-sky-300/40 sm:w-72"
          />
        </div>

        {controlsLoading ? (
          <p className="mt-5 text-[12px] text-slate-400">Loading entries…</p>
        ) : filtered.length === 0 ? (
          <p className="mt-5 text-[12px] text-slate-600">No matching entries.</p>
        ) : (
          <div className="mt-5 max-h-[520px] overflow-y-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-[#0d1016]">
                <tr className="border-b border-white/[0.07] text-[10px] tracking-[0.12em] text-slate-500 uppercase">
                  <th className="py-3 pr-4 font-medium">Code</th>
                  <th className="py-3 pr-4 font-medium">Title</th>
                  <th className="py-3 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((control) => (
                  <tr key={control.id} className="text-[12px]">
                    <td className="py-3 pr-4 font-mono text-[11px] text-sky-200">
                      {control.control_code}
                    </td>
                    <td className="py-3 pr-4 text-slate-200">{control.title}</td>
                    <td className="py-3 text-[11px] leading-5 text-slate-400">
                      {control.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-[10px] text-slate-600">
          Catalog entries are reference text. They do not indicate assessment results
          or certification.
        </p>
      </section>
    </div>
  );
}
