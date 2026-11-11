// Notebook layout and guidance (round 14, B1-B5): open pages first with the
// cards beside them newest first, typed blanks, solved pages folded into
// plain facts with their cards filed under "Solved", a case summary of
// earlier chapters, the queue-clear nudge, first hints that name an app, and
// the taskbar's pin spot. Ids only; no story prose lives in this file.
import { beforeEach, describe, expect, test, vi } from "vitest";
// The tray ghost draws to a canvas; the pin spot's icon is plain SVG.
vi.mock("../src/art-next/PixelSprite", async (real) => ({
  ...(await real<object>()),
  PixelSprite: () => null,
}));
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contentById } from "../src/content";
import { clockLabel } from "../src/content/dates";
import {
  acceptedCards,
  cardsUsedBy,
  deductions,
} from "../src/content/deductions";
import {
  chapterTasks,
  QUEUE_CLEAR_NOTE,
  queueClearBeat,
} from "../src/content/chapters";
import { beatById, lineText } from "../src/content/chat";
import { queueClearNote } from "../src/engine/state/progression";
import { sortCards, PinCard } from "../src/content/pins";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { EvidenceTab, QuestionsTab } from "../src/apps/Notebook/Notebook";
import Taskbar from "../src/engine/os/Taskbar";
import type { WindowSystem } from "../src/engine/os/WindowManager";

const state = () => useGame.getState();
const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(el);
};
/** HTML text as React writes it. */
const escaped = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
const plain = (s: string) => s.replace(/[’‘]/g, "'").toLowerCase();
function startAt(chapter: number) {
  useGame.setState({
    ...initialData(),
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData(), started: true }));

describe("solved pages read as plain facts", () => {
  test("every page has a fact that states its word answers", () => {
    for (const d of deductions) {
      expect(d.fact, d.id).toBeTruthy();
      expect(d.fact).not.toMatch(/\{\d+\}/);
      for (const slot of d.slots)
        if (slot.type === "word")
          expect(plain(d.fact), `${d.id} ${slot.answer}`).toContain(
            plain(slot.answer),
          );
    }
  });

  test("every sentence says which card each value comes from", () => {
    // A card blank always reads "the <thing> in [card]", so the sentence
    // names what is compared with what.
    for (const d of deductions)
      d.slots.forEach((slot, i) => {
        if (slot.type !== "card") return;
        expect(
          d.sentence.includes(`in {${i}}`) || d.sentence.includes(`In {${i}}`),
          `${d.id} blank ${i + 1}`,
        ).toBe(true);
      });
    expect(
      deductions.some((d) =>
        /The doodle in \{\d\} matches the doodle in \{\d\}\./.test(d.sentence),
      ),
    ).toBe(true);
  });

  test("every time a fact gives for a timed record's blank matches the card", () => {
    // Blanks whose card is a timed record and whose fact quotes its time.
    const timed = new Set([
      "D1.2:0",
      "D2.3:1",
      "D3.2:0",
      "D3.2:2",
      "D4.1:0",
      "D5.1:0",
      "D5.1:1",
    ]);
    for (const d of deductions)
      for (const [i, slot] of d.slots.entries())
        if (slot.type === "card" && timed.has(`${d.id}:${i}`)) {
          const date = contentById[slot.answer].date;
          expect(date, d.id).toMatch(/T\d\d:\d\d/);
          expect(d.fact, `${d.id} ${slot.answer}`).toContain(clockLabel(date));
        }
  });

  test("a solved page shows its fact, no blanks, and the cards it used folded away", () => {
    startAt(1);
    const d = deductions.find((x) => x.chapter === 1)!;
    useGame.setState({ deductionsSolved: [d.id] });
    const html = render(createElement(QuestionsTab));
    const at = html.indexOf(`data-deduction="${d.id}"`);
    const page = html.slice(at, html.indexOf("</article>", at));
    expect(html).toContain(
      `class="deduction-page solved fact" data-deduction="${d.id}"`,
    );
    expect(page).toContain(escaped(d.fact));
    expect(page).not.toContain("card-slot");
    expect(page).not.toContain("<select");
    expect(page).toContain('<details class="fact-cards">');
  });

  test("earlier chapters read as a case summary, and the last chapter shows them all", () => {
    for (const c of [2, 5, 7]) {
      startAt(c);
      const html = render(createElement(QuestionsTab));
      const earlier = deductions.filter((d) => d.chapter < c);
      expect(html.match(/class="case-fact"/g)?.length, `chapter ${c}`).toBe(
        earlier.length,
      );
      for (const d of earlier) {
        expect(html).toContain(`data-fact="${d.id}"`);
        expect(html).toContain(escaped(d.fact));
      }
      // Open pages come before the summary.
      for (const d of deductions.filter((x) => x.chapter === c))
        expect(html.indexOf(`data-deduction="${d.id}"`)).toBeLessThan(
          html.indexOf("case-summary"),
        );
    }
  });
});

describe("cards: newest first, solved ones filed away but still usable", () => {
  test("the tray lists the newest pin first and files used cards under Solved", () => {
    startAt(3);
    const solvedEarlier = state().deductionsSolved;
    const used = cardsUsedBy(solvedEarlier, state().evidence);
    expect(used.size).toBeGreaterThan(0);
    const fresh = deductions.find((d) => d.chapter === 3)!;
    const card = fresh.slots.find((s) => s.type === "card")!;
    expect(state().pin(acceptedCards(card)[0])).toBe(true);
    const html = render(createElement(QuestionsTab));
    const tray = html.slice(html.indexOf('class="card-tray"'));
    const solvedAt = tray.indexOf('class="tray-solved"');
    expect(solvedAt).toBeGreaterThan(-1);
    // The new pin is the first card; used cards come after the Solved fold.
    const first = /data-card="([^"]+)"/.exec(tray)![1];
    expect(first).toBe(acceptedCards(card)[0]);
    for (const id of used)
      expect(tray.indexOf(`data-card="${id}"`), id).toBeGreaterThan(solvedAt);
  });

  test("a card files under Solved only once no open page still takes it", () => {
    // Every card any page takes, pinned at once (future chapters included),
    // then the pages solved one by one in story order.
    const everyCard = [
      ...new Set(
        deductions.flatMap((d) => d.slots.flatMap((s) => acceptedCards(s))),
      ),
    ];
    const takers = (id: string) =>
      deductions.filter((d) =>
        d.slots.some((s) => acceptedCards(s).includes(id)),
      );
    const solved: string[] = [];
    expect(cardsUsedBy(solved, everyCard).size).toBe(0);
    for (const page of deductions) {
      solved.push(page.id);
      const filed = cardsUsedBy(solved, everyCard);
      for (const id of everyCard) {
        const open = takers(id).filter((d) => !solved.includes(d.id));
        const usedOnSolved = deductions.some(
          (d) =>
            solved.includes(d.id) &&
            d.slots.some(
              (s) => s.type === "card" && acceptedCards(s)[0] === id,
            ),
        );
        if (open.length) expect(filed.has(id), `${page.id} ${id}`).toBe(false);
        else if (usedOnSolved)
          expect(filed.has(id), `${page.id} ${id}`).toBe(true);
        // Alternatives the solved blanks did not show stay with the active cards.
        if (!usedOnSolved && !open.length)
          expect(filed.has(id), `${page.id} ${id}`).toBe(false);
      }
    }
    // A card two pages share stays active until the later page is solved.
    const shared = everyCard.find((id) => takers(id).length > 1);
    expect(shared).toBeDefined();
    const [first, later] = takers(shared!);
    expect(cardsUsedBy([first.id], everyCard).has(shared!)).toBe(false);
    expect(cardsUsedBy([first.id, later.id], everyCard).has(shared!)).toBe(
      true,
    );
  });

  test("cards pinned early for a later chapter stay active after earlier pages are solved", () => {
    startAt(3);
    const later = deductions.filter((d) => d.chapter > 3);
    const early = later.flatMap((d) =>
      d.slots.filter((s) => s.type === "card").map((s) => acceptedCards(s)[0]),
    );
    for (const id of early) state().pin(id);
    expect(early.every((id) => state().evidence.includes(id))).toBe(true);
    const used = cardsUsedBy(state().deductionsSolved, state().evidence);
    for (const id of early) expect(used.has(id), id).toBe(false);
    const html = render(createElement(QuestionsTab));
    const tray = html.slice(html.indexOf('class="card-tray"'));
    const solvedAt = tray.indexOf('class="tray-solved"');
    expect(solvedAt).toBeGreaterThan(-1);
    for (const id of early)
      expect(tray.indexOf(`data-card="${id}"`), id).toBeLessThan(solvedAt);
  });

  test("the Evidence tab sorts newest first by default and folds solved cards", () => {
    startAt(2);
    const html = render(createElement(EvidenceTab));
    expect(html).toContain('<option value="newest" selected="">');
    expect(html).toContain('class="evidence-solved"');
    // Folded until asked for: its cards are not controls yet.
    expect(html).toContain('aria-expanded="false"');
    const cards: PinCard[] = ["a", "b", "c"].map((id) => ({
      id,
      title: id,
      app: "Notes",
      folder: "",
      body: "",
      date: "2025-01-01",
    }));
    expect(sortCards(cards, "newest").map((c) => c.id)).toEqual([
      "c",
      "b",
      "a",
    ]);
  });
});

describe("guidance", () => {
  const appWords: Record<string, string[]> = {
    Chat: ["chat"],
    "Console Settings": ["Console"],
  };
  test("Professor's first hint names an app where a card for the page lives", () => {
    for (const d of deductions) {
      const apps = d.slots.flatMap((s) =>
        acceptedCards(s).flatMap((id) => {
          const app = contentById[id]?.app;
          return app ? (appWords[app] ?? [app]) : [];
        }),
      );
      expect(
        apps.some((a) => d.hints[0].includes(a)),
        d.id,
      ).toBe(true);
    }
  });

  test("an empty work queue with open pages points at the Notebook, once", () => {
    for (let c = 1; c <= 6; c++) {
      const line = lineText(beatById[queueClearBeat(c)].lines[0]);
      const said = () =>
        state().chatLog.filter((m) => m.who === "Marcus" && m.text === line);
      startAt(c);
      state().tick();
      expect(said(), `chapter ${c} before`).toHaveLength(0);
      useGame.setState({
        objectivesDone: chapterTasks(c).map((t) => t.id),
        toastText: "",
      });
      state().tick();
      // Marcus says it in the chat; there is no system toast.
      expect(said(), `chapter ${c}`).toHaveLength(1);
      expect(state().toastText, `chapter ${c} toast`).toBe("");
      expect(queueClearNote(state())).toBe(QUEUE_CLEAR_NOTE);
      state().tick();
      expect(said(), `chapter ${c} again`).toHaveLength(1);
    }
  });

  test("the taskbar's pin spot is not a Notebook window button", () => {
    const wm = {
      windows: [{ id: "Notebook", app: "Notebook", title: "Notebook", z: 1 }],
    } as unknown as WindowSystem;
    const html = render(
      createElement(Taskbar, { wm, open: () => {}, onToggleStart: () => {} }),
    );
    const pin = /<button class="pin-drop[^"]*"[^>]*>(.*?)<\/button>/.exec(
      html,
    )!;
    expect(pin).toBeTruthy();
    expect(pin[0]).toContain(
      'aria-label="Pin here: drop to pin, or open the Notebook"',
    );
    expect(pin[1]).toContain("Pin here");
    // The open Notebook still has its own window tab, which looks different.
    expect(html).toMatch(/class="task-tab[^"]*"[^>]*data-window-id="Notebook"/);
  });
});

// The owner's own checkpoint, when a local read-only copy is present. It is
// copied to a temporary folder first and read from there.
const backup = join(process.cwd(), ".scratch", "owner-save-backup-2026-11-09");
test.runIf(existsSync(backup))(
  "the owner's checkpoint loads and shows its solved pages as facts",
  () => {
    const dir = mkdtempSync(join(tmpdir(), "afterword-notebook-"));
    try {
      copyFileSync(join(backup, "chapter5.json"), join(dir, "chapter5.json"));
      const save = JSON.parse(readFileSync(join(dir, "chapter5.json"), "utf8"));
      useGame.setState({ ...initialData() });
      expect(state().load(save)).toBe(true);
      const s = state();
      expect(s.chapter).toBe(save.state.chapter);
      const html = render(createElement(QuestionsTab));
      const solved = deductions.filter((d) =>
        s.deductionsSolved.includes(d.id),
      );
      expect(solved.length).toBeGreaterThan(0);
      for (const d of solved) {
        expect(html, d.id).toContain(`data-fact="${d.id}"`);
        expect(html, d.id).toContain(escaped(d.fact));
      }
      // Its current chapter's pages are open questions with typed blanks.
      for (const d of deductions.filter((x) => x.chapter === s.chapter))
        expect(html).toContain(`data-deduction="${d.id}"`);
      expect(html).toContain("data-kind=");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
