// Chapter Select / debug start state (roadmap 1.6). Ids only; no story prose.
import { beforeEach, describe, expect, test } from "vitest";
import { content } from "../src/content";
import { deductions } from "../src/content/deductions";
import { chatDeliveries } from "../src/content/pins";
import { corruptionLevels } from "../src/content/chapters";
import { nudgeLines } from "../src/content/chat";
import {
  initialData,
  pickData,
  slotKey,
  useGame,
} from "../src/engine/state/store";
import {
  chapterStartState,
  flagsEarnedIn,
} from "../src/engine/state/startAtChapter";
import { decodeSave, readSaves, writeSave } from "../src/engine/state/saves";
import { toolsForChapter } from "../src/engine/systems/tools";
import { flagSources, viewOf } from "../src/content/visibility";

const state = () => useGame.getState();
beforeEach(() => {
  useGame.setState({ ...initialData() });
});

/** Play from a new game to the start of `chapter` with real store actions. */
function playTo(chapter: number) {
  state().newGame();
  for (let c = 0; c < chapter; c++) {
    for (const f of flagsEarnedIn[c] ?? [])
      if (f === "threadTagged")
        // Tagging a message thread is how this flag is earned in play.
        state().tag(
          content.find((i) => i.app === "Relay" && i.chapter === 0)!.folder,
          "Personal",
        );
      else state().flag(f);
    if (c === 0) {
      // Ask the one-time question through the chat, as a player would.
      expect(state().choose("ch0.smalltalk", "howLong")).toBe(true);
      state().closeAccount("Streamly");
      content
        .filter(
          (i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId,
        )
        .slice(0, 5)
        .forEach((p) => state().tag(p.id, "Keep for Family"));
      state().tick();
      expect(state().chapter).toBe(1);
      continue;
    }
    for (const d of chatDeliveries)
      if (!d.reply && d.fromChapter === c) state().sayEvidence(d.evidenceId);
    for (const d of deductions.filter((x) => x.chapter === c)) {
      for (const slot of d.slots)
        if (slot.type === "card") state().pin(slot.answer);
      expect(
        state().solve(
          d.id,
          d.slots.map((s) => s.answer),
        ),
      ).toBe(true);
    }
    expect(state().chapter).toBe(c + 1);
  }
  return pickData(state());
}

/** Marcus's lines, with clock times normalised (they depend on play time). */
const marcusLines = (log: { who: string; text: string }[]) =>
  log
    .filter((m) => m.who === "Marcus" && !nudgeLines.has(m.text))
    .map((m) => m.text.replace(/\d{1,2}:\d{2} [AP]M/g, "<time>"));

describe("chapterStartState matches a real playthrough", () => {
  for (let chapter = 0; chapter <= 7; chapter++)
    test(`chapter ${chapter}`, () => {
      const real = playTo(chapter);
      const seeded = chapterStartState(chapter, initialData());
      expect(seeded.chapter).toBe(real.chapter);
      expect(seeded.corruption).toBe(corruptionLevels[chapter]);
      expect(new Set(seeded.deductionsSolved)).toEqual(
        new Set(real.deductionsSolved),
      );
      expect(new Set(seeded.evidence)).toEqual(new Set(real.evidence));
      expect(new Set(seeded.toolsUnlocked)).toEqual(
        new Set(real.toolsUnlocked),
      );
      expect(new Set(seeded.flags)).toEqual(
        new Set(real.flags.filter((f) => seeded.flags.includes(f))),
      );
      for (const f of flagsEarnedIn[chapter - 1] ?? [])
        expect(seeded.flags).toContain(f);
      expect(marcusLines(seeded.chatLog)).toEqual(marcusLines(real.chatLog));
      expect(seeded.lockdownAt === null).toBe(real.lockdownAt === null);
      expect(seeded.notebookNotes).toEqual(real.notebookNotes);
      expect(new Set(seeded.closedAccounts)).toEqual(
        new Set(real.closedAccounts),
      );
      expect(seeded.photosTagged.length).toBe(real.photosTagged.length);
      // Every pinned chat line was actually said.
      for (const d of chatDeliveries)
        if (seeded.evidence.includes(d.evidenceId))
          expect(
            seeded.chatLog.some((m) => m.evidenceId === d.evidenceId),
          ).toBe(true);
      // Valid save, and a select run.
      expect(() => decodeSave({ state: pickData(seeded) })).not.toThrow();
      expect(seeded.run).toBe("select");
      expect(seeded.started).toBe(true);
      expect(seeded.completedWith).toBeNull();
    });

  test("seeded flags are ones a player could have earned by then", () => {
    for (let chapter = 1; chapter <= 7; chapter++) {
      const s = chapterStartState(chapter, initialData());
      const view = viewOf({ ...s, flags: s.flags });
      for (const f of s.flags.filter((f) => flagSources[f]))
        expect(
          flagSources[f](view) ||
            // earned in an earlier chapter, before lockdown
            s.chapter >= 6,
        ).toBe(true);
      expect(s.toolsUnlocked).toEqual(
        toolsForChapter(chapter, s.deductionsSolved),
      );
    }
  });

  test("chat timestamps never run backwards", () => {
    const s = chapterStartState(7, initialData());
    for (let i = 1; i < s.chatLog.length; i++)
      expect(s.chatLog[i].at).toBeGreaterThanOrEqual(s.chatLog[i - 1].at);
  });
});

describe("Chapter Select never touches the player's saves", () => {
  test("startAtChapter writes only its own slots", async () => {
    const sentinel = { state: { marker: "main-run" } };
    await writeSave("autosave", sentinel);
    await writeSave("chapter5", sentinel);
    useGame.setState({ settings: { ...initialData().settings, master: 12 } });
    await state().startAtChapter(6);
    const saves = await readSaves();
    expect(saves.autosave).toEqual(sentinel);
    expect(saves.chapter5).toEqual(sentinel);
    expect((saves.select as { state: { chapter: number } }).state.chapter).toBe(
      6,
    );
    expect(
      (saves.select5 as { state: { chapter: number } }).state.chapter,
    ).toBe(5);
    // Settings and endings carry over; the run is a select run.
    expect(state().settings.master).toBe(12);
    expect(state().run).toBe("select");
    // Later autosaves from this run keep going to its own slot.
    await state().save("autosave");
    expect((await readSaves()).autosave).toEqual(sentinel);
  });

  test("slot names", () => {
    expect(slotKey("autosave", "main")).toBe("autosave");
    expect(slotKey("chapter5", "main")).toBe("chapter5");
    expect(slotKey("autosave", "select")).toBe("select");
    expect(slotKey("chapter5", "select")).toBe("select5");
    expect(slotKey("slot1", "select")).toBe("slot1");
  });

  test("new game is a main run", () => {
    useGame.setState({ run: "select" });
    state().newGame();
    expect(state().run).toBe("main");
  });
});

describe("a finished run stays finished", () => {
  test("ending marks the run complete and stops the clock", () => {
    useGame.setState({
      ...chapterStartState(7, initialData()),
      run: "main",
      mounted: true,
      mountSeconds: 179,
    });
    state().setEnding("A");
    expect(state().completedWith).toBe("A");
    useGame.setState({ ending: null });
    const before = pickData(state());
    for (let i = 0; i < 5; i++) state().tick();
    expect(state().playtimeSeconds).toBe(before.playtimeSeconds);
    expect(state().wipeSeconds).toBeNull();
  });

  test("older saves without the new fields still load", () => {
    const old = pickData({ ...initialData(), started: true });
    delete (old as Partial<typeof old>).run;
    delete (old as Partial<typeof old>).completedWith;
    expect(state().load({ state: old })).toBe(true);
    expect(state().run).toBe("main");
    expect(state().completedWith).toBeNull();
  });
});

describe("the autosave is restored on launch", () => {
  test("restore expects the version saves are written with", async () => {
    const { SAVE_VERSION } = await import("../src/engine/state/store");
    expect(useGame.persist.getOptions().version).toBe(SAVE_VERSION);
    const src = (await import("node:fs")).readFileSync(
      "src/engine/state/store.ts",
      "utf8",
    );
    expect(src).not.toMatch(/version: 1,/);
  });

  test("restored state gets new-field defaults and never resumes an ending", () => {
    const merge = useGame.persist.getOptions().merge!;
    const old = pickData({ ...initialData(), started: true, chapter: 3 });
    delete (old as Partial<typeof old>).run;
    const restored = merge({ ...old, ending: "A" }, state()) as ReturnType<
      typeof state
    >;
    expect(restored.chapter).toBe(3);
    expect(restored.run).toBe("main");
    expect(restored.ending).toBeNull();
    expect(typeof restored.tick).toBe("function");
  });
});
