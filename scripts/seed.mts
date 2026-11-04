import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/db";
import { todayMadrid } from "@/lib/dates";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const seedPassword = process.env.SEED_PASSWORD ?? "";
const demoSuffix = "@demo.liftline.test";

if (!url || !serviceRoleKey || !seedPassword) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SEED_PASSWORD are required.");
}
if (!process.argv.includes("--yes")) {
  throw new Error("Refusing to seed without --yes.");
}

const admin = createClient<Database>(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });

type DemoUser = {
  username: string;
  displayName: string;
  bio: string;
  goalType: Database["public"]["Enums"]["goal_type"];
  goalText: string;
  targetBodyweightKg: number | null;
  visibility: Database["public"]["Enums"]["visibility"];
  hideKg?: boolean;
  avatarUrl?: string;
};

const cast: DemoUser[] = [
  { username: "maya", displayName: "Maya Torres", bio: "Building strength while keeping the process honest.", goalType: "fat_loss", goalText: "Bench 80 kg by Dec while cutting to 62 kg", targetBodyweightKg: 62, visibility: "followers", avatarUrl: "/demo/avatars/avatar-1.jpg" },
  { username: "leo", displayName: "Leo Martín", bio: "Hypertrophy, patience, repeat.", goalType: "hypertrophy", goalText: "Build a stronger base this season", targetBodyweightKg: 82, visibility: "followers", hideKg: true, avatarUrl: "/demo/avatars/avatar-2.jpg" },
  { username: "sofia", displayName: "Sofia Ruiz", bio: "Strong sessions and better meals.", goalType: "strength", goalText: "Move well and add steady weight", targetBodyweightKg: null, visibility: "followers", avatarUrl: "/demo/avatars/avatar-3.jpg" },
  { username: "dan", displayName: "Dan Kelly", bio: "Working through the plateau.", goalType: "strength", goalText: "Break the bench stall", targetBodyweightKg: null, visibility: "followers", avatarUrl: "/demo/avatars/avatar-4.jpg" },
  { username: "nora", displayName: "Nora Silva", bio: "Learning the basics and showing up.", goalType: "general", goalText: "Make training a weekly habit", targetBodyweightKg: null, visibility: "followers", avatarUrl: "/demo/avatars/avatar-5.jpg" },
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

function stableId(key: string) {
  const hex = createHash("sha256").update(`liftline-demo:${key}`).digest("hex").slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = ((Number.parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const value = hex.join("");
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

async function checked<T>(promise: PromiseLike<{ data: T; error: { message: string } | null }>, label: string) {
  const result = await promise;
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

async function listAllUsers() {
  const users: Array<{ id: string; email?: string; seedDate?: string }> = [];
  for (let page = 1; page <= 100; page += 1) {
    const result = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (result.error) throw new Error(`Could not list users: ${result.error.message}`);
    users.push(...result.data.users.map((user) => ({
      id: user.id,
      email: user.email,
      seedDate: typeof user.user_metadata?.demo_seed_date === "string" ? user.user_metadata.demo_seed_date : undefined,
    })));
    if (result.data.users.length < 100) break;
  }
  return users;
}

const existingUsers = await listAllUsers();
const storedSeedDates = [...new Set(existingUsers
  .filter((user) => cast.some((person) => user.email === `${person.username}${demoSuffix}`))
  .map((user) => user.seedDate)
  .filter((date): date is string => Boolean(date)))];
if (storedSeedDates.length > 1) throw new Error("Refusing to seed demo accounts with conflicting anchor dates.");
const today = storedSeedDates[0] && /^\d{4}-\d{2}-\d{2}$/.test(storedSeedDates[0]) ? storedSeedDates[0] : todayMadrid();
const ids = new Map<string, string>();
for (const person of cast) {
  const email = `${person.username}${demoSuffix}`;
  const existing = existingUsers.find((candidate) => candidate.email === email);
  let userId = existing?.id;
  if (userId) {
    const { data: profile } = await admin.from("profiles").select("username").eq("id", userId).maybeSingle();
    if (profile && profile.username !== person.username) {
      throw new Error(`Refusing to seed ${email}: its profile username is not ${person.username}.`);
    }
    const updated = await admin.auth.admin.updateUserById(userId, { password: seedPassword, user_metadata: { display_name: person.displayName, demo_seed: "liftline-v1", demo_seed_date: today } });
    if (updated.error) throw new Error(`Could not update ${person.username}: ${updated.error.message}`);
  } else {
    const result = await admin.auth.admin.createUser({
      email,
      password: seedPassword,
      email_confirm: true,
      user_metadata: { display_name: person.displayName, demo_seed: "liftline-v1", demo_seed_date: today },
    });
    if (result.error || !result.data.user) throw new Error(`Could not create ${person.username}: ${result.error?.message ?? "missing user"}`);
    userId = result.data.user.id;
  }
  ids.set(person.username, userId);
  await checked(admin.from("profiles").upsert({ id: userId, username: person.username, display_name: person.displayName, bio: person.bio, avatar_url: person.avatarUrl ?? null, onboarded: true }), `Could not update ${person.username} profile`);
  await checked(admin.from("profile_settings").upsert({ user_id: userId, goal_type: person.goalType, goal_text: person.goalText, target_bodyweight_kg: person.targetBodyweightKg, default_visibility: person.visibility, hide_absolute_kg: person.hideKg ?? false }), `Could not update ${person.username} settings`);
}

const createdAt = timestamp(shiftDate(today, -56));
const follows: Database["public"]["Tables"]["follows"]["Insert"][] = [];
const acceptedPairs = [["maya", "leo"], ["maya", "sofia"], ["maya", "dan"], ["leo", "sofia"]];
for (const [left, right] of acceptedPairs) {
  follows.push({ follower_id: ids.get(left)!, followee_id: ids.get(right)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(today, -50)) });
  follows.push({ follower_id: ids.get(right)!, followee_id: ids.get(left)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(today, -50)) });
}
follows.push({ follower_id: ids.get("nora")!, followee_id: ids.get("maya")!, status: "pending", created_at: timestamp(shiftDate(today, -1)) });
await checked(admin.from("follows").upsert(follows, { onConflict: "follower_id,followee_id" }), "Could not seed follows");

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
  for (const [index, plan] of plans.entries()) liftRows.push({ id: stableId(`lift:${person.username}:${index}:${plan.date}`), user_id: ids.get(person.username)!, exercise_id: plan.exerciseId, performed_on: plan.date, sets: plan.sets, reps: plan.reps, weight_kg: plan.weight, note: null, created_at: plan.createdAt });
  await checked(admin.from("lift_logs").upsert(liftRows, { onConflict: "id" }), `Could not upsert ${person.username} lifts`);
  const postRows: Database["public"]["Tables"]["posts"]["Insert"][] = [];
  plans.forEach((plan, index) => {
    if ((index + userIndex) % 5 >= 2) return;
    postRows.push({ id: stableId(`post:lift:${person.username}:${index}:${plan.date}`), user_id: ids.get(person.username)!, kind: plan.isPr ? "pr" : "lift", lift_log_id: liftRows[index]?.id, caption: captions[index % captions.length], visibility: person.visibility, created_at: plan.createdAt });
  });
  if (postRows.length) {
    const posts = await checked(admin.from("posts").upsert(postRows, { onConflict: "id" }).select("id, created_at"), `Could not upsert ${person.username} lift posts`) as Array<{ id: string; created_at: string }>;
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
  const inserted = (await checked(admin.from("body_logs").upsert(rows, { onConflict: "user_id,logged_on" }).select("id, logged_on"), `Could not upsert ${person.username} body logs`) as Array<{ id: string; logged_on: string }>).sort((left, right) => left.logged_on.localeCompare(right.logged_on));
  if (person.username === "maya") {
    const weeklyPosts = inserted.filter((_, index) => index % 4 === 0).map((row, index) => ({ id: stableId(`post:body:maya:${row.logged_on}`), user_id: ids.get("maya")!, kind: "bodyweight" as const, body_log_id: row.id, caption: index % 2 === 0 ? "Slow and steady." : "Trend over noise.", visibility: "followers" as const, created_at: timestamp(row.logged_on, 10) }));
    const posts = await checked(admin.from("posts").upsert(weeklyPosts, { onConflict: "id" }).select("id, created_at"), "Could not upsert Maya bodyweight posts") as Array<{ id: string; created_at: string }>;
    allPosts.push(...posts.map((post) => ({ id: post.id, user: "maya", createdAt: post.created_at })));
  }
}

const assetOffsets = [13, 11, 9, 7, 5, 3, 1, 0];
const realisticCheckins: Record<string, { offset: number; asset: number }> = {
  maya: { offset: 2, asset: 1 },
  leo: { offset: 0, asset: 2 },
  sofia: { offset: 1, asset: 3 },
  dan: { offset: 3, asset: 4 },
};
for (const person of cast) {
  const offsets = person.username === "maya" ? [...assetOffsets.slice(0, 7), 2] : assetOffsets;
  for (const [index, offset] of offsets.entries()) {
    const date = shiftDate(today, -offset);
    const suffix = stableId(`storage:checkin:${person.username}:${index}:${date}`).slice(0, 8);
    const path = `${ids.get(person.username)}/${date}-${suffix}.jpg`;
    const realistic = realisticCheckins[person.username];
    const assetUrl = realistic?.offset === offset
      ? new URL(`./seed-assets/checkins/checkin-${realistic.asset}.jpg`, import.meta.url)
      : new URL(`./seed-assets/checkin-${(index % 8) + 1}.jpg`, import.meta.url);
    const body = await readFile(assetUrl);
    await checked(admin.storage.from("checkins").upload(path, body, { contentType: "image/jpeg", cacheControl: "3600", upsert: true }), `Could not upload ${person.username} check-in`);
    const checkin = await checked(admin.from("checkins").upsert({ user_id: ids.get(person.username)!, checkin_date: date, photo_path: path, created_at: timestamp(date, 19) }, { onConflict: "user_id,checkin_date" }).select("id").single(), `Could not upsert ${person.username} check-in`) as { id: string };
    const post = await checked(admin.from("posts").upsert({ id: stableId(`post:checkin:${person.username}:${date}`), user_id: ids.get(person.username)!, kind: "checkin", checkin_id: checkin.id, caption: index % 2 === 0 ? "Showing up counts." : "One session at a time.", visibility: person.visibility, created_at: timestamp(date, 19) }, { onConflict: "id" }).select("id, created_at").single(), `Could not upsert ${person.username} check-in post`) as { id: string; created_at: string };
    allPosts.push({ id: post.id, user: person.username, createdAt: post.created_at });
  }
}

const commentBodies: Array<{ tag: Database["public"]["Enums"]["comment_tag"]; body: string }> = [
  { tag: "form_tip", body: "Try tucking elbows about 45° on bench — your bar path will thank you." },
  { tag: "nutrition_idea", body: "Greek yogurt and oats before training helped my cut." },
  { tag: "encouragement", body: "Three weeks of showing up is paying off." },
];
const commentTargets = allPosts.filter((post) => post.user !== "ghost").slice(-18);
const comments = commentTargets.map((post, index) => ({ id: stableId(`comment:${post.id}:${index}`), post_id: post.id, author_id: ids.get(["leo", "sofia", "dan", "nora"][index % 4])!, tag: commentBodies[index % 3].tag, body: commentBodies[index % 3].body, created_at: timestamp(shiftDate(today, -(index % 10)), 11 + (index % 8)) }));
if (comments.length) await checked(admin.from("comments").upsert(comments, { onConflict: "id" }), "Could not upsert comments");

console.log(`Seed complete for ${cast.length} known demo accounts.`);
console.log("Login emails:");
for (const person of cast) console.log(`  ${person.username}${demoSuffix}`);
