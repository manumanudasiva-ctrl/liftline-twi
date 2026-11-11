"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { createTrainingLog, upsertBodyLog, type LogActionState } from "@/app/(app)/log/actions";
import PRCelebration from "@/components/log/PRCelebration";
import Button from "@/components/ui/Button";
import Input, { inputStyles } from "@/components/ui/Input";
import { categoryTabStyles, segmentedControlStyles } from "@/components/ui/SegmentedControl";
import { getCategoryDetails, logCategories, type LogCategory } from "@/lib/log-categories";

type Exercise = { id: number; name: string };
type LogPrefill = { exerciseId?: string; activityName?: string; sets?: string; reps?: string; weightKg?: string; durationMinutes?: string; distanceKm?: string };
type LogFormsProps = { activeCategory: LogCategory; showBodyweight: boolean; exercises: Exercise[]; defaultVisibility: "private" | "followers"; today: string; prefill?: LogPrefill };
const inputClass = inputStyles.replace("bg-bg", "bg-surface");
const initialState: LogActionState = { ok: false };

function ErrorMessage({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">{error}</p>;
}

export default function LogForms({ activeCategory, showBodyweight, exercises, defaultVisibility, today, prefill = {} }: LogFormsProps) {
  const [trainingState, trainingAction, trainingPending] = useActionState(createTrainingLog, initialState);
  const [bodyState, bodyAction, bodyPending] = useActionState(upsertBodyLog, initialState);
  const [selectedExercise, setSelectedExercise] = useState(prefill.exerciseId ?? String(exercises[0]?.id ?? ""));
  const [liftWeight, setLiftWeight] = useState(prefill.weightKg ?? "20");
  const [toast, setToast] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ id: string; exerciseName: string; e1rm?: number } | null>(null);
  const trainingFormRef = useRef<HTMLFormElement>(null);
  const bodyFormRef = useRef<HTMLFormElement>(null);
  const handledTrainingId = useRef<string | undefined>(undefined);
  const handledBodyId = useRef<string | undefined>(undefined);
  const selectedExerciseRef = useRef(selectedExercise);
  selectedExerciseRef.current = selectedExercise;

  useEffect(() => {
    if (prefill.exerciseId) return;
    const savedExercise = window.localStorage.getItem("liftline:last-exercise");
    if (savedExercise && exercises.some((exercise) => String(exercise.id) === savedExercise)) setSelectedExercise(savedExercise);
  }, [exercises, prefill.exerciseId]);

  useEffect(() => {
    if (!trainingState.ok || !trainingState.submitId || handledTrainingId.current === trainingState.submitId) return;
    handledTrainingId.current = trainingState.submitId;
    trainingFormRef.current?.reset();
    setLiftWeight("20");
    if (trainingState.isPR) {
      const exerciseName = exercises.find((exercise) => String(exercise.id) === selectedExerciseRef.current)?.name ?? "Lift";
      setCelebration({ id: trainingState.submitId, exerciseName, e1rm: trainingState.e1rm });
    } else {
      setToast(`${getCategoryDetails(activeCategory).label} logged.`);
    }
  }, [activeCategory, exercises, trainingState]);

  useEffect(() => {
    if (!bodyState.ok || !bodyState.submitId || handledBodyId.current === bodyState.submitId) return;
    handledBodyId.current = bodyState.submitId;
    bodyFormRef.current?.reset();
    setToast("Bodyweight saved.");
  }, [bodyState]);

  useEffect(() => {
    if (!celebration) return;
    const timeout = window.setTimeout(() => setCelebration(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [celebration]);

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

  const categoryDetails = getCategoryDetails(activeCategory);

  return (
    <>
      {toast && <div className="fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px] rounded-xl border border-accent bg-surface px-4 py-4 text-sm font-semibold text-accent" role="status">{toast}</div>}
      {celebration && <div className="pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px]"><PRCelebration celebrationId={celebration.id} exerciseName={celebration.exerciseName} e1rm={celebration.e1rm} /></div>}

      <div className={segmentedControlStyles} role="tablist" aria-label="Training category">
        {logCategories.map((category) => {
          const details = getCategoryDetails(category);
          const selected = !showBodyweight && activeCategory === category;
          return <Link className={categoryTabStyles(selected, details.activeTabClassName)} href={`/log?category=${category}`} role="tab" aria-selected={selected} key={category}>{details.tabLabel}</Link>;
        })}
      </div>
      <div className="mt-2 flex justify-end"><Link className={`inline-flex min-h-11 items-center px-2 text-sm font-medium ${showBodyweight ? "text-primary" : "text-muted hover:text-primary"}`} href="/log?tab=bodyweight">Bodyweight</Link></div>

      {showBodyweight ? (
        <form ref={bodyFormRef} action={bodyAction} className="mt-4 space-y-6">
          <label className="block text-sm font-medium text-primary">Date<Input className="bg-surface" name="logged_on" type="date" defaultValue={today} required /></label>
          <label className="block text-sm font-medium text-primary">Bodyweight (kg)<Input className="bg-surface" name="weight_kg" type="number" inputMode="decimal" min="30" max="300" step="0.1" placeholder="80.0" required /></label>
          <label className="block text-sm font-medium text-primary">Caption <span className="font-normal text-muted">(optional)</span><textarea className={`${inputClass} min-h-20 py-4`} name="caption" rows={2} /></label>
          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={bodyState.error} />
          <Button className="w-full" size="lg" type="submit" disabled={bodyPending}>{bodyPending ? "Saving…" : "Log bodyweight"}</Button>
        </form>
      ) : (
        <form ref={trainingFormRef} action={trainingAction} className="mt-4 space-y-6">
          <input type="hidden" name="category" value={activeCategory} />
          {activeCategory === "weightlifting" && <><label className="block text-sm font-medium text-primary">Exercise<select className={inputClass} name="exercise_id" value={selectedExercise} onChange={(event) => updateExercise(event.target.value)} required><option value="" disabled>Choose an exercise</option>{exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select></label><SetsAndReps sets={prefill.sets} reps={prefill.reps} /><div><label className="block text-sm font-medium text-primary" htmlFor="lift-weight">Weight (kg)</label><div className="mt-2 flex items-center gap-2"><Button className="min-w-11 px-0 text-xl" variant="secondary" onClick={() => adjustWeight(-2.5)} aria-label="Decrease weight by 2.5 kilograms">−</Button><Input id="lift-weight" className="mt-0 bg-surface text-center" name="weight_kg" type="number" inputMode="decimal" min="0" max="600" step="0.5" value={liftWeight} onChange={(event) => setLiftWeight(event.target.value)} required /><Button className="min-w-11 px-0 text-xl" variant="secondary" onClick={() => adjustWeight(2.5)} aria-label="Increase weight by 2.5 kilograms">+</Button></div></div></>}
          {activeCategory === "calisthenics" && <><ActivityField label="Exercise" defaultValue={prefill.activityName} /><SetsAndReps sets={prefill.sets} reps={prefill.reps} /><label className="block text-sm font-medium text-primary">Added weight (kg) <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="weight_kg" type="number" inputMode="decimal" min="0" max="600" step="0.5" defaultValue={prefill.weightKg} /></label></>}
          {activeCategory === "cardio" && <><ActivityField label="Activity" defaultValue={prefill.activityName} /><DurationField defaultValue={prefill.durationMinutes} /><label className="block text-sm font-medium text-primary">Distance (km) <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="distance_km" type="number" inputMode="decimal" min="0.01" max="1000" step="0.01" defaultValue={prefill.distanceKm} /></label></>}
          {activeCategory === "mobility" && <><ActivityField label="Exercise" defaultValue={prefill.activityName} /><DurationField defaultValue={prefill.durationMinutes} /></>}
          <label className="block text-sm font-medium text-primary">Date<Input className="bg-surface" name="performed_on" type="date" defaultValue={today} required /></label>
          <label className="block text-sm font-medium text-primary">Note <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="note" /></label>
          <label className="block text-sm font-medium text-primary">Caption <span className="font-normal text-muted">(optional)</span><textarea className={`${inputClass} min-h-20 py-4`} name="caption" rows={2} /></label>
          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={trainingState.error} />
          <Button className={`w-full ${categoryDetails.accentClassName} text-bg hover:brightness-95`} size="lg" type="submit" disabled={trainingPending || (activeCategory === "weightlifting" && exercises.length === 0)}>{trainingPending ? "Saving…" : "Log"}</Button>
        </form>
      )}
    </>
  );
}

function ActivityField({ label, defaultValue }: { label: string; defaultValue?: string }) {
  return <label className="block text-sm font-medium text-primary">{label}<Input className="bg-surface" name="activity_name" maxLength={80} defaultValue={defaultValue} required /></label>;
}

function SetsAndReps({ sets = "3", reps = "5" }: { sets?: string; reps?: string }) {
  return <div className="grid grid-cols-2 gap-4"><label className="block text-sm font-medium text-primary">Sets<Input className="bg-surface" name="sets" type="number" inputMode="numeric" min="1" max="20" step="1" defaultValue={sets} required /></label><label className="block text-sm font-medium text-primary">Reps<Input className="bg-surface" name="reps" type="number" inputMode="numeric" min="1" max="50" step="1" defaultValue={reps} required /></label></div>;
}

function DurationField({ defaultValue }: { defaultValue?: string }) {
  return <label className="block text-sm font-medium text-primary">Minutes<Input className="bg-surface" name="duration_minutes" type="number" inputMode="numeric" min="1" max="1440" step="1" defaultValue={defaultValue} required /></label>;
}

function VisibilityToggle({ defaultChecked }: { defaultChecked: boolean }) {
  return <label className="flex min-h-11 cursor-pointer items-start gap-4 rounded-xl border border-border bg-surface px-4 py-4"><input className="mt-1 h-4 w-4 accent-accent" type="checkbox" name="visibility" value="followers" defaultChecked={defaultChecked} /><span><span className="block text-sm font-medium text-primary">Share with followers</span><span className="block text-xs text-muted">Leave off to keep this entry private.</span></span><input type="hidden" name="visibility" value="private" /></label>;
}
