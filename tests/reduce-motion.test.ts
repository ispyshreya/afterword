// Reduce Motion variants (AW-056, BUILD_SPEC section 5): every moving effect
// in the catalogue has a still or 0-80 ms variant, the glitch layer and the
// window manager read the setting, and Reduce Flashing keeps its own gentle
// variant. Timings and selectors only.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  effects,
  glitchVariant,
  REDUCED_MS,
  STILL_GLITCH_MS,
} from "../src/engine/vfx/effects";

const effectsCss = readFileSync("src/styles/effects.css", "utf8"),
  globalCss = readFileSync("src/styles/global.css", "utf8"),
  source = (path: string) => readFileSync(path, "utf8");
/** The body of the first rule whose selector list matches exactly. */
function rule(css: string, selector: RegExp) {
  const m = css.match(new RegExp(selector.source + String.raw`\s*\{([^}]*)\}`));
  expect(m, String(selector)).not.toBeNull();
  return m![1];
}

describe("catalogue", () => {
  test("every effect has a compliant Reduce Motion variant", () => {
    for (const [id, v] of Object.entries(effects)) {
      expect(v.reducedMotion.travelPx, id).toBe(0);
      expect(v.reducedMotion.ms, id).toBeGreaterThanOrEqual(0);
      expect(v.reducedMotion.ms, id).toBeLessThanOrEqual(REDUCED_MS);
      // A moving effect can't simply be left as it is.
      expect(v.reduceMotion, id).not.toMatch(/^Unchanged in length/);
    }
  });

  test("glitch bursts, the wipe, windows, menus and cursors are all covered", () => {
    for (const id of [
      "glitchBurst",
      "wipe",
      "dawn",
      "windows",
      "startMenu",
      "restoreFlight",
      "cursors",
      "toasts",
      "iconDrift",
      "wrongShake",
      "pinFlight",
      "sameScar",
      "twoNames",
      "lockdown",
    ])
      expect(effects, id).toHaveProperty(id);
    expect(effects.glitchBurst.reduceMotion).toMatch(/still/);
    expect(effects.glitchBurst.reduceMotion).not.toMatch(/Unchanged/);
  });
});

describe("glitch bursts", () => {
  test("Reduce Motion gives a still tint, alone or with Reduce Flashing", () => {
    expect(glitchVariant({ reduceMotion: false, reduceFlashing: false })).toBe(
      "strips",
    );
    expect(glitchVariant({ reduceMotion: true, reduceFlashing: false })).toBe(
      "still",
    );
    expect(glitchVariant({ reduceMotion: true, reduceFlashing: true })).toBe(
      "still",
    );
    expect(STILL_GLITCH_MS).toBeLessThanOrEqual(REDUCED_MS);
  });

  test("Reduce Flashing alone keeps its gentle colour shift", () => {
    expect(glitchVariant({ reduceMotion: false, reduceFlashing: true })).toBe(
      "gentle",
    );
    expect(rule(effectsCss, /\.stage\[data-glitch="gentle"\]/)).toMatch(
      /glitch-gentle 1\.2s/,
    );
  });

  test("the still tint neither moves nor animates, and is softer with Reduce Flashing", () => {
    const tint = rule(effectsCss, /\.stage\[data-glitch="still"\]/),
      soft = rule(
        effectsCss,
        /\.stage\[data-reduce-flashing="true"\]\[data-glitch="still"\]/,
      );
    for (const body of [tint, soft]) {
      expect(body).toMatch(/filter:/);
      expect(body).not.toMatch(
        /animation|transition|transform|translate|url\(/,
      );
    }
    // No SVG strip filter is involved.
    expect(tint).not.toMatch(/aw-glitch/);
  });

  test("the glitch layer reads both settings", () => {
    const glitch = source("src/engine/vfx/Glitch.tsx");
    expect(glitch).toMatch(/settings\.reduceMotion/);
    expect(glitch).toMatch(/settings\.reduceFlashing/);
    expect(glitch).toMatch(/glitchVariant\(/);
    expect(glitch).toMatch(/STILL_GLITCH_MS/);
  });
});

describe("stylesheet", () => {
  test("every animation and transition finishes at once, including pseudo-elements and repeats", () => {
    const body = rule(
      globalCss,
      /\[data-reduce-motion="true"\] \*,\s*\[data-reduce-motion="true"\] \*::before,\s*\[data-reduce-motion="true"\] \*::after/,
    );
    expect(body).toMatch(/animation-duration: 0\.01ms !important/);
    expect(body).toMatch(/animation-iteration-count: 1 !important/);
    expect(body).toMatch(/animation-delay: 0s !important/);
    expect(body).toMatch(/transition-duration: 0\.01ms !important/);
    expect(body).toMatch(/transition-delay: 0s !important/);
  });

  test("moving glitch effects of late set pieces have still variants", () => {
    const vanish = rule(
      effectsCss,
      /\[data-reduce-motion="true"\] \.wipe-vanish/,
    );
    expect(vanish).toMatch(/wipe-fade 80ms/);
    // wipe-fade only changes opacity.
    expect(rule(effectsCss, /@keyframes wipe-fade/)).not.toMatch(
      /transform|translate|scale/,
    );
    const frozen = rule(
      globalCss,
      /\[data-reduce-motion="true"\]:not\(\[data-reduce-flashing="true"\]\)\s*\.wipe-frozen\.glitching/,
    );
    expect(frozen).toMatch(/animation: none/);
    expect(frozen).toMatch(/filter:/);
  });
});

describe("windows, menus, cursors and the wallpaper change", () => {
  test("windows fade in place in 80 ms with no spring, arc or scale", () => {
    const wm = source("src/engine/os/WindowManager.tsx");
    const still = wm.slice(
      wm.indexOf("const stillVariants"),
      wm.indexOf("function WindowFrame"),
    );
    expect(still).toMatch(/hidden: \{ opacity: 0 \}/);
    expect(still).not.toMatch(/spring|scale: 0|origin/);
    expect(wm).toMatch(/REDUCED_MS \/ 1000/);
    expect(wm).toMatch(/reduceMotion\s*\?\s*stillVariants/);
    // Puffs and settle bounces are skipped.
    expect(wm.match(/settings\.reduceMotion\) return/g)?.length).toBe(2);
  });

  test("the start menu fades in together", () => {
    const menu = source("src/engine/os/StartMenu.tsx");
    expect(menu).toMatch(/settings\.reduceMotion/);
    expect(menu).toMatch(/REDUCED_MS \/ 1000/);
  });

  test("the busy cursor holds still and the drip is off", () => {
    expect(source("src/engine/os/cursors.ts")).toMatch(
      /dataset\.reduceMotion === "true"/,
    );
    expect(source("src/App.tsx")).toMatch(
      /corruption >= 4 && !g\.settings\.reduceMotion/,
    );
  });

  test("the wallpaper change happens within 80 ms", () => {
    expect(source("src/apps/Endings/EndingSequence.tsx")).toMatch(
      /motionMs\(stepMs\(step, reduceMotion, 0\), reduceMotion\)/,
    );
  });
});
