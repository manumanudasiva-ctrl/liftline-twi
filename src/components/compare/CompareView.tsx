"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CSSProperties } from "react";
import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import type { Database } from "@/lib/types/db";

type ComparisonRow = Database["public"]["Functions"]["get_pr_comparison"]["Returns"][number];
type Metric = "bw_ratio" | "progress_pct" | "best_e1rm_kg";

const metrics: Array<{ value: Metric; label: string }> = [
  { value: "bw_ratio", label: "×Bodyweight" },
  { value: "progress_pct", label: "Progress %" },
  { value: "best_e1rm_kg", label: "kg" },
];

function metricValue(row: ComparisonRow, metric: Metric) {
  if (metric === "bw_ratio") return row.bw_ratio;
  if (metric === "progress_pct") return row.progress_pct;
  return row.best_e1rm_kg;
}

function displayValue(row: ComparisonRow, metric: Metric) {
  if (metric === "best_e1rm_kg" && row.kg_hidden && !row.is_me) return "🔒 hidden";
  const value = metricValue(row, metric);
  if (value === null) return "—";
  if (metric === "bw_ratio") return `${Number(value).toFixed(2)}×`;
  if (metric === "progress_pct") return `${Number(value) >= 0 ? "+" : ""}${Number(value).toFixed(1)}%`;
  return `${Number(value).toFixed(1)} kg`;
}

function initials(displayName: string) {
  return displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
}

function CompareAvatar({ name, label }: { name: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-lime-400 bg-zinc-800 text-sm font-black text-lime-300 shadow-[0_0_0_3px_rgb(163_230_53_/_0.12)]" aria-label={`${name} initials`}>
        {initials(name)}
      </div>
      <span className="max-w-24 truncate text-xs font-semibold text-zinc-300">{label}</span>
    </div>
  );
}

export default function CompareView({ rows, initialMetric }: { rows: ComparisonRow[]; initialMetric: Metric }) {
  const router = useRouter();
  const [metric, setMetric] = useState(initialMetric);
  const exercises = [...new Map(rows.map((row) => [row.exercise_id, row.exercise_name])).entries()];
  const hasFriend = rows.some((row) => !row.is_me);

  const chooseMetric = (nextMetric: Metric) => {
    setMetric(nextMetric);
    router.replace(`/compare?m=${nextMetric}`, { scroll: false });
  };

  return (
    <>
      {hasFriend && (
        <div className="mb-6 flex items-center justify-center gap-5" data-testid="compare-vs" aria-label="You compared with your friend">
          <CompareAvatar name={rows.find((row) => row.is_me)?.display_name ?? "You"} label="You" />
          <span className="text-sm font-black uppercase tracking-[0.2em] text-lime-400">vs</span>
          <CompareAvatar name={rows.find((row) => !row.is_me)?.display_name ?? "Friend"} label={rows.find((row) => !row.is_me)?.display_name ?? "Friend"} />
        </div>
      )}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-zinc-800 bg-zinc-900 p-1.5" role="tablist" aria-label="Comparison metric">
        {metrics.map((item) => (
          <button
            className={`min-h-11 rounded-xl px-2 text-xs font-bold transition sm:text-sm ${metric === item.value ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"}`}
            key={item.value}
            type="button"
            role="tab"
            aria-selected={metric === item.value}
            onClick={() => chooseMetric(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {!hasFriend ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/60 px-4 py-10 text-center">
          <Users className="mx-auto text-zinc-600" size={28} strokeWidth={1.8} aria-hidden="true" />
          <p className="mt-4 font-semibold text-zinc-200">Compare unlocks when you and a friend follow each other.</p>
          <Link className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime-400 px-4 text-sm font-bold text-zinc-950 hover:bg-lime-300" href="/people">
            Find training partners
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {exercises.map(([exerciseId, exerciseName]) => {
            const exerciseRows = rows
              .filter((row) => row.exercise_id === exerciseId)
              .sort((left, right) => (metricValue(right, metric) ?? -Infinity) - (metricValue(left, metric) ?? -Infinity));
            const max = Math.max(...exerciseRows.map((row) => metricValue(row, metric) ?? 0), 0);

            return (
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4" key={exerciseId}>
                <h2 className="text-lg font-bold text-zinc-100">{exerciseName}</h2>
                <div className="mt-4 space-y-4">
                  {exerciseRows.map((row) => {
                    const value = metricValue(row, metric);
                    const isHidden = metric === "best_e1rm_kg" && row.kg_hidden && !row.is_me;
                    const width = value !== null && max > 0 ? Math.max(4, (Number(value) / max) * 100) : 0;
                    return (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3" key={row.user_id}>
                        <div className="flex items-center justify-between gap-3">
                          <span className={row.is_me ? "font-bold text-lime-300" : "font-semibold text-zinc-200"}>{row.is_me ? "You" : row.display_name}</span>
                          <span className={isHidden ? "rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-zinc-600" : "text-base font-black text-zinc-100"}>{displayValue(row, metric)}</span>
                        </div>
                        <div className="mt-3 h-2 rounded-full bg-zinc-800" aria-hidden="true">
                          <div className={`compare-bar h-2 rounded-full ${isHidden ? "bg-zinc-800" : "bg-lime-400"}`} style={{ "--bar-width": `${isHidden ? 0 : width}%` } as CSSProperties} data-testid="compare-bar" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
