// Remote wipe in already-open app windows (AW-025). Loads a run with the
// wipe under way, opens the recordings and photo apps before a batch edge,
// keeps them open across it, and checks every sampled list count against
// the shared visibility model. Captures stay in the scratch folder.
import { _electron as electron, Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { passBoot } from "./boot";
import { captureDir } from "./capture-dirs";
import { initialData, pickData } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { appItems, viewOf } from "../src/content/visibility";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";
import { climaxStage } from "../src/engine/vfx/climax";

/** Seconds left on the wipe when the run is loaded. */
const START = 155;
/**
 * Sample until this many seconds are left (crosses the 140-second edge).
 * The window sits in the climax's second stage, before windows of wiped
 * apps start melting away (vfx/climax.ts), so both views stay open.
 */
const UNTIL = 137;

export async function verifyWipeViews() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const privateDir = captureDir("environment");
  await mkdir(privateDir, { recursive: true });
  const base = chapterStartState(7, initialData());
  const state = { ...base, started: true, mounted: true, wipeSeconds: START };
  const model = (app: string, seconds: number) =>
    appItems(app, viewOf({ ...state, wipeSeconds: seconds })).length;
  // The run must cross a batch edge in the sampled window, or the check
  // proves nothing about open views.
  assert.notEqual(model("Waveline", START), model("Waveline", UNTIL));
  // Neither view melts away while it is being sampled.
  assert.equal(climaxStage(UNTIL), climaxStage(START));
  assert.ok(["steady", "unease"].includes(climaxStage(UNTIL)!));

  const profile = await mkdtemp(join(tmpdir(), "afterword-wipe-views-"));
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({
      version: 1,
      savedAt: "2026-11-08T00:00:00Z",
      state: pickData(state),
    }),
  );
  await writeFile(
    join(profile, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true }),
  );
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  try {
    const page = await app.firstWindow();
    page.setDefaultTimeout(15000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page
      .getByRole("button", { name: "Continue assignment →", exact: true })
      .click();
    await passBoot(page);
    await page.locator(".taskbar").waitFor();
    for (let i = 0; i < 20 && (await page.locator(".os-window").count()); i++) {
      await page
        .locator('.os-window.active .window-controls button[title="Close"]')
        .last()
        .click()
        .catch(() => {});
      await page.waitForTimeout(200);
    }
    const open = async (name: string) => {
      await page.locator(".taskbar .start").click();
      await page
        .locator(".start-menu")
        .getByRole("button", { name, exact: true })
        .click();
      await page.locator(`.os-window[data-window-id="${name}"]`).waitFor();
    };
    await open("Waveline");
    await open("Snapshots");
    const seen = new Set<number>();
    let last = START + 1;
    const deadline = Date.now() + (START - UNTIL + 30) * 1000;
    while (last > UNTIL) {
      assert.ok(Date.now() < deadline, "the wipe banner stopped counting");
      const sample = await sampleCounts(page);
      if (!sample) continue;
      last = sample.seconds;
      if (seen.has(sample.seconds)) continue;
      seen.add(sample.seconds);
      // The mounted drive's recording is listed after the library.
      assert.equal(
        sample.recordings,
        model("Waveline", sample.seconds) + 1,
        `recordings at ${sample.seconds}s`,
      );
      assert.equal(
        sample.photos,
        model("Snapshots", sample.seconds),
        `photographs at ${sample.seconds}s`,
      );
    }
    const counts = [...seen].map((s) => model("Waveline", s));
    assert.ok(new Set(counts).size > 1, "no batch edge was observed");
    await page.screenshot({ path: join(privateDir, "wipe-open-views.png") });
    assert.deepEqual(errors, []);
    console.log(
      `PASS open app windows follow the deletion model across batch edges (${seen.size} samples)`,
    );
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

/**
 * Seconds left and both list counts, read in one synchronous task (one
 * rendered frame), or null before the banner shows.
 */
async function sampleCounts(page: Page) {
  return page.evaluate((total) => {
    const bar =
      document.querySelector<HTMLProgressElement>(".wipe-bar progress");
    if (!bar) return null;
    return {
      seconds: total - bar.value,
      recordings: document.querySelectorAll(
        '.os-window[data-window-id="Waveline"] .audio-sidebar > button',
      ).length,
      photos: document.querySelectorAll(
        '.os-window[data-window-id="Snapshots"] .photo-grid .polaroid',
      ).length,
    };
  }, WIPE_TOTAL_SECONDS);
}

if (
  process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/verify-wipe-views.ts")
)
  verifyWipeViews().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
