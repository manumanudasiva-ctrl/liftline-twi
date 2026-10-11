import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/db";
import { todayMadrid } from "@/lib/dates";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const seedPassword = process.env.SEED_PASSWORD ?? "";
const demoSuffix = "@demo.liftline.test";

console.log(`Supabase project: ${url || "(missing NEXT_PUBLIC_SUPABASE_URL)"}`);

if (!url || !serviceRoleKey || !seedPassword) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SEED_PASSWORD are required.");
}
if (!process.argv.includes("--yes")) {
  throw new Error("Refusing to seed without --yes.");
}

const admin = createClient<Database>(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
const today = todayMadrid();

type DemoUser = {
  username: string;
  displayName: string;
  bio: string;
  goalType: Database["public"]["Enums"]["goal_type"];
  goalText: string;
  targetBodyweightKg: number | null;
  visibility: Database["public"]["Enums"]["visibility"];
  hideKg?: boolean;
};

const cast: DemoUser[] = [
  { username: "maya", displayName: "Maya Torres", bio: "Building strength while keeping the process honest.", goalType: "fat_loss", goalText: "Bench 80 kg by Dec while cutting to 62 kg", targetBodyweightKg: 62, visibility: "followers" },
  { username: "leo", displayName: "Leo Martín", bio: "Hypertrophy, patience, repeat.", goalType: "hypertrophy", goalText: "Build a stronger base this season", targetBodyweightKg: 82, visibility: "followers", hideKg: true },
  { username: "sofia", displayName: "Sofia Ruiz", bio: "Strong sessions and better meals.", goalType: "strength", goalText: "Move well and add steady weight", targetBodyweightKg: null, visibility: "followers" },
  { username: "dan", displayName: "Dan Kelly", bio: "Working through the plateau.", goalType: "strength", goalText: "Break the bench stall", targetBodyweightKg: null, visibility: "followers" },
  { username: "nora", displayName: "Nora Silva", bio: "Learning the basics and showing up.", goalType: "general", goalText: "Make training a weekly habit", targetBodyweightKg: null, visibility: "followers" },
  { username: "ghost", displayName: "Ghost Account", bio: "Private training journal.", goalType: "general", goalText: "Train quietly", targetBodyweightKg: null, visibility: "private" },
];

function shiftDate(date: string, days: number) {
  const shifted = new Date(`${date}T12:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function timestamp(date: string, hour = 12) {
  return `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

function roundWeight(value: number) {
  return Math.round(value * 2) / 2;
}

async function checked<T>(promise: PromiseLike<{ data: T; error: { message: string } | null }>, label: string) {
  const result = await promise;
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

async function listAllUsers() {
  const users: Array<{ id: string; email?: string }> = [];
  for (let page = 1; page <= 100; page += 1) {
    const result = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (result.error) throw new Error(`Could not list users: ${result.error.message}`);
    users.push(...result.data.users.map((user) => ({ id: user.id, email: user.email })));
    if (result.data.users.length < 100) break;
  }
  return users;
}

async function clearDemoUser(userId: string) {
  const objects = (await checked(admin.storage.from("checkins").list(userId, { limit: 1000 }), `Could not list storage for ${userId}`)) ?? [];
  if (objects.length > 0) {
    await checked(admin.storage.from("checkins").remove(objects.map((object) => `${userId}/${object.name}`)), `Could not remove storage for ${userId}`);
  }
  const result = await admin.auth.admin.deleteUser(userId);
  if (result.error) throw new Error(`Could not delete demo user ${userId}: ${result.error.message}`);
}

const existingUsers = await listAllUsers();
for (const user of existingUsers.filter((candidate) => candidate.email?.endsWith(demoSuffix))) {
  await clearDemoUser(user.id);
}

const ids = new Map<string, string>();
for (const person of cast) {
  const result = await admin.auth.admin.createUser({
    email: `${person.username}${demoSuffix}`,
    password: seedPassword,
    email_confirm: true,
    user_metadata: { display_name: person.displayName },
  });
  if (result.error || !result.data.user) throw new Error(`Could not create ${person.username}: ${result.error?.message ?? "missing user"}`);
  ids.set(person.username, result.data.user.id);
  await checked(admin.from("profiles").update({ username: person.username, display_name: person.displayName, bio: person.bio, onboarded: true }).eq("id", result.data.user.id), `Could not update ${person.username} profile`);
  await checked(admin.from("profile_settings").upsert({ user_id: result.data.user.id, goal_type: person.goalType, goal_text: person.goalText, target_bodyweight_kg: person.targetBodyweightKg, default_visibility: person.visibility, hide_absolute_kg: person.hideKg ?? false }), `Could not update ${person.username} settings`);
}

const createdAt = timestamp(shiftDate(today, -56));
const follows: Database["public"]["Tables"]["follows"]["Insert"][] = [];
const acceptedPairs = [["maya", "leo"], ["maya", "sofia"], ["maya", "dan"], ["leo", "sofia"]];
for (const [left, right] of acceptedPairs) {
  follows.push({ follower_id: ids.get(left)!, followee_id: ids.get(right)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(today, -50)) });
  follows.push({ follower_id: ids.get(right)!, followee_id: ids.get(left)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(today, -50)) });
}
follows.push({ follower_id: ids.get("nora")!, followee_id: ids.get("maya")!, status: "pending", created_at: timestamp(shiftDate(today, -1)) });
await checked(admin.from("follows").insert(follows), "Could not seed follows");

const bases: Record<string, Record<number, number>> = {
  maya: { 1: 65, 2: 55, 3: 85, 4: 32.5, 5: 45 }, leo: { 1: 100, 2: 90, 3: 130, 4: 50, 5: 75 },
  sofia: { 1: 70, 2: 60, 3: 95, 4: 35, 5: 50 }, dan: { 1: 80, 2: 65, 3: 110, 4: 42.5, 5: 55 },
  nora: { 1: 50, 2: 40, 3: 70, 4: 25, 5: 35 }, ghost: { 1: 75, 2: 60, 3: 100, 4: 37.5, 5: 55 },
};
const exerciseCycle = [1, 2, 3, 4, 5];
const captions = ["Paused reps felt smooth.", "Small wins compound.", "Kept the tempo honest.", "Back in the rhythm.", "A solid session in the bank."];
const allPosts: Array<{ id: string; user: string; createdAt: string }> = [];

for (const [userIndex, person] of cast.entries()) {
  const liftRows: Database["public"]["Tables"]["lift_logs"]["Insert"][] = [];
  const plans: Array<{ date: string; exerciseId: number; weight: number; sets: number; reps: number; isPr: boolean; createdAt: string }> = [];
  const maxByExercise = new Map<number, number>();
  let sessionIndex = 0;
  for (let offset = -55; offset <= 0; offset += 1) {
    const date = shiftDate(today, offset);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (![1, 3, 5].includes(weekday)) continue;
    const week = Math.floor(sessionIndex / 3);
    const progression = Math.floor((week + 1) / 1.5) * 2.5;
    for (let slot = 0; slot < 3; slot += 1) {
      const exerciseId = exerciseCycle[(sessionIndex + slot) % exerciseCycle.length];
      let weight = bases[person.username][exerciseId] + progression;
      if (person.username === "dan" && exerciseId === 2 && week >= 5) weight = bases.dan[2] + 7.5;
      if (person.username === "maya" && exerciseId === 2) weight = Math.min(weight, 67.5);
      weight = roundWeight(weight + ((sessionIndex + slot + userIndex) % 3 === 0 ? 0.5 : 0));
      const reps = exerciseId === 3 ? 3 : exerciseId === 5 ? 8 : exerciseId === 4 ? 6 : 5;
      const e1rm = weight * (1 + reps / 30);
      const prior = maxByExercise.get(exerciseId);
      plans.push({ date, exerciseId, weight, sets: 3, reps, isPr: prior !== undefined && e1rm > prior, createdAt: timestamp(date, 17 + slot) });
      maxByExercise.set(exerciseId, Math.max(prior ?? 0, e1rm));
    }
    sessionIndex += 1;
  }
  for (const plan of plans) liftRows.push({ user_id: ids.get(person.username)!, exercise_id: plan.exerciseId, performed_on: plan.date, sets: plan.sets, reps: plan.reps, weight_kg: plan.weight, note: null, created_at: plan.createdAt });
  const inserted = await checked(admin.from("lift_logs").insert(liftRows).select("id"), `Could not insert ${person.username} lifts`) as Array<{ id: string }>;
  const postRows: Database["public"]["Tables"]["posts"]["Insert"][] = [];
  plans.forEach((plan, index) => {
    if ((index + userIndex) % 5 >= 2) return;
    postRows.push({ user_id: ids.get(person.username)!, kind: plan.isPr ? "pr" : "lift", lift_log_id: inserted[index]?.id, caption: captions[index % captions.length], visibility: person.visibility, created_at: plan.createdAt });
  });
  if (postRows.length) {
    const posts = await checked(admin.from("posts").insert(postRows).select("id, created_at"), `Could not insert ${person.username} lift posts`) as Array<{ id: string; created_at: string }>;
    allPosts.push(...posts.map((post) => ({ id: post.id, user: person.username, createdAt: post.created_at })));
  }
}

for (const person of cast) {
  const rows: Database["public"]["Tables"]["body_logs"]["Insert"][] = [];
  for (let week = 0; week < 8; week += 1) {
    for (const dayOffset of [0, 2, 4, 6]) {
      const date = shiftDate(today, -55 + week * 7 + dayOffset);
      const noise = ((week + dayOffset + person.username.length) % 3 - 1) * 0.2;
      const trend = person.username === "maya" ? -2.5 * (week / 7) : person.username === "leo" ? 2.5 * (week / 7) : 0;
      const base = person.username === "maya" ? 66 : person.username === "leo" ? 78 : 72;
      rows.push({ user_id: ids.get(person.username)!, logged_on: date, weight_kg: Math.round((base + trend + noise) * 10) / 10, created_at: timestamp(date, 8 + (dayOffset % 3)) });
    }
  }
  const inserted = await checked(admin.from("body_logs").insert(rows).select("id, logged_on"), `Could not insert ${person.username} body logs`) as Array<{ id: string; logged_on: string }>;
  if (person.username === "maya") {
    const weeklyPosts = inserted.filter((_, index) => index % 4 === 0).map((row, index) => ({ user_id: ids.get("maya")!, kind: "bodyweight" as const, body_log_id: row.id, caption: index % 2 === 0 ? "Slow and steady." : "Trend over noise.", visibility: "followers" as const, created_at: timestamp(row.logged_on, 10) }));
    const posts = await checked(admin.from("posts").insert(weeklyPosts).select("id, created_at"), "Could not insert Maya bodyweight posts") as Array<{ id: string; created_at: string }>;
    allPosts.push(...posts.map((post) => ({ id: post.id, user: "maya", createdAt: post.created_at })));
  }
}

const assetOffsets = [13, 11, 9, 7, 5, 3, 1, 0];
for (const person of cast) {
  const offsets = person.username === "maya" ? [...assetOffsets.slice(0, 7), 2] : assetOffsets;
  for (const [index, offset] of offsets.entries()) {
    const date = shiftDate(today, -offset);
    const path = `${ids.get(person.username)}/${date}-demo-${index + 1}.jpg`;
    const body = await readFile(new URL(`./seed-assets/checkin-${(index % 8) + 1}.jpg`, import.meta.url));
    await checked(admin.storage.from("checkins").upload(path, body, { contentType: "image/jpeg", upsert: true }), `Could not upload ${person.username} check-in`);
    const checkin = await checked(admin.from("checkins").insert({ user_id: ids.get(person.username)!, checkin_date: date, photo_path: path, created_at: timestamp(date, 19) }).select("id").single(), `Could not insert ${person.username} check-in`) as { id: string };
    const post = await checked(admin.from("posts").insert({ user_id: ids.get(person.username)!, kind: "checkin", checkin_id: checkin.id, caption: index % 2 === 0 ? "Showing up counts." : "One session at a time.", visibility: person.visibility, created_at: timestamp(date, 19) }).select("id, created_at").single(), `Could not insert ${person.username} check-in post`) as { id: string; created_at: string };
    allPosts.push({ id: post.id, user: person.username, createdAt: post.created_at });
  }
}

const commentBodies: Array<{ tag: Database["public"]["Enums"]["comment_tag"]; body: string }> = [
  { tag: "form_tip", body: "Try tucking elbows about 45° on bench — your bar path will thank you." },
  { tag: "nutrition_idea", body: "Greek yogurt and oats before training helped my cut." },
  { tag: "encouragement", body: "Three weeks of showing up is paying off." },
];
const commentTargets = allPosts.filter((post) => post.user !== "ghost").slice(-18);
const comments = commentTargets.map((post, index) => ({ id: crypto.randomUUID(), post_id: post.id, author_id: ids.get(["leo", "sofia", "dan", "nora"][index % 4])!, tag: commentBodies[index % 3].tag, body: commentBodies[index % 3].body, created_at: timestamp(shiftDate(today, -(index % 10)), 11 + (index % 8)) }));
if (comments.length) await checked(admin.from("comments").insert(comments), "Could not insert comments");

const summary: Array<[string, number]> = [];
for (const table of ["profiles", "profile_settings", "follows", "lift_logs", "body_logs", "checkins", "posts", "comments"] as const) {
  const result = await admin.from(table).select("*", { count: "exact", head: true });
  if (result.error) throw new Error(`Could not count ${table}: ${result.error.message}`);
  summary.push([table, result.count ?? 0]);
}
console.log("Seed complete. Counts:");
for (const [table, count] of summary) console.log(`  ${table.padEnd(18)} ${count}`);
console.log("Login emails:");
for (const person of cast) console.log(`  ${person.username}${demoSuffix}`);
