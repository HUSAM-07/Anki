import { test } from "node:test";
import assert from "node:assert/strict";
import {
  domains,
  paths,
  seeds,
  stepById,
  currentLesson,
  mergeLibrary,
  queue,
  sessionCards,
  newSchedule,
  schedule,
} from "../lib/learning.ts";

test("Eight courses have a progression of complete lessons and a final project", () => {
  assert.deepEqual(
    paths.map((p) => p.domain),
    domains.map((d) => d.name),
  );
  assert.equal(new Set(seeds.map((c) => c.title)).size, seeds.length);
  for (const course of paths) {
    assert.equal(new URL(course.reading.url).protocol, "https:");
    assert.ok(course.reading.title);
    const lessons = seeds.filter((c) => c.domain === course.domain);
    assert.equal(lessons.length, 72);
    assert.equal(new Set(course.modules.map((m) => m.name)).size, 18);
    assert.deepEqual(
      course.modules.map((m) => m.level),
      Array.from({ length: 18 }, (_, i) => 1 + Math.floor(i / 6)),
    );
    assert.deepEqual(
      course.modules.flatMap((m, i) => (m.checkpoint ? [i + 1] : [])),
      [6, 12],
    );
    for (const unit of course.modules) {
      assert.ok(unit.goal.trim());
      assert.equal(unit.cards.length, 4);
      if (unit.checkpoint) {
        for (const key of ["title", "problem", "solution"])
          assert.ok(unit.checkpoint[key].trim(), course.domain + " " + key);
      }
    }
    assert.ok(lessons.at(-1).title.startsWith("Project · "));
    lessons.forEach((lesson, i) => {
      assert.equal(stepById.get(lesson.id), i + 1);
      for (const key of ["question", "answer", "explanation", "example", "exercise", "solution"])
        assert.ok(lesson[key].trim().length > 0, lesson.id + " " + key);
    });
  }
});

test("Mixed study introduces each subject and honors every prerequisite in the default order", () => {
  const mixed = queue(mergeLibrary([]).reverse());
  assert.equal(new Set(mixed.slice(0, 8).map((c) => c.domain)).size, 8);
  const introduced = new Set();
  for (const lesson of mixed) {
    for (const id of lesson.prerequisites || []) assert.ok(introduced.has(id), lesson.id + " needs " + id);
    introduced.add(lesson.id);
  }
  for (const course of paths) {
    const subset = mixed.filter((c) => c.domain === course.domain);
    assert.deepEqual(
      subset.map((c) => c.id),
      course.modules.flatMap((m) => m.cards.map((c) => c.id)),
    );
    assert.equal(sessionCards(mixed, 0, course.domain)[0].id, subset[0].id);
  }
});

test("Review dates, custom cards and priority survive curriculum updates without stale lessons", () => {
  const original = seeds.find((c) => c.id === "vectors");
  const saved = {
    ...original,
    module: "Numbers & functions",
    title: "Old title",
    schedule: { ...schedule(newSchedule(), "good", 1234), marked: true },
  };
  const custom = { ...saved, id: "personal", title: "My own title" };
  const restored = mergeLibrary([saved, custom]);
  const synced = mergeLibrary([custom], [[saved.id, saved.schedule]]);
  assert.deepEqual(synced, restored);
  assert.equal(restored.length, seeds.length + 1);
  assert.deepEqual(
    restored.find((c) => c.id === saved.id),
    { ...original, schedule: saved.schedule },
  );
  assert.deepEqual(
    restored.find((c) => c.id === custom.id),
    custom,
  );
  assert.deepEqual(currentLesson(saved), { ...original, schedule: saved.schedule });
  assert.ok(!queue(restored, 1235).some((c) => c.id === saved.id));
});

test("Scoped sessions share the daily allowance while keeping due reviews and marked cards", () => {
  const items = mergeLibrary([]);
  const pick = (id) => items.find((c) => c.id === id);
  const now = 100000000;
  pick("robot").schedule = schedule(newSchedule(), "good", 0);
  pick("delay").schedule.marked = true;
  const mixed = queue(items, now);
  assert.equal(sessionCards(mixed, 0).filter((c) => !c.schedule.reps && !c.schedule.marked).length, 10);
  assert.deepEqual(
    sessionCards(mixed, 9, "Robotics").map((c) => c.id),
    ["delay", "robot", "sensor"],
  );
  assert.deepEqual(
    sessionCards(mixed, 10, "Robotics").map((c) => c.id),
    ["delay", "robot"],
  );
  assert.equal(sessionCards(mixed, 10, "Physics").length, 0);
});
