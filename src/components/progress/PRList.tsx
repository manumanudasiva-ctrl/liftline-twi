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
      <div className="flex items-center justify-between gap-3">
        <h3 id="pr-list-heading" className="text-base font-semibold text-zinc-100">Personal records</h3>
        <span className="text-xs text-zinc-500">Best e1RM</span>
      </div>
      <div className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/50">
        {records.map((record) => (
          <div className="flex items-center justify-between gap-3 px-4 py-3" key={record.exercise_id ?? record.exercise_name}>
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="text-lg">🏆</span>
              <span className="truncate text-sm font-medium text-zinc-200">{record.exercise_name}</span>
            </div>
            <span className="shrink-0 text-sm font-semibold text-lime-300">{formatProgressValue(record.value, record.unit)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
