"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type FollowActionState = {
  ok: boolean;
  error?: string;
  message?: string;
  status?: "pending" | "accepted" | null;
  submitId?: string;
};

const idSchema = z.string().uuid("That profile is not valid.");

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

function revalidatePeople() {
  revalidatePath("/people");
  revalidatePath("/feed");
  revalidatePath("/u/[username]", "page");
}

function invalidId(submitId: string) {
  return { ok: false, error: "That profile is not valid.", submitId } satisfies FollowActionState;
}

export async function requestFollow(_previousState: FollowActionState, formData: FormData): Promise<FollowActionState> {
  const submitId = crypto.randomUUID();
  const parsed = idSchema.safeParse(formData.get("target_id"));
  if (!parsed.success) return invalidId(submitId);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };
  if (parsed.data === user.id) return { ok: false, error: "You cannot follow yourself.", submitId };

  const { error } = await supabase.from("follows").insert({ follower_id: user.id, followee_id: parsed.data, status: "pending" });
  if (error && error.code !== "23505") return { ok: false, error: "Could not send the follow request. Try again.", submitId };

  revalidatePeople();
  return { ok: true, status: "pending", message: "Requested", submitId };
}

export async function approveFollow(_previousState: FollowActionState, formData: FormData): Promise<FollowActionState> {
  const submitId = crypto.randomUUID();
  const parsed = idSchema.safeParse(formData.get("follower_id"));
  if (!parsed.success) return invalidId(submitId);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { data, error } = await supabase
    .from("follows")
    .update({ status: "accepted", responded_at: new Date().toISOString() })
    .eq("follower_id", parsed.data)
    .eq("followee_id", user.id)
    .eq("status", "pending")
    .select("follower_id")
    .maybeSingle();

  if (error || !data) return { ok: false, error: "That follow request is no longer pending.", submitId };
  revalidatePeople();
  return { ok: true, status: "accepted", message: "Follow approved", submitId };
}

export async function declineOrRemove(_previousState: FollowActionState, formData: FormData): Promise<FollowActionState> {
  const submitId = crypto.randomUUID();
  const parsed = idSchema.safeParse(formData.get("follower_id"));
  if (!parsed.success) return invalidId(submitId);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { error } = await supabase.from("follows").delete().eq("follower_id", parsed.data).eq("followee_id", user.id);
  if (error) return { ok: false, error: "Could not remove this follow. Try again.", submitId };
  revalidatePeople();
  return { ok: true, message: "Removed", submitId };
}

export async function unfollow(_previousState: FollowActionState, formData: FormData): Promise<FollowActionState> {
  const submitId = crypto.randomUUID();
  const parsed = idSchema.safeParse(formData.get("target_id"));
  if (!parsed.success) return invalidId(submitId);

  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again.", submitId };

  const { error } = await supabase.from("follows").delete().eq("follower_id", user.id).eq("followee_id", parsed.data);
  if (error) return { ok: false, error: "Could not unfollow this person. Try again.", submitId };
  revalidatePeople();
  return { ok: true, message: "Unfollowed", submitId };
}
