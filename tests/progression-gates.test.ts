// Strict chapter gating: each chapter's hidden must-do list, chapters held
// until it is done, the Notebook's pointer lines, and older saves repaired on
// load. Ids only; no story prose lives in this file.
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
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { content, contentById } from "../src/content";
import { mustDoFor } from "../src/content/chapters";
import { beats, choiceKey } from "../src/content/chat";
import { acceptedCards, deductions } from "../src/content/deductions";
import { evidenceById } from "../src/content/evidence";
import { chatDeliveries, chatPinId } from "../src/content/pins";
import {
  CHAPTER_HELD_TOAST,
  Condition,
  meets,
  MustDo,
} from "../src/content/rules";
import {
  appItems,
  browsableApps,
  flagSources,
  PlayerView,
  viewOf,
} from "../src/content/visibility";
import {
  ChatMessage,
  GameData,
  initialData,
  pickData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import {
  chapterHeld,
  heldNotes,
  repairMissingLines,
} from "../src/engine/state/progression";
import { toolsForChapter } from "../src/engine/systems/tools";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";
import pinsFixture from "./fixtures/checkpoint-pins.json";
import chatFixture from "./fixtures/checkpoint-chat.json";

const state = () => useGame.getState();
const tick = (n: number) => {
  for (let i = 0; i < n; i++) state().tick();
};
const said = (id: string) => state().chatLog.some((m) => m.evidenceId === id);
beforeEach(() => useGame.setState({ ...initialData() }));

const chaptersWithPages = [...new Set(deductions.map((d) => d.chapter))];
const allMustDo = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((c) =>
  mustDoFor(c).map((item) => ({ chapter: c, item })),
);
const requiredLines = allMustDo.filter((x) => x.item.line);
const timedLines = requiredLines.filter(
  (x) => !chatDeliveries.find((d) => d.evidenceId === x.item.line)!.reply,
);
const askedLines = requiredLines.filter(
  (x) => !!chatDeliveries.find((d) => d.evidenceId === x.item.line)!.reply,
);
const deliveryOf = (line: string) =>
  chatDeliveries.find((d) => d.evidenceId === line)!;
/** The one-time question that a line answers. */
function questionOf(line: string) {
  for (const beat of beats)
    for (const choice of beat.choices ?? [])
      if (
        (choice.reply ?? []).some(
          (l) =>
            typeof l === "object" && "evidence" in l && l.evidence === line,
        )
      )
        return { beat, choice };
  return null;
}

/** Pin every card of a page and solve it through the store. */
function solvePage(id: string) {
  const d = deductions.find((x) => x.id === id)!;
  const answers = d.slots.map((slot) => {
    if (slot.type !== "card") return slot.answer;
    const pinned = acceptedCards(slot).find((c) =>
      state().evidence.includes(c),
    );
    if (pinned) return pinned;
    const bubble = state().chatLog.findIndex(
      (m) => m.evidenceId === slot.answer,
    );
    expect(state().pin(bubble >= 0 ? chatPinId(bubble) : slot.answer)).toBe(
      true,
    );
    return slot.answer;
  });
  expect(state().solve(id, answers), id).toBe(true);
}
const solveChapter = (c: number) =>
  deductions.filter((d) => d.chapter === c).forEach((d) => solvePage(d.id));

/** A started run at the start of `chapter`, as Chapter Select builds it. */
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}

describe("each chapter's must-do list", () => {
  test("required lines exist and every chapter with lines is covered", () => {
    expect(requiredLines.length).toBeGreaterThan(0);
    expect(timedLines.length).toBeGreaterThan(0);
    expect(askedLines.length).toBeGreaterThan(0);
    for (const { item } of requiredLines) {
      expect(evidenceById[item.line!], item.id).toBeTruthy();
      expect(item.done).toEqual({ said: item.line });
    }
    // Every chat line that a deduction takes as a card is on some list.
    const cardLines = deductions.flatMap((d) =>
      d.slots.flatMap((s) =>
        s.type === "card"
          ? acceptedCards(s).filter((id) =>
              chatDeliveries.some((x) => x.evidenceId === id),
            )
          : [],
      ),
    );
    for (const id of cardLines)
      expect(
        requiredLines.some((x) => x.item.line === id),
        id,
      ).toBe(true);
  });

  test("items use only conditions Chapter Select can replay", () => {
    const replayable = (c: Condition): boolean =>
      "said" in c ||
      "opened" in c ||
      "flag" in c ||
      "solved" in c ||
      ("any" in c && c.any.length > 0 && c.any.every(replayable));
    for (const { item } of allMustDo)
      expect(replayable(item.done), item.id).toBe(true);
  });

  test("notes point at an app in the player's voice, never at a file", () => {
    const apps = [...browsableApps, "chat", "Chat"];
    const ids = new Set(content.map((i) => i.id));
    for (const { item } of allMustDo) {
      expect(
        apps.some((a) => item.note.includes(a)),
        item.id,
      ).toBe(true);
      expect(item.note).toMatch(/\bI\b/);
      expect(item.note).not.toMatch(/\.[a-z0-9]{2,4}\b/i);
      for (const word of item.note.split(/[^\w]+/))
        expect(ids.has(word), `${item.id} names ${word}`).toBe(false);
    }
  });

  test("a required line is triggered by something done in its own chapter", () => {
    for (const { chapter, item } of requiredLines) {
      const d = deliveryOf(item.line!);
      expect(d.fromChapter, item.id).toBe(chapter);
      const view = viewAt(chapter, solvedBefore(chapter), false);
      if (d.reply) {
        // Asked from the chat: the question is offered in that chapter.
        const q = questionOf(item.line!)!;
        expect(q, item.id).toBeTruthy();
        const s = { ...chapterStartState(chapter, initialData()) };
        expect(
          meets(q.beat.offer ?? { chapter: 0 }, s) && meets(q.choice.offer, s),
          item.id,
        ).toBe(true);
      } else {
        const files = [
          ...(d.onOpen ?? []),
          ...(d.playback ? [d.playback.file] : []),
        ];
        expect(files.length, item.id).toBeGreaterThan(0);
        for (const file of files)
          expect(contentById[file], `${item.id} ${file}`).toBeTruthy();
        expect(
          files.some((f) => visibleAnywhere(f, view)),
          item.id,
        ).toBe(true);
      }
    }
  });

  test("Chapter Select's replayed runs have every earlier list done", () => {
    for (let c = 1; c <= 7; c++) {
      const s = chapterStartState(c, initialData());
      for (let k = 0; k < c; k++)
        for (const item of mustDoFor(k))
          expect(meets(item.done, s), `${item.id} at ${c}`).toBe(true);
    }
  });
});

describe("a chapter cannot end while something on its list is missing", () => {
  const timed = timedLines[0];
  const line = timed.item.line!;
  const d = deliveryOf(line);
  /** The timed line's chapter with every page solved and nothing opened. */
  function held() {
    startAt(timed.chapter);
    solveChapter(timed.chapter);
    expect(state().chapter).toBe(timed.chapter);
    expect(said(line)).toBe(false);
  }

  test("solving the last page holds the chapter and the Notebook says where to look", () => {
    held();
    expect(chapterHeld(state())).toBe(true);
    expect(state().toastText).toBe(CHAPTER_HELD_TOAST);
    expect(heldNotes(state())).toEqual([timed.item.note]);
    tick(600);
    expect(state().chapter).toBe(timed.chapter);
    Object.assign(useGame.getInitialState(), useGame.getState());
    const html = renderToStaticMarkup(createElement(QuestionsTab));
    expect(html).toContain("data-held-note");
    expect(html).toContain(timed.item.note.replace(/’/g, "&#x27;").slice(0, 8));
  });

  (d.onOpen ?? []).forEach((file, n) =>
    test(`opening trigger file #${n + 1} sends the line, then the chapter ends by itself`, () => {
      held();
      state().openEvidence(file);
      // On its way: no pointer line while it is coming.
      expect(heldNotes(state())).toEqual([]);
      tick((d.delay ?? 0) - 1);
      expect(state().chapter).toBe(timed.chapter);
      tick(1);
      expect(said(line)).toBe(true);
      expect(state().chapter).toBe(timed.chapter + 1);
      const m = state().chatLog.find((x) => x.evidenceId === line)!;
      expect(m.chapter).toBe(timed.chapter);
    }),
  );

  test("listening past the mark sends the line at once", () => {
    held();
    state().playback(d.playback!.file, d.playback!.at);
    expect(said(line)).toBe(true);
    tick(1);
    expect(state().chapter).toBe(timed.chapter + 1);
  });

  test("the line comes in any order: before the last page, or opened twice", () => {
    startAt(timed.chapter);
    state().openEvidence(d.onOpen![0]);
    state().openEvidence(d.onOpen![d.onOpen!.length - 1]);
    tick(d.delay ?? 0);
    expect(said(line)).toBe(true);
    solveChapter(timed.chapter);
    expect(state().chapter).toBe(timed.chapter + 1);
    expect(state().chatLog.filter((m) => m.evidenceId === line)).toHaveLength(
      1,
    );
  });

  test("opening its files before the chapter starts sends nothing early", () => {
    startAt(timed.chapter - 1);
    for (const file of d.onOpen!) state().openEvidence(file);
    tick((d.delay ?? 0) + 2);
    expect(said(line)).toBe(false);
    expect(state().pendingChats).toHaveLength(0);
  });

  test("the prologue waits for its asked line the same way", () => {
    const asked = askedLines[0];
    const q = questionOf(asked.item.line!)!;
    state().newGame();
    for (const f of ["consoleOpened", "desktopCataloged"]) state().flag(f);
    state().closeAccount("Streamly");
    content
      .filter((i) => i.app === "Snapshots" && i.chapter === 0 && !i.evidenceId)
      .slice(0, 5)
      .forEach((p) => state().tag(p.id, "Keep for Family"));
    tick(3);
    expect(state().chapter).toBe(asked.chapter);
    expect(state().toastText).toBe(CHAPTER_HELD_TOAST);
    expect(heldNotes(state())).toEqual([asked.item.note]);
    expect(state().choose(q.beat.id, q.choice.id)).toBe(true);
    tick(1);
    expect(state().chapter).toBe(asked.chapter + 1);
  });
});

// --- G2: nothing a later chapter needs can be missed earlier ---------------

function solvedBefore(chapter: number, upTo?: string) {
  const out: string[] = [];
  for (const d of deductions) {
    if (d.chapter > chapter || d.id === upTo) break;
    out.push(d.id);
  }
  return out;
}
/** The player's view inside one chapter only, with flags settable there. */
function viewAt(chapter: number, solved: string[], lockdown: boolean) {
  let flags: string[] = [];
  const make = (): PlayerView =>
    viewOf({
      chapter,
      flags,
      toolsUnlocked: toolsForChapter(chapter, solved),
      deductionsSolved: solved,
      lockdownAt: lockdown ? 0 : null,
      playtimeSeconds: lockdown ? 100000 : 0,
      mounted: false,
      wipeSeconds: null,
    });
  for (let changed = true; changed; ) {
    changed = false;
    for (const [flag, source] of Object.entries(flagSources))
      if (!flags.includes(flag) && source(make())) {
        flags = [...flags, flag];
        changed = true;
      }
  }
  return make();
}
const visibleAnywhere = (id: string, v: PlayerView) =>
  browsableApps.some((app) => appItems(app, v).some((i) => i.id === id)) ||
  (!!contentById[id] &&
    appItems(contentById[id].app, v).some((i) => i.id === id));

/**
 * Every card blank of every page, with what makes it obtainable in the
 * page's own chapter: a file the player can open there (under the full
 * lockdown too, from Chapter 6), or a chat line some must-do list at or
 * before that chapter guarantees. Nothing may rely on an optional action in
 * an earlier chapter.
 */
function missable(lists: (chapter: number) => readonly MustDo[]) {
  const guaranteed = (line: string, chapter: number) =>
    [...Array(chapter + 1).keys()].some((c) =>
      lists(c).some((m) => m.line === line),
    );
  const out: string[] = [];
  for (const d of deductions) {
    const solved = solvedBefore(d.chapter, d.id);
    for (const lockdown of d.chapter >= 6 ? [false, true] : [false]) {
      const v = viewAt(d.chapter, solved, lockdown);
      d.slots.forEach((slot, i) => {
        if (slot.type !== "card") return;
        const ok = acceptedCards(slot).some((id) =>
          chatDeliveries.some((x) => x.evidenceId === id)
            ? guaranteed(id, d.chapter)
            : visibleAnywhere(id, v),
        );
        if (!ok) out.push(`${d.id}#${i}${lockdown ? " (lockdown)" : ""}`);
      });
    }
  }
  return out;
}

describe("nothing a later chapter needs depends on an earlier optional step", () => {
  test("every card blank is obtainable in its own chapter", () => {
    expect(missable(mustDoFor)).toEqual([]);
  });

  test("the check fails if a required line is dropped from its list", () => {
    for (const { chapter, item } of requiredLines) {
      const failures = missable((c) =>
        c === chapter ? mustDoFor(c).filter((m) => m !== item) : mustDoFor(c),
      );
      const pages = deductions.filter((d) =>
        d.slots.some(
          (s) => s.type === "card" && acceptedCards(s).includes(item.line!),
        ),
      );
      expect(pages.length, item.id).toBeGreaterThan(0);
      for (const p of pages)
        expect(
          failures.some((f) => f.startsWith(p.id + "#")),
          `${item.id} ${p.id}`,
        ).toBe(true);
    }
  });

  test("chapters with pages are the ones the gate applies to", () => {
    expect(chaptersWithPages.length).toBeGreaterThan(0);
    for (const c of chaptersWithPages)
      expect(deductions.some((d) => d.chapter === c)).toBe(true);
  });
});

// --- G3: older saves past a gate get the missing lines ---------------------

type Fixture = {
  chapter: number;
  playtimeSeconds: number;
  chat: (number | string)[][];
  openedFiles: Record<string, number>;
};
/** A save built from the id-only fixtures; chat text is neutral filler. */
function fixtureSave(drop: string[] = []): GameData {
  const f = chatFixture as Fixture;
  const chatLog: ChatMessage[] = f.chat
    .map(([chapter, at, who, evidenceId], i) => ({
      who: who as "Marcus" | "You",
      text: evidenceId ? evidenceById[evidenceId as string].body : `line ${i}`,
      chapter: chapter as number,
      at: at as number,
      ...(evidenceId ? { evidenceId: evidenceId as string } : {}),
    }))
    .filter((m) => !drop.includes(m.evidenceId ?? ""));
  return {
    ...initialData(),
    ...chapterStartState(f.chapter, initialData()),
    chapter: f.chapter,
    playtimeSeconds: f.playtimeSeconds,
    chatLog,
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
const indexOfLine = (log: readonly ChatMessage[], id: string) =>
  log.findIndex((m) => m.evidenceId === id);
/** Where a line sits: the messages either side of it. */
const neighbours = (log: readonly ChatMessage[], i: number) => [
  log[i - 1] && {
    chapter: log[i - 1].chapter,
    at: log[i - 1].at,
    text: log[i - 1].text,
  },
  log[i + 1] && {
    chapter: log[i + 1].chapter,
    at: log[i + 1].at,
    text: log[i + 1].text,
  },
];
const loadSave = (data: GameData) => {
  useGame.setState({ ...initialData() });
  expect(state().load({ state: pickData(data), version: 1 })).toBe(true);
  useGame.setState({ started: true });
};

describe("older saves past a gate get the missing lines in their place", () => {
  test("the fixture is a checkpoint past every chapter with a required line", () => {
    const f = chatFixture as Fixture;
    for (const { chapter } of requiredLines)
      expect(f.chapter).toBeGreaterThan(chapter);
  });

  test("a timed line goes back where it arrived, next to the same messages", () => {
    const line = timedLines[0].item.line!;
    const full = fixtureSave();
    const original = indexOfLine(full.chatLog, line);
    expect(original).toBeGreaterThan(0);
    const around = neighbours(full.chatLog, original);
    loadSave(fixtureSave([line]));
    const log = state().chatLog;
    const restored = indexOfLine(log, line);
    expect(restored).toBeGreaterThan(0);
    expect(neighbours(log, restored)).toEqual(around);
    expect(log[restored].at).toBe(full.chatLog[original].at);
    expect(log[restored].chapter).toBe(full.chatLog[original].chapter);
    expect(log.filter((m) => m.evidenceId === line)).toHaveLength(1);
  });

  test("an asked line comes back with its question, at the end of its chapter", () => {
    const asked = askedLines[0];
    const line = asked.item.line!;
    const q = questionOf(line)!;
    const before = fixtureSave([line]);
    expect(indexOfLine(before.chatLog, line)).toBe(-1);
    const lastOfChapter = before.chatLog.filter(
      (m) => m.chapter === asked.chapter,
    ).length;
    loadSave(before);
    const log = state().chatLog;
    const i = indexOfLine(log, line);
    expect(i).toBe(lastOfChapter + 1);
    expect(log[i - 1]).toMatchObject({ who: "You", chapter: asked.chapter });
    expect(log[i + 1].chapter).toBeGreaterThan(asked.chapter);
    expect(state().chatChoices).toContain(choiceKey(q.beat, q.choice));
    for (const f of q.choice.flags) expect(state().flags).toContain(f);
  });

  test("loading again changes nothing", () => {
    loadSave(fixtureSave(requiredLines.map((x) => x.item.line!)));
    const once = pickData(state());
    loadSave(once);
    expect(state().chatLog).toEqual(once.chatLog);
    for (const { item } of requiredLines)
      expect(
        state().chatLog.filter((m) => m.evidenceId === item.line),
      ).toHaveLength(1);
  });

  test("pinned chat bubbles after an insertion move with their messages", () => {
    const save = fixtureSave(requiredLines.map((x) => x.item.line!));
    const last = save.chatLog.length - 1;
    const id = chatPinId(last);
    save.evidence = [...save.evidence, id];
    save.pinCards = {
      [id]: {
        id,
        title: "t",
        app: "Chat",
        folder: "Marcus",
        body: save.chatLog[last].text,
        date: "2026-03-23",
      },
    };
    const text = save.chatLog[last].text;
    loadSave(save);
    const moved = state().chatLog.length - 1;
    expect(state().chatLog[moved].text).toBe(text);
    expect(state().evidence).toContain(chatPinId(moved));
    expect(state().evidence).not.toContain(id);
    expect(state().pinCards[chatPinId(moved)].id).toBe(chatPinId(moved));
  });

  test("a save still inside the line's chapter is left to the chapter gate", () => {
    const timed = timedLines[0];
    startAt(timed.chapter);
    const data = pickData(state());
    expect(repairMissingLines(data).chatLog).toEqual(data.chatLog);
  });

  test("restoring on launch repairs the autosave the same way", () => {
    const merge = useGame.persist.getOptions().merge!;
    const restored = merge(
      pickData(fixtureSave(requiredLines.map((x) => x.item.line!))),
      state(),
    ) as GameData;
    for (const { item } of requiredLines)
      expect(indexOfLine(restored.chatLog, item.line!)).toBeGreaterThan(0);
  });

  test("after the repair the remaining chapters solve to the end", () => {
    loadSave(fixtureSave(requiredLines.map((x) => x.item.line!)));
    const from = state().chapter;
    for (let c = from; c <= 6; c++) {
      expect(state().chapter).toBe(c);
      solveChapter(c);
    }
    expect(state().chapter).toBe(7);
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
  const ownerCheckpoint = () => {
    copyFileSync(join(backup, "chapter5.json"), join(temp, "chapter5.json"));
    return JSON.parse(readFileSync(join(temp, "chapter5.json"), "utf8"));
  };
  test.runIf(existsSync(backup))(
    "the owner's checkpoint loads with every required line and solves to the end",
    () => {
      const save = ownerCheckpoint();
      const before: ChatMessage[] = save.state.chatLog;
      useGame.setState({ ...initialData() });
      expect(state().load(save)).toBe(true);
      useGame.setState({ started: true });
      const log = state().chatLog;
      for (const { item } of requiredLines) {
        const i = indexOfLine(log, item.line!);
        expect(i, item.id).toBeGreaterThan(0);
        const was = indexOfLine(before, item.line!);
        // Lines it already had keep their neighbours.
        if (was >= 0)
          expect(neighbours(log, i)).toEqual(neighbours(before, was));
      }
      // Its other messages are all still there, in order.
      expect(
        log
          .filter(
            (m) =>
              !requiredLines.some((x) => x.item.line === m.evidenceId) &&
              m.who === "Marcus",
          )
          .map((m) => m.text),
      ).toEqual(before.filter((m) => !m.evidenceId).map((m) => m.text));
      for (let c = state().chapter; c <= 6; c++) solveChapter(c);
      expect(state().chapter).toBe(7);
    },
  );
  test.runIf(existsSync(backup))(
    "the owner's checkpoint without a timed line gets it back in its place",
    () => {
      const line = timedLines[0].item.line!;
      const save = ownerCheckpoint();
      const full: ChatMessage[] = save.state.chatLog;
      const was = indexOfLine(full, line);
      expect(was).toBeGreaterThan(0);
      save.state.chatLog = full.filter((m) => m.evidenceId !== line);
      useGame.setState({ ...initialData() });
      expect(state().load(save)).toBe(true);
      const log = state().chatLog;
      const i = indexOfLine(log, line);
      expect(neighbours(log, i)).toEqual(neighbours(full, was));
      expect(log[i].at).toBe(full[was].at);
    },
  );
});
