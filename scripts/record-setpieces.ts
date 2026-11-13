// Records a short frame sequence of every set piece (BUILD_SPEC section 5,
// set pieces 1-10) in the built app, for a spoiler-aware reviewer. Frames
// show story content, so they are written only under the spoiler folder.
//
//   npm run build && npm run record:setpieces
//
// Frames go to the scratch folder by default; AFTERWORD_CAPTURE_TRACKED=1
// writes them to the spoiler folder, and AFTERWORD_SETPIECE_FRAMES names
// any other folder (see capture-dirs.ts). Set
// AFTERWORD_SETPIECE_ONLY=4 (comma list) to record only some pieces.
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { passBoot, skipColdOpen } from "./boot";
import { captureDir } from "./capture-dirs";

const out = captureDir("setpieces");
const only = (process.env.AFTERWORD_SETPIECE_ONLY || "")
  .split(",")
  .filter(Boolean)
  .map(Number);
const wanted = (n: number) => !only.length || only.includes(n);
let app: ElectronApplication, page: Page;
const errors: string[] = [];

/** Screenshots at the given milliseconds after `t0`, named in order. */
async function frames(piece: string, times: number[], t0 = Date.now()) {
  const dir = join(out, piece);
  await mkdir(dir, { recursive: true });
  let i = 0;
  for (const at of times) {
    const wait = t0 + at - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    const ms = Date.now() - t0;
    await page.screenshot({
      path: join(dir, `${String(++i).padStart(2, "0")}-${String(ms).padStart(5, "0")}ms.jpg`),
      type: "jpeg",
      quality: 72,
    });
  }
  console.log("recorded", piece, i, "frames");
}

async function debug(name: string | RegExp) {
  const panel = page.locator(".debug-panel");
  if (!(await panel.count())) await page.keyboard.press("Control+Shift+D");
  await panel.waitFor();
  await panel.getByRole("button", { name, exact: typeof name === "string" }).first().click();
}
async function closeDebug() {
  const panel = page.locator(".debug-panel");
  if (await panel.count())
    await panel.getByRole("button", { name: "Close", exact: true }).click();
}
async function closeAll() {
  while (await page.locator(".os-window").count()) {
    const n = await page.locator(".os-window").count();
    await page.locator('.os-window.active button[title="Close"]').last().click();
    await page.waitForFunction((n) => document.querySelectorAll(".os-window").length < n, n);
  }
}
async function openApp(name: string) {
  await page.locator(".taskbar .start").click();
  await page.locator(".start-menu").getByRole("button", { name, exact: true }).click();
  await page.locator(".os-window.active").waitFor();
}
async function jump(chapter: number) {
  await debug(new RegExp(`^${chapter} `));
  await closeDebug();
  await page.waitForTimeout(400);
  await closeAll();
  await page.waitForTimeout(300);
}

async function run() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  await rm(out, { recursive: true, force: true });
  const profile = await mkdtemp(join(tmpdir(), "afterword-setpieces-"));
  app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<string, string>,
  });
  page = await app.firstWindow();
  page.on("pageerror", (e) => errors.push(e.message));
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1280, 720),
  );
  await page.getByRole("button", { name: "New assignment", exact: true }).click();
  await page.getByRole("button", { name: "I’m ready →", exact: true }).click();

  await skipColdOpen(page);
  // 1. Boot sequence, first launch (not skippable), then the desktop.
  if (wanted(1)) {
    await frames("01-boot", [150, 1000, 1900, 2500, 3500, 4600, 5800, 6700, 7300, 8300]);
    await page.getByRole("button", { name: "Enter Bramble OS →", exact: true }).click();
    await frames("01-boot-enter", [60, 260, 520, 900, 1600, 4000]);
  } else await passBoot(page);
  await page.locator(".taskbar").waitFor();

  // 2. Smart-lock timeline.
  if (wanted(2)) {
    await jump(3);
    await openApp("Hearth Home");
    await page.waitForTimeout(500);
    const t0 = Date.now();
    await page.getByLabel("Smart home timeline", { exact: true }).fill("1515");
    await frames("02-smart-lock", [30, 200, 400, 650, 1000, 1600], t0);
    await closeAll();
  }

  // 3. Heart rate to zero.
  if (wanted(3)) {
    if (!wanted(2)) await jump(3);
    await openApp("Pulse");
    await page.waitForTimeout(400);
    const t0 = Date.now();
    await page.getByRole("button", { name: "Replay last ten minutes · 60×" }).click();
    await page.locator(".health-chart").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await frames("03-heart-rate", [300, 2000, 4000, 6000, 8000, 9500, 10600, 11500, 12800, 14000], t0);
    await closeAll();
  }

  // 4. The split-screen reveal.
  if (wanted(4)) {
    await jump(4);
    await openApp("Notebook");
    await debug("Solve current deduction");
    await page.waitForTimeout(3800);
    const t0 = Date.now();
    await debug("Solve current deduction");
    await closeDebug();
    await frames("04-split-reveal", [120, 450, 900, 1400, 2100, 2800, 3500, 4300, 5300, 5800, 6400, 7500], t0);
    await page.locator(".story-piece").waitFor({ state: "detached" });
    await closeAll();
  }

  // 5. The chat title bar.
  if (wanted(5)) {
    await jump(6);
    await debug("Solve current deduction");
    await debug("Solve current deduction");
    await closeDebug();
    await page.waitForTimeout(3000);
    await closeAll();
    await openApp("Notebook");
    const t0 = Date.now();
    await debug("Solve current deduction");
    await closeDebug();
    await frames("05-title-bar", [150, 700, 1300, 2200, 3200, 4200, 5300, 6200, 8000, 10000, 12000, 13500], t0);
    await closeAll();
  }

  // 6. Console lockdown, tile by tile.
  if (wanted(6)) {
    await jump(6);
    const t0 = Date.now();
    await debug("Lockdown");
    await closeDebug();
    await frames("06-lockdown", [200, 1500], t0);
    for (let step = 0; step < 3; step++) {
      await debug("+90 s");
      await closeDebug();
      const t = Date.now();
      await frames(`06-lockdown-step${step + 1}`, [60, 350, 900], t);
    }
  }

  // 7. A new file on the desktop.
  if (wanted(7)) {
    await jump(7);
    await debug("Skip timers");
    await closeDebug();
    await page.locator('.desktop-icon[data-icon="READ_ME_LISTENER.txt"]').waitFor({ timeout: 5000 });
    const t0 = Date.now();
    await frames("07-new-file", [50, 500, 1100, 1800, 2600, 4000], t0);
  }

  // 8. The remote wipe.
  if (wanted(8)) {
    if (!wanted(7)) {
      await jump(7);
      await debug("Skip timers");
      await closeDebug();
    }
    await debug("Mount T:");
    await closeDebug();
    await openApp("My Files");
    await page.waitForTimeout(300);
    await debug("Wipe");
    await closeDebug();
    const t0 = Date.now();
    await frames("08-wipe", [400, 3000, 18900, 19400, 19800, 20600, 22000], t0);
    await debug("Glitch burst");
    await page.screenshot({ path: join(out, "08-wipe", "90-glitch-burst.jpg"), type: "jpeg", quality: 72 });
    await page.waitForTimeout(20);
    await page.screenshot({ path: join(out, "08-wipe", "91-glitch-burst.jpg"), type: "jpeg", quality: 72 });
    await closeDebug();
    await frames("08-wipe-later", [0, 20500, 40500], Date.now());
  }

  // 9 and 10. The finale and credits.
  if (wanted(9) || wanted(10)) {
    await debug("Ending C");
    await closeDebug().catch(() => {});
    const t0 = Date.now();
    await frames("09-finale", [300, 1500, 2700, 3600, 4500, 6000, 9000, 13000, 17000, 21000, 25000, 27500], t0);
    // Through the news and the episode to the credits.
    for (let i = 0; i < 30; i++) {
      if (await page.locator('[data-step="credits"]').count()) break;
      const next = page.getByRole("button", { name: "Continue →", exact: true });
      if (await next.count()) await next.click().catch(() => {});
      await page.waitForTimeout(300);
    }
    await frames("10-credits", [200, 3000, 6000, 9000, 12000, 15000]);
  }

  console.log("Renderer errors:", errors);
  await app.evaluate(({ app }) => app.exit());
  if (errors.length) process.exitCode = 1;
}

run().catch(async (error) => {
  console.error(error);
  if (page)
    await page
      .screenshot({ path: join(out, "failure.jpg"), type: "jpeg" })
      .catch(() => {});
  if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
  process.exitCode = 1;
});
