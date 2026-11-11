import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Check, ChevronRight, CircleDashed, Minus, Plus, Snowflake, X } from "lucide-react";
import {
  AddPlanItemForm,
  CreatePlanForm,
  DeletePlanForm,
  DeletePlanItemForm,
  EditPlanForm,
  EditPlanItemForm,
  PlanItemCheckbox,
  ReorderPlanItemForm,
  RestDayPickerForm,
  type PlannerExercise,
  type PlannerItem,
} from "@/components/plan/PlanForms";
import Card from "@/components/ui/Card";
import { buttonStyles } from "@/components/ui/Button";
import { todayMadrid } from "@/lib/dates";
import { getCategoryDetails } from "@/lib/log-categories";
import { completionProgress, formatPlanTargets, formatPlanWeekdays, madridWeekday, plansForWeekday } from "@/lib/plans";
import { shiftDate, type StreakDayState } from "@/lib/streak";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";

type PlanPageProps = { searchParams: Promise<{ plan?: string | string[] | undefined }> };
type PlanRow = Database["public"]["Tables"]["plans"]["Row"];
type PlanItemRow = Database["public"]["Tables"]["plan_items"]["Row"];
type StreakWeekRow = Database["public"]["Functions"]["get_streak_week"]["Returns"][number];

const weekStateStyles: Record<StreakDayState, string> = {
  done: "border-accent/60 bg-accent/10 text-accent",
  rest: "border-calisthenics/60 bg-calisthenics/10 text-calisthenics",
  open: "border-warning/60 bg-warning/10 text-warning",
  miss: "border-border bg-surface-2 text-muted",
  future: "border-border bg-surface text-muted",
};

function WeekStateIcon({ state }: { state: StreakDayState }) {
  if (state === "done") return <Check size={16} aria-hidden="true" />;
  if (state === "rest") return <Snowflake size={16} aria-hidden="true" />;
  if (state === "open") return <CircleDashed size={16} aria-hidden="true" />;
  if (state === "miss") return <X size={16} aria-hidden="true" />;
  return <Minus size={16} aria-hidden="true" />;
}

function logHref(item: PlanItemRow, exerciseName?: string) {
  const params = new URLSearchParams({ category: item.category });
  if (item.category === "weightlifting" && item.exercise_id !== null) params.set("exercise_id", String(item.exercise_id));
  if (item.category === "calisthenics" && exerciseName) params.set("activity_name", exerciseName);
  if ((item.category === "cardio" || item.category === "mobility") && item.activity_name) params.set("activity_name", item.activity_name);
  if (item.target_sets !== null) params.set("sets", String(item.target_sets));
  if (item.target_reps !== null) params.set("reps", String(item.target_reps));
  if (item.target_weight_kg !== null) params.set("weight_kg", String(item.target_weight_kg));
  if (item.target_minutes !== null) params.set("minutes", String(item.target_minutes));
  if (item.target_distance_km !== null) params.set("km", String(item.target_distance_km));
  return `/log?${params.toString()}`;
}

export default async function PlanPage({ searchParams }: PlanPageProps) {
  const params = await searchParams;
  const requestedPlan = Array.isArray(params.plan) ? params.plan[0] : params.plan;
  const today = todayMadrid();
  const effectiveFrom = shiftDate(today, 1);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [plansResult, itemsResult, checksResult, exercisesResult, streakResult, weekResult, restScheduleResult] = await Promise.all([
    supabase.from("plans").select("id, user_id, name, weekdays, created_at, updated_at").eq("user_id", user.id).order("created_at"),
    supabase.from("plan_items").select("id, plan_id, user_id, position, category, exercise_id, activity_name, target_sets, target_reps, target_weight_kg, target_minutes, target_distance_km, created_at, updated_at").eq("user_id", user.id).order("position").order("created_at"),
    supabase.from("plan_item_checks").select("plan_item_id").eq("user_id", user.id).eq("completed_on", today),
    supabase.from("exercises").select("id, name").order("id"),
    supabase.rpc("get_checkin_streak"),
    supabase.rpc("get_streak_week"),
    supabase.from("rest_day_schedules").select("weekdays, effective_from").eq("user_id", user.id).lte("effective_from", effectiveFrom).order("effective_from", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const plans = (plansResult.data ?? []) as PlanRow[];
  const items = (itemsResult.data ?? []) as PlanItemRow[];
  const exercises = (exercisesResult.data ?? []) as PlannerExercise[];
  const checkedIds = new Set((checksResult.data ?? []).map((check) => check.plan_item_id));
  const exerciseNames = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
  const chosenPlan = requestedPlan ? plans.find((plan) => plan.id === requestedPlan) : undefined;
  const scheduledPlans = plansForWeekday(plans, madridWeekday(today));
  const todayPlans = chosenPlan ? [chosenPlan] : scheduledPlans;
  const loadError = plansResult.error || itemsResult.error || checksResult.error || exercisesResult.error;
  const streakLoadError = streakResult.error || weekResult.error || restScheduleResult.error;
  const streak = streakResult.data?.[0];
  const streakWeek = (weekResult.data ?? []) as StreakWeekRow[];
  const restDays = restScheduleResult.data?.weekdays ?? [];

  return (
    <section className="py-6">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Workout planner</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-primary">Today&apos;s work, in order.</h1>
        <p className="mt-4 text-secondary">Build private templates, then check off each item as you train.</p>
      </div>

      <section className="mb-6 rounded-2xl border border-border bg-surface px-4 py-4" aria-labelledby="streak-week-heading">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent"><CalendarDays size={20} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-primary" id="streak-week-heading">Streak week</h2>
            <p className="mt-0.5 text-sm text-muted">{streak ? `${streak.streak} check-in${streak.streak === 1 ? "" : "s"} · ${streak.frozen_days} frozen` : "Monday to Sunday"}</p>
          </div>
        </div>

        {streakLoadError ? (
          <p className="mt-4 rounded-xl border border-warning bg-surface-2 px-3 py-3 text-sm text-warning" role="alert">Could not load streak settings. The L16 migration may still need to be applied.</p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="This week's check-in streak">
              {streakWeek.map((entry, index) => {
                const state = entry.state as StreakDayState;
                const label = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][index];
                return (
                  <div className="min-w-0 text-center" key={entry.day}>
                    <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label.slice(0, 1)}</span>
                    <span className={`mx-auto mt-1 flex aspect-square w-full max-w-10 items-center justify-center rounded-xl border ${weekStateStyles[state]}`} title={`${label}: ${state}`} aria-label={`${label}: ${state}`}>
                      <WeekStateIcon state={state} />
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-5 text-muted"><span className="text-accent">Check</span> · <span className="text-calisthenics">snowflake = frozen rest</span> · open days close at Madrid midnight.</p>
            <RestDayPickerForm defaultValue={restDays} effectiveFrom={effectiveFrom} />
          </>
        )}
      </section>

      {loadError ? (
        <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">Could not load your planner. The database migration may still need to be applied.</p>
      ) : (
        <>
          {plans.length > 0 && (
            <nav className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Choose workout template">
              <Link className={buttonStyles(chosenPlan ? "secondary" : "primary", "sm")} href="/plan">Scheduled today</Link>
              {plans.map((plan) => <Link className={buttonStyles(chosenPlan?.id === plan.id ? "primary" : "secondary", "sm")} href={`/plan?plan=${plan.id}`} key={plan.id}>{plan.name}</Link>)}
            </nav>
          )}

          <section aria-labelledby="today-plan-heading">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 id="today-plan-heading" className="text-xl font-semibold text-primary">{chosenPlan ? chosenPlan.name : "Scheduled today"}</h2>
                <p className="mt-1 text-sm text-muted">{today}</p>
              </div>
              <span className="text-xs text-muted">Private</span>
            </div>

            {todayPlans.length === 0 ? (
              <Card className="mt-4 border-dashed py-6 text-center">
                <p className="text-sm font-medium text-primary">Nothing is scheduled today.</p>
                <p className="mt-2 text-sm text-muted">Pick a template above, or set its weekdays below.</p>
              </Card>
            ) : todayPlans.map((plan) => {
              const planItems = items.filter((item) => item.plan_id === plan.id);
              const progress = completionProgress(planItems.map((item) => item.id), [...checkedIds]);
              return (
                <Card className="mt-4 p-0" key={plan.id}>
                  <div className="border-b border-border px-4 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-primary">{plan.name}</h3>
                        <p className="mt-1 text-xs text-muted">{formatPlanWeekdays(plan.weekdays)}</p>
                      </div>
                      <span className={`text-sm font-semibold ${progress.allComplete ? "text-accent" : "text-secondary"}`}>{progress.completed}/{progress.total}</span>
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2" aria-label={`${progress.percent}% complete`} role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${progress.percent}%` }} />
                    </div>
                    {progress.allComplete && <p className="mt-3 flex items-center gap-2 text-sm text-accent"><Check size={16} aria-hidden="true" /> All done. Take the win.</p>}
                  </div>
                  {planItems.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-muted">Add the first item in template settings below.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {planItems.map((item) => {
                        const title = item.exercise_id === null ? item.activity_name ?? "Activity" : exerciseNames.get(item.exercise_id) ?? "Exercise";
                        const checked = checkedIds.has(item.id);
                        return (
                          <li className="flex items-center gap-3 px-3 py-3" key={item.id}>
                            <PlanItemCheckbox itemId={item.id} initialChecked={checked} />
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm font-medium ${checked ? "text-muted line-through" : "text-primary"}`}>{title}</p>
                              <p className="mt-1 truncate text-xs text-muted">{getCategoryDetails(item.category).label} · {formatPlanTargets(item)}</p>
                            </div>
                            <Link className="inline-flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm font-medium text-accent" href={logHref(item, item.exercise_id === null ? undefined : exerciseNames.get(item.exercise_id))}>Log it<ChevronRight size={16} aria-hidden="true" /></Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              );
            })}
          </section>

          <section className="mt-10" aria-labelledby="templates-heading">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="templates-heading" className="text-xl font-semibold text-primary">Templates</h2>
                <p className="mt-1 text-sm text-muted">Create and arrange your routines.</p>
              </div>
            </div>

            <Card className="mt-4">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary"><Plus size={17} aria-hidden="true" /> New template</div>
              <CreatePlanForm />
            </Card>

            <div className="mt-4 space-y-4">
              {plans.map((plan) => {
                const planItems = items.filter((item) => item.plan_id === plan.id);
                return (
                  <Card key={plan.id}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-primary">{plan.name}</h3>
                        <p className="mt-1 text-xs text-muted">{formatPlanWeekdays(plan.weekdays)} · {planItems.length} {planItems.length === 1 ? "item" : "items"}</p>
                      </div>
                      <Link className="text-sm font-medium text-accent" href={`/plan?plan=${plan.id}`}>Open</Link>
                    </div>

                    {planItems.length > 0 && (
                      <ol className="mt-4 divide-y divide-border border-y border-border">
                        {planItems.map((item, index) => {
                          const title = item.exercise_id === null ? item.activity_name ?? "Activity" : exerciseNames.get(item.exercise_id) ?? "Exercise";
                          return (
                            <li className="py-3" key={item.id}>
                              <div className="flex items-center gap-2">
                                <div className="flex gap-1">
                                  <ReorderPlanItemForm itemId={item.id} direction="up" disabled={index === 0} />
                                  <ReorderPlanItemForm itemId={item.id} direction="down" disabled={index === planItems.length - 1} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium text-primary">{title}</p>
                                  <p className="mt-1 truncate text-xs text-muted">{formatPlanTargets(item)}</p>
                                </div>
                                <DeletePlanItemForm itemId={item.id} />
                              </div>
                              <details className="mt-2">
                                <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-secondary">Edit item</summary>
                                <div className="pb-3"><EditPlanItemForm item={item as PlannerItem} exercises={exercises} /></div>
                              </details>
                            </li>
                          );
                        })}
                      </ol>
                    )}

                    <details className="mt-4 border-t border-border pt-1">
                      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-accent">Add item</summary>
                      <div className="pb-3"><AddPlanItemForm planId={plan.id} exercises={exercises} /></div>
                    </details>
                    <details className="border-t border-border pt-1">
                      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-secondary">Template settings</summary>
                      <div className="space-y-4 pb-3">
                        <EditPlanForm plan={plan} />
                        <div className="border-t border-border pt-4"><DeletePlanForm planId={plan.id} /></div>
                      </div>
                    </details>
                  </Card>
                );
              })}
            </div>
          </section>
        </>
      )}
    </section>
  );
}
