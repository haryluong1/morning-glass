import { test } from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  changed,
  diff,
  empty,
  settingsFor,
} from "../src/features/account/sync.ts";
import { initial } from "../src/config/settings.ts";
import catalog from "../src/features/music/catalog.json" with { type: "json" };
import { statSync } from "node:fs";
test("Pending edits preserve unrelated changes and remove duplicates", () => {
  const remote = {
    ...empty,
    training: ["a", "b"],
    saved: [{ url: "1" }, { url: "2" }],
  };
  const edit = {
    training: diff(["a"], ["c"]),
    saved: [{ url: "1" }],
    removed: ["2"],
  };
  const result = apply(remote, edit);
  assert.deepEqual(result.training, ["b", "c"]);
  assert.deepEqual(result.saved, [{ url: "1" }]);
  assert.deepEqual(apply(result, edit), result);
});
test("Device preferences stay local", () => {
  const local = {
    ...initial,
    alarm: "08:00",
    enabled: true,
    model: "test",
    name: "My",
  };
  assert.deepEqual(changed(initial, local), { name: "My" });
  assert.deepEqual(settingsFor({ ...empty, settings: { count: 2 } }, local), {
    ...local,
    name: "",
    count: 2,
  });
});
test("Workout edits apply per id and weekly goals sync", () => {
  const day = "2026-12-24";
  const a = { id: "a", day, notes: "first", exercises: [] };
  const b = { id: "b", day, notes: "second", exercises: [] };
  const saved = apply({ ...empty, workouts: [a] }, { workouts: [b] });
  assert.deepEqual(
    saved.workouts.map((item) => item.id),
    ["b", "a"],
  );
  assert.deepEqual(
    apply(saved, { workouts: [{ ...a, notes: "edited" }] }).workouts.map(
      (item) => item.notes,
    ),
    ["second", "edited"],
  );
  assert.deepEqual(apply(saved, { removedWorkouts: ["a"] }).workouts, [b]);
  assert.deepEqual(changed(initial, { ...initial, trainingGoalDays: 4 }), {
    trainingGoalDays: 4,
  });
});
test("Fighter follows are synced preferences", () => {
  const followed = ["ho-tuan-an"];
  assert.deepEqual(changed(initial, { ...initial, followed }), { followed });
  assert.deepEqual(
    settingsFor({ ...empty, settings: { followed } }, initial).followed,
    followed,
  );
});
test("Each recording has a source, redistribution credit and local audio", () => {
  assert.equal(new Set(catalog.map((t) => t.id)).size, 12);
  for (const t of catalog) {
    assert.match(t.source, /^https:\/\/commons.wikimedia.org/);
    assert.ok(t.license && t.artist && t.link && t.duration > 0);
    assert.ok(
      statSync(new URL("../public" + t.url, import.meta.url)).size > 100000,
    );
  }
});
