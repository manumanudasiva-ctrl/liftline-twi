"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { todayMadrid } from "@/lib/dates";
import { planIdSchema, planItemSchema, planSchema, type PlanItemInput } from "@/lib/plans";
import { shiftDate } from "@/lib/streak";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";

export type PlanActionState = { ok: boolean; error?: string; submitId?: string };

const itemIdSchema = z.string().uuid("Choose a valid plan item.");
const reorderSchema = z.object({ item_id: itemIdSchema, direction: z.enum(["up", "down"]) });
const checkSchema = z.object({
  item_id: itemIdSchema,
  completed: z.enum(["true", "false"]).transform((value) => value === "true"),
});
const restDaysSchema = z.array(z.coerce.number().int().min(0).max(6)).max(3, "Choose up to 3 rest days.").refine(
  (days) => new Set(days).size === days.length,
  "Choose each rest day only once.",
);

function firstError(error: z.ZodError): PlanActionState {
  return { ok: false, error: error.issues[0]?.message ?? "Check the form and try again." };
}

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

async function ownsPlan(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  planId: string,
) {
  const { data, error } = await supabase.from("plans").select("id").eq("id", planId).eq("user_id", userId).maybeSingle();
  return !error && data !== null;
}

async function ownedItem(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  itemId: string,
) {
  const { data, error } = await supabase
    .from("plan_items")
    .select("id, plan_id")
    .eq("id", itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data || !(await ownsPlan(supabase, userId, data.plan_id))) return null;
  return data;
}

async function exerciseIsUsable(
  supabase: Awaited<ReturnType<typeof createClient>>,
  exerciseId: number | undefined,
) {
  if (exerciseId === undefined) return true;
  const { data, error } = await supabase.from("exercises").select("id").eq("id", exerciseId).maybeSingle();
  return !error && data !== null;
}

function itemValues(formData: FormData) {
  return {
    category: formData.get("category"),
    exercise_id: formData.get("exercise_id"),
    activity_name: formData.get("activity_name"),
    target_sets: formData.get("target_sets"),
    target_reps: formData.get("target_reps"),
    target_weight_kg: formData.get("target_weight_kg"),
    target_minutes: formData.get("target_minutes"),
    target_distance_km: formData.get("target_distance_km"),
  };
}

function itemMutation(values: PlanItemInput): Omit<Database["public"]["Tables"]["plan_items"]["Update"], "position" | "plan_id"> {
  const strength = values.category === "weightlifting" || values.category === "calisthenics";
  return {
    category: values.category,
    exercise_id: strength ? values.exercise_id ?? null : null,
    activity_name: strength ? null : values.activity_name ?? null,
    target_sets: strength ? values.target_sets ?? null : null,
    target_reps: strength ? values.target_reps ?? null : null,
    target_weight_kg: strength ? values.target_weight_kg ?? null : null,
    target_minutes: strength ? null : values.target_minutes ?? null,
    target_distance_km: values.category === "cardio" ? values.target_distance_km ?? null : null,
    updated_at: new Date().toISOString(),
  };
}

function revalidatePlanner() {
  revalidatePath("/plan");
}

export async function saveRestDays(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const parsed = restDaysSchema.safeParse(formData.getAll("rest_days"));
  if (!parsed.success) return firstError(parsed.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };

  const effectiveFrom = shiftDate(todayMadrid(), 1);
  const { error } = await supabase.from("rest_day_schedules").upsert({
    user_id: user.id,
    effective_from: effectiveFrom,
    weekdays: parsed.data,
  }, { onConflict: "user_id,effective_from" }).select("id").single();

  if (error) return { ok: false, error: "Could not save your rest days. Try again." };
  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}

export async function createPlan(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const parsed = planSchema.safeParse({ name: formData.get("name"), weekdays: formData.getAll("weekdays") });
  if (!parsed.success) return firstError(parsed.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };

  const { error } = await supabase.from("plans").insert({
    user_id: user.id,
    name: parsed.data.name,
    weekdays: parsed.data.weekdays,
  });
  if (error) return { ok: false, error: "Could not create the template. Try again." };

  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}

export async function updatePlan(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const id = planIdSchema.safeParse(formData.get("plan_id"));
  const values = planSchema.safeParse({ name: formData.get("name"), weekdays: formData.getAll("weekdays") });
  if (!id.success) return firstError(id.error);
  if (!values.success) return firstError(values.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownsPlan(supabase, user.id, id.data))) return { ok: false, error: "Template not found." };

  const { error } = await supabase.from("plans").update({
    name: values.data.name,
    weekdays: values.data.weekdays,
    updated_at: new Date().toISOString(),
  }).eq("id", id.data).eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not update the template. Try again." };

  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}

export async function deletePlan(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const id = planIdSchema.safeParse(formData.get("plan_id"));
  if (!id.success) return firstError(id.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownsPlan(supabase, user.id, id.data))) return { ok: false, error: "Template not found." };

  const { error } = await supabase.from("plans").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not delete the template. Try again." };

  revalidatePlanner();
  return { ok: true };
}

export async function createPlanItem(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const planId = planIdSchema.safeParse(formData.get("plan_id"));
  const values = planItemSchema.safeParse(itemValues(formData));
  if (!planId.success) return firstError(planId.error);
  if (!values.success) return firstError(values.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownsPlan(supabase, user.id, planId.data))) return { ok: false, error: "Template not found." };
  if (!(await exerciseIsUsable(supabase, values.data.exercise_id))) return { ok: false, error: "Exercise not found." };

  const { data: lastItem, error: positionError } = await supabase
    .from("plan_items")
    .select("position")
    .eq("plan_id", planId.data)
    .eq("user_id", user.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (positionError) return { ok: false, error: "Could not place the item. Try again." };

  const insert: Database["public"]["Tables"]["plan_items"]["Insert"] = {
    ...itemMutation(values.data),
    plan_id: planId.data,
    user_id: user.id,
    position: (lastItem?.position ?? -1) + 1,
    category: values.data.category,
  };
  const { error } = await supabase.from("plan_items").insert(insert);
  if (error) return { ok: false, error: "Could not add the item. Check the values and try again." };

  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}

export async function updatePlanItem(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const itemId = itemIdSchema.safeParse(formData.get("item_id"));
  const values = planItemSchema.safeParse(itemValues(formData));
  if (!itemId.success) return firstError(itemId.error);
  if (!values.success) return firstError(values.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownedItem(supabase, user.id, itemId.data))) return { ok: false, error: "Plan item not found." };
  if (!(await exerciseIsUsable(supabase, values.data.exercise_id))) return { ok: false, error: "Exercise not found." };

  const { error } = await supabase.from("plan_items").update(itemMutation(values.data)).eq("id", itemId.data).eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not update the item. Check the values and try again." };

  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}

export async function deletePlanItem(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const itemId = itemIdSchema.safeParse(formData.get("item_id"));
  if (!itemId.success) return firstError(itemId.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownedItem(supabase, user.id, itemId.data))) return { ok: false, error: "Plan item not found." };

  const { error } = await supabase.from("plan_items").delete().eq("id", itemId.data).eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not delete the item. Try again." };

  revalidatePlanner();
  return { ok: true };
}

export async function reorderPlanItem(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const parsed = reorderSchema.safeParse({ item_id: formData.get("item_id"), direction: formData.get("direction") });
  if (!parsed.success) return firstError(parsed.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownedItem(supabase, user.id, parsed.data.item_id))) return { ok: false, error: "Plan item not found." };

  const { error } = await supabase.rpc("reorder_plan_item", {
    p_item_id: parsed.data.item_id,
    p_direction: parsed.data.direction === "up" ? -1 : 1,
  });
  if (error) return { ok: false, error: "Could not reorder the item. Try again." };

  revalidatePlanner();
  return { ok: true };
}

export async function setPlanItemCheck(_state: PlanActionState, formData: FormData): Promise<PlanActionState> {
  const parsed = checkSchema.safeParse({ item_id: formData.get("item_id"), completed: formData.get("completed") });
  if (!parsed.success) return firstError(parsed.error);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!(await ownedItem(supabase, user.id, parsed.data.item_id))) return { ok: false, error: "Plan item not found." };

  const completedOn = todayMadrid();
  const error = parsed.data.completed
    ? (await supabase.from("plan_item_checks").upsert({
        plan_item_id: parsed.data.item_id,
        user_id: user.id,
        completed_on: completedOn,
      }, { onConflict: "plan_item_id,completed_on", ignoreDuplicates: true })).error
    : (await supabase.from("plan_item_checks").delete()
        .eq("plan_item_id", parsed.data.item_id)
        .eq("user_id", user.id)
        .eq("completed_on", completedOn)).error;
  if (error) return { ok: false, error: "Could not update the checklist. Try again." };

  revalidatePlanner();
  return { ok: true, submitId: crypto.randomUUID() };
}
