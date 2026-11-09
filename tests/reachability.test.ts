import { describe, expect, it } from "vitest";
import { content } from "../src/content";
import { ContentItem } from "../src/content/types";
import { deductions } from "../src/content/deductions";
import {
  ChatDelivery,
  chatDeliveries,
  replyQuestionOpen,
} from "../src/content/pins";
import {
  appItems,
  browsableApps,
  flagSources,
  PlayerView,
  viewOf,
} from "../src/content/visibility";
import { toolsForChapter } from "../src/engine/systems/tools";

/**
 * Reachability (roadmap 1.9). For every deduction, every card it needs must be
 * visible in that card's own app at or before the deduction's chapter, using
 * only the tools and flags a player can have by then. Chapters 6 and 7 are
 * checked a second time with every lockdown tool disabled.
 */

type Fixture = {
  source: readonly ContentItem[];
  deliveries: readonly ChatDelivery[];
};
const real: Fixture = { source: content, deliveries: chatDeliveries };

/** Deductions solved when the player starts on deduction `upTo` (or reaches the end of `chapter`). */
function solvedBefore(chapter: number, upTo?: string) {
  const ordered = deductions;
  const out: string[] = [];
  for (const d of ordered) {
    if (d.chapter > chapter) break;
    if (d.id === upTo) break;
    out.push(d.id);
  }
  return out;
}

/** Player state at a chapter: tools from progression, flags a player can have set by then. */
function viewAt(
  chapter: number,
  solved: string[],
  carriedFlags: string[],
  lockdown: boolean,
): PlayerView {
  let flags = [...carriedFlags];
  const make = () =>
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
  // Grant every flag the player could set with what is available, to a fixpoint.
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

/** Every chapter's view for a player working towards `target` (a deduction id). */
function progression(
  target: { chapter: number; id?: string },
  lockdownFrom: number | null,
) {
  const views: PlayerView[] = [];
  let flags: string[] = [];
  for (let c = 0; c <= target.chapter; c++) {
    const solved =
      c === target.chapter ? solvedBefore(c, target.id) : solvedBefore(c);
    const lockdown = lockdownFrom !== null && c >= lockdownFrom;
    const view = viewAt(c, solved, flags, lockdown);
    views.push(view);
    // Flags earned before lockdown survive it.
    flags = [...view.flags];
  }
  return views;
}

function visibleIn(app: string, id: string, v: PlayerView, f: Fixture) {
  return appItems(app, v, f.source).some((i) => i.id === id);
}
function visibleAnywhere(id: string, v: PlayerView, f: Fixture) {
  return browsableApps.some((app) => visibleIn(app, id, v, f));
}

/** Why a card cannot be reached, or null when it can. */
function unreachable(
  cardId: string,
  views: PlayerView[],
  f: Fixture,
): string | null {
  const delivery = f.deliveries.find((d) => d.evidenceId === cardId);
  if (delivery) {
    const delivered = views.some(
      (v) =>
        v.chapter >= delivery.fromChapter &&
        ((delivery.reply && replyQuestionOpen(v.chapter)) ||
          // Said inside an exchange the chapter's own rules start.
          (delivery.inBeat && v.chapter === delivery.fromChapter) ||
          (delivery.onOpen ?? []).some((file) => visibleAnywhere(file, v, f)) ||
          (delivery.playback && visibleAnywhere(delivery.playback.file, v, f))),
    );
    return delivered ? null : `${cardId}: chat line is never delivered`;
  }
  const item = f.source.find((i) => i.id === cardId);
  if (!item) return `${cardId}: no such item`;
  return views.some((v) => visibleIn(item.app, cardId, v, f))
    ? null
    : `${cardId}: never visible in ${item.app}`;
}

function failures(f: Fixture, lockdownFrom: number | null, minChapter = 0) {
  const out: string[] = [];
  for (const d of deductions) {
    if (d.chapter < minChapter) continue;
    const views = progression(d, lockdownFrom);
    for (const slot of d.slots)
      if (slot.type === "card") {
        const why = unreachable(slot.answer, views, f);
        if (why) out.push(`${d.id} ${why}`);
      }
  }
  return out;
}

/** Items the final chapter's volume prompt depends on, by neutral id. */
const finalChapterInputs: { id: string; app: string }[] = [
  { id: "outro", app: "Waveline" },
  { id: "photo_jetty", app: "Snapshots" },
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({ id: "episode" + n, app: "Waveline" })),
  { id: "E_DAY749", app: "Tally" },
  { id: "listener", app: "My Files" },
];

describe("reachability", () => {
  it("every deduction card is visible in its app by its chapter", () => {
    expect(failures(real, null)).toEqual([]);
  });

  it("chapters 6 and 7 stay solvable with every lockdown tool disabled", () => {
    expect(failures(real, 6, 6)).toEqual([]);
  });

  it("final-chapter inputs are visible at chapter 7, with and without lockdown", () => {
    for (const lockdownFrom of [null, 6]) {
      const views = progression({ chapter: 7 }, lockdownFrom),
        last = views[views.length - 1];
      const missing = finalChapterInputs.filter(
        (x) => !visibleIn(x.app, x.id, last, real),
      );
      expect(missing.map((m) => m.id)).toEqual([]);
    }
  });

  it("tool and flag model matches progression", () => {
    const v1 = progression({ chapter: 1 }, null)[1];
    expect(v1.tool("Recovery")).toBe(true);
    const v6 = progression({ chapter: 6 }, 6)[6];
    expect(v6.tool("Process & Log Viewer")).toBe(false);
    expect(v6.tool("Show Hidden")).toBe(false);
  });

  describe("fails when a clue is made invisible (broken fixtures)", () => {
    const cards = deductions.flatMap((d) =>
      d.slots.flatMap((s) =>
        s.type === "card" ? [{ deduction: d, card: s.answer }] : [],
      ),
    );
    const appOf = (id: string) => content.find((i) => i.id === id)?.app;
    // A card shown by an ordinary list app (not a fixed single-sheet view).
    const contentCard = cards.find((c) =>
      ["Relay", "Postbox", "Driftwood", "Snapshots", "My Files"].includes(
        appOf(c.card) ?? "",
      ),
    )!;
    const broken = (patch: Partial<ContentItem>): Fixture => ({
      source: content.map((i) =>
        i.id === contentCard.card ? { ...i, ...patch } : i,
      ),
      deliveries: chatDeliveries,
    });

    it("a card scheduled after its deduction's chapter", () => {
      const f = broken({ chapter: contentCard.deduction.chapter + 1 });
      expect(failures(f, null)).toEqual([
        `${contentCard.deduction.id} ${contentCard.card}: never visible in ${appOf(contentCard.card)}`,
      ]);
    });

    it("a card that needs a drive the player cannot mount yet", () => {
      expect(failures(broken({ requires: "mounted" }), null).length).toBe(1);
    });

    it("a card moved into an app whose list never includes it", () => {
      expect(failures(broken({ app: "Processes" }), null).length).toBe(1);
    });

    it("a chat line that is never delivered", () => {
      const line = chatDeliveries[0];
      const f: Fixture = {
        source: content,
        deliveries: chatDeliveries.map((d) =>
          d === line
            ? { ...d, reply: undefined, inBeat: undefined, fromChapter: 8 }
            : d,
        ),
      };
      expect(failures(f, null).some((x) => x.includes(line.evidenceId))).toBe(
        true,
      );
    });

    it("a tool-gated card would fail under lockdown", () => {
      // Diagnostics cards are found before lockdown. If one were needed
      // after it, the lockdown run must catch it.
      const card = cards.find((c) => appOf(c.card) === "Processes")!;
      expect(card).toBeTruthy();
      const asLate = { chapter: 6, id: undefined };
      expect(unreachable(card.card, progression(asLate, null), real)).toBe(
        null,
      );
      expect(
        unreachable(card.card, progression(asLate, 6).slice(6), real),
      ).not.toBe(null);
    });
  });
});
