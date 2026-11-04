"use client";

import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChartDay, type ProgressPoint } from "@/components/progress/types";
import { designTokens } from "@/lib/design-tokens";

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
    return <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted">No bodyweight logs yet.</div>;
  }

  return (
    <section aria-labelledby="bodyweight-chart-heading">
      <div className="flex items-center justify-between gap-4">
        <h3 id="bodyweight-chart-heading" className="text-base font-semibold text-primary">Bodyweight</h3>
        <span className="text-xs text-muted">{unit === "kg" ? "kg" : "% vs first"}</span>
      </div>
      <div className="mt-2 h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 8, bottom: 4, left: 4 }}>
            <XAxis dataKey="label" tick={{ fill: designTokens.muted, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: designTokens.muted, fontSize: 11 }} tickLine={false} axisLine={false} width={42} domain={["auto", "auto"]}>
            </YAxis>
            {isOwner && unit === "kg" && targetBodyweightKg !== null && <ReferenceLine y={targetBodyweightKg} stroke={designTokens.accent} strokeDasharray="5 5" label={{ value: "Target", fill: designTokens.accent, fontSize: 11, position: "insideTopRight" }} />}
            <Tooltip
              contentStyle={{ background: designTokens.surface2, border: `1px solid ${designTokens.border}`, borderRadius: 12, color: designTokens.primary }}
              labelStyle={{ color: designTokens.secondary }}
              formatter={(value) => [typeof value === "number" ? `${value.toFixed(1)}${unit === "kg" ? " kg" : "%"}` : value, unit === "kg" ? "Bodyweight" : "Change"]}
            />
            <Area type="monotone" dataKey="value" stroke={designTokens.accent} strokeWidth={3} fill={designTokens.accent} fillOpacity={0.12} dot={{ r: 3, fill: designTokens.accent }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
