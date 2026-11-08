// Reduce Motion in the built app (AW-056), part of npm run test:a11y.
//
// For Reduce Motion alone, Reduce Motion with Reduce Flashing, and Reduce
// Flashing alone, at the highest corruption level:
//   1. a glitch burst: which variant the stage shows, for how long, and
//      whether the moving strip filter ever appears;
//   2. with Reduce Motion: every running animation and transition while a
//      window and the Start menu open is 80 ms or shorter and never repeats,
//      and nothing on the stage has a longer or endless CSS animation.
// Prints settings, variants and timings only.
import { _electron as electron, Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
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
  console.log("REDUCE MOTION CHECKS PASSED");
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
