"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { createLiftLog, upsertBodyLog, type LogActionState } from "@/app/(app)/log/actions";
import PRCelebration from "@/components/log/PRCelebration";

type Exercise = { id: number; name: string };

type LogFormsProps = {
  activeTab: "lift" | "bodyweight";
  exercises: Exercise[];
  defaultVisibility: "private" | "followers";
  hideAbsoluteKg: boolean;
  today: string;
};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30";

const initialState: LogActionState = { ok: false };

function ErrorMessage({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">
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
      {toast && <div className="fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px] rounded-xl border border-lime-400/40 bg-zinc-900 px-4 py-3 text-sm font-semibold text-lime-300 shadow-2xl" role="status">{toast}</div>}
      {celebration && (
        <div className="pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto max-w-[448px]">
          <PRCelebration celebrationId={celebration.id} exerciseName={celebration.exerciseName} e1rm={celebration.e1rm} />
        </div>
      )}
      <div className="flex rounded-xl bg-zinc-900 p-1" role="tablist" aria-label="Log type">
        <Link
          className={`flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition ${activeTab === "lift" ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
          href="/log?tab=lift"
          role="tab"
          aria-selected={activeTab === "lift"}
        >
          Lift
        </Link>
        <Link
          className={`flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition ${activeTab === "bodyweight" ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
          href="/log?tab=bodyweight"
          role="tab"
          aria-selected={activeTab === "bodyweight"}
        >
          Bodyweight
        </Link>
      </div>

      {activeTab === "lift" ? (
        <form ref={liftFormRef} action={liftAction} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-zinc-200">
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

          <label className="block text-sm font-medium text-zinc-200">
            Date
            <input className={inputClass} name="performed_on" type="date" defaultValue={today} required />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-zinc-200">
              Sets
              <input className={inputClass} name="sets" type="number" inputMode="numeric" min="1" max="20" step="1" defaultValue="3" required />
            </label>
            <label className="block text-sm font-medium text-zinc-200">
              Reps
              <input className={inputClass} name="reps" type="number" inputMode="numeric" min="1" max="50" step="1" defaultValue="5" required />
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-200" htmlFor="lift-weight">
              Weight (kg)
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button className="min-h-11 min-w-11 rounded-xl border border-zinc-700 text-xl text-zinc-200 hover:border-lime-400" type="button" onClick={() => adjustWeight(-2.5)} aria-label="Decrease weight by 2.5 kilograms">
                −
              </button>
              <input id="lift-weight" className={`${inputClass} mt-0 text-center`} name="weight_kg" type="number" inputMode="decimal" min="0" max="600" step="0.5" value={liftWeight} onChange={(event) => setLiftWeight(event.target.value)} required />
              <button className="min-h-11 min-w-11 rounded-xl border border-zinc-700 text-xl text-zinc-200 hover:border-lime-400" type="button" onClick={() => adjustWeight(2.5)} aria-label="Increase weight by 2.5 kilograms">
                +
              </button>
            </div>
          </div>

          <label className="block text-sm font-medium text-zinc-200">
            Note <span className="font-normal text-zinc-500">(optional)</span>
            <input className={inputClass} name="note" placeholder="How did it feel?" />
          </label>

          <label className="block text-sm font-medium text-zinc-200">
            Caption <span className="font-normal text-zinc-500">(optional)</span>
            <textarea className={`${inputClass} min-h-20 py-3`} name="caption" rows={2} placeholder="Share context with your followers" />
          </label>

          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={liftState.error} />
          <button className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={liftPending || exercises.length === 0}>
            {liftPending ? "Saving…" : "Log lift"}
          </button>
        </form>
      ) : (
        <form ref={bodyFormRef} action={bodyAction} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-zinc-200">
            Date
            <input className={inputClass} name="logged_on" type="date" defaultValue={today} required />
          </label>

          <label className="block text-sm font-medium text-zinc-200">
            Bodyweight (kg)
            <input className={inputClass} name="weight_kg" type="number" inputMode="decimal" min="30" max="300" step="0.1" placeholder="80.0" required />
          </label>

          <label className="block text-sm font-medium text-zinc-200">
            Caption <span className="font-normal text-zinc-500">(optional)</span>
            <textarea className={`${inputClass} min-h-20 py-3`} name="caption" rows={2} placeholder="Share context with your followers" />
          </label>

          <VisibilityToggle defaultChecked={defaultVisibility === "followers"} />
          <ErrorMessage error={bodyState.error} />
          <button className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={bodyPending}>
            {bodyPending ? "Saving…" : "Log bodyweight"}
          </button>
          {bodyState.ok && <p className="text-center text-sm text-lime-300" role="status">Bodyweight saved.</p>}
        </form>
      )}
    </>
  );
}

function VisibilityToggle({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3">
      <input className="mt-1 h-4 w-4 accent-lime-400" type="checkbox" name="visibility" value="followers" defaultChecked={defaultChecked} />
      <span>
        <span className="block text-sm font-medium text-zinc-100">Share with followers</span>
        <span className="block text-xs text-zinc-500">Leave off to keep this entry private.</span>
      </span>
      <input type="hidden" name="visibility" value="private" />
    </label>
  );
}
