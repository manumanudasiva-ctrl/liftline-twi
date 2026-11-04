"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChartDay, type ProgressPoint } from "@/components/progress/types";
import { designTokens } from "@/lib/design-tokens";

export default function StrengthChart({ data }: { data: ProgressPoint[] }) {
  const exercises = useMemo(() => {
    const unique = new Map<number, string>();
    data.filter((point) => point.series === "lift" && point.exercise_id !== null).forEach((point) => {
      unique.set(point.exercise_id as number, point.exercise_name ?? "Exercise");
    });
    return [...unique.entries()];
  }, [data]);
  const [selectedExercise, setSelectedExercise] = useState<number | null>(null);
  const activeExercise = exercises.some(([id]) => id === selectedExercise) ? selectedExercise : exercises[0]?.[0] ?? null;
  const points = data
    .filter((point) => point.series === "lift" && point.exercise_id === activeExercise)
    .map((point) => ({ ...point, label: formatChartDay(point.day) }));
  const unit = points[0]?.unit ?? "kg";

  if (exercises.length === 0) {
    return <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted">No lifts yet — log your first set.</div>;
  }

  return (
    <section aria-labelledby="strength-chart-heading">
      <div className="flex items-center justify-between gap-4">
        <h3 id="strength-chart-heading" className="text-base font-semibold text-primary">Strength</h3>
        <span className="text-xs text-muted">{unit === "kg" ? "e1RM kg" : "% vs first"}</span>
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Exercises">
        {exercises.map(([id, name]) => (
          <button
            className={`min-h-9 shrink-0 rounded-full border px-4 text-xs font-semibold transition ${id === activeExercise ? "border-accent bg-accent text-bg" : "border-border text-secondary hover:border-secondary hover:text-primary"}`}
            key={id}
            type="button"
            onClick={() => setSelectedExercise(id)}
            aria-pressed={id === activeExercise}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="mt-2 h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
            <XAxis dataKey="label" tick={{ fill: designTokens.muted, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: designTokens.muted, fontSize: 11 }} tickLine={false} axisLine={false} width={42} domain={["auto", "auto"]}>
            </YAxis>
            <Tooltip
              contentStyle={{ background: designTokens.surface2, border: `1px solid ${designTokens.border}`, borderRadius: 12, color: designTokens.primary }}
              labelStyle={{ color: designTokens.secondary }}
              formatter={(value) => [typeof value === "number" ? `${value.toFixed(1)}${unit === "kg" ? " kg" : "%"}` : value, unit === "kg" ? "e1RM" : "Progress"]}
            />
            <Area type="monotone" dataKey="value" stroke={designTokens.accent} strokeWidth={3} fill={designTokens.accent} fillOpacity={0.12} dot={{ r: 3, fill: designTokens.accent }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
