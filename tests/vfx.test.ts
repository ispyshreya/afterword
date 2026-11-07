// Set pieces 2-10 and the horror VFX layer (roadmap 3.3, AW-025, Requirements
// Matrix group D). Timings, shapes and accessibility variants only; no story
// text is asserted here.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  DOODLE_STROKES,
  letterSteps,
  RevealPiece,
  setPieces,
  SILENT_TYPING_MS,
  TITLE_DONE_MS,
} from "../src/content/setpieces";
import { effects, motionMs, REDUCED_MS } from "../src/engine/vfx/effects";
import {
  DRIFT_UNSEEN_PX,
  glitchShape,
  ICON_DRIFT_COOLDOWN_MS,
  nextFlickerDelay,
  nextGlitchDelay,
  pickDrift,
} from "../src/engine/vfx/schedule";
import { ICON_CELL, ICON_ORIGIN, ICON_ROWS } from "../src/engine/os/iconGrid";
import {
  desktopIconCells,
  vanishingDesktopApps,
  visibleDesktopApps,
} from "../src/engine/os/Desktop";
import { mixColor } from "../src/engine/procedural/Wallpaper";
import {
  fsView,
  nodeSurvivesWipe,
  nodeVanishing,
  T_DRIVE,
  visibleFiles,
} from "../src/content/filesystem";
import { viewOf } from "../src/content/visibility";
import { toolsForChapter } from "../src/engine/systems/tools";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";

/** A seeded random source, so shapes are reproducible. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const css = readFileSync("src/styles/effects.css", "utf8");
const reveal = (id: string) => setPieces[id] as RevealPiece;

describe("accessibility variants for every effect", () => {
  test("every effect states its full, Reduce Motion and Reduce Flashing behaviour", () => {
    expect(Object.keys(effects).length).toBeGreaterThanOrEqual(20);
    for (const [id, v] of Object.entries(effects)) {
      expect(v.full.length, id).toBeGreaterThan(10);
      expect(v.reduceMotion.length, id).toBeGreaterThan(5);
      expect(v.reduceFlashing.length, id).toBeGreaterThan(5);
    }
  });

  test("Reduce Motion caps animation durations at 80 ms", () => {
    expect(REDUCED_MS).toBe(80);
    expect(motionMs(650, true)).toBe(80);
    expect(motionMs(40, true)).toBe(40);
    expect(motionMs(650, false)).toBe(650);
  });

  test("moving effects have Reduce Motion rules and flashing ones Reduce Flashing rules", () => {
    for (const cls of [
      ".boot-heart",
      ".pin-sparkle",
      ".deduction-page.wrong-shake",
      ".tools-grid button.flipping",
      ".mascot-button.look",
      ".desktop-icon.drifted",
      ".wipe-flame",
      ".credits-aftie",
    ])
      expect(css, cls).toContain(`[data-reduce-motion="true"] ${cls}`);
    for (const cls of [".mark-pixel", ".wipe-vanish"])
      expect(css, cls).toContain(`[data-reduce-flashing="true"] ${cls}`);
    expect(css).toMatch(/\.stage\[data-glitch="gentle"\]/);
    expect(css).toMatch(/\.wallpaper-flicker\.gentle/);
    expect(css).toMatch(/\.film-grain > div\.still/);
  });
});

describe("glitch bursts and flicker", () => {
  test("bursts slice the stage into 6-10 strips offset 8-30 px for 120-300 ms", () => {
    for (let seed = 1; seed < 200; seed++) {
      const shape = glitchShape(seeded(seed));
      expect(shape.strips.length).toBeGreaterThanOrEqual(6);
      expect(shape.strips.length).toBeLessThanOrEqual(10);
      expect(shape.ms).toBeGreaterThanOrEqual(120);
      expect(shape.ms).toBeLessThanOrEqual(300);
      expect(shape.split).toBeGreaterThan(0);
      let y = 0;
      for (const strip of shape.strips) {
        expect(strip.y).toBe(y);
        expect(strip.h).toBeGreaterThan(0);
        expect(Math.abs(strip.dx)).toBeGreaterThanOrEqual(8);
        expect(Math.abs(strip.dx)).toBeLessThanOrEqual(30);
        y += strip.h;
      }
      expect(y).toBe(720);
    }
  });

  test("random bursts: none below level 5, every 60-120 s at 5, every 20-30 s during the wipe", () => {
    for (let level = 0; level < 5; level++) expect(nextGlitchDelay(level, false)).toBeNull();
    const rand = seeded(7);
    for (let i = 0; i < 100; i++) {
      const five = nextGlitchDelay(5, false, rand)!;
      expect(five).toBeGreaterThanOrEqual(60000);
      expect(five).toBeLessThanOrEqual(120000);
      const wipe = nextGlitchDelay(2, true, rand)!;
      expect(wipe).toBeGreaterThanOrEqual(20000);
      expect(wipe).toBeLessThanOrEqual(30000);
    }
  });

  test("the wallpaper flicker is rare and starts at level 1", () => {
    expect(nextFlickerDelay(0)).toBeNull();
    for (let level = 1; level <= 5; level++)
      expect(nextFlickerDelay(level, () => 0)!).toBeGreaterThanOrEqual(60000);
  });

  test("bursts tear the real stage through an SVG filter with an RGB split", () => {
    const glitch = readFileSync("src/engine/vfx/Glitch.tsx", "utf8");
    expect(glitch).toMatch(/<feOffset/);
    expect(glitch).toMatch(/feColorMatrix/);
    expect(css).toMatch(/\.stage\[data-glitch="strips"\]\s*\{\s*filter: url\(#aw-glitch\)/);
  });
});

describe("icon drift", () => {
  const icons = visibleDesktopApps(null).map((name) => ({
    name,
    cell: desktopIconCells[name],
  }));

  test("an icon drifts one grid cell into an empty cell on the grid", () => {
    for (let seed = 1; seed < 50; seed++) {
      const pick = pickDrift(icons, null, seeded(seed))!;
      expect(pick).not.toBeNull();
      const from = desktopIconCells[pick.name];
      const steps =
        Math.abs(pick.to.x - from.x) / ICON_CELL.w +
        Math.abs(pick.to.y - from.y) / ICON_CELL.h;
      expect(steps).toBe(1);
      expect(icons.some((i) => i.cell.x === pick.to.x && i.cell.y === pick.to.y)).toBe(false);
      expect(pick.to.x).toBeGreaterThanOrEqual(ICON_ORIGIN.x);
      expect(pick.to.y).toBeLessThanOrEqual(ICON_ORIGIN.y + (ICON_ROWS - 1) * ICON_CELL.h);
    }
  });

  test("the icon the player is looking at never drifts", () => {
    for (let seed = 1; seed < 50; seed++) {
      const target = icons[seed % icons.length];
      const pointer = { x: target.cell.x + 10, y: target.cell.y + 10 };
      const pick = pickDrift(icons, pointer, seeded(seed));
      if (!pick) continue;
      const cell = desktopIconCells[pick.name];
      expect(
        Math.hypot(cell.x + cell.w / 2 - pointer.x, cell.y + cell.h / 2 - pointer.y),
      ).toBeGreaterThan(DRIFT_UNSEEN_PX);
    }
  });

  test("drift is rare: at most once per ten minutes, from level 4", () => {
    expect(ICON_DRIFT_COOLDOWN_MS).toBe(600000);
    const desktop = readFileSync("src/engine/os/Desktop.tsx", "utf8");
    expect(desktop).toMatch(/g\.corruption >= 4/);
  });
});

describe("set pieces 4 and 5", () => {
  test("the split-screen reveal holds two seconds of silence before the stamp", () => {
    const p = reveal("sameScar");
    expect(p.stage).toBe("overlay");
    expect(p.markAt).toBeLessThan(p.doodleAt);
    const stampAt = p.doodleAt + DOODLE_STROKES * p.strokeMs + p.holdMs;
    expect(p.holdMs).toBe(2000);
    expect(p.silenceMs).toBe(stampAt);
    expect(p.ms).toBeGreaterThan(stampAt);
  });

  test("the title bar changes one letter at a time", () => {
    const steps = letterSteps("abcXY", "abcPQR", "abc");
    expect(steps[0]).toBe("abcXY");
    expect(steps[steps.length - 1]).toBe("abcPQR");
    for (let i = 1; i < steps.length; i++)
      expect(Math.abs(steps[i].length - steps[i - 1].length)).toBe(1);
  });

  test("the chat piece retypes the title, then a silent six-second typing indicator", () => {
    const p = reveal("twoNames");
    expect(p.stage).toBe("chat");
    expect(p.letterMs).toBeGreaterThanOrEqual(200);
    expect(SILENT_TYPING_MS).toBe(6000);
    expect(p.ms).toBe(TITLE_DONE_MS + SILENT_TYPING_MS);
    expect(p.silenceMs).toBe(p.ms);
  });

  test("the new-file piece is a chime with everything else silent, and no toast", () => {
    const p = setPieces.newFile;
    expect(p.kind).toBe("effect");
    if (p.kind !== "effect") return;
    expect(p.sfx).toBe("chime");
    expect(p.silenceMs).toBeGreaterThan(0);
    expect(p.aftieLooksMs).toBeGreaterThan(0);
    const rules = readFileSync("src/content/chapters/ch7.ts", "utf8");
    const listener = rules.slice(rules.indexOf('id: "ch7.listener"'));
    expect(listener.slice(0, listener.indexOf("},\n  {"))).not.toMatch(/toast:/);
  });
});

describe("set piece 8: the remote wipe", () => {
  const viewAt = (wipeSeconds: number | null) =>
    viewOf({
      chapter: 7,
      flags: ["recovered", "showHidden", "listenerAppeared", "sessionDecrypted"],
      toolsUnlocked: toolsForChapter(7, []),
      deductionsSolved: [],
      lockdownAt: null,
      playtimeSeconds: 0,
      mounted: true,
      wipeSeconds,
    });

  test("files vanish from the explorer in batches, never all at once", () => {
    const before = visibleFiles(viewAt(null)).length;
    const counts = [WIPE_TOTAL_SECONDS, 240, 180, 120, 60, 1].map(
      (s) => visibleFiles(viewAt(s)).length,
    );
    expect(counts[0]).toBe(before);
    for (let i = 1; i < counts.length; i++)
      expect(counts[i]).toBeLessThanOrEqual(counts[i - 1]);
    expect(counts[counts.length - 1]).toBeLessThan(before);
    expect(counts[counts.length - 1]).toBeGreaterThan(0);
    // Batches: the count changes on a few seconds, not every second.
    let changes = 0;
    for (let s = WIPE_TOTAL_SECONDS; s > 1; s--)
      if (visibleFiles(viewAt(s)).length !== visibleFiles(viewAt(s - 1)).length) changes++;
    expect(changes).toBeGreaterThan(3);
    expect(changes).toBeLessThan(30);
  });

  test("the mounted drive and folders survive the wipe", () => {
    const fs = fsView(viewAt(1));
    expect(fs.exists(T_DRIVE)).toBe(true);
    for (const n of visibleFiles(viewAt(null)))
      if (n.path.startsWith(T_DRIVE + "\\")) expect(nodeSurvivesWipe(n, 1)).toBe(true);
  });

  test("a file fades out in the second before it is removed", () => {
    const all = visibleFiles(viewAt(null));
    let marked = 0;
    for (let s = WIPE_TOTAL_SECONDS; s > 1; s--)
      for (const n of all)
        if (nodeVanishing(n, s)) {
          marked++;
          expect(nodeSurvivesWipe(n, s)).toBe(true);
          expect(nodeSurvivesWipe(n, s - 1)).toBe(false);
        }
    expect(marked).toBeGreaterThan(0);
  });

  test("desktop icons disappear one at a time, last cell first", () => {
    const full = visibleDesktopApps(null);
    let previous = full.length;
    const order: string[] = [];
    for (let s = WIPE_TOTAL_SECONDS; s >= 0; s--) {
      const vanishing = vanishingDesktopApps(s);
      expect(vanishing.length).toBeLessThanOrEqual(1);
      order.push(...vanishing);
      const now = visibleDesktopApps(s).length;
      expect(previous - now).toBeLessThanOrEqual(1);
      previous = now;
    }
    expect(order.length).toBeGreaterThan(5);
    const index = order.map((n) => full.indexOf(n));
    for (let i = 1; i < index.length; i++) expect(index[i]).toBeLessThan(index[i - 1]);
  });
});

describe("set piece 9: dawn", () => {
  test("colours blend from night to day exactly at the ends", () => {
    expect(mixColor("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mixColor("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mixColor("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixColor("#102030", "#102030", 0.37)).toBe("#102030");
  });
});

describe("pinned-card flight, SOLVED stamp and tile flip", () => {
  test("confetti is twenty hearts and stars", () => {
    const pieces = readFileSync("src/engine/vfx/Pieces.tsx", "utf8");
    expect(pieces).toMatch(/Array\.from\(\{ length: 20 \}/);
  });

  test("the flip is a 180 degree turn and glows mint", () => {
    const flip = css.slice(css.indexOf("/* --- Console"));
    expect(flip).toMatch(/rotateY\(180deg\)/);
    expect(flip).toMatch(/mint/);
  });

  test("the wrong-answer shake is three 6 px cycles", () => {
    const shake = css.slice(css.indexOf("@keyframes page-shake"));
    expect(shake.slice(0, 400)).toMatch(/6px/);
  });
});

describe("frame budget with many windows open", () => {
  test("a clock-only tick does not re-render whole-state subscribers", async () => {
    const { sameExceptClock, useGame } = await import("../src/engine/state/store");
    const a = useGame.getState();
    const ticked = { ...a, playtimeSeconds: a.playtimeSeconds + 1, chapterSeconds: a.chapterSeconds + 1, inGameClock: "later", mountSeconds: 3 };
    expect(sameExceptClock(a, ticked)).toBe(true);
    expect(sameExceptClock(a, { ...ticked, chapter: a.chapter + 1 })).toBe(false);
    expect(sameExceptClock(a, { ...a, flags: [...a.flags] })).toBe(false);
  });

  test("cursor states never restyle every element on the stage", () => {
    const global = readFileSync("src/styles/global.css", "utf8");
    expect(global).not.toMatch(/\.stage\[data-(dragging|busy)[^\]]*\] \*/);
    expect(global).toMatch(/\.stage\[data-dragging\] > \.drag-shield/);
    // The drip frame is a hovered element's own state, never the stage's.
    expect(global).not.toMatch(/\.stage(:is\([^)]*\))?\[data-drip/);
    expect(global).toMatch(/\) \[data-drip="0"\]/);
    const cursors = readFileSync("src/engine/os/cursors.ts", "utf8");
    expect(cursors).toContain('addEventListener("pointerover"');
    expect(cursors).not.toMatch(/stage\(\)[^;]*\.dataset\.drip =/);
  });

  test("window apps are memoized behind a stable open handle", () => {
    expect(readFileSync("src/apps/AppRouter.tsx", "utf8")).toMatch(/export default memo\(/);
    expect(readFileSync("src/App.tsx", "utf8")).toMatch(/open=\{stableOpen\}/);
  });
});
