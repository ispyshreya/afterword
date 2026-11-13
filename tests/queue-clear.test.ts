// The queue-clear nudge (owner decision D10): when Marcus's work queue
// empties in Chapters 1-6 while a Notebook page is still open, he says so in
// the chat (once per chapter, through the chat pacer), and the Notebook
// answers in the player's hand. It adds chat lines only: required lines, the
// load-time repair and the deduction gates are untouched, and older saves
// load without anything put into chapters they have already passed.
// Ids only; no story prose lives in this file.
import {
  watchApps,
  watchBeat,
  WATCH_SECONDS,
} from "../src/content/chapters/ch3";
import type { Rule } from "../src/content/rules";
import { chapterStings } from "../src/content/chapterStings";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import { beatById, beats, lineText } from "../src/content/chat";
import {
  chapterTasks,
  mustDoFor,
  QUEUE_CLEAR_CHAPTERS,
  QUEUE_CLEAR_NOTE,
  queueClearBeat,
  storyRules,
} from "../src/content/chapters";
import { acceptedCards, deductions } from "../src/content/deductions";
import { evidenceById } from "../src/content/evidence";
import { chatDeliveries, chatPinId } from "../src/content/pins";
import {
  ChatMessage,
  GameData,
  initialData,
  pickData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { queueClearNote } from "../src/engine/state/progression";
import { CLIMAX_LINES, WIPE_WATCH_SECONDS } from "../src/content/chapters/ch7";
import {
  onChatDelivered,
  startChatPacer,
} from "../src/engine/systems/chatPacer";
import { unreadCount } from "../src/engine/os/Notifications";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";
import pinsFixture from "./fixtures/checkpoint-pins.json";
import chatFixture from "./fixtures/checkpoint-chat.json";

const state = () => useGame.getState();
const tick = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
const lineOf = (chapter: number) =>
  lineText(beatById[queueClearBeat(chapter)].lines[0]);
const isQueueLine = (m: ChatMessage) =>
  m.who === "Marcus" && QUEUE_CLEAR_CHAPTERS.some((c) => lineOf(c) === m.text);
const queueLines = () => state().chatLog.filter(isQueueLine);
function startAt(chapter: number) {
  useGame.setState({
    ...initialData(),
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
/** Marcus's queue for `chapter` done (a page is still open). */
const clearQueue = (chapter: number) =>
  useGame.setState({
    objectivesDone: chapterTasks(chapter).map((t) => t.id),
    toastText: "",
  });
const notebook = () => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(createElement(QuestionsTab));
};
beforeEach(() => useGame.setState({ ...initialData(), started: true }));

describe("the supervisor says the queue is clear, once per chapter", () => {
  test("every chapter from 1 to 6 has one plain line for it, and a rule that sends it", () => {
    for (const c of QUEUE_CLEAR_CHAPTERS) {
      const beat = beatById[queueClearBeat(c)];
      expect(beat, `chapter ${c}`).toBeTruthy();
      expect(beat.lines).toHaveLength(1);
      expect(typeof beat.lines[0], `chapter ${c}`).toBe("string");
      expect(beat.choices ?? []).toHaveLength(0);
      const rule = storyRules.find((r) => r.id === `ch${c}.queueClear`)!;
      expect(rule.once).toBe(true);
      expect(rule.do).toEqual([{ chat: queueClearBeat(c) }]);
    }
    expect(QUEUE_CLEAR_CHAPTERS).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("it is said in the supervisor's voice for that chapter", () => {
    for (const c of QUEUE_CLEAR_CHAPTERS) {
      const text = lineOf(c);
      // Lowercase and cheerful until the console is locked down; then
      // capitals and full stops, no emoticons.
      if (c < 6) expect(text[0], `chapter ${c}`).toBe(text[0].toLowerCase());
      else {
        expect(text[0]).toBe(text[0].toUpperCase());
        expect(text).not.toMatch(/:\)|lol/);
      }
      if (c <= 4) expect(text, `chapter ${c}`).toContain(":)");
      if (c === 5) expect(text).not.toMatch(/lol/);
    }
  });

  test("an empty queue with an open page sends it once, with no system toast, and the Notebook answers", () => {
    for (const c of QUEUE_CLEAR_CHAPTERS) {
      startAt(c);
      tick(1);
      expect(queueLines(), `chapter ${c} before`).toHaveLength(0);
      expect(queueClearNote(state())).toBeNull();
      expect(notebook()).not.toContain("data-queue-note");
      clearQueue(c);
      tick(1);
      const said = queueLines();
      expect(said, `chapter ${c}`).toHaveLength(1);
      expect(said[0].text).toBe(lineOf(c));
      expect(said[0].chapter).toBe(c);
      expect(said[0].evidenceId).toBeUndefined();
      expect(state().toastText, `chapter ${c} toast`).toBe("");
      expect(queueClearNote(state())).toBe(QUEUE_CLEAR_NOTE);
      const html = notebook();
      expect(html).toContain('class="handwriting held-note" data-queue-note');
      expect(html).toContain(
        QUEUE_CLEAR_NOTE.replace(/’/g, "&#x27;").slice(0, 12),
      );
      tick(120);
      expect(queueLines(), `chapter ${c} again`).toHaveLength(1);
    }
  });

  test("nothing is said while the queue still has work, or once every page is solved", () => {
    startAt(2);
    tick(600);
    expect(queueLines()).toHaveLength(0);
    startAt(2);
    useGame.setState({
      deductionsSolved: [
        ...state().deductionsSolved,
        ...deductions.filter((d) => d.chapter === 2).map((d) => d.id),
      ],
    });
    clearQueue(2);
    tick(5);
    expect(queueLines()).toHaveLength(0);
  });

  test("the Notebook line goes once the chapter's pages are all solved", () => {
    startAt(3);
    clearQueue(3);
    tick(1);
    expect(queueClearNote(state())).toBe(QUEUE_CLEAR_NOTE);
    const solvedAll = {
      ...state(),
      deductionsSolved: [
        ...state().deductionsSolved,
        ...deductions.filter((d) => d.chapter === 3).map((d) => d.id),
      ],
    };
    expect(queueClearNote(solvedAll)).toBeNull();
    // In another chapter the earlier line no longer counts.
    expect(queueClearNote({ ...state(), chapter: 4 })).toBeNull();
  });

  test("a run whose nudge already fired in this chapter (as a toast) is not nudged again", () => {
    startAt(4);
    useGame.setState({ firedRules: [...state().firedRules, "ch4.queueClear"] });
    clearQueue(4);
    tick(5);
    expect(queueLines()).toHaveLength(0);
    expect(queueClearNote(state())).toBeNull();
  });
});

describe("it goes through the normal chat delivery", () => {
  let stop: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    stop = startChatPacer();
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  test("the pacer delivers it after the typing indicator, and a closed chat counts it unread", () => {
    startAt(1);
    vi.advanceTimersByTime(60000);
    const delivered: number[] = [];
    const off = onChatDelivered((i) => delivered.push(i));
    const seen = state().chatLog.length;
    useGame.setState({ chatSeen: seen });
    clearQueue(1);
    tick(1);
    const index = state().chatLog.findIndex(isQueueLine);
    expect(index).toBe(seen);
    expect(delivered).not.toContain(index);
    vi.advanceTimersByTime(4000);
    off();
    expect(delivered).toContain(index);
    // The chat is closed: the line is unread (taskbar, tray and toast).
    expect(unreadCount(state().chatLog, state().chatSeen, index + 1)).toBe(1);
  });
});

describe("it can't be used as a card", () => {
  test("its bubble pins as a plain chat card that no blank accepts", () => {
    for (const c of QUEUE_CLEAR_CHAPTERS) {
      startAt(c);
      clearQueue(c);
      tick(1);
      const index = state().chatLog.findIndex(isQueueLine);
      const id = chatPinId(index);
      expect(state().pin(id)).toBe(true);
      expect(state().evidence).toContain(id);
      for (const d of deductions)
        for (const slot of d.slots)
          if (slot.type === "card")
            expect(acceptedCards(slot), `${d.id}`).not.toContain(id);
      // Placed in every card blank of the chapter's first page, it is refused.
      const page = deductions.find((d) => d.chapter === c)!;
      const answers = page.slots.map((s) =>
        s.type === "card" ? id : s.answer,
      );
      expect(state().solve(page.id, answers)).toBe(false);
    }
  });
});

describe("additions only", () => {
  const digest = (v: unknown) =>
    createHash("sha256").update(JSON.stringify(v)).digest("hex");
  const added = (id: string) =>
    /^ch[1-6]\.queueClear$/.test(id) ||
    // Round 15 helper 8: the watched desktop from Chapter 4 on.
    /^stealth\./.test(id) ||
    /^ch[5-7]\.caught(Wipe)?\d$/.test(id) ||
    round15.has(id);
  /**
   * Round 15 desktop puzzles: their own beats, rules and must-do items. The
   * one earlier rule they touch (the smart-home log's reaction) now starts
   * the watched state where it blinked the light; it is compared in its
   * earlier shape and the change is checked on its own.
   */
  const round15 = new Set([
    ...watchApps.map(watchBeat),
    "ch3.watchNoticed",
    "ch3.watchNote",
    "ch2.misnamed",
    "ch2.misnamedSeen",
    "ch2.misnamedRenamed",
    "ch5.timedNote",
    "ch5.timedNoteSeen",
    "ch5.timedNoteOpened",
    // Round 15 helper 5: the Chapter 1 account reset and the Chapter 3
    // flipped memo (beat and must-do ids share the puzzle id).
    "ch1.accountReset",
    "ch1.resetSeen",
    "ch1.resetDone",
    "ch3.backmask",
    "ch3.backmaskArrives",
    "ch3.backmaskSeen",
    "ch3.backmaskSet",
    // Round 15 helper 6: the Chapter 4 photo adjust and timeline puzzles.
    "ch4.darkPhoto",
    "ch4.darkPhotoArrives",
    "ch4.darkPhotoSeen",
    "ch4.darkPhotoRead",
    "ch4.nightString",
    "ch4.nightStripSeen",
    "ch4.nightInOrder",
    // Round 15 helper 7: the Chapter 5 previous-versions puzzle and the
    // Chapter 6 ghost cursor set piece.
    "ch5.previousVersions",
    "ch5.contacts",
    "ch5.contactsArrive",
    "ch5.contactsSeen",
    "ch5.contactsDraft",
    "ch6.ghost",
    "ch6.ghostCursor",
    "ch6.ghostGone",
    // Round 15 helper 8: Wren's note about the light.
    "ch4.darkNoteArrives",
    // Chapter ending beats (round 15, O2): their lines and rules.
    ...Object.keys(chapterStings).flatMap((c) => [
      `ch${c}.sting`,
    ]),
    // The wipe's climax lines (round 15, E1): their beats and rules.
    ...CLIMAX_LINES.flatMap((l) => [l.beat, `${l.beat}.line`]),
  ]);
  // The wipe's start (round 15, 15-3b) also starts the watched state for
  // the climax's first stage; compared without it, checked on its own.
  const earlierShape = (r: Rule): Rule =>
    r.id === "ch3.unlockSeen"
      ? {
          ...r,
          do: [
            { setFlag: "saw_unlock" },
            { ledBlink: 1 },
            { chat: "ch3.unlockReact" },
          ],
        }
      : r.id === "ch7.wipeStarted"
        ? { ...r, do: r.do.filter((a) => !("watch" in a)) }
        : r;
  test("the wipe's start now also starts the watched state", () => {
    const r = storyRules.find((x) => x.id === "ch7.wipeStarted")!;
    expect(r.do.filter((a) => "watch" in a)).toEqual([
      { watch: WIPE_WATCH_SECONDS },
    ]);
  });
  test("the smart-home reaction now starts the watched state", () => {
    const r = storyRules.find((x) => x.id === "ch3.unlockSeen")!;
    expect(r.do).toEqual([
      { watch: WATCH_SECONDS },
      { chat: "ch3.unlockReact" },
      { setFlag: "saw_unlock" },
    ]);
  });

  test("every earlier chat beat and rule is unchanged", () => {
    // Digests of the chat scripts and story rules as they were before the
    // nudge became a chat line (session 14f), leaving out the new beats.
    // The drawer's `reminder` is presentation only (Round 15 reply drawer).
    // The standing small-talk offer windows were removed (replies never expire).
    const earlierBeat = ({ reminder: _reminder, ...b }: (typeof beats)[number]) => b;
    expect(digest(beats.filter((b) => !added(b.id)).map(earlierBeat))).toBe(
      "80b89463ddb52ccfa720ed4bdddeafaa052813bd9bda0787233da6c5c9d47c9a",
    );
    expect(
      digest(storyRules.filter((r) => !added(r.id)).map(earlierShape)),
    ).toBe(
      "710deab63c745f0930e6294d5e57f9cfd237e81f53f796313f43bce306dd9086",
    );
    expect(
      beats.filter((b) => /^ch[1-6]\.queueClear$/.test(b.id)),
    ).toHaveLength(6);
  });

  test("required lines and the must-do lists are unchanged", () => {
    expect(
      digest({
        chatDeliveries,
        mustDo: [0, 1, 2, 3, 4, 5, 6, 7].map((c) =>
          mustDoFor(c).filter((m) => !round15.has(m.id)),
        ),
      }),
    ).toBe("5c8fe6d7b5c6dbde7ba105976b0a595a3235b7f82df3f5f0aa72fcf67c9d7b82");
    for (const b of beats.filter((x) => /^ch[1-6]\.queueClear$/.test(x.id)))
      for (const line of b.lines)
        expect(typeof line === "object" && "evidence" in line).toBe(false);
  });

  test("Chapter Select's replayed history has no such line", () => {
    for (let c = 0; c <= 7; c++)
      expect(
        chapterStartState(c, initialData()).chatLog.filter(isQueueLine),
        `chapter ${c}`,
      ).toHaveLength(0);
  });
});

describe("older saves", () => {
  type Fixture = {
    chapter: number;
    playtimeSeconds: number;
    chat: (number | string)[][];
    openedFiles: Record<string, number>;
  };
  /** A save from the id-only fixture of the owner's checkpoint. */
  function fixtureSave(): GameData {
    const f = chatFixture as Fixture;
    return {
      ...initialData(),
      ...chapterStartState(f.chapter, initialData()),
      chapter: f.chapter,
      playtimeSeconds: f.playtimeSeconds,
      chatLog: f.chat.map(([chapter, at, who, evidenceId], i) => ({
        who: who as "Marcus" | "You",
        text: evidenceId
          ? evidenceById[evidenceId as string].body
          : `line ${i}`,
        chapter: chapter as number,
        at: at as number,
        ...(evidenceId ? { evidenceId: evidenceId as string } : {}),
      })),
      chatChoices: [],
      openedFiles: f.openedFiles,
      evidence: pinsFixture.evidence,
      deductionsSolved: pinsFixture.deductionsSolved,
      pinCards: {},
      pendingChats: [],
      run: "main",
      started: true,
    };
  }
  /** Load, play on for ten minutes with the queue done, and check history. */
  function loadAndPlay(save: unknown) {
    useGame.setState({ ...initialData() });
    expect(state().load(save)).toBe(true);
    useGame.setState({ started: true });
    const chapter = state().chapter;
    const loaded = state().chatLog.map((m) => ({ ...m }));
    expect(loaded.filter(isQueueLine)).toHaveLength(0);
    clearQueue(chapter);
    tick(600);
    const after = state().chatLog;
    // History is kept as loaded; anything new is appended in this chapter.
    expect(after.slice(0, loaded.length)).toEqual(loaded);
    for (const m of after.slice(loaded.length)) expect(m.chapter).toBe(chapter);
    expect(
      after.filter((m) => isQueueLine(m) && m.chapter < chapter),
    ).toHaveLength(0);
    return { chapter, after };
  }

  test("a checkpoint past several chapters gets nothing in its past chapters", () => {
    const { chapter, after } = loadAndPlay({
      state: pickData(fixtureSave()),
      version: 1,
    });
    expect(chapter).toBe(5);
    expect(after.filter(isQueueLine)).toHaveLength(1);
  });

  // The owner's own files, when a local read-only copy is present. They are
  // copied to a temporary folder first and read from there.
  const backup = join(
    __dirname,
    "..",
    ".scratch",
    "owner-save-backup-2026-11-09",
  );
  const temp = existsSync(backup)
    ? mkdtempSync(join(tmpdir(), "aw-save-"))
    : "";
  afterAll(() => {
    if (temp) rmSync(temp, { recursive: true, force: true });
  });
  const ownerFile = (name: string) => {
    copyFileSync(join(backup, name), join(temp, name));
    return JSON.parse(readFileSync(join(temp, name), "utf8"));
  };
  test.runIf(existsSync(backup))(
    "the owner's checkpoint and autosave load with no line put into past chapters",
    () => {
      const checkpoint = ownerFile("chapter5.json");
      useGame.setState({ ...initialData() });
      expect(state().load(checkpoint)).toBe(true);
      expect(state().chatLog.filter(isQueueLine)).toHaveLength(0);
      loadAndPlay(ownerFile("chapter5.json"));
      const autosave = ownerFile("autosave.json");
      useGame.setState({ ...initialData() });
      expect(state().load(autosave)).toBe(true);
      expect(state().chapter).toBe(0);
      expect(state().chatLog.filter(isQueueLine)).toHaveLength(0);
    },
  );
});
