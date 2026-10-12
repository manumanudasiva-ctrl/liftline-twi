import { redirect } from "next/navigation";
import DeleteLogForm from "@/components/log/DeleteLogForm";
import LogForms from "@/components/log/LogForms";
import { todayMadrid } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

type LogPageProps = {
  searchParams: Promise<{ tab?: string | string[] | undefined }>;
};

type RecentLog =
  | { type: "lift"; id: string; date: string; title: string; detail: string; createdAt: string }
  | { type: "bodyweight"; id: string; date: string; title: string; detail: string; createdAt: string };

export default async function LogPage({ searchParams }: LogPageProps) {
  const params = await searchParams;
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const activeTab = requestedTab === "bodyweight" ? "bodyweight" : "lift";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: exercises }, { data: settings }, { data: lifts }, { data: bodyLogs }] = await Promise.all([
    supabase.from("exercises").select("id, name").order("id"),
    supabase.from("profile_settings").select("default_visibility, hide_absolute_kg").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("lift_logs")
      .select("id, exercise_id, performed_on, sets, reps, weight_kg, e1rm_kg, note, created_at")
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("body_logs")
      .select("id, logged_on, weight_kg, created_at")
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const exerciseNames = new Map((exercises ?? []).map((exercise) => [exercise.id, exercise.name]));
  const recent: RecentLog[] = [
    ...(lifts ?? []).map((lift) => ({
      type: "lift" as const,
      id: lift.id,
      date: lift.performed_on,
      title: exerciseNames.get(lift.exercise_id) ?? "Lift",
      detail: `${lift.sets} × ${lift.reps} @ ${Number(lift.weight_kg).toFixed(1)} kg · e1RM ${Number(lift.e1rm_kg).toFixed(1)} kg`,
      createdAt: lift.created_at,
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
    <section className="py-5">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-400">Progress log</p>
        <h1 className="mt-3 text-3xl font-black tracking-[-0.04em] text-zinc-100">Record the work.</h1>
        <p className="mt-3 text-zinc-400">A quick log turns training into a trend you can actually see.</p>
      </div>

      <LogForms
        activeTab={activeTab}
        exercises={exercises ?? []}
        defaultVisibility={settings?.default_visibility ?? "private"}
        hideAbsoluteKg={settings?.hide_absolute_kg ?? false}
        today={todayMadrid()}
      />

      <section className="mt-10" aria-labelledby="recent-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-heading" className="text-xl font-semibold text-zinc-100">Recent</h2>
          <span className="text-xs text-zinc-500">Last 15 entries</span>
        </div>
        {recent.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-zinc-700 px-4 py-6 text-sm text-zinc-500">Your recent logs will appear here.</div>
        ) : (
          <div className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/50">
            {recent.map((log) => (
              <div className="flex items-center justify-between gap-3 px-4 py-3" key={`${log.type}-${log.id}`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-200">{log.title}</p>
                  <p className="mt-1 truncate text-xs text-zinc-500">{log.detail}</p>
                  <time className="mt-1 block text-xs text-zinc-600" dateTime={log.date}>{log.date}</time>
                </div>
                <DeleteLogForm id={log.id} logType={log.type} />
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
