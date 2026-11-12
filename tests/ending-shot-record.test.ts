// Gallery replay record and cutscene advance input (round 15, 15-4b). Test
// names stay spoiler-free; shots and flags are looked up as data.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { endingCutscenes, conditionalShotIds } from "../src/content/cutscenes";
import type { EndingId } from "../src/content/endings";
import {
  advanceKeyVerdict,
  createAdvanceGate,
  planSelected,
  shotsFor,
  shotsRecorded,
  STILL_FADE_MS,
  SHOT_FADE_MS,
} from "../src/engine/vfx/cutscene";
import {
  initialData,
  pickData,
  restoredData,
  shotRecordsOf,
  useGame,
} from "../src/engine/state/store";
import { decodeSave } from "../src/engine/state/saves";

const ENDINGS: EndingId[] = ["E0", "A", "B", "C", "D"];
const conditional = (id: EndingId) => endingCutscenes[id].filter((s) => s.when);
const withShots = ENDINGS.find((id) => conditional(id).length)!;
const earned = (id: EndingId) => conditional(id).map((s) => s.when!);
const reset = () =>
  useGame.setState({ ...initialData(), started: true, hintsUsed: 0 });

describe("ending shot record", () => {
  test("the record is written the first time an ending is reached", () => {
    reset();
    useGame.setState({ flags: earned(withShots) });
    useGame.getState().setEnding(withShots);
    expect(useGame.getState().endingShots[withShots]).toEqual(
      conditional(withShots).map((s) => s.id),
    );
  });

  test("an ending reached without the conditions records an empty list", () => {
    reset();
    useGame.getState().setEnding(withShots);
    expect(useGame.getState().endingShots[withShots]).toEqual([]);
  });

  test("reaching the same ending again keeps the first record", () => {
    reset();
    useGame.setState({ flags: earned(withShots) });
    useGame.getState().setEnding(withShots);
    const first = useGame.getState().endingShots[withShots];
    useGame.getState().newGame();
    useGame.getState().setEnding(withShots);
    expect(useGame.getState().endingShots[withShots]).toEqual(first);
    // The other way round: first without, later with.
    reset();
    useGame.getState().setEnding(withShots);
    useGame.getState().newGame();
    useGame.setState({ flags: earned(withShots) });
    useGame.getState().setEnding(withShots);
    expect(useGame.getState().endingShots[withShots]).toEqual([]);
  });

  test("the record survives a new run and a save round trip", () => {
    reset();
    useGame.setState({ flags: earned(withShots) });
    useGame.getState().setEnding(withShots);
    const want = useGame.getState().endingShots;
    useGame.getState().newGame();
    expect(useGame.getState().endingShots).toEqual(want);
    const saved = JSON.parse(JSON.stringify(pickData(useGame.getState())));
    expect(restoredData(decodeSave(saved)).endingShots).toEqual(want);
  });

  test("loading a save never replaces a record already held", () => {
    reset();
    useGame.getState().setEnding(withShots);
    const old = JSON.parse(JSON.stringify(pickData(useGame.getState())));
    old.endingShots = { [withShots]: conditional(withShots).map((s) => s.id) };
    expect(useGame.getState().load(old)).toBe(true);
    expect(useGame.getState().endingShots[withShots]).toEqual([]);
  });

  test("a save without the record loads with the default", () => {
    const old = JSON.parse(JSON.stringify(pickData(initialData())));
    delete old.endingShots;
    old.endingsSeen = [withShots];
    const decoded = restoredData(decodeSave(old));
    expect(decoded.endingShots).toEqual({});
    expect(shotRecordsOf("junk")).toEqual({});
    expect(shotRecordsOf({ [withShots]: [1], Z: [] })).toEqual({});
    expect(initialData().endingShots).toEqual({});
  });

  test("an ending seen before the record existed is not given one later", () => {
    reset();
    useGame.setState({ endingsSeen: [withShots], flags: earned(withShots) });
    useGame.getState().setEnding(withShots);
    expect(useGame.getState().endingShots[withShots]).toBeUndefined();
  });
});

describe("replay shots", () => {
  test("a replay plays the shared shots plus exactly the recorded ones", () => {
    for (const id of ENDINGS) {
      const all = conditional(id).map((s) => s.id);
      const shared = endingCutscenes[id].filter((s) => !s.when);
      expect(shotsRecorded(endingCutscenes[id]).length, id).toBe(shared.length);
      expect(shotsRecorded(endingCutscenes[id], all).length, id).toBe(
        endingCutscenes[id].length,
      );
      // Order is the cutscene's own order.
      expect(
        shotsRecorded(endingCutscenes[id], all).map((s) => s.id),
        id,
      ).toEqual(shotsFor(endingCutscenes[id], earned(id)).map((s) => s.id));
    }
  });

  test("a record names only the conditional shots", () => {
    for (const id of ENDINGS)
      expect(conditionalShotIds(id, earned(id))).toEqual(
        conditional(id).map((s) => s.id),
      );
    expect(conditionalShotIds(withShots, [])).toEqual([]);
  });

  test("a replay does not change the run or the saves", () => {
    reset();
    useGame.setState({ flags: ["x"], endingsSeen: [withShots] });
    const before = JSON.stringify(pickData(useGame.getState()));
    for (const id of ENDINGS) {
      planSelected(shotsRecorded(endingCutscenes[id], []), {
        reduceMotion: false,
        reduceFlashing: false,
      });
      conditionalShotIds(id, []);
    }
    expect(JSON.stringify(pickData(useGame.getState()))).toBe(before);
    const source = readFileSync("src/apps/Endings/EndingSequence.tsx", "utf8");
    expect(source).toMatch(/runFlags = replay \? \[\] : g\.flags/);
    expect(source).toMatch(/shotsRecorded\(step\.shots, g\.endingShots\[id\]\)/);
    // The record is read, never written, by the sequence.
    expect(source).not.toMatch(/setEnding|endingShots:|setState/);
  });
});

describe("advancing a shot", () => {
  const key = (k: string, over = {}) => ({
    key: k,
    repeat: false,
    modified: false,
    onControl: false,
    ...over,
  });

  test("Space and Enter advance; other keys pass", () => {
    expect(advanceKeyVerdict(key(" "))).toBe("advance");
    expect(advanceKeyVerdict(key("Enter"))).toBe("advance");
    expect(advanceKeyVerdict(key("a"))).toBe("pass");
    expect(advanceKeyVerdict(key("Escape"))).toBe("pass");
    expect(advanceKeyVerdict(key("Tab"))).toBe("pass");
  });

  test("a focused control keeps its own action", () => {
    expect(advanceKeyVerdict(key("Enter", { onControl: true }))).toBe("pass");
    expect(advanceKeyVerdict(key(" ", { onControl: true }))).toBe("pass");
    expect(advanceKeyVerdict(key("Enter", { modified: true }))).toBe("pass");
  });

  test("a held key is swallowed and does not advance again", () => {
    expect(advanceKeyVerdict(key("Enter", { repeat: true }))).toBe("swallow");
    expect(advanceKeyVerdict(key(" ", { repeat: true }))).toBe("swallow");
  });

  test("one input moves one shot, however many arrive at once", () => {
    const gate = createAdvanceGate();
    let shot = 0;
    const press = () => {
      if (gate(`0:${shot}`)) shot++;
    };
    // Three inputs before the screen has re-rendered.
    const at = `0:${shot}`;
    expect([gate(at), gate(at), gate(at)]).toEqual([true, false, false]);
    expect(gate("0:1")).toBe(true);
    expect(gate("0:1")).toBe(false);
    press();
    expect(shot).toBe(1);
  });

  test("advancing keeps the setting's own transition", () => {
    const chosen = shotsRecorded(endingCutscenes[withShots]);
    const motion = planSelected(chosen, {
      reduceMotion: true,
      reduceFlashing: false,
    });
    const full = planSelected(chosen, {
      reduceMotion: false,
      reduceFlashing: false,
    });
    expect(motion.every((s) => s.fadeMs === STILL_FADE_MS)).toBe(true);
    expect(motion.every((s) => s.frames === "held")).toBe(true);
    expect(full.every((s) => s.fadeMs === SHOT_FADE_MS)).toBe(true);
  });

  test("the screen wires click and keys through the shared helpers", () => {
    const source = readFileSync("src/apps/Endings/EndingSequence.tsx", "utf8");
    expect(source).toMatch(/advanceKeyVerdict/);
    expect(source).toMatch(/createAdvanceGate/);
    expect(source).toMatch(/stopImmediatePropagation/);
    expect(source).toMatch(/onClick=\{\(e\) =>/);
  });
});
