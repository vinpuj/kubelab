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
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Pause");
  for (let i = 1; i <= 3; i++) {
    await click("Fail node");
    await row("node-0" + i);
  }
  await p.getByRole("button", { name: "Metrics", exact: true }).focus();
  await p.keyboard.press("Enter");
  assert.equal(
    await p
      .locator(".history > div")
      .filter({ hasText: "CPU Unavailable" })
      .count(),
    2,
  );
  assert.ok(!(await p.locator(".task").innerText()).includes("Completed!"));
  await click("Autoscale");
  await p.getByText(/Current CPU Unavailable/).waitFor();
  await click("Close");
  await click("Fail node");
  await row("node-03");
  await click("Resume");
  await done();
  assert.equal(
    await p
      .locator(".history > div")
      .filter({ hasText: "CPU Unavailable" })
      .count(),
    0,
  );
  await p.setViewportSize({ width: 1360, height: 900 });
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
