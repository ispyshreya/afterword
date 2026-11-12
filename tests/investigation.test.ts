import { beforeEach, describe, test, expect } from "vitest";
import { canon } from "../src/content/canon";
import { evidence, evidenceById } from "../src/content/evidence";
import { deductions, checkDeduction } from "../src/content/deductions";
import { validatePassword } from "../src/engine/systems/passwords";
import { chooseEnding } from "../src/content/endings";
import { decodeSave } from "../src/engine/state/saves";
import { initialData, pickData, useGame } from "../src/engine/state/store";
import { chatLineEvidence } from "../src/content/pins";
import { mustDoFor } from "../src/content/chapters";
import { playDesktopPuzzles } from "./desktop-puzzles";
beforeEach(() => useGame.setState(initialData()));
describe("fair deductions", () => {
  for (const d of deductions) {
    test(`${d.id} has one solution and rejects every wrong slot`, () => {
      const correct = d.slots.map((s) => s.answer);
      expect(checkDeduction(d, correct)).toBe(true);
      d.slots.forEach((s, i) => {
        const wrong = [...correct];
        wrong[i] =
          s.type === "card"
            ? "E_NOT_A_CLUE"
            : s.options.find((o) => o !== s.answer)!;
        expect(checkDeduction(d, wrong)).toBe(false);
        if (s.type === "card") {
          expect(evidenceById[s.answer]).toBeDefined();
          expect(evidenceById[s.answer].chapter).toBeLessThanOrEqual(d.chapter);
          if (d.chapter >= 6)
            expect(
              ["Driftwood", "Hearth Home", "Chat"].includes(
                evidenceById[s.answer].app,
              ),
            ).toBe(true);
        }
      });
    });
  }
});
test("canonical event timestamps share one source", () => {
  for (const e of evidence)
    if (e.event) expect(e.date).toBe(canon.dates[e.event]);
  expect(evidenceById.E_HEARTH_UNLOCK_112.date).toBe("2026-02-07T01:12:00");
});
test("all evidence identifiers are unique", () =>
  expect(new Set(evidence.map((e) => e.id)).size).toBe(evidence.length));
test("password variants match precisely", () => {
  for (const v of [
    "01192024",
    "01-19-2024",
    "1/19/2024",
    "01/19/2024",
    "1192024",
  ])
    expect(validatePassword("lockbox", v)).toBe(true);
  for (const v of ["01192025", "0119202", "1/9/2024"])
    expect(validatePassword("lockbox", v)).toBe(false);
  expect(validatePassword("session", "wharfrow2009")).toBe(true);
  expect(validatePassword("session", "Wharf Row2009")).toBe(false);
  expect(validatePassword("tidepool", "reyes-17 lantern 749")).toBe(true);
  expect(validatePassword("tidepool", "REYES17LANTERN748")).toBe(false);
});
test("every deduction can advance the actual store from chapter 1 to chapter 7", () => {
  useGame.setState({ started: true, chapter: 1 });
  for (const d of deductions) {
    // Each chapter's required supervisor lines arrive while it is played.
    for (const item of mustDoFor(d.chapter))
      if (item.line) useGame.getState().sayEvidence(item.line);
    // ...and its desktop puzzle is done once, before its first page.
    if (deductions.find((x) => x.chapter === d.chapter) === d)
      playDesktopPuzzles(d.chapter);
    for (const slot of d.slots)
      if (slot.type === "card") {
        // Chat-line evidence must be delivered before it can be pinned.
        if (chatLineEvidence.has(slot.answer))
          useGame.getState().sayEvidence(slot.answer);
        useGame.getState().pin(slot.answer);
      }
    expect(
      useGame.getState().solve(
        d.id,
        d.slots.map((s) => s.answer),
      ),
    ).toBe(true);
  }
  expect(useGame.getState().chapter).toBe(7);
  expect(useGame.getState().deductionsSolved.length).toBe(16);
});
test("uncollected evidence cannot solve a deduction", () => {
  useGame.setState({ chapter: 1 });
  const d = deductions[0];
  expect(
    useGame.getState().solve(
      d.id,
      d.slots.map((s) => s.answer),
    ),
  ).toBe(false);
});
test("save round trip preserves all serializable game data and rejects corruption", () => {
  const state = initialData();
  expect(decodeSave(JSON.stringify({ state, version: 1 }))).toEqual(state);
  expect(() => decodeSave("{bad")).toThrow();
  expect(() => decodeSave({ chapter: 99 })).toThrow();
  expect(pickData(useGame.getState())).toEqual(state);
});
test("all five endings through real store actions", () => {
  useGame.getState().setEnding("E0");
  expect(useGame.getState().ending).toBe("E0");
  for (const [action, attached, expected] of [
    ["timer", false, "A"],
    ["handover", false, "A"],
    ["press", false, "B"],
    ["owen", true, "C"],
  ] as const) {
    useGame.setState({
      ...initialData(),
      chapter: 7,
      mounted: true,
      wipeSeconds: 300,
    });
    expect(useGame.getState().finish(action, attached)).toBe(true);
    expect(useGame.getState().ending).toBe(expected);
  }
  useGame.setState({
    ...initialData(),
    chapter: 7,
    mounted: true,
    wipeSeconds: 300,
    priyaNotes: ["scratch", "cell", "intake"],
    killedOwnAfterglow: true,
  });
  useGame.getState().finish("owen", true);
  expect(useGame.getState().ending).toBe("D");
});
test("the final actions wait for the remote wipe, so the climax can't be skipped", () => {
  for (const action of ["handover", "press", "owen"] as const) {
    useGame.setState({ ...initialData(), chapter: 7, mounted: true });
    expect(useGame.getState().finish(action, true)).toBe(false);
    expect(useGame.getState().ending).toBe(null);
  }
  useGame.setState({ ...initialData(), chapter: 7, mounted: true });
  useGame.getState().startWipe();
  expect(useGame.getState().finish("owen", true)).toBe(true);
  expect(useGame.getState().ending).toBe("C");
});
test("D requires every condition, and Owen requires the testimony", () => {
  expect(chooseEnding("owen", true, 3, true)).toBe("D");
  expect(chooseEnding("owen", true, 2, true)).toBe("C");
  expect(chooseEnding("owen", true, 3, false)).toBe("C");
  expect(chooseEnding("owen", false, 3, true)).toBe(null);
});
test("lockdown preserves surviving tools and completed recovery", () => {
  useGame.setState({
    chapter: 6,
    lockdownAt: 0,
    playtimeSeconds: 900,
    toolsUnlocked: ["Recovery", "Metadata Inspector", "Tag", "Incident Report"],
    flags: ["recovered", "vaultUnlocked"],
  });
  expect(useGame.getState().toolAvailable("Recovery")).toBe(false);
  expect(useGame.getState().toolAvailable("Tag")).toBe(true);
  expect(useGame.getState().flags).toContain("recovered");
});
test("content has no unfinished text", () =>
  expect(JSON.stringify({ evidence, canon, deductions })).not.toMatch(
    /TODO|lorem|placeholder|\bxxx\b|\bTBD\b/i,
  ));
test("tagging a Relay thread unlocks Metadata Inspector", () => {
  useGame.setState({ chapter: 2, toolsUnlocked: ["Metadata Inspector"] });
  expect(useGame.getState().toolAvailable("Metadata Inspector")).toBe(false);
  useGame.getState().tag("Devan", "Personal");
  expect(useGame.getState().toolAvailable("Metadata Inspector")).toBe(true);
});
test("Decryptor survives chapter transition until its scheduled lockdown", () => {
  useGame.setState({ chapter: 5, deductionsSolved: ["D5.1"] });
  useGame.getState().advance(6);
  expect(useGame.getState().toolAvailable("Decryptor")).toBe(true);
  useGame.setState({ lockdownAt: 0, playtimeSeconds: 180 });
  expect(useGame.getState().toolAvailable("Decryptor")).toBe(false);
});
test("loading a checkpoint keeps ending discoveries and accessibility settings", () => {
  useGame.setState({
    endingsSeen: ["E0"],
    settings: { ...initialData().settings, reduceMotion: true },
  });
  expect(
    useGame.getState().load({ state: { ...initialData(), chapter: 5 } }),
  ).toBe(true);
  expect(useGame.getState().endingsSeen).toContain("E0");
  expect(useGame.getState().settings.reduceMotion).toBe(true);
});
test("TIDEPOOL cannot start an early wipe before administrator release", () => {
  useGame.setState({ chapter: 4 });
  useGame.getState().mount();
  expect(useGame.getState().mounted).toBe(false);
  useGame.setState({ chapter: 7 });
  useGame.getState().mount();
  expect(useGame.getState().mounted).toBe(true);
});
test("the real 300-second wipe reaches Ending A without input", () => {
  useGame.setState({
    ...initialData(),
    started: true,
    chapter: 7,
    mounted: true,
    wipeSeconds: 300,
  });
  for (let i = 0; i < 300; i++) useGame.getState().tick();
  expect(useGame.getState().ending).toBe("A");
});
