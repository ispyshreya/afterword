// The Chapter 1 account-reset puzzle (content/accounts.ts, chapters/ch1.ts):
// answer matching, fair play (every answer can be read in Chapter 1), the
// solve through the store, and saves from before it existed. Ids and
// mechanics only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById } from "../src/content";
import { beatById } from "../src/content/chat";
import {
  answersQuestion,
  normalizeAnswer,
  RESET_EXPORT,
  RESET_FORM,
  RESET_TOOL,
  RESET_VALUE,
  resetAccepted,
  securityQuestions,
} from "../src/content/accounts";
import { RESET_SOLVED, resetPuzzle } from "../src/content/chapters/ch1";
import { mustDoFor, chapterTasks, gates } from "../src/content/chapters";
import { meets, objectiveDone } from "../src/content/rules";
import { appItems, viewOf } from "../src/content/visibility";
import { fsView } from "../src/content/filesystem";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { missingMustDo } from "../src/engine/state/progression";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";
import { resetAccount, typedAnswers } from "./desktop-puzzles";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
/** Marcus said the beat's first line. */
const said = (beat: string) => {
  const line = beatById[beat].lines[0];
  return state().chatLog.some(
    (m) => m.who === "Marcus" && typeof line === "string" && m.text === line,
  );
};
beforeEach(() => useGame.setState({ ...initialData() }));

describe("answers are compared loosely", () => {
  const first = (id: string) =>
    securityQuestions.find((q) => q.id === id)!.accepts[0];

  test("three questions, each with answers and sources", () => {
    expect(securityQuestions).toHaveLength(3);
    for (const q of securityQuestions) {
      expect(q.question.trim()).toMatch(/\?$/);
      expect(q.accepts.length).toBeGreaterThan(0);
      expect(q.sources.length).toBeGreaterThan(0);
      // Stored already normalized, so a typed answer can match it.
      for (const a of q.accepts) expect(normalizeAnswer(a)).toBe(a);
    }
  });

  test("case, spacing, punctuation and a leading article do not matter", () => {
    for (const q of securityQuestions) {
      const a = first(q.id);
      const spaced = a.replace(/(.)(?=.)/, "$1 ");
      for (const typed of [
        a,
        a.toUpperCase(),
        `  ${a}  `,
        `${a}.`,
        `${a}!`,
        `"${a}"`,
        `the ${a}`,
        `The ${a.toUpperCase()}`,
        spaced,
        a.split("").join("-"),
      ])
        expect(answersQuestion(q.id, typed), `${q.id}: ${typed}`).toBe(true);
    }
  });

  test("accented letters match their plain form", () => {
    for (const q of securityQuestions) {
      const a = first(q.id);
      const accented = a.replace(/e/, "é").replace(/o/, "ö");
      expect(answersQuestion(q.id, accented)).toBe(true);
    }
  });

  test("wrong, empty and swapped answers do not match", () => {
    for (const q of securityQuestions) {
      expect(answersQuestion(q.id, "")).toBe(false);
      expect(answersQuestion(q.id, "   ")).toBe(false);
      expect(answersQuestion(q.id, "password")).toBe(false);
      expect(answersQuestion(q.id, first(q.id) + "x")).toBe(false);
      for (const other of securityQuestions)
        if (other.id !== q.id)
          expect(answersQuestion(q.id, first(other.id))).toBe(false);
    }
    expect(answersQuestion("nope", "anything")).toBe(false);
  });

  test("the reset needs every answer right", () => {
    const all = typedAnswers();
    expect(resetAccepted(all)).toBe(true);
    for (const q of securityQuestions)
      expect(resetAccepted({ ...all, [q.id]: "wrong" })).toBe(false);
    expect(resetAccepted({})).toBe(false);
  });
});

describe("fair play: every answer can be read in Chapter 1", () => {
  test("each source is in its own app at the start of Chapter 1, and says the answer", () => {
    startAt(1);
    const view = viewOf(state());
    for (const q of securityQuestions)
      for (const id of q.sources) {
        const item = contentById[id];
        expect(item, id).toBeDefined();
        expect(item.chapter, id).toBeLessThanOrEqual(1);
        expect(
          appItems(item.app, view).map((i) => i.id),
          `${q.id}: ${id} in ${item.app}`,
        ).toContain(id);
        // The source holds a typed form of an accepted answer.
        const words = normalizeAnswer(`${item.title} ${item.body}`);
        expect(
          q.accepts.some((a) => words.includes(a)),
          `${q.id}: ${id}`,
        ).toBe(true);
      }
  });

  test("the teaching note is readable in Chapter 1", () => {
    startAt(1);
    const hook = resetPuzzle.hooks.find((h) => "note" in h)!;
    const note = "note" in hook ? hook.note : "";
    expect(appItems("Notes", viewOf(state())).map((i) => i.id)).toContain(note);
  });

  test("the account is offered from Chapter 1, not before", () => {
    startAt(0);
    expect(meets(gates.accountReset, state())).toBe(false);
    startAt(1);
    expect(meets(gates.accountReset, state())).toBe(true);
  });
});

describe("the reset through the store", () => {
  test("opening the form: a supervisor line, a Notebook line, the task done", () => {
    startAt(1);
    const task = chapterTasks(1).find((t) => t.id === "ch1.noLogin")!;
    expect(objectiveDone(task, state())).toBe(false);
    const notes = state().notebookNotes.length;
    state().openEvidence(RESET_FORM);
    expect(said("ch1.accountReset")).toBe(true);
    expect(state().notebookNotes.length).toBe(notes + 1);
    expect(objectiveDone(task, state())).toBe(true);
    expect(state().flags).not.toContain(RESET_SOLVED);
  });

  test("a different tool value does not reset it", () => {
    startAt(1);
    state().openEvidence(RESET_FORM);
    state().useTool(RESET_TOOL, "Tunebox");
    state().useTool(RESET_TOOL, "reset:");
    expect(state().flags).not.toContain(RESET_SOLVED);
  });

  test("the right answers reveal the export in My Files and close the must-do", () => {
    startAt(1);
    expect(missingMustDo(state()).map((m) => m.id)).toContain(
      "ch1.accountReset",
    );
    expect(
      fsView(viewOf(state())).files.some((f) => f.contentRef === RESET_EXPORT),
    ).toBe(false);
    resetAccount();
    expect(state().flags).toContain(RESET_SOLVED);
    expect(
      fsView(viewOf(state())).files.some((f) => f.contentRef === RESET_EXPORT),
    ).toBe(true);
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      "ch1.accountReset",
    );
    Object.assign(useGame.getInitialState(), useGame.getState());
    expect(renderToStaticMarkup(createElement(QuestionsTab))).toContain(
      `data-puzzle="${resetPuzzle.id}" data-puzzle-state="answered"`,
    );
  });

  test("it can be done in a later chapter too, by an older save", () => {
    startAt(2);
    useGame.setState({
      flags: state().flags.filter((f) => f !== RESET_SOLVED),
    });
    resetAccount();
    expect(state().flags).toContain(RESET_SOLVED);
  });

  test("Chapter Select past Chapter 1 has it done, the way a player does it", () => {
    for (let c = 2; c <= 7; c++) {
      const s = chapterStartState(c, initialData());
      expect(s.flags, `chapter ${c}`).toContain(RESET_SOLVED);
    }
    expect(mustDoFor(1).map((m) => m.id)).toContain("ch1.accountReset");
  });
});

describe("saves from before the reset existed", () => {
  test("a save inside Chapter 1 loads, shows the task and can finish the chapter", () => {
    startAt(1);
    const saved = pickData(state()) as Record<string, unknown>;
    const data = restoredData(JSON.parse(JSON.stringify(saved)));
    useGame.setState({ ...data, started: true });
    expect(state().chapter).toBe(1);
    expect(
      chapterTasks(1).some((t) => t.id === "ch1.noLogin"),
    ).toBe(true);
    expect(missingMustDo(state()).map((m) => m.id)).toContain(
      "ch1.accountReset",
    );
    resetAccount();
    expect(missingMustDo(state())).toEqual([]);
  });
});
