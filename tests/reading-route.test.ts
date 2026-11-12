// Listening is optional (owner decision D6). Every task, must-do item, chat
// trigger and deduction that a recording could satisfy can also be satisfied
// by reading: the recording's transcript in Waveline or Reel, its script, or
// a production copy. A whole game is played here with no audio played at
// all; the only media report is the video player's "jump to the end" (no
// sound is played), and a second route waits for the timer instead.
// Ids only; no story prose lives in this file.
import { beforeAll, describe, expect, test } from "vitest";
import { meetDesktopPuzzles, playDesktopPuzzles } from "./desktop-puzzles";
import { content, contentById } from "../src/content";
import {
  chapterTasks,
  desktopPuzzles,
  mustDoFor,
  storyRules,
} from "../src/content/chapters";
import {
  bankStatementIds,
  catalogFlag,
  catalogFolders,
  hearthDeviceKey,
  hearthDevices,
  photographIds,
  portElleryAlbumIds,
  relayThreads,
} from "../src/content/chapters/taskLists";
import { acceptedCards, deductions } from "../src/content/deductions";
import {
  HI_VIDEO_ID,
  HI_VIDEO_SECONDS,
  videoProfile,
} from "../src/content/media";
import {
  chatDeliveries,
  chatPinId,
  episodeMaterial,
} from "../src/content/pins";
import { Action, Condition, Counter, meets } from "../src/content/rules";
import { deletedBatch } from "../src/content/recycle";
import { WIPE_AFTER_MOUNT_SECONDS } from "../src/content/chapters/ch7";
import {
  GameData,
  initialData,
  pickData,
  useGame,
} from "../src/engine/state/store";

const state = () => useGame.getState();
const tick = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
/** Recordings and videos: what a player could listen to. */
const isMedia = (id: string) => {
  const kind = contentById[id]?.kind;
  return kind === "audio" || kind === "video";
};
/** Something read as text: a document, a script, a transcript copy. */
const isText = (id: string) => !!contentById[id] && !isMedia(id);

/** Every media position the route reports, as the players would. */
const reports: { id: string; seconds: number }[] = [];
const realPlayback = useGame.getState().playback;
useGame.setState({
  playback: (id: string, seconds: number) => {
    reports.push({ id, seconds });
    realPlayback(id, seconds);
  },
});

describe("every place that could need listening has a reading route", () => {
  /** An action list without timing details, to compare effects. */
  const effect = (actions: Action[]) =>
    JSON.stringify(
      actions.map((a) => {
        const { delay: _delay, ...rest } = a as Action & { delay?: number };
        return rest;
      }),
    );

  test("each rule that waits for playback has a twin that does not", () => {
    const waiting = storyRules.filter((r) => r.when.event === "playback");
    expect(waiting.length).toBeGreaterThan(0);
    for (const rule of waiting) {
      const twins = storyRules.filter(
        (r) => r.when.event !== "playback" && effect(r.do) === effect(rule.do),
      );
      expect(twins.length, rule.id).toBeGreaterThan(0);
    }
  });

  test("a supervisor line sent by playback is also sent by reading a transcript", () => {
    for (const d of chatDeliveries.filter((x) => x.playback)) {
      expect(d.onOpen, d.evidenceId).toBeTruthy();
      // The recording itself (its transcript shows in Waveline) ...
      expect(d.onOpen).toContain(d.playback!.file);
      // ... and at least one plain document.
      expect(d.onOpen!.some(isText), d.evidenceId).toBe(true);
    }
  });

  test("a video whose end moves the story on can be skipped to its end", () => {
    for (const rule of storyRules.filter((r) => r.when.event === "playback")) {
      const ids = [rule.when.id ?? []].flat();
      for (const id of ids)
        if (contentById[id]?.kind === "video")
          expect(videoProfile(contentById[id])?.skippable, id).toBe(true);
    }
  });

  test("tasks that count recordings also count their transcripts", () => {
    const groupsOf = (c: Counter): string[][] =>
      "openedAny" in c
        ? c.openedAny.map((g) => [...g])
        : "opened" in c
          ? c.opened.map((id) => [id])
          : "seen" in c
            ? c.seen.map((id) => [id])
            : [];
    // A desktop puzzle's hook task is met by opening its file, and a
    // recording opened in Waveline shows its transcript: that is reading.
    const metByOpening = new Set(
      desktopPuzzles.flatMap((p) => ("opened" in p.met ? [p.met.opened] : [])),
    );
    let recordingTasks = 0;
    for (let chapter = 0; chapter <= 7; chapter++)
      for (const task of chapterTasks(chapter))
        for (const group of groupsOf(task.counter.of))
          if (group.some(isMedia) && !group.every((id) => metByOpening.has(id))) {
            recordingTasks++;
            expect(group.some(isText), `${task.id}: ${group[0]}`).toBe(true);
          }
    // The two episode reviews: eight episodes in all.
    expect(recordingTasks).toBe(8);
  });

  test("every episode can be reviewed from its script", () => {
    for (let n = 1; n <= 8; n++)
      expect(
        episodeMaterial(n).filter(isText).length,
        `episode ${n}`,
      ).toBeGreaterThan(0);
  });

  test("must-do items never wait for playback", () => {
    const uses = (c: Condition): string[] =>
      "all" in c
        ? c.all.flatMap(uses)
        : "any" in c
          ? c.any.flatMap(uses)
          : "not" in c
            ? uses(c.not)
            : Object.keys(c);
    for (let chapter = 0; chapter <= 7; chapter++)
      for (const item of mustDoFor(chapter)) {
        for (const key of uses(item.done))
          expect(["said", "opened", "flag", "solved"], item.id).toContain(key);
        if (item.line) {
          const d = chatDeliveries.find((x) => x.evidenceId === item.line)!;
          expect(
            !!(d.inBeat || d.reply || d.onOpen?.some(isText)),
            item.id,
          ).toBe(true);
        }
      }
  });

  test("recordings a deduction accepts are pinned from their list rows, never played", () => {
    const recordingCards = deductions.flatMap((d) =>
      d.slots.flatMap((s) =>
        s.type === "card" ? acceptedCards(s).filter(isMedia) : [],
      ),
    );
    expect(recordingCards.length).toBeGreaterThan(0);
    for (const id of recordingCards) {
      useGame.setState({ ...initialData(), started: true, chapter: 7 });
      expect(state().pin(id), id).toBe(true);
    }
  });
});

describe("the whole game, reading only", () => {
  /** Open a file: its text, its transcript or its record is on screen. */
  const read = (id: string) => state().openEvidence(id);
  const tasksDone = (chapter: number) => meets({ tasksDone: chapter }, state());
  /** Read every card a page needs, pin it and solve the page. */
  function solveChapter(chapter: number) {
    // The chapter's desktop puzzle needs no sound either.
    playDesktopPuzzles(chapter);
    for (const d of deductions.filter((x) => x.chapter === chapter)) {
      const answers = d.slots.map((slot) => {
        if (slot.type !== "card") return slot.answer;
        const already = acceptedCards(slot).find((c) =>
          state().evidence.includes(c),
        );
        if (already) return already;
        const bubble = state().chatLog.findIndex(
          (m) => m.evidenceId === slot.answer,
        );
        if (bubble >= 0) expect(state().pin(chatPinId(bubble))).toBe(true);
        else {
          read(slot.answer);
          expect(state().pin(slot.answer), slot.answer).toBe(true);
        }
        return slot.answer;
      });
      expect(state().solve(d.id, answers), d.id).toBe(true);
    }
  }
  /** Nothing was played: no position was ever reported. */
  const nothingPlayed = () => expect(reports).toEqual([]);
  let beforeFinale: GameData;

  beforeAll(() => {
    reports.length = 0;
    useGame.setState({ ...initialData() });
    state().newGame();
  });

  test("Chapter 0: the queue, then on", () => {
    state().fire({ type: "appOpened", id: "Case File" });
    state().useTool("Catalog", "Desktop");
    state().closeAccount("Streamly");
    content
      .filter((i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId)
      .slice(0, 5)
      .forEach((p) => state().tag(p.id, "Keep for Family", "Snapshots"));
    expect(tasksDone(0)).toBe(true);
    tick(1);
    expect(state().chapter).toBe(1);
    nothingPlayed();
  });

  test("Chapter 1: tasks and pages", () => {
    photographIds
      .filter((id) => contentById[id].chapter <= 1)
      .slice(0, 10)
      .forEach(read);
    for (const name of ["Tunebox", "CorePDX Gym", "Cloudnest Storage"])
      state().closeAccount(name);
    state().useTool("Lockbox", "unlocked");
    state().restore(
      deletedBatch.map((f) => f.id),
      true,
    );
    bankStatementIds.slice(0, 3).forEach((id) => state().tag(id, "Financial"));
    meetDesktopPuzzles(1);
    expect(tasksDone(1)).toBe(true);
    solveChapter(1);
    expect(state().chapter).toBe(2);
    nothingPlayed();
  });

  test("Chapter 2: episodes reviewed from their scripts; the supervisor line comes from reading", () => {
    for (let n = 1; n <= 4; n++) read("script" + n);
    // No recording was even opened.
    for (let n = 1; n <= 4; n++)
      expect(state().openedFiles["episode" + n]).toBeUndefined();
    for (const thread of relayThreads) state().tag(thread, "Personal", "Relay");
    meetDesktopPuzzles(2);
    expect(tasksDone(2)).toBe(true);
    const line = mustDoFor(2).find((m) => m.line)!.line!;
    const delay = chatDeliveries.find((d) => d.evidenceId === line)!.delay ?? 0;
    tick(delay);
    expect(state().chatLog.some((m) => m.evidenceId === line)).toBe(true);
    solveChapter(2);
    expect(state().chapter).toBe(3);
    nothingPlayed();
  });

  test("Chapter 3: tasks and pages", () => {
    state().fire({ type: "appOpened", id: "Processes" });
    hearthDevices.forEach((d) => read(hearthDeviceKey(d)));
    meetDesktopPuzzles(3);
    expect(tasksDone(3)).toBe(true);
    solveChapter(3);
    expect(state().chapter).toBe(4);
    nothingPlayed();
  });

  test("Chapter 4: tasks and pages", () => {
    state().useTool("Show Hidden", "on");
    portElleryAlbumIds.forEach(read);
    meetDesktopPuzzles(4);
    expect(tasksDone(4)).toBe(true);
    solveChapter(4);
    expect(state().chapter).toBe(5);
    nothingPlayed();
  });

  test("Chapter 5: the remaining episodes reviewed from their scripts", () => {
    for (let n = 5; n <= 8; n++) read("script" + n);
    for (let n = 5; n <= 8; n++)
      expect(state().openedFiles["episode" + n]).toBeUndefined();
    state().submitReport("devan");
    meetDesktopPuzzles(5);
    expect(tasksDone(5)).toBe(true);
    solveChapter(5);
    expect(state().chapter).toBe(6);
    nothingPlayed();
  });

  test("Chapter 6: tasks and pages", () => {
    read("E_PRIYA_NOTES");
    expect(state().choose("ch6.lockdown", "understood")).toBe(true);
    catalogFolders.forEach((f) => state().flag(catalogFlag(f)));
    expect(tasksDone(6)).toBe(true);
    solveChapter(6);
    expect(state().chapter).toBe(7);
    nothingPlayed();
    beforeFinale = pickData(state());
  });

  test("Chapter 7: the video is read, then skipped to its end; the wipe starts and the run ends", () => {
    tick(20);
    state().mount();
    expect(state().mounted).toBe(true);
    read(HI_VIDEO_ID);
    expect(state().wipeSeconds).toBeNull();
    // Reel's "Finish video": the player jumps to the end; nothing plays.
    state().playback(HI_VIDEO_ID, HI_VIDEO_SECONDS);
    expect(reports).toEqual([{ id: HI_VIDEO_ID, seconds: HI_VIDEO_SECONDS }]);
    expect(state().wipeSeconds).not.toBeNull();
    read("testimony");
    expect(state().finish("owen", true)).toBe(true);
    expect(state().ending).toBe("C");
  });

  test("Chapter 7 without touching the video: the wipe starts on its own", () => {
    reports.length = 0;
    useGame.setState({ ...beforeFinale, started: true });
    tick(20);
    state().mount();
    tick(WIPE_AFTER_MOUNT_SECONDS);
    expect(state().wipeSeconds).not.toBeNull();
    expect(state().finish("handover")).toBe(true);
    expect(state().ending).toBe("A");
    nothingPlayed();
  });
});
