import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck, ChevronRight } from "lucide-react";
import DeleteLogForm from "@/components/log/DeleteLogForm";
import CategoryChip from "@/components/log/CategoryChip";
import LogFlow from "@/components/log/LogFlow";
import Card from "@/components/ui/Card";
import { formatMadridDate, todayMadrid } from "@/lib/dates";
import { formatLogDetails, isLogCategory, type LogCategory } from "@/lib/log-categories";
import { signCheckinUrls } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { suggestionForStoredCheck } from "@/lib/wellness";

type LogPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type RecentLog =
  | { type: "lift"; id: string; date: string; title: string; detail: string; createdAt: string; category: LogCategory }
  | { type: "bodyweight"; id: string; date: string; title: string; detail: string; createdAt: string };

export default async function LogPage({ searchParams }: LogPageProps) {
  const params = await searchParams;
  const value = (key: string) => Array.isArray(params[key]) ? params[key]?.[0] : params[key];
  const requestedTab = value("tab");
  const requestedCategory = value("category");
  const activeCategory = isLogCategory(requestedCategory) ? requestedCategory : "weightlifting";
  const showBodyweight = requestedTab === "bodyweight";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const today = todayMadrid();
  const [{ data: exercises }, { data: todayProof }, { data: lifts }, { data: bodyLogs }, { data: wellnessCheck }] = await Promise.all([
    supabase.from("exercises").select("id, name").order("id"),
    supabase.from("checkins").select("id, photo_path, visibility").eq("user_id", user.id).eq("checkin_date", today).maybeSingle(),
    supabase
      .from("lift_logs")
      .select("id, category, exercise_id, activity_name, performed_on, sets, reps, weight_kg, e1rm_kg, duration_minutes, distance_km, note, created_at")
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("body_logs")
      .select("id, logged_on, weight_kg, created_at")
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(15),
    supabase.from("wellness_checks").select("feeling, nothing_hurts, areas").eq("user_id", user.id).eq("checked_on", today).maybeSingle(),
  ]);
  const signedProofUrls = todayProof ? await signCheckinUrls([todayProof.photo_path]) : {};
  const existingProof = todayProof && signedProofUrls[todayProof.photo_path]
    ? { id: todayProof.id, imageUrl: signedProofUrls[todayProof.photo_path], visibility: todayProof.visibility }
    : null;

  const exerciseNames = new Map((exercises ?? []).map((exercise) => [exercise.id, exercise.name]));
  const requestedExercise = Number(value("exercise_id"));
  const prefill = {
    exerciseId: Number.isInteger(requestedExercise) && exerciseNames.has(requestedExercise) ? String(requestedExercise) : undefined,
    activityName: value("activity_name")?.trim().slice(0, 80) || undefined,
    sets: boundedNumber(value("sets"), 1, 20),
    reps: boundedNumber(value("reps"), 1, 50),
    weightKg: boundedNumber(value("weight_kg"), 0, 600),
    durationMinutes: boundedNumber(value("minutes"), 1, 1440),
    distanceKm: boundedNumber(value("km"), 0.01, 1000),
  };
  const recent: RecentLog[] = [
    ...(lifts ?? []).map((lift) => ({
      type: "lift" as const,
      id: lift.id,
      date: lift.performed_on,
      title: (lift.exercise_id === null ? lift.activity_name : exerciseNames.get(lift.exercise_id)) ?? "Training",
      detail: formatLogDetails({ category: lift.category, sets: lift.sets, reps: lift.reps, weightKg: lift.weight_kg, e1rmKg: lift.e1rm_kg, durationMinutes: lift.duration_minutes, distanceKm: lift.distance_km }),
      createdAt: lift.created_at,
      category: lift.category,
    })),
    ...(bodyLogs ?? []).map((log) => ({
      type: "bodyweight" as const,
      id: log.id,
      date: log.logged_on,
      title: "Bodyweight",
      detail: `${Number(log.weight_kg).toFixed(1)} kg`,
      createdAt: log.created_at,
    })),
  ]
    .sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`))
    .slice(0, 15);

  return (
    <section className="py-6">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Progress log</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-primary">Record the work.</h1>
        <p className="mt-4 text-secondary">A quick log turns training into a trend you can actually see.</p>
      </div>

      <Link className="mb-6 flex min-h-11 items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-4 transition-colors hover:border-secondary" href="/plan">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent"><CalendarCheck size={20} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-primary">Open workout planner</span><span className="mt-1 block text-xs text-muted">Follow today&apos;s checklist or edit your templates.</span></span>
        <ChevronRight className="shrink-0 text-muted" size={18} aria-hidden="true" />
      </Link>

      <LogFlow
        activeCategory={activeCategory}
        showBodyweight={showBodyweight}
        exercises={exercises ?? []}
        existingProof={existingProof}
        today={today}
        userId={user.id}
        prefill={prefill}
        initialSuggestion={suggestionForStoredCheck(wellnessCheck)}
      />

      <section className="mt-10" aria-labelledby="recent-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-heading" className="text-xl font-semibold text-primary">Recent</h2>
          <span className="text-xs text-muted">Last 15 entries</span>
        </div>
        {recent.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted">Your recent logs will appear here.</div>
        ) : (
          <Card className="mt-4 divide-y divide-border p-0">
            {recent.map((log) => (
              <div className="flex items-center justify-between gap-4 px-4 py-4" key={`${log.type}-${log.id}`}>
                <div className="min-w-0">
                  {log.type === "lift" && <div className="mb-2"><CategoryChip category={log.category} /></div>}
                  <p className="truncate text-sm font-medium text-primary">{log.title}</p>
                  <p className="mt-1 truncate text-xs text-muted">{log.detail}</p>
                  <time className="mt-1 block text-xs text-muted" dateTime={log.date}>{formatMadridDate(log.date)}</time>
                </div>
                <DeleteLogForm id={log.id} logType={log.type} />
              </div>
            ))}
          </Card>
        )}
      </section>
    </section>
  );
}

function boundedNumber(value: string | undefined, min: number, max: number) {
  if (value === undefined || value.trim() === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? String(number) : undefined;
}
