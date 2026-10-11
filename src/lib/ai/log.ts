import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/types/db";

type AiRunInsert = Database["public"]["Tables"]["ai_runs"]["Insert"];

export async function logAiRun(row: Omit<AiRunInsert, "id"> & { id?: string }) {
  const id = row.id ?? crypto.randomUUID();
  const { error } = await createAdminClient().from("ai_runs").insert({ ...row, id });
  if (error) throw new Error("Could not record the AI disclosure log.");
  return id;
}
