// Leak guard: for every chapter's starting state, render each surface that
// lists people, files or research cards and check that nothing appears before
// the reveal schedule allows it. Allowlists use content ids only; the strings
// being guarded are read from content so this file carries no story prose.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { canon } from "../src/content/canon";
import { content, mountedDriveFiles, visibleContent } from "../src/content";
import { deductions } from "../src/content/deductions";
import { evidenceById } from "../src/content/evidence";
import { people, revealedPeople } from "../src/content/people";
import { corkCards, visibleCorkCards } from "../src/content/corkboard";
import { Knowledge } from "../src/content/reveal";
import { initialData, useGame } from "../src/engine/state/store";
import { PeopleTab, QuestionsTab } from "../src/apps/Notebook/Notebook";
import { IncidentReport } from "../src/apps/AppRouter";
import { CorkSurface } from "../src/apps/Corkboard/Corkboard";
import Driftwood from "../src/apps/Driftwood/Driftwood";
import Postbox from "../src/apps/Postbox/Postbox";
import AttachPicker from "../src/engine/os/AttachPicker";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { fsView } from "../src/content/filesystem";
import {
  appItems,
  closedNoteCards,
  viewOf,
} from "../src/content/visibility";
import {
  laptopNote,
  MISNAMED_FILE,
  MISNAMED_RECORDING,
  timedNote,
} from "../src/content/recovered";

const CHAPTERS = [0, 1, 2, 3, 4, 5, 6, 7];
type NameKey = keyof typeof canon.names;

// Earliest chapter start at which each name may appear on the guarded
// surfaces (null = never on these surfaces).
const nameFrom: Record<NameKey, number | null> = {
  wren: 0,
  marcus: 0,
  tess: 0,
  devan: 0,
  diane: 0,
  lena: 0,
  owen: 1,
  callie: 2,
  reyes: 2,
  voss: 2,
  kessler: 5,
  dunleavy: 7,
  priya: null,
};

// People cards and description lines allowed at each chapter start when the
// player has opened everything they could (cumulative).
const cardsFrom: Record<string, number> = {
  wren: 0,
  marcus: 0,
  diane: 0,
  tess: 0,
  devan: 0,
  lena: 0,
  priya: 0,
  owen: 1,
  callie: 2,
  reyes: 2,
  voss: 2,
  kessler: 5,
};
const linesFrom: Record<string, number> = {
  "wren.l1": 0,
  "marcus.l1": 0,
  "diane.l1": 0,
  "tess.l1": 0,
  "devan.l1": 0,
  "lena.l1": 0,
  "priya.l1": 0,
  "wren.l2": 1,
  "owen.l1": 1,
  "wren.l3": 2,
  "owen.l2": 2,
  "callie.l1": 2,
  "reyes.l1": 2,
  "voss.l1": 2,
  "wren.l4": 3,
  "devan.l2": 3,
  "devan.l3": 3,
  "owen.l3": 4,
  "tess.l2": 5,
  "tess.l3": 5,
  "callie.l2": 5,
  "kessler.l1": 5,
  "kessler.l2": 5,
  "tess.l4": 6,
  "reyes.l2": 6,
  "kessler.l3": 6,
  "priya.l2": 6,
  "marcus.l2": 7,
  "marcus.l3": 7,
};
// Cards a player with no exploration at all sees on the first day.
const firstMinuteCards = ["wren", "marcus", "diane", "tess", "devan", "lena"];

const corkFrom: Record<string, number> = {
  lantern: 0,
  season: 0,
  society: 0,
  interviews: 0,
  voss: 2,
  reyes: 2,
  bike: 4,
  jaillog: 4,
  care: 4,
  key: 5,
  talk: 5,
  missing: 5,
};

// Filenames that must not appear before the given chapter start.
const driveFiles = mountedDriveFiles(true).map((f) => f.title);
const fileFrom: [string, number][] = [
  ...driveFiles.map((t): [string, number] => [t, 99]),
  [evidenceById.E_TAPE_411.title, 2],
];

const allApps = [...new Set(content.map((c) => c.app))];
function flagsAt(chapter: number) {
  return [
    "consoleOpened",
    "desktopCataloged",
    "askedAbout0388",
    ...(chapter >= 1 ? ["vaultUnlocked", "recovered"] : []),
    ...(chapter >= 2 ? ["threadTagged"] : []),
    ...(chapter >= 4 ? ["showHidden"] : []),
  ];
}
/** The most a player could know at the moment chapter `n` begins. */
function maxStart(chapter: number): Knowledge & { chapter: number } {
  const flags = flagsAt(chapter);
  const opened = Object.fromEntries(
    allApps
      .flatMap((a) => visibleContent(a, chapter, flags))
      .map((i) => [i.id, 0]),
  );
  const solved = deductions.filter((d) => d.chapter < chapter);
  return {
    chapter,
    flags,
    deductionsSolved: solved.map((d) => d.id),
    evidence: solved.flatMap((d) =>
      d.slots.flatMap((s) => (s.type === "card" ? [s.answer] : [])),
    ),
    openedFiles: opened,
  };
}
/** A player who has explored nothing at the start of chapter `n`. */
function minStart(chapter: number): Knowledge & { chapter: number } {
  return { ...maxStart(chapter), flags: [], openedFiles: {}, evidence: [] };
}
function seed(k: Knowledge & { chapter: number }) {
  useGame.setState({
    ...initialData(),
    started: true,
    chapter: k.chapter,
    flags: [...k.flags],
    deductionsSolved: [...k.deductionsSolved],
    evidence: [...k.evidence],
    openedFiles: { ...k.openedFiles },
  });
  syncSnapshot();
}
const render = (el: Parameters<typeof renderToStaticMarkup>[0]) =>
  renderToStaticMarkup(el);
const allowedUpTo = (table: Record<string, number>, chapter: number) =>
  Object.keys(table)
    .filter((k) => table[k] <= chapter)
    .sort();

function assertNoEarlyStrings(html: string, chapter: number, surface: string) {
  for (const [key, from] of Object.entries(nameFrom) as [
    NameKey,
    number | null,
  ][]) {
    if (from === null || chapter < from)
      expect(
        html.includes(canon.names[key]),
        `${surface} ch${chapter} ${key}`,
      ).toBe(false);
  }
  for (const [file, from] of fileFrom)
    if (chapter < from)
      expect(html.includes(file), `${surface} ch${chapter} file`).toBe(false);
}

// Static rendering reads the store's server snapshot (its initial-state
// object), so mirror live state into it before each render.
function syncSnapshot() {
  Object.assign(useGame.getInitialState(), useGame.getState());
}
beforeEach(() => {
  useGame.setState(initialData());
  syncSnapshot();
});

describe("reveal schedule at each chapter start", () => {
  for (const chapter of CHAPTERS) {
    test(`chapter ${chapter}: People tab shows only scheduled cards and lines`, () => {
      const k = maxStart(chapter);
      const shown = revealedPeople(k);
      expect(shown.map((p) => p.id).sort()).toEqual(
        allowedUpTo(cardsFrom, chapter),
      );
      expect(shown.flatMap((p) => p.lines.map((l) => l.id)).sort()).toEqual(
        allowedUpTo(linesFrom, chapter),
      );
      const html = render(createElement(PeopleTab, { knowledge: k }));
      assertNoEarlyStrings(html, chapter, "people");
    });

    test(`chapter ${chapter}: Incident Report lists only known people`, () => {
      const k = maxStart(chapter);
      seed(k);
      const html = render(createElement(IncidentReport));
      const values = [...html.matchAll(/<option value="([a-z]+)"/g)].map(
        (m) => m[1],
      );
      const allowed = allowedUpTo(cardsFrom, chapter).filter(
        (id) => people.find((p) => p.id === id)!.reportable,
      );
      expect(values.sort()).toEqual(allowed);
      assertNoEarlyStrings(html, chapter, "report");
    });

    test(`chapter ${chapter}: Corkboard shows only scheduled cards`, () => {
      const k = maxStart(chapter);
      expect(
        visibleCorkCards(k)
          .map((c) => c.id)
          .sort(),
      ).toEqual(allowedUpTo(corkFrom, chapter));
      const html = render(createElement(CorkSurface, { knowledge: k }));
      assertNoEarlyStrings(html, chapter, "corkboard");
    });

    test(`chapter ${chapter}: attachment pickers list nothing before a drive is mounted`, () => {
      seed(maxStart(chapter));
      const picker = render(
        createElement(AttachPicker, {
          value: [],
          onChange: () => {},
          defaultOpen: true,
        }),
      );
      expect(picker).not.toContain('type="checkbox"');
      assertNoEarlyStrings(picker, chapter, "picker");
      const tips = render(
        createElement(Driftwood, { initialPage: "web_tips" }),
      );
      expect(tips).toContain("Attach…");
      assertNoEarlyStrings(tips, chapter, "tips");
    });

    test(`chapter ${chapter}: Questions tab shows open questions without answers`, () => {
      seed(minStart(chapter));
      const html = render(createElement(QuestionsTab));
      assertNoEarlyStrings(html, chapter, "questions");
      for (const d of deductions.filter((x) => x.chapter === chapter))
        for (const slot of d.slots)
          if (slot.type === "card")
            expect(html, `${d.id} card`).not.toContain(
              evidenceById[slot.answer].title,
            );
          else
            for (const option of slot.options)
              expect(html, `${d.id} word`).not.toContain(`>${option}<`);
    });

    test(`chapter ${chapter}: Postbox Drafts view reveals nothing early`, () => {
      seed(maxStart(chapter));
      const drafts = visibleContent(
        "Postbox",
        chapter,
        flagsAt(chapter),
      ).filter((i) => i.folder === "Drafts");
      expect(drafts.length).toBeGreaterThanOrEqual(3);
      for (const d of drafts) {
        const html = render(
          createElement(Postbox, {
            initialFolder: "Drafts",
            initialSelected: d.id,
          }),
        );
        expect(html).toContain("Attach…");
        assertNoEarlyStrings(html, chapter, "drafts");
      }
    });
  }
});

test("first-minute People tab shows only the cast met on the first screens", () => {
  expect(
    revealedPeople(minStart(0))
      .map((p) => p.id)
      .sort(),
  ).toEqual([...firstMinuteCards].sort());
  expect(
    revealedPeople(minStart(0)).flatMap((p) => p.lines.map((l) => l.id)),
  ).toEqual(firstMinuteCards.map((id) => id + ".l1"));
});

test("attachment picker lists exactly the mounted drive once it is mounted", () => {
  seed(maxStart(7));
  useGame.setState({ mounted: true });
  syncSnapshot();
  const html = render(
    createElement(AttachPicker, {
      value: [],
      onChange: () => {},
      defaultOpen: true,
    }),
  );
  for (const title of driveFiles) expect(html).toContain(title);
  expect(html.match(/type="checkbox"/g)?.length).toBe(driveFiles.length);
});

test("the research board's records card arrives with the voicemail's chapter", () => {
  const card = corkCards.find((c) => c.id === "missing")!;
  expect(card.body).toMatch(/still listed in the 2009 missing-persons records/);
  expect(corkFrom.missing).toBe(evidenceById.E_TESS_VOICEMAIL.chapter);
});

test("every reveal table entry refers to real content", () => {
  for (const p of people) expect(cardsFrom[p.id], p.id).toBeTypeOf("number");
  for (const l of people.flatMap((p) => p.lines))
    expect(linesFrom[l.id], l.id).toBeTypeOf("number");
  for (const c of corkCards) expect(corkFrom[c.id], c.id).toBeTypeOf("number");
  for (const c of corkCards)
    if (c.opens) expect(evidenceById[c.opens], c.id).toBeDefined();
});

test("the desktop puzzles' files keep to their chapters", () => {
  for (const c of CHAPTERS) {
    const v = viewOf(chapterStartState(c, initialData()));
    const has = (app: string, id: string) =>
      appItems(app, v).some((i) => i.id === id);
    expect(fsView(v).files.some((f) => f.id === MISNAMED_FILE), `${c}`).toBe(
      c >= 2,
    );
    expect(has("Notes", laptopNote.id), `${c}`).toBe(c >= 2);
    // The recording shows once it has been found (in its own chapter).
    expect(has("Waveline", MISNAMED_RECORDING), `${c}`).toBe(c >= 3);
    // The note is a closed card in its chapter, then open from the next.
    expect(closedNoteCards(v).length > 0, `${c}`).toBe(c === 5);
    expect(has("Notes", timedNote.id), `${c}`).toBe(c >= 6);
  }
});
