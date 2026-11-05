import assert from "node:assert/strict";
import test from "node:test";
import { formatLogDetails, getCategoryDetails, isPrEligible, trainingLogSchema } from "./log-categories";

const common = { performed_on: "2026-11-05", note: null, caption: null, visibility: "private" } as const;

test("validates the required fields for every category", () => {
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "weightlifting", exercise_id: "1", sets: "3", reps: "5", weight_kg: "80" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "calisthenics", activity_name: "Pull-ups", sets: "4", reps: "8", weight_kg: "" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "cardio", activity_name: "Run", duration_minutes: "30", distance_km: "5.2" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "mobility", activity_name: "Hip flow", duration_minutes: "15" }).success, true);
  assert.equal(trainingLogSchema.safeParse({ ...common, category: "cardio", activity_name: "Run", duration_minutes: "" }).success, false);
});

test("maps category labels and tokens", () => {
  assert.deepEqual(getCategoryDetails("weightlifting"), { label: "Weightlifting", dotClassName: "bg-lifting", accentClassName: "bg-lifting" });
  assert.equal(getCategoryDetails("cardio").dotClassName, "bg-cardio");
});

test("limits PR eligibility to weightlifting", () => {
  assert.equal(isPrEligible("weightlifting"), true);
  assert.equal(isPrEligible("calisthenics"), false);
  assert.equal(isPrEligible("cardio"), false);
});

test("formats category-specific history and feed details", () => {
  assert.equal(formatLogDetails({ category: "weightlifting", sets: 3, reps: 5, weightKg: 80, e1rmKg: 93.3 }), "3 × 5 @ 80 kg · e1RM 93.3 kg");
  assert.equal(formatLogDetails({ category: "weightlifting", sets: 3, reps: 5, weightKg: null, weightHidden: true }), "3 × 5");
  assert.equal(formatLogDetails({ category: "calisthenics", sets: 4, reps: 8, weightKg: 10 }), "4 × 8 · +10 kg");
  assert.equal(formatLogDetails({ category: "cardio", durationMinutes: 30, distanceKm: 5.2 }), "30 min · 5.2 km");
  assert.equal(formatLogDetails({ category: "mobility", durationMinutes: 15 }), "15 min");
});
