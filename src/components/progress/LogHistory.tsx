import CategoryChip from "@/components/log/CategoryChip";
import DeleteLogForm from "@/components/log/DeleteLogForm";
import Card from "@/components/ui/Card";
import { formatMadridDate } from "@/lib/dates";
import { formatLogDetails, type LogCategory } from "@/lib/log-categories";
import { createClient } from "@/lib/supabase/server";

type RecentLog =
  | { type: "lift"; id: string; date: string; title: string; detail: string; createdAt: string; category: LogCategory }
  | { type: "bodyweight"; id: string; date: string; title: string; detail: string; createdAt: string };

export default async function LogHistory() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: exercises }, { data: lifts }, { data: bodyLogs }] = await Promise.all([
    supabase.from("exercises").select("id, name").order("id"),
    supabase.from("lift_logs").select("id, category, exercise_id, activity_name, performed_on, sets, reps, weight_kg, e1rm_kg, duration_minutes, distance_km, created_at").eq("user_id", user.id).order("performed_on", { ascending: false }).order("created_at", { ascending: false }).limit(15),
    supabase.from("body_logs").select("id, logged_on, weight_kg, created_at").eq("user_id", user.id).order("logged_on", { ascending: false }).order("created_at", { ascending: false }).limit(15),
  ]);
  const exerciseNames = new Map((exercises ?? []).map((exercise) => [exercise.id, exercise.name]));
  const recent: RecentLog[] = [
    ...(lifts ?? []).map((lift) => ({ type: "lift" as const, id: lift.id, date: lift.performed_on, title: (lift.exercise_id === null ? lift.activity_name : exerciseNames.get(lift.exercise_id)) ?? "Training", detail: formatLogDetails({ category: lift.category, sets: lift.sets, reps: lift.reps, weightKg: lift.weight_kg, e1rmKg: lift.e1rm_kg, durationMinutes: lift.duration_minutes, distanceKm: lift.distance_km }), createdAt: lift.created_at, category: lift.category })),
    ...(bodyLogs ?? []).map((log) => ({ type: "bodyweight" as const, id: log.id, date: log.logged_on, title: "Bodyweight", detail: `${Number(log.weight_kg).toFixed(1)} kg`, createdAt: log.created_at })),
  ].sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)).slice(0, 15);

  if (recent.length === 0) return <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">Your log history will appear here.</div>;

  return <Card className="divide-y divide-border p-0">{recent.map((log) => <div className="flex items-center justify-between gap-4 px-4 py-4" key={`${log.type}-${log.id}`}><div className="min-w-0">{log.type === "lift" && <div className="mb-2"><CategoryChip category={log.category} /></div>}<p className="truncate text-sm font-medium text-primary">{log.title}</p><p className="mt-1 truncate text-xs text-muted">{log.detail}</p><time className="mt-1 block text-xs text-muted" dateTime={log.date}>{formatMadridDate(log.date)}</time></div><DeleteLogForm id={log.id} logType={log.type} /></div>)}</Card>;
}
