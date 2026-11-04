"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CSSProperties } from "react";
import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import type { Database } from "@/lib/types/db";
import { initials } from "@/lib/initials";
import Button, { buttonStyles } from "@/components/ui/Button";
import Card from "@/components/ui/Card";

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


function CompareAvatar({ name, label }: { name: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-border bg-surface-2 text-sm font-semibold text-primary" aria-label={`${name} initials`}>
        {initials(name)}
      </div>
      <span className="max-w-24 truncate text-xs font-semibold text-secondary">{label}</span>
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
        <div className="mb-6 flex items-center justify-center gap-6" data-testid="compare-vs" aria-label="You compared with your friend">
          <CompareAvatar name={rows.find((row) => row.is_me)?.display_name ?? "You"} label="You" />
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">vs</span>
          <CompareAvatar name={rows.find((row) => !row.is_me)?.display_name ?? "Friend"} label={rows.find((row) => !row.is_me)?.display_name ?? "Friend"} />
        </div>
      )}
      <div className="flex gap-1 overflow-x-auto whitespace-nowrap rounded-2xl border border-border bg-surface p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Comparison metric">
        {metrics.map((item) => (
          <Button
            className={`shrink-0 px-3 text-xs sm:flex-1 sm:text-sm ${metric === item.value ? "" : "border-0 bg-transparent"}`}
            key={item.value}
            type="button"
            variant={metric === item.value ? "primary" : "ghost"}
            role="tab"
            aria-selected={metric === item.value}
            onClick={() => chooseMetric(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {!hasFriend ? (
        <Card className="mt-6 border-dashed py-10 text-center">
          <Users className="mx-auto text-muted" size={28} strokeWidth={1.8} aria-hidden="true" />
          <p className="mt-4 font-semibold text-primary">Compare unlocks when you and a friend follow each other.</p>
          <Link className={buttonStyles("primary", "mt-6 gap-2")} href="/people">
            Find training partners
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {exercises.map(([exerciseId, exerciseName]) => {
            const exerciseRows = rows
              .filter((row) => row.exercise_id === exerciseId)
              .sort((left, right) => (metricValue(right, metric) ?? -Infinity) - (metricValue(left, metric) ?? -Infinity));
            const max = Math.max(...exerciseRows.map((row) => metricValue(row, metric) ?? 0), 0);

            return (
              <Card as="section" key={exerciseId}>
                <h2 className="text-lg font-semibold text-primary">{exerciseName}</h2>
                <div className="mt-4 space-y-4">
                  {exerciseRows.map((row) => {
                    const value = metricValue(row, metric);
                    const isHidden = metric === "best_e1rm_kg" && row.kg_hidden && !row.is_me;
                    const width = value !== null && max > 0 ? Math.max(4, (Number(value) / max) * 100) : 0;
                    return (
                      <div className="rounded-xl border border-border bg-bg p-4" key={row.user_id}>
                        <div className="flex items-center justify-between gap-4">
                          <span className={row.is_me ? "font-bold text-primary" : "font-semibold text-primary"}>{row.is_me ? "You" : row.display_name}</span>
                          <span className={isHidden ? "rounded-lg border border-border bg-bg px-2.5 py-1 text-xs font-semibold text-muted" : "text-base font-semibold text-primary"}>{displayValue(row, metric)}</span>
                        </div>
                        <div className="mt-4 h-2 rounded-full bg-surface-2" aria-hidden="true">
                          <div className={`compare-bar h-2 rounded-full ${isHidden || !row.is_me ? "bg-surface-2" : "bg-accent"}`} style={{ "--bar-width": `${isHidden ? 0 : width}%` } as CSSProperties} data-testid="compare-bar" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
