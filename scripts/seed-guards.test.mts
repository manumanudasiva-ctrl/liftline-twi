import assert from "node:assert/strict";
import test from "node:test";
import {
  assertOnlyVerifiedOwners,
  createGuardedDeleteFilter,
  deriveSeedStartDate,
  resolveVerifiedDemoUsers,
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
