import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/db";
import { todayMadrid } from "@/lib/dates";
import {
  assertOnlyVerifiedOwners,
  assertVerifiedStoragePath,
  createGuardedDeleteFilter,
  demoMediaByUsername,
  deriveSeedStartDate,
  resolveVerifiedDemoUsers,
  selectDemoCheckinAsset,
  selectStaleStorageObjects,
  type DemoUsername,
} from "./seed-guards.mts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const seedPassword = process.env.SEED_PASSWORD ?? "";
const demoSuffix = "@demo.liftline.test";
const demoProjectRef = "bbbmzhnlilyniyrgtwht";

if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is required.");
const targetUrl = new URL(url);
const projectRef = targetUrl.hostname.endsWith(".supabase.co") ? targetUrl.hostname.split(".")[0] : "local";
console.log(`Supabase target host=${targetUrl.host} ref=${projectRef}`);
if (projectRef !== demoProjectRef) {
  throw new Error(`Refusing to seed project ${projectRef}; only ${demoProjectRef} is allowed.`);
}
if (!process.argv.includes("--yes")) {
  console.log("Dry run only: would verify six exact demo identities, remove only their stale seeded rows, reset their passwords, and upsert deterministic demo data.");
  process.exit(0);
}
if (!serviceRoleKey || !seedPassword) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY and SEED_PASSWORD are required with --yes.");
}

const admin = createClient<Database>(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });

type DemoUser = {
  username: DemoUsername;
  displayName: string;
  bio: string;
  goalType: Database["public"]["Enums"]["goal_type"];
  goalText: string;
  targetBodyweightKg: number | null;
  visibility: Database["public"]["Enums"]["visibility"];
  hideKg?: boolean;
  avatarUrl?: string;
};

function demoAvatarUrl(username: DemoUsername) {
  const asset = demoMediaByUsername[username].avatarAsset;
  return asset ? `/demo/avatars/${asset}` : undefined;
}

const cast: DemoUser[] = [
  { username: "maya", displayName: "Maya Torres", bio: "Building strength while keeping the process honest.", goalType: "fat_loss", goalText: "Bench 80 kg by Dec while cutting to 62 kg", targetBodyweightKg: 62, visibility: "followers", avatarUrl: demoAvatarUrl("maya") },
  { username: "leo", displayName: "Leo Martín", bio: "Hypertrophy, patience, repeat.", goalType: "hypertrophy", goalText: "Build a stronger base this season", targetBodyweightKg: 82, visibility: "followers", hideKg: true, avatarUrl: demoAvatarUrl("leo") },
  { username: "sofia", displayName: "Sofia Ruiz", bio: "Strong sessions and better meals.", goalType: "strength", goalText: "Move well and add steady weight", targetBodyweightKg: null, visibility: "followers", avatarUrl: demoAvatarUrl("sofia") },
  { username: "dan", displayName: "Dan Kelly", bio: "Working through the plateau.", goalType: "strength", goalText: "Break the bench stall", targetBodyweightKg: null, visibility: "followers", avatarUrl: demoAvatarUrl("dan") },
  { username: "nora", displayName: "Nora Silva", bio: "Learning the basics and showing up.", goalType: "general", goalText: "Make training a weekly habit", targetBodyweightKg: null, visibility: "followers", avatarUrl: demoAvatarUrl("nora") },
  { username: "ghost", displayName: "Ghost Account", bio: "Private training journal.", goalType: "general", goalText: "Train quietly", targetBodyweightKg: null, visibility: "private", avatarUrl: demoAvatarUrl("ghost") },
];

const bases: Record<string, Record<number, number>> = {
  maya: { 1: 65, 2: 55, 3: 85, 4: 32.5, 5: 45 }, leo: { 1: 100, 2: 90, 3: 130, 4: 50, 5: 75 },
  sofia: { 1: 70, 2: 60, 3: 95, 4: 35, 5: 50 }, dan: { 1: 80, 2: 65, 3: 110, 4: 42.5, 5: 55 },
  nora: { 1: 50, 2: 40, 3: 70, 4: 25, 5: 35 }, ghost: { 1: 75, 2: 60, 3: 100, 4: 37.5, 5: 55 },
};
const exerciseCycle = [1, 2, 3, 4, 5];
const captions = ["Paused reps felt smooth.", "Small wins compound.", "Kept the tempo honest.", "Back in the rhythm.", "A solid session in the bank."];
const assetOffsets = [13, 11, 9, 7, 5, 3, 1, 0];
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

type LiftPlan = {
  date: string;
  exerciseId: number;
  weight: number;
  sets: number;
  reps: number;
  isPr: boolean;
  createdAt: string;
};

type PlannedPost = { id: string; user: string; createdAt: string };

function buildLiftPlans(person: DemoUser, userIndex: number, startDate: string): LiftPlan[] {
  const plans: LiftPlan[] = [];
  const maxByExercise = new Map<number, number>();
  let sessionIndex = 0;
  for (let offset = 0; offset <= 55; offset += 1) {
    const date = shiftDate(startDate, offset);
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
  return plans;
}

function buildFixedSeedIds(startDate: string) {
  const byUser = new Map(cast.map((person) => [person.username, { liftLogs: [] as string[], posts: [] as string[], comments: [] as string[] }]));
  const liftPlansByUser = new Map<string, LiftPlan[]>();
  const plannedPosts: PlannedPost[] = [];

  for (const [userIndex, person] of cast.entries()) {
    const plans = buildLiftPlans(person, userIndex, startDate);
    liftPlansByUser.set(person.username, plans);
    plans.forEach((plan, index) => {
      byUser.get(person.username)!.liftLogs.push(stableId(`lift:${person.username}:${index}:${plan.date}`));
      if ((index + userIndex) % 5 < 2) {
        const post = { id: stableId(`post:lift:${person.username}:${index}:${plan.date}`), user: person.username, createdAt: plan.createdAt };
        byUser.get(person.username)!.posts.push(post.id);
        plannedPosts.push(post);
      }
    });
  }

  for (let week = 0; week < 8; week += 1) {
    const date = shiftDate(startDate, week * 7);
    const post = { id: stableId(`post:body:maya:${date}`), user: "maya", createdAt: timestamp(date, 10) };
    byUser.get("maya")!.posts.push(post.id);
    plannedPosts.push(post);
  }

  const endDate = shiftDate(startDate, 55);
  for (const person of cast) {
    const offsets = person.username === "maya" ? [...assetOffsets.slice(0, 7), 2] : assetOffsets;
    for (const offset of offsets) {
      const date = shiftDate(endDate, -offset);
      const post = { id: stableId(`post:checkin:${person.username}:${date}`), user: person.username, createdAt: timestamp(date, 19) };
      byUser.get(person.username)!.posts.push(post.id);
      plannedPosts.push(post);
    }
  }

  const commentPlans = plannedPosts.filter((post) => post.user !== "ghost").slice(-18).map((post, index) => {
    const author = ["leo", "sofia", "dan", "nora"][index % 4];
    const id = stableId(`comment:${post.id}:${index}`);
    byUser.get(author)!.comments.push(id);
    return { id, postId: post.id, author, index };
  });
  return { byUser, liftPlansByUser, commentPlans };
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
const expectedIdentities = cast.map((person) => ({
  email: `${person.username}${demoSuffix}`,
  username: person.username,
}));
const expectedEmails = new Set(expectedIdentities.map((identity) => identity.email));
const matchingAuthUsers = existingUsers.filter((user) => user.email && expectedEmails.has(user.email));
const matchingAuthIds = matchingAuthUsers.map((user) => user.id);
const matchingProfiles = matchingAuthIds.length > 0
  ? await checked(admin.from("profiles").select("id, username").in("id", matchingAuthIds), "Could not verify demo profiles")
  : [];
const verifiedUsers = resolveVerifiedDemoUsers(expectedIdentities, matchingAuthUsers.map((user) => ({
  id: user.id,
  email: user.email ?? "",
  username: matchingProfiles.find((profile) => profile.id === user.id)?.username ?? "",
  seedDate: user.seedDate,
})));
if (verifiedUsers.length !== cast.length) {
  throw new Error(`Refusing to seed: expected exactly ${cast.length} verified demo users.`);
}

const ids = new Map(verifiedUsers.map((user) => [user.username, user.id]));
const verifiedIds = verifiedUsers.map((user) => user.id);
const [earliestLiftRows, earliestBodyRows] = await Promise.all([
  checked(admin.from("lift_logs").select("performed_on").in("user_id", verifiedIds).order("performed_on", { ascending: true }).limit(1), "Could not derive demo lift start date"),
  checked(admin.from("body_logs").select("logged_on").in("user_id", verifiedIds).order("logged_on", { ascending: true }).limit(1), "Could not derive demo body start date"),
]);
const seedStartDate = deriveSeedStartDate(
  verifiedUsers.map((user) => user.seedDate),
  [earliestLiftRows[0]?.performed_on, earliestBodyRows[0]?.logged_on],
  todayMadrid(),
);
const seedEndDate = shiftDate(seedStartDate, 55);
const fixedSeed = buildFixedSeedIds(seedStartDate);
const allFixedCommentIds = fixedSeed.commentPlans.map((comment) => comment.id);

const cleanupPlans = [];
for (const person of cast) {
  const userId = ids.get(person.username)!;
  const userFixed = fixedSeed.byUser.get(person.username)!;
  const commentFilter = createGuardedDeleteFilter([userId], verifiedIds, allFixedCommentIds);
  const postFilter = createGuardedDeleteFilter([userId], verifiedIds, userFixed.posts);
  const liftFilter = createGuardedDeleteFilter([userId], verifiedIds, userFixed.liftLogs);
  const stalePosts = await checked(
    admin.from("posts").select("id").in("user_id", postFilter.userIds).not("id", "in", postFilter.notInFilter),
    `Could not inspect stale posts for ${person.username}`,
  );
  const staleLifts = await checked(
    admin.from("lift_logs").select("id").in("user_id", liftFilter.userIds).not("id", "in", liftFilter.notInFilter),
    `Could not inspect stale lift logs for ${person.username}`,
  );
  cleanupPlans.push({ person, commentFilter, postFilter, liftFilter, stalePosts, staleLifts });
}

for (const plan of cleanupPlans) {
  const stalePostIds = plan.stalePosts.map((post) => post.id);
  if (stalePostIds.length > 0) {
    const dependentComments = await checked(
      admin.from("comments").select("author_id").in("post_id", stalePostIds),
      `Could not inspect comments on stale ${plan.person.username} posts`,
    );
    assertOnlyVerifiedOwners(dependentComments.map((comment) => comment.author_id), verifiedIds, `comments on stale ${plan.person.username} posts`);
  }

  const staleLiftIds = plan.staleLifts.map((lift) => lift.id);
  if (staleLiftIds.length > 0) {
    const dependentPosts = await checked(
      admin.from("posts").select("id, user_id").in("lift_log_id", staleLiftIds),
      `Could not inspect posts on stale ${plan.person.username} lift logs`,
    );
    assertOnlyVerifiedOwners(dependentPosts.map((post) => post.user_id), verifiedIds, `posts on stale ${plan.person.username} lift logs`);
    const stalePostSet = new Set(stalePostIds);
    if (dependentPosts.some((post) => !stalePostSet.has(post.id))) {
      throw new Error(`Refusing cleanup: a retained post references a stale ${plan.person.username} lift log.`);
    }
  }
}

for (const plan of cleanupPlans) {
  await checked(
    admin.from("comments").delete().in("author_id", plan.commentFilter.userIds).not("id", "in", plan.commentFilter.notInFilter),
    `Could not remove stale comments for ${plan.person.username}`,
  );
  await checked(
    admin.from("posts").delete().in("user_id", plan.postFilter.userIds).not("id", "in", plan.postFilter.notInFilter),
    `Could not remove stale posts for ${plan.person.username}`,
  );
  await checked(
    admin.from("lift_logs").delete().in("user_id", plan.liftFilter.userIds).not("id", "in", plan.liftFilter.notInFilter),
    `Could not remove stale lift logs for ${plan.person.username}`,
  );
}

const referencedCheckinPaths: string[] = [];
for (const person of cast) {
  const userId = ids.get(person.username)!;
  const updated = await admin.auth.admin.updateUserById(userId, { password: seedPassword, user_metadata: { display_name: person.displayName, demo_seed: "liftline-v1", demo_seed_date: seedStartDate } });
  if (updated.error) throw new Error(`Could not update ${person.username}: ${updated.error.message}`);
  await checked(admin.from("profiles").upsert({ id: userId, username: person.username, display_name: person.displayName, bio: person.bio, avatar_url: person.avatarUrl ?? null, onboarded: true }), `Could not update ${person.username} profile`);
  await checked(admin.from("profile_settings").upsert({ user_id: userId, goal_type: person.goalType, goal_text: person.goalText, target_bodyweight_kg: person.targetBodyweightKg, default_visibility: person.visibility, hide_absolute_kg: person.hideKg ?? false }), `Could not update ${person.username} settings`);
}

const createdAt = timestamp(shiftDate(seedStartDate, -1));
const follows: Database["public"]["Tables"]["follows"]["Insert"][] = [];
const acceptedPairs = [["maya", "leo"], ["maya", "sofia"], ["maya", "dan"], ["leo", "sofia"]];
for (const [left, right] of acceptedPairs) {
  follows.push({ follower_id: ids.get(left)!, followee_id: ids.get(right)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(seedStartDate, 5)) });
  follows.push({ follower_id: ids.get(right)!, followee_id: ids.get(left)!, status: "accepted", created_at: createdAt, responded_at: timestamp(shiftDate(seedStartDate, 5)) });
}
follows.push({ follower_id: ids.get("nora")!, followee_id: ids.get("maya")!, status: "pending", created_at: timestamp(shiftDate(seedEndDate, -1)) });
await checked(admin.from("follows").upsert(follows, { onConflict: "follower_id,followee_id" }), "Could not seed follows");

for (const [userIndex, person] of cast.entries()) {
  const liftRows: Database["public"]["Tables"]["lift_logs"]["Insert"][] = [];
  const plans = fixedSeed.liftPlansByUser.get(person.username)!;
  for (const [index, plan] of plans.entries()) liftRows.push({ id: stableId(`lift:${person.username}:${index}:${plan.date}`), user_id: ids.get(person.username)!, exercise_id: plan.exerciseId, performed_on: plan.date, sets: plan.sets, reps: plan.reps, weight_kg: plan.weight, note: null, created_at: plan.createdAt });
  await checked(admin.from("lift_logs").upsert(liftRows, { onConflict: "id" }), `Could not upsert ${person.username} lifts`);
  const postRows: Database["public"]["Tables"]["posts"]["Insert"][] = [];
  plans.forEach((plan, index) => {
    if ((index + userIndex) % 5 >= 2) return;
    postRows.push({ id: stableId(`post:lift:${person.username}:${index}:${plan.date}`), user_id: ids.get(person.username)!, kind: plan.isPr ? "pr" : "lift", lift_log_id: liftRows[index]?.id, caption: captions[index % captions.length], visibility: person.visibility, created_at: plan.createdAt });
  });
  if (postRows.length) {
    await checked(admin.from("posts").upsert(postRows, { onConflict: "id" }), `Could not upsert ${person.username} lift posts`);
  }
}

for (const person of cast) {
  const rows: Database["public"]["Tables"]["body_logs"]["Insert"][] = [];
  for (let week = 0; week < 8; week += 1) {
    for (const dayOffset of [0, 2, 4, 6]) {
      const date = shiftDate(seedStartDate, week * 7 + dayOffset);
      const noise = ((week + dayOffset + person.username.length) % 3 - 1) * 0.2;
      const trend = person.username === "maya" ? -2.5 * (week / 7) : person.username === "leo" ? 2.5 * (week / 7) : 0;
      const base = person.username === "maya" ? 66 : person.username === "leo" ? 78 : 72;
      rows.push({ user_id: ids.get(person.username)!, logged_on: date, weight_kg: Math.round((base + trend + noise) * 10) / 10, created_at: timestamp(date, 8 + (dayOffset % 3)) });
    }
  }
  const inserted = (await checked(admin.from("body_logs").upsert(rows, { onConflict: "user_id,logged_on" }).select("id, logged_on"), `Could not upsert ${person.username} body logs`) as Array<{ id: string; logged_on: string }>).sort((left, right) => left.logged_on.localeCompare(right.logged_on));
  if (person.username === "maya") {
    const weeklyPosts = inserted.filter((_, index) => index % 4 === 0).map((row, index) => ({ id: stableId(`post:body:maya:${row.logged_on}`), user_id: ids.get("maya")!, kind: "bodyweight" as const, body_log_id: row.id, caption: index % 2 === 0 ? "Slow and steady." : "Trend over noise.", visibility: "followers" as const, created_at: timestamp(row.logged_on, 10) }));
    await checked(admin.from("posts").upsert(weeklyPosts, { onConflict: "id" }), "Could not upsert Maya bodyweight posts");
  }
}

for (const person of cast) {
  const userId = ids.get(person.username)!;
  const offsets = person.username === "maya" ? [...assetOffsets.slice(0, 7), 2] : assetOffsets;
  for (const [index, offset] of offsets.entries()) {
    const date = shiftDate(seedEndDate, -offset);
    const suffix = stableId(`storage:checkin:${person.username}:${index}:${date}`).slice(0, 8);
    const path = `${userId}/${date}-${suffix}.jpg`;
    assertVerifiedStoragePath(path, userId, verifiedIds);
    referencedCheckinPaths.push(path);
    const assetUrl = new URL(`./seed-assets/checkins/${selectDemoCheckinAsset(person.username, index)}`, import.meta.url);
    const body = await readFile(assetUrl);
    await checked(admin.storage.from("checkins").upload(path, body, { contentType: "image/jpeg", cacheControl: "3600", upsert: true }), `Could not upload ${person.username} check-in`);
    const checkin = await checked(admin.from("checkins").upsert({ user_id: userId, checkin_date: date, photo_path: path, visibility: person.visibility, created_at: timestamp(date, 19) }, { onConflict: "user_id,checkin_date" }).select("id").single(), `Could not upsert ${person.username} check-in`) as { id: string };
    await checked(admin.from("posts").upsert({ id: stableId(`post:checkin:${person.username}:${date}`), user_id: userId, kind: "checkin", checkin_id: checkin.id, caption: index % 2 === 0 ? "Showing up counts." : "One session at a time.", visibility: person.visibility, created_at: timestamp(date, 19) }, { onConflict: "id" }), `Could not upsert ${person.username} check-in post`);
  }
}

const storedCheckinPaths: string[] = [];
for (const userId of verifiedIds) {
  for (let offset = 0; ; offset += 1000) {
    const objects = await checked(
      admin.storage.from("checkins").list(userId, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } }),
      `Could not list check-in objects for verified demo user ${userId}`,
    );
    storedCheckinPaths.push(...objects.filter((object) => object.id).map((object) => `${userId}/${object.name}`));
    if (objects.length < 1000) break;
  }
}
const staleCheckinPaths = selectStaleStorageObjects(storedCheckinPaths, referencedCheckinPaths, verifiedIds);
for (const path of staleCheckinPaths) {
  const userId = verifiedIds.find((verifiedId) => path.startsWith(`${verifiedId}/`))!;
  assertVerifiedStoragePath(path, userId, verifiedIds);
}
if (staleCheckinPaths.length > 0) {
  for (let offset = 0; offset < staleCheckinPaths.length; offset += 1000) {
    await checked(
      admin.storage.from("checkins").remove(staleCheckinPaths.slice(offset, offset + 1000)),
      "Could not remove stale demo check-in objects",
    );
  }
}

const commentBodies: Array<{ tag: Database["public"]["Enums"]["comment_tag"]; body: string }> = [
  { tag: "form_tip", body: "Try tucking elbows about 45° on bench — your bar path will thank you." },
  { tag: "nutrition_idea", body: "Greek yogurt and oats before training helped my cut." },
  { tag: "encouragement", body: "Three weeks of showing up is paying off." },
];
const comments = fixedSeed.commentPlans.map((comment) => ({ id: comment.id, post_id: comment.postId, author_id: ids.get(comment.author)!, tag: commentBodies[comment.index % 3].tag, body: commentBodies[comment.index % 3].body, created_at: timestamp(shiftDate(seedEndDate, -(comment.index % 10)), 11 + (comment.index % 8)) }));
if (comments.length) await checked(admin.from("comments").upsert(comments, { onConflict: "id" }), "Could not upsert comments");

console.log(`Seed complete for ${cast.length} known demo accounts.`);
console.log("Login emails:");
for (const person of cast) console.log(`  ${person.username}${demoSuffix}`);
