"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { saveWellnessCheck, type WellnessActionState } from "@/app/(app)/log/wellness-actions";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import {
  bodyAreaLabels,
  bodyAreas,
  feelingLabels,
  feelings,
  painLevelLabels,
  painLevels,
  suggestWellness,
  type BodyArea,
  type Feeling,
  type PainLevel,
  type WellnessInput,
  type WellnessSuggestion,
} from "@/lib/wellness";

type WarmupCheckProps = {
  onComplete: (suggestion: WellnessSuggestion) => void;
  onSkip: () => void;
};

const initialState: WellnessActionState = { ok: false };

function choiceClass(active: boolean) {
  return [
    "inline-flex min-h-11 w-full items-center justify-center rounded-xl border px-2 text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
    active ? "border-accent bg-surface-2 text-primary" : "border-border bg-bg text-secondary",
  ].join(" ");
}

function draftInput(
  feeling: Feeling | null,
  nothingHurts: boolean,
  selected: BodyArea[],
  levels: Partial<Record<BodyArea, PainLevel>>,
): { ok: true; data: WellnessInput } | { ok: false; error: string } {
  if (!feeling) return { ok: false, error: "Choose how you feel: Great, OK, or Tired." };
  if (nothingHurts) return { ok: true, data: { feeling, nothingHurts: true, areas: [] } };
  if (selected.length === 0) return { ok: false, error: "Choose Nothing hurts, or mark the areas that hurt." };

  const missing = bodyAreas.find((area) => selected.includes(area) && !levels[area]);
  if (missing) {
    return { ok: false, error: `Choose mild, moderate, or sharp for the ${bodyAreaLabels[missing].toLowerCase()}.` };
  }

  return {
    ok: true,
    data: {
      feeling,
      nothingHurts: false,
      areas: bodyAreas
        .filter((area) => selected.includes(area))
        .map((area) => ({ area, level: levels[area] ?? "mild" })),
    },
  };
}

export default function WarmupCheck({ onComplete, onSkip }: WarmupCheckProps) {
  const [state, action, pending] = useActionState(saveWellnessCheck, initialState);
  const [feeling, setFeeling] = useState<Feeling | null>(null);
  const [nothingHurts, setNothingHurts] = useState(false);
  const [selected, setSelected] = useState<BodyArea[]>([]);
  const [levels, setLevels] = useState<Partial<Record<BodyArea, PainLevel>>>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const handledSubmit = useRef<string | undefined>(undefined);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!state.ok || !state.message || !state.disclaimer || !state.submitId) return;
    if (handledSubmit.current === state.submitId) return;
    handledSubmit.current = state.submitId;
    onCompleteRef.current({ message: state.message, disclaimer: state.disclaimer });
  }, [state]);

  const draft = draftInput(feeling, nothingHurts, selected, levels);
  const preview = draft.ok ? suggestWellness(draft.data) : null;
  const selectedAreas = bodyAreas.filter((area) => selected.includes(area));
  const error = localError ?? state.error;

  const chooseFeeling = (next: Feeling) => {
    setFeeling(next);
    setLocalError(null);
  };

  const chooseNothing = () => {
    setNothingHurts(true);
    setSelected([]);
    setLevels({});
    setLocalError(null);
  };

  const toggleArea = (area: BodyArea) => {
    setNothingHurts(false);
    setLocalError(null);
    setSelected((current) => (
      current.includes(area) ? current.filter((item) => item !== area) : [...current, area]
    ));
    setLevels((current) => {
      if (!(area in current)) return current;
      const next = { ...current };
      delete next[area];
      return next;
    });
  };

  const chooseLevel = (area: BodyArea, level: PainLevel) => {
    setLevels((current) => ({ ...current, [area]: level }));
    setLocalError(null);
  };

  const guardSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (draft.ok) {
      setLocalError(null);
      return;
    }
    event.preventDefault();
    setLocalError(draft.error);
  };

  return (
    <Card as="section" aria-labelledby="warmup-heading" aria-describedby="warmup-description">
      <form action={action} onSubmit={guardSubmit} className="space-y-6" autoComplete="off">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Before you start</p>
          <h2 id="warmup-heading" className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-primary">Warm-up check</h2>
          <p id="warmup-description" className="mt-4 text-sm leading-6 text-secondary">
            Say how the warm-up feels. If something hurts, we&apos;ll suggest taking it easier.
          </p>
        </div>

        <fieldset className="min-w-0 space-y-2 border-0 p-0">
          <legend className="text-sm font-medium text-primary">Overall feeling</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Overall feeling">
            {feelings.map((option) => (
              <button
                className={choiceClass(feeling === option)}
                type="button"
                role="radio"
                aria-checked={feeling === option}
                onClick={() => chooseFeeling(option)}
                key={option}
              >
                {feelingLabels[option]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0 space-y-2 border-0 p-0">
          <legend className="text-sm font-medium text-primary">Anything hurt?</legend>
          <button className={choiceClass(nothingHurts)} type="button" aria-pressed={nothingHurts} onClick={chooseNothing}>
            Nothing hurts
          </button>
          <div className="grid grid-cols-2 gap-2">
            {bodyAreas.map((area) => {
              const active = selected.includes(area);
              return (
                <button
                  className={choiceClass(active)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleArea(area)}
                  key={area}
                >
                  {bodyAreaLabels[area]}
                </button>
              );
            })}
          </div>
          {selectedAreas.map((area) => (
            <div className="space-y-2" key={area}>
              <p className="text-xs font-medium text-muted" id={`${area}-pain-label`}>{bodyAreaLabels[area]} pain</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby={`${area}-pain-label`}>
                {painLevels.map((level) => (
                  <button
                    className={choiceClass(levels[area] === level)}
                    type="button"
                    role="radio"
                    aria-checked={levels[area] === level}
                    onClick={() => chooseLevel(area, level)}
                    key={level}
                  >
                    {painLevelLabels[level]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </fieldset>

        {preview && (
          <div className="rounded-xl border border-border bg-surface-2 px-4 py-4">
            <p className="text-sm leading-6 text-primary">{preview.message}</p>
            <p className="mt-2 text-xs leading-6 text-muted">{preview.disclaimer}</p>
          </div>
        )}

        {error && <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{error}</p>}

        <input type="hidden" name="feeling" value={feeling ?? ""} />
        <input type="hidden" name="nothing_hurts" value={nothingHurts ? "true" : "false"} />
        <input type="hidden" name="areas" value={JSON.stringify(draft.ok ? draft.data.areas : [])} />

        <div className="space-y-2">
          <Button className="w-full" size="lg" type="submit" disabled={pending}>{pending ? "Saving…" : "Continue"}</Button>
          <Button className="w-full" variant="secondary" type="button" onClick={onSkip} disabled={pending}>Skip for today</Button>
        </div>
      </form>
    </Card>
  );
}
