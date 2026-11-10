// Live check of the opt-in playtest log (round 14, P1) in the built Electron
// app, from a temporary profile:
//   - it is off by default, and nothing is written while it is off;
//   - switched on, active play on the desktop and a Professor hint are
//     recorded, and time with the window minimized is not;
//   - "Copy my playtest report" puts the plain-text report on the clipboard;
//   - switching it off offers to clear; "Keep it" keeps the data and
//     "Clear recorded data" empties it on disk too;
//   - no network request is made throughout.
// Run after `npm run build` (also part of npm run test:shell). Prints
// component names, counts and pass/fail lines only.
import {
  _electron as electron,
  ElectronApplication,
  Page,
} from "@playwright/test";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { initialData, pickData } from "../src/engine/state/store";
import { deductions } from "../src/content/deductions";
import { passBoot } from "./boot";

let app: ElectronApplication | undefined;
let page: Page;
let profile = "";
const failures: string[] = [];
const errors: string[] = [];
const network: string[] = [];
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures.push(name);
}
const CHAPTER = 1;
const firstPage = deductions.find((d) => d.chapter === CHAPTER)!.id;

/** The stored log, or null when the file does not exist. */
async function stored(): Promise<{
  activeSeconds: number;
  hints: Record<string, number>;
} | null> {
  return readFile(join(profile, "saves", "playtest.json"), "utf8")
    .then((t) => JSON.parse(t))
    .catch(() => null);
}

const toggle = () =>
  page.getByRole("checkbox", { name: "Record a playtest log", exact: true });
const copyButton = () =>
  page.getByRole("button", { name: "Copy my playtest report", exact: true });

/** Keep the player "present": small mouse moves for `seconds`. */
async function play(seconds: number) {
  for (let i = 0; i < seconds * 2; i++) {
    await page.mouse.move(400 + (i % 7) * 20, 300 + (i % 5) * 15);
    await page.waitForTimeout(500);
  }
}

async function openSettings() {
  await page.locator(".taskbar .tray-volume").click();
  await page.locator('.os-window[data-window-id="Settings"]').waitFor();
}

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  profile = await mkdtemp(join(tmpdir(), "afterword-playtest-"));
  const state = {
    ...pickData({
      ...chapterStartState(CHAPTER, initialData()),
      started: true,
    }),
    run: "main",
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-09T00:00:00Z" }),
  );
  // A settings file from before the playtest log existed.
  await writeFile(
    join(profile, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, reduceMotion: true }),
  );
  app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!/^(file|data|blob|devtools|chrome-extension):/.test(r.url()))
      network.push(r.url().slice(0, 40));
  });

  // Off by default, and nothing is recorded while it is off.
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  check("the playtest log is off by default", !(await toggle().isChecked()));
  check(
    "there is nothing to copy before recording",
    await copyButton().isDisabled(),
  );
  await page
    .getByRole("button", { name: "← Contractor portal", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Continue assignment →", exact: true })
    .click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await play(4);
  await openSettings();
  check("nothing is written while the log is off", (await stored()) === null);

  // On: active play and a hint are recorded.
  await toggle().check();
  await page
    .locator(
      '.os-window[data-window-id="Settings"] .window-controls button[title="Close"]',
    )
    .click();
  await page.keyboard.press("Control+N");
  const ask = page.getByRole("button", { name: /^Ask Professor/ }).first();
  await ask.waitFor();
  await ask.click();
  await play(6);

  // Minimized time does not count.
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].minimize(),
  );
  await page.waitForTimeout(1500);
  const beforeHidden = (await stored())?.activeSeconds ?? -1;
  await page.waitForTimeout(6000);
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    w.restore();
    w.focus();
  });
  await openSettings();
  await toggle().uncheck();
  await page.waitForTimeout(800);
  const afterHidden = (await stored())?.activeSeconds ?? -1;
  check(
    "active play and a hint are recorded while on",
    beforeHidden >= 4 && ((await stored())?.hints[firstPage] ?? 0) === 1,
  );
  check(
    "time with the window minimized is not counted",
    afterHidden >= beforeHidden && afterHidden - beforeHidden <= 3,
  );
  console.log(
    `active seconds before/after minimized: ${beforeHidden}/${afterHidden}`,
  );

  // Off offers to clear; Keep it keeps the data.
  const clear = page.getByRole("button", {
    name: "Clear recorded data",
    exact: true,
  });
  await clear.waitFor();
  check(
    "switching off offers to clear, with the offer focused",
    await clear.evaluate((el) => el === document.activeElement),
  );
  await page.getByRole("button", { name: "Keep it", exact: true }).click();
  check(
    "Keep it keeps the recorded data",
    (await clear.count()) === 0 && ((await stored())?.activeSeconds ?? 0) > 0,
  );

  // The report goes to the clipboard.
  await app.evaluate(({ clipboard }) => clipboard.clear());
  await copyButton().click();
  await page
    .getByText("Copied your playtest report to the clipboard.")
    .waitFor();
  const report = await app.evaluate(({ clipboard }) => clipboard.readText());
  check(
    "the copied report has chapter time, the hint and the stall time",
    report.startsWith("AFTERWORD playtest report") &&
      report.includes(`Chapter ${CHAPTER}:`) &&
      report.includes(`${firstPage}: not solved; 1 hint; 0 wrong solves`) &&
      report.includes("Time since last progress:"),
  );
  await app.evaluate(({ clipboard }) => clipboard.clear());

  // Off again with Clear: empty on screen and on disk.
  await toggle().check();
  await toggle().uncheck();
  await clear.click();
  await page.getByText("The playtest log is cleared.").waitFor();
  const cleared = await stored();
  check(
    "Clear recorded data empties the log on disk",
    !!cleared &&
      cleared.activeSeconds === 0 &&
      !Object.keys(cleared.hints).length,
  );
  check(
    "the page says nothing is recorded",
    (await page.getByText("Nothing recorded yet.").count()) === 1,
  );
  check("no network requests", network.length === 0);
  check("no renderer errors", errors.length === 0);
}

main()
  .catch((error) => {
    console.error(error);
    failures.push("script error");
  })
  .finally(async () => {
    await app?.evaluate(({ app }) => app.exit()).catch(() => {});
    if (failures.length) {
      console.error(`FAILED: ${failures.length} check(s)`);
      process.exitCode = 1;
    } else console.log("PASS: playtest log checks");
  });
