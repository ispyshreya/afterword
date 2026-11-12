// The puzzle hook rule (audit/ROUND15_PLAN.md): every registered desktop
// puzzle declares a hook, an open Notebook question and a payoff. Ids and
// mechanics only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById } from "../src/content";
import { newsSources } from "../src/content/news";
import { deductions } from "../src/content/deductions";
import {
  chapterTasks,
  desktopPuzzles,
  mustDoFor,
  puzzleHints,
  puzzleQuestions,
} from "../src/content/chapters";
import { meets, objectiveDone } from "../src/content/rules";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";
import { playDesktopPuzzles } from "./desktop-puzzles";

const state = () => useGame.getState();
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
/** The item a player opens to meet the puzzle (its `met` condition). */
const metItem = (id: string) => {
  const p = desktopPuzzles.find((x) => x.id === id)!;
  expect("opened" in p.met).toBe(true);
  return (p.met as { opened: string }).opened;
};
beforeEach(() => useGame.setState({ ...initialData() }));

describe("every registered puzzle has a hook, a question and a payoff", () => {
  test("at least the Round 15 desktop puzzles are registered", () => {
    expect(desktopPuzzles.map((p) => p.chapter)).toEqual(
      expect.arrayContaining([1, 2, 3, 4, 5]),
    );
    expect(new Set(desktopPuzzles.map((p) => p.id)).size).toBe(
      desktopPuzzles.length,
    );
  });

  for (const p of desktopPuzzles)
    describe(`puzzle ${p.id}`, () => {
      test("hooks: at least one, and each one resolves", () => {
        expect(p.hooks.length).toBeGreaterThan(0);
        for (const h of p.hooks) {
          if ("task" in h) {
            // A surface task in its own chapter's queue, done by meeting it.
            expect(chapterTasks(p.chapter)).toContainEqual(h.task);
            expect(h.task.text.trim().length).toBeGreaterThan(0);
          } else if ("dot" in h) {
            startAt(p.chapter);
            expect(newsSources(state())).toContain(h.dot);
          } else {
            const note = contentById[h.note];
            expect(note).toBeDefined();
            expect(note.chapter).toBeLessThanOrEqual(p.chapter);
          }
        }
        // At least one hook is something the player sees without searching.
        expect(p.hooks.some((h) => "task" in h || "dot" in h)).toBe(true);
      });

      test("question: worded as a question, with an answer", () => {
        expect(p.question.trim()).toMatch(/\?$/);
        expect(p.answer.trim().length).toBeGreaterThan(20);
      });

      test("payoff: an item of its chapter that feeds a page of that chapter", () => {
        const item = contentById[p.payoff.item];
        expect(item).toBeDefined();
        expect(item.chapter).toBe(p.chapter);
        expect(content.filter((i) => i.id === p.payoff.item)).toHaveLength(1);
        const page = deductions.find((d) => d.id === p.payoff.feeds);
        expect(page?.chapter).toBe(p.chapter);
      });

      test("must-do item and Professor hint come from the record", () => {
        expect(mustDoFor(p.chapter)).toContainEqual(p.mustDo);
        expect(p.mustDo.done).toEqual(p.solved);
        const hint = puzzleHints.find((h) => h.id === p.id);
        expect(hint?.mustDo).toBe(p.mustDo.id);
        expect(hint?.hints).toBe(p.hints);
      });
    });
});

describe("the Notebook question follows the puzzle", () => {
  for (const p of desktopPuzzles)
    test(`puzzle ${p.id}: hidden, open on first encounter, answered on solve`, () => {
      startAt(p.chapter);
      const marker = `data-puzzle="${p.id}"`;
      expect(puzzleQuestions(state())).toEqual([]);
      expect(render()).not.toContain(marker);
      const task = p.hooks.find((h) => "task" in h);
      const taskDef = task && "task" in task ? task.task : undefined;
      if (taskDef) expect(objectiveDone(taskDef, state())).toBe(false);

      state().openEvidence(metItem(p.id));
      expect(puzzleQuestions(state())).toEqual([{ puzzle: p, state: "open" }]);
      // A chapter can hold more than one puzzle: follow this one.
      const mine = () => puzzleQuestions(state()).filter((q) => q.puzzle === p);
      const open = render();
      expect(open).toContain(marker);
      expect(open).toContain('data-puzzle-state="open"');
      // Meeting the puzzle completes the surface task that sent the player.
      if (taskDef) expect(objectiveDone(taskDef, state())).toBe(true);

      playDesktopPuzzles(p.chapter);
      expect(meets(p.solved, state())).toBe(true);
      expect(mine()).toEqual([{ puzzle: p, state: "answered" }]);
      const answered = render();
      expect(answered).toContain('data-puzzle-state="answered"');
      expect(answered).not.toMatch(
        new RegExp(`${marker} data-puzzle-state="open"`),
      );
    });

  test("a solved puzzle's question leaves the Notebook in later chapters", () => {
    for (const p of desktopPuzzles) {
      startAt(p.chapter + 1);
      expect(meets(p.solved, state())).toBe(true);
      expect(puzzleQuestions(state()).map((q) => q.puzzle.id)).not.toContain(
        p.id,
      );
    }
  });
});
