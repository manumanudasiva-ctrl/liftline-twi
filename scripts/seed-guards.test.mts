import assert from "node:assert/strict";
import test from "node:test";
import {
  assertOnlyVerifiedOwners,
  createGuardedDeleteFilter,
  demoMediaByUsername,
  deriveSeedStartDate,
  resolveVerifiedDemoUsers,
  selectDemoCheckinAsset,
  selectStaleStorageObjects,
} from "./seed-guards.mts";

const expected = ["maya", "leo", "sofia", "dan", "nora", "ghost"].map((username) => ({
  email: `${username}@demo.liftline.test`,
  username,
}));
const candidates = expected.map((identity, index) => ({ ...identity, id: `demo-${index + 1}` }));

test("wrong or incomplete demo-user sets abort", () => {
  assert.throws(
    () => resolveVerifiedDemoUsers(expected, candidates.slice(0, 5)),
    /expected exactly one user matching ghost@demo\.liftline\.test/,
  );
  assert.throws(
    () => resolveVerifiedDemoUsers(expected, candidates.map((user) => user.username === "maya" ? { ...user, username: "maya_wrong" } : user)),
    /username maya/,
  );
});

test("delete filters contain only verified targets and exclude fixed IDs", () => {
  const filter = createGuardedDeleteFilter(["demo-2"], candidates.map((user) => user.id), ["fixed-a", "fixed-b"]);
  assert.deepEqual(filter.userIds, ["demo-2"]);
  assert.deepEqual(filter.fixedIds, ["fixed-a", "fixed-b"]);
  assert.equal(filter.notInFilter, "(fixed-a,fixed-b)");
  assert.throws(
    () => createGuardedDeleteFilter(["not-demo"], candidates.map((user) => user.id), ["fixed-a"]),
    /verified demo-user set/,
  );
  assert.throws(() => createGuardedDeleteFilter([], candidates.map((user) => user.id), ["fixed-a"]), /unguarded delete/);
  assert.doesNotThrow(() => assertOnlyVerifiedOwners(["demo-1", "demo-3"], candidates.map((user) => user.id), "dependent rows"));
  assert.throws(
    () => assertOnlyVerifiedOwners(["demo-1", "not-demo"], candidates.map((user) => user.id), "dependent rows"),
    /non-demo user/,
  );
});

test("date derivation uses the earliest existing log date or today", () => {
  assert.equal(deriveSeedStartDate([], ["2026-10-04", "2026-09-12", "2026-09-20"], "2026-11-05"), "2026-09-12");
  assert.equal(deriveSeedStartDate([], [], "2026-11-05"), "2026-11-05");
  assert.equal(deriveSeedStartDate(["2026-08-01"], ["2026-09-12"], "2026-11-05"), "2026-08-01");
});

test("demo media never crosses gender and alternates check-in photos", () => {
  const women = ["maya", "sofia", "nora"] as const;
  const men = ["leo", "dan", "ghost"] as const;
  const femaleAvatars = new Set(["avatar-4.jpg", "avatar-5.jpg"]);
  const maleAvatars = new Set(["avatar-1.jpg", "avatar-2.jpg", "avatar-3.jpg"]);
  const femaleCheckins = new Set(["checkin-2.jpg", "checkin-4.jpg"]);
  const maleCheckins = new Set(["checkin-1.jpg", "checkin-3.jpg"]);

  assert.deepEqual(
    Object.fromEntries(Object.entries(demoMediaByUsername).map(([username, media]) => [username, media.avatarAsset])),
    {
      maya: "avatar-5.jpg",
      sofia: "avatar-4.jpg",
      nora: null,
      leo: "avatar-2.jpg",
      dan: "avatar-1.jpg",
      ghost: null,
    },
  );

  for (const username of women) {
    const avatar = demoMediaByUsername[username].avatarAsset;
    assert.equal(demoMediaByUsername[username].gender, "woman");
    if (avatar) {
      assert.ok(femaleAvatars.has(avatar));
      assert.ok(!maleAvatars.has(avatar));
    }
    for (let index = 0; index < 8; index += 1) {
      const asset = selectDemoCheckinAsset(username, index);
      assert.ok(femaleCheckins.has(asset));
      assert.ok(!maleCheckins.has(asset));
      assert.equal(asset, index % 2 === 0 ? "checkin-2.jpg" : "checkin-4.jpg");
    }
  }

  for (const username of men) {
    const avatar = demoMediaByUsername[username].avatarAsset;
    assert.equal(demoMediaByUsername[username].gender, "man");
    if (avatar) {
      assert.ok(maleAvatars.has(avatar));
      assert.ok(!femaleAvatars.has(avatar));
    }
    for (let index = 0; index < 8; index += 1) {
      const asset = selectDemoCheckinAsset(username, index);
      assert.ok(maleCheckins.has(asset));
      assert.ok(!femaleCheckins.has(asset));
      assert.equal(asset, index % 2 === 0 ? "checkin-1.jpg" : "checkin-3.jpg");
    }
  }

  assert.equal(demoMediaByUsername.nora.avatarAsset, null);
  assert.equal(demoMediaByUsername.ghost.avatarAsset, null);
  assert.ok(Object.values(demoMediaByUsername).every((media) => media.avatarAsset !== "avatar-3.jpg"));
});

test("stale storage selection stays in verified folders and preserves referenced paths", () => {
  const stale = selectStaleStorageObjects(
    [
      "demo-1/current.jpg",
      "demo-1/old-placeholder.jpg",
      "demo-2/current.jpg",
      "demo-2/old.jpg",
      "demo-10/lookalike.jpg",
      "not-demo/keep.jpg",
    ],
    ["demo-1/current.jpg", "demo-2/current.jpg"],
    ["demo-1", "demo-2"],
  );
  assert.deepEqual(stale, ["demo-1/old-placeholder.jpg", "demo-2/old.jpg"]);
  assert.throws(
    () => selectStaleStorageObjects(["demo-1/old.jpg"], [], ["demo-1"]),
    /referenced check-in paths are empty/,
  );
  assert.throws(
    () => selectStaleStorageObjects(["demo-1/old.jpg"], ["not-demo/current.jpg"], ["demo-1"]),
    /outside verified demo-user folders/,
  );
});
