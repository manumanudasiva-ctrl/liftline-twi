"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  createPlan,
  createPlanItem,
  deletePlan,
  deletePlanItem,
  reorderPlanItem,
  saveRestDays,
  setPlanItemCheck,
  updatePlan,
  updatePlanItem,
  type PlanActionState,
} from "@/app/(app)/plan/actions";
import Button from "@/components/ui/Button";
import Input, { inputStyles } from "@/components/ui/Input";
import { getCategoryDetails, logCategories, type LogCategory } from "@/lib/log-categories";
import { weekdayOptions } from "@/lib/plans";

export type PlannerExercise = { id: number; name: string };
export type PlannerItem = {
  id: string;
  plan_id: string;
  category: LogCategory;
  exercise_id: number | null;
  activity_name: string | null;
  target_sets: number | null;
  target_reps: number | null;
  target_weight_kg: number | null;
  target_minutes: number | null;
  target_distance_km: number | null;
};

const initialState: PlanActionState = { ok: false };
const selectStyles = inputStyles.replace("bg-bg", "bg-surface");

function ActionMessage({ state }: { state: PlanActionState }) {
  if (state.error) return <p className="rounded-xl border border-warning bg-surface-2 px-4 py-3 text-sm text-warning" role="alert">{state.error}</p>;
  if (state.ok) return <p className="text-sm text-accent" role="status">Saved.</p>;
  return null;
}

function WeekdayPicker({ defaultValue = [] }: { defaultValue?: number[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-primary">Days <span className="font-normal text-muted">(leave blank for every day)</span></legend>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {weekdayOptions.map((day) => (
          <label className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-sm font-medium text-secondary has-[:checked]:border-accent has-[:checked]:bg-surface-2 has-[:checked]:text-accent" key={day.value} title={day.label}>
            <input className="sr-only" type="checkbox" name="weekdays" value={day.value} defaultChecked={defaultValue.includes(day.value)} />
            <span aria-hidden="true">{day.short}</span>
            <span className="sr-only">{day.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RestDayPickerForm({ defaultValue = [], effectiveFrom }: { defaultValue?: number[]; effectiveFrom: string }) {
  const [state, action, pending] = useActionState(saveRestDays, initialState);
  const [selected, setSelected] = useState(defaultValue);

  return (
    <form action={action} className="mt-4 border-t border-border pt-4">
      <fieldset aria-describedby="rest-day-note">
        <legend className="flex w-full items-center justify-between gap-3 text-sm font-semibold text-primary">Planned rest days <span className="text-xs font-normal tabular-nums text-muted">{selected.length}/3</span></legend>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {weekdayOptions.map((day) => {
            const checked = selected.includes(day.value);
            return (
              <label className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 text-sm font-medium text-secondary has-[:checked]:border-calisthenics/60 has-[:checked]:bg-calisthenics/10 has-[:checked]:text-calisthenics has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40" key={day.value} title={day.label}>
                <input
                  className="sr-only"
                  type="checkbox"
                  name="rest_days"
                  value={day.value}
                  checked={checked}
                  disabled={!checked && selected.length >= 3}
                  onChange={(event) => setSelected((current) => event.target.checked
                    ? [...current, day.value]
                    : current.filter((value) => value !== day.value))}
                />
                <span aria-hidden="true">{day.short}</span>
                <span className="sr-only">{day.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-3 text-xs leading-5 text-muted" id="rest-day-note">Changes start tomorrow, {effectiveFrom}. Past streak days never change.</p>
      <div className="mt-3 flex items-center gap-3">
        <Button size="sm" type="submit" disabled={pending}>{pending ? "Saving…" : "Save rest days"}</Button>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function CreatePlanForm() {
  const [state, action, pending] = useActionState(createPlan, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const handledId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (state.ok && state.submitId && handledId.current !== state.submitId) {
      handledId.current = state.submitId;
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      <label className="block text-sm font-medium text-primary">Template name<Input className="bg-surface" name="name" maxLength={80} placeholder="Upper body" required /></label>
      <WeekdayPicker />
      <ActionMessage state={state} />
      <Button className="w-full" type="submit" disabled={pending}>{pending ? "Creating…" : "Create template"}</Button>
    </form>
  );
}

export function EditPlanForm({ plan }: { plan: { id: string; name: string; weekdays: number[] } }) {
  const [state, action, pending] = useActionState(updatePlan, initialState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="plan_id" value={plan.id} />
      <label className="block text-sm font-medium text-primary">Template name<Input className="bg-surface" name="name" maxLength={80} defaultValue={plan.name} required /></label>
      <WeekdayPicker defaultValue={plan.weekdays} />
      <ActionMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save template"}</Button>
    </form>
  );
}

type ItemFormProps = { exercises: PlannerExercise[]; item?: PlannerItem };

function ItemFields({ exercises, item }: ItemFormProps) {
  const [category, setCategory] = useState<LogCategory>(item?.category ?? "weightlifting");
  const strength = category === "weightlifting" || category === "calisthenics";
  return (
    <>
      <label className="block text-sm font-medium text-primary">Category
        <select className={selectStyles} name="category" value={category} onChange={(event) => setCategory(event.target.value as LogCategory)}>
          {logCategories.map((value) => <option value={value} key={value}>{getCategoryDetails(value).label}</option>)}
        </select>
      </label>
      {strength ? (
        <label className="block text-sm font-medium text-primary">Exercise
          <select className={selectStyles} name="exercise_id" defaultValue={item?.exercise_id ?? ""} required>
            <option value="" disabled>Choose an exercise</option>
            {exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.name}</option>)}
          </select>
        </label>
      ) : (
        <label className="block text-sm font-medium text-primary">Activity<Input className="bg-surface" name="activity_name" maxLength={80} defaultValue={item?.activity_name ?? ""} placeholder={category === "cardio" ? "Easy run" : "Hip mobility"} required /></label>
      )}
      {strength ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-primary">Sets <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="target_sets" type="number" inputMode="numeric" min="1" max="20" defaultValue={item?.target_sets ?? ""} /></label>
            <label className="block text-sm font-medium text-primary">Reps <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="target_reps" type="number" inputMode="numeric" min="1" max="50" defaultValue={item?.target_reps ?? ""} /></label>
          </div>
          <label className="block text-sm font-medium text-primary">{category === "calisthenics" ? "Added weight" : "Weight"} (kg) <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="target_weight_kg" type="number" inputMode="decimal" min="0" max="600" step="0.5" defaultValue={item?.target_weight_kg ?? ""} /></label>
        </>
      ) : (
        <>
          <label className="block text-sm font-medium text-primary">Minutes <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="target_minutes" type="number" inputMode="numeric" min="1" max="1440" defaultValue={item?.target_minutes ?? ""} /></label>
          {category === "cardio" && <label className="block text-sm font-medium text-primary">Distance (km) <span className="font-normal text-muted">(optional)</span><Input className="bg-surface" name="target_distance_km" type="number" inputMode="decimal" min="0.01" max="1000" step="0.01" defaultValue={item?.target_distance_km ?? ""} /></label>}
        </>
      )}
    </>
  );
}

export function AddPlanItemForm({ planId, exercises }: { planId: string; exercises: PlannerExercise[] }) {
  const [state, action, pending] = useActionState(createPlanItem, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const handledId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (state.ok && state.submitId && handledId.current !== state.submitId) {
      handledId.current = state.submitId;
      formRef.current?.reset();
    }
  }, [state]);
  return (
    <form ref={formRef} action={action} className="space-y-4">
      <input type="hidden" name="plan_id" value={planId} />
      <ItemFields exercises={exercises} />
      <ActionMessage state={state} />
      <Button className="w-full" type="submit" disabled={pending}>{pending ? "Adding…" : "Add item"}</Button>
    </form>
  );
}

export function EditPlanItemForm({ item, exercises }: { item: PlannerItem; exercises: PlannerExercise[] }) {
  const [state, action, pending] = useActionState(updatePlanItem, initialState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="item_id" value={item.id} />
      <ItemFields item={item} exercises={exercises} />
      <ActionMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save item"}</Button>
    </form>
  );
}

export function DeletePlanForm({ planId }: { planId: string }) {
  const [state, action, pending] = useActionState(deletePlan, initialState);
  return (
    <form action={action} onSubmit={(event) => { if (!window.confirm("Delete this template and its checklist history?")) event.preventDefault(); }}>
      <input type="hidden" name="plan_id" value={planId} />
      <Button variant="danger" size="sm" type="submit" disabled={pending}>{pending ? "Deleting…" : "Delete template"}</Button>
      <ActionMessage state={state} />
    </form>
  );
}

export function DeletePlanItemForm({ itemId }: { itemId: string }) {
  const [state, action, pending] = useActionState(deletePlanItem, initialState);
  return (
    <form action={action} onSubmit={(event) => { if (!window.confirm("Delete this item?")) event.preventDefault(); }}>
      <input type="hidden" name="item_id" value={itemId} />
      <Button variant="ghost" size="sm" className="text-danger" type="submit" disabled={pending}>{pending ? "Deleting…" : "Delete"}</Button>
      {state.error && <span className="sr-only" role="alert">{state.error}</span>}
    </form>
  );
}

export function ReorderPlanItemForm({ itemId, direction, disabled }: { itemId: string; direction: "up" | "down"; disabled: boolean }) {
  const [state, action, pending] = useActionState(reorderPlanItem, initialState);
  const label = direction === "up" ? "Move up" : "Move down";
  return (
    <form action={action}>
      <input type="hidden" name="item_id" value={itemId} />
      <input type="hidden" name="direction" value={direction} />
      <Button variant="secondary" size="sm" className="w-10 px-0" type="submit" disabled={disabled || pending} aria-label={label}>{direction === "up" ? "↑" : "↓"}</Button>
      {state.error && <span className="sr-only" role="alert">{state.error}</span>}
    </form>
  );
}

export function PlanItemCheckbox({ itemId, initialChecked }: { itemId: string; initialChecked: boolean }) {
  const [state, action, pending] = useActionState(setPlanItemCheck, initialState);
  const [checked, setChecked] = useState(initialChecked);
  const formRef = useRef<HTMLFormElement>(null);
  const completedRef = useRef<HTMLInputElement>(null);
  useEffect(() => setChecked(initialChecked), [initialChecked]);
  useEffect(() => {
    if (state.error) setChecked(initialChecked);
  }, [initialChecked, state.error]);
  return (
    <form ref={formRef} action={action} className="shrink-0">
      <input type="hidden" name="item_id" value={itemId} />
      <input ref={completedRef} type="hidden" name="completed" value={checked ? "true" : "false"} />
      <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center" aria-label={checked ? "Mark incomplete" : "Mark complete"}>
        <input
          className="h-6 w-6 rounded border-border accent-accent"
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(event) => {
            const nextChecked = event.target.checked;
            setChecked(nextChecked);
            if (completedRef.current) completedRef.current.value = nextChecked ? "true" : "false";
            window.setTimeout(() => formRef.current?.requestSubmit(), 0);
          }}
        />
      </label>
      {state.error && <span className="sr-only" role="alert">{state.error}</span>}
    </form>
  );
}
