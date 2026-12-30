export function log(s, kind, message) {
  s.events.unshift({
    time: new Date().toTimeString().slice(0, 8),
    kind,
    message,
  });
  s.events.length = Math.min(150, s.events.length);
}
export function pods(s, a) {
  return s.pods.filter((p) => p.app === a.name);
}
export function ready(s, a) {
  return pods(s, a).filter((p) => !p.wait).length;
}
export function recoveredFromTotalOutage(s) {
  return Boolean(
    s.done.totalOutage &&
      s.nodes.some(Boolean) &&
      s.apps.slice(0, 2).every((a) => ready(s, a) >= 3),
  );
}
export function app(name, count = 3) {
  return { name, count, version: 1, target: 65, hpa: false };
}
export function initial() {
  let s = {
    nodes: [true, true, true],
    apps: [app("frontend"), app("backend")],
    pods: [],
    traffic: 120,
    events: [],
    id: 0,
    tick: 0,
    done: {},
  };
  for (let a of s.apps) for (let i = 0; i < 3; i++) spawn(s, a, true);
  log(s, "Cluster", "All 3 worker nodes are Ready");
  log(
    s,
    "Service",
    "frontend-svc and backend-svc are routing traffic to ready pods",
  );
  log(s, "Deployment", "Successfully deployed 6 pods across 3 nodes");
  return s;
}
function spawn(s, a, boot = false) {
  const available = s.nodes.flatMap((ok, i) => (ok ? [i] : []));
  if (!available.length) return;
  const score = (i) =>
    s.pods.reduce(
      (n, p) => n + (p.node === i ? (p.app === a.name ? 10 : 1) : 0),
      0,
    );
  const node = available.sort((i, j) => score(i) - score(j))[0];
  const p = {
    node,
    app: a.name,
    version: a.version,
    id: ++s.id,
    wait: boot ? 0 : 3,
  };
  s.pods.push(p);
  if (!boot)
    log(
      s,
      "Scheduler",
      a.name +
        "-" +
        p.id +
        " scheduled on node-0" +
        (node + 1) +
        " · starting container v" +
        a.version,
    );
}
export function remove(s, p) {
  s.pods = s.pods.filter((x) => x !== p);
}
export function toggle(s, i) {
  s.nodes[i] = !s.nodes[i];
  if (!s.nodes[i]) {
    s.pods = s.pods.filter((p) => p.node !== i);
    s.done.fail = true;
    if (!s.nodes.some(Boolean)) s.done.totalOutage = true;
  }
  log(
    s,
    "Node",
    "node-0" +
      (i + 1) +
      (s.nodes[i]
        ? " is Ready for scheduling"
        : s.nodes.some(Boolean)
          ? " is NotReady · evicted pods will be replaced"
          : " is NotReady · no nodes available, scheduling paused"),
  );
}
export function cpu(s, a) {
  return Math.min(
    100,
    Math.round(s.traffic / s.apps.length / (ready(s, a) || 1)),
  );
}
export function step(s) {
  s.tick++;
  for (let p of s.pods)
    if (p.wait && !--p.wait)
      log(
        s,
        "Pod",
        p.app + "-" + p.id + " is Ready · added to service endpoints",
      );
  for (let a of s.apps) {
    if (a.hpa && s.tick % 4 === 0 && !a.rolling) {
      let wanted = Math.max(
        1,
        Math.min(9, Math.ceil(s.traffic / s.apps.length / a.target)),
      );
      if (wanted !== a.count) {
        log(
          s,
          "Autoscaler",
          a.name +
            " · " +
            a.count +
            " → " +
            wanted +
            " replicas to target " +
            a.target +
            "% CPU",
        );
        if (wanted > a.count) s.done.scale = true;
        a.count = wanted;
      }
    }
    const all = pods(s, a),
      old = all.find((p) => p.version !== a.version);
    if (
      all.length < a.count ||
      (old && all.length === a.count && ready(s, a) === a.count)
    )
      spawn(s, a);
    else if (
      all.length > a.count &&
      (ready(s, a) >= a.count + 1 || !a.rolling)
    ) {
      let p = old || all.at(-1);
      remove(s, p);
      log(
        s,
        "Deployment",
        p.app + "-" + p.id + " terminated · desired replicas: " + a.count,
      );
    } else if (a.rolling && !old && ready(s, a) === a.count) {
      a.rolling = false;
      s.done.upgraded = true;
      log(
        s,
        "Deployment",
        a.name + " rollout complete · all replicas ready on v" + a.version,
      );
    }
  }
  if (s.apps.every((a) => ready(s, a) === a.count)) {
    if (s.done.kill) s.done.recovered = true;
    if (s.done.fail && s.nodes.includes(false)) s.done.rescheduled = true;
  }
}
