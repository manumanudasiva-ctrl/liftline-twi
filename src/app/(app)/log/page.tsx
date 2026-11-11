import { redirect } from "next/navigation";
import LogFlow from "@/components/log/LogFlow";
import { todayMadrid } from "@/lib/dates";
import { isLogCategory } from "@/lib/log-categories";
import { createClient } from "@/lib/supabase/server";
import { suggestionForStoredCheck } from "@/lib/wellness";

type LogPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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
  const [{ data: exercises }, { data: settings }, { data: wellnessCheck }] = await Promise.all([
    supabase.from("exercises").select("id, name").order("id"),
    supabase.from("profile_settings").select("default_visibility").eq("user_id", user.id).maybeSingle(),
    supabase.from("wellness_checks").select("feeling, nothing_hurts, areas").eq("user_id", user.id).eq("checked_on", today).maybeSingle(),
  ]);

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
  return (
    <section className="py-6">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Progress log</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-primary">Record the work.</h1>
        <p className="mt-4 text-secondary">A quick log turns training into a trend you can actually see.</p>
      </div>

      <LogFlow
        activeCategory={activeCategory}
        showBodyweight={showBodyweight}
        exercises={exercises ?? []}
        today={today}
        defaultVisibility={settings?.default_visibility ?? "private"}
        prefill={prefill}
        initialSuggestion={suggestionForStoredCheck(wellnessCheck)}
      />

    </section>
  );
}

function boundedNumber(value: string | undefined, min: number, max: number) {
  if (value === undefined || value.trim() === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? String(number) : undefined;
}
