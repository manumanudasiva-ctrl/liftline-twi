import { z } from "zod";

export const feelings = ["great", "ok", "tired"] as const;
export const bodyAreas = ["neck", "shoulder", "elbow", "wrist", "back", "hip", "knee", "ankle"] as const;
export const painLevels = ["mild", "moderate", "sharp"] as const;

export type Feeling = (typeof feelings)[number];
export type BodyArea = (typeof bodyAreas)[number];
export type PainLevel = (typeof painLevels)[number];

export type SoreSpot = {
  area: BodyArea;
  level: PainLevel;
};

export type WellnessInput = {
  feeling: Feeling;
  nothingHurts: boolean;
  areas: SoreSpot[];
};

export type WellnessSuggestion = {
  message: string;
  disclaimer: string;
};

export const wellnessDisclaimer = "This is a training suggestion, not a medical diagnosis.";

export const feelingLabels: Record<Feeling, string> = {
  great: "Great",
  ok: "OK",
  tired: "Tired",
};

export const bodyAreaLabels: Record<BodyArea, string> = {
  neck: "Neck",
  shoulder: "Shoulder",
  elbow: "Elbow",
  wrist: "Wrist",
  back: "Back",
  hip: "Hip",
  knee: "Knee",
  ankle: "Ankle",
};

export const painLevelLabels: Record<PainLevel, string> = {
  mild: "Mild",
  moderate: "Moderate",
  sharp: "Sharp",
};

const painRank: Record<PainLevel, number> = {
  mild: 1,
  moderate: 2,
  sharp: 3,
};

const mildTips: Record<BodyArea, string> = {
  neck: "keep the neck neutral",
  shoulder: "avoid overhead pressing",
  elbow: "ease off lockouts",
  wrist: "use a neutral grip",
  back: "brace and skip the heaviest hinges",
  hip: "shorten the range a little",
  knee: "keep the knee bend a little shorter",
  ankle: "reduce impact",
};

const cautionTips: Record<BodyArea, string> = {
  neck: "keep the neck neutral and skip behind-the-neck work",
  shoulder: "avoid overhead pressing",
  elbow: "ease off heavy curls and lockout presses",
  wrist: "use a neutral grip and skip loaded wrist extension",
  back: "avoid heavy hinges and loaded spinal flexion",
  hip: "skip deep loaded squats and hard hip hinges",
  knee: "switch to upper body or mobility",
  ankle: "stay off impact and deep knee bends",
};

const spotSchema = z.object({
  area: z.enum(bodyAreas, { message: "Choose a listed body area." }),
  level: z.enum(painLevels, { message: "Choose mild, moderate, or sharp." }),
}).strict();

export const wellnessInputSchema = z.object({
  feeling: z.enum(feelings, { message: "Choose how you feel: Great, OK, or Tired." }),
  nothingHurts: z.boolean({ message: "Say whether anything hurts." }),
  areas: z.array(spotSchema, { message: "Check the body areas and try again." }).max(8, "List at most 8 body areas."),
}).strict().superRefine((value, ctx) => {
  if (value.nothingHurts && value.areas.length > 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Turn off Nothing hurts before marking an area." });
  }
  if (!value.nothingHurts && value.areas.length === 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose Nothing hurts, or mark the areas that hurt." });
  }
  const names = value.areas.map((spot) => spot.area);
  if (new Set(names).size !== names.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Each body area can only be listed once." });
  }
});

export type WellnessParseResult =
  | { ok: true; data: WellnessInput }
  | { ok: false; error: string };

function failure(error: string): WellnessParseResult {
  return { ok: false, error };
}

export function parseWellnessForm(formData: FormData): WellnessParseResult {
  const nothingHurts = formData.get("nothing_hurts");
  if (nothingHurts !== "true" && nothingHurts !== "false") {
    return failure("Say whether anything hurts.");
  }

  const rawAreas = formData.get("areas");
  if (typeof rawAreas !== "string" || rawAreas.length > 2000) {
    return failure("Check the body areas and try again.");
  }

  let areas: unknown;
  try {
    areas = rawAreas === "" ? [] : JSON.parse(rawAreas);
  } catch {
    return failure("Check the body areas and try again.");
  }

  const parsed = wellnessInputSchema.safeParse({
    feeling: formData.get("feeling"),
    nothingHurts: nothingHurts === "true",
    areas,
  });
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Check the warm-up and try again.");
  }

  return { ok: true, data: parsed.data };
}

function normalizeAreas(areas: SoreSpot[]): SoreSpot[] {
  const levels = new Map<BodyArea, PainLevel>();
  for (const spot of areas) {
    const current = levels.get(spot.area);
    if (!current || painRank[spot.level] > painRank[current]) levels.set(spot.area, spot.level);
  }

  return bodyAreas
    .filter((area) => levels.has(area))
    .map((area) => ({ area, level: levels.get(area) ?? "mild" }));
}

function listAreas(areas: BodyArea[]): string {
  const labels = areas.map((area) => bodyAreaLabels[area].toLowerCase());
  if (labels.length <= 1) return labels[0] ?? "area";
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

function tipFor(spot: SoreSpot): string {
  const tip = spot.level === "mild" ? mildTips[spot.area] : cautionTips[spot.area];
  return `${bodyAreaLabels[spot.area]}: ${tip}.`;
}

function withShorterSession(message: string, feeling: Feeling): string {
  return feeling === "tired" ? `${message} Keep the session shorter.` : message;
}

// Rule-based training suggestion. Reported pain wins over an empty "nothing hurts" flag.
export function suggestWellness(input: WellnessInput): WellnessSuggestion {
  const areas = normalizeAreas(input.areas);
  if (areas.length === 0) {
    return {
      message: input.feeling === "tired" ? "Go as planned, and keep the session shorter." : "Go as planned.",
      disclaimer: wellnessDisclaimer,
    };
  }

  const worst = areas.reduce<PainLevel>((current, spot) => (
    painRank[spot.level] > painRank[current] ? spot.level : current
  ), "mild");
  const tips = areas.map(tipFor).join(" ");
  const lead = worst === "sharp"
    ? `Skip loading the ${listAreas(areas.filter((spot) => spot.level === "sharp").map((spot) => spot.area))} today. Do mobility or rest, and see a professional if it persists.`
    : worst === "moderate"
      ? "Cut the load 30-40%, or switch to a lighter variation or another category."
      : "Reduce the load about 10-20%, add extra warm-up sets, and stop if it gets worse.";

  return {
    message: withShorterSession(`${lead} ${tips}`, input.feeling),
    disclaimer: wellnessDisclaimer,
  };
}

export function suggestionForStoredCheck(row: {
  feeling: string;
  nothing_hurts: boolean;
  areas: unknown;
} | null): WellnessSuggestion | null {
  if (!row) return null;
  const parsed = wellnessInputSchema.safeParse({
    feeling: row.feeling,
    nothingHurts: row.nothing_hurts,
    areas: row.areas,
  });
  if (!parsed.success) return null;
  return suggestWellness(parsed.data);
}
