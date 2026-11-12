// The remote wipe's climax (round 15, E1): the stage schedule, its timing
// and order, the Reduce Motion / Reduce Flashing variants, what may melt,
// the supervisor's lines, the fake crash, and how each ending leaves the
// wipe. Mechanics only.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import {
  batchFlightsDue,
  CLIMAX_GLITCH_MS,
  CLIMAX_STAGES,
  CLIMAX_TINT,
  climaxExit,
  climaxGlitchDelay,
  climaxStage,
  crashPhaseAt,
  crashTimeline,
  ENDING_APPS,
  FILE_FLIGHT_MS,
  flightCount,
  MAX_FLIGHTS_LIVE,
  MAX_FLIGHTS_PER_BATCH,
  MELT_APPS,
  MELT_EVERY_SECONDS,
  MELT_MS,
  meltDue,
  meltVictim,
  stageRank,
  WIPE_BATCH_SECONDS,
  wipeElapsed,
} from "../src/engine/vfx/climax";
import { effects, REDUCED_MS } from "../src/engine/vfx/effects";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";
import { WIPE_POLICY } from "../src/content/visibility";
import { CLIMAX_LINES } from "../src/content/chapters/ch7";
import { storyRules } from "../src/content/chapters";
import { beatById } from "../src/content/chat";
import { meets, RuleState } from "../src/content/rules";
import { initialData, pickData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { survivesWipe } from "../src/content";

const left = (elapsed: number) => WIPE_TOTAL_SECONDS - elapsed;
const css = readFileSync("src/styles/effects.css", "utf8");
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe("stage schedule", () => {
  test("no climax outside the wipe", () => {
    expect(climaxStage(null)).toBeNull();
    expect(wipeElapsed(null)).toBeNull();
    expect(stageRank(null)).toBe(-1);
  });

  test("stages start in order and all fit inside the wipe", () => {
    expect(CLIMAX_STAGES.map((s) => s.stage)).toEqual([
      "steady",
      "unease",
      "melt",
      "collapse",
    ]);
    expect(CLIMAX_STAGES[0].from).toBe(0);
    for (let i = 1; i < CLIMAX_STAGES.length; i++) {
      expect(CLIMAX_STAGES[i].from).toBeGreaterThan(CLIMAX_STAGES[i - 1].from);
      // Each stage lasts long enough to be seen (at least three batches).
      expect(
        CLIMAX_STAGES[i].from - CLIMAX_STAGES[i - 1].from,
      ).toBeGreaterThanOrEqual(3 * WIPE_BATCH_SECONDS);
    }
    expect(CLIMAX_STAGES.at(-1)!.from).toBeLessThan(WIPE_TOTAL_SECONDS - 30);
  });

  test("the stage follows the wipe clock exactly at every second", () => {
    let rank = 0;
    for (let elapsed = 0; elapsed < WIPE_TOTAL_SECONDS; elapsed++) {
      const stage = climaxStage(left(elapsed))!;
      const expected = [...CLIMAX_STAGES]
        .reverse()
        .find((s) => elapsed >= s.from)!;
      expect(stage, String(elapsed)).toBe(expected.stage);
      // Never steps back.
      expect(stageRank(stage)).toBeGreaterThanOrEqual(rank);
      rank = stageRank(stage);
    }
    expect(climaxStage(left(74))).toBe("steady");
    expect(climaxStage(left(75))).toBe("unease");
    expect(climaxStage(left(165))).toBe("melt");
    expect(climaxStage(left(245))).toBe("collapse");
    expect(climaxStage(1)).toBe("collapse");
  });

  test("the tint deepens stage by stage and starts clear", () => {
    const tints = CLIMAX_STAGES.map((s) => CLIMAX_TINT[s.stage]);
    expect(tints[0]).toBe(0);
    for (let i = 1; i < tints.length; i++)
      expect(tints[i]).toBeGreaterThan(tints[i - 1]);
    expect(Math.max(...tints)).toBeLessThan(0.5);
  });
});

describe("glitch cadence", () => {
  test("bursts come closer together as the stages escalate", () => {
    const rand = seeded(7);
    let previousMax = Infinity;
    for (const { stage } of CLIMAX_STAGES) {
      const [lo, hi] = CLIMAX_GLITCH_MS[stage];
      expect(hi).toBeLessThanOrEqual(previousMax);
      previousMax = hi;
      for (let i = 0; i < 50; i++) {
        const ms = climaxGlitchDelay(stage, false, rand);
        expect(ms).toBeGreaterThanOrEqual(lo);
        expect(ms).toBeLessThanOrEqual(hi);
      }
    }
    // The first stage is the spec's own wipe cadence.
    expect(CLIMAX_GLITCH_MS.steady).toEqual([20000, 30000]);
  });

  test("Reduce Flashing keeps one gentle shift every 20-30 s at every stage", () => {
    const rand = seeded(11);
    for (const { stage } of CLIMAX_STAGES)
      for (let i = 0; i < 50; i++) {
        const ms = climaxGlitchDelay(stage, true, rand);
        expect(ms).toBeGreaterThanOrEqual(20000);
        expect(ms).toBeLessThanOrEqual(30000);
      }
  });

  test("the glitch layer reads the climax cadence", () => {
    const glitch = readFileSync("src/engine/vfx/Glitch.tsx", "utf8");
    expect(glitch).toContain("climaxGlitchDelay(climax, reduceFlashing)");
  });
});

describe("windows melting off-stage", () => {
  test("only apps the wipe empties melt, and none an ending uses", () => {
    for (const app of MELT_APPS) {
      expect(WIPE_POLICY[app]?.rule, app).toBe("batches");
      expect(ENDING_APPS, app).not.toContain(app);
    }
    // Apps whose content survives the wipe or that carry an ending action.
    for (const app of [
      "Postbox",
      "Driftwood",
      "My Files",
      "Waveline",
      "Reel",
      "Chat",
      "Notebook",
    ])
      expect(ENDING_APPS).toContain(app);
  });

  test("melting starts with the melt stage, one window every few seconds", () => {
    expect(meltDue(null, null)).toBe(false);
    for (let elapsed = 0; elapsed < 165; elapsed++)
      expect(meltDue(left(elapsed), null), String(elapsed)).toBe(false);
    expect(meltDue(left(165), null)).toBe(true);
    expect(meltDue(left(165 + MELT_EVERY_SECONDS - 1), 165)).toBe(false);
    expect(meltDue(left(165 + MELT_EVERY_SECONDS), 165)).toBe(true);
    expect(meltDue(left(290), 280)).toBe(true);
  });

  test("the furthest-back melting app window goes first; others are never picked", () => {
    const windows = [
      { id: "Postbox", app: "Postbox", z: 1, minimized: false },
      { id: "Notes", app: "Notes", z: 4, minimized: false },
      { id: "Pulse", app: "Pulse", z: 2, minimized: false },
      { id: "Snapshots", app: "Snapshots", z: 1, minimized: true },
      { id: "Driftwood", app: "Driftwood", z: 0, minimized: false },
      { id: "doc:x", app: "Document", z: 0, minimized: false },
    ];
    expect(meltVictim(windows, [])).toBe("Pulse");
    expect(meltVictim(windows, ["Pulse"])).toBe("Notes");
    expect(meltVictim(windows, ["Pulse", "Notes"])).toBeNull();
    expect(meltVictim([], [])).toBeNull();
  });

  test("melting windows never take the pointer and sit behind every other window", () => {
    const melting = css.match(/\.os-window\.melting \{([^}]*)\}/)![1];
    expect(melting).toMatch(/pointer-events: none/);
    expect(melting).toMatch(/z-index: 19 !important/);
    // The CSS length matches the timer that closes the window.
    expect(melting).toContain(`window-melt ${MELT_MS / 1000}s`);
    // Compositor-only: the keyframes move with translate/scale/opacity.
    const keyframes = css.match(/@keyframes window-melt \{([\s\S]*?)\n\}/)![1];
    expect(keyframes).not.toMatch(/\b(top|left|height|width|filter)\s*:/);
    expect(css).toMatch(
      /\[data-reduce-motion="true"\] \.os-window\.melting \{\s*animation: wipe-fade 80ms/,
    );
  });
});

describe("files flying to the bin", () => {
  test("flights launch at batch edges from the second stage on", () => {
    // Steady stage: no flights even across a batch edge.
    expect(batchFlightsDue(left(59), left(60), false)).toBe(false);
    // Unease: a batch edge launches them, a second inside a batch does not.
    expect(batchFlightsDue(left(79), left(80), false)).toBe(true);
    expect(batchFlightsDue(left(80), left(81), false)).toBe(false);
    expect(batchFlightsDue(left(259), left(260), false)).toBe(true);
    expect(batchFlightsDue(null, left(260), false)).toBe(false);
  });

  test("never under Reduce Motion", () => {
    for (let elapsed = 1; elapsed < WIPE_TOTAL_SECONDS; elapsed++)
      expect(batchFlightsDue(left(elapsed - 1), left(elapsed), true)).toBe(
        false,
      );
    expect(css).toMatch(
      /\[data-reduce-motion="true"\] \.climax-flights \{\s*display: none/,
    );
  });

  test("particle counts are capped per batch and in the air", () => {
    expect(flightCount(0, 0)).toBe(0);
    expect(flightCount(1, 0)).toBe(MAX_FLIGHTS_PER_BATCH);
    expect(flightCount(10, 0)).toBe(MAX_FLIGHTS_PER_BATCH);
    expect(flightCount(3, MAX_FLIGHTS_LIVE - 2)).toBe(2);
    expect(flightCount(3, MAX_FLIGHTS_LIVE)).toBe(0);
    expect(MAX_FLIGHTS_LIVE).toBeLessThanOrEqual(12);
    // A flight is over well before the next batch.
    expect(FILE_FLIGHT_MS).toBeLessThan(WIPE_BATCH_SECONDS * 1000);
  });

  test("the batch length matches the wipe's own deletion batches", () => {
    const item = { id: "climax-probe", folder: "" };
    // An item's fate only changes on a batch edge.
    for (let elapsed = 1; elapsed < WIPE_TOTAL_SECONDS; elapsed++)
      if (elapsed % WIPE_BATCH_SECONDS !== 0)
        expect(survivesWipe(item, left(elapsed))).toBe(
          survivesWipe(item, left(elapsed - 1)),
        );
  });
});

describe("the supervisor's lines", () => {
  test("one line per stage after the first, in order, written in capitals", () => {
    const stages = CLIMAX_LINES.map((l) => climaxStage(left(l.at)));
    for (let i = 1; i < CLIMAX_LINES.length; i++)
      expect(CLIMAX_LINES[i].at).toBeGreaterThan(CLIMAX_LINES[i - 1].at);
    expect(stages[0]).toBe("unease");
    expect(new Set(stages)).toEqual(new Set(["unease", "melt", "collapse"]));
    for (const l of CLIMAX_LINES) {
      const beat = beatById[l.beat];
      expect(beat, l.beat).toBeDefined();
      for (const line of beat.lines) {
        const text = typeof line === "string" ? line : JSON.stringify(line);
        expect(text).toBe(text.toUpperCase());
        expect(text).toMatch(/[A-Z]/);
      }
      expect(beat.choices ?? []).toEqual([]);
    }
  });

  const base: RuleState = {
    ...(pickData(chapterStartState(7, initialData())) as unknown as RuleState),
    mounted: true,
  };
  const lineRules = storyRules.filter((r) => r.id.startsWith("ch7.climax"));
  const firing = (elapsed: number, fired: string[]) =>
    lineRules
      .filter((r) => !fired.includes(r.id))
      .filter((r) => meets(r.if, { ...base, wipeSeconds: left(elapsed) }))
      .map((r) => r.id);

  test("a full wipe says every line once, at its own second", () => {
    expect(lineRules.map((r) => r.once)).toEqual(CLIMAX_LINES.map(() => true));
    const fired: string[] = [];
    const at: number[] = [];
    for (let elapsed = 0; elapsed < WIPE_TOTAL_SECONDS; elapsed++)
      for (const id of firing(elapsed, fired)) {
        fired.push(id);
        at.push(elapsed);
      }
    expect(fired).toEqual(CLIMAX_LINES.map((l) => `${l.beat}.line`));
    expect(at).toEqual(CLIMAX_LINES.map((l) => l.at));
  });

  test("a run loaded late in the wipe hears only the line for where it is", () => {
    expect(firing(280, [])).toEqual(["ch7.climax4.line"]);
    expect(firing(230, [])).toEqual(["ch7.climax3.line"]);
    expect(firing(30, [])).toEqual([]);
    // Not while the wipe isn't running.
    expect(
      lineRules.some((r) => meets(r.if, { ...base, wipeSeconds: null })),
    ).toBe(false);
  });
});

describe("the fake crash and reboot", () => {
  test("full effects: tear, stop screen, black, reboot, with hard cuts", () => {
    const t = crashTimeline({ reduceMotion: false, reduceFlashing: false });
    expect(t.steps.map((s) => s.phase)).toEqual([
      "tear",
      "stop",
      "black",
      "reboot",
    ]);
    expect(t.fadeMs).toBe(0);
    let at = 0;
    for (const s of t.steps) {
      expect(s.at).toBe(at);
      at += s.ms;
    }
    expect(t.total).toBe(at);
    // Long enough to read the stop screen, short enough to not drag.
    expect(t.steps[1].ms).toBeGreaterThanOrEqual(3000);
    expect(t.total).toBeLessThanOrEqual(9000);
  });

  test("Reduce Flashing: no torn screen and every change is a slow fade", () => {
    for (const reduceMotion of [false, true]) {
      const t = crashTimeline({ reduceMotion, reduceFlashing: true });
      expect(t.steps.map((s) => s.phase)).toEqual(["stop", "black", "reboot"]);
      expect(t.fadeMs).toBeGreaterThanOrEqual(500);
      // At most one change of screen per second.
      for (const s of t.steps) expect(s.ms).toBeGreaterThanOrEqual(1000);
    }
  });

  test("Reduce Motion: no torn screen, 80 ms fades, the holds unchanged", () => {
    const full = crashTimeline({ reduceMotion: false, reduceFlashing: false });
    const t = crashTimeline({ reduceMotion: true, reduceFlashing: false });
    expect(t.steps.map((s) => s.phase)).toEqual(["stop", "black", "reboot"]);
    expect(t.fadeMs).toBe(REDUCED_MS);
    for (const s of t.steps)
      expect(s.ms).toBe(full.steps.find((f) => f.phase === s.phase)!.ms);
  });

  test("the phase at any moment, then nothing once it is over", () => {
    const t = crashTimeline({ reduceMotion: false, reduceFlashing: false });
    expect(crashPhaseAt(t.steps, 0)).toBe("tear");
    expect(crashPhaseAt(t.steps, t.steps[1].at)).toBe("stop");
    expect(crashPhaseAt(t.steps, t.steps[2].at + 1)).toBe("black");
    expect(crashPhaseAt(t.steps, t.total - 1)).toBe("reboot");
    expect(crashPhaseAt(t.steps, t.total)).toBeNull();
  });

  test("the torn screen only exists with full effects", () => {
    expect(css).toMatch(
      /\.crash-tear i \{[^}]*animation: crash-tear 0\.45s steps\(3\)/,
    );
    expect(css).toMatch(
      /\.crash-layer \{[^}]*transition: opacity var\(--crash-fade/,
    );
  });
});

describe("leaving the wipe for an ending", () => {
  test("only a wipe that ran out crashes and reboots; every other ending cuts", () => {
    expect(climaxExit("A", [])).toBe("crash");
    expect(climaxExit("A", ["handedOver"])).toBe("cut");
    for (const id of ["B", "C", "D", "E0"] as const)
      expect(climaxExit(id, [])).toBe("cut");
    expect(climaxExit(null, [])).toBe("cut");
  });

  test("the shell shows the crash once, then the ending; climax layers only before an ending", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toMatch(
      /!rebooted &&\s*climaxExit\(g\.ending, g\.flags\) === "crash"/,
    );
    expect(app).toContain("{g.ending && !replay && !crashing && (");
    expect(app).toMatch(
      /screen === "desktop" && !g\.ending && climaxStage\(g\.wipeSeconds\)/,
    );
    // The climax layer lives with the other desktop-only story effects.
    expect(app).toMatch(
      /<StoryEffects open=\{open\} \/>\s*<ClimaxLayer wm=\{wm\} \/>/,
    );
    const layer = readFileSync("src/engine/vfx/ClimaxLayer.tsx", "utf8");
    // On unmount, a window caught mid-melt finishes leaving at once.
    expect(layer).toContain(
      "for (const id of melting.current) wmRef.current.close(id, true);",
    );
  });

  test("every new effect states its three variants", () => {
    for (const id of [
      "climax",
      "windowMelt",
      "fileFlight",
      "crashReboot",
    ] as const) {
      const v = effects[id];
      expect(v.reducedMotion.travelPx).toBe(0);
      expect(v.reducedMotion.ms).toBeLessThanOrEqual(REDUCED_MS);
      expect(v.reduceFlashing.length).toBeGreaterThan(5);
    }
  });
});

describe("the climax in a played wipe", () => {
  const state = () => useGame.getState();
  const start = (extra: Record<string, unknown> = {}) => {
    useGame.setState({
      ...chapterStartState(7, initialData()),
      started: true,
      mounted: true,
      ...extra,
    });
    state().startWipe();
    expect(state().wipeSeconds).toBe(WIPE_TOTAL_SECONDS);
  };
  const said = () =>
    state()
      .chatLog.filter((m) => m.who === "Marcus")
      .map((m) => m.text);

  test("running out the timer says each line in order, then reaches the crash ending", () => {
    start();
    for (let i = 0; i < WIPE_TOTAL_SECONDS && !state().ending; i++)
      state().tick();
    expect(state().ending).toBe("A");
    const lines = CLIMAX_LINES.map((l) => beatById[l.beat].lines[0] as string);
    const log = said();
    const positions = lines.map((l) => log.indexOf(l));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(climaxExit(state().ending, state().flags)).toBe("crash");
    // The wipe's survivors are untouched (Drafts and the mounted drive).
    expect(state().mounted).toBe(true);
  });

  test("every ending action still works in the last stage and cuts without a crash", () => {
    for (const [action, attached, ending] of [
      ["owen", true, "C"],
      ["press", true, "B"],
      ["handover", false, "A"],
    ] as const) {
      start();
      for (let i = 0; i < 280; i++) state().tick();
      expect(climaxStage(state().wipeSeconds)).toBe("collapse");
      expect(state().finish(action, attached)).toBe(true);
      expect(state().ending).toBe(ending);
      expect(state().wipeSeconds).toBeNull();
      expect(climaxStage(state().wipeSeconds)).toBeNull();
      expect(climaxExit(state().ending, state().flags)).toBe("cut");
    }
  });
});
