// Card blanks accept every card that carries the same fact, and nothing else.
// Ids only; no story prose lives in this file.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { content, contentById } from "../src/content";
import {
  acceptedCards,
  cardShownFor,
  checkDeduction,
  deductions,
  pageRevealed,
  slotAccepts,
} from "../src/content/deductions";
import {
  deletedBatch,
  deletedFolders,
  deletionBatchCardIds,
} from "../src/content/recycle";
import { detailCards, tallyRowItem } from "../src/content/pins";
import { healthDayItem } from "../src/content/health";
import { blankLabelFor, sourceKindOf } from "../src/content/sourceKinds";
import { DeductionSlot } from "../src/content/types";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { initialData, useGame } from "../src/engine/state/store";
import { isRetiredId } from "../src/engine/state/retiredIds";
import { nodeItem, nodeProperties } from "../src/engine/os/openFile";
import { visibleFiles } from "../src/content/filesystem";
import { viewOf } from "../src/content/visibility";

type CardSlot = Extract<DeductionSlot, { type: "card" }>;
const cardSlots = deductions.flatMap((d) =>
  d.slots.flatMap((s, i) =>
    s.type === "card" ? [{ d, i, slot: s as CardSlot }] : [],
  ),
);
const slotOf = (id: string, i: number) =>
  deductions.find((d) => d.id === id)!.slots[i] as CardSlot;
const batchPinIds = new Set([
  // A folder row in the bin (the batch is listed by folder).
  ...deletedFolders(deletedBatch).map((d) => d.id),
  ...deletedBatch.flatMap((f) => [
    `file:${f.folder}\\${f.name}`,
    f.contentRef,
    f.id,
  ]),
]);
/** A card id the player can pin from some surface. */
const pinnable = (id: string) =>
  !!contentById[id] ||
  batchPinIds.has(id) ||
  /^tally:day:\d+$/.test(id) ||
  !!healthDayItem(id.replace(/^pulse_/, ""));

/** Answers that solve a deduction, using `pick` for each card blank. */
const answersWith = (
  d: (typeof deductions)[number],
  pick: (slot: CardSlot, i: number) => string,
) =>
  d.slots.map((s, i) =>
    s.type === "card" ? pick(s as CardSlot, i) : s.answer,
  );

const state = () => useGame.getState();
beforeEach(() => useGame.setState({ ...initialData(), started: true }));

describe("accepted cards per blank", () => {
  test("every accepted id is a card the player can pin", () => {
    for (const { d, slot } of cardSlots)
      for (const id of acceptedCards(slot))
        expect(pinnable(id), `${d.id} ${id}`).toBe(true);
  });

  test("no card fills two different blanks of the same page", () => {
    for (const d of deductions) {
      const seen = new Map<string, number>();
      d.slots.forEach((s, i) => {
        for (const id of acceptedCards(s)) {
          expect(seen.has(id), `${d.id} ${id}`).toBe(false);
          seen.set(id, i);
        }
      });
    }
  });

  test("alternatives carry the same fact as the answer", () => {
    // The day count: the sheet, its last row, the memo recorded that day.
    const days = slotOf("D1.1", 0);
    expect(acceptedCards(days)).toEqual([
      "E_DAY749",
      "tally:day:749",
      "memo_8",
    ]);
    expect(tallyRowItem(749).body).toContain("Day 749");
    expect(contentById.memo_8.title).toContain("Day 749");
    expect(contentById.memo_8.date).toBe(contentById.E_DAY749.date);
    // The deletion time: the batch record or any of its 312 files.
    const deletion = slotOf("D1.2", 0);
    expect(deletion.accepts).toEqual([
      ...deletionBatchCardIds,
      "priya_scratch",
    ]);
    for (const f of deletedBatch) {
      expect(slotAccepts(deletion, `file:${f.folder}\\${f.name}`)).toBe(true);
      expect(slotAccepts(deletion, f.contentRef)).toBe(true);
    }
    expect(new Set(deletedBatch.map((f) => f.deletedAt)).size).toBe(1);
    // The service: its process row or network row; its source: the email or
    // the installer that email delivered.
    const service = slotOf("D3.1", 0),
      source = slotOf("D3.1", 1);
    for (const id of acceptedCards(service))
      expect(contentById[id].body).toContain("afterglow_svc");
    expect(contentById.lossless.body).toContain("afterglow_svc");
    expect(contentById[source.answer].body).toContain(
      contentById.lossless.title,
    );
  });

  test("unrelated cards are never accepted", () => {
    const ordinary = content.filter(
      (i) => !i.evidenceId && !batchPinIds.has(i.id),
    );
    expect(ordinary.length).toBeGreaterThan(100);
    const allowed = new Set(cardSlots.flatMap((c) => acceptedCards(c.slot)));
    const strays = ordinary.filter((i) => allowed.has(i.id)).map((i) => i.id);
    expect(strays.sort()).toEqual([
      "lossless",
      "memo_8",
      "priya_scratch",
      "web_team",
    ]);
    for (const { slot } of cardSlots) {
      expect(slotAccepts(slot, "tally:day:748")).toBe(false);
      expect(slotAccepts(slot, ordinary[0].id)).toBe(false);
    }
  });

  test("a message and its headers stay separate cards", () => {
    for (const [message, headers] of Object.entries(detailCards)) {
      expect(contentById[message].title).not.toBe(contentById[headers].title);
      for (const { slot } of cardSlots)
        expect(slotAccepts(slot, message) && slotAccepts(slot, headers)).toBe(
          false,
        );
    }
  });

  test("checkDeduction takes any accepted card and still rejects wrong ones", () => {
    for (const d of deductions) {
      expect(
        checkDeduction(
          d,
          answersWith(d, (s) => s.answer),
        ),
      ).toBe(true);
      const last = answersWith(d, (s) => acceptedCards(s).at(-1)!);
      expect(checkDeduction(d, last), d.id).toBe(true);
      const wrong = answersWith(d, () => "photo_0");
      expect(checkDeduction(d, wrong)).toBe(false);
    }
  });

  test("a page opens from any accepted card", () => {
    const d = deductions.find((x) => x.id === "D1.2")!;
    const fileId = `file:${deletedBatch[7].folder}\\${deletedBatch[7].name}`;
    expect(pageRevealed(d, [fileId], [])).toBe(true);
    expect(pageRevealed(d, ["photo_0"], [])).toBe(false);
  });

  test("a solved blank shows the card that was used", () => {
    const slot = slotOf("D1.1", 0);
    expect(cardShownFor(slot, ["memo_8"])).toBe("memo_8");
    expect(cardShownFor(slot, ["memo_8", "E_DAY749"])).toBe("E_DAY749");
  });
});

describe("blank labels name the source kind of every accepted card", () => {
  test("every accepted card has a known source kind", () => {
    for (const { d, slot } of cardSlots)
      for (const id of acceptedCards(slot))
        expect(sourceKindOf(id), `${d.id} ${id}`).not.toBeNull();
  });

  test("each blank's label is the kind all its cards share, or 'a source' when they differ", () => {
    for (const { d, i, slot } of cardSlots) {
      const kinds = new Set(acceptedCards(slot).map(sourceKindOf));
      expect(slot.kind, `${d.id} blank ${i + 1}`).toBe(
        kinds.size === 1 ? [...kinds][0] : "a source",
      );
      expect(slot.kind).toBe(blankLabelFor(acceptedCards(slot)));
    }
  });

  test("labels come from the owner's list of source kinds", () => {
    const listed = new Set([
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
    for (const { d, slot } of cardSlots)
      expect(listed.has(slot.kind), `${d.id} ${slot.kind}`).toBe(true);
  });

  test("the classifier reads the surface a card comes from", () => {
    const sample: Record<string, string> = {
      E_DEVAN_LIVESTREAM: "a web page",
      E_DEVAN_JUNK: "an email",
      E_DEVAN_THREAT: "a message",
      E_TESS_VOICEMAIL: "a voicemail",
      E_HEARTH_UNLOCK_112: "a log entry",
      E_DOORBELL_109: "a photo",
      E_TESS_PHOTO: "a photo",
      E_POLICE_REPORT: "a document",
      E_NO_PILLS: "a recording",
      E_NETWORK_ENDPOINT: "a settings page",
      E_TESS_RIDESHARE: "a calendar entry",
      E_MARCUS_SLIP: "a message",
      "tally:day:749": "a document",
      "pulse_2025-12-14": "a log entry",
    };
    for (const [id, kind] of Object.entries(sample))
      expect(sourceKindOf(id), id).toBe(kind);
    expect(sourceKindOf("no-such-card")).toBeNull();
  });
});

describe("a fact shown in more than one place counts from each of them", () => {
  // Pairs of (blank, other card) where the other card shows the same fact.
  const equivalents: [string, number, string][] = [
    ["D1.2", 0, "priya_scratch"],
    ["D1.2", 2, "E_PRIYA_NOTES"],
    ["D2.2", 1, "pulse_2025-12-14"],
    ["D5.2", 3, "web_team"],
    ["D6.1", 1, "E_KEYNOTE_WATCH"],
  ];
  test("each equivalent source is an accepted card", () => {
    for (const [page, i, id] of equivalents)
      expect(slotAccepts(slotOf(page, i), id), `${page} ${id}`).toBe(true);
  });

  test("the founder counts from the console's About page or the web team page", () => {
    const founder = slotOf("D5.2", 3);
    for (const id of ["E_ABOUT_AFTERWORD", "web_team"]) {
      expect(slotAccepts(founder, id)).toBe(true);
      expect(contentById[id].body).toMatch(/Founde[rd]/);
      expect(contentById[id].body).toContain("Kessler");
    }
  });

  test("equivalent sources state the answer card's own value", () => {
    const deletionClock = /1:47/;
    expect(contentById.E_DELETED_147.body).toMatch(deletionClock);
    expect(contentById.priya_scratch.body).toMatch(deletionClock);
    const death = /1:00\s*[–-]\s*1:40/;
    expect(contentById.E_POLICE_REPORT.body).toMatch(death);
    expect(contentById.E_PRIYA_NOTES.body).toMatch(death);
    const deep = contentById.E_SLEEP_DEC14.body.match(/Deep sleep: [^\n]+/)![0];
    expect(healthDayItem("2025-12-14")!.body).toContain(deep);
    const face = (id: string) => contentById[id].body.includes("Marcus Hale");
    expect(face("E_MARCUS_AVATAR") && face("E_KEYNOTE_WATCH")).toBe(true);
  });

  test("a page still solves with each equivalent source in place of the answer", () => {
    for (const [page, i, id] of equivalents) {
      const d = deductions.find((x) => x.id === page)!;
      const answers = answersWith(d, (s, j) => (j === i ? id : s.answer));
      expect(checkDeduction(d, answers), `${page} ${id}`).toBe(true);
    }
  });
});

describe("solving with alternative cards", () => {
  function atChapter(chapter: number, evidence: string[]) {
    useGame.setState({
      ...chapterStartState(chapter, initialData()),
      started: true,
      evidence,
      pinCards: {},
    });
  }

  test("every page solves with its last accepted card for each blank", () => {
    for (const chapter of [1, 2, 3, 4, 5, 6]) {
      const pages = deductions.filter((d) => d.chapter === chapter);
      const picks = pages.flatMap((d) =>
        answersWith(d, (s) => acceptedCards(s).at(-1)!).filter(
          (_, i) => d.slots[i].type === "card",
        ),
      );
      const base = chapterStartState(chapter, initialData());
      atChapter(chapter, [
        ...base.evidence.filter(
          (id) => !pages.some((d) => d.slots.some((s) => s.answer === id)),
        ),
        ...picks,
      ]);
      for (const d of pages) {
        const answers = answersWith(d, (s) => acceptedCards(s).at(-1)!);
        expect(state().solve(d.id, answers), d.id).toBe(true);
      }
    }
  });

  test("an accepted card that is not pinned does not count", () => {
    atChapter(1, []);
    const d = deductions.find((x) => x.id === "D1.1")!;
    expect(
      state().solve(
        d.id,
        answersWith(d, (s) => s.answer),
      ),
    ).toBe(false);
    state().pin("E_NO_PILLS");
    useGame.setState({ evidence: [...state().evidence, "memo_8"] });
    expect(
      state().solve(
        d.id,
        answersWith(d, (s) => s.answer),
      ),
    ).toBe(false);
    expect(
      state().solve(
        d.id,
        answersWith(d, (s, i) => (i === 0 ? "memo_8" : s.answer)),
      ),
    ).toBe(true);
  });
});

describe("restored files keep their deletion record", () => {
  test("a restored batch file shows its deletion time in Properties and on its card", () => {
    const base = chapterStartState(1, initialData());
    const view = viewOf({
      ...base,
      restoredFiles: deletedBatch.map((f) => f.id),
    } as Parameters<typeof viewOf>[0]);
    const restored = visibleFiles(view).filter((n) =>
      deletedBatch.some((f) => n.path === `${f.folder}\\${f.name}`),
    );
    expect(restored.length).toBe(deletedBatch.length);
    for (const node of restored) {
      const rows = Object.fromEntries(nodeProperties(node).rows);
      expect(rows["Date deleted"]).toBe("Feb 7, 2026 · 1:47 AM");
      expect(rows["Restored from"]).toBe("Recycle Bin");
      expect(slotAccepts(slotOf("D1.2", 0), nodeItem(node).id)).toBe(true);
    }
  });
});

describe("cards pinned in an existing save still count", () => {
  const fixture = JSON.parse(
    readFileSync(join(__dirname, "fixtures", "checkpoint-pins.json"), "utf8"),
  ) as { evidence: string[]; deductionsSolved: string[] };

  test("every page the checkpoint had solved is satisfied by its pins", () => {
    for (const id of fixture.deductionsSolved) {
      const d = deductions.find((x) => x.id === id)!;
      for (const s of d.slots)
        if (s.type === "card")
          expect(
            fixture.evidence.some((e) => slotAccepts(s, e)),
            `${id} ${s.answer}`,
          ).toBe(true);
    }
    // Batch files pinned straight from the bin are deletion-time cards.
    const deletion = slotOf("D1.2", 0);
    const fromBin = fixture.evidence.filter((e) => e.startsWith("file:"));
    expect(fromBin.length).toBeGreaterThan(0);
    for (const e of fromBin) expect(slotAccepts(deletion, e)).toBe(true);
    expect(slotAccepts(slotOf("D1.1", 0), "memo_8")).toBe(true);
  });

  // The owner's own files, when a local read-only copy is present.
  const backup = join(
    __dirname,
    "..",
    ".scratch",
    "owner-save-backup-2026-11-09",
  );
  test.runIf(existsSync(backup))(
    "the owner's autosave and checkpoint still load into a valid state",
    () => {
      for (const name of ["autosave.json", "chapter5.json"]) {
        const save = JSON.parse(readFileSync(join(backup, name), "utf8"));
        useGame.setState({ ...initialData() });
        expect(state().load(save), name).toBe(true);
        const s = state();
        expect(s.chapter).toBe(save.state.chapter);
        // Pins of items the content cut removed are dropped on load
        // (tests/content-cut.test.ts); every other pin is kept, in order.
        expect(s.evidence).toEqual(
          save.state.evidence.filter((id: string) => !isRetiredId(id)),
        );
        for (const d of deductions.filter((x) =>
          s.deductionsSolved.includes(x.id),
        ))
          for (const slot of d.slots)
            if (slot.type === "card")
              expect(s.evidence.some((e) => slotAccepts(slot, e))).toBe(true);
      }
    },
  );
});
