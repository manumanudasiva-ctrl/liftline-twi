import { z } from "zod";
import { logCategories, type LogCategory } from "@/lib/log-categories";

export const weekdayOptions = [
  { value: 1, short: "M", label: "Monday" },
  { value: 2, short: "T", label: "Tuesday" },
  { value: 3, short: "W", label: "Wednesday" },
  { value: 4, short: "T", label: "Thursday" },
  { value: 5, short: "F", label: "Friday" },
  { value: 6, short: "S", label: "Saturday" },
  { value: 0, short: "S", label: "Sunday" },
] as const;

const weekdaySchema = z.coerce.number().int().min(0).max(6);
const optionalNumber = (schema: z.ZodTypeAny) =>
  z.preprocess((value) => value === "" || value === null || value === undefined ? undefined : value, schema.optional());
const optionalText = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().min(1).max(80).optional(),
);

export const planIdSchema = z.string().uuid("Choose a valid template.");
export const planSchema = z.object({
  name: z.string().trim().min(1, "Enter a template name.").max(80, "Name must be 80 characters or fewer."),
  weekdays: z.array(weekdaySchema).max(7).refine(
    (days) => new Set(days).size === days.length,
    "Choose each weekday only once.",
  ),
});

export const planItemSchema = z.object({
  category: z.enum(logCategories),
  exercise_id: optionalNumber(z.coerce.number().int().positive("Choose an exercise.")),
  activity_name: optionalText,
  target_sets: optionalNumber(z.coerce.number().int().min(1, "Sets must be at least 1.").max(20, "Sets must be 20 or fewer.")),
  target_reps: optionalNumber(z.coerce.number().int().min(1, "Reps must be at least 1.").max(50, "Reps must be 50 or fewer.")),
  target_weight_kg: optionalNumber(z.coerce.number().min(0, "Weight cannot be negative.").max(600, "Weight must be 600 kg or less.")),
  target_minutes: optionalNumber(z.coerce.number().int().min(1, "Minutes must be at least 1.").max(1440, "Minutes must be 1440 or fewer.")),
  target_distance_km: optionalNumber(z.coerce.number().positive("Distance must be greater than 0.").max(1000, "Distance must be 1000 km or less.")),
}).superRefine((item, context) => {
  const strength = item.category === "weightlifting" || item.category === "calisthenics";
  if (strength && item.exercise_id === undefined) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["exercise_id"], message: "Choose an exercise." });
  }
  if (!strength && !item.activity_name) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["activity_name"], message: "Enter an activity name." });
  }
  if ((item.target_sets === undefined) !== (item.target_reps === undefined)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["target_sets"], message: "Enter both sets and reps, or leave both blank." });
  }
  if (strength && (item.target_minutes !== undefined || item.target_distance_km !== undefined)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Strength items cannot include time or distance." });
  }
  if (!strength && (item.target_sets !== undefined || item.target_reps !== undefined || item.target_weight_kg !== undefined)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Cardio and mobility items cannot include sets, reps, or weight." });
  }
  if (item.category === "mobility" && item.target_distance_km !== undefined) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["target_distance_km"], message: "Mobility items cannot include distance." });
  }
});

export type PlanItemInput = z.infer<typeof planItemSchema>;

const weekdayNames = new Map(weekdayOptions.map((day) => [day.value, day.label]));
const weekdayFromShortName: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function madridWeekday(value: Date | string = new Date()): number {
  const date = typeof value === "string" ? new Date(`${value}T12:00:00Z`) : value;
  const shortName = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Madrid" }).format(date);
  return weekdayFromShortName[shortName];
}

export function planAppliesOnWeekday(weekdays: readonly number[], weekday: number): boolean {
  return weekdays.length === 0 || weekdays.includes(weekday);
}

export function plansForWeekday<T extends { weekdays: readonly number[] }>(plans: readonly T[], weekday: number): T[] {
  return plans.filter((plan) => planAppliesOnWeekday(plan.weekdays, weekday));
}

export function completionProgress(itemIds: readonly string[], checkedItemIds: readonly string[]) {
  const items = new Set(itemIds);
  const completed = new Set(checkedItemIds.filter((id) => items.has(id))).size;
  const total = items.size;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    allComplete: total > 0 && completed === total,
  };
}

export function formatPlanWeekdays(weekdays: readonly number[]): string {
  if (weekdays.length === 0) return "Every day";
  if (weekdays.length === 7) return "Every day";
  return weekdayOptions.filter((day) => weekdays.includes(day.value)).map((day) => weekdayNames.get(day.value)).join(", ");
}

type TargetValues = {
  category: LogCategory;
  target_sets: number | null;
  target_reps: number | null;
  target_weight_kg: number | null;
  target_minutes: number | null;
  target_distance_km: number | null;
};

export function formatPlanTargets(item: TargetValues): string {
  const parts: string[] = [];
  if (item.target_sets !== null && item.target_reps !== null) parts.push(`${item.target_sets} × ${item.target_reps}`);
  if (item.target_weight_kg !== null) parts.push(`${Number(item.target_weight_kg)} kg`);
  if (item.target_minutes !== null) parts.push(`${item.target_minutes} min`);
  if (item.target_distance_km !== null) parts.push(`${Number(item.target_distance_km)} km`);
  return parts.join(" · ") || "No target";
}
