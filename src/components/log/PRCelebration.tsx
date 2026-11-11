"use client";

import { useEffect, useState } from "react";
import ProgressPostComposer from "@/components/feed/ProgressPostComposer";
import Button from "@/components/ui/Button";
import { designTokens } from "@/lib/design-tokens";
import type { ProofVisibility } from "@/lib/proof-visibility";

// Module-level so remounts (e.g. tab switches) never replay confetti/vibration for the same PR.
const firedCelebrations = new Set<string>();
import confetti from "canvas-confetti";

type PRCelebrationProps = {
  celebrationId?: string;
  liftLogId: string;
  exerciseName: string;
  e1rm?: number;
  defaultVisibility: ProofVisibility;
  onDismiss: () => void;
};

export default function PRCelebration({ celebrationId, liftLogId, exerciseName, e1rm, defaultVisibility, onDismiss }: PRCelebrationProps) {
  const [sharing, setSharing] = useState(false);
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
    <section className="pr-celebration-glow rounded-2xl border border-accent bg-surface p-6" data-testid="pr-celebration" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">New personal record</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-primary">{exerciseName}</p>
      <p className="mt-1 text-sm text-accent">
        {/* Owner always sees their own kg; hide_absolute_kg only applies to other viewers. */}
        {e1rm !== undefined ? `e1RM ${e1rm.toFixed(1)} kg` : "A new personal best is in the books."}
      </p>
      <div className="mt-4">
        {sharing ? (
          <ProgressPostComposer
            defaultKind="pr"
            defaultLiftLogId={liftLogId}
            defaultText={`New ${exerciseName} PR${e1rm !== undefined ? ` — e1RM ${e1rm.toFixed(1)} kg` : ""}.`}
            defaultVisibility={defaultVisibility}
            initiallyOpen
            prSummary={`${exerciseName}${e1rm !== undefined ? ` · e1RM ${e1rm.toFixed(1)} kg` : ""}`}
            onClose={onDismiss}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setSharing(true)}>Share this PR</Button>
            <Button variant="secondary" onClick={onDismiss}>Not now</Button>
          </div>
        )}
      </div>
    </section>
  );
}
