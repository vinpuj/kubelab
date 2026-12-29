import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const map = readFileSync(new URL("./Map.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

test("traffic markers stop moving under prefers-reduced-motion", () => {
  assert.match(map, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/);
  assert.match(map, /addEventListener\("change"/);
  // The moving marker is gated, but the static dashed routing path stays.
  assert.match(map, /!!s\.traffic && !reducedMotion/);
  assert.match(map, /strokeDasharray="5 5"/);
});

test("pop and pulse animations are disabled under reduced motion", () => {
  const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(block, /\.appear/);
  assert.match(block, /\.starting/);
  assert.match(block, /animation: none/);
});
