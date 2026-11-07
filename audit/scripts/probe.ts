// Audit probe: launches the built game with an isolated temporary save profile,
// checks specific suspected defects at runtime, and captures screenshots.
// Usage (from project root, after `npm run build`): npx tsx audit/scripts/probe.ts
// Writes to the git-ignored scratch folder by default; AFTERWORD_CAPTURE_TRACKED=1
// writes to audit/screenshots and audit/test-results (see scripts/capture-dirs.ts).
import { _electron as electron, Page, ElectronApplication } from "@playwright/test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureDir } from "../../scripts/capture-dirs";

let app: ElectronApplication, page: Page;
const out: Record<string, unknown> = {};
const errors: string[] = [];
const shots = captureDir("probe");
const spoilerShots = captureDir("probeSpoilers");
const results = captureDir("probeResults");

async function closeAll() {
  for (let i = 0; i < 20 && (await page.locator(".os-window").count()); i++) {
    await page.mouse.click(5, 5);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(450);
  }
}
async function startMenu(name: string) {
  await page.locator(".taskbar .start").click();
  await page.locator(".start-menu").getByRole("button", { name, exact: true }).click();
  await page.locator(".os-window.active").waitFor();
  await page.waitForTimeout(400);
}
async function debugJump(label: string) {
  await page.keyboard.press("Control+Shift+D");
  await page.locator(".debug-panel").waitFor();
  await page.locator(".debug-panel").getByRole("button", { name: label, exact: true }).click();
  await page.waitForTimeout(800);
  if (await page.locator(".debug-panel").count())
    await page.locator(".debug-panel").getByRole("button", { name: "Close", exact: true }).click();
  await closeAll();
}
async function cpuSample(label: string, seconds: number) {
  await app.evaluate(({ app }) => app.getAppMetrics());
  await page.waitForTimeout(seconds * 1000);
  const m = await app.evaluate(({ app }) =>
    app.getAppMetrics().map((p) => ({ type: p.type, cpu: p.cpu.percentCPUUsage, memKB: p.memory.workingSetSize })),
  );
  out["cpu_" + label] = m;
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
  await page.waitForTimeout(1500);
  out.windowSize = await page.evaluate(() => [innerWidth, innerHeight]);
  await page.screenshot({ path: `${shots}/01-main-menu.png` });

  await page.getByRole("button", { name: "New assignment" }).click();
  await page.screenshot({ path: `${shots}/02-content-warning.png` });
  await page.getByRole("button", { name: "I’m ready →" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${shots}/03-boot.png` });
  await page.getByRole("button", { name: "Enter Bramble OS →" }).click();
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${shots}/04-first-desktop-ch0.png` });

  // CPU at idle on the desktop with no windows open.
  await closeAll();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${shots}/05-empty-desktop-ch0.png` });
  await cpuSample("idleDesktopNoWindows", 15);

  // Window drag persistence: drag one window, close another, see whether it jumps back.
  await startMenu("Notes");
  await startMenu("Calendar");
  await startMenu("Snapshots");
  const target = page.locator(".os-window").nth(1);
  const before = await target.boundingBox();
  const bar = target.locator(".titlebar");
  const bb = (await bar.boundingBox())!;
  await page.mouse.move(bb.x + 200, bb.y + 10);
  await page.mouse.down();
  await page.mouse.move(bb.x + 500, bb.y + 160, { steps: 12 });
  await page.mouse.up();
  const dragged = await target.boundingBox();
  await page.locator(".os-window").nth(0).locator('button[title="Close"]').click();
  await page.waitForTimeout(600);
  const calendar = page.locator(".os-window").filter({ hasText: "Calendar" }).first();
  const afterClose = await calendar.boundingBox();
  out.windowDrag = { before, dragged, afterOtherWindowClosed: afterClose };
  out.windowResizeHandles = await page.evaluate(() => {
    const w = document.querySelector(".os-window") as HTMLElement;
    return { cssResize: getComputedStyle(w).resize, handles: document.querySelectorAll(".os-window [class*=resize]").length };
  });
  await page.screenshot({ path: `${shots}/06-three-windows.png` });
  await closeAll();

  // Notebook People tab at Chapter 0.
  await startMenu("Notebook");
  await page.locator(".os-window.active .tabs").getByRole("button", { name: "People" }).click();
  await page.waitForTimeout(400);
  out.peopleTabCh0 = await page.locator(".os-window.active .people-grid").innerText();
  await page.screenshot({ path: `${spoilerShots}/S1-notebook-people-ch0.png` });
  await closeAll();

  // Driftwood tips page at Chapter 0.
  await startMenu("Driftwood");
  await page.locator(".os-window.active .browser-sidebar").getByRole("button", { name: /portlandtribune\.com\/tips/ }).click();
  await page.waitForTimeout(400);
  out.tipsPageCh0 = await page.locator(".os-window.active .tips-form").innerText();
  await page.screenshot({ path: `${spoilerShots}/S2-driftwood-tips-ch0.png` });
  await closeAll();

  // Typing in the address bar: does a random word open a cached page?
  await startMenu("Driftwood");
  await page.getByLabel("Cached website address").fill("the");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await page.waitForTimeout(300);
  out.driftwoodAddressThe = await page.locator(".os-window.active .reading-pane h1").first().innerText().catch(() => "(none)");
  await closeAll();

  // Chapter 1: Owen draft composer.
  await debugJump("1 Inventory");
  await startMenu("Postbox");
  await page.locator(".os-window.active .app-sidebar").getByRole("button", { name: /^Drafts/ }).click();
  await page.waitForTimeout(300);
  await page.locator(".os-window.active .item-list .item").first().click();
  await page.waitForTimeout(400);
  out.owenDraftCh1 = await page.locator(".os-window.active .reading-pane").innerText();
  await page.screenshot({ path: `${spoilerShots}/S3-postbox-draft-ch1.png` });
  await closeAll();

  // Chapter 1: Recycle Bin contents (padding copies?).
  await startMenu("Recycle Bin");
  await page.locator(".os-window.active").getByRole("button", { name: "Details", exact: true }).click();
  await page.waitForTimeout(400);
  out.recycleBinSample = (await page.locator(".os-window.active .file-details").innerText()).split("\n").slice(0, 40);
  out.recycleBinSummary = await page.locator(".os-window.active .file-summary").innerText();
  await page.screenshot({ path: `${shots}/07-recycle-bin-details-ch1.png` });
  await closeAll();

  // Snapshots grid sample captions.
  await startMenu("Snapshots");
  await page.waitForTimeout(600);
  const captions = await page.locator(".os-window.active .photo-grid .polaroid .photo-open span").allInnerTexts();
  const counts: Record<string, number> = {};
  for (const c of captions) counts[c] = (counts[c] || 0) + 1;
  out.snapshotsCaptionCounts = counts;
  out.snapshotsAlbums = await page.locator(".os-window.active .app-sidebar").innerText();
  await page.screenshot({ path: `${shots}/08-snapshots-ch1.png` });
  await closeAll();

  // Chapter 5: Incident report person list.
  await debugJump("5 Undertow");
  await page.locator(".executor .tools-grid").getByRole("button", { name: "Incident Report", exact: true }).click();
  await page.waitForTimeout(500);
  out.incidentReportPeopleCh5 = await page.getByLabel("Person of interest").locator("option").allInnerTexts();
  await closeAll();

  // Corruption screenshots (spoiler-free: desktop only).
  await closeAll();
  await page.screenshot({ path: `${shots}/09-empty-desktop-ch5.png` });
  await cpuSample("idleDesktopCh5", 10);
  await debugJump("7 TIDEPOOL");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${shots}/10-empty-desktop-ch7.png` });

  out.errors = errors;
  await writeFile(join(results, "runtime-probe.json"), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await app.evaluate(({ app }) => app.exit());
}
run().catch(async (e) => {
  console.error(e);
  out.failure = String(e);
  out.errors = errors;
  await writeFile(join(results, "runtime-probe.json"), JSON.stringify(out, null, 2)).catch(() => {});
  if (page) await page.screenshot({ path: join(results, "probe-failure.png") }).catch(() => {});
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
