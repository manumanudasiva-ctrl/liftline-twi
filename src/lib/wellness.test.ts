import assert from "node:assert/strict";
import test from "node:test";
import {
  parseWellnessForm,
  suggestionForStoredCheck,
  suggestWellness,
  wellnessDisclaimer,
  wellnessInputSchema,
  type WellnessInput,
} from "./wellness";

const disclaimer = "This is a training suggestion, not a medical diagnosis.";

function input(overrides: Partial<WellnessInput> & Pick<WellnessInput, "feeling">): WellnessInput {
  return {
    nothingHurts: false,
    areas: [],
    ...overrides,
  };
}

test("sends a clear session ahead when nothing hurts", () => {
  const great = suggestWellness(input({ feeling: "great", nothingHurts: true }));
  const ok = suggestWellness(input({ feeling: "ok", nothingHurts: true }));
  assert.deepEqual(great, { message: "Go as planned.", disclaimer });
  assert.deepEqual(ok, great);
  assert.equal(great.disclaimer, wellnessDisclaimer);
  assert.equal(great.message.includes("10-20%"), false);
  assert.equal(great.message.includes("Skip loading"), false);
});

test("shortens the session when the warm-up feels tired and nothing hurts", () => {
  const suggestion = suggestWellness(input({ feeling: "tired", nothingHurts: true }));
  assert.equal(suggestion.message, "Go as planned, and keep the session shorter.");
  assert.equal(suggestion.disclaimer, disclaimer);
  assert.equal(suggestion.message.includes("30-40%"), false);
});

test("eases mild pain and names an area-specific caution", () => {
  const suggestion = suggestWellness(input({
    feeling: "ok",
    areas: [{ area: "shoulder", level: "mild" }],
  }));
  assert.equal(
    suggestion.message,
    "Reduce the load about 10-20%, add extra warm-up sets, and stop if it gets worse. Shoulder: avoid overhead pressing.",
  );
  assert.equal(suggestion.message.includes("30-40%"), false);
  assert.equal(suggestion.message.includes("Skip loading"), false);
});

test("keeps a tired mild session shorter", () => {
  const suggestion = suggestWellness(input({
    feeling: "tired",
    areas: [{ area: "wrist", level: "mild" }],
  }));
  assert.equal(suggestion.message.startsWith("Reduce the load about 10-20%"), true);
  assert.equal(suggestion.message.includes("Wrist: use a neutral grip."), true);
  assert.equal(suggestion.message.endsWith("Keep the session shorter."), true);
});

test("cuts load for moderate pain and offers another category for the knee", () => {
  const suggestion = suggestWellness(input({
    feeling: "great",
    areas: [{ area: "knee", level: "moderate" }],
  }));
  assert.equal(
    suggestion.message,
    "Cut the load 30-40%, or switch to a lighter variation or another category. Knee: switch to upper body or mobility.",
  );
  assert.equal(suggestion.message.includes("10-20%"), false);
  assert.equal(suggestion.message.includes("see a professional"), false);
});

test("skips a sharply painful area and tells the lifter to get help if it persists", () => {
  const suggestion = suggestWellness(input({
    feeling: "great",
    areas: [{ area: "ankle", level: "sharp" }],
  }));
  assert.equal(
    suggestion.message,
    "Skip loading the ankle today. Do mobility or rest, and see a professional if it persists. Ankle: stay off impact and deep knee bends.",
  );
  assert.equal(suggestion.disclaimer, disclaimer);
  assert.equal(suggestion.message.includes("Go as planned"), false);
  assert.equal(suggestion.message.includes("10-20%"), false);
  assert.equal(suggestion.message.includes("30-40%"), false);
});

test("combines sharp pain with a shorter session when the warm-up feels tired", () => {
  const suggestion = suggestWellness(input({
    feeling: "tired",
    areas: [{ area: "shoulder", level: "sharp" }],
  }));
  assert.equal(
    suggestion.message,
    "Skip loading the shoulder today. Do mobility or rest, and see a professional if it persists. Shoulder: avoid overhead pressing. Keep the session shorter.",
  );
});

test("lets the sharpest area lead and still cautions every reported area", () => {
  const forward = suggestWellness(input({
    feeling: "ok",
    areas: [
      { area: "knee", level: "sharp" },
      { area: "shoulder", level: "mild" },
    ],
  }));
  const reversed = suggestWellness(input({
    feeling: "ok",
    areas: [
      { area: "shoulder", level: "mild" },
      { area: "knee", level: "sharp" },
    ],
  }));
  assert.deepEqual(forward, reversed);
  assert.equal(
    forward.message,
    "Skip loading the knee today. Do mobility or rest, and see a professional if it persists. Shoulder: avoid overhead pressing. Knee: switch to upper body or mobility.",
  );
  assert.equal(forward.message.includes("10-20%"), false);
});

test("uses the worse level when the same area is reported twice", () => {
  const suggestion = suggestWellness(input({
    feeling: "ok",
    areas: [
      { area: "back", level: "mild" },
      { area: "back", level: "moderate" },
    ],
  }));
  assert.equal(suggestion.message.startsWith("Cut the load 30-40%"), true);
  assert.equal(suggestion.message.includes("Back: avoid heavy hinges and loaded spinal flexion."), true);
  assert.equal(suggestion.message.includes("10-20%"), false);
});

test("reported pain wins when areas are present", () => {
  const suggestion = suggestWellness({
    feeling: "ok",
    nothingHurts: true,
    areas: [{ area: "elbow", level: "sharp" }],
  });
  assert.equal(suggestion.message.startsWith("Skip loading the elbow today."), true);
});

test("rejects wellness input the server should not store", () => {
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "tired",
    nothingHurts: true,
    areas: [],
  }).success, true);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "great",
    nothingHurts: false,
    areas: [{ area: "hip", level: "sharp" }],
  }).success, true);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "sore",
    nothingHurts: true,
    areas: [],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: false,
    areas: [{ area: "brain", level: "mild" }],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: false,
    areas: [{ area: "knee", level: "severe" }],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: true,
    areas: [{ area: "knee", level: "mild" }],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: false,
    areas: [],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: false,
    areas: [
      { area: "knee", level: "mild" },
      { area: "knee", level: "sharp" },
    ],
  }).success, false);
  assert.equal(wellnessInputSchema.safeParse({
    feeling: "ok",
    nothingHurts: true,
    areas: [],
    suggestion: "You are injured.",
    userId: "someone-else",
  }).success, false);
});

test("reads only feeling and body areas from the form", () => {
  const form = new FormData();
  form.set("feeling", "tired");
  form.set("nothing_hurts", "false");
  form.set("areas", JSON.stringify([{ area: "neck", level: "sharp" }]));
  form.set("user_id", "someone-else");
  form.set("checked_on", "2000-01-01");
  form.set("suggestion", "You are injured.");

  const parsed = parseWellnessForm(form);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.data, {
    feeling: "tired",
    nothingHurts: false,
    areas: [{ area: "neck", level: "sharp" }],
  });
  assert.equal(suggestWellness(parsed.data).message.includes("see a professional"), true);
  assert.equal(suggestWellness(parsed.data).message.endsWith("Keep the session shorter."), true);
});

test("rejects a malformed or oversized body-area payload", () => {
  const malformed = new FormData();
  malformed.set("feeling", "ok");
  malformed.set("nothing_hurts", "false");
  malformed.set("areas", "{");
  assert.deepEqual(parseWellnessForm(malformed), { ok: false, error: "Check the body areas and try again." });

  const oversized = new FormData();
  oversized.set("feeling", "ok");
  oversized.set("nothing_hurts", "true");
  oversized.set("areas", "[]".padEnd(2001, " "));
  assert.equal(parseWellnessForm(oversized).ok, false);
});

test("ignores a stored check that does not match the input rules", () => {
  assert.equal(suggestionForStoredCheck(null), null);
  assert.equal(suggestionForStoredCheck({
    feeling: "great",
    nothing_hurts: false,
    areas: [{ area: "knee", level: "awful" }],
  }), null);
  assert.deepEqual(suggestionForStoredCheck({
    feeling: "ok",
    nothing_hurts: true,
    areas: [],
  }), { message: "Go as planned.", disclaimer });
});
