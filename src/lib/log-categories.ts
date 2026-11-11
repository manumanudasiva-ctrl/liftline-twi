import { z } from "zod";

export const logCategories = ["weightlifting", "calisthenics", "cardio", "mobility"] as const;

export type LogCategory = (typeof logCategories)[number];

const categoryDetails: Record<
  LogCategory,
  { label: string; tabLabel: string; dotClassName: string; accentClassName: string; activeTabClassName: string }
> = {
  weightlifting: {
    label: "Weightlifting",
    tabLabel: "Lifting",
    dotClassName: "bg-lifting",
    accentClassName: "bg-lifting",
    activeTabClassName: "border-lifting bg-lifting text-bg",
  },
  calisthenics: {
    label: "Calisthenics",
    tabLabel: "Bodyweight",
    dotClassName: "bg-calisthenics",
    accentClassName: "bg-calisthenics",
    activeTabClassName: "border-calisthenics bg-calisthenics text-bg",
  },
  cardio: {
    label: "Cardio",
    tabLabel: "Cardio",
    dotClassName: "bg-cardio",
    accentClassName: "bg-cardio",
    activeTabClassName: "border-cardio bg-cardio text-bg",
  },
  mobility: {
    label: "Mobility",
    tabLabel: "Mobility",
    dotClassName: "bg-mobility",
    accentClassName: "bg-mobility",
    activeTabClassName: "border-mobility bg-mobility text-bg",
  },
};

export function isLogCategory(value: unknown): value is LogCategory {
  return typeof value === "string" && logCategories.includes(value as LogCategory);
}

export function getCategoryDetails(category: LogCategory) {
  return categoryDetails[category];
}

export function isPrEligible(category: LogCategory) {
  return category === "weightlifting";
}

export function isPersonalRecord(category: LogCategory, e1rm: number | undefined, previousE1rm: number | null | undefined) {
  return isPrEligible(category) && e1rm !== undefined && (previousE1rm == null || e1rm > previousE1rm);
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.");
const noteSchema = z.string().trim().max(280, "Note must be 280 characters or fewer.").nullable();
const activitySchema = z.string().trim().min(1, "Enter an activity or exercise.").max(80, "Name must be 80 characters or fewer.");
const setsSchema = z.coerce.number().int().min(1, "Sets must be at least 1.").max(20, "Sets must be 20 or fewer.");
const repsSchema = z.coerce.number().int().min(1, "Reps must be at least 1.").max(50, "Reps must be 50 or fewer.");
const weightSchema = z.coerce.number().min(0, "Weight cannot be negative.").max(600, "Weight must be 600 kg or less.");
const durationSchema = z.coerce.number().int().min(1, "Minutes must be at least 1.").max(1440, "Minutes must be 1440 or fewer.");

const optionalNumber = (schema: z.ZodTypeAny) =>
  z.preprocess((value) => value === "" || value === null || value === undefined ? undefined : value, schema.optional());

const common = {
  performed_on: dateSchema,
  note: noteSchema,
};

export const trainingLogSchema = z.discriminatedUnion("category", [
  z.object({
    ...common,
    category: z.literal("weightlifting"),
    exercise_id: z.coerce.number().int().min(1, "Choose an exercise."),
    sets: setsSchema,
    reps: repsSchema,
    weight_kg: weightSchema,
  }),
  z.object({
    ...common,
    category: z.literal("calisthenics"),
    activity_name: activitySchema,
    sets: setsSchema,
    reps: repsSchema,
    weight_kg: optionalNumber(weightSchema),
  }),
  z.object({
    ...common,
    category: z.literal("cardio"),
    activity_name: activitySchema,
    duration_minutes: durationSchema,
    distance_km: optionalNumber(z.coerce.number().positive("Distance must be greater than 0.").max(1000, "Distance must be 1000 km or less.")),
  }),
  z.object({
    ...common,
    category: z.literal("mobility"),
    activity_name: activitySchema,
    duration_minutes: durationSchema,
  }),
]);

export type TrainingLogInput = z.infer<typeof trainingLogSchema>;

export type LogDisplayValues = {
  category: LogCategory;
  sets?: number | null;
  reps?: number | null;
  weightKg?: number | null;
  e1rmKg?: number | null;
  durationMinutes?: number | null;
  distanceKm?: number | null;
  weightHidden?: boolean;
};

function numberText(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatLogDetails(values: LogDisplayValues) {
  if (values.category === "weightlifting") {
    const volume = `${values.sets ?? 0} × ${values.reps ?? 0}`;
    if (values.weightHidden || values.weightKg === null || values.weightKg === undefined) return volume;
    const e1rm = values.e1rmKg === null || values.e1rmKg === undefined ? "" : ` · e1RM ${numberText(values.e1rmKg)} kg`;
    return `${volume} @ ${numberText(values.weightKg)} kg${e1rm}`;
  }

  if (values.category === "calisthenics") {
    const volume = `${values.sets ?? 0} × ${values.reps ?? 0}`;
    if (values.weightHidden || values.weightKg === null || values.weightKg === undefined) return volume;
    return `${volume} · +${numberText(values.weightKg)} kg`;
  }

  const duration = `${values.durationMinutes ?? 0} min`;
  if (values.category === "cardio" && values.distanceKm !== null && values.distanceKm !== undefined) {
    return `${duration} · ${numberText(values.distanceKm)} km`;
  }
  return duration;
}
