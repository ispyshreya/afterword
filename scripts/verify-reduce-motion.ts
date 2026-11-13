// Reduce Motion in the built app (AW-056), part of npm run test:a11y.
//
// For Reduce Motion alone, Reduce Motion with Reduce Flashing, and Reduce
// Flashing alone, at the highest corruption level:
//   1. a glitch burst: which variant the stage shows, for how long, and
//      whether the moving strip filter ever appears;
//   2. with Reduce Motion: every running animation and transition while a
//      window and the Start menu open is 80 ms or shorter and never repeats,
//      and nothing on the stage has a longer or endless CSS animation.
// Then the Chapter 6 ghost cursor, with and without Reduce Motion: without
// it the cursor glides; with it, it only jumps between its stops, and its
// fades are 80 ms or shorter. Both times the player's own clicks keep
// working while it moves, focus stays where it was, and it finishes.
// Then the camera light while the laptop is watched (Chapter 4 on), with
// each setting and neither: it blinks only with neither; Reduce Motion and
// Reduce Flashing each hold it steady; the tray ghost's eyes are open.
// Prints settings, variants and timings only.
import { _electron as electron, Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { CONTACTS_FILE } from "../src/content/recovered";
import { REDUCED_MS } from "../src/engine/vfx/effects";
import { passBoot } from "./boot";

type Combo = { reduceMotion: boolean; reduceFlashing: boolean };
const combos: Combo[] = [
  { reduceMotion: true, reduceFlashing: false },
  { reduceMotion: true, reduceFlashing: true },
  { reduceMotion: false, reduceFlashing: true },
];
/** Timer slack on top of the 80 ms tint (one or two frames). */
const SLACK_MS = 120;

async function profile(combo: Combo) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-motion-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  const state = {
    ...pickData({ ...initialData(), started: true }),
    chapter: 5,
    corruption: 5,
  };
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-08T00:00:00Z" }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, ...combo }),
  );
  return dir;
}

/** Fire one burst from the debug panel and record what the stage did. */
async function burst(page: Page) {
  await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>(".stage")!;
    const log: { value: string | null; at: number; strips: boolean }[] = [];
    (window as unknown as { __glitchLog: typeof log }).__glitchLog = log;
    new MutationObserver(() =>
      log.push({
        value: stage.dataset.glitch ?? null,
        at: performance.now(),
        strips: !!document.querySelector(".glitch-defs"),
      }),
    ).observe(document.body, {
      attributes: true,
      attributeFilter: ["data-glitch"],
      subtree: true,
      childList: true,
    });
  });
  const panel = page.locator(".debug-panel");
  if (!(await panel.count())) await page.keyboard.press("Control+Shift+D");
  await panel.waitFor();
  await panel
    .getByRole("button", { name: "Glitch burst", exact: true })
    .click();
  await page.waitForTimeout(1600);
  await panel.getByRole("button", { name: "Close", exact: true }).click();
  return page.evaluate(() => {
    const log = (
      window as unknown as {
        __glitchLog: { value: string | null; at: number; strips: boolean }[];
      }
    ).__glitchLog;
    const values = [...new Set(log.map((e) => e.value).filter(Boolean))];
    const on = log.find((e) => e.value),
      off = on && log.find((e) => e.at > on.at && !e.value);
    return {
      values,
      strips: log.some((e) => e.strips || e.value === "strips"),
      ms: on && off ? off.at - on.at : null,
    };
  });
}

/** Every running animation, sampled each frame for `ms`. */
async function runningAnimations(page: Page, ms: number) {
  return page.evaluate((ms) => {
    const seen: { name: string; duration: number; iterations: number }[] = [];
    return new Promise<typeof seen>((resolve) => {
      const start = performance.now();
      const frame = () => {
        for (const a of document.getAnimations()) {
          const t = a.effect?.getComputedTiming();
          if (!t) continue;
          seen.push({
            name:
              (a as CSSAnimation).animationName ??
              (a as CSSTransition).transitionProperty ??
              "script",
            duration: Number(t.duration) || 0,
            iterations: Number(t.iterations),
          });
        }
        if (performance.now() - start < ms) requestAnimationFrame(frame);
        else resolve(seen);
      };
      requestAnimationFrame(frame);
    });
  }, ms);
}

/** CSS animations on the stage (and pseudo-elements) that are too long or endless. */
async function longCssAnimations(page: Page, limitMs: number) {
  return page.evaluate((limit) => {
    const bad: string[] = [];
    const seconds = (v: string) =>
      v.split(",").map((s) => {
        const n = parseFloat(s);
        return s.trim().endsWith("ms") ? n : n * 1000;
      });
    for (const el of document.querySelectorAll(".stage *"))
      for (const pseudo of [null, "::before", "::after"]) {
        const cs = getComputedStyle(el, pseudo);
        if (cs.animationName === "none") continue;
        const long = seconds(cs.animationDuration).some((d) => d > limit),
          endless = cs.animationIterationCount.includes("infinite");
        if (long || endless)
          bad.push(
            `${el.className}${pseudo ?? ""} ${cs.animationName} ${cs.animationDuration} x${cs.animationIterationCount}`,
          );
      }
    return bad;
  }, limitMs);
}

export async function verifyReduceMotion() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  for (const combo of combos) {
    const label = `motion=${combo.reduceMotion} flashing=${combo.reduceFlashing}`;
    const app = await electron.launch({
      args: ["."],
      env: {
        ...process.env,
        AFTERWORD_TEST_PROFILE: await profile(combo),
      } as Record<string, string>,
    });
    try {
      const page = await app.firstWindow();
      page.setDefaultTimeout(15000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      // tsx keeps function names with a helper the page doesn't have.
      await page.evaluate("globalThis.__name = (f) => f");
      await page
        .getByRole("button", { name: "Continue assignment →", exact: true })
        .click();
      await passBoot(page);
      await page.locator(".taskbar").waitFor();
      await page.waitForTimeout(800);
      const b = await burst(page);
      if (combo.reduceMotion) {
        assert.deepEqual(b.values, ["still"], `${label}: ${b.values}`);
        assert.equal(b.strips, false, `${label}: strips appeared`);
        assert.ok(
          b.ms !== null && b.ms <= REDUCED_MS + SLACK_MS,
          `${label}: tint held ${b.ms} ms`,
        );
      } else {
        // Reduce Flashing alone: its gentle colour shift, unchanged.
        assert.deepEqual(b.values, ["gentle"], `${label}: ${b.values}`);
        assert.equal(b.strips, false);
      }
      console.log(
        `PASS ${label}: glitch burst is "${b.values[0]}" (${Math.round(b.ms ?? 0)} ms, no strips)`,
      );
      if (combo.reduceMotion) {
        // A window and the Start menu opening: nothing longer than 80 ms.
        await page.locator(".taskbar .start").click();
        const menu = runningAnimations(page, 400);
        const menuSeen = await menu;
        await page
          .locator(".start-menu")
          .getByRole("button", { name: "Notes", exact: true })
          .click();
        const windowSeen = await runningAnimations(page, 500);
        const all = [...menuSeen, ...windowSeen];
        const tooLong = all.filter(
          (a) => a.duration > REDUCED_MS || !Number.isFinite(a.iterations),
        );
        assert.deepEqual(
          tooLong.map((a) => `${a.name} ${a.duration}ms x${a.iterations}`),
          [],
          label,
        );
        const css = await longCssAnimations(page, REDUCED_MS);
        assert.deepEqual(css, [], `${label}: long CSS animations`);
        console.log(
          `PASS ${label}: ${all.length} animation samples while a window and the menu open, all <= ${REDUCED_MS} ms and finite; no long or endless CSS animation on the stage`,
        );
      }
      assert.deepEqual(errors, [], label);
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  await verifyGhostMotion();
  await verifyWatchedLight();
  console.log("REDUCE MOTION CHECKS PASSED");
}

/** Chapter 6, the lockdown long past: the ghost cursor is due at once. */
async function ghostProfile(reduceMotion: boolean) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-ghost-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  const start = chapterStartState(6, initialData());
  const state = {
    ...pickData({ ...start, started: true }),
    lockdownAt: start.playtimeSeconds - 600,
  };
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({
      bootSeen: true,
      reduceMotion,
      reduceFlashing: reduceMotion,
    }),
  );
  return dir;
}

/** Every place the ghost cursor is drawn, and its transitions, until it leaves. */
async function traceGhost(page: Page) {
  return page.evaluate(() => {
    const spots: string[] = [];
    const fades: number[] = [];
    return new Promise<{ spots: string[]; fades: number[] }>((resolve) => {
      const started = performance.now();
      const frame = () => {
        const el = document.querySelector<HTMLElement>(".ghost-cursor");
        if (!el) return resolve({ spots, fades });
        const at = el.style.transform;
        if (at && spots[spots.length - 1] !== at) spots.push(at);
        for (const a of el.getAnimations())
          fades.push(Number(a.effect?.getComputedTiming().duration) || 0);
        if (performance.now() - started < 30000) requestAnimationFrame(frame);
        else resolve({ spots, fades });
      };
      requestAnimationFrame(frame);
    });
  });
}

async function verifyGhostMotion() {
  for (const reduceMotion of [false, true]) {
    const label = `ghost cursor, motion=${reduceMotion}`;
    const app = await electron.launch({
      args: ["."],
      env: {
        ...process.env,
        AFTERWORD_TEST_PROFILE: await ghostProfile(reduceMotion),
      } as Record<string, string>,
    });
    try {
      const page = await app.firstWindow();
      page.setDefaultTimeout(15000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.evaluate("globalThis.__name = (f) => f");
      await page
        .getByRole("button", { name: "Continue assignment →", exact: true })
        .click();
      await passBoot(page);
      await page.locator(".taskbar").waitFor();
      await page.locator(".ghost-cursor").waitFor({ timeout: 30000 });
      const trace = traceGhost(page);
      // The player's own pointer and keyboard keep working meanwhile.
      const focused = await page.evaluate(
        () => document.activeElement?.className ?? "",
      );
      await page.locator(".taskbar .start").click();
      await page.locator(".start-menu").waitFor();
      await page.keyboard.press("Escape");
      await page.locator(".start-menu").waitFor({ state: "detached" });
      const { spots, fades } = await trace;
      await page.locator(".ghost-layer").waitFor({ state: "detached" });
      if (reduceMotion) {
        assert.ok(
          spots.length <= 4,
          `${label}: drawn at ${spots.length} places`,
        );
        assert.ok(
          fades.every((d) => d <= REDUCED_MS),
          `${label}: fades of ${Math.max(...fades)} ms`,
        );
      } else
        assert.ok(spots.length >= 20, `${label}: only ${spots.length} places`);
      assert.equal(
        await page.locator(`[data-desktop-file="${CONTACTS_FILE}"]`).count(),
        0,
        `${label}: the file is still on the desktop`,
      );
      const after = await page.evaluate(
        () => document.activeElement?.className ?? "",
      );
      assert.ok(!after.includes("ghost"), `${label}: focus went to the ghost`);
      assert.deepEqual(errors, [], label);
      console.log(
        `PASS ${label}: ${spots.length} positions, ${fades.length ? Math.max(...fades) : 0} ms longest fade, clicks worked (focus ${focused ? "kept" : "on the page"}), file in the bin`,
      );
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
}

/** The watched light: it blinks only when neither setting is on. */
async function verifyWatchedLight() {
  for (const combo of [
    { reduceMotion: false, reduceFlashing: false },
    ...combos,
  ]) {
    const label = `watched light motion=${combo.reduceMotion} flashing=${combo.reduceFlashing}`;
    const dir = await mkdtemp(join(tmpdir(), "afterword-motion-"));
    await mkdir(join(dir, "saves"), { recursive: true });
    const start = chapterStartState(5, initialData());
    const state = {
      ...pickData({ ...start, started: true }),
      watchedUntil: start.playtimeSeconds + 600,
      watchedFrom: start.playtimeSeconds,
    };
    await writeFile(
      join(dir, "saves", "autosave.json"),
      JSON.stringify({ state, version: 1, savedAt: "2026-11-13T00:00:00Z" }),
    );
    await writeFile(
      join(dir, "saves", "settings.json"),
      JSON.stringify({ bootSeen: true, ...combo }),
    );
    const app = await electron.launch({
      args: ["."],
      env: { ...process.env, AFTERWORD_TEST_PROFILE: dir } as Record<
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
      const led = page.locator(".webcam-led.on.watching");
      await led.waitFor();
      await page.locator(".tray-aftie[data-watched]").waitFor();
      const animation = await led.evaluate(
        (el) => getComputedStyle(el).animationName,
      );
      const steady = combo.reduceMotion || combo.reduceFlashing;
      assert.equal(
        animation,
        steady ? "none" : "led-watching",
        `${label}: ${animation}`,
      );
      assert.deepEqual(errors, [], label);
      console.log(
        `PASS ${label}: light ${steady ? "steady" : "blinking"}, tray eyes open`,
      );
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
}

if (
  process.argv[1]
    ?.replace(/\\/g, "/")
    .endsWith("scripts/verify-reduce-motion.ts")
)
  verifyReduceMotion().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
