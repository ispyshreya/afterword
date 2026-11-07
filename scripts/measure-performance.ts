// Performance measurements for release QA (roadmap 4.5). Prints numbers
// only (no story content) and writes a JSON report to the scratch folder
// (see capture-dirs.ts). Run after `npm run build`:
//
//   npm run measure:perf                     cold start + idle by corruption
//   AFTERWORD_PERF=memory npm run measure:perf    long-session memory
//
// AFTERWORD_PERF_EXE=path runs a packaged Afterword.exe instead of the
// built sources. AFTERWORD_MEMORY_MINUTES sets the memory session length
// (default 120). AFTERWORD_IDLE_SECONDS sets each idle sample (default 30).
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
import { captureDir } from "./capture-dirs";
import { passBoot } from "./boot";

const exe = process.env.AFTERWORD_PERF_EXE
  ? resolve(process.env.AFTERWORD_PERF_EXE)
  : undefined;
const idleSeconds = Number(process.env.AFTERWORD_IDLE_SECONDS || 30);
const memoryMinutes = Number(process.env.AFTERWORD_MEMORY_MINUTES || 120);
/** The windows opened for every measurement (same set as test:windows). */
const apps = [
  "My Files",
  "Recycle Bin",
  "Postbox",
  "Relay",
  "Snapshots",
  "Waveline",
  "Notes",
  "Driftwood",
];

/** A profile holding an in-progress run at this corruption level. */
async function profileAt(corruption: number, extra: Record<string, unknown> = {}) {
  const profile = await mkdtemp(join(tmpdir(), "afterword-perf-"));
  const state = {
    ...pickData({ ...initialData(), started: true }),
    chapter: 2,
    corruption,
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-06T00:00:00Z" }),
  );
  await writeFile(
    join(profile, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, ...extra }),
  );
  return profile;
}

async function launch(profile: string) {
  const started = Date.now();
  const app = await electron.launch({
    ...(exe ? { executablePath: exe, args: [] } : { args: ["."] }),
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  const page = await app.firstWindow();
  await page
    .getByRole("button", { name: "New assignment", exact: true })
    .waitFor({ timeout: 60000 });
  return { app, page, startMs: Date.now() - started };
}

async function toDesktop(page: Page) {
  await page
    .getByRole("button", { name: "Continue assignment →", exact: true })
    .click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(1500);
}

async function openApps(page: Page) {
  for (const name of apps) {
    await page.locator(".taskbar .start").click();
    await page
      .locator(".start-menu")
      .getByRole("button", { name, exact: true })
      .click();
    await page.waitForTimeout(500);
  }
  // Rest the pointer where the plain arrow shows (not on an icon, link or
  // text field), so at corruption 4+ the drip cursor is the one animating.
  const spot = await page.evaluate(() => {
    for (let y = innerHeight - 120; y > 60; y -= 37)
      for (let x = 20; x < innerWidth - 20; x += 41) {
        const el = document.elementFromPoint(x, y);
        if (!el || !el.closest(".stage") || el.classList.contains("stage")) continue;
        const c = getComputedStyle(el).cursor;
        const arrow = getComputedStyle(document.querySelector(".stage")!).cursor;
        if (c === arrow || el.hasAttribute("data-drip"))
          return { x, y };
      }
    return null;
  });
  if (!spot) throw new Error("No spot shows the plain arrow");
  await page.mouse.move(spot.x - 5, spot.y - 5);
  await page.mouse.move(spot.x, spot.y);
  await page.waitForTimeout(3000);
}

/** CPU of all the app's processes (percent of one core) over a window. */
async function cpuOver(app: ElectronApplication, ms: number, page: Page) {
  await app.evaluate(({ app }) => app.getAppMetrics());
  await page.evaluate(`(() => {
    window.__perf = { frames: [], long: 0, longMs: 0 };
    window.__perfOn = true;
    const tick = (t) => { window.__perf.frames.push(t); if (window.__perfOn) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    try {
      window.__perfObs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) { window.__perf.long++; window.__perf.longMs += e.duration; }
      });
      window.__perfObs.observe({ type: "longtask", buffered: false });
    } catch (e) {}
  })()`);
  await page.waitForTimeout(ms);
  const metrics = await app.evaluate(({ app }) =>
    app.getAppMetrics().map((m) => ({
      type: m.type,
      cpu: m.cpu.percentCPUUsage,
      memoryKB: m.memory.workingSetSize,
    })),
  );
  const perf = (await page.evaluate(`(() => {
    window.__perfOn = false;
    if (window.__perfObs) window.__perfObs.disconnect();
    return window.__perf;
  })()`)) as { frames: number[]; long: number; longMs: number };
  const gaps = perf.frames.slice(1).map((t, i) => t - perf.frames[i]);
  gaps.sort((a, b) => a - b);
  const pct = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * p))];
  return {
    cpuPercent: Number(metrics.reduce((s, m) => s + m.cpu, 0).toFixed(2)),
    rendererCpuPercent: Number(
      metrics
        .filter((m) => m.type === "Tab")
        .reduce((s, m) => s + m.cpu, 0)
        .toFixed(2),
    ),
    frameMsMedian: Number(pct(0.5).toFixed(2)),
    frameMsP95: Number(pct(0.95).toFixed(2)),
    frameMsP99: Number(pct(0.99).toFixed(2)),
    frameMsMax: Number(gaps[gaps.length - 1].toFixed(2)),
    framesOver25ms: gaps.filter((g) => g > 25).length,
    longTasks: perf.long,
    longTaskMs: Math.round(perf.longMs),
    frames: gaps.length,
  };
}

async function idleAt(corruption: number, extra: Record<string, unknown> = {}) {
  const { app, page } = await launch(await profileAt(corruption, extra));
  try {
    await toDesktop(page);
    await openApps(page);
    const windows = await page.locator(".os-window").count();
    const stage = await page.evaluate(() => ({
      corruption: document.querySelector<HTMLElement>(".stage")?.dataset.corruption,
    }));
    // A pure idle window (pointer still) and a CPU-only window without the
    // frame counter, which itself asks for a frame every vsync.
    // The drip is live on the hovered element (corruption 4+), not paused.
    const drip = await page.evaluate(async () => {
      const seen = new Set<string>();
      for (let i = 0; i < 6; i++) {
        const el = document.querySelector<HTMLElement>("[data-drip]");
        if (el) seen.add(el.dataset.drip!);
        await new Promise((r) => setTimeout(r, 140));
      }
      return { frames: seen.size, onStage: document.querySelector<HTMLElement>(".stage")?.dataset.drip !== undefined };
    });
    const idle = await cpuOver(app, idleSeconds * 1000, page);
    await app.evaluate(({ app }) => app.getAppMetrics());
    await page.waitForTimeout(idleSeconds * 1000);
    const quiet = await app.evaluate(({ app }) =>
      app.getAppMetrics().reduce((s, m) => s + m.cpu.percentCPUUsage, 0),
    );
    return {
      corruption: Number(stage.corruption),
      windows,
      dripFramesSeen: drip.frames,
      dripOnStage: drip.onStage,
      ...idle,
      cpuPercentNoFrameCounter: Number(quiet.toFixed(2)),
    };
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

async function coldStart(runs = 3) {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const { app, startMs } = await launch(await profileAt(0));
    times.push(startMs);
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
    await new Promise((r) => setTimeout(r, 1500));
  }
  return { runsMs: times, medianMs: [...times].sort((a, b) => a - b)[1] ?? times[0] };
}

/** Scripted play for `minutes`: open, use and close apps in a loop. */
async function memorySession(minutes: number) {
  const { app, page } = await launch(await profileAt(0));
  const samples: { minute: number; workingSetMB: number; jsHeapMB: number }[] = [];
  const sample = async (minute: number) => {
    const ws = await app.evaluate(({ app }) =>
      app.getAppMetrics().reduce((s, m) => s + m.memory.workingSetSize, 0),
    );
    // Precise live heap after a full garbage collection (performance.memory
    // is bucketed and refreshed only every few minutes, so it can't show
    // growth). Retained memory is what a leak would add to.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("HeapProfiler.collectGarbage");
    const { usedSize: heap } = (await cdp.send("Runtime.getHeapUsage")) as {
      usedSize: number;
    };
    await cdp.detach();
    samples.push({
      minute,
      workingSetMB: Number((ws / 1024).toFixed(1)),
      jsHeapMB: Number((heap / 1048576).toFixed(1)),
    });
    console.log(
      `minute ${minute}: working set ${(ws / 1024).toFixed(1)} MB, JS heap ${(heap / 1048576).toFixed(1)} MB`,
    );
  };
  try {
    await toDesktop(page);
    const end = Date.now() + minutes * 60000;
    const t0 = Date.now();
    let nextSample = 0;
    let loop = 0;
    while (Date.now() < end) {
      const minute = Math.floor((Date.now() - t0) / 60000);
      if (minute >= nextSample) {
        await sample(minute);
        nextSample = minute + 1;
      }
      // One cycle: open every app, drag one, scroll, close them all.
      for (const name of apps) {
        await page.locator(".taskbar .start").click();
        await page
          .locator(".start-menu")
          .getByRole("button", { name, exact: true })
          .click();
        await page.waitForTimeout(400);
      }
      const title = page.locator(".os-window.active .titlebar");
      const box = await title.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + 10);
        await page.mouse.down();
        for (let i = 0; i < 20; i++)
          await page.mouse.move(box.x + box.width / 2 + i * 6, box.y + 10 + i * 3);
        await page.mouse.up();
      }
      await page.mouse.wheel(0, 600);
      await page.keyboard.press("Control+N");
      await page.waitForTimeout(800);
      while (await page.locator(".os-window").count()) {
        await page
          .locator('.os-window.active .window-controls button[title="Close"]')
          .last()
          .click()
          .catch(() => {});
        await page.waitForTimeout(150);
      }
      loop++;
      await page.waitForTimeout(5000);
    }
    await sample(minutes);
    // Growth: last ten minutes against minutes 5-15 (after warm-up).
    const avg = (from: number, to: number, key: "workingSetMB" | "jsHeapMB") => {
      const s = samples.filter((x) => x.minute >= from && x.minute <= to);
      return s.reduce((a, x) => a + x[key], 0) / Math.max(1, s.length);
    };
    const warmFrom = Math.min(5, Math.floor(minutes / 4));
    const warmTo = Math.min(15, Math.floor(minutes / 2));
    const lateFrom = Math.max(minutes - 10, Math.ceil(minutes / 2));
    const growth = (key: "workingSetMB" | "jsHeapMB") => {
      const a = avg(warmFrom, warmTo, key),
        b = avg(lateFrom, minutes, key);
      return { baselineMB: Number(a.toFixed(1)), finalMB: Number(b.toFixed(1)), growthPercent: Number((((b - a) / a) * 100).toFixed(1)) };
    };
    return { minutes, loops: loop, workingSet: growth("workingSetMB"), jsHeap: growth("jsHeapMB"), samples };
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const out = captureDir("build");
  await mkdir(out, { recursive: true });
  const mode = process.env.AFTERWORD_PERF || "idle";
  const target = exe ? "packaged" : "built sources";
  if (mode === "memory") {
    const result = await memorySession(memoryMinutes);
    console.log(JSON.stringify({ ...result, samples: undefined }, null, 2));
    await writeFile(join(out, "performance-memory.json"), JSON.stringify({ target, ...result }, null, 2));
    if (result.workingSet.growthPercent >= 20 || result.jsHeap.growthPercent >= 20) {
      console.log("FAIL memory grew 20% or more");
      process.exitCode = 1;
    } else console.log("PASS memory growth under 20%");
    return;
  }
  const cold = await coldStart();
  console.log(`cold start to portal (${target}): ${cold.runsMs.join(", ")} ms, median ${cold.medianMs} ms`);
  const levels = (process.env.AFTERWORD_PERF_LEVELS || "0,4,5").split(",").map(Number);
  const idle: Record<string, unknown>[] = [];
  for (const level of levels) {
    const r = await idleAt(level);
    idle.push(r);
    console.log(`idle, corruption ${level}, ${r.windows} windows: ${JSON.stringify(r)}`);
  }
  await writeFile(join(out, "performance-idle.json"), JSON.stringify({ target, cold, idle }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
