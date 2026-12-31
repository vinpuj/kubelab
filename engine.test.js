import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  step,
  remove,
  ready,
  toggle,
  app,
  pods,
  cpu,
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
test("autoscaling caps frontend at nine replicas and leaves backend alone", () => {
  const s = initial(),
    frontend = s.apps[0],
    backend = s.apps[1];
  frontend.hpa = true;
  frontend.target = 20;
  s.traffic = 1000;
  run(s, 16);
  assert.equal(frontend.count, 9);
  assert.equal(ready(s, frontend), 9);
  assert.equal(backend.count, 3);
  assert.equal(ready(s, backend), 3);
  run(s, 4);
  assert.equal(frontend.count, 9);
  assert.equal(ready(s, frontend), 9);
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
test("restoring a worker preserves existing pod placements", () => {
  const s = initial();
  toggle(s, 0);
  run(s, 6);
  assert.ok(s.pods.every((p) => p.node !== 0 && !p.wait));
  const saved = s.pods.map((p) => ({ id: p.id, node: p.node }));
  toggle(s, 0);
  for (let i = 0; i < 6; i++) {
    step(s);
    assert.deepEqual(
      s.pods.map((p) => ({ id: p.id, node: p.node })),
      saved,
    );
  }
});

test("CPU is unavailable without ready pods and returns after recovery", () => {
  const s = initial(),
    a = s.apps[0];
  assert.equal(cpu(s, a), 20);
  s.nodes.forEach((_, i) => toggle(s, i));
  assert.equal(cpu(s, a), null);
  s.traffic = 0;
  assert.equal(cpu(s, a), null);
  toggle(s, 0);
  step(s);
  assert.equal(cpu(s, a), null);
  run(s, 6);
  assert.equal(cpu(s, a), 0);
  s.traffic = 120;
  assert.equal(cpu(s, a), 20);
});
