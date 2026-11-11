"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateWeeklyCard, WeeklyCardError } from "@/lib/ai/generate-weekly-card";
import type { WeeklyCardViewModel } from "@/lib/ai/types";
import { logCategories } from "@/lib/log-categories";

export type GenerateCardState = { ok: boolean; card?: WeeklyCardViewModel; error?: string; submitId?: string };
export type AckCardState = { ok: boolean; error?: string; submitId?: string };

export async function generateWeeklyCardAction(previousState: GenerateCardState, formData: FormData): Promise<GenerateCardState> {
  void previousState;
  const submitId = crypto.randomUUID();
  const category = z.enum(logCategories).safeParse(formData.get("category"));
  if (!category.success) return { ok: false, error: "Choose a category.", submitId };
  try {
    const card = await generateWeeklyCard(category.data);
    revalidatePath("/insights");
    revalidatePath("/progress");
    revalidatePath("/ai-log");
    return { ok: true, card, submitId };
  } catch (error) {
    return { ok: false, error: error instanceof WeeklyCardError ? error.message : "Could not generate your weekly card. Try again.", submitId };
  }
}

const ackSchema = z.object({ id: z.string().uuid(), acknowledged: z.literal("on") });

export async function ackCard(_previousState: AckCardState, formData: FormData): Promise<AckCardState> {
  const submitId = crypto.randomUUID();
  const parsed = ackSchema.safeParse({ id: formData.get("id"), acknowledged: formData.get("acknowledged") });
  if (!parsed.success) return { ok: false, error: "Tick the advisory checkbox before opening the card.", submitId };

  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { error } = await supabase.from("weekly_cards").update({ acknowledged_at: new Date().toISOString() }).eq("id", parsed.data.id).eq("user_id", authData.user.id);
  if (error) return { ok: false, error: "Could not open this card. Try again.", submitId };

  revalidatePath("/insights");
  revalidatePath("/progress");
  return { ok: true, submitId };
}
