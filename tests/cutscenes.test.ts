// Ending cutscenes (round 15, E2-E4): scene lists, painters, the speaking
// close-up, and the Reduce Motion / Reduce Flashing variants. Test names stay
// spoiler-free; shot ids and seeds are data, looked up by key.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { endingSteps, headlinesFor } from "../src/content/endingSteps";
import { endingCutscenes, episodeSpeaker } from "../src/content/cutscenes";
import { portraitSpec } from "../src/content/portraits";
import type { EndingId } from "../src/content/endings";
import {
  drawPortrait,
  faceRows,
  SCAR_COLOR,
  SCAR_PIXELS,
} from "../src/art-next/portraits";
import {
  H,
  LIGHT_SPOTS,
  paintCutscene,
  painters,
  SceneFrame,
  W,
} from "../src/art-next/cutscenePainters";
import {
  BLINK_MS,
  blinkTimes,
  eyesClosedAt,
  GENTLE_FADE_MS,
  lineMs,
  mouthAt,
  paintTime,
  planShots,
  SHOT_FADE_MS,
  speechSchedule,
  STILL_FADE_MS,
  totalMs,
} from "../src/engine/vfx/cutscene";
import { blipVoice } from "../src/engine/audio/voiceBlips";
import { canon } from "../src/content/canon";
import { REDUCED_MS } from "../src/engine/vfx/effects";

const ENDINGS: EndingId[] = ["E0", "A", "B", "C", "D"];
const combos = [
  { reduceMotion: false, reduceFlashing: false },
  { reduceMotion: true, reduceFlashing: false },
  { reduceMotion: false, reduceFlashing: true },
  { reduceMotion: true, reduceFlashing: true },
];
const allFlags = ["flaggedDevan", "pressTestimony"];

/** A pixel grid fillRect target that also checks every call is integral. */
function grid(w = W, h = H) {
  const px: string[] = Array(w * h).fill("none");
  let fractional = 0;
  const target = {
    fillStyle: "#000000" as string,
    fillRect(x: number, y: number, rw: number, rh: number) {
      if (![x, y, rw, rh].every(Number.isInteger)) fractional++;
      for (let j = Math.max(0, y); j < Math.min(h, y + rh); j++)
        for (let i = Math.max(0, x); i < Math.min(w, x + rw); i++)
          px[j * w + i] = String(this.fillStyle).toLowerCase();
    },
  };
  return { px, target, fractional: () => fractional };
}
const frame = (over: Partial<SceneFrame> = {}): SceneFrame => ({
  t: 0,
  steadyLights: false,
  mouth: "rest",
  eyesClosed: false,
  ...over,
});
function paint(scene: string, over: Partial<SceneFrame> = {}) {
  const g = grid();
  paintCutscene(g.target, scene, frame(over));
  return g;
}
const cutsceneOf = (id: EndingId) => {
  const step = endingSteps[id].find((s) => s.kind === "cutscene");
  if (!step || step.kind !== "cutscene") throw new Error(`${id} has none`);
  return step.shots;
};

describe("scene lists", () => {
  test("every ending has an animated epilogue sequence", () => {
    for (const id of ENDINGS) {
      const shots = cutsceneOf(id);
      expect(shots.length, id).toBeGreaterThan(0);
      expect(shots, id).toBe(endingCutscenes[id]);
      expect(
        shots.some((s) => s.motion !== "still"),
        id,
      ).toBe(true);
    }
  });

  test("every shot has a painter, a caption, and a held moment inside it", () => {
    for (const id of ENDINGS)
      for (const s of cutsceneOf(id)) {
        expect(painters[s.scene], s.id).toBeTypeOf("function");
        expect(s.caption.trim().length, s.id).toBeGreaterThan(10);
        expect(s.caption, s.id).toMatch(/[.!?]$/);
        expect(s.keyMs, s.id).toBeGreaterThanOrEqual(0);
        expect(s.keyMs, s.id).toBeLessThanOrEqual(s.ms);
        expect(s.ms, s.id).toBeGreaterThanOrEqual(4000);
      }
  });

  test("shot ids are unique within each ending", () => {
    for (const id of ENDINGS) {
      const ids = cutsceneOf(id).map((s) => s.id);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });

  test("the specified headlines keep their text and order", () => {
    // The news lines each ending specifies, now shown on their shots.
    const before: Record<EndingId, number> = { E0: 2, A: 3, B: 5, C: 5, D: 5 };
    for (const id of ENDINGS)
      expect(headlinesFor(cutsceneOf(id), []).length, id).toBe(before[id]);
    expect(headlinesFor(cutsceneOf("A"), ["flaggedDevan"]).length).toBe(4);
    expect(headlinesFor(cutsceneOf("A"), ["flaggedDevan"])[3]).toMatch(
      /no charges/,
    );
    // The good endings share one list.
    expect(cutsceneOf("D")).toBe(cutsceneOf("C"));
  });

  test("one ending closes on the player's own camera light", () => {
    const steps = endingSteps.A;
    const last = steps[steps.length - 1];
    expect(last.kind).toBe("ledShot");
    expect(last.kind === "ledShot" && last.final).toBe(true);
    expect(last.kind === "ledShot" && last.ms).toBe(1000);
    // Its cutscene and credits come before it.
    const kinds = steps.map((s) => s.kind);
    expect(kinds.indexOf("cutscene")).toBeLessThan(kinds.indexOf("ledShot"));
    expect(kinds.indexOf("credits")).toBeLessThan(kinds.indexOf("ledShot"));
    // No other ending uses the camera light.
    for (const id of ENDINGS.filter((e) => e !== "A"))
      expect(
        endingSteps[id].some((s) => s.kind === "ledShot"),
        id,
      ).toBe(false);
    // The closing screen keeps the light on, in its notch socket.
    const player = readFileSync("src/apps/Endings/EndingSequence.tsx", "utf8");
    expect(player).toMatch(/done && id === "A"[\s\S]*webcam-led on held/);
    // Drawn beside the ending screen, never inside its stacking layer.
    expect(player).not.toMatch(
      /data-step="done">\s*<div className="webcam-led/,
    );
  });

  test("an ending that replaced its closing card shows that line as a caption", () => {
    const shots = cutsceneOf("B");
    expect(shots[shots.length - 1].headline).toBeUndefined();
    expect(endingSteps.B.some((s) => s.kind === "card")).toBe(false);
  });

  test("gallery replay sees only the unconditional shots", () => {
    for (const id of ENDINGS) {
      const plain = planShots(cutsceneOf(id), [], combos[0]);
      expect(
        plain.every((s) => !s.when),
        id,
      ).toBe(true);
    }
    const source = readFileSync("src/apps/Endings/EndingSequence.tsx", "utf8");
    expect(source).toMatch(/runFlags = replay \? \[\] : g\.flags/);
    expect(source).toMatch(/planShots\(step\.shots, runFlags/);
  });
});

describe("timing", () => {
  test("timing totals are the same with every setting (holds are timing)", () => {
    for (const id of ENDINGS)
      for (const flags of [[], allFlags]) {
        const totals = combos.map((c) =>
          totalMs(planShots(cutsceneOf(id), flags, c)),
        );
        expect(new Set(totals).size, id).toBe(1);
      }
  });

  test("timing totals per ending", () => {
    const total = (id: EndingId, flags: string[] = []) =>
      totalMs(planShots(cutsceneOf(id), flags, combos[0]));
    expect(total("E0")).toBe(9000);
    expect(total("A")).toBe(12000);
    expect(total("A", allFlags)).toBe(16000);
    expect(total("B")).toBe(31000);
    expect(total("B", allFlags)).toBe(36000);
    expect(total("C")).toBe(35500);
    expect(total("D")).toBe(total("C"));
  });

  test("the good endings' headlines keep their four-second pacing", () => {
    const heads = cutsceneOf("C").filter((s) => s.headline);
    for (const s of heads.slice(0, -1)) expect(s.ms, s.id).toBe(4000);
  });

  test("cross-fades: 400 ms, 80 ms with Reduce Motion, 600 ms with Reduce Flashing", () => {
    const fade = (c: (typeof combos)[number]) =>
      planShots(cutsceneOf("C"), [], c)[0].fadeMs;
    expect(fade(combos[0])).toBe(SHOT_FADE_MS);
    expect(fade(combos[1])).toBe(STILL_FADE_MS);
    expect(STILL_FADE_MS).toBeLessThanOrEqual(REDUCED_MS);
    expect(fade(combos[2])).toBe(GENTLE_FADE_MS);
    expect(fade(combos[3])).toBe(GENTLE_FADE_MS);
  });
});

describe("Reduce Motion and Reduce Flashing", () => {
  test("Reduce Motion holds one frame of every shot: no pans or walk cycles", () => {
    for (const id of ENDINGS)
      for (const c of combos.filter((c) => c.reduceMotion))
        for (const s of planShots(cutsceneOf(id), allFlags, c)) {
          expect(s.frames, s.id).toBe("held");
          expect(paintTime(s, 0)).toBe(s.keyMs);
          expect(paintTime(s, s.ms)).toBe(s.keyMs);
          const a = paint(s.scene, { t: paintTime(s, 0), steadyLights: true });
          const b = paint(s.scene, {
            t: paintTime(s, s.ms * 0.7),
            steadyLights: true,
          });
          expect(a.px.join(), s.id).toBe(b.px.join());
        }
  });

  test("with full effects the moving shots really animate", () => {
    for (const id of ENDINGS)
      for (const s of planShots(cutsceneOf(id), allFlags, combos[0])) {
        if (s.motion === "still") continue;
        expect(s.frames, s.id).toBe("animated");
        const frames = new Set(
          [0, 0.25, 0.5, 0.75, 0.99].map((k) =>
            paint(s.scene, { t: paintTime(s, s.ms * k) }).px.join(),
          ),
        );
        expect(frames.size, s.id).toBeGreaterThan(1);
      }
  });

  test("the held moment of a walking shot is a standing pose, never mid-stride", () => {
    for (const id of ENDINGS)
      for (const s of cutsceneOf(id).filter((s) => s.motion === "walk")) {
        // Holding a little before or after the moment draws the same frame.
        const at = paint(s.scene, { t: s.keyMs, steadyLights: true }).px.join();
        const later = paint(s.scene, {
          t: Math.min(s.ms, s.keyMs + 100),
          steadyLights: true,
        }).px.join();
        expect(at, s.id).toBe(later);
      }
  });

  test("Reduce Flashing holds every alternating light steady", () => {
    for (const id of ENDINGS)
      for (const s of planShots(cutsceneOf(id), allFlags, combos[2])) {
        if (!s.lights) continue;
        expect(s.lightMode, s.id).toBe("steady");
        const spots = LIGHT_SPOTS[s.scene];
        expect(spots, s.scene).toBeDefined();
        const sample = (steady: boolean, t: number) => {
          const g = paint(s.scene, { t, steadyLights: steady });
          return spots
            .flatMap(([x, y, w, h]) =>
              Array.from(
                { length: w * h },
                (_, i) => g.px[(y + Math.floor(i / w)) * W + x + (i % w)],
              ),
            )
            .join();
        };
        const times = Array.from({ length: s.ms / 50 }, (_, i) => i * 50);
        expect(new Set(times.map((t) => sample(true, t))).size, s.id).toBe(1);
        // Without the setting, the same lights do change.
        expect(
          new Set(times.map((t) => sample(false, t))).size,
          s.id,
        ).toBeGreaterThan(1);
      }
    for (const id of ENDINGS)
      for (const s of planShots(cutsceneOf(id), allFlags, combos[0]))
        expect(s.lightMode, s.id).toBe(s.lights ? "alternating" : "none");
  });

  test("alternating lights stay slow: at most one change in 500 ms", () => {
    for (const scene of ["e0Arrest", "afterwordRaid"]) {
      const [x, y] = LIGHT_SPOTS[scene][0];
      let last = "",
        lastChange = -Infinity;
      for (let t = 0; t < 4000; t += 50) {
        const v = paint(scene, { t }).px[(y + 1) * W + x + 3];
        if (last && v !== last) {
          expect(t - lastChange, scene).toBeGreaterThanOrEqual(500);
          lastChange = t;
        }
        last = v;
      }
    }
  });
});

describe("painters", () => {
  test("every scene paints the whole canvas with integer pixels only", () => {
    for (const scene of Object.keys(painters))
      for (const t of [0, 1300, 4000]) {
        const g = paint(scene, { t });
        expect(g.fractional(), scene).toBe(0);
        expect(g.px.includes("none"), scene).toBe(false);
      }
  });

  test("painters use only hex colours (no gradients, no blur)", () => {
    for (const scene of Object.keys(painters)) {
      const g = paint(scene, { t: 900 });
      for (const c of new Set(g.px)) expect(c, scene).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  test("the same frame always draws the same pixels", () => {
    for (const scene of Object.keys(painters))
      expect(paint(scene, { t: 777 }).px.join(), scene).toBe(
        paint(scene, { t: 777 }).px.join(),
      );
  });
});

describe("the episode's speaker", () => {
  const AT = { x: 60, y: 20 };
  const portraitGrid = (spec: typeof episodeSpeaker) => {
    const g = grid(40, 48);
    drawPortrait(g.target, spec);
    return g.px.join();
  };

  test("matches the producer's model sheet without cloning a portrait", () => {
    const producer = portraitSpec("Tess"),
      aged = portraitSpec("CallieAged");
    expect(episodeSpeaker.face).toBe(producer.face);
    expect(faceRows(episodeSpeaker.face)).toEqual(faceRows(producer.face));
    expect(episodeSpeaker.skin).toBe(producer.skin);
    expect(episodeSpeaker.scar).toBe(true);
    const mine = portraitGrid(episodeSpeaker);
    expect(mine).not.toBe(portraitGrid(producer));
    expect(mine).not.toBe(portraitGrid(aged));
    expect(portraitGrid(producer)).not.toBe(portraitGrid(aged));
  });

  test("is seated at the mic with headphones and a script, mark visible", () => {
    const g = paint("micRoom");
    const at = (x: number, y: number) => g.px[(AT.y + y) * W + AT.x + x];
    for (const [x, y] of SCAR_PIXELS) expect(at(x, y)).toBe(SCAR_COLOR);
    // Headphone cups over both ears.
    expect(at(7, 22)).toBe("#cdb8f0");
    expect(at(32, 22)).toBe("#cdb8f0");
    // The chair back shows on both sides of her shoulders.
    expect(g.px[50 * W + 52]).toBe("#4a3f58");
    expect(g.px[56 * W + 106]).toBe("#4a3f58");
    // The script on the desk in front of her.
    expect(g.px[70 * W + 72]).toBe("#f6efe2");
  });

  test("has talking frames and a blink frame", () => {
    const rest = paint("micRoom").px,
      open = paint("micRoom", { mouth: "open" }).px,
      mid = paint("micRoom", { mouth: "mid" }).px,
      blink = paint("micRoom", { eyesClosed: true }).px;
    const changed = (a: string[], b: string[]) =>
      a.reduce<number[]>((out, v, i) => (v !== b[i] ? [...out, i] : out), []);
    const mouthRegion = (i: number) => {
      const x = (i % W) - AT.x,
        y = Math.floor(i / W) - AT.y;
      return x >= 16 && x <= 23 && y >= 28 && y <= 31;
    };
    const eyeRegion = (i: number) => {
      const x = (i % W) - AT.x,
        y = Math.floor(i / W) - AT.y;
      return (
        y >= 20 && y <= 22 && ((x >= 14 && x <= 16) || (x >= 23 && x <= 25))
      );
    };
    const o = changed(rest, open),
      m = changed(rest, mid),
      b = changed(rest, blink);
    expect(o.length).toBeGreaterThan(4);
    expect(m.length).toBeGreaterThan(2);
    expect(changed(open, mid).length).toBeGreaterThan(0);
    expect(o.every(mouthRegion)).toBe(true);
    expect(m.every(mouthRegion)).toBe(true);
    expect(b.length).toBeGreaterThan(2);
    expect(b.every(eyeRegion)).toBe(true);
  });
});

describe("speech and blinking", () => {
  const lines = canon.texts.episode9
    .split(/[A-Z]+: /)
    .map((l) => l.trim())
    .filter(Boolean);

  test("every episode line has one blip per syllable, in order, with room for each", () => {
    const blip = blipVoice("Callie").ms;
    for (const line of lines) {
      const blips = speechSchedule(line);
      expect(blips.length, line.slice(0, 12)).toBeGreaterThan(5);
      for (let i = 1; i < blips.length; i++)
        // A blip ends before the next starts: voices never stack and clip.
        expect(blips[i] - blips[i - 1]).toBeGreaterThan(blip);
      expect(blips[blips.length - 1]).toBeLessThan(lineMs(line));
    }
  });

  test("the mouth opens on each blip and closes between them", () => {
    const blips = speechSchedule(lines[0]);
    for (const b of blips) {
      expect(mouthAt(b + 10, blips)).toBe("open");
      expect(mouthAt(b + 100, blips)).toBe("mid");
    }
    expect(mouthAt(blips[0] - 50, blips)).toBe("rest");
    expect(mouthAt(blips[blips.length - 1] + 500, blips)).toBe("rest");
    // Between two words the mouth is closed at least once.
    const gaps = blips.slice(1).filter((b, i) => b - blips[i] > 200);
    expect(gaps.length).toBeGreaterThan(0);
  });

  test("blinks hold 100 ms, every three to six seconds", () => {
    const times = blinkTimes(60000, 7);
    expect(times.length).toBeGreaterThan(8);
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(3000);
      expect(times[i] - times[i - 1]).toBeLessThan(6000);
    }
    expect(eyesClosedAt(times[0] + BLINK_MS - 1, times)).toBe(true);
    expect(eyesClosedAt(times[0] + BLINK_MS, times)).toBe(false);
    expect(blinkTimes(60000, 7)).toEqual(times);
  });

  test("the episode no longer plays an unsynced voice loop", () => {
    const source = readFileSync("src/apps/Endings/EndingSequence.tsx", "utf8");
    expect(source).not.toMatch(/setInterval\(\(\) => audio\.voice/);
    expect(source).toMatch(/speech=\{\{\s*blips: episodeLines\[line\]\.blips/);
  });
});
