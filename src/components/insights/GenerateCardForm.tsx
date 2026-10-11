"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { generateWeeklyCardAction, type GenerateCardState } from "@/app/(app)/insights/actions";

const initialState: GenerateCardState = { ok: false };

export default function GenerateCardForm() {
  const [state, action, pending] = useActionState(generateWeeklyCardAction, initialState);
  const handledSubmitId = useRef<string | undefined>(undefined);
  const router = useRouter();

  useEffect(() => {
    if (!state.ok || !state.submitId || handledSubmitId.current === state.submitId) return;
    handledSubmitId.current = state.submitId;
    router.refresh();
  }, [router, state]);

  return (
    <form action={action} className="space-y-3">
      {state.error && <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
      <button className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Reading your last 14 days…" : "Generate my weekly card"}
      </button>
    </form>
  );
}
