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
  "mt-2 min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-lime-400 focus:ring-2 focus:ring-lime-400/30";

export default function ProfileForm({ initialValues, mode }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(saveProfile, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />

      <section aria-labelledby="identity-heading" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime-400">01</p>
          <h2 id="identity-heading" className="mt-1 text-xl font-semibold text-zinc-100">
            Your identity
          </h2>
          <p className="mt-1 text-sm text-zinc-400">Choose how people will find and recognise you.</p>
        </div>

        <label className="block text-sm font-medium text-zinc-200">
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
          <span className="mt-1 block text-xs text-zinc-500">3–20 lowercase letters, numbers, or underscores.</span>
          {state.field === "username" && (
            <span id="username-error" className="mt-1 block text-sm text-red-300" role="alert">
              {state.error}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Display name
          <input className={inputClass} name="display_name" defaultValue={initialValues.display_name} required />
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Bio <span className="font-normal text-zinc-500">(optional)</span>
          <textarea className={`${inputClass} min-h-24 py-3`} name="bio" defaultValue={initialValues.bio} rows={3} />
        </label>
      </section>

      <section aria-labelledby="goal-heading" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime-400">02</p>
          <h2 id="goal-heading" className="mt-1 text-xl font-semibold text-zinc-100">
            Your goal
          </h2>
          <p className="mt-1 text-sm text-zinc-400">A specific target makes progress easier to see.</p>
        </div>

        <label className="block text-sm font-medium text-zinc-200">
          Goal type
          <select className={inputClass} name="goal_type" defaultValue={initialValues.goal_type}>
            <option value="strength">Strength</option>
            <option value="hypertrophy">Hypertrophy</option>
            <option value="fat_loss">Fat loss</option>
            <option value="recomp">Recomp</option>
            <option value="general">General</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-200">
          Goal
          <input
            className={inputClass}
            name="goal_text"
            defaultValue={initialValues.goal_text}
            placeholder="e.g. Bench 100 kg by June"
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-zinc-200">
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
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-zinc-500">kg</span>
            </div>
          </label>

          <label className="block text-sm font-medium text-zinc-200">
            Target date
            <input className={inputClass} name="target_date" type="date" defaultValue={initialValues.target_date ?? ""} />
          </label>
        </div>
      </section>

      <section aria-labelledby="privacy-heading" className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime-400">03</p>
          <h2 id="privacy-heading" className="mt-1 text-xl font-semibold text-zinc-100">
            Your privacy
          </h2>
          <p className="mt-1 text-sm text-zinc-400">You can change these choices whenever you want.</p>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-zinc-200">Who can see your progress?</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 transition has-[:checked]:border-lime-400/60 has-[:checked]:bg-lime-400/5">
            <input
              className="h-4 w-4 accent-lime-400"
              type="radio"
              name="default_visibility"
              value="private"
              defaultChecked={initialValues.default_visibility === "private"}
            />
            <span>
              <span className="block text-sm font-medium text-zinc-100">Private (only you)</span>
              <span className="block text-xs text-zinc-500">Your default privacy setting.</span>
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 transition has-[:checked]:border-lime-400/60 has-[:checked]:bg-lime-400/5">
            <input
              className="h-4 w-4 accent-lime-400"
              type="radio"
              name="default_visibility"
              value="followers"
              defaultChecked={initialValues.default_visibility === "followers"}
            />
            <span>
              <span className="block text-sm font-medium text-zinc-100">Share with approved followers</span>
              <span className="block text-xs text-zinc-500">Followers you approve see your charts, PRs and shared posts.</span>
            </span>
          </label>
        </fieldset>

        <label className="group flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 transition has-[:checked]:border-lime-400/60 has-[:checked]:bg-lime-400/5">
          <input
            className="peer sr-only"
            type="checkbox"
            name="hide_absolute_kg"
            defaultChecked={initialValues.hide_absolute_kg}
          />
          <span>
            <span className="block text-sm font-medium text-zinc-100">Hide absolute kg from others</span>
            <span className="block text-xs text-zinc-500">Others see % progress and ×bodyweight instead.</span>
          </span>
          <span className="relative h-6 w-11 shrink-0 rounded-full bg-zinc-700 transition peer-checked:bg-lime-400 peer-focus-visible:ring-2 peer-focus-visible:ring-lime-400/50" aria-hidden="true">
            <span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-zinc-300 transition-transform group-has-[:checked]:translate-x-5 group-has-[:checked]:bg-zinc-950" />
          </span>
        </label>
      </section>

      {state.error && state.field !== "username" && (
        <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-3 text-sm text-red-200" role="alert">
          {state.error}
        </p>
      )}

      <button
        className="min-h-12 w-full rounded-xl bg-lime-400 px-4 font-semibold text-zinc-950 transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
        type="submit"
        disabled={isPending}
      >
        {isPending ? "Saving…" : mode === "onboarding" ? "Save and view profile" : "Save changes"}
      </button>
    </form>
  );
}
