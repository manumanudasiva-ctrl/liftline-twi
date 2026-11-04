"use client";

import { useActionState } from "react";
import { saveProfile, type ProfileFormState } from "@/app/(app)/settings/actions";

export type ProfileFormValues = {
  username: string;
  display_name: string;
  bio: string;
  goal_type: "strength" | "hypertrophy" | "fat_loss" | "recomp" | "general";
  goal_text: string;
  target_bodyweight_kg: number | null;
  target_date: string | null;
  default_visibility: "private" | "followers";
  hide_absolute_kg: boolean;
};

type ProfileFormProps = {
  initialValues: ProfileFormValues;
  mode: "onboarding" | "settings";
};

const initialState: ProfileFormState = {};

const inputClass =
  "mt-2 min-h-11 w-full rounded-xl border border-border bg-bg px-4 text-base text-primary outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent";

export default function ProfileForm({ initialValues, mode }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(saveProfile, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />

      <section aria-labelledby="identity-heading" className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">01</p>
          <h2 id="identity-heading" className="mt-1 text-xl font-semibold text-primary">
            Your identity
          </h2>
          <p className="mt-1 text-sm text-secondary">Choose how people will find and recognise you.</p>
        </div>

        <label className="block text-sm font-medium text-primary">
          Username
          <input
            className={inputClass}
            name="username"
            defaultValue={initialValues.username}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={state.field === "username"}
            aria-describedby={state.field === "username" ? "username-error" : undefined}
            required
          />
          <span className="mt-1 block text-xs text-muted">3–20 lowercase letters, numbers, or underscores.</span>
          {state.field === "username" && (
            <span id="username-error" className="mt-1 block text-sm text-warning" role="alert">
              {state.error}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-primary">
          Display name
          <input className={inputClass} name="display_name" defaultValue={initialValues.display_name} required />
        </label>

        <label className="block text-sm font-medium text-primary">
          Bio <span className="font-normal text-muted">(optional)</span>
          <textarea className={`${inputClass} min-h-24 py-4`} name="bio" defaultValue={initialValues.bio} rows={3} />
        </label>
      </section>

      <section aria-labelledby="goal-heading" className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">02</p>
          <h2 id="goal-heading" className="mt-1 text-xl font-semibold text-primary">
            Your goal
          </h2>
          <p className="mt-1 text-sm text-secondary">A specific target makes progress easier to see.</p>
        </div>

        <label className="block text-sm font-medium text-primary">
          Goal type
          <select className={inputClass} name="goal_type" defaultValue={initialValues.goal_type}>
            <option value="strength">Strength</option>
            <option value="hypertrophy">Hypertrophy</option>
            <option value="fat_loss">Fat loss</option>
            <option value="recomp">Recomp</option>
            <option value="general">General</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-primary">
          Goal
          <input
            className={inputClass}
            name="goal_text"
            defaultValue={initialValues.goal_text}
            placeholder="e.g. Bench 100 kg by June"
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium text-primary">
            Target bodyweight
            <div className="relative mt-2">
              <input
                className={`${inputClass} mt-0 pr-12`}
                name="target_bodyweight_kg"
                type="number"
                inputMode="decimal"
                min="30"
                max="300"
                step="0.1"
                defaultValue={initialValues.target_bodyweight_kg ?? ""}
              />
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted">kg</span>
            </div>
          </label>

          <label className="block text-sm font-medium text-primary">
            Target date
            <input className={inputClass} name="target_date" type="date" defaultValue={initialValues.target_date ?? ""} />
          </label>
        </div>
      </section>

      <section aria-labelledby="privacy-heading" className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">03</p>
          <h2 id="privacy-heading" className="mt-1 text-xl font-semibold text-primary">
            Your privacy
          </h2>
          <p className="mt-1 text-sm text-secondary">You can change these choices whenever you want.</p>
        </div>

        <fieldset className="space-y-4">
          <legend className="text-sm font-medium text-primary">Who can see your progress?</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-4 rounded-xl border border-border bg-bg px-4 py-2 transition has-[:checked]:border-accent has-[:checked]:bg-surface-2">
            <input
              className="h-4 w-4 accent-accent"
              type="radio"
              name="default_visibility"
              value="private"
              defaultChecked={initialValues.default_visibility === "private"}
            />
            <span>
              <span className="block text-sm font-medium text-primary">Private (only you)</span>
              <span className="block text-xs text-muted">Your default privacy setting.</span>
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-4 rounded-xl border border-border bg-bg px-4 py-2 transition has-[:checked]:border-accent has-[:checked]:bg-surface-2">
            <input
              className="h-4 w-4 accent-accent"
              type="radio"
              name="default_visibility"
              value="followers"
              defaultChecked={initialValues.default_visibility === "followers"}
            />
            <span>
              <span className="block text-sm font-medium text-primary">Share with approved followers</span>
              <span className="block text-xs text-muted">Followers you approve see your charts, PRs and shared posts.</span>
            </span>
          </label>
        </fieldset>

        <label className="group flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-bg px-4 py-4 transition has-[:checked]:border-accent has-[:checked]:bg-surface-2">
          <input
            className="peer sr-only"
            type="checkbox"
            name="hide_absolute_kg"
            defaultChecked={initialValues.hide_absolute_kg}
          />
          <span>
            <span className="block text-sm font-medium text-primary">Hide absolute kg from others</span>
            <span className="block text-xs text-muted">Others see % progress and ×bodyweight instead.</span>
          </span>
          <span className="relative h-6 w-11 shrink-0 rounded-full bg-border transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent" aria-hidden="true">
            <span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-primary transition-transform group-has-[:checked]:translate-x-5 group-has-[:checked]:bg-bg" />
          </span>
        </label>
      </section>

      {state.error && state.field !== "username" && (
        <p className="rounded-xl border border-warning bg-surface-2 px-4 py-4 text-sm text-warning" role="alert">
          {state.error}
        </p>
      )}

      <button
        className="min-h-12 w-full rounded-xl bg-accent px-4 font-semibold text-bg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        type="submit"
        disabled={isPending}
      >
        {isPending ? "Saving…" : mode === "onboarding" ? "Save and view profile" : "Save changes"}
      </button>
    </form>
  );
}
