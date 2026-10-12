"use client";

import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

type PRCelebrationProps = {
  celebrationId?: string;
  exerciseName: string;
  e1rm?: number;
  hideAbsoluteKg: boolean;
};

export default function PRCelebration({ celebrationId, exerciseName, e1rm, hideAbsoluteKg }: PRCelebrationProps) {
  const handledId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!celebrationId || handledId.current === celebrationId) return;
    handledId.current = celebrationId;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    void confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.25 },
      colors: ["#a3e635", "#d9f99d", "#f4f4f5"],
    });
    navigator.vibrate?.(30);
  }, [celebrationId]);

  if (!celebrationId) return null;

  return (
    <section className="pr-celebration-glow rounded-2xl border border-lime-400/50 bg-lime-400/10 p-5" data-testid="pr-celebration" role="status" aria-live="polite">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-lime-300">New PR 🏆</p>
      <p className="mt-2 text-2xl font-black tracking-tight text-zinc-50">{exerciseName}</p>
      <p className="mt-1 text-sm text-lime-200">
        {hideAbsoluteKg ? "A new personal best is in the books." : `e1RM ${e1rm?.toFixed(1) ?? "—"} kg`}
      </p>
    </section>
  );
}
