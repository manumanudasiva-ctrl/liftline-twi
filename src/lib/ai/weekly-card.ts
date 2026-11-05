import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/db";
import { todayMadrid } from "@/lib/dates";
import type { ExerciseWeeklyStats, WeeklyBullet, WeeklyStats } from "@/lib/ai/types";
import { getCategoryDetails, type LogCategory } from "@/lib/log-categories";

type UserSupabaseClient = SupabaseClient<Database>;

const bulletSchema = z.object({ kind: z.enum(["win", "stall", "suggestion"]), text: z.string().trim().min(1).max(200) });
const bulletsSchema = z.object({ bullets: z.array(bulletSchema).length(5) }).superRefine(({ bullets }, context) => {
  const wins = bullets.filter((bullet) => bullet.kind === "win").length;
  const stalls = bullets.filter((bullet) => bullet.kind === "stall").length;
  const suggestions = bullets.filter((bullet) => bullet.kind === "suggestion").length;
  if (wins < 2 || wins > 3 || stalls !== 1 || suggestions < 1 || suggestions > 2) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "The AI response used the wrong bullet mix." });
  }
});

function dateShift(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function percentChange(current: number | null, previous: number | null) {
  if (current === null || previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function best(values: number[]) {
  return values.length ? Math.max(...values) : null;
}

export async function buildWeeklyStats(supabase: UserSupabaseClient, userId: string, category: LogCategory = "weightlifting"): Promise<WeeklyStats> {
  const periodEnd = todayMadrid();
  const periodStart = dateShift(periodEnd, -13);
  const recentStart = dateShift(periodEnd, -6);
  const priorEnd = dateShift(periodEnd, -7);

  const [liftResult, previousLiftResult, bodyResult, checkinResult, settingsResult, exerciseResult] = await Promise.all([
    supabase.from("lift_logs").select("exercise_id, performed_on, e1rm_kg").eq("user_id", userId).eq("category", category).gte("performed_on", periodStart).lte("performed_on", periodEnd),
    supabase.from("lift_logs").select("exercise_id, e1rm_kg").eq("user_id", userId).eq("category", category).lt("performed_on", periodStart),
    supabase.from("body_logs").select("logged_on, weight_kg").eq("user_id", userId).gte("logged_on", periodStart).lte("logged_on", periodEnd).order("logged_on", { ascending: true }),
    supabase.from("checkins").select("checkin_date").eq("user_id", userId).gte("checkin_date", periodStart).lte("checkin_date", periodEnd),
    supabase.from("profile_settings").select("goal_type, goal_text, target_bodyweight_kg").eq("user_id", userId).maybeSingle(),
    supabase.from("exercises").select("id, name"),
  ]);

  const failed = [liftResult, previousLiftResult, bodyResult, checkinResult, settingsResult, exerciseResult].find((result) => result.error);
  if (failed?.error) throw new Error("Could not read your progress data. Try again.");

  const lifts = liftResult.data ?? [];
  const previousLifts = previousLiftResult.data ?? [];
  const exerciseNames = new Map((exerciseResult.data ?? []).map((exercise) => [exercise.id, exercise.name]));
  const exerciseIds = new Set(
    category === "weightlifting"
      ? [...lifts, ...previousLifts].map((lift) => lift.exercise_id).filter((id): id is number => id !== null)
      : [],
  );
  const exerciseStats: ExerciseWeeklyStats[] = [...exerciseIds].map((exerciseId) => {
    const current = lifts.filter((lift) => lift.exercise_id === exerciseId && lift.e1rm_kg !== null);
    const previous = previousLifts.filter((lift) => lift.exercise_id === exerciseId && lift.e1rm_kg !== null);
    const recent = current.filter((lift) => lift.performed_on >= recentStart);
    const prior = current.filter((lift) => lift.performed_on <= priorEnd);
    const best14d = best(current.map((lift) => Number(lift.e1rm_kg)));
    const bestRecent7d = best(recent.map((lift) => Number(lift.e1rm_kg)));
    const bestPrior7d = best(prior.map((lift) => Number(lift.e1rm_kg)));
    const previousBest = best(previous.map((lift) => Number(lift.e1rm_kg)));
    return {
      exerciseId,
      exerciseName: exerciseNames.get(exerciseId) ?? "Exercise",
      sessions: current.length,
      best14d,
      bestRecent7d,
      bestPrior7d,
      previousBest,
      changePct: percentChange(bestRecent7d, bestPrior7d),
      stalled: current.length >= 3 && previousBest !== null && best14d !== null && best14d <= previousBest,
    } satisfies ExerciseWeeklyStats;
  }).sort((a, b) => b.sessions - a.sessions || a.exerciseName.localeCompare(b.exerciseName));

  const bodyweight = category === "weightlifting" ? (bodyResult.data ?? []).map((row) => Number(row.weight_kg)) : [];
  const firstKg = bodyweight[0] ?? null;
  const lastKg = bodyweight.at(-1) ?? null;
  return {
    category,
    periodStart,
    periodEnd,
    totalSessions: lifts.length + bodyweight.length,
    liftSessions: lifts.length,
    bodyweightEntries: bodyweight.length,
    checkinDays: new Set((checkinResult.data ?? []).map((row) => row.checkin_date)).size,
    exercises: exerciseStats,
    bodyweight: { firstKg, lastKg, deltaKg: firstKg !== null && lastKg !== null ? Math.round((lastKg - firstKg) * 10) / 10 : null },
    goal: {
      type: settingsResult.data?.goal_type ?? null,
      text: settingsResult.data?.goal_text ?? null,
      targetBodyweightKg: settingsResult.data?.target_bodyweight_kg ? Number(settingsResult.data.target_bodyweight_kg) : null,
    },
  };
}

export function buildPrompt(stats: WeeklyStats) {
  const system = `You are a supportive training assistant. Output ONLY JSON: {"bullets":[{"kind":"win"|"stall"|"suggestion","text":string}]}. Exactly 5 bullets: 2-3 wins, 1 stall (or "no stall detected" framed positively), 1-2 suggestions. Each text is 25 words or fewer. Reference concrete numbers from the data, do not give medical or injury diagnoses, calorie advice, or drug advice, and do not shame the user.`;
  const user = `Data (last 14 days): ${JSON.stringify(stats)}`;
  return { system, user };
}

export function parseBullets(text: string): WeeklyBullet[] {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let parsed: unknown;
  try { parsed = JSON.parse(cleaned); } catch { throw new Error("The AI response was not valid JSON."); }
  const result = bulletsSchema.safeParse(parsed);
  if (!result.success) throw new Error("The AI response did not contain five valid bullets.");
  return result.data.bullets;
}

function formatKg(value: number | null) { return value === null ? "no value recorded" : `${value.toFixed(1)} kg`; }
function formatPct(value: number | null) { return value === null ? "no week-over-week comparison yet" : `${value >= 0 ? "+" : ""}${value.toFixed(1)}% vs the prior 7 days`; }

export function fallbackBullets(stats: WeeklyStats): WeeklyBullet[] {
  const strongest = [...stats.exercises].sort((a, b) => (b.changePct ?? -Infinity) - (a.changePct ?? -Infinity))[0];
  const sessions = stats.totalSessions === 1 ? "1 session" : `${stats.totalSessions} sessions`;
  const categoryLabel = getCategoryDetails(stats.category).label;
  const firstWin = strongest?.bestRecent7d !== null && strongest?.bestRecent7d !== undefined
    ? `${strongest.exerciseName} reached ${strongest.bestRecent7d.toFixed(1)} kg e1RM, ${formatPct(strongest.changePct)}.`
    : `${categoryLabel}: ${sessions} recorded in the last 14 days gives you a clear starting point.`;
  const secondWin = stats.bodyweight.deltaKg !== null
    ? `Bodyweight moved ${stats.bodyweight.deltaKg >= 0 ? "+" : ""}${stats.bodyweight.deltaKg.toFixed(1)} kg, from ${formatKg(stats.bodyweight.firstKg)} to ${formatKg(stats.bodyweight.lastKg)}.`
    : `${stats.checkinDays} check-in days were recorded in the last 14 days.`;
  const stall = stats.exercises.find((exercise) => exercise.stalled);
  return [
    { kind: "win", text: firstWin },
    { kind: "win", text: secondWin },
    { kind: "stall", text: stall ? `${stall.exerciseName} has had ${stall.sessions} sessions without a new best versus earlier logs.` : "No stall detected; keep building consistency across your next sessions." },
    { kind: "suggestion", text: strongest ? `Repeat ${strongest.exerciseName} next week and aim for a small, controlled improvement.` : `Log another ${categoryLabel.toLowerCase()} session so next week has a useful comparison.` },
    { kind: "suggestion", text: stats.goal.text ? `Keep your next session aligned with your ${stats.goal.type ?? "training"} goal: ${stats.goal.text}.` : "Add a goal in Settings so future cards can be more specific." },
  ];
}
