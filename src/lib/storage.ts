import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function signCheckinUrls(paths: string[]): Promise<Record<string, string>> {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (uniquePaths.length === 0) return {};

  const supabase = await createClient();
  const { data } = await supabase.storage.from("checkins").createSignedUrls(uniquePaths, 3600);
  const signedUrls: Record<string, string> = {};

  for (const item of data ?? []) {
    if (item.path && item.signedUrl) signedUrls[item.path] = item.signedUrl;
  }

  return signedUrls;
}
