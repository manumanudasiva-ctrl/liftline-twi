"use client";

import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChartDay, type ProgressPoint } from "@/components/progress/types";

type BodyweightChartProps = {
  data: ProgressPoint[];
  isOwner: boolean;
  targetBodyweightKg: number | null;
};

export default function BodyweightChart({ data, isOwner, targetBodyweightKg }: BodyweightChartProps) {
  const points = data
    .filter((point) => point.series === "bodyweight")
    .map((point) => ({ ...point, label: formatChartDay(point.day) }));
  const unit = points[0]?.unit ?? "kg";

  if (points.length === 0) {
    return <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-6 text-sm text-zinc-500">No bodyweight logs yet.</div>;
  }

  return (
    <section aria-labelledby="bodyweight-chart-heading">
      <div className="flex items-center justify-between gap-3">
        <h3 id="bodyweight-chart-heading" className="text-base font-semibold text-zinc-100">Bodyweight</h3>
        <span className="text-xs text-zinc-500">{unit === "kg" ? "kg" : "% vs first"}</span>
      </div>
      <div className="mt-2 h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
            <XAxis dataKey="label" tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: "#71717a", fontSize: 11 }} tickLine={false} axisLine={false} width={42} domain={["auto", "auto"]}>
            </YAxis>
            {isOwner && unit === "kg" && targetBodyweightKg !== null && <ReferenceLine y={targetBodyweightKg} stroke="#a3e635" strokeDasharray="5 5" label={{ value: "Target", fill: "#a3e635", fontSize: 11, position: "insideTopRight" }} />}
            <Tooltip
              contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 12, color: "#f4f4f5" }}
              labelStyle={{ color: "#a1a1aa" }}
              formatter={(value) => [typeof value === "number" ? `${value.toFixed(1)}${unit === "kg" ? " kg" : "%"}` : value, unit === "kg" ? "Bodyweight" : "Change"]}
            />
            <Area type="monotone" dataKey="value" stroke="#a3e635" strokeWidth={3} fill="#a3e635" fillOpacity={0.12} dot={{ r: 3, fill: "#a3e635" }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
