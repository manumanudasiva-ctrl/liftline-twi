"use client";

import { useEffect } from "react";

// Module-level so remounts (e.g. tab switches) never replay confetti/vibration for the same PR.
const firedCelebrations = new Set<string>();
import confetti from "canvas-confetti";

type PRCelebrationProps = {
  celebrationId?: string;
  exerciseName: string;
  e1rm?: number;
};

export default function PRCelebration({ celebrationId, exerciseName, e1rm }: PRCelebrationProps) {
  useEffect(() => {
    if (!celebrationId || firedCelebrations.has(celebrationId)) return;
    firedCelebrations.add(celebrationId);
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
    <section className="pr-celebration-glow rounded-2xl border border-lime-400/50 bg-zinc-900/95 p-5 shadow-2xl backdrop-blur" data-testid="pr-celebration" role="status" aria-live="polite">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-lime-300">New PR 🏆</p>
      <p className="mt-2 text-2xl font-black tracking-tight text-zinc-50">{exerciseName}</p>
      <p className="mt-1 text-sm text-lime-200">
        {/* Owner always sees their own kg; hide_absolute_kg only applies to other viewers. */}
        {e1rm !== undefined ? `e1RM ${e1rm.toFixed(1)} kg` : "A new personal best is in the books."}
      </p>
    </section>
  );
}
