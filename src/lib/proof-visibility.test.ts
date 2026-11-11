import assert from "node:assert/strict";
import test from "node:test";
import { canViewProof, choosePostVisibility } from "./proof-visibility";

const ownerId = "owner";
const viewerId = "viewer";

test("always lets the owner view their proof", () => {
  assert.equal(canViewProof(ownerId, ownerId, "private", false), true);
  assert.equal(canViewProof(ownerId, ownerId, "followers", false), true);
  assert.equal(canViewProof(ownerId, ownerId, "public", false), true);
});

test("lets any signed-in viewer see a public proof", () => {
  assert.equal(canViewProof(viewerId, ownerId, "public", false), true);
});

test("limits follower proofs to accepted followers", () => {
  assert.equal(canViewProof(viewerId, ownerId, "followers", true), true);
  assert.equal(canViewProof(viewerId, ownerId, "followers", false), false);
});

test("keeps private proofs owner-only", () => {
  assert.equal(canViewProof(viewerId, ownerId, "private", true), false);
});

test("never authorizes an anonymous viewer", () => {
  assert.equal(canViewProof(null, ownerId, "public", false), false);
  assert.equal(canViewProof(null, ownerId, "followers", true), false);
});

test("uses proof visibility for its post and otherwise falls back to the server-side default", () => {
  assert.equal(choosePostVisibility("public", "private"), "public");
  assert.equal(choosePostVisibility("followers", "private"), "followers");
  assert.equal(choosePostVisibility(null, "followers"), "followers");
  assert.equal(choosePostVisibility(null, null), "private");
});
