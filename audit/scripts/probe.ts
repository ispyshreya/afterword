// Audit probe: launches the built game with an isolated temporary save profile,
// re-checks the defects the first audit found at runtime, and captures
// screenshots. Each section prints PASS or FAIL with its name only; what the
// probe reads is written to runtime-probe.json, never to the console (it can
// contain story text, and CI logs are readable).
// Usage (from project root, after `npm run build`): npm run test:probe
// Writes to the git-ignored scratch folder by default; AFTERWORD_CAPTURE_TRACKED=1
// writes to audit/screenshots and audit/test-results (see scripts/capture-dirs.ts).
import { _electron as electron, Page, ElectronApplication } from "@playwright/test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureDir } from "../../scripts/capture-dirs";
import { passBoot } from "../../scripts/boot";
import { contentById } from "../../src/content";
import { pageUrl } from "../../src/content/media";
import { chapterNames } from "../../src/content/chapters";

let app: ElectronApplication, page: Page;
const out: Record<string, unknown> = {};
const errors: string[] = [];
const failures: string[] = [];
const shots = captureDir("probe");
const spoilerShots = captureDir("probeSpoilers");
const results = captureDir("probeResults");

/** One probe section: its failure is recorded and the probe moves on. */
async function section(name: string, body: () => Promise<boolean | void>) {
  try {
    const ok = (await body()) !== false;
    console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
    if (!ok) failures.push(name);
  } catch (e) {
    console.log(`FAIL ${name} (${String(e).split("\n")[0].slice(0, 120)})`);
    failures.push(name);
    await closeAll().catch(() => {});
  }
}
async function closeAll() {
  for (let i = 0; i < 20 && (await page.locator(".os-window").count()); i++) {
    await page
      .locator('.os-window.active .window-controls button[title="Close"]')
      .last()
      .click({ timeout: 3000 })
      .catch(() => page.keyboard.press("Escape"));
    await page.waitForTimeout(300);
  }
}
async function startMenu(name: string) {
  await page.locator(".taskbar .start").click();
  await page.locator(".start-menu .start-grid").getByRole("button", { name, exact: true }).click();
  await page.locator(".os-window.active").waitFor();
  await page.waitForTimeout(400);
}
async function debugJump(chapter: number) {
  await closeAll();
  await page.keyboard.press("Control+Shift+D");
  await page.locator(".debug-panel").waitFor();
  await page
    .locator(".debug-panel")
    .getByRole("button", { name: `${chapter} ${chapterNames[chapter]}`, exact: true })
    .click();
  await page.waitForTimeout(1200);
  if (await page.locator(".debug-panel").count())
    await page.locator(".debug-panel").getByRole("button", { name: "Close", exact: true }).click();
  // A chapter start can play its title card; wait for the desktop again.
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(1500);
  await closeAll();
}
async function cpuSample(label: string, seconds: number) {
  await app.evaluate(({ app }) => app.getAppMetrics());
  await page.waitForTimeout(seconds * 1000);
  const m = await app.evaluate(({ app }) =>
    app.getAppMetrics().map((p) => ({ type: p.type, cpu: p.cpu.percentCPUUsage, memKB: p.memory.workingSetSize })),
  );
  out["cpu_" + label] = m;
  return m.reduce((s, p) => s + p.cpu, 0);
}

async function run() {
  await mkdir(spoilerShots, { recursive: true });
  await mkdir(shots, { recursive: true });
  await mkdir(results, { recursive: true });
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = await mkdtemp(join(tmpdir(), "afterword-audit-"));
  app = await electron.launch({ args: ["."], env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<string, string> });
  page = await app.firstWindow();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.waitForLoadState("domcontentloaded");

  await section("portal, content warning and first boot reach the desktop", async () => {
    await page.getByRole("button", { name: "New assignment", exact: true }).waitFor();
    await page.waitForTimeout(800);
    out.windowSize = await page.evaluate(() => [innerWidth, innerHeight]);
    await page.screenshot({ path: `${shots}/01-main-menu.png` });
    await page.getByRole("button", { name: "New assignment", exact: true }).click();
    await page.screenshot({ path: `${shots}/02-content-warning.png` });
    await page.getByRole("button", { name: "I’m ready →", exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/03-boot.png` });
    await passBoot(page);
    await page.locator(".taskbar").waitFor();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${shots}/04-first-desktop-ch0.png` });
  });

  await section("idle CPU on the empty desktop stays low", async () => {
    await closeAll();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/05-empty-desktop-ch0.png` });
    const cpu = await cpuSample("idleDesktopNoWindows", 15);
    out.idleCpuPercent = cpu;
    // CI runners have no GPU, so the compositor runs in software there;
    // the limit then only catches a runaway loop.
    const limit = process.env.CI ? 150 : 25;
    console.log(`idle CPU ${cpu.toFixed(1)}% of one core (limit ${limit}%)`);
    return cpu < limit;
  });

  await section("a dragged window keeps its place when another closes; edges resize", async () => {
    await startMenu("Notes");
    await startMenu("Calendar");
    await startMenu("Snapshots");
    const target = page.locator('.os-window[data-app="Calendar"]');
    await target.locator(".titlebar").click({ position: { x: 60, y: 10 } });
    const bb = (await target.locator(".titlebar").boundingBox())!;
    await page.mouse.move(bb.x + 60, bb.y + 10);
    await page.mouse.down();
    await page.mouse.move(bb.x + 260, bb.y + 120, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    const dragged = await target.boundingBox();
    await page.locator('.os-window[data-app="Notes"] .window-controls button[title="Close"]').click();
    await page.waitForTimeout(700);
    const afterClose = await target.boundingBox();
    out.windowDrag = { dragged, afterOtherWindowClosed: afterClose };
    out.windowResizeHandles = await page.evaluate(
      () => document.querySelectorAll(".os-window [class*=resize-]").length,
    );
    await page.screenshot({ path: `${shots}/06-three-windows.png` });
    await closeAll();
    return (
      !!dragged && !!afterClose &&
      Math.abs(dragged.x - afterClose.x) < 2 && Math.abs(dragged.y - afterClose.y) < 2 &&
      (out.windowResizeHandles as number) >= 8
    );
  });

  await section("Notebook People tab at chapter 0 (recorded)", async () => {
    await startMenu("Notebook");
    await page.locator(".os-window.active").getByRole("tab", { name: "People", exact: true }).click();
    await page.waitForTimeout(400);
    out.peopleTabCh0 = await page.locator(".os-window.active .people-grid").innerText().catch(() => "(empty)");
    await page.screenshot({ path: `${spoilerShots}/S1-notebook-people-ch0.png` });
    await closeAll();
  });

  await section("browser tips page at chapter 0 (recorded)", async () => {
    await startMenu("Driftwood");
    await page.getByLabel("Cached website address").fill(pageUrl(contentById.web_tips));
    await page.getByRole("button", { name: "Go", exact: true }).click();
    await page.waitForTimeout(500);
    out.tipsPageCh0 = await page.locator(".os-window.active .tips-form").innerText();
    await page.screenshot({ path: `${spoilerShots}/S2-driftwood-tips-ch0.png` });
    await closeAll();
  });

  await section("a random word in the browser address bar opens no cached page", async () => {
    await startMenu("Driftwood");
    await page.getByLabel("Cached website address").fill("the");
    await page.getByRole("button", { name: "Go", exact: true }).click();
    await page.waitForTimeout(300);
    const heading = await page.locator(".os-window.active .reading-pane h1").first().innerText().catch(() => "(none)");
    out.driftwoodAddressThe = heading;
    await closeAll();
    return heading === "Driftwood is lost at sea.";
  });

  await section("Postbox drafts at chapter 1 (recorded)", async () => {
    await debugJump(1);
    await startMenu("Postbox");
    await page.locator(".os-window.active .app-sidebar").getByRole("button", { name: /^Drafts/ }).click();
    await page.waitForTimeout(300);
    await page.locator(".os-window.active .item-list .item").first().click();
    await page.waitForTimeout(400);
    out.draftCh1 = await page.locator(".os-window.active .reading-pane").innerText();
    await page.screenshot({ path: `${spoilerShots}/S3-postbox-draft-ch1.png` });
    await closeAll();
  });

  await section("Recycle Bin holds no numbered duplicate copies", async () => {
    await startMenu("Recycle Bin");
    await page.locator(".os-window.active").getByRole("button", { name: "Details", exact: true }).click();
    await page.waitForTimeout(400);
    const rows = (await page.locator(".os-window.active .file-details").first().innerText()).split("\n");
    out.recycleBinSample = rows.slice(0, 40);
    out.recycleBinSummary = await page.locator(".os-window.active .file-summary").first().innerText().catch(() => "");
    await page.screenshot({ path: `${shots}/07-recycle-bin-details-ch1.png` });
    await closeAll();
    return !rows.some((r) => /· copy \d+/.test(r));
  });

  await section("photo captions are varied", async () => {
    await startMenu("Snapshots");
    await page.waitForTimeout(600);
    const captions = await page.locator(".os-window.active .photo-grid .polaroid span").allInnerTexts();
    const counts: Record<string, number> = {};
    for (const c of captions) counts[c] = (counts[c] || 0) + 1;
    out.snapshotsCaptionCounts = counts;
    await page.screenshot({ path: `${shots}/08-snapshots-ch1.png` });
    await closeAll();
    const most = Math.max(0, ...Object.values(counts));
    out.snapshotsMostRepeatedCaption = most;
    return captions.length > 0 && most <= 3;
  });

  await section("incident report person list at chapter 5 (recorded)", async () => {
    await debugJump(5);
    await page.locator(".executor .tools-grid").getByRole("button", { name: "Incident Report", exact: true }).click();
    await page.waitForTimeout(500);
    out.incidentReportPeopleCh5 = await page.getByLabel("Person of interest").locator("option").allInnerTexts();
    await closeAll();
  });

  await section("corrupted desktops render; idle CPU recorded", async () => {
    await page.screenshot({ path: `${shots}/09-empty-desktop-ch5.png` });
    out.idleCpuCh5 = await cpuSample("idleDesktopCh5", 10);
    await debugJump(7);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${shots}/10-empty-desktop-ch7.png` });
  });

  out.errors = errors;
  out.failures = failures;
  await writeFile(join(results, "runtime-probe.json"), JSON.stringify(out, null, 2));
  console.log(`${errors.length ? "FAIL" : "PASS"} no renderer errors (${errors.length})`);
  await app.evaluate(({ app }) => app.exit());
  if (failures.length || errors.length) {
    console.log("PROBE FAILED:", failures.join("; "));
    process.exitCode = 1;
  } else console.log("ALL PROBE CHECKS PASSED");
}
run().catch(async (e) => {
  console.error(String(e).split("\n")[0]);
  out.failure = String(e);
  out.errors = errors;
  await writeFile(join(results, "runtime-probe.json"), JSON.stringify(out, null, 2)).catch(() => {});
  if (page) await page.screenshot({ path: join(results, "probe-failure.png") }).catch(() => {});
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
