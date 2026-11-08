// Offline verification (roadmap 4.4). Runs the packaged game and, once a
// second on an absolute schedule, lists every TCP connection and UDP endpoint
// owned by any Afterword process (Get-NetTCPConnection / Get-NetUDPEndpoint),
// while the game is driven through several chapters for
// AFTERWORD_OFFLINE_MINUTES of play (default 10). Expects zero connections to
// anything but this computer.
//
//   npm run dist:win
//   AFTERWORD_APP_EXE="C:\...\Afterword.exe" npm run test:offline
//
// Scope, stated plainly: this is socket-table sampling at 1 Hz. It is not a
// packet capture and not a test on a disconnected machine: a socket opened and
// closed between two samples, or a datagram from a wildcard-bound UDP socket,
// would not be seen.
//
// The log (connection lines and counts only, no game text) goes to the
// scratch folder; AFTERWORD_OFFLINE_LOG names another file. Loopback sockets
// are expected: the test driver talks to the game over a local debugging
// port. They are logged and counted separately. Refuses a package older than
// dist/ (AFTERWORD_OFFLINE_ANY_BUILD=1 allows it), since that tests old code.
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
import { captureDir } from "./capture-dirs";
import { passBoot } from "./boot";
import { samplerScript, summarize } from "./offline-log";

const exe = resolve(
  process.env.AFTERWORD_APP_EXE || "release/win-unpacked/Afterword.exe",
);
const minutes = Number(process.env.AFTERWORD_OFFLINE_MINUTES || 10);
const log = resolve(
  process.env.AFTERWORD_OFFLINE_LOG || join(captureDir("build"), "offline.log"),
);
/** Chapters visited, one stretch of play each. */
const chapters = [0, 2, 4, 5, 7];
const apps = ["Driftwood", "Postbox", "Relay", "Snapshots", "Waveline", "Hearth Home", "Pulse", "My Files"];
/** At least this share of the play time must be sampled. */
const MIN_ACTIVE_SHARE = 0.8;
/** The sampler's first sample must land within this after it starts. */
const SAMPLER_START_MS = 60000;
/** Longer than this between samples means the sampler stalled. */
const MAX_INTERVAL_MS = 15000;

async function profileAt(chapter: number) {
  const profile = await mkdtemp(join(tmpdir(), "afterword-offline-"));
  const state = {
    ...pickData({ ...initialData(), started: true }),
    chapter,
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-06T00:00:00Z" }),
  );
  await writeFile(join(profile, "saves", "settings.json"), JSON.stringify({ bootSeen: true }));
  return profile;
}

async function play(page: Page, until: number) {
  let i = 0;
  while (Date.now() < until) {
    const name = apps[i++ % apps.length];
    await page.locator(".taskbar .start").click();
    await page.locator(".start-menu .start-grid").getByRole("button", { name, exact: true }).click().catch(() => page.keyboard.press("Escape"));
    await page.waitForTimeout(1500);
    // Browse inside the app: click a few list entries.
    const entries = page.locator(".os-window.active .item-list .item, .os-window.active .browser-sidebar > button, .os-window.active .photo-grid .polaroid");
    const n = Math.min(3, await entries.count());
    for (let k = 0; k < n; k++) await entries.nth(k).click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(2500);
    if ((await page.locator(".os-window").count()) > 4)
      await page.locator('.os-window.active .window-controls button[title="Close"]').last().click().catch(() => {});
  }
}

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  if (!existsSync(exe)) throw new Error(`no packaged game at ${exe}: run npm run dist:win`);
  const asar = join(dirname(exe), "resources", "app.asar");
  if (
    !process.env.AFTERWORD_OFFLINE_ANY_BUILD &&
    existsSync(asar) &&
    existsSync("dist/index.html") &&
    statSync(asar).mtimeMs < statSync("dist/index.html").mtimeMs
  )
    throw new Error("the package is older than dist/: run npm run dist:win first");
  await mkdir(dirname(log), { recursive: true });
  const samplesFile = log + ".samples",
    stageFile = log + ".stages",
    stopFile = log + ".stop";
  await Promise.all([samplesFile, stageFile, stopFile].map((f) => rm(f, { force: true })));
  await writeFile(stageFile, "");
  const header = [
    `# Afterword offline check: TCP connections and UDP endpoints owned by Afterword processes, sampled once a second on an absolute schedule.`,
    `# Socket-table sampling only: not a packet capture and not a disconnected-machine test.`,
    `# Build: ${exe.replace(process.env.USERPROFILE || "~", "~")}`,
    `# Started: ${new Date().toISOString()}  Play time: ${minutes} minutes  Chapters: ${chapters.join(", ")}`,
  ];
  const total = minutes * 60;
  // Long enough for every relaunch; the driver stops it when play is done.
  const maxSeconds = total + 300;
  const ps = spawn(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", samplerScript(samplesFile, stopFile, maxSeconds)],
    { stdio: "ignore", windowsHide: true },
  );
  let samplerExit: number | null = null,
    samplerGone = false;
  const exited = new Promise<void>((r) => {
    ps.on("exit", (code) => {
      samplerExit = code;
      samplerGone = true;
      r();
    });
    ps.on("error", () => {
      samplerGone = true;
      r();
    });
  });
  // No launch until the sampler has taken its first sample with no game up.
  const startedAt = Date.now();
  for (;;) {
    const text = existsSync(samplesFile) ? await readFile(samplesFile, "utf8") : "";
    if (text.includes(" SAMPLE ")) break;
    if (samplerGone) break;
    if (Date.now() - startedAt > SAMPLER_START_MS) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  const samplerStartMs = Date.now() - startedAt;
  let app: ElectronApplication | undefined;
  let driverFailure: string | null = null;
  try {
    if (samplerGone) throw new Error("the sampler exited before its first sample");
    // Each stage's play window starts once the game is up, so the time spent
    // relaunching is not taken out of the play time.
    const slice = (total * 1000) / chapters.length;
    for (const chapter of chapters) {
      app = await electron.launch({
        executablePath: exe,
        args: [],
        env: { ...process.env, AFTERWORD_TEST_PROFILE: await profileAt(chapter) } as Record<string, string>,
      });
      const page = await app.firstWindow();
      await page.getByRole("button", { name: "Continue assignment →", exact: true }).click();
      await passBoot(page);
      await page.locator(".taskbar").waitFor();
      await appendFile(stageFile, `${new Date().toISOString()} STAGE chapter ${chapter} running\n`);
      await play(page, Date.now() + slice);
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
      app = undefined;
      // Let the game's processes go before the next one starts.
      await new Promise((r) => setTimeout(r, 500));
    }
  } catch (e) {
    driverFailure = (e as Error).message.split("\n")[0];
  } finally {
    if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
    await writeFile(stopFile, "stop\n");
    // A sampler stuck past its own loop must not hang the check.
    await Promise.race([
      exited,
      new Promise((r) => setTimeout(r, 30000)).then(() => ps.kill()),
    ]);
    await rm(stopFile, { force: true });
  }
  const sampled = existsSync(samplesFile) ? await readFile(samplesFile, "utf8") : "";
  const stages = await readFile(stageFile, "utf8");
  const summary = summarize((sampled + stages).split(/\r?\n/), {
    minActiveSamples: Math.ceil(total * MIN_ACTIVE_SHARE),
    maxIntervalMs: MAX_INTERVAL_MS,
    samplerExitCode: samplerExit,
  });
  if (driverFailure) summary.failures.push(`the driver stopped: ${driverFailure}`);
  const lines = [
    `# Samples taken: ${summary.samplesTaken}; with the game running: ${summary.activeSamples} (needed ${Math.ceil(total * MIN_ACTIVE_SHARE)}); with no game process: ${summary.idleSamples}`,
    `# Sampler start-up before the first sample: ${samplerStartMs} ms; sample cost mean ${summary.cost.mean} ms, p95 ${summary.cost.p95} ms, max ${summary.cost.max} ms; interval mean ${summary.meanIntervalMs} ms, max ${summary.maxIntervalMs} ms`,
    `# Gaps with no game process: ${summary.idleGaps.count}, longest ${summary.idleGaps.longestSeconds} s, total ${summary.idleGaps.totalSeconds} s`,
    `# Socket lines: ${summary.socketLines} (loopback or no peer: ${summary.localSockets}; wildcard local binds, no remote peer: ${summary.wildcardBinds})`,
    `# Connections or endpoints to anything but this computer: ${summary.outbound}`,
    ...summary.outboundLines.map((l) => `# OUTBOUND ${l}`),
    ...summary.failures.map((f) => `# FAILURE ${f}`),
  ];
  // One readable log: header, every sample and stage in time order, summary.
  const merged = (sampled + stages).split(/\r?\n/).filter(Boolean).sort();
  await writeFile(log, [...header, ...merged, ...lines].join("\n") + "\n");
  await Promise.all([samplesFile, stageFile].map((f) => rm(f, { force: true })));
  console.log(lines.join("\n"));
  console.log(
    summary.failures.length
      ? "FAIL offline check"
      : "PASS no outbound connections (socket sampling, not a packet capture)",
  );
  if (summary.failures.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
