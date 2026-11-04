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
    <form action={action} className="space-y-4">
      {state.error && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{state.error}</p>}
      <button className="min-h-12 w-full rounded-xl bg-accent px-4 font-semibold text-bg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Reading your last 14 days…" : "Generate my weekly card"}
      </button>
    </form>
  );
}
