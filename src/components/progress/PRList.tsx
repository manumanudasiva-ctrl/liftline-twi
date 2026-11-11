import { Trophy } from "lucide-react";
import { formatProgressValue, type ProgressPoint } from "@/components/progress/types";

export default function PRList({ data }: { data: ProgressPoint[] }) {
  const records = [...data
    .filter((point) => point.series === "lift" && point.exercise_name)
    .reduce((best, point) => {
      const key = point.exercise_id ?? point.exercise_name ?? "exercise";
      const current = best.get(key);
      if (!current || point.value > current.value) best.set(key, point);
      return best;
    }, new Map<number | string, ProgressPoint>())
    .values()]
    .sort((a, b) => b.value - a.value);

  if (records.length === 0) return null;

  return (
    <section aria-labelledby="pr-list-heading">
      <div className="flex items-center justify-between gap-4">
        <h3 id="pr-list-heading" className="text-base font-semibold text-primary">Personal records</h3>
        <span className="text-xs text-muted">Best e1RM</span>
      </div>
      <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-surface">
        {records.map((record) => (
          <div className="flex items-center justify-between gap-4 px-4 py-4" key={record.exercise_id ?? record.exercise_name}>
            <div className="flex min-w-0 items-center gap-4">
              <Trophy className="shrink-0 text-accent" size={18} aria-hidden="true" />
              <span className="truncate text-sm font-medium text-primary">{record.exercise_name}</span>
            </div>
            <span className="shrink-0 text-sm font-semibold text-lifting">{formatProgressValue(record.value, record.unit)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
