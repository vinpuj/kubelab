import React, { useEffect, useState } from "react";

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}
import { Globe, Network, Box } from "lucide-react";
export const colors = ["#6355ef", "#0da99d", "#ea893b", "#cf51a3"];
const palette = [
  ["#a89aff", "#8270ff", "#7565f8", "#4832cd"],
  ["#64e3cf", "#2bc2b6", "#16bfae", "#00887f"],
  ["#ffce80", "#ffa246", "#f59236", "#bd570b"],
  ["#ffb8df", "#eb79bf", "#cc51a3", "#a03085"],
];
function interactive(label, fn) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: fn,
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        fn(e);
      }
    },
    className: "hit",
  };
}
function Cube({ i, p, open }) {
  return (
    <g className={p.wait ? "starting" : "appear"}>
      <g {...interactive("Pod " + p.app + "-" + p.id, () => open("Pod", p))}>
        <ellipse
          cy="28"
          rx="33"
          ry="11"
          fill={colors[i]}
          opacity=".18"
          filter="url(#blur)"
        />
        <path
          fill={"url(#side" + i + ")"}
          d="M-32 -16 L32 -16 V15 Q32 19 28 21 L4 33 Q0 35 -4 33 L-28 21 Q-32 19 -32 15Z"
        />
        <path
          d="M0 1L32 -16V15Q32 19 28 21L4 33Q2 34 0 34Z"
          fill="#141563"
          opacity=".18"
        />
        <path
          d="M-32 -16 Q-32 -18 -28 -20 L-4 -32 Q0 -34 4 -32 L28 -20 Q36 -16 28 -12 L4 1 Q0 3 -4 1 L-28 -12 Q-32 -14 -32 -16Z"
          fill={"url(#top" + i + ")"}
          stroke="white"
          strokeOpacity=".6"
        />
        <path d="M0 2V33" stroke="white" opacity=".4" />
        <g
          {...interactive("Container in " + p.app + "-" + p.id, (e) => {
            e.stopPropagation();
            open("Container", p);
          })}
        >
          <rect x="-22" y="-29" width="44" height="26" fill="transparent" />
          <Box
            x="-12"
            y="-12"
            width="24"
            height="24"
            transform="translate(0 -16) scale(1 .8)"
            color="white"
            strokeWidth="2"
          />
        </g>
        <circle
          cx="22"
          cy="10"
          r="3.3"
          stroke="white"
          strokeWidth="1.4"
          fill={p.wait ? "#ffbd38" : "#46f4ac"}
        />
      </g>
    </g>
  );
}
export default function Map({ s, open, advanced }) {
  const reducedMotion = usePrefersReducedMotion();
  let groups = s.nodes.map((_, i) =>
    s.pods
      .filter((p) => p.node === i)
      .sort(
        (a, b) =>
          s.apps.findIndex((x) => x.name === a.app) -
          s.apps.findIndex((x) => x.name === b.app),
      ),
  );
  const rows = Math.max(
    1,
    ...groups.map((g) => (g.length <= 2 ? 1 : Math.ceil(g.length / 3))),
  );
  let dy = (rows - 1) * 76;
  const serviceX = (i) =>
    430 + (i - (s.apps.length - 1) / 2) * Math.min(330, 820 / s.apps.length);
  const nodeX = (i) => 155 + 275 * i;
  function flow(x, y, X, Y, c, key) {
    let d =
      "M" +
      x +
      " " +
      y +
      " C" +
      x +
      " " +
      (y + (Y - y) * 0.57) +
      " " +
      X +
      " " +
      (Y - (Y - y) * 0.57) +
      " " +
      X +
      " " +
      Y;
    return (
      <g key={key}>
        <path
          d={d}
          fill="none"
          stroke={c}
          strokeWidth="1.6"
          strokeDasharray="5 5"
          opacity=".62"
        />
        {!!s.traffic && !reducedMotion && (
          <circle r="3.6" fill={c}>
            <animateMotion
              dur={
                Math.max(0.65, (2.8 - s.traffic / 300) / (s.rate || 1)) + "s"
              }
              repeatCount="indefinite"
              path={d}
            />
          </circle>
        )}
      </g>
    );
  }
  return (
    <svg
      className="diagram"
      viewBox={"0 0 860 " + (405 + dy)}
      ref={(el) => {
        if (el) el.setAttribute("data-paused", s.paused || false);
        if (el) s.paused ? el.pauseAnimations() : el.unpauseAnimations();
      }}
    >
      <defs>
        <filter id="blur">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        {palette.map((a, i) => (
          <React.Fragment key={i}>
            {["top", "side"].map((name, j) => (
              <linearGradient key={name} id={name + i} x2=".85" y2="1">
                <stop stopColor={a[2 * j]} />
                <stop offset="1" stopColor={a[2 * j + 1]} />
              </linearGradient>
            ))}
          </React.Fragment>
        ))}
        <linearGradient id="plate" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#e8edfa" />
        </linearGradient>
      </defs>
      {s.apps.map((a, i) => (
        <g key={a.name}>
          {flow(430, 60, serviceX(i), 119, "#7765f1", "in")}
          {groups.map(
            (g, j) =>
              g.some((p) => p.app === a.name && !p.wait) &&
              flow(
                serviceX(i),
                157,
                nodeX(j) +
                  (g.length === 2 ? (g[0].app === a.name ? -43 : 43) : 0),
                259,
                colors[i],
                j,
              ),
          )}
        </g>
      ))}
      <g
        transform="translate(430 38)"
        {...interactive("Ingress", () => open("Ingress"))}
      >
        <rect
          className="chip"
          x="-76"
          y="-23"
          width="152"
          height="46"
          rx="12"
        />
        <Globe x="-54" y="-12" color="#5952e9" />
        <text x="12" y="5.5">
          Ingress
        </text>
      </g>
      {s.apps.map((a, i) => (
        <g
          key={a.name}
          transform={"translate(" + serviceX(i) + " 137)"}
          {...interactive(a.name + " service", () => open("Service", a))}
        >
          <rect
            x="-93"
            y="-22"
            width="186"
            height="44"
            rx="11"
            className="chip"
            style={{ stroke: colors[i] + "66" }}
          />
          <Network x="-78" y="-11" size={22} color={colors[i]} />
          <text x="14" y="5" fontSize={a.name.length > 9 ? 13 : 15}>
            {a.name}-svc
          </text>
        </g>
      ))}
      {groups.map((g, j) => {
        let h = dy;
        return (
          <g key={j} transform={"translate(" + nodeX(j) + " 288)"}>
            <g {...interactive("node-0" + (j + 1), () => open("Node", j))}>
              <g opacity={s.nodes[j] ? 1 : 0.45}>
                <defs>
                  <path
                    id={"base" + j}
                    d={`M-117 -6 L-16 -45 Q0 -51 16 -45 L117 -6 Q125 -3 125 2 V${2 + h} Q125 ${6 + h} 117 ${9 + h} L16 ${50 + h} Q0 ${56 + h} -16 ${50 + h} L-117 ${9 + h} Q-125 ${6 + h} -125 ${2 + h} V2 Q-125 -3 -117 -6`}
                  />
                </defs>
                <use
                  href={"#base" + j}
                  fill="#b2bed9"
                  transform={"translate(0 " + 16 + ")"}
                  filter="url(#blur)"
                  opacity=".55"
                />
                {[12, 9, 5, 0].map((y, i) => (
                  <use
                    key={y}
                    href={"#base" + j}
                    transform={"translate(0 " + y + ")"}
                    style={{
                      fill: ["#aab7d5", "#d5dff4", "#c4cfe9", "url(#plate)"][i],
                      stroke: "#b9c6e3",
                      filter: "none",
                      opacity: 1,
                    }}
                  />
                ))}
              </g>
              <rect
                x="-62"
                y={69 + dy}
                width="124"
                height="36"
                rx="10"
                fill="transparent"
              />
              <circle
                cx="-44"
                cy={86 + dy}
                r="5"
                fill={s.nodes[j] ? "#19b77e" : "#ed5661"}
              />
              <text x="9" y={91 + dy}>
                node-0{j + 1}
              </text>
              {!s.nodes[j] && (
                <text fill="#dc3846" y="6">
                  NotReady
                </text>
              )}
            </g>
            {g.map((p, k) => {
              let n =
                g.length <= 2
                  ? g.length
                  : Math.min(3, g.length - 3 * Math.floor(k / 3));
              return (
                <g
                  key={p.id}
                  transform={`translate(${((k % 3) - (n - 1) / 2) * (n === 3 ? 69 : 86)} ${-28 + 76 * Math.floor(k / 3)})`}
                >
                  <Cube
                    p={p}
                    i={s.apps.findIndex((a) => a.name === p.app)}
                    open={open}
                  />
                  {advanced && (
                    <text y="48" style={{ fontSize: 12 }}>
                      #{p.id} · v{p.version}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
