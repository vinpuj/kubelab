import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Box,
  BookOpen,
  Trophy,
  PanelsTopLeft,
  CircleHelp,
  ChevronDown,
  ChevronRight,
  Plus,
  Pause,
  Play,
  RotateCcw,
  Minus,
  Maximize,
  SlidersHorizontal,
  Activity,
  ServerCrash,
  Scaling,
  RefreshCw,
  ScrollText,
  ChartNoAxesColumn,
  X,
  GraduationCap,
  Trash2,
  OctagonX,
  Server,
  Boxes,
} from "lucide-react";
import "@fontsource-variable/inter";
import Map, { colors } from "./Map";
import {
  initial,
  log,
  step,
  ready,
  cpu,
  app,
  toggle,
  remove,
  pods,
} from "./engine";
import "./style.css";

const actions = [
  [
    "Kill pod",
    OctagonX,
    "#e64e60",
    "Delete one pod. Its ReplicaSet will create a replacement to restore the desired count.",
  ],
  [
    "Fail node",
    ServerCrash,
    "#eb841f",
    "Simulate a worker outage. Pods are evicted and replacements run on healthy nodes. Select a failed node to restore it.",
  ],
  [
    "Autoscale",
    Scaling,
    "#138cce",
    "The Horizontal Pod Autoscaler checks demand every four seconds and adjusts replicas from 1 to 9. Raise traffic to see it scale up.",
  ],
  [
    "Rolling update",
    RefreshCw,
    "#7752ed",
    "Start a new version one pod at a time. Each new pod must be ready before an old one is removed.",
  ],
];
const lessons = [
  [
    "Follow a request",
    [
      "Select Ingress at the top of the map.",
      "Select a service to see its ready endpoints.",
      "Select the side of a pod, then inspect its container.",
    ],
    ["Ingress", "Service", "Container"],
  ],
  [
    "Self-healing",
    [
      "Choose Kill pod and delete any replica.",
      "Watch the scheduler replace it. Wait for all replicas to become ready.",
    ],
    ["kill", "recovered"],
  ],
  [
    "Scale with demand",
    [
      "Enable Autoscale for frontend at 65% CPU.",
      "Move traffic to 900 req/s to exceed the CPU target. Wait for the autoscaler.",
    ],
    ["auto", "scale"],
  ],
  [
    "Survive an outage",
    [
      "Fail any worker node.",
      "Wait for all replicas on the remaining nodes.",
      "Restore the failed worker.",
    ],
    ["fail", "rescheduled", "restore"],
  ],
];
const challenges = [
  [
    "Ship a new app",
    "Deploy a third app and finish a rolling update of that app.",
    (s) =>
      s.apps
        .slice(2)
        .some((a) => a.version > 1 && !a.rolling && ready(s, a) === a.count),
  ],
  [
    "Peak hour",
    "Handle 800 req/s or more with autoscaling on both original apps. Keep each at or below 65% CPU with all replicas ready.",
    (s) =>
      s.traffic >= 800 &&
      s.apps
        .slice(0, 2)
        .every((a) => a.hpa && cpu(s, a) <= 65 && ready(s, a) === a.count),
  ],
  [
    "One worker left",
    "Keep all six initial pods ready on a single healthy worker.",
    (s) =>
      s.nodes.filter(Boolean).length === 1 &&
      s.apps.slice(0, 2).every((a) => ready(s, a) === 3),
  ],
];
const tips = {
  Cluster:
    "A cluster combines worker nodes under a control plane. Controllers compare the actual state with the desired state and work to close the gap.",
  Ingress:
    "An Ingress defines HTTP routing rules. Here a simulated ingress controller splits requests equally across application paths.",
  Service:
    "A Service gives changing pods a stable address. Only ready pods receive requests.",
  Node: "A worker machine runs pods. The scheduler chooses a healthy node for each new pod.",
  Pod: "A pod is the smallest unit Kubernetes schedules. Its containers share networking and can share storage.",
  Container:
    "A container runs an application process from an image. This lab runs one container per pod.",
};
function App() {
  const state = useRef(null);
  if (!state.current) state.current = initial();
  const s = state.current;
  const [, render] = useState(0),
    refresh = () => render((n) => n + 1);
  const [mode, setMode] = useState(false),
    [speed, setSpeed] = useState(1),
    [zoom, setZoom] = useState(1),
    [metrics, setMetrics] = useState(false),
    [modal, setModal] = useState(null),
    [task, setTask] = useState(null),
    [which, setWhich] = useState(0),
    [expanded, setExpanded] = useState(false);
  const [title, obj] = modal || [],
    a = s.apps[which] || s.apps[0];
  const close = () => setModal(null);
  function open(name, data) {
    if (!task || typeof task[2] === "function" || task[2][index] === name)
      s.done[name] = true;
    setWhich(0);
    setModal([name, data]);
  }
  useEffect(() => {
    let timer = setInterval(() => {
      if (!s.paused) {
        step(s);
        refresh();
      }
    }, 1000 / speed);
    return () => clearInterval(timer);
  }, [speed, s]);
  useEffect(() => {
    function esc(e) {
      if (e.key === "Escape") {
        if (modal) close();
        else setExpanded(false);
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [modal]);
  function reset(t = null) {
    state.current = initial();
    setTask(t);
    setZoom(1);
    setSpeed(1);
    setExpanded(false);
    close();
    refresh();
  }
  function act(fn) {
    fn();
    close();
    refresh();
  }
  function kill(p) {
    act(() => {
      remove(s, p);
      s.done.kill = true;
      s.done.recovered = false;
      log(
        s,
        "Pod",
        p.app + "-" + p.id + " deleted · ReplicaSet needs a replacement",
      );
    });
  }
  function node(i) {
    act(() => {
      toggle(s, i);
      if (s.nodes[i] && s.done.rescheduled) s.done.restore = true;
    });
  }
  const running = s.pods.filter((p) => !p.wait).length;
  const nodes = s.nodes.filter(Boolean).length;
  s.rate = speed;
  const overload = s.apps.some(
    (x) => s.traffic / s.apps.length > ready(s, x) * 100,
  );
  const healthy =
    nodes === 3 && s.apps.every((x) => ready(s, x) === x.count && !x.rolling);
  const challenge = task?.length === 3 && typeof task[2] === "function";
  const index = task && !challenge ? task[2].findIndex((k) => !s.done[k]) : 0;
  const complete = task && (challenge ? task[2](s) : index === -1);
  const choose = (
    <label>
      Application
      <select value={which} onChange={(e) => setWhich(+e.target.value)}>
        {s.apps.map((x, i) => (
          <option key={i} value={i}>
            {x.name} · v{x.version}
          </option>
        ))}
      </select>
    </label>
  );
  function dialog() {
    if (title === "Tutorials" || title === "Challenges")
      return (
        <>
          <p>Start with a fresh cluster. Your current simulation will reset.</p>
          {(title === "Tutorials" ? lessons : challenges).map((t) => (
            <button className="row" key={t[0]} onClick={() => reset(t)}>
              {t[0]}{" "}
              <small>
                {typeof t[1] === "string" ? "Start" : t[1].length + " steps"}
              </small>
              <ChevronRight />
            </button>
          ))}
        </>
      );
    if (title === "Help")
      return (
        <>
          <p>
            Select any resource to inspect it. The white box on a pod opens its
            container. Animated dots trace requests to ready pods.
          </p>
          <p>
            Beginner mode explains each resource. Advanced mode adds version
            labels, manual scaling and CPU targets.
          </p>
          <p>
            Time is compressed. Pausing freezes controllers while you edit the
            cluster. This simulation runs locally and resets on reload.
          </p>
          <button className="primary" onClick={() => open("Tutorials")}>
            Explore tutorials
          </button>
        </>
      );
    if (title === "Reset cluster")
      return (
        <>
          <p>
            Restore three nodes and six pods? This clears the event log and
            active exercise.
          </p>
          <button className="primary" onClick={() => reset()}>
            Reset cluster
          </button>
        </>
      );
    if (title === "Deploy app")
      return s.apps.length >= 4 ? (
        <p>
          This lab supports four applications. Reset the cluster to start again.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let f = new FormData(e.target),
              name = f.get("name");
            if (s.apps.some((x) => x.name === name)) {
              e.target.elements.name.setCustomValidity("Choose a unique name");
              e.target.reportValidity();
              return;
            }
            act(() => {
              s.apps.push(app(name, +f.get("count")));
              log(
                s,
                "Deployment",
                name + " created · service and ingress route configured",
              );
            });
          }}
        >
          <label>
            Application name
            <input
              required
              name="name"
              defaultValue={s.apps.length === 2 ? "checkout" : "orders"}
              onInput={(e) => e.target.setCustomValidity("")}
              pattern="[a-z][a-z0-9]{0,11}"
              title="Up to 12 lowercase letters or digits, starting with a letter"
            />
          </label>
          <label>
            Replicas
            <input
              type="number"
              name="count"
              required
              min="1"
              max="9"
              defaultValue="2"
            />
          </label>
          <p>
            Each replica runs one container. A matching Service and Ingress path
            will be added.
          </p>
          <button className="primary">Deploy app</button>
        </form>
      );
    let desc = actions.find((x) => x[0] === title)?.[3] || tips[title];
    return (
      <>
        <p>{desc}</p>
        {title === "Cluster" && (
          <>
            <p>
              {nodes} of 3 workers ready · {running} running pods
            </p>
            {s.apps.map((x) => (
              <button
                key={x.name}
                className="row"
                onClick={() => open("Service", x)}
              >
                {x.name}{" "}
                <small>
                  {ready(s, x)} / {x.count} ready
                </small>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {title === "Ingress" &&
          s.apps.map((x) => (
            <button
              className="row"
              key={x.name}
              onClick={() => open("Service", x)}
            >
              /{x.name} → {x.name}-svc <ChevronRight />
            </button>
          ))}
        {title === "Service" && (
          <>
            <h3>{obj.name}-svc</h3>
            <p>ClusterIP · port 80 → 8080 · {ready(s, obj)} ready endpoints</p>
            {mode && (
              <label>
                Desired replicas {obj.hpa ? "(managed by HPA)" : ""}
                <select
                  value={obj.count}
                  disabled={obj.hpa || obj.rolling}
                  onChange={(e) => {
                    obj.count = +e.target.value;
                    log(
                      s,
                      "Deployment",
                      obj.name + " desired count set to " + obj.count,
                    );
                    refresh();
                  }}
                >
                  {Array.from({ length: 9 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        {title === "Node" && (
          <button className="primary" onClick={() => node(obj)}>
            {s.nodes[obj] ? "Fail" : "Restore"} node-0{obj + 1}
          </button>
        )}
        {["Kill pod", "Node", "Service"].includes(title) &&
          (!s.pods.length ? (
            <p>No pods available. Restore a worker to resume scheduling.</p>
          ) : (
            s.pods
              .filter((p) =>
                title === "Node"
                  ? p.node === obj
                  : title === "Service"
                    ? p.app === obj.name
                    : true,
              )
              .map((p) => (
                <button
                  className="row"
                  key={p.id}
                  onClick={() =>
                    title === "Kill pod" ? kill(p) : open("Pod", p)
                  }
                >
                  {p.app}-{p.id}{" "}
                  <small>
                    {p.wait ? "Starting" : "Ready"} · node-0{p.node + 1}
                  </small>
                  {title === "Kill pod" ? <Trash2 /> : <ChevronRight />}
                </button>
              ))
          ))}
        {["Container", "Pod"].includes(title) && (
          <>
            <h3>
              {obj.app}-{obj.id}
            </h3>
            <p>
              node-0{obj.node + 1} ·{" "}
              {s.pods.includes(obj)
                ? obj.wait
                  ? "Starting"
                  : "Running"
                : "Terminated"}{" "}
              · Image {obj.app}:v{obj.version}
            </p>
            {title === "Pod" ? (
              <>
                <button className="row" onClick={() => open("Container", obj)}>
                  Inspect container <Box />
                </button>
                <button
                  disabled={!s.pods.includes(obj)}
                  onClick={() => kill(obj)}
                >
                  Kill pod
                </button>
              </>
            ) : (
              <p>
                Port 8080 · CPU request 100m · Usage{" "}
                {obj.wait || !s.pods.includes(obj)
                  ? 0
                  : cpu(
                      s,
                      s.apps.find((x) => x.name === obj.app),
                    )}
                m
              </p>
            )}
          </>
        )}
        {title === "Fail node" &&
          s.nodes.map((ok, i) => (
            <button className="row" key={i} onClick={() => node(i)}>
              node-0{i + 1} <small>{ok ? "Fail" : "Restore"}</small>
              <Server />
            </button>
          ))}
        {title === "Rolling update" && (
          <>
            {choose}
            <button
              className="primary"
              disabled={a.rolling}
              onClick={() =>
                act(() => {
                  a.version++;
                  a.rolling = true;
                  log(
                    s,
                    "Deployment",
                    a.name + " rolling update started · v" + a.version,
                  );
                })
              }
            >
              {a.rolling
                ? "Update in progress"
                : "Roll out v" + (a.version + 1)}
            </button>
          </>
        )}
        {title === "Autoscale" && (
          <>
            {choose}
            <p>
              Target CPU {a.target}% · Current CPU {cpu(s, a)}%
            </p>
            {mode && (
              <input
                type="range"
                aria-label="Target CPU"
                min="20"
                max="90"
                value={a.target}
                onChange={(e) => {
                  a.target = +e.target.value;
                  refresh();
                }}
              />
            )}
            <button
              className="primary"
              onClick={() =>
                act(() => {
                  a.hpa = !a.hpa;
                  if (a.hpa) s.done.auto = true;
                  log(
                    s,
                    "Autoscaler",
                    a.name + " autoscaling " + (a.hpa ? "enabled" : "disabled"),
                  );
                })
              }
            >
              {a.hpa ? "Disable" : "Enable"} autoscaling
            </button>
          </>
        )}
      </>
    );
  }
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <Boxes size={35} strokeWidth={2.2} />
            KubeLab
          </div>
          <nav>
            {[
              ["Simulator", PanelsTopLeft],
              ["Tutorials", BookOpen],
              ["Challenges", Trophy],
            ].map(([n, I], i) => (
              <button
                key={n}
                className={!i ? "active" : ""}
                onClick={() => (i ? open(n) : close())}
              >
                <I />
                {n}
              </button>
            ))}
          </nav>
          <div className="mode">
            <GraduationCap />
            <select
              aria-label="Learning mode"
              value={+mode}
              onChange={(e) => setMode(!!+e.target.value)}
            >
              <option value="0">Beginner</option>
              <option value="1">Advanced</option>
            </select>
            <ChevronDown size={15} />
          </div>
          <button
            className="plain"
            aria-label="Help"
            onClick={() => open("Help")}
          >
            <CircleHelp size={21} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="toolbar">
          <h1>Cluster playground</h1>
          <span
            className={
              "status " + (overload || !healthy || s.paused ? "warn" : "")
            }
          >
            <i />
            {s.paused
              ? "Paused"
              : !nodes
                ? "Offline"
                : healthy
                  ? overload
                    ? "Overloaded"
                    : "Running"
                  : nodes < 3
                    ? "Degraded"
                    : "Updating"}
          </span>
          <div className="tools">
            <button
              title="Reset cluster"
              aria-label="Reset cluster"
              onClick={() => open("Reset cluster")}
            >
              <RotateCcw />
            </button>
            <div className="pair">
              <button
                onClick={() => {
                  s.paused = !s.paused;
                  refresh();
                }}
              >
                {s.paused ? <Play /> : <Pause />}
                {s.paused ? "Resume" : "Pause"}
              </button>
              <label>
                {speed}x <ChevronDown size={14} />
                <select
                  aria-label="Simulation speed"
                  value={speed}
                  onChange={(e) => setSpeed(+e.target.value)}
                >
                  {[0.5, 1, 2, 4].map((x) => (
                    <option key={x} value={x}>
                      {x}x
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button className="primary" onClick={() => open("Deploy app")}>
              <Plus />
              Deploy app
            </button>
          </div>
        </div>
        {task && (
          <div className="task">
            <strong>{task[0]}</strong>
            {complete
              ? "Completed!"
              : challenge
                ? task[1]
                : index + 1 + ". " + task[1][index]}
            <button
              className="plain"
              aria-label="End exercise"
              onClick={() => setTask(null)}
            >
              <X />
            </button>
          </div>
        )}
        <div className="grid">
          <section className={"map " + (expanded ? "expanded" : "")}>
            <div className="mapbar">
              <button className="plain" onClick={() => open("Cluster")}>
                <Layers />
                demo-cluster
                <ChevronDown size={15} />
              </button>
              <span>
                {s.nodes.length} nodes <b>·</b> {s.pods.length} pods
              </span>
              <div className="zoom">
                <button
                  aria-label="Zoom out"
                  disabled={zoom <= 0.7}
                  onClick={() => setZoom(zoom - 0.15)}
                >
                  <Minus />
                </button>
                <button onClick={() => setZoom(1)}>
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  aria-label="Zoom in"
                  disabled={zoom > 1.9}
                  onClick={() => setZoom(zoom + 0.15)}
                >
                  <Plus />
                </button>
              </div>
              <button
                aria-label="Expand map"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <X /> : <Maximize />}
              </button>
            </div>
            <div className="scroll">
              <div style={{ width: zoom * 100 + "%", margin: "auto" }}>
                <Map s={s} open={open} advanced={mode} />
              </div>
            </div>
            <div className="legend">
              {s.apps.map((x, i) => (
                <button key={i} onClick={() => open("Service", x)}>
                  <i style={{ background: colors[i] }} />
                  {x.name}
                </button>
              ))}
              <span>
                <i />
                Ready
              </span>
              <span>
                <i />
                Starting
              </span>
            </div>
          </section>
          <section className="controls">
            <h2>
              <SlidersHorizontal />
              Simulation controls
            </h2>
            <div className="traffic">
              <div>
                <Activity />
                Traffic{" "}
                <strong>
                  {s.traffic} <small>req/s</small>
                </strong>
              </div>
              <input
                aria-label="Traffic"
                style={{ "--fill": s.traffic / 10 + "%" }}
                type="range"
                min="0"
                max="1000"
                step="10"
                value={s.traffic}
                onChange={(e) => {
                  s.traffic = +e.target.value;
                  refresh();
                }}
                onPointerUp={() => {
                  refresh();
                  log(
                    s,
                    "Ingress",
                    "Traffic set to " + s.traffic + " requests per second",
                  );
                }}
                onKeyUp={() => {
                  refresh();
                  log(
                    s,
                    "Ingress",
                    "Traffic set to " + s.traffic + " requests per second",
                  );
                }}
              />
              <div className="limits">
                0<span>1,000</span>
              </div>
            </div>
            <h4>Actions</h4>
            {actions.map(([label, I, c]) => (
              <button
                className="action"
                key={label}
                onClick={() => open(label)}
              >
                <span style={{ color: c, background: c + "13" }}>
                  <I size={19} />
                </span>
                {label}
                {label === "Autoscale" && s.apps.some((x) => x.hpa) && <i />}
                <ChevronRight />
              </button>
            ))}
          </section>
        </div>
        {mode && (
          <section className="pod-view" aria-labelledby="pod-view-title">
            <h2 id="pod-view-title">Simulated kubectl get pods</h2>
            <p id="pod-view-description">
              Read-only simulation · one container per pod · updates with the map.
            </p>
            <div
              className="pod-table-scroll"
              role="region"
              aria-label="Simulated pod table"
              aria-describedby="pod-view-description"
              tabIndex={0}
            >
              <table>
                <caption>Current simulated pods</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Ready</th>
                    <th scope="col">Status</th>
                    <th scope="col">Worker</th>
                  </tr>
                </thead>
                <tbody>
                  {s.pods.map((p) => (
                    <tr key={p.id}>
                      <th scope="row">{p.app}-{p.id}</th>
                      <td>{p.wait ? "0/1" : "1/1"}</td>
                      <td>{p.wait ? "Starting" : "Running"}</td>
                      <td>node-0{p.node + 1}</td>
                    </tr>
                  ))}
                  {!s.pods.length && (
                    <tr>
                      <td colSpan={4}>No simulated pods. Restore a worker to resume scheduling.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <section className="events">
          <div className="tabs">
            <button
              className={!metrics ? "active" : ""}
              onClick={() => setMetrics(false)}
            >
              <ScrollText />
              Event log
            </button>
            <button
              className={metrics ? "active" : ""}
              onClick={() => setMetrics(true)}
            >
              <ChartNoAxesColumn />
              Metrics
            </button>
            <span>
              <i />
              {s.paused ? "Paused" : "Live"}
            </span>
            <button
              title="Clear log"
              aria-label="Clear log"
              hidden={metrics}
              onClick={() => {
                s.events = [];
                refresh();
              }}
            >
              <Trash2 />
            </button>
          </div>
          <div className="history">
            {metrics ? (
              s.apps.map((x) => (
                <div key={x.name}>
                  {x.name} · {ready(s, x)}/{x.count} ready · CPU {cpu(s, x)}% ·{" "}
                  {Math.min(
                    ready(s, x) * 100,
                    s.traffic / s.apps.length,
                  ).toFixed(0)}{" "}
                  req/s served · HPA {x.hpa ? "on" : "off"}
                </div>
              ))
            ) : s.events.length ? (
              s.events.map((e, i) => (
                <div key={i}>
                  <time>{e.time}</time>
                  <small className={e.kind}>{e.kind}</small>
                  {e.message}
                </div>
              ))
            ) : (
              <p>No events yet</p>
            )}
          </div>
        </section>
        <footer>
          <a
            href="https://github.com/vinpuj/kubelab"
            target="_blank"
            rel="noopener noreferrer"
          >
            KubeLab on GitHub ↗
          </a>
          <a
            href="https://github.com/vinpuj/kubelab/issues/1"
            target="_blank"
            rel="noopener noreferrer"
          >
            Community Q&amp;A
          </a>
          <a
            href="https://github.com/vinpuj/kubelab/contribute"
            target="_blank"
            rel="noopener noreferrer"
          >
            Find a first issue
          </a>
        </footer>
      </main>
      {modal && (
        <dialog
          key={title}
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={close}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <article>
            <h2>
              {title}
              <button className="plain" aria-label="Close" onClick={close}>
                <X />
              </button>
            </h2>
            {dialog()}
          </article>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
