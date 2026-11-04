"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { createLiftLog, upsertBodyLog, type LogActionState } from "@/app/(app)/log/actions";
import PRCelebration from "@/components/log/PRCelebration";
import Button from "@/components/ui/Button";
import Input, { inputStyles } from "@/components/ui/Input";

type Exercise = { id: number; name: string };

type LogFormsProps = {
  activeTab: "lift" | "bodyweight";
  exercises: Exercise[];
  defaultVisibility: "private" | "followers";
  hideAbsoluteKg: boolean;
  today: string;
};

const inputClass = inputStyles.replace("bg-bg", "bg-surface");

const initialState: LogActionState = { ok: false };

function ErrorMessage({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">
      {error}
    </p>
  );
}

export default function LogForms({ activeTab, exercises, defaultVisibility, today }: LogFormsProps) {
  const [liftState, liftAction, liftPending] = useActionState(createLiftLog, initialState);
  const [bodyState, bodyAction, bodyPending] = useActionState(upsertBodyLog, initialState);
  const [selectedExercise, setSelectedExercise] = useState(String(exercises[0]?.id ?? ""));
  const [liftWeight, setLiftWeight] = useState("20");
  const [toast, setToast] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ id: string; exerciseName: string; e1rm?: number } | null>(null);
  const liftFormRef = useRef<HTMLFormElement>(null);
  const bodyFormRef = useRef<HTMLFormElement>(null);
  const handledLiftId = useRef<string | undefined>(undefined);
  const handledBodyId = useRef<string | undefined>(undefined);
  const selectedExerciseRef = useRef(selectedExercise);
  selectedExerciseRef.current = selectedExercise;

  useEffect(() => {
    const savedExercise = window.localStorage.getItem("liftline:last-exercise");
    if (savedExercise && exercises.some((exercise) => String(exercise.id) === savedExercise)) {
      setSelectedExercise(savedExercise);
    }
  }, [exercises]);

  useEffect(() => {
    if (!liftState.ok || !liftState.submitId || handledLiftId.current === liftState.submitId) return;
    handledLiftId.current = liftState.submitId;
    liftFormRef.current?.reset();
    setLiftWeight("20");
    setSelectedExercise((current) => current || String(exercises[0]?.id ?? ""));
    if (liftState.isPR) {
      // Capture the exercise that produced the PR now, before the selector can change.
      const exerciseName = exercises.find((exercise) => String(exercise.id) === selectedExerciseRef.current)?.name ?? "Lift";
      setCelebration({ id: liftState.submitId, exerciseName, e1rm: liftState.e1rm });
    } else {
      setToast("Lift logged.");
    }
  }, [exercises, liftState]);

  useEffect(() => {
    if (!celebration) return;
    const timeout = window.setTimeout(() => setCelebration(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [celebration]);

  useEffect(() => {
    if (!bodyState.ok || !bodyState.submitId || handledBodyId.current === bodyState.submitId) return;
    handledBodyId.current = bodyState.submitId;
    bodyFormRef.current?.reset();
    setToast("Bodyweight saved.");
  }, [bodyState]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const updateExercise = (value: string) => {
    setSelectedExercise(value);
    window.localStorage.setItem("liftline:last-exercise", value);
  };

  const adjustWeight = (delta: number) => {
    const current = Number(liftWeight) || 0;
    setLiftWeight(String(Math.min(600, Math.max(0, Math.round((current + delta) * 10) / 10))));
  };

  return (
    <>
      {toast && <div className="fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px] rounded-xl border border-accent bg-surface px-4 py-4 text-sm font-semibold text-accent " role="status">{toast}</div>}
      {celebration && (
        <div className="pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px]">
          <PRCelebration celebrationId={celebration.id} exerciseName={celebration.exerciseName} e1rm={celebration.e1rm} />
        </div>
      )}
      <div className="flex rounded-xl bg-surface p-1" role="tablist" aria-label="Log type">
        <Link
          className={`flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition ${activeTab === "lift" ? "bg-accent text-bg" : "text-secondary hover:text-primary"}`}
          href="/log?tab=lift"
          role="tab"
          aria-selected={activeTab === "lift"}
        >
          Lift
        </Link>
        <Link
          className={`flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition ${activeTab === "bodyweight" ? "bg-accent text-bg" : "text-secondary hover:text-primary"}`}
          href="/log?tab=bodyweight"
          role="tab"
          aria-selected={activeTab === "bodyweight"}
        >
          Bodyweight
        </Link>
      </div>

      {activeTab === "lift" ? (
        <form ref={liftFormRef} action={liftAction} className="mt-6 space-y-6">
          <label className="block text-sm font-medium text-primary">
            Exercise
            <select className={inputClass} name="exercise_id" value={selectedExercise} onChange={(event) => updateExercise(event.target.value)} required>
              <option value="" disabled>
                Choose an exercise
              </option>
              {exercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-primary">
            Date
            <Input className="bg-surface" name="performed_on" type="date" defaultValue={today} required />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-primary">
              Sets
              <Input className="bg-surface" name="sets" type="number" inputMode="numeric" min="1" max="20" step="1" defaultValue="3" required />
            </label>
            <label className="block text-sm font-medium text-primary">
              Reps
              <Input className="bg-surface" name="reps" type="number" inputMode="numeric" min="1" max="50" step="1" defaultValue="5" required />
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-primary" htmlFor="lift-weight">
              Weight (kg)
            </label>
            <div className="mt-2 flex items-center gap-2">
              <Button className="min-w-11 px-0 text-xl" variant="secondary" type="button" onClick={() => adjustWeight(-2.5)} aria-label="Decrease weight by 2.5 kilograms">
                −
              </Button>
              <Input id="lift-weight" className="mt-0 bg-surface text-center" name="weight_kg" type="number" inputMode="decimal" min="0" max="600" step="0.5" value={liftWeight} onChange={(event) => setLiftWeight(event.target.value)} required />
              <Button className="min-w-11 px-0 text-xl" variant="secondary" type="button" onClick={() => adjustWeight(2.5)} aria-label="Increase weight by 2.5 kilograms">
                +
              </Button>
            </div>
          </div>

          <label className="block text-sm font-medium text-primary">
            Note <span className="font-normal text-muted">(optional)</span>
            <Input className="bg-surface" name="note" placeholder="How did it feel?" />
          </label>

          <label className="block text-sm font-medium text-primary">
            Caption <span className="font-normal text-muted">(optional)</span>
            <textarea className={`${inputClass} min-h-20 py-4`} name="caption" rows={2} placeholder="Share context with your followers" />
          </label>

          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={liftState.error} />
          <Button className="min-h-12 w-full" type="submit" disabled={liftPending || exercises.length === 0}>
            {liftPending ? "Saving…" : "Log lift"}
          </Button>
        </form>
      ) : (
        <form ref={bodyFormRef} action={bodyAction} className="mt-6 space-y-6">
          <label className="block text-sm font-medium text-primary">
            Date
            <Input className="bg-surface" name="logged_on" type="date" defaultValue={today} required />
          </label>

          <label className="block text-sm font-medium text-primary">
            Bodyweight (kg)
            <Input className="bg-surface" name="weight_kg" type="number" inputMode="decimal" min="30" max="300" step="0.1" placeholder="80.0" required />
          </label>

          <label className="block text-sm font-medium text-primary">
            Caption <span className="font-normal text-muted">(optional)</span>
            <textarea className={`${inputClass} min-h-20 py-4`} name="caption" rows={2} placeholder="Share context with your followers" />
          </label>

          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={bodyState.error} />
          <Button className="min-h-12 w-full" type="submit" disabled={bodyPending}>
            {bodyPending ? "Saving…" : "Log bodyweight"}
          </Button>
          {bodyState.ok && <p className="text-center text-sm text-secondary" role="status">Bodyweight saved.</p>}
        </form>
      )}
    </>
  );
}

function VisibilityToggle({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-4 rounded-xl border border-border bg-surface px-4 py-4">
      <input className="mt-1 h-4 w-4 accent-accent" type="checkbox" name="visibility" value="followers" defaultChecked={defaultChecked} />
      <span>
        <span className="block text-sm font-medium text-primary">Share with followers</span>
        <span className="block text-xs text-muted">Leave off to keep this entry private.</span>
      </span>
      <input type="hidden" name="visibility" value="private" />
    </label>
  );
}
