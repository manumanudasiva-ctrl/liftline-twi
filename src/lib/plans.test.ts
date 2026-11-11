import assert from "node:assert/strict";
import test from "node:test";
import { completionProgress, madridWeekday, planAppliesOnWeekday, plansForWeekday } from "./plans";

test("matches daily and weekday-specific templates", () => {
  assert.equal(planAppliesOnWeekday([], 2), true);
  assert.equal(planAppliesOnWeekday([1, 3, 5], 3), true);
  assert.equal(planAppliesOnWeekday([1, 3, 5], 2), false);

  const plans = [
    { name: "Daily", weekdays: [] },
    { name: "Monday", weekdays: [1] },
    { name: "Tuesday", weekdays: [2] },
  ];
  assert.deepEqual(plansForWeekday(plans, 1).map((plan) => plan.name), ["Daily", "Monday"]);
});

test("uses the Europe/Madrid weekday", () => {
  assert.equal(madridWeekday("2026-11-09"), 1);
  assert.equal(madridWeekday("2026-11-15"), 0);
});

test("counts unique completions only for visible items", () => {
  assert.deepEqual(completionProgress(["a", "b", "c"], ["a", "a", "outside"]), {
    completed: 1,
    total: 3,
    percent: 33,
    allComplete: false,
  });
  assert.deepEqual(completionProgress(["a", "b"], ["a", "b"]), {
    completed: 2,
    total: 2,
    percent: 100,
    allComplete: true,
  });
  assert.deepEqual(completionProgress([], []), { completed: 0, total: 0, percent: 0, allComplete: false });
});
