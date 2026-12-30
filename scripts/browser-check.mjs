import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const path = process.env.CHROME_PATH;
const b = await chromium.launch(
  path ? { executablePath: path } : { channel: "chrome" },
);
try {
  let p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (err) => {
    console.error(err);
    process.exitCode = 1;
  });
  await p.context().setOffline(true);
  await p.setContent(
    (await import("node:fs")).readFileSync("dist/KubeLab.html", "utf8"),
  );
  let click = async (name) =>
    p.getByRole("button", { name, exact: true }).click();
  let row = async (text) =>
    p.locator("dialog .row").filter({ hasText: text }).first().click();
  let done = async () => {
    await p.locator(".task").filter({ hasText: "Completed!" }).waitFor();
    console.log(await p.locator(".task").innerText());
  };
  async function exercise(name, tab = "Tutorials") {
    await click(tab);
    await row(name);
    await p.getByLabel("Simulation speed").selectOption("4");
  }
  await exercise("Follow");
  await click("Ingress");
  await row("frontend");
  await row("frontend-");
  await row("Inspect");
  await click("Close");
  await done();
  await exercise("Self-healing");
  await click("Kill pod");
  await row("frontend");
  await done();
  await exercise("Scale with");
  await click("Autoscale");
  await click("Enable autoscaling");
  await p.getByLabel("Traffic", { exact: true }).press("End");
  await done();
  await exercise("Survive");
  await click("Fail node");
  await row("node-01");
  await p.getByText("3. Restore", { exact: false }).waitFor();
  await click("Fail node");
  await row("Restore");
  await done();
  await exercise("Ship", "Challenges");
  await click("Deploy app");
  await p.locator("dialog .primary").click();
  await click("Rolling update");
  await p.locator("dialog select").selectOption("2");
  await click("Roll out v2");
  await done();
  await exercise("Peak", "Challenges");
  for (let i = 0; i < 2; i++) {
    await click("Autoscale");
    await p.locator("dialog select").selectOption(String(i));
    await click("Enable autoscaling");
  }
  await p.getByLabel("Traffic", { exact: true }).press("End");
  await done();
  await exercise("One worker", "Challenges");
  for (let i = 1; i <= 2; i++) {
    await click("Fail node");
    await row("node-0" + i);
  }
  await done();
  await click("Pause");
  await click("Resume");
  await p.getByLabel("Learning mode").selectOption("1");
  await click("Reset cluster");
  await p.locator("dialog .primary").click();
  await click("Pause");
  const podTable = p.getByRole("table", { name: "Current simulated pods" });
  async function comparePods() {
    const rows = await podTable.locator("tbody tr").evaluateAll((rows) =>
      rows.map((r) => Array.from(r.cells, (c) => c.textContent)),
    );
    assert.ok(rows.length > 0);
    await click("Kill pod");
    const listed = await p.locator("dialog .row").allTextContents();
    assert.equal(rows.length, listed.length);
    for (const [name, readiness, status, worker] of rows) {
      assert.equal(readiness, status === "Starting" ? "0/1" : "1/1");
      assert.ok(["Starting", "Running"].includes(status));
      const expected = `${name} ${status === "Starting" ? "Starting" : "Ready"} · ${worker}`;
      assert.ok(listed.some((text) => text.replace(/\s+/g, " ").trim() === expected), expected);
    }
    await click("Close");
    const mapSummary = await p.locator(".mapbar > span").textContent();
    assert.ok(mapSummary.includes(`${rows.length} pods`));
    return rows;
  }
  const startup = await comparePods();
  assert.equal(startup.length, 6);
  await p.getByLabel("Learning mode").selectOption("0");
  assert.equal(await podTable.count(), 0);
  await p.getByLabel("Learning mode").selectOption("1");
  const region = p.getByRole("region", { name: "Simulated pod table" });
  await region.focus();
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("Tab");
  assert.equal(await region.evaluate((el) => el === document.activeElement), true);
  await click("Fail node");
  await row("node-01");
  const failed = await comparePods();
  assert.ok(failed.every((cells) => cells[3] !== "node-01"));
  assert.ok(failed.length < startup.length);
  await click("Resume");
  await p.waitForFunction(() => {
    const rows = Array.from(document.querySelectorAll(".pod-view tbody tr"));
    return rows.length === 6 && rows.every((r) => r.cells[1].textContent === "1/1");
  });
  await click("Pause");
  await comparePods();
  await click("Rolling update");
  await click("Roll out v2");
  await click("Resume");
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll(".pod-view tbody tr")).some(
      (r) => r.cells[2].textContent === "Starting",
    ),
  );
  await click("Pause");
  const rolling = await comparePods();
  assert.ok(rolling.some((cells) => cells[1] === "0/1"));
  await click("Resume");
  await p.getByText("frontend rolling update complete", { exact: false }).waitFor().catch(async () => {
    // Completion wording belongs to the engine; the action exposes rollout state.
    await click("Rolling update");
    await p.getByRole("button", { name: "Roll out v3", exact: true }).waitFor();
    await click("Close");
  });
  await click("Pause");
  const completed = await comparePods();
  assert.equal(completed.length, 6);
  assert.ok(completed.every((cells) => cells[1] === "1/1"));
  for (let width of [360, 390, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    assert.ok(
      await p.evaluate(() => document.body.scrollWidth <= window.innerWidth),
      "Page overflows at " + width + "px",
    );
    await p.getByRole("link", { name: "Community Q&A" }).waitFor();
  }
} finally {
  await b.close();
}
