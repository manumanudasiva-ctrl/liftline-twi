export type BulletKind = "win" | "stall" | "suggestion";

export type WeeklyBullet = {
  kind: BulletKind;
  text: string;
};

export type ExerciseWeeklyStats = {
  exerciseId: number;
  exerciseName: string;
  sessions: number;
  best14d: number | null;
  bestRecent7d: number | null;
  bestPrior7d: number | null;
  previousBest: number | null;
  changePct: number | null;
  stalled: boolean;
};

export type WeeklyStats = {
  category: LogCategory;
  periodStart: string;
  periodEnd: string;
  totalSessions: number;
  liftSessions: number;
  bodyweightEntries: number;
  checkinDays: number;
  exercises: ExerciseWeeklyStats[];
  bodyweight: {
    firstKg: number | null;
    lastKg: number | null;
    deltaKg: number | null;
  };
  goal: {
    type: string | null;
    text: string | null;
    targetBodyweightKg: number | null;
  };
};

export type WeeklyCardViewModel = {
  id: string;
  periodStart: string;
  periodEnd: string;
  bullets: WeeklyBullet[];
  aiRunId: string | null;
  isFallback: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
  provider: string;
  model: string;
  category: LogCategory;
};
import type { LogCategory } from "@/lib/log-categories";
