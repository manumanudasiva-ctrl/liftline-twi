import assert from "node:assert/strict";
import test from "node:test";
import { getCheckinStreak, getStreakWeek, type RestDaySchedule } from "./streak";

const NOW = new Date("2026-11-11T12:00:00Z");
const mondayWednesdayFriday: RestDaySchedule[] = [{ effectiveFrom: "2026-01-01", weekdays: [1, 3, 5] }];

test("a check-in adds one day", () => {
  assert.equal(getCheckinStreak({ checkinDates: ["2026-11-11"], schedules: [], now: NOW }).streak, 1);
});

test("a rest-day check-in adds one day instead of freezing", () => {
  const result = getCheckinStreak({ checkinDates: ["2026-11-11"], schedules: mondayWednesdayFriday, now: NOW });
  assert.deepEqual(result, { streak: 1, frozenDays: 0, todayState: "done" });
});

test("an uncompleted planned rest day freezes an existing streak", () => {
  const result = getCheckinStreak({
    checkinDates: ["2026-11-09"],
    schedules: [{ effectiveFrom: "2026-01-01", weekdays: [2] }],
    now: NOW,
  });
  assert.equal(result.streak, 1);
  assert.equal(result.frozenDays, 1);
});

test("today stays open and does not break yesterday's streak", () => {
  const result = getCheckinStreak({ checkinDates: ["2026-11-10"], schedules: [], now: NOW });
  assert.deepEqual(result, { streak: 1, frozenDays: 0, todayState: "open" });
});

test("an ordinary past miss resets the streak", () => {
  const result = getCheckinStreak({ checkinDates: ["2026-11-09", "2026-11-11"], schedules: [], now: NOW });
  assert.deepEqual(result, { streak: 1, frozenDays: 0, todayState: "done" });
});

test("a mid-week schedule change leaves earlier days on the old schedule", () => {
  const week = getStreakWeek({
    checkinDates: ["2026-11-09"],
    schedules: [
      { effectiveFrom: "2026-01-01", weekdays: [2] },
      { effectiveFrom: "2026-11-11", weekdays: [3] },
    ],
    now: NOW,
  });
  assert.equal(week.find((day) => day.date === "2026-11-10")?.state, "rest");
  assert.equal(week.find((day) => day.date === "2026-11-11")?.state, "open");
});

test("the fourth frozen day in one Monday-Sunday week is a miss", () => {
  const week = getStreakWeek({
    checkinDates: [],
    schedules: [
      { effectiveFrom: "2026-01-01", weekdays: [1, 2, 3] },
      { effectiveFrom: "2026-11-12", weekdays: [4, 5, 6] },
    ],
    now: new Date("2026-11-14T12:00:00Z"),
  });
  assert.deepEqual(week.slice(0, 4).map((day) => day.state), ["rest", "rest", "rest", "miss"]);
});

test("a streak cannot start with frozen days", () => {
  const result = getCheckinStreak({
    checkinDates: [],
    schedules: [{ effectiveFrom: "2026-01-01", weekdays: [1, 2, 3] }],
    now: NOW,
  });
  assert.deepEqual(result, { streak: 0, frozenDays: 0, todayState: "open" });
});

test("Madrid midnight changes today at the local boundary", () => {
  const beforeMidnight = getCheckinStreak({
    checkinDates: ["2026-11-11"],
    schedules: [],
    now: new Date("2026-11-11T22:59:59Z"),
  });
  const afterMidnight = getCheckinStreak({
    checkinDates: ["2026-11-11"],
    schedules: [],
    now: new Date("2026-11-11T23:00:01Z"),
  });
  assert.equal(beforeMidnight.todayState, "done");
  assert.equal(afterMidnight.todayState, "open");
  assert.equal(afterMidnight.streak, 1);
});
