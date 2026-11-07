// Offline verification (roadmap 4.4). Runs the packaged game and, once a
// second, lists every TCP connection and UDP endpoint owned by any
// Afterword process (Get-NetTCPConnection / Get-NetUDPEndpoint), while the
// game is driven through several chapters for AFTERWORD_OFFLINE_MINUTES
// (default 10). Expects zero connections to anything but this computer.
//
//   AFTERWORD_APP_EXE="C:\...\Afterword.exe" npm run test:offline
//
// The log (connection lines and counts only, no game text) goes to the
// scratch folder; AFTERWORD_OFFLINE_LOG names another file.
// Loopback sockets are expected: the test driver talks to the game over a
// local debugging port. They are logged and counted separately.
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { appendFile, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
import { captureDir } from "./capture-dirs";
import { passBoot } from "./boot";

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

/** PowerShell sampler: one line per socket per second, plus a tick line. */
const sampler = (seconds: number, out: string) => `
$ErrorActionPreference = 'SilentlyContinue'
$end = (Get-Date).AddSeconds(${seconds})
while ((Get-Date) -lt $end) {
  $t = Get-Date -Format o
  $ids = @(Get-Process -Name Afterword | ForEach-Object { $_.Id })
  $lines = @("$t SAMPLE processes=$($ids.Count)")
  if ($ids.Count) {
    foreach ($c in Get-NetTCPConnection -OwningProcess $ids) {
      $lines += "$t TCP $($c.State) $($c.LocalAddress):$($c.LocalPort) -> $($c.RemoteAddress):$($c.RemotePort) pid=$($c.OwningProcess)"
    }
    foreach ($u in Get-NetUDPEndpoint -OwningProcess $ids) {
      $lines += "$t UDP $($u.LocalAddress):$($u.LocalPort) pid=$($u.OwningProcess)"
    }
  }
  Add-Content -Path '${out.replace(/'/g, "''")}' -Value $lines
  Start-Sleep -Milliseconds 1000
}
`;

const isLocal = (address: string) =>
  /^(127\.|::1$|0\.0\.0\.0$|::$|localhost)/.test(address);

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
  await mkdir(dirname(log), { recursive: true });
  const header = [
    `# Afterword offline check: TCP connections and UDP endpoints owned by Afterword processes, sampled every second.`,
    `# Build: ${exe.replace(process.env.USERPROFILE || "~", "~")}`,
    `# Started: ${new Date().toISOString()}  Duration: ${minutes} minutes  Chapters: ${chapters.join(", ")}`,
  ];
  await writeFile(log, header.join("\n") + "\n");
  const total = minutes * 60;
  const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", sampler(total + 30, log)], { stdio: "ignore", windowsHide: true });
  const end = Date.now() + total * 1000;
  const slice = (total * 1000) / chapters.length;
  let app: ElectronApplication | undefined;
  try {
    for (let c = 0; c < chapters.length; c++) {
      const until = Math.min(end, Date.now() + slice);
      app = await electron.launch({
        executablePath: exe,
        args: [],
        env: { ...process.env, AFTERWORD_TEST_PROFILE: await profileAt(chapters[c]) } as Record<string, string>,
      });
      const page = await app.firstWindow();
      await page.getByRole("button", { name: "Continue assignment →", exact: true }).click();
      await passBoot(page);
      await page.locator(".taskbar").waitFor();
      await appendFile(log, `${new Date().toISOString()} STAGE chapter ${chapters[c]} running\n`);
      await play(page, until);
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
      app = undefined;
    }
  } finally {
    if (app) await app.evaluate(({ app }) => app.exit()).catch(() => {});
    await new Promise<void>((r) => ps.on("exit", () => r()));
  }
  const lines = (await readFile(log, "utf8")).split("\n");
  const samples = lines.filter((l) => l.includes(" SAMPLE processes=") && !l.endsWith("=0")).length;
  const sockets = lines.filter((l) => / (TCP|UDP) /.test(l));
  const remote = sockets.filter((l) => {
    const m = l.match(/ TCP \S+ \S+ -> (\S+):\d+ /);
    const u = l.match(/ UDP (\S+):\d+ /);
    return m ? !isLocal(m[1]) : u ? !isLocal(u[1]) : false;
  });
  const summary = [
    `# Samples with the game running: ${samples}`,
    `# Socket lines: ${sockets.length} (all loopback: ${sockets.length - remote.length})`,
    `# Connections or endpoints to anything but this computer: ${remote.length}`,
  ];
  await appendFile(log, summary.join("\n") + "\n");
  console.log(summary.join("\n"));
  if (remote.length || samples < total * 0.8) {
    console.log("FAIL offline check");
    process.exitCode = 1;
  } else console.log("PASS no outbound connections");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
