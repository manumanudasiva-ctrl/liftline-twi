import { NextResponse } from "next/server";
import { generateWeeklyCard, WeeklyCardError } from "@/lib/ai/generate-weekly-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return NextResponse.json({ card: await generateWeeklyCard() });
  } catch (error) {
    if (error instanceof WeeklyCardError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not generate your weekly card. Try again." }, { status: 500 });
  }
}
