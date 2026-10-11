"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
      <div className="mt-6 flex rounded-xl bg-zinc-900 p-1" role="tablist" aria-label="Comparison metric">
        {metrics.map((item) => (
          <button
            className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold ${metric === item.value ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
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
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-700 px-4 py-10 text-center">
          <p className="text-zinc-300">Compare unlocks when you and a friend follow each other.</p>
          <a className="mt-3 inline-block font-semibold text-lime-400 hover:text-lime-300" href="/people">Find training partners →</a>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {exercises.map(([exerciseId, exerciseName]) => {
            const exerciseRows = rows
              .filter((row) => row.exercise_id === exerciseId)
              .sort((left, right) => (metricValue(right, metric) ?? -Infinity) - (metricValue(left, metric) ?? -Infinity));
            const max = Math.max(...exerciseRows.map((row) => metricValue(row, metric) ?? 0), 0);

            return (
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4" key={exerciseId}>
                <h2 className="text-lg font-semibold text-zinc-100">{exerciseName}</h2>
                <div className="mt-4 space-y-4">
                  {exerciseRows.map((row) => {
                    const value = metricValue(row, metric);
                    const width = value !== null && max > 0 ? Math.max(4, (Number(value) / max) * 100) : 0;
                    return (
                      <div key={row.user_id}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className={row.is_me ? "font-bold text-lime-300" : "text-zinc-300"}>{row.is_me ? "You" : row.display_name}</span>
                          <span className="text-zinc-300">{displayValue(row, metric)}</span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-zinc-800" aria-hidden="true">
                          <div className="h-2 rounded-full bg-lime-400" style={{ width: `${width}%` }} />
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
