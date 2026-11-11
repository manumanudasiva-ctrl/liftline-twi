import assert from "node:assert/strict";
import test from "node:test";
import { isPrimaryNavActive } from "@/lib/navigation";

test("primary navigation matches only its intended routes", () => {
  assert.equal(isPrimaryNavActive("home", "/feed", "manuel"), true);
  assert.equal(isPrimaryNavActive("plan", "/plan", "manuel"), true);
  assert.equal(isPrimaryNavActive("progress", "/progress", "manuel"), true);
  assert.equal(isPrimaryNavActive("progress", "/compare", "manuel"), true);
  assert.equal(isPrimaryNavActive("progress", "/insights", "manuel"), true);
  assert.equal(isPrimaryNavActive("profile", "/u/manuel", "manuel"), true);
  assert.equal(isPrimaryNavActive("profile", "/u/maya", "manuel"), false);
  assert.equal(isPrimaryNavActive("home", "/people", "manuel"), false);
});

