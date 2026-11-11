import assert from "node:assert/strict";
import test from "node:test";
import { formatLogDetails, getCategoryDetails, isPersonalRecord, isPrEligible, trainingLogSchema } from "./log-categories";

const common = { performed_on: "2026-11-05", note: null } as const;

test("validates the required fields for every category", () => {
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "weightlifting", exercise_id: "1", sets: "3", reps: "5", weight_kg: "80" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "calisthenics", activity_name: "Pull-ups", sets: "4", reps: "8", weight_kg: "" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "cardio", activity_name: "Run", duration_minutes: "30", distance_km: "5.2" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "mobility", activity_name: "Hip flow", duration_minutes: "15" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "cardio", activity_name: "Run", duration_minutes: "" }).success, false);
});

test("maps category labels and tokens", () => {
  assert.deepEqual(getCategoryDetails("weightlifting"), {
    label: "Weightlifting",
    tabLabel: "Lifting",
    dotClassName: "bg-lifting",
    accentClassName: "bg-lifting",
    activeTabClassName: "border-lifting bg-lifting text-bg",
  });
  assert.equal(getCategoryDetails("calisthenics").label, "Calisthenics");
  assert.equal(getCategoryDetails("calisthenics").tabLabel, "Bodyweight");
  assert.equal(getCategoryDetails("calisthenics").activeTabClassName, "border-calisthenics bg-calisthenics text-bg");
  assert.equal(getCategoryDetails("cardio").label, "Cardio");
  assert.equal(getCategoryDetails("cardio").tabLabel, "Cardio");
  assert.equal(getCategoryDetails("cardio").dotClassName, "bg-cardio");
  assert.equal(getCategoryDetails("mobility").label, "Mobility");
  assert.equal(getCategoryDetails("mobility").tabLabel, "Mobility");
  assert.equal(getCategoryDetails("mobility").activeTabClassName, "border-mobility bg-mobility text-bg");
});

test("limits PR eligibility to weightlifting", () => {
  assert.equal(isPrEligible("weightlifting"), true);
  assert.equal(isPrEligible("calisthenics"), false);
  assert.equal(isPrEligible("cardio"), false);
});

test("treats the first weightlifting log and later e1RM improvements as PRs", () => {
  assert.equal(isPersonalRecord("weightlifting", 80, undefined), true);
  assert.equal(isPersonalRecord("weightlifting", 85, 80), true);
  assert.equal(isPersonalRecord("weightlifting", 80, 80), false);
  assert.equal(isPersonalRecord("calisthenics", 85, undefined), false);
});

test("formats category-specific history and feed details", () => {
  assert.equal(formatLogDetails({ category: "weightlifting", sets: 3, reps: 5, weightKg: 80, e1rmKg: 93.3 }), "3 × 5 @ 80 kg · e1RM 93.3 kg");
  assert.equal(formatLogDetails({ category: "weightlifting", sets: 3, reps: 5, weightKg: null, weightHidden: true }), "3 × 5");
  assert.equal(formatLogDetails({ category: "calisthenics", sets: 4, reps: 8, weightKg: 10 }), "4 × 8 · +10 kg");
  assert.equal(formatLogDetails({ category: "cardio", durationMinutes: 30, distanceKm: 5.2 }), "30 min · 5.2 km");
  assert.equal(formatLogDetails({ category: "mobility", durationMinutes: 15 }), "15 min");
});
