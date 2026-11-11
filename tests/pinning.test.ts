// Pinning, chat delivery, deduction page reveal and the solve pause.
// Ids only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById } from "../src/content";
import {
  deductions,
  pageRevealed,
  SOLVE_PAUSE_SECONDS,
  WRONG_SOLVES_BEFORE_PAUSE,
} from "../src/content/deductions";
import { evidence, evidenceById } from "../src/content/evidence";
import {
  MAX_PINS,
  chatDeliveries,
  chatLineEvidence,
  chatPinId,
  filterCards,
  pinnedCard,
  sortCards,
} from "../src/content/pins";
import { initialData, useGame } from "../src/engine/state/store";
import { EvidenceTab, QuestionsTab } from "../src/apps/Notebook/Notebook";

const state = () => useGame.getState();
function syncSnapshot() {
  Object.assign(useGame.getInitialState(), useGame.getState());
}
const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => {
  syncSnapshot();
  return renderToStaticMarkup(el);
};
function tick(n: number) {
  for (let i = 0; i < n; i++) state().tick();
}
beforeEach(() => {
  useGame.setState({ ...initialData(), started: true });
});

const ordinary = content.find(
  (c) => !c.evidenceId && c.app === "Notes" && c.chapter === 0,
)!;

describe("chat evidence is pinnable only once it was said", () => {
  [...chatLineEvidence].forEach((id, n) =>
    test(`chat line #${n + 1} cannot be pinned before delivery`, () => {
      useGame.setState({ chapter: 6 });
      expect(state().pin(id)).toBe(false);
      expect(state().evidence).not.toContain(id);
    }),
  );

  test("a delivered bubble pins its evidence id, directly or from the bubble", () => {
    for (const id of chatLineEvidence) {
      useGame.setState({ ...initialData(), started: true, chapter: 6 });
      state().sayEvidence(id);
      const index = state().chatLog.findIndex((m) => m.evidenceId === id);
      expect(index).toBeGreaterThan(0);
      expect(state().pin(chatPinId(index))).toBe(true);
      expect(state().evidence).toEqual([id]);
      state().unpin(id);
      expect(state().pin(id)).toBe(true);
    }
  });

  test("an ordinary bubble pins as a snapshot and never maps to evidence", () => {
    expect(state().pin(chatPinId(0))).toBe(true);
    expect(state().evidence).toEqual([chatPinId(0)]);
    const card = pinnedCard(chatPinId(0), state().pinCards)!;
    expect(card.body).toBe(state().chatLog[0].text);
    expect(state().pin(chatPinId(999))).toBe(false);
  });

  test("lines are delivered once, whatever triggers them", () => {
    useGame.setState({ chapter: 6 });
    for (const id of chatLineEvidence) {
      state().sayEvidence(id);
      state().sayEvidence(id);
      expect(state().chatLog.filter((m) => m.evidenceId === id)).toHaveLength(
        1,
      );
    }
  });
});

describe("timed chat lines reach a player who only reads", () => {
  const timed = chatDeliveries.filter((d) => d.onOpen && d.playback);
  test("there is at least one timed line", () =>
    expect(timed.length).toBeGreaterThan(0));
  timed.forEach((rule, n) => {
    const name = `timed line #${n + 1}`;
    const said = () =>
      state().chatLog.some((m) => m.evidenceId === rule.evidenceId);
    for (const file of rule.onOpen!)
      test(`${name}: opening its file delivers it after a delay`, () => {
        useGame.setState({ chapter: rule.fromChapter });
        state().openEvidence(file);
        expect(said()).toBe(false);
        tick(rule.delay! - 1);
        expect(said()).toBe(false);
        tick(1);
        expect(said()).toBe(true);
        expect(state().pendingChats).toHaveLength(0);
      });
    test(`${name}: playback past its mark delivers it at once`, () => {
      useGame.setState({ chapter: rule.fromChapter });
      state().playback(rule.playback!.file, rule.playback!.at - 1);
      expect(said()).toBe(false);
      state().playback(rule.playback!.file, rule.playback!.at);
      expect(said()).toBe(true);
    });
    test(`${name}: nothing fires before its chapter`, () => {
      useGame.setState({ chapter: rule.fromChapter - 1 });
      state().openEvidence(rule.onOpen![0]);
      state().playback(rule.playback!.file, 9999);
      tick((rule.delay ?? 0) + 5);
      expect(said()).toBe(false);
    });
    test(`${name}: a pending line survives a save round trip`, () => {
      useGame.setState({ chapter: rule.fromChapter });
      state().openEvidence(rule.onOpen![0]);
      const saved = JSON.parse(JSON.stringify(state()));
      useGame.setState({ ...initialData(), started: true });
      expect(state().load({ state: saved })).toBe(true);
      useGame.setState({ started: true });
      tick(rule.delay!);
      expect(said()).toBe(true);
    });
  });
});

describe("anything can be pinned; only the right cards solve", () => {
  test("ordinary content pins and is listed in the Notebook", () => {
    expect(state().pin(ordinary.id)).toBe(true);
    useGame.setState({ chapter: 1 });
    const html = render(createElement(EvidenceTab));
    expect(html).toContain(`data-card="${ordinary.id}"`);
  });

  test("items outside authored content pin from their snapshot", () => {
    const item = { ...ordinary, id: "row_x", title: "Row X" };
    expect(state().pin("row_x")).toBe(false);
    expect(state().pin("row_x", item)).toBe(true);
    expect(pinnedCard("row_x", state().pinCards)!.title).toBe("Row X");
    state().unpin("row_x");
    expect(state().pinCards.row_x).toBeUndefined();
  });

  test("a non-evidence card in a card slot is rejected", () => {
    const d = deductions.find((x) => x.chapter === 1)!;
    useGame.setState({ chapter: 1 });
    for (const s of d.slots) if (s.type === "card") state().pin(s.answer);
    state().pin(ordinary.id);
    const answers = d.slots.map((s) =>
      s.type === "card" ? ordinary.id : s.answer,
    );
    expect(state().solve(d.id, answers)).toBe(false);
  });

  test("duplicates are refused and unpin removes", () => {
    expect(state().pin(ordinary.id)).toBe(true);
    expect(state().pin(ordinary.id)).toBe(false);
    state().unpin(ordinary.id);
    expect(state().evidence).toEqual([]);
  });

  test(`the Notebook holds at most ${MAX_PINS} cards`, () => {
    const many = content.filter((c) => !chatLineEvidence.has(c.id));
    for (const c of many.slice(0, MAX_PINS + 5)) state().pin(c.id);
    expect(state().evidence).toHaveLength(MAX_PINS);
    state().unpin(state().evidence[0]);
    expect(state().pin(many[MAX_PINS + 1].id)).toBe(true);
  });

  test("cards sort and filter", () => {
    const cards = [
      {
        id: "b",
        title: "B",
        app: "Relay",
        folder: "",
        body: "two",
        date: "2025-02-01",
      },
      {
        id: "a",
        title: "A",
        app: "Notes",
        folder: "",
        body: "one",
        date: "2025-01-01",
      },
    ];
    expect(sortCards(cards, "date").map((c) => c.id)).toEqual(["a", "b"]);
    expect(sortCards(cards, "source").map((c) => c.id)).toEqual(["a", "b"]);
    expect(sortCards(cards, "pinned").map((c) => c.id)).toEqual(["b", "a"]);
    expect(filterCards(cards, "two", "All").map((c) => c.id)).toEqual(["b"]);
    expect(filterCards(cards, "", "Notes").map((c) => c.id)).toEqual(["a"]);
  });
});

/** The markup of one page inside the Questions tab. */
function pageHtml(html: string, id: string) {
  const at = html.indexOf(`data-deduction="${id}"`);
  expect(at, id).toBeGreaterThan(-1);
  const end = html.indexOf("</article>", at);
  return html.slice(at, end);
}

describe("each page's sentence shows from the start; word choices wait for a pinned card", () => {
  for (const chapter of [1, 2, 3, 4, 5, 6])
    test(`chapter ${chapter} starts with every sentence and typed blanks, no choices`, () => {
      useGame.setState({
        chapter,
        deductionsSolved: deductions
          .filter((d) => d.chapter < chapter)
          .map((d) => d.id),
      });
      const html = render(createElement(QuestionsTab));
      for (const d of deductions.filter((x) => x.chapter === chapter)) {
        expect(pageRevealed(d, [], [])).toBe(false);
        const page = pageHtml(html, d.id);
        // Every card blank is there, labelled with the kind it takes.
        const cards = d.slots.filter((s) => s.type === "card");
        expect(page.match(/class="card-slot /g)?.length, d.id).toBe(
          cards.length,
        );
        for (const s of cards)
          if (s.type === "card")
            expect(page, `${d.id} kind`).toContain(`data-kind="${s.kind}"`);
        // Word blanks show no choices yet.
        const words = d.slots.filter((s) => s.type === "word");
        expect(page.match(/class="word-blank"/g)?.length ?? 0, d.id).toBe(
          words.length,
        );
        for (const s of words)
          if (s.type === "word")
            for (const o of s.options)
              expect(page, `${d.id} option`).not.toContain(`>${o}<`);
      }
      expect(html).not.toContain("<select");
    });

  test("every card blank says what kind of card it takes", () => {
    const kinds = new Set([
      "a web page",
      "an email",
      "a message",
      "a voicemail",
      "a log entry",
      "a photo",
      "a document",
      "a recording",
      "a settings page",
      "a calendar entry",
      "a source",
    ]);
    for (const d of deductions)
      for (const s of d.slots)
        if (s.type === "card") expect(kinds.has(s.kind), d.id).toBe(true);
  });

  test("pinning one correct card opens that page's choices and no other's", () => {
    for (const d of deductions) {
      const card = d.slots.find((s) => s.type === "card")!;
      expect(pageRevealed(d, [card.answer], [])).toBe(true);
      const others = deductions.filter(
        (x) =>
          x.chapter === d.chapter &&
          x.id !== d.id &&
          !x.slots.some((s) => s.type === "card" && s.answer === card.answer),
      );
      for (const o of others)
        expect(pageRevealed(o, [card.answer], [])).toBe(false);
    }
  });

  test("an opened page has drop slots and word choices, never card dropdowns", () => {
    const d = deductions.find((x) => x.chapter === 1)!;
    useGame.setState({ chapter: 1 });
    const card = d.slots.find((s) => s.type === "card")!;
    state().pin(card.answer);
    const html = render(createElement(QuestionsTab));
    const page = pageHtml(html, d.id);
    const cardSlots = d.slots.filter((s) => s.type === "card").length;
    const wordSlots = d.slots.length - cardSlots;
    expect(page.match(/class="card-slot /g)?.length).toBe(cardSlots);
    expect(page.match(/<select aria-label="D/g)?.length ?? 0).toBe(wordSlots);
    expect(page).not.toContain("word-blank");
    // The pinned card is offered in the tray, never as an <option>.
    expect(html).toContain(`data-card="${card.answer}"`);
    expect(html).not.toContain(`<option value="${card.answer}"`);
  });
});

describe("three wrong solves on a page pause it", () => {
  test(`pause lasts ${SOLVE_PAUSE_SECONDS}s of play, then the page accepts the answer`, () => {
    const d = deductions.find((x) => x.chapter === 1)!;
    useGame.setState({ chapter: 1 });
    for (const s of d.slots) if (s.type === "card") state().pin(s.answer);
    const right = d.slots.map((s) => s.answer);
    const wrong = d.slots.map((s) =>
      s.type === "word" ? s.options.find((o) => o !== s.answer)! : s.answer,
    );
    for (let i = 0; i < WRONG_SOLVES_BEFORE_PAUSE; i++)
      expect(state().solve(d.id, wrong)).toBe(false);
    expect(state().solve(d.id, right)).toBe(false);
    expect(state().deductionsSolved).not.toContain(d.id);
    tick(SOLVE_PAUSE_SECONDS - 1);
    expect(state().solve(d.id, right)).toBe(false);
    tick(1);
    expect(state().solve(d.id, right)).toBe(true);
  });

  test("the Solve button shows the pause and Professor pulses", () => {
    const d = deductions.find((x) => x.chapter === 1)!;
    useGame.setState({ chapter: 1, playtimeSeconds: 100 });
    for (const s of d.slots) if (s.type === "card") state().pin(s.answer);
    useGame.setState({
      cooldowns: { [d.id]: 112 },
      attempts: { [d.id]: 3 },
    });
    const html = render(createElement(QuestionsTab));
    expect(html).toContain("12s");
    expect(html).toContain("hint-pulse");
  });
});

test("every chat-line evidence id is real evidence from the Chat app", () => {
  for (const id of chatLineEvidence) {
    expect(evidenceById[id].app).toBe("Chat");
    expect(contentById[id]).toBeDefined();
  }
  expect(evidence.filter((e) => e.app === "Chat").length).toBeGreaterThan(
    chatLineEvidence.size - 1,
  );
});
