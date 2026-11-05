"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { todayMadrid } from "@/lib/dates";
import { isPrEligible, trainingLogSchema } from "@/lib/log-categories";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/types/db";

export type LogActionState = {
  ok: boolean;
  error?: string;
  isPR?: boolean;
  e1rm?: number;
  submitId?: string;
};

const visibilitySchema = z.enum(["private", "followers"]);
const optionalText = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() || null : null);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.");

const bodySchema = z.object({
  logged_on: dateSchema,
  weight_kg: z.coerce.number().min(30, "Bodyweight must be at least 30 kg.").max(300, "Bodyweight must be 300 kg or less."),
  caption: z.string().trim().max(280, "Caption must be 280 characters or fewer.").nullable(),
  visibility: visibilitySchema,
});

function validationError(error: z.ZodError): LogActionState {
  return { ok: false, error: error.issues[0]?.message ?? "Check the form and try again." };
}

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

function revalidateLogs() {
  revalidatePath("/log");
  revalidatePath("/feed");
  revalidatePath("/u/[username]", "page");
}

export async function createTrainingLog(_previousState: LogActionState, formData: FormData): Promise<LogActionState> {
  const parsed = trainingLogSchema.safeParse({
    category: formData.get("category"),
    exercise_id: formData.get("exercise_id"),
    activity_name: formData.get("activity_name"),
    performed_on: formData.get("performed_on") || todayMadrid(),
    sets: formData.get("sets"),
    reps: formData.get("reps"),
    weight_kg: formData.get("weight_kg"),
    duration_minutes: formData.get("duration_minutes"),
    distance_km: formData.get("distance_km"),
    note: optionalText(formData.get("note")),
    caption: optionalText(formData.get("caption")),
    visibility: formData.getAll("visibility").includes("followers") ? "followers" : "private",
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { supabase, user } = await currentUser();
  if (!user) {
    return { ok: false, error: "Your session has expired. Sign in again." };
  }

  const values = parsed.data;
  const previousResult = values.category === "weightlifting"
    ? await supabase
        .from("lift_logs")
        .select("e1rm_kg")
        .eq("category", "weightlifting")
        .eq("exercise_id", values.exercise_id)
        .order("e1rm_kg", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null, error: null };

  if (previousResult.error) {
    return { ok: false, error: "Could not check your previous best. Try again." };
  }

  const insert: Database["public"]["Tables"]["lift_logs"]["Insert"] = values.category === "weightlifting"
    ? {
        category: values.category,
        exercise_id: values.exercise_id,
        performed_on: values.performed_on,
        sets: values.sets,
        reps: values.reps,
        weight_kg: values.weight_kg,
        note: values.note,
      }
    : values.category === "calisthenics"
      ? {
          category: values.category,
          activity_name: values.activity_name,
          performed_on: values.performed_on,
          sets: values.sets,
          reps: values.reps,
          weight_kg: values.weight_kg ?? null,
          note: values.note,
        }
      : {
          category: values.category,
          activity_name: values.activity_name,
          performed_on: values.performed_on,
          duration_minutes: values.duration_minutes,
          distance_km: values.category === "cardio" ? values.distance_km ?? null : null,
          note: values.note,
        };

  const { data: lift, error: liftError } = await supabase
    .from("lift_logs")
    .insert(insert)
    .select("id, e1rm_kg")
    .single();

  if (liftError || !lift) {
    return { ok: false, error: "Could not save your log. Check the values and try again." };
  }

  const e1rm = lift.e1rm_kg === null ? undefined : Number(lift.e1rm_kg);
  const previous = previousResult.data;
  const isPR = isPrEligible(values.category)
    && e1rm !== undefined
    && previous?.e1rm_kg !== null
    && previous?.e1rm_kg !== undefined
    && e1rm > Number(previous.e1rm_kg);
  const { error: postError } = await supabase.from("posts").insert({
    kind: isPR ? "pr" : "lift",
    lift_log_id: lift.id,
    caption: values.caption,
    visibility: values.visibility,
  });

  if (postError) {
    await supabase.from("lift_logs").delete().eq("id", lift.id).eq("user_id", user.id);
    return { ok: false, error: "Your lift was not shared. Try again." };
  }

  revalidateLogs();
  return { ok: true, isPR, e1rm, submitId: crypto.randomUUID() };
}

export async function upsertBodyLog(_previousState: LogActionState, formData: FormData): Promise<LogActionState> {
  const parsed = bodySchema.safeParse({
    logged_on: formData.get("logged_on") || todayMadrid(),
    weight_kg: formData.get("weight_kg"),
    caption: optionalText(formData.get("caption")),
    visibility: formData.getAll("visibility").includes("followers") ? "followers" : "private",
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { supabase, user } = await currentUser();
  if (!user) {
    return { ok: false, error: "Your session has expired. Sign in again." };
  }

  const values = parsed.data;
  const { data: bodyLog, error: bodyError } = await supabase
    .from("body_logs")
    .upsert(
      { logged_on: values.logged_on, weight_kg: values.weight_kg },
      { onConflict: "user_id,logged_on" },
    )
    .select("id")
    .single();

  if (bodyError || !bodyLog) {
    return { ok: false, error: "Could not save your bodyweight. Check the value and try again." };
  }

  const { data: existingPost, error: postLookupError } = await supabase
    .from("posts")
    .select("id")
    .eq("body_log_id", bodyLog.id)
    .maybeSingle();

  if (postLookupError) {
    return { ok: false, error: "Could not load the bodyweight post. Try again." };
  }

  const postError = existingPost
    ? (
        await supabase
          .from("posts")
          .update({ caption: values.caption, visibility: values.visibility })
          .eq("id", existingPost.id)
      ).error
    : (
        await supabase.from("posts").insert({
          kind: "bodyweight",
          body_log_id: bodyLog.id,
          caption: values.caption,
          visibility: values.visibility,
        })
      ).error;

  if (postError) {
    return { ok: false, error: "Your bodyweight was saved but could not be shared. Try again." };
  }

  revalidateLogs();
  return { ok: true, submitId: crypto.randomUUID() };
}

const deleteSchema = z.object({
  log_type: z.enum(["lift", "bodyweight"]),
  id: z.string().uuid(),
});

async function deleteLogAction(formData: FormData): Promise<LogActionState> {
  const parsed = deleteSchema.safeParse({ log_type: formData.get("log_type"), id: formData.get("id") });
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { supabase, user } = await currentUser();
  if (!user) {
    return { ok: false, error: "Your session has expired. Sign in again." };
  }

  const table = parsed.data.log_type === "lift" ? "lift_logs" : "body_logs";
  const { error } = await supabase.from(table).delete().eq("id", parsed.data.id).eq("user_id", user.id);
  if (error) {
    return { ok: false, error: "Could not delete this log. Try again." };
  }

  revalidateLogs();
  return { ok: true };
}

export async function deleteLog(formData: FormData): Promise<void> {
  await deleteLogAction(formData);
}

export async function deleteLiftLog(id: string) {
  const formData = new FormData();
  formData.set("log_type", "lift");
  formData.set("id", id);
  return deleteLogAction(formData);
}

export async function deleteBodyLog(id: string) {
  const formData = new FormData();
  formData.set("log_type", "bodyweight");
  formData.set("id", id);
  return deleteLogAction(formData);
}
