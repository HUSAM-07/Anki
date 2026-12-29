import { test } from "node:test";
import assert from "node:assert/strict";
import { quickMatches, libraryMatches } from "../lib/browse.ts";
import { mergeLibrary, newSchedule, schedule, stepById } from "../lib/learning.ts";

test("Quick search ranks titles first and gives the same matches as the full library", () => {
  const cards = mergeLibrary([]);
  const matches = quickMatches(cards, "  JacoBIan ");
  assert.equal(matches[0].id, "jacobian");
  assert.ok(matches.length > 1);
  const inLibrary = libraryMatches(cards, "Jacobian", "All concepts", 0, stepById);
  assert.deepEqual(new Set(matches), new Set(inLibrary));
  assert.equal(quickMatches(cards, "   ").length, 0);
  assert.deepEqual(quickMatches(cards, "no such heading anywhere"), []);
});

test("Due excludes untouched lessons, includes explicit priorities, and obeys scheduled dates", () => {
  const [fresh, marked, reviewed] = mergeLibrary([]);
  marked.schedule.marked = true;
  reviewed.schedule = schedule(newSchedule(), "good", 100);
  const mine = { ...fresh, id: "personal", title: "My lesson" };
  const matches = (status, now = 101) =>
    libraryMatches([fresh, marked, reviewed, mine], "", status, now, stepById);
  assert.deepEqual(matches("Due"), [marked]);
  assert.deepEqual(matches("Due", reviewed.schedule.due), [marked, reviewed]);
  assert.deepEqual(matches("Personal"), [mine]);
  assert.deepEqual(matches("Reviewed"), [reviewed]);
  assert.deepEqual(matches("Unseen"), [fresh, marked, mine]);
  assert.deepEqual(matches("Marked"), [marked]);
});
