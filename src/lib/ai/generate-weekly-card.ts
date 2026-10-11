import "server-only";

import { getAiEnv } from "@/lib/env";
import { todayMadrid } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { callLLM } from "@/lib/ai/provider";
import { logAiRun } from "@/lib/ai/log";
import { buildPrompt, buildWeeklyStats, fallbackBullets, parseBullets } from "@/lib/ai/weekly-card";
import type { WeeklyCardViewModel, WeeklyStats } from "@/lib/ai/types";
import type { Json } from "@/lib/types/db";

const RATE_LIMIT_MESSAGE = "You've generated 5 cards today. Try again tomorrow.";
const INSUFFICIENT_DATA_MESSAGE = "Log at least 3 sessions in the last 2 weeks";

export class WeeklyCardError extends Error {
  constructor(public readonly status: 401 | 422 | 429 | 500, message: string) {
    super(message);
    this.name = "WeeklyCardError";
  }
}

function madridMidnight(date: string) {
  const approximateUtc = new Date(`${date}T00:00:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", timeZoneName: "shortOffset" }).formatToParts(approximateUtc);
  const zone = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const match = zone.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  const offsetMinutes = match ? (Number(match[2]) * 60 + Number(match[3] ?? 0)) * (match[1] === "-" ? -1 : 1) : 0;
  return new Date(approximateUtc.getTime() - offsetMinutes * 60_000);
}

function madridDayBounds(today: string) {
  const next = new Date(`${today}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const tomorrow = next.toISOString().slice(0, 10);
  return { start: madridMidnight(today).toISOString(), end: madridMidnight(tomorrow).toISOString() };
}

function promptText(stats: WeeklyStats) {
  const prompt = buildPrompt(stats);
  return `${prompt.system}\n---\n${prompt.user}`;
}

async function logRejectedAttempt(userId: string, error: string, input: Json = {}) {
  const env = getAiEnv();
  await logAiRun({
    user_id: userId,
    feature: "weekly_card",
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL ?? "none",
    prompt: error,
    input,
    output: null,
    status: "error",
    error,
    latency_ms: 0,
  });
}

export async function generateWeeklyCard(): Promise<WeeklyCardViewModel> {
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  const user = authData.user;
  if (!user) throw new WeeklyCardError(401, "unauthorized");

  const today = todayMadrid();
  const bounds = madridDayBounds(today);
  const { count, error: rateError } = await supabase
    .from("ai_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", bounds.start)
    .lt("created_at", bounds.end);
  if (rateError) throw new WeeklyCardError(500, "Could not check your daily card limit. Try again.");

  if ((count ?? 0) >= 5) {
    try { await logRejectedAttempt(user.id, RATE_LIMIT_MESSAGE); } catch { /* Do not expose logging details. */ }
    throw new WeeklyCardError(429, RATE_LIMIT_MESSAGE);
  }

  let stats: WeeklyStats;
  try { stats = await buildWeeklyStats(supabase, user.id); } catch { throw new WeeklyCardError(500, "Could not read your progress data. Try again."); }

  const prompt = buildPrompt(stats);
  if (stats.totalSessions < 3) {
    try { await logRejectedAttempt(user.id, INSUFFICIENT_DATA_MESSAGE, stats as unknown as Json); }
    catch { throw new WeeklyCardError(500, "Could not record this attempt. Try again."); }
    throw new WeeklyCardError(422, INSUFFICIENT_DATA_MESSAGE);
  }

  const env = getAiEnv();
  const fallback = fallbackBullets(stats);
  let bullets = fallback;
  let output = JSON.stringify({ bullets: fallback });
  let status: "ok" | "fallback" = "fallback";
  let errorText: string | null = env.AI_API_KEY ? null : "AI_API_KEY not configured";
  let provider = env.AI_PROVIDER;
  let model = env.AI_MODEL ?? "none";
  let latencyMs = 0;
  let inputTokens: number | undefined;
  let outputTokens: number | undefined;

  if (env.AI_API_KEY) {
    const startedAt = Date.now();
    try {
      const result = await callLLM({ system: prompt.system, user: prompt.user });
      provider = result.provider;
      model = result.model;
      latencyMs = result.latencyMs;
      inputTokens = result.inputTokens;
      outputTokens = result.outputTokens;
      output = result.text;
      bullets = parseBullets(result.text);
      status = "ok";
    } catch (error) {
      latencyMs = Date.now() - startedAt;
      errorText = error instanceof Error ? error.message : "The AI provider request failed.";
    }
  }

  const aiRunId = await logAiRun({
    user_id: user.id,
    feature: "weekly_card",
    provider,
    model,
    prompt: promptText(stats),
    input: stats as unknown as Json,
    output,
    status,
    error: errorText,
    latency_ms: latencyMs,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
  });

  const cardId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const { error: cardError } = await createAdminClient().from("weekly_cards").insert({
    id: cardId,
    user_id: user.id,
    period_start: stats.periodStart,
    period_end: stats.periodEnd,
    bullets: bullets as unknown as Json,
    ai_run_id: aiRunId,
    is_fallback: status === "fallback",
    created_at: createdAt,
  });
  if (cardError) throw new WeeklyCardError(500, "Could not save your weekly card. Try again.");

  return {
    id: cardId,
    periodStart: stats.periodStart,
    periodEnd: stats.periodEnd,
    bullets,
    aiRunId,
    isFallback: status === "fallback",
    acknowledgedAt: null,
    createdAt,
    provider,
    model,
  };
}
