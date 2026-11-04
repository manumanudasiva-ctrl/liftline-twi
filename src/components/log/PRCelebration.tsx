"use client";

import { useEffect } from "react";
import { designTokens } from "@/lib/design-tokens";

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
      colors: [designTokens.accent, designTokens.lifting, designTokens.primary],
    });
    navigator.vibrate?.(30);
  }, [celebrationId]);

  if (!celebrationId) return null;

  return (
    <section className="pr-celebration-glow rounded-2xl border border-accent bg-surface p-6" data-testid="pr-celebration" role="status" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">New PR 🏆</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-primary">{exerciseName}</p>
      <p className="mt-1 text-sm text-accent">
        {/* Owner always sees their own kg; hide_absolute_kg only applies to other viewers. */}
        {e1rm !== undefined ? `e1RM ${e1rm.toFixed(1)} kg` : "A new personal best is in the books."}
      </p>
    </section>
  );
}
