"use server";

import { revalidatePath } from "next/cache";
import { todayMadrid } from "@/lib/dates";
import { parseWellnessForm, suggestWellness } from "@/lib/wellness";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/types/db";

export type WellnessActionState = {
  ok: boolean;
  error?: string;
  message?: string;
  disclaimer?: string;
  submitId?: string;
};

function areasJson(areas: { area: string; level: string }[]): Json {
  return areas.map((spot) => ({ area: spot.area, level: spot.level }));
}

export async function saveWellnessCheck(
  _previous: WellnessActionState,
  formData: FormData,
): Promise<WellnessActionState> {
  const parsed = parseWellnessForm(formData);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };

  const suggestion = suggestWellness(parsed.data);
  const insert: Database["public"]["Tables"]["wellness_checks"]["Insert"] = {
    user_id: user.id,
    checked_on: todayMadrid(),
    feeling: parsed.data.feeling,
    nothing_hurts: parsed.data.nothingHurts,
    areas: areasJson(parsed.data.areas),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase
    .from("wellness_checks")
    .upsert(insert, { onConflict: "user_id,checked_on" });

  if (error) return { ok: false, error: "Could not save your warm-up check. Try again." };

  revalidatePath("/log");
  return {
    ok: true,
    message: suggestion.message,
    disclaimer: suggestion.disclaimer,
    submitId: crypto.randomUUID(),
  };
}
