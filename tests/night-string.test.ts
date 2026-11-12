// Chapter 4 Corkboard timeline puzzle: red string tied card to card must
// follow the canon order; feedback never gives the order away; a wrong
// string can always be undone; keyboard and drag both tie; older saves and
// Chapter Select stay completable. Ids and mechanics only; no story prose.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { canon } from "../src/content/canon";
import { clockLabel } from "../src/content/dates";
import { contentById, revealedFlag } from "../src/content";
import { evidence } from "../src/content/evidence";
import { lockEvents } from "../src/content/smarthome";
import {
  forwardStrings,
  NIGHT_IN_ORDER,
  NIGHT_STRIP,
  nightCardById,
  nightCards,
  nightOrder,
  nightStripShown,
  nightTime,
  savedString,
  stringState,
  tieTo,
} from "../src/content/corkboard";
import { NIGHT_SOLVED, nightPuzzle } from "../src/content/chapters/ch4";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { missingMustDo } from "../src/engine/state/progression";
import {
  canDragFrom,
  NightStrip,
  stringMessage,
} from "../src/apps/Corkboard/NightStrip";
import { stringTheNight } from "./desktop-puzzles";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData() }));
const reversed = [...nightOrder].reverse();
const tieAll = (ids: readonly string[]) => ids.forEach(state().tieString);

describe("the night's order comes from canon", () => {
  test("each card stands for a canon time, and the order is by those times", () => {
    const times = nightOrder.map((id) => canon.dates[nightCardById[id].event]);
    for (let i = 1; i < times.length; i++)
      expect(times[i] > times[i - 1]).toBe(true);
    for (const id of nightOrder)
      expect(nightTime(id)).toBe(
        clockLabel(canon.dates[nightCardById[id].event]),
      );
    expect(new Set(nightCards.map((c) => c.event)).size).toBe(
      nightCards.length,
    );
  });

  test("the strip is not pinned up in the night's order", () => {
    const shown = [...nightCards]
      .sort((a, b) => a.row - b.row || a.col - b.col)
      .map((c) => c.id);
    expect(shown).not.toEqual(nightOrder);
    expect(shown).not.toEqual(reversed);
    const places = new Set(nightCards.map((c) => `${c.col}:${c.row}`));
    expect(places.size).toBe(nightCards.length);
  });

  test("fair play: every card's time is in the app it says, by Chapter 4", () => {
    for (const card of nightCards) {
      if (card.event === "wrenLock") {
        expect(card.seenIn).toBe("Hearth Home");
        expect(
          lockEvents.some(
            (e) => e.date === canon.dates.wrenLock && /Wren/.test(e.method),
          ),
        ).toBe(true);
        continue;
      }
      const source = evidence.find(
        (e) => e.event === card.event && e.app === card.seenIn,
      );
      expect(source, card.id).toBeDefined();
      expect(source!.chapter).toBeLessThanOrEqual(4);
    }
  });

  test("the strip goes up in Chapter 4", () => {
    expect(nightStripShown({ chapter: 3 })).toBe(false);
    expect(nightStripShown({ chapter: 4 })).toBe(true);
  });
});

describe("tying the string", () => {
  test("an empty string starts at a card; repeats and strangers change nothing", () => {
    expect(tieTo([], nightCards[0].id)).toEqual([nightCards[0].id]);
    const one = [nightCards[0].id];
    expect(tieTo(one, nightCards[0].id)).toEqual(one);
    expect(tieTo(one, "not_a_card")).toEqual(one);
    expect(tieTo(one, nightCards[1].id)).toEqual([
      nightCards[0].id,
      nightCards[1].id,
    ]);
  });

  test("the state says partial, wrong or right, and only counts when wrong", () => {
    expect(stringState([])).toEqual({ kind: "empty" });
    expect(stringState(nightOrder.slice(0, 3))).toEqual({
      kind: "partial",
      cards: 3,
    });
    expect(stringState(nightOrder)).toEqual({ kind: "right" });
    expect(stringState(reversed)).toEqual({
      kind: "wrong",
      forward: 0,
      strings: nightCards.length - 1,
    });
    const oneSwap = [...nightOrder];
    [oneSwap[0], oneSwap[1]] = [oneSwap[1], oneSwap[0]];
    expect(forwardStrings(oneSwap)).toBe(nightCards.length - 2);
  });

  test("feedback never gives the order away", () => {
    const swap = [...nightOrder];
    [swap[2], swap[3]] = [swap[3], swap[2]];
    const wrong = stringMessage(stringState(swap));
    for (const c of nightCards) {
      expect(wrong).not.toContain(c.text);
      expect(wrong).not.toContain(nightTime(c.id));
    }
    // A partial string names only its own loose end.
    const partial = stringMessage(stringState(swap.slice(0, 2)), swap[1]);
    for (const c of nightCards.filter((x) => x.id !== swap[1]))
      expect(partial).not.toContain(c.text);
    expect(stringMessage({ kind: "right" })).toBe("In order.");
  });

  test("dragging starts from any card when nothing is tied, then from the loose end", () => {
    expect(nightCards.every((c) => canDragFrom([], c.id))).toBe(true);
    const chain = nightOrder.slice(0, 2);
    expect(canDragFrom(chain, chain[1])).toBe(true);
    expect(canDragFrom(chain, chain[0])).toBe(false);
  });
});

describe("the puzzle in play", () => {
  test("a wrong string is never a dead end: undo or take it down, then retie", () => {
    startAt(4);
    state().openEvidence(NIGHT_STRIP);
    tieAll(reversed);
    expect(state().corkString).toEqual(reversed);
    expect(state().flags).not.toContain(NIGHT_SOLVED);
    state().untieString();
    expect(state().corkString).toEqual(reversed.slice(0, -1));
    state().clearString();
    expect(state().corkString).toEqual([]);
    tieAll(nightOrder);
    expect(state().flags).toContain(NIGHT_SOLVED);
    expect(state().flags).toContain(revealedFlag(NIGHT_IN_ORDER));
  });

  test("once in order the string stays put", () => {
    startAt(4);
    stringTheNight();
    state().untieString();
    state().clearString();
    state().tieString(nightOrder[0]);
    expect(state().corkString).toEqual(nightOrder);
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      nightPuzzle.mustDo.id,
    );
  });

  test("opening the strip is meeting it; the supervisor and the Notebook notice once", () => {
    startAt(4);
    expect(missingMustDo(state()).map((m) => m.id)).toContain(
      nightPuzzle.mustDo.id,
    );
    state().openEvidence(NIGHT_STRIP);
    const said = state().chatLog.length;
    expect(state().notebookNotes.some((n) => /index cards/.test(n))).toBe(true);
    state().openEvidence(NIGHT_STRIP);
    expect(state().chatLog.length).toBe(said);
  });

  test("the payoff lists the night in order with its canon times, for the first page", () => {
    const body = contentById[NIGHT_IN_ORDER].body;
    let last = -1;
    for (const id of nightOrder) {
      const at = body.indexOf(`${nightTime(id)} · ${nightCardById[id].text}`);
      expect(at, id).toBeGreaterThan(last);
      last = at;
    }
    expect(nightPuzzle.payoff).toEqual({ item: NIGHT_IN_ORDER, feeds: "D4.1" });
  });
});

describe("keyboard and screen reader", () => {
  const render = () => {
    Object.assign(useGame.getInitialState(), useGame.getState());
    return renderToStaticMarkup(createElement(NightStrip));
  };

  test("every card is a button that says where it was seen and where it sits", () => {
    startAt(4);
    state().tieString(nightOrder[0]);
    const html = render();
    const cards = html.match(/<button[^>]*data-night="[^"]+"[^>]*>/g) ?? [];
    expect(cards).toHaveLength(nightCards.length);
    for (const c of cards) expect(c).toMatch(/aria-label="[^"]*Seen in /);
    expect(html).toContain("Card 1 on the string, the loose end.");
    expect(html).toContain('role="status"');
    expect(html).toMatch(/<button[^>]*>Undo last string<\/button>/);
    expect(html).toMatch(/<button[^>]*>Take the string down<\/button>/);
    // No times are written on the cards until the night is in order.
    for (const id of nightOrder) expect(html).not.toContain(nightTime(id));
  });

  test("solved, the cards carry their times and the night can be read", () => {
    startAt(4);
    stringTheNight();
    const html = render();
    for (const id of nightOrder) expect(html).toContain(nightTime(id));
    expect(html).toContain("Read it in order");
    expect(html).not.toContain("Undo last string");
  });
});

describe("saves and Chapter Select", () => {
  test("a save inside Chapter 4 from before the string existed loads with none and can finish", () => {
    startAt(4);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    delete saved.corkString;
    saved.flags = saved.flags.filter((f: string) => f !== NIGHT_SOLVED);
    const data = restoredData(saved);
    expect(data.corkString).toEqual([]);
    useGame.setState({ ...data, started: true });
    stringTheNight();
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      nightPuzzle.mustDo.id,
    );
  });

  test("a damaged saved string keeps only real cards, once each", () => {
    expect(
      savedString(["x", 3, nightOrder[0], nightOrder[0], nightOrder[1]]),
    ).toEqual([nightOrder[0], nightOrder[1]]);
    expect(savedString("night")).toEqual([]);
    expect(restoredData({ ...initialData(), corkString: { a: 1 } }).corkString).toEqual(
      [],
    );
  });

  test("Chapter Select: Chapter 4 starts untied and open; later chapters have it solved", () => {
    startAt(4);
    expect(state().corkString).toEqual([]);
    expect(state().flags).not.toContain(NIGHT_SOLVED);
    startAt(5);
    expect(state().flags).toContain(NIGHT_SOLVED);
  });
});
