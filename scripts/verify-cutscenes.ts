// The ending cutscenes in the built app (round 15, E2-E4), part of
// npm run test:a11y. Every ending is replayed from the endings gallery, the
// way a player remembers one, for full effects, Reduce Motion, Reduce
// Flashing and both:
//   1. every shot of the ending's scene list appears, in order, with a
//      non-empty caption in a live region (and its headline when it has one);
//   2. Reduce Motion: every shot is one held frame (the canvas draws once);
//      otherwise moving shots redraw on their clock;
//   3. Reduce Flashing: no shot's lights alternate;
//   4. the Continue button is reached with Tab and advances with Enter, and
//      keeps focus from shot to shot;
//   5. the episode's speaker is drawn and captioned line by line; with full
//      effects her canvas keeps redrawing (talking and blinking), with
//      Reduce Motion it holds;
//   6. the ending that closes on the camera light keeps it on, in its
//      socket, on the closing screen;
//   7. the frame rate holds 55+ through a walking shot and its cross-fade;
//   8. the replay leaves the saved run exactly as it was.
// Prints ending ids, shot ids, counts and timings only (never story text).
// AFTERWORD_CUTSCENE_SHOTS=<dir> (or the tracked opt-in, which uses
// audit/screenshots/SPOILERS/cutscenes) also saves a screenshot of every
// shot; they show story content, so name a folder under SPOILERS/.
import { _electron as electron, Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { captureDir, wantsTrackedCaptures } from "./capture-dirs";
import { initialData, pickData } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { conditionalShotIds, endingCutscenes } from "../src/content/cutscenes";
import { shotsRecorded } from "../src/engine/vfx/cutscene";
import type { EndingId } from "../src/content/endings";

type Combo = { reduceMotion: boolean; reduceFlashing: boolean };
const ORDER: EndingId[] = ["E0", "A", "B", "C", "D"];
const runs: { combo: Combo; endings: EndingId[] }[] = [
  { combo: { reduceMotion: false, reduceFlashing: false }, endings: ORDER },
  { combo: { reduceMotion: true, reduceFlashing: false }, endings: ["A", "C"] },
  {
    combo: { reduceMotion: false, reduceFlashing: true },
    endings: ["E0", "B", "C"],
  },
  { combo: { reduceMotion: true, reduceFlashing: true }, endings: ["E0", "D"] },
];
const MIN_FPS = 55;
/** Screenshots only on request: the variable, or the tracked opt-in. */
const shotsDir =
  process.env.AFTERWORD_CUTSCENE_SHOTS || wantsTrackedCaptures()
    ? captureDir("cutscenes")
    : undefined;

/**
 * Which run-dependent shots were recorded. The runs with Reduce Motion off
 * carry a record for every ending (every conditional shot earned); the
 * others carry none, like a save from before the record existed.
 */
const recordFor = (combo: Combo, id: EndingId): string[] | undefined =>
  combo.reduceFlashing
    ? undefined
    : conditionalShotIds(id, ["flaggedDevan", "pressTestimony"]);

async function profile(combo: Combo) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-cutscene-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  const state = {
    ...pickData({ ...chapterStartState(2, initialData()), started: true }),
    endingsSeen: ORDER,
    endingShots: Object.fromEntries(
      ORDER.flatMap((id) => {
        const ids = recordFor(combo, id);
        return ids ? [[id, ids]] : [];
      }),
    ),
  };
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, ...combo }),
  );
  return dir;
}

const label = (c: Combo) =>
  c.reduceMotion && c.reduceFlashing
    ? "both"
    : c.reduceMotion
      ? "reduce motion"
      : c.reduceFlashing
        ? "reduce flashing"
        : "full effects";

/** Tab until the Continue button has focus; true if it does. */
async function tabToContinue(page: Page) {
  for (let i = 0; i < 12; i++) {
    if (
      await page.evaluate(
        () => document.activeElement?.textContent?.trim() === "Continue →",
      )
    )
      return true;
    await page.keyboard.press("Tab");
  }
  return false;
}

/** Frames per second over `ms`, by requestAnimationFrame. */
const fps = (page: Page, ms: number, during?: () => Promise<void>) =>
  Promise.all([
    // A string, so the bundler adds no helpers the page does not have.
    page.evaluate(
      `new Promise((done) => { let n = 0; const start = performance.now();
        const step = (now) => { n++; if (now - start < ${ms}) requestAnimationFrame(step);
          else done((n * 1000) / (now - start)); };
        requestAnimationFrame(step); })`,
    ) as Promise<number>,
    during?.(),
  ]).then(([f]) => f);

async function replayEnding(
  page: Page,
  id: EndingId,
  combo: Combo,
  tag: string,
) {
  const expected = shotsRecorded(endingCutscenes[id], recordFor(combo, id)).map(
    (s) => s.id,
  );
  await page
    .locator(".ending-grid article")
    .nth(ORDER.indexOf(id))
    .getByRole("button", { name: "Remember", exact: true })
    .click();
  // Through the steps before the cutscene.
  for (let i = 0; i < 20 && !(await page.locator(".cutscene").count()); i++) {
    const skip = page.getByRole("button", {
      name: "Continue to epilogue →",
      exact: true,
    });
    if (await skip.count()) await skip.click().catch(() => undefined);
    else
      await page
        .getByRole("button", { name: "Continue →", exact: true })
        .click({ timeout: 1500 })
        .catch(() => undefined);
    await page.waitForTimeout(150);
  }
  await page.locator(".cutscene").waitFor({ timeout: 10000 });
  assert.ok(
    await tabToContinue(page),
    `${tag} ${id}: Continue is not reachable with Tab`,
  );
  const seen: string[] = [];
  let fpsLow = Infinity;
  for (let i = 0; i < expected.length; i++) {
    const fig = page.locator(".cutscene");
    const shot = (await fig.getAttribute("data-shot"))!;
    seen.push(shot);
    const frames = await fig.getAttribute("data-frames");
    const lights = await fig.getAttribute("data-lights");
    const caption = (
      await page.locator(".cutscene-screen .cutscene-caption").innerText()
    ).trim();
    const live = await page
      .locator(".cutscene-screen .cutscene-caption")
      .getAttribute("aria-live");
    assert.ok(caption.length > 10, `${tag} ${shot}: no caption`);
    assert.equal(
      live,
      "polite",
      `${tag} ${shot}: caption is not a live region`,
    );
    const spec = endingCutscenes[id].find((s) => s.id === shot)!;
    if (spec.headline)
      assert.equal(
        await page.locator(".cutscene-headline").count(),
        1,
        `${tag} ${shot}: headline missing`,
      );
    if (combo.reduceMotion)
      assert.equal(frames, "held", `${tag} ${shot}: moves under Reduce Motion`);
    if (combo.reduceFlashing)
      assert.notEqual(
        lights,
        "alternating",
        `${tag} ${shot}: lights alternate under Reduce Flashing`,
      );
    if (!combo.reduceFlashing && spec.lights)
      assert.equal(lights, "alternating", `${tag} ${shot}: lights missing`);
    // Let the shot run a little, then count the frames its canvas drew.
    if (shotsDir) {
      await page.waitForTimeout(900);
      await page.screenshot({
        path: join(shotsDir, `${tag.replace(/ /g, "-")}-${id}-${shot}.png`),
      });
    }
    const drawn = Number(
      await page
        .locator(".cutscene .cutscene-canvas:not(.cutscene-fade)")
        .getAttribute("data-frames"),
    );
    if (frames === "held")
      assert.equal(drawn, 1, `${tag} ${shot}: a held shot redrew (${drawn})`);
    else if (!shotsDir) {
      await page.waitForTimeout(500);
      const later = Number(
        await page
          .locator(".cutscene .cutscene-canvas:not(.cutscene-fade)")
          .getAttribute("data-frames"),
      );
      assert.ok(later > 1, `${tag} ${shot}: an animated shot did not redraw`);
    }
    // Space (with nothing focused) and a click each move exactly one shot,
    // and nothing else on the screen reacts.
    if (i < 2 && i < expected.length - 1) {
      if (i === 0) {
        await page.evaluate(() =>
          (document.activeElement as HTMLElement | null)?.blur(),
        );
        await page.keyboard.press("Space");
      } else await page.locator(".cutscene").click();
      await page.waitForFunction(
        (prev) =>
          document.querySelector(".cutscene")?.getAttribute("data-shot") !==
          prev,
        shot,
        { timeout: 3000 },
      );
      await page.waitForTimeout(300);
      assert.equal(
        await page.locator(".cutscene").getAttribute("data-shot"),
        expected[i + 1],
        `${tag} ${shot}: one ${i === 0 ? "key press" : "click"} skipped a shot`,
      );
      assert.ok(
        await tabToContinue(page),
        `${tag} ${id}: Continue is not reachable with Tab after an advance`,
      );
      continue;
    }
    // Frame rate through a walking shot and into the next shot's cross-fade.
    if (
      !combo.reduceMotion &&
      spec.motion === "walk" &&
      i < expected.length - 1
    ) {
      const f = await fps(page, 1200, async () => {
        await page.waitForTimeout(600);
        await page.keyboard.press("Enter");
      });
      fpsLow = Math.min(fpsLow, f);
      continue;
    }
    if (i < expected.length - 1) {
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        (prev) =>
          document.querySelector(".cutscene")?.getAttribute("data-shot") !==
          prev,
        shot,
        { timeout: 3000 },
      );
      const kept = await page.evaluate(
        () => document.activeElement?.textContent?.trim() === "Continue →",
      );
      assert.ok(
        kept,
        `${tag} ${shot}: Continue lost focus after a shot change`,
      );
    }
  }
  assert.deepEqual(seen, expected, `${tag} ${id}: shots out of order`);
  if (Number.isFinite(fpsLow))
    assert.ok(fpsLow >= MIN_FPS, `${tag} ${id}: ${fpsLow.toFixed(1)} fps`);
  await page.keyboard.press("Enter");

  // The episode, for the endings that have it.
  if (id === "C" || id === "D") {
    const stage = page.locator(".episode-stage");
    await stage.waitFor({ timeout: 5000 });
    const caption = (
      await stage.locator(".cutscene-caption").innerText()
    ).trim();
    assert.ok(caption.length > 12, `${tag} ${id}: episode line has no caption`);
    assert.equal(
      await stage.locator(".cutscene-caption b").innerText(),
      "CALLIE",
    );
    const canvas = stage.locator(".cutscene-canvas:not(.cutscene-fade)");
    const before = Number(await canvas.getAttribute("data-frames"));
    await page.waitForTimeout(1500);
    const after = Number(await canvas.getAttribute("data-frames"));
    if (shotsDir)
      await page.screenshot({
        path: join(shotsDir, `${tag.replace(/ /g, "-")}-${id}-episode.png`),
      });
    if (combo.reduceMotion)
      assert.equal(
        after,
        1,
        `${tag} ${id}: the speaker moved under Reduce Motion`,
      );
    else
      assert.ok(
        after > before + 5,
        `${tag} ${id}: the speaker did not animate`,
      );
    console.log(`  ${id} episode: ${after - before} frames in 1.5 s`);
  }

  // On to the closing screen.
  for (let i = 0; i < 30; i++) {
    if (
      await page
        .getByRole("button", { name: "Back to the gallery", exact: true })
        .count()
    )
      break;
    const next = page.getByRole("button", { name: "Continue →", exact: true });
    if (await next.count())
      await next.click({ timeout: 1500 }).catch(() => undefined);
    else await page.waitForTimeout(400);
  }
  if (id === "A") {
    await page.locator('.ending-screen[data-step="done"]').waitFor();
    const light = page.locator(".webcam-led.on.held[data-final]");
    assert.equal(
      await light.count(),
      1,
      `${tag} A: the closing screen lost the camera light`,
    );
    const box = await light.boundingBox(),
      socket = await page.locator(".webcam-notch").boundingBox();
    assert.ok(
      box &&
        socket &&
        box.x > socket.x &&
        box.x < socket.x + socket.width &&
        box.y < socket.y + socket.height,
      `${tag} A: the light is not in its notch socket`,
    );
    // Nothing covers it: the pixel at its centre is the lit colour.
    const centre = await page.screenshot({
      clip: {
        x: box!.x + box!.width / 2 - 0.5,
        y: box!.y + box!.height / 2 - 0.5,
        width: 1,
        height: 1,
      },
    });
    const [r, gr] = PNG.sync.read(centre).data;
    assert.ok(
      gr > 200 && r > 150,
      `${tag} A: the camera light is hidden (${r},${gr})`,
    );
    if (shotsDir)
      await page.screenshot({
        path: join(shotsDir, `${tag.replace(/ /g, "-")}-A-closing.png`),
      });
  }
  await page
    .getByRole("button", { name: "Back to the gallery", exact: true })
    .click();
  await page.getByRole("heading", { name: "What we leave behind." }).waitFor();
  console.log(
    `  ${id}: ${seen.length} shots in order${Number.isFinite(fpsLow) ? `, lowest ${fpsLow.toFixed(1)} fps` : ""}`,
  );
}

export async function verifyCutscenes() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  if (shotsDir) await mkdir(shotsDir, { recursive: true });
  for (const { combo, endings } of runs) {
    const tag = label(combo);
    console.log(`CUTSCENES ${tag}`);
    const app = await electron.launch({
      args: ["."],
      env: {
        ...process.env,
        AFTERWORD_TEST_PROFILE: await profile(combo),
      } as Record<string, string>,
    });
    const errors: string[] = [];
    try {
      const page = await app.firstWindow();
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error" && !m.text().includes("Autofocus"))
          errors.push(m.text());
      });
      await page.getByRole("button", { name: /^Endings/ }).click();
      for (const id of endings) await replayEnding(page, id, combo, tag);
      const saved = await page.evaluate(async () => {
        const s = await window.afterword!.load();
        return (s.autosave as { state: { chapter: number; ending: unknown } })
          .state;
      });
      assert.ok(
        saved.chapter === 2 && saved.ending === null,
        `${tag}: a replay changed the saved run`,
      );
      assert.deepEqual(errors, [], `${tag}: renderer errors`);
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  console.log("ALL CUTSCENE CHECKS PASSED");
}

if (
  process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/verify-cutscenes.ts")
)
  verifyCutscenes().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
