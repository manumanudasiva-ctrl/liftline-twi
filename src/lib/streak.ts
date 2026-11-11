export type StreakDayState = "done" | "rest" | "open" | "miss" | "future";

export type RestDaySchedule = {
  effectiveFrom: string;
  weekdays: readonly number[];
};

export type StreakDay = {
  date: string;
  state: StreakDayState;
};

export type CheckinStreak = {
  streak: number;
  frozenDays: number;
  todayState: StreakDayState;
};

const MADRID_TIME_ZONE = "Europe/Madrid";

function dateAtNoonUtc(value: string) {
  return new Date(`${value}T12:00:00Z`);
}

export function shiftDate(value: string, days: number) {
  const date = dateAtNoonUtc(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function madridDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    timeZone: MADRID_TIME_ZONE,
    year: "numeric",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function weekday(value: string) {
  return dateAtNoonUtc(value).getUTCDay();
}

function mondayOfWeek(value: string) {
  const day = weekday(value);
  return shiftDate(value, -(day === 0 ? 6 : day - 1));
}

function scheduleForDate(schedules: readonly RestDaySchedule[], date: string) {
  let active: RestDaySchedule | undefined;
  for (const schedule of schedules) {
    if (schedule.effectiveFrom <= date && (!active || schedule.effectiveFrom > active.effectiveFrom)) active = schedule;
  }
  return active;
}

export function classifyStreakDays({
  start,
  end,
  today,
  checkinDates,
  schedules,
}: {
  start: string;
  end: string;
  today: string;
  checkinDates: ReadonlySet<string>;
  schedules: readonly RestDaySchedule[];
}): StreakDay[] {
  const frozenByWeek = new Map<string, number>();
  const days: StreakDay[] = [];

  for (let date = start; date <= end; date = shiftDate(date, 1)) {
    let state: StreakDayState;
    if (checkinDates.has(date)) {
      state = "done";
    } else if (date > today) {
      state = "future";
    } else if (date === today) {
      state = "open";
    } else {
      const schedule = scheduleForDate(schedules, date);
      const plannedRest = schedule?.weekdays.includes(weekday(date)) ?? false;
      if (!plannedRest) {
        state = "miss";
      } else {
        const week = mondayOfWeek(date);
        const frozen = (frozenByWeek.get(week) ?? 0) + 1;
        frozenByWeek.set(week, frozen);
        state = frozen <= 3 ? "rest" : "miss";
      }
    }
    days.push({ date, state });
  }

  return days;
}

export function getCheckinStreak({
  checkinDates,
  schedules,
  now = new Date(),
}: {
  checkinDates: readonly string[];
  schedules: readonly RestDaySchedule[];
  now?: Date;
}): CheckinStreak {
  const today = madridDate(now);
  const days = classifyStreakDays({
    start: shiftDate(today, -399),
    end: today,
    today,
    checkinDates: new Set(checkinDates),
    schedules,
  });
  const lastMiss = days.findLastIndex((day) => day.state === "miss");
  const run = days.slice(lastMiss + 1);
  const firstCheckin = run.findIndex((day) => day.state === "done");
  const anchoredRun = firstCheckin === -1 ? [] : run.slice(firstCheckin);

  return {
    streak: anchoredRun.filter((day) => day.state === "done").length,
    frozenDays: anchoredRun.filter((day) => day.state === "rest").length,
    todayState: days.at(-1)?.state ?? "open",
  };
}

export function getStreakWeek({
  checkinDates,
  schedules,
  now = new Date(),
}: {
  checkinDates: readonly string[];
  schedules: readonly RestDaySchedule[];
  now?: Date;
}) {
  const today = madridDate(now);
  const monday = mondayOfWeek(today);
  return classifyStreakDays({
    start: monday,
    end: shiftDate(monday, 6),
    today,
    checkinDates: new Set(checkinDates),
    schedules,
  });
}
