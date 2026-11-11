import "server-only";

import { canViewProof } from "@/lib/proof-visibility";
import { createClient } from "@/lib/supabase/server";

export async function signCheckinUrls(paths: string[]): Promise<Record<string, string>> {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (uniquePaths.length === 0) return {};

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return {};

  const { data: checkins } = await supabase
    .from("checkins")
    .select("user_id, photo_path, visibility")
    .in("photo_path", uniquePaths);
  if (!checkins?.length) return {};

  const followerOwnerIds = [...new Set(
    checkins
      .filter((checkin) => checkin.user_id !== user.id && checkin.visibility === "followers")
      .map((checkin) => checkin.user_id),
  )];
  const { data: follows } = followerOwnerIds.length
    ? await supabase
        .from("follows")
        .select("followee_id")
        .eq("follower_id", user.id)
        .eq("status", "accepted")
        .in("followee_id", followerOwnerIds)
    : { data: [] };
  const followedOwners = new Set((follows ?? []).map((follow) => follow.followee_id));
  const authorizedPaths = checkins
    .filter((checkin) => canViewProof(
      user.id,
      checkin.user_id,
      checkin.visibility,
      followedOwners.has(checkin.user_id),
    ))
    .map((checkin) => checkin.photo_path);
  if (authorizedPaths.length === 0) return {};

  const { data } = await supabase.storage.from("checkins").createSignedUrls(authorizedPaths, 3600);
  const signedUrls: Record<string, string> = {};

  for (const item of data ?? []) {
    if (item.path && item.signedUrl) signedUrls[item.path] = item.signedUrl;
  }

  return signedUrls;
}
