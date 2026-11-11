import assert from "node:assert/strict";
import test from "node:test";
import { buildStandaloneCheckinInsert, canViewPost } from "./social-posts";

test("progress-post visibility matches owner, public, and accepted-follower rules", () => {
  assert.equal(canViewPost("owner", "owner", "private", false), true);
  assert.equal(canViewPost("viewer", "owner", "public", false), true);
  assert.equal(canViewPost("viewer", "owner", "followers", true), true);
  assert.equal(canViewPost("viewer", "owner", "followers", false), false);
  assert.equal(canViewPost("viewer", "owner", "private", true), false);
  assert.equal(canViewPost(null, "owner", "public", false), false);
});

test("a daily check-in insert has no lift or post linkage", () => {
  const insert = buildStandaloneCheckinInsert({
    checkinDate: "2026-11-11",
    photoPath: "owner/2026-11-11-photo.jpg",
    visibility: "followers",
  });

  assert.deepEqual(insert, {
    checkin_date: "2026-11-11",
    photo_path: "owner/2026-11-11-photo.jpg",
    visibility: "followers",
  });
  assert.equal("lift_log_id" in insert, false);
  assert.equal("checkin_id" in insert, false);
});
