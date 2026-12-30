import test from "node:test";
import assert from "node:assert/strict";
import {
  initial, step, remove, ready, toggle, app, pods,
  recoveredFromTotalOutage,
} from "./engine.js";
function run(s, n) {
  for (let i = 0; i < n; i++) step(s);
}
test("service excludes starting pods after a deletion", () => {
  const s = initial();
  remove(s, s.pods[0]);
  step(s);
  assert.equal(ready(s, s.apps[0]), 2);
  run(s, 3);
  assert.equal(ready(s, s.apps[0]), 3);
});
test("all nodes down, then reschedule on one", () => {
  const s = initial();
  s.nodes.forEach((_, i) => toggle(s, i));
  run(s, 5);
  assert.equal(s.pods.length, 0);
  toggle(s, 2);
  run(s, 6);
  assert.equal(s.pods.length, 6);
  assert.ok(s.pods.every((p) => p.node === 2 && !p.wait));
});
test("total outage recovery requires outage history and both apps ready", () => {
  const s = initial();
  assert.equal(recoveredFromTotalOutage(s), false);
  toggle(s, 0);
  toggle(s, 1);
  run(s, 6);
  assert.equal(s.done.rescheduled, true);
  assert.equal(s.done.totalOutage, undefined);
  assert.equal(recoveredFromTotalOutage(s), false);

  toggle(s, 2);
  assert.equal(s.done.totalOutage, true);
  run(s, 5);
  assert.equal(s.pods.length, 0);
  assert.equal(recoveredFromTotalOutage(s), false);

  toggle(s, 0);
  run(s, 3);
  assert.equal(s.pods.length, 6);
  assert.ok(s.pods.every((p) => p.wait > 0));
  assert.equal(recoveredFromTotalOutage(s), false);
  run(s, 2);
  assert.equal(recoveredFromTotalOutage(s), false);
  step(s);
  assert.equal(recoveredFromTotalOutage(s), true);

  remove(s, pods(s, s.apps[1])[0]);
  assert.equal(recoveredFromTotalOutage(s), false);
  run(s, 4);
  assert.equal(recoveredFromTotalOutage(s), true);

  s.apps[0].count = 4;
  run(s, 4);
  assert.equal(ready(s, s.apps[0]), 4);
  assert.equal(recoveredFromTotalOutage(s), true);

  const reset = initial();
  assert.equal(reset.done.totalOutage, undefined);
  assert.equal(recoveredFromTotalOutage(reset), false);
});
test("autoscaling follows traffic in both directions", () => {
  const s = initial(),
    a = s.apps[0];
  a.hpa = true;
  s.traffic = 940;
  run(s, 16);
  assert.equal(ready(s, a), 8);
  s.traffic = 0;
  run(s, 16);
  assert.equal(ready(s, a), 1);
});
test("rollout keeps three endpoints and surges by at most one", () => {
  const s = initial(),
    a = s.apps[0];
  a.rolling = true;
  a.version++;
  for (let i = 0; i < 20; i++) {
    step(s);
    assert.ok(ready(s, a) >= 3);
    assert.ok(pods(s, a).length <= 4);
  }
  assert.equal(a.rolling, false);
  assert.ok(pods(s, a).every((p) => p.version === 2));
});
test("a new deployment is spread across workers", () => {
  const s = initial(),
    a = app("checkout");
  s.apps.push(a);
  run(s, 6);
  assert.deepEqual(
    pods(s, a).map((p) => p.node),
    [0, 1, 2],
  );
});
