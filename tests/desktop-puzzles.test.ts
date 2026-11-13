// Round 15 desktop puzzles: the watched desktop (S1-S3, S8), the misnamed
// recording (D2) and the laptop clock (D6). Ids and mechanics only; no story
// prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById } from "../src/content";
import { fileNameOf, fsView, renameProblem, canRename } from "../src/content/filesystem";
import { appItems, closedNoteCards, viewOf } from "../src/content/visibility";
import { newsKey, newsSources } from "../src/content/news";
import { mustDoFor, puzzleHints } from "../src/content/chapters";
import {
  WATCH_LIMIT,
  WATCH_NOTICED,
  WATCH_NOTICED_NOTE,
  WATCH_SECONDS,
  WATCH_SETTLE,
  watchApps,
  watchBeat,
  watchHints,
} from "../src/content/chapters/ch3";
import { MISNAMED_SOLVED } from "../src/content/chapters/ch2";
import { TIMED_SOLVED } from "../src/content/chapters/ch5";
import { beatById } from "../src/content/chat";
import { canon } from "../src/content/canon";
import {
  MISNAMED_FILE,
  MISNAMED_RECORDING,
  timedNote,
} from "../src/content/recovered";
import { initialData, pickData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { chapterHeld, heldNotes } from "../src/engine/state/progression";
import { isWatched } from "../src/engine/systems/watch";
import {
  desktopClock,
  gameClock,
  offsetFor,
  trayClockLabel,
} from "../src/engine/systems/clock";
import { ambienceMix } from "../src/engine/audio/ambience";
import { AFTIE_TRAY_ASLEEP, ICONS_16 } from "../src/art-next/icons";
import { openNode } from "../src/engine/os/openFile";
import { clockProblem } from "../src/engine/os/DateTimePanel";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";
import { decodeSave } from "../src/engine/state/saves";
import {
  beWatchedTwice,
  EARLIER_DAY,
  openTimedNote,
  renameMemo,
  watchedOpens,
} from "./desktop-puzzles";

const state = () => useGame.getState();
const tick = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
const marcus = () => state().chatLog.filter((m) => m.who === "Marcus");
const said = (beat: string) => {
  const line = beatById[beat].lines[0];
  const text = typeof line === "string" ? line : "";
  return marcus().some((m) => m.text === text);
};
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
const render = () => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(createElement(QuestionsTab));
};
beforeEach(() => useGame.setState({ ...initialData() }));

describe("the watched desktop (S1, S2)", () => {
  const [photo, note] = watchedOpens();

  test("a look a few seconds into the chapter turns the light on and draws a comment", () => {
    startAt(3);
    state().openEvidence(photo);
    // Too early in the chapter: nothing yet.
    expect(isWatched(state())).toBe(false);
    tick(WATCH_SETTLE);
    state().openEvidence(note);
    expect(isWatched(state())).toBe(true);
    expect(said(watchBeat("Notes"))).toBe(true);
    // The watch ends by itself.
    tick(WATCH_SECONDS);
    expect(isWatched(state())).toBe(false);
  });

  test("never twice at once, always rested between, at most three times", () => {
    startAt(3);
    tick(WATCH_SETTLE);
    state().openEvidence(photo);
    const lines = marcus().length;
    state().openEvidence(note);
    expect(marcus().length).toBe(lines);
    tick(WATCH_SECONDS + 1);
    state().openEvidence(note);
    // Not rested yet.
    expect(said(watchBeat("Notes"))).toBe(false);
    const apps = watchApps.filter((a) => a !== "Snapshots");
    for (const app of apps) {
      tick(WATCH_SECONDS + WATCH_SETTLE);
      const item = Object.values(contentById).find(
        (i) => i.app === app && i.chapter <= 3 && !i.evidenceId,
      );
      if (item) state().openEvidence(item.id);
    }
    const times = watchApps.filter((a) => said(watchBeat(a))).length;
    expect(times).toBe(WATCH_LIMIT);
  });

  test("not while the supervisor is in a long silence", () => {
    startAt(3);
    tick(WATCH_SETTLE);
    useGame.setState((s) => ({
      chatLog: [
        ...s.chatLog,
        {
          who: "Marcus",
          text: "…",
          chapter: 3,
          at: s.playtimeSeconds,
          holdAfter: 120000,
        },
      ],
    }));
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(false);
    tick(150);
    state().openEvidence(photo);
    expect(isWatched(state())).toBe(true);
  });

  test("the fan works harder while watched, through the ambience mix", () => {
    for (let l = 0; l <= 5; l++) {
      expect(ambienceMix(l, true).fan).toBeGreaterThan(ambienceMix(l).fan);
      expect({ ...ambienceMix(l, true), fan: 0 }).toEqual({
        ...ambienceMix(l),
        fan: 0,
      });
    }
  });

  test("the tray ghost's eyes are shut unless watched, and only the eyes differ", () => {
    const open = ICONS_16.Aftie.rows,
      shut = AFTIE_TRAY_ASLEEP.rows;
    expect(shut).not.toEqual(open);
    const changed = open
      .map((row, y) => (row === shut[y] ? -1 : y))
      .filter((y) => y >= 0);
    expect(changed.every((y) => y >= 5 && y <= 8)).toBe(true);
    const taskbar = readFileSync("src/engine/os/Taskbar.tsx", "utf8");
    expect(taskbar).toMatch(/sprite=\{eyesOpen \? undefined : AFTIE_TRAY_ASLEEP\}/);
  });

  test("the light blinks; Reduce Flashing and Reduce Motion hold it steady", () => {
    const css = readFileSync("src/styles/global.css", "utf8");
    expect(css).toMatch(/\.webcam-led\.on\.watching \{\s*animation: led-watching/);
    expect(css).toMatch(
      /\[data-reduce-flashing="true"\] \.webcam-led\.on\.watching \{\s*animation: none !important;/,
    );
    expect(css).toMatch(
      /\[data-reduce-motion="true"\] \.webcam-led\.on\.watching \{\s*animation: none !important;/,
    );
  });
});

describe("the Notebook notices (S3) and Professor helps (S8)", () => {
  test("after the second time a line in the player's voice is written down", () => {
    startAt(3);
    tick(WATCH_SETTLE);
    state().openEvidence(watchedOpens()[0]);
    expect(state().flags).not.toContain(WATCH_NOTICED);
    expect(state().notebookNotes).not.toContain(WATCH_NOTICED_NOTE);
    tick(WATCH_SECONDS + WATCH_SETTLE);
    state().openEvidence(watchedOpens()[1]);
    expect(state().flags).toContain(WATCH_NOTICED);
    expect(state().notebookNotes).toContain(WATCH_NOTICED_NOTE);
    expect(WATCH_NOTICED_NOTE).toMatch(/\bI\b/);
  });

  test("Professor's first hint is exactly the owner's line, and shows after the first time", () => {
    expect(watchHints[0]).toBe(
      "Professor hides under the desk when the little green light is on.",
    );
    startAt(3);
    expect(render()).not.toContain('data-hint="ch3.watch"');
    tick(WATCH_SETTLE);
    state().openEvidence(watchedOpens()[0]);
    expect(render()).toContain('data-hint="ch3.watch"');
    tick(WATCH_SECONDS + WATCH_SETTLE);
    state().openEvidence(watchedOpens()[1]);
    expect(render()).not.toContain('data-hint="ch3.watch"');
  });

  test("every puzzle hint has three tiers and the first names an app", () => {
    for (const p of puzzleHints) {
      expect(p.hints).toHaveLength(3);
      if (p.id !== "ch3.watch")
        expect(p.hints[0]).toMatch(
          /My Files|Notes|Snapshots|Waveline|Corkboard|Executor Console/,
        );
    }
  });

  test("the chapter is held until the pattern is noticed", () => {
    startAt(3);
    useGame.setState({ flags: [...state().flags] });
    const item = mustDoFor(3).find((m) => m.id === "ch3.watchNoticed")!;
    expect(item.done).toEqual({ flag: WATCH_NOTICED });
    beWatchedTwice();
    expect(state().flags).toContain(WATCH_NOTICED);
  });

  test("a chapter started later has the line and the flag", () => {
    for (const c of [4, 5, 7]) {
      const s = chapterStartState(c, initialData());
      expect(s.flags).toContain(WATCH_NOTICED);
      expect(s.notebookNotes).toContain(WATCH_NOTICED_NOTE);
      expect(s.watchedUntil).toBe(0);
    }
  });
});

describe("the misnamed recording (D2)", () => {
  const node = () =>
    fsView(viewOf(state())).files.find((f) => f.id === MISNAMED_FILE);

  test("it arrives with its chapter, as a large text file beside the voice memos", () => {
    startAt(1);
    expect(node()).toBeUndefined();
    startAt(2);
    const n = node()!;
    expect(n.kind).toBe("text");
    expect(n.parent).toMatch(/Music\\Voice Memos$/);
    expect(n.size).toBeGreaterThan(1024 * 1024);
    expect(appItems("Waveline", viewOf(state())).map((i) => i.id)).not.toContain(
      MISNAMED_RECORDING,
    );
  });

  test("opening it as text draws a dismissive word and a Notebook line; Professor appears", () => {
    startAt(2);
    state().openEvidence(MISNAMED_FILE);
    expect(said("ch2.misnamed")).toBe(true);
    expect(render()).toContain('data-hint="ch2.misnamed"');
  });

  test("renamed with an audio ending it opens as the recording and shows in Waveline", () => {
    startAt(2);
    renameMemo();
    expect(state().flags).toContain(MISNAMED_SOLVED);
    const n = node()!;
    expect(n.kind).toBe("audio");
    expect(n.contentRef).toBe(MISNAMED_RECORDING);
    expect(n.name).toBe(fileNameOf(contentById[MISNAMED_RECORDING]));
    const opened: string[] = [];
    openNode((app) => opened.push(app), n);
    expect(opened).toEqual(["Waveline"]);
    expect(appItems("Waveline", viewOf(state())).map((i) => i.id)).toContain(
      MISNAMED_RECORDING,
    );
    // The recording is marked new where it turns up.
    expect(newsSources(state())).toContain(
      newsKey("Waveline", MISNAMED_RECORDING),
    );
  });

  test("any audio ending works; any other ending does not", () => {
    startAt(2);
    state().rename(MISNAMED_FILE, "memo.png", "image");
    expect(state().flags).not.toContain(MISNAMED_SOLVED);
    expect(node()!.mismatch).toBe(true);
    state().rename(MISNAMED_FILE, "memo.wav", "audio");
    expect(state().flags).toContain(MISNAMED_SOLVED);
  });

  test("renaming an ordinary file to the wrong ending stops it opening until it is named back", () => {
    startAt(2);
    const files = fsView(viewOf(state())).files;
    const doc = files.find((f) => f.kind === "text" && canRename(f))!;
    state().rename(doc.id, "notes.png", "image");
    const wrong = fsView(viewOf(state())).files.find((f) => f.id === doc.id)!;
    expect(wrong.mismatch).toBe(true);
    const opened: string[] = [];
    openNode((app) => opened.push(app), wrong);
    expect(opened).toEqual(["Document"]);
    state().rename(doc.id, doc.name, "text");
    const back = fsView(viewOf(state())).files.find((f) => f.id === doc.id)!;
    expect(back.mismatch).toBeUndefined();
    expect(back.name).toBe(doc.name);
  });

  test("the rename box refuses names an explorer would", () => {
    expect(renameProblem("", [])).not.toBeNull();
    expect(renameProblem("a/b.txt", [])).not.toBeNull();
    expect(renameProblem("x".repeat(80), [])).not.toBeNull();
    expect(renameProblem("memo.", [])).not.toBeNull();
    expect(renameProblem("Same.txt", ["same.txt"])).not.toBeNull();
    expect(renameProblem("fine.m4a", ["other.m4a"])).toBeNull();
  });

  test("apps and drive files are not renamable", () => {
    startAt(7);
    useGame.setState({ mounted: true, flags: [...state().flags, "listenerAppeared"] });
    for (const f of fsView(viewOf(state())).files)
      if (f.opensApp || f.parent.startsWith("T:")) expect(canRename(f)).toBe(false);
  });

  test("a chapter started later finds it already renamed", () => {
    for (const c of [3, 5]) {
      startAt(c);
      expect(node()!.kind).toBe("audio");
      expect(state().renamed).toEqual({});
    }
  });
});

describe("the laptop clock (D6)", () => {
  test("the tray follows the offset; story time does not", () => {
    expect(trayClockLabel(100, 0)).toBe(trayClockLabel(100));
    const off = offsetFor(EARLIER_DAY, 100);
    expect(desktopClock(100, off)).toBe(EARLIER_DAY);
    startAt(5);
    const before = pickData(state());
    state().setOsClock(off);
    tick(3);
    expect(state().inGameClock).toBe(gameClock(state().playtimeSeconds));
    expect(state().chatLog).toEqual(before.chatLog);
    expect(Object.values(canon.dates)).toContain(canon.dates.present);
    expect(contentById[timedNote.id].date).toBe("2026-02-04");
  });

  test("a save made with the clock set back carries the real time", async () => {
    startAt(5);
    state().setOsClock(offsetFor(EARLIER_DAY, state().playtimeSeconds));
    const saved = pickData(state());
    expect(saved.inGameClock.startsWith("2026-03")).toBe(true);
    expect(saved.osClockOffset).toBeLessThan(0);
  });

  test("the note stays closed on today's clock and opens on any earlier one", () => {
    startAt(5);
    expect(closedNoteCards(viewOf(state()))).toEqual([timedNote.card]);
    state().openEvidence(timedNote.card);
    expect(state().flags).not.toContain(TIMED_SOLVED);
    expect(said("ch5.timedNote")).toBe(true);
    expect(render()).toContain('data-hint="ch5.timedNote"');
    // Ahead does nothing.
    state().setOsClock(86400 * 30);
    state().openEvidence(timedNote.card);
    expect(state().flags).not.toContain(TIMED_SOLVED);
    openTimedNote();
    expect(state().flags).toContain(TIMED_SOLVED);
    expect(closedNoteCards(viewOf(state()))).toEqual([]);
    expect(appItems("Notes", viewOf(state())).map((i) => i.id)).toContain(
      timedNote.id,
    );
    // Once open it stays open, whatever the clock says.
    state().setOsClock(0);
    expect(appItems("Notes", viewOf(state())).map((i) => i.id)).toContain(
      timedNote.id,
    );
  });

  test("the closing moment itself is too late", () => {
    startAt(5);
    state().setOsClock(offsetFor(timedNote.closes, state().playtimeSeconds));
    state().openEvidence(timedNote.card);
    expect(state().flags).not.toContain(TIMED_SOLVED);
    state().setOsClock(
      offsetFor(timedNote.closes, state().playtimeSeconds) - 60,
    );
    state().openEvidence(timedNote.card);
    expect(state().flags).toContain(TIMED_SOLVED);
  });

  test("the date panel refuses days that don't exist", () => {
    expect(clockProblem("2026-02-30", "10:00")).not.toBeNull();
    expect(clockProblem("1999-12-31", "10:00")).not.toBeNull();
    expect(clockProblem("", "10:00")).not.toBeNull();
    expect(clockProblem("2026-02-01", "")).not.toBeNull();
    expect(clockProblem("2024-02-29", "23:59")).toBeNull();
  });

  test("the chapter is held on the note, and its held line points at Notes", () => {
    const item = mustDoFor(5).find((m) => m.id === "ch5.timedNote")!;
    expect(item.note).toMatch(/Notes/);
    startAt(5);
    useGame.setState({
      deductionsSolved: [
        ...state().deductionsSolved,
        ...["D5.1", "D5.2", "D5.3"],
      ],
    });
    expect(chapterHeld(state())).toBe(true);
    expect(heldNotes(state())).toContain(item.note);
  });
});

describe("saves", () => {
  test("a save from before these fields loads with safe defaults", () => {
    startAt(5);
    const old = pickData(state()) as Partial<ReturnType<typeof pickData>>;
    delete old.watchedUntil;
    delete old.renamed;
    delete old.osClockOffset;
    expect(() => decodeSave({ state: old })).not.toThrow();
    useGame.setState({ ...initialData() });
    expect(state().load({ state: old })).toBe(true);
    expect(state().watchedUntil).toBe(0);
    expect(state().renamed).toEqual({});
    expect(state().osClockOffset).toBe(0);
  });

  test("unreadable values fall back to the defaults", () => {
    startAt(2);
    const bad = {
      ...pickData(state()),
      watchedUntil: "soon",
      renamed: ["x"],
      osClockOffset: Number.NaN,
    } as unknown;
    expect(state().load({ state: bad })).toBe(true);
    expect(state().watchedUntil).toBe(0);
    expect(state().renamed).toEqual({});
    expect(state().osClockOffset).toBe(0);
  });

  test("the new fields round-trip", () => {
    startAt(5);
    state().rename(MISNAMED_FILE, "kept.m4a", "audio");
    state().setOsClock(-3600);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    useGame.setState({ ...initialData() });
    expect(state().load({ state: saved })).toBe(true);
    expect(state().renamed[MISNAMED_FILE]).toBe("kept.m4a");
    expect(state().osClockOffset).toBe(-3600);
  });
});
