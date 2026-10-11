"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Label, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChartDay, type ProgressPoint } from "@/components/progress/types";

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
    return <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-6 text-sm text-zinc-500">No lifts yet — log your first set.</div>;
  }

  return (
    <section aria-labelledby="strength-chart-heading">
      <div className="flex items-center justify-between gap-3">
        <h3 id="strength-chart-heading" className="text-base font-semibold text-zinc-100">Strength</h3>
        <span className="text-xs text-zinc-500">{unit === "kg" ? "e1RM kg" : "% vs first"}</span>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Exercises">
        {exercises.map(([id, name]) => (
          <button
            className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition ${id === activeExercise ? "border-lime-400 bg-lime-400/10 text-lime-300" : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"}`}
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
          <LineChart data={points} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
            <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} width={42} domain={["auto", "auto"]}>
              <Label value={unit === "kg" ? "e1RM kg" : "% vs first"} angle={-90} position="insideLeft" fill="#71717a" fontSize={11} />
            </YAxis>
            <Tooltip
              contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 12, color: "#f4f4f5" }}
              labelStyle={{ color: "#a1a1aa" }}
              formatter={(value) => [typeof value === "number" ? `${value.toFixed(1)}${unit === "kg" ? " kg" : "%"}` : value, unit === "kg" ? "e1RM" : "Progress"]}
            />
            <Line type="monotone" dataKey="value" stroke="#a3e635" strokeWidth={2.5} dot={{ r: 3, fill: "#a3e635" }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
