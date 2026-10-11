import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { count, error } = await admin.from("exercises").select("id", { count: "exact", head: true });

    if (error) throw error;

    return Response.json({ ok: true, db: true, exercises: count ?? 0 });
  } catch {
    return Response.json({ ok: false, db: false }, { status: 500 });
  }
}
