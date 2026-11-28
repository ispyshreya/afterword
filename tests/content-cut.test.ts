// Round 14 content cut (C1): the archive keeps what the story needs plus a
// few ordinary items around each required one, and nothing else. This file
// proves it against the pre-cut snapshot (tests/fixtures/content-before-cut
// .json: ids, metadata and hashes, no text). Ids and counts only.
import {
  backmaskFiles,
  backmaskNote,
  contactsFiles,
  darkPhotoFiles,
  laptopNote,
  nightShotsNote,
  recoveredFiles,
  timedNotes,
  versionsNote,
  darkNote,
} from "../src/content/recovered";
import { loginsNote, resetExport } from "../src/content/accounts";
import { nightInOrder } from "../src/content/corkboard";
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
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import before from "./fixtures/content-before-cut.json";
import ownerPins from "./fixtures/checkpoint-pins.json";
import ownerIds from "./fixtures/checkpoint-ids.json";
import { content, contentById } from "../src/content";
import { browserHistory } from "../src/content/browser";
import {
  deletedBatch,
  deletedFolders,
  deletionBatchCardIds,
  BATCH_COUNT,
} from "../src/content/recycle";
import { acceptedCards, deductions } from "../src/content/deductions";
import { pinnedCard } from "../src/content/pins";
import { healthDayItem } from "../src/content/health";
import { ContentItem } from "../src/content/types";
import { RECUT_EPISODES, retimed, reworded } from "./round15-rewording";
import { isRetiredId } from "../src/engine/state/retiredIds";
import { initialData, useGame } from "../src/engine/state/store";
import { logicSources, requiredContent } from "./required-content";

type Meta = [
  hash: string,
  app: string,
  folder: string,
  fileFolder: string,
  date: string,
  kind: string,
];
const old = before.content as unknown as Record<string, Meta>;
const hash = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
/** An item as it was at the cut: owner-requested rewordings undone. */
const atCut = (c: ContentItem) => {
  const change = reworded[c.id];
  if (!change) return c;
  expect(c.body, c.id).toContain(change[1]);
  const body = c.body.replace(change[1], () => change[0]);
  return retimed[c.id]
    ? { ...c, body, duration: retimed[c.id] }
    : { ...c, body };
};
const day = (d: string) => Date.parse(d.slice(0, 10) + "T00:00:00Z") / 864e5;
/** Monday of the item's week. */
const week = (d: string) => {
  const t = day(d);
  return t - ((new Date(t * 864e5).getUTCDay() + 6) % 7);
};
/** What kind of thing an item is, for "same type" decoys. */
const typeOf = (app: string, folder: string) =>
  app === "Postbox"
    ? folder === "Drafts"
      ? "draft"
      : folder === "Rules"
        ? "mail rule"
        : "mail"
    : app === "Waveline"
      ? folder === "Voice memos"
        ? "voice memo"
        : "recording"
      : app;
/**
 * Types whose required items are one-of-a-kind records with nothing of the
 * same type to stand beside them (exception rule): a supervisor chat line,
 * the day-count sheet, an order, a device log, a process, a sleep or heart
 * record, a console page, the corkboard and the deleted-batch record. The
 * Recycle Bin batch is one record of 312 files (see the batch tests).
 */
const UNIQUE = new Set([
  "Chat",
  "Tally",
  "MedDrop",
  "Hearth Home",
  "Processes",
  "Pulse",
  "Console Settings",
  "Corkboard",
  "Recycle Bin",
  "recording",
]);
const batchIds = new Set(deletedBatch.map((f) => f.contentRef));
const required = new Set(before.required);
/** Before the cut: every ordinary item (not required, not a batch file). */
const oldItems = Object.entries(old)
  .filter(([id]) => !batchIds.has(id) && !id.startsWith("rb_"))
  .map(([id, [, app, folder, fileFolder, date, kind]]) => ({
    id,
    app,
    folder,
    fileFolder,
    date,
    kind,
    type: typeOf(app, folder),
  }));
const kept = new Set(content.map((c) => c.id));
const keptOrdinary = oldItems.filter(
  (i) => kept.has(i.id) && !required.has(i.id),
);

describe("required content survives the cut", () => {
  test("every item the game needed before the cut is still here, unchanged", () => {
    expect(required.size).toBeGreaterThan(100);
    for (const id of required) {
      expect(contentById[id], id).toBeDefined();
      expect(hash(atCut(contentById[id])), id).toBe(old[id][0]);
    }
  });

  test("the required set rebuilt from today's code and content needs nothing that was cut", () => {
    const now = requiredContent();
    for (const id of required) expect(now.has(id), id).toBe(true);
    // Any id the game logic or a UI check names that existed before the cut
    // must still exist (a reference to a cut item would fail here).
    const literal = /["'`]([A-Za-z0-9_.\-]+)["'`]/g;
    for (const { path, text } of logicSources())
      for (const m of text.matchAll(literal))
        if (old[m[1]] && !m[1].startsWith("rb_"))
          expect(contentById[m[1]], `${path}: ${m[1]}`).toBeDefined();
  });

  test("every card a deduction accepts can still be pinned", () => {
    const batchPins = new Set(deletionBatchCardIds);
    for (const d of deductions)
      for (const slot of d.slots)
        if (slot.type === "card")
          for (const id of acceptedCards(slot))
            expect(
              !!contentById[id] ||
                batchPins.has(id) ||
                /^tally:day:\d+$/.test(id) ||
                !!healthDayItem(id.replace(/^pulse_/, "")),
              `${d.id} ${id}`,
            ).toBe(true);
  });
});

/** Files added after the cut, for the desktop puzzles and the watched desktop (Round 15). */
const addedSinceCut = new Set(
  [
    ...recoveredFiles,
    laptopNote,
    ...timedNotes,
    ...backmaskFiles,
    backmaskNote,
    ...darkPhotoFiles,
    nightShotsNote,
    ...contactsFiles,
    versionsNote,
    darkNote,
    nightInOrder,
    loginsNote,
    resetExport,
  ].map((i) => i.id),
);

describe("the cut only removes", () => {
  test("only the desktop puzzles' own files were added since the cut", () => {
    expect(
      content
        .filter((c) => !old[c.id])
        .map((c) => c.id)
        .sort(),
    ).toEqual([...addedSinceCut].sort());
  });

  test("every kept item is byte-identical to its pre-cut self, and nothing is new", () => {
    // Round 15 desktop puzzles added their own files (content/recovered.ts).
    for (const c of content.filter((i) => !addedSinceCut.has(i.id))) {
      expect(old[c.id], c.id).toBeDefined();
      expect(hash(atCut(c)), c.id).toBe(old[c.id][0]);
    }
    const history = before.history as unknown as Record<
      string,
      [string, string]
    >;
    for (const v of browserHistory) {
      expect(history[v.id], v.id).toBeDefined();
      expect(hash(v), v.id).toBe(history[v.id][0]);
    }
  });

  test("the Recycle Bin batch keeps all 312 files exactly as they were", () => {
    expect(deletedBatch).toHaveLength(BATCH_COUNT);
    expect(BATCH_COUNT).toBe(312);
    for (const f of deletedBatch)
      expect(hash(f), f.id).toBe(
        (before.batch as Record<string, string>)[f.id],
      );
    // The bin lists the batch as its folders; together they hold every file.
    const folders = deletedFolders(deletedBatch);
    expect(folders.reduce((n, d) => n + d.files.length, 0)).toBe(312);
    expect(folders.length).toBeLessThanOrEqual(8);
  });

  test("the cut removed most of the ordinary archive", () => {
    expect(Object.keys(old)).toHaveLength(1700);
    expect(content.length).toBeLessThan(300);
    expect(browserHistory.length).toBeLessThan(40);
  });
});

describe("Round 16 episode length cut", () => {
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  /** Numbers and mid-sentence capitalised words: dates, names, places. */
  const terms = (s: string) => [
    ...new Set([
      ...(s.match(/\b\d+\b/g) ?? []),
      ...(s.match(/(?<=[a-z,] )[A-Z][A-Za-z]+/g) ?? []),
    ]),
  ];
  const recut = Object.entries(RECUT_EPISODES);

  test("each recut recording is 40 to 50 percent shorter, script included", () => {
    expect(recut).toHaveLength(4);
    for (const [id, was] of recut) {
      const cut = 1 - words(contentById[id].body) / words(was.body);
      expect(cut, id).toBeGreaterThanOrEqual(0.4);
      expect(cut, id).toBeLessThanOrEqual(0.5);
      expect(contentById[id.replace("episode", "script")].body, id).toContain(
        contentById[id].body,
      );
    }
  });

  test("each recut recording keeps every number and name it had", () => {
    for (const [id, was] of recut)
      for (const t of terms(was.body))
        expect(contentById[id].body, `${id} ${t}`).toContain(t);
  });

  test("recording length follows the transcript at the earlier speaking pace", () => {
    for (const [id, was] of recut) {
      const c = contentById[id];
      const expected = (was.duration * words(c.body)) / words(was.body);
      expect(c.duration, id).toBeLessThan(was.duration);
      expect(Math.abs(c.duration! - expected) / expected, id).toBeLessThan(0.1);
      expect(contentById[id.replace("episode", "script")].duration).toBe(
        c.duration,
      );
    }
  });
});

describe("decoys: two or three ordinary items around each required one", () => {
  const requiredOld = oldItems.filter((i) => required.has(i.id));
  const decoyable = requiredOld.filter(
    (r) => !UNIQUE.has(r.type) && day(r.date) >= day("2023-01-01"),
  );

  test("each required item has same-type ordinary items in its week, or the nearest ones when its week had too few", () => {
    expect(decoyable.length).toBeGreaterThan(30);
    for (const r of decoyable) {
      const sameType = (i: (typeof oldItems)[number]) =>
        i.type === r.type && !required.has(i.id);
      const inWeek = (i: (typeof oldItems)[number]) =>
        week(i.date) === week(r.date);
      const near = (i: (typeof oldItems)[number]) =>
        Math.abs(day(i.date) - day(r.date)) <= 31;
      const weekBefore = oldItems.filter((i) => sameType(i) && inWeek(i));
      const window = weekBefore.length >= 2 ? inWeek : near;
      const available = oldItems.filter((i) => sameType(i) && window(i));
      const decoys = keptOrdinary.filter((i) => sameType(i) && window(i));
      expect(decoys.length, r.id).toBeGreaterThanOrEqual(
        Math.min(2, available.length),
      );
    }
  });

  test("no week keeps more than three ordinary items per required item of a type", () => {
    // A decoy is one item, or one exchange: a burst of texts on one day in
    // one thread, or the opening messages of one mail thread.
    const unitOf = (i: (typeof oldItems)[number]) =>
      i.app === "Relay"
        ? `${i.folder}|${i.date.slice(0, 10)}`
        : /^mail_\d+_\d+$/.test(i.id)
          ? i.id.split("_")[1]
          : i.id;
    const weeks = new Map<string, { req: number; kept: Set<string> }>();
    for (const r of decoyable) {
      const key = r.type + "|" + week(r.date);
      const w = weeks.get(key) ?? { req: 0, kept: new Set<string>() };
      w.req++;
      weeks.set(key, w);
    }
    for (const i of keptOrdinary)
      weeks.get(i.type + "|" + week(i.date))?.kept.add(unitOf(i));
    for (const [key, w] of weeks)
      expect(w.kept.size, key).toBeLessThanOrEqual(3 * w.req);
  });

  test("every kept ordinary item stands beside a required one", () => {
    const reqOld = requiredOld;
    const listedContacts = [
      "Tess",
      "Devan",
      "Mom",
      "Dr. Lena Okafor",
      "Sam",
      "low tide crew",
      "unknown number",
    ];
    for (const i of keptOrdinary) {
      const reasons = [
        // Same type, same week (or within a month when the week was empty).
        reqOld.some(
          (r) => r.type === i.type && Math.abs(day(r.date) - day(i.date)) <= 31,
        ) && "near a required item",
        // Its folder holds a required item, so the folder never points at it.
        reqOld.some((r) => r.app === i.app && r.folder === i.folder) &&
          "folder neutrality",
        !!i.fileFolder &&
          reqOld.some((r) => r.fileFolder === i.fileFolder) &&
          "file-folder neutrality",
        // A file kind a required file has (a video is never the only video).
        i.app === "My Files" &&
          reqOld.some((r) => r.app === "My Files" && r.kind === i.kind) &&
          "kind neutrality",
        // Every contact the message app lists keeps a conversation.
        i.app === "Relay" &&
          listedContacts.includes(i.folder) &&
          "listed contact",
      ].filter(Boolean);
      expect(reasons.length, i.id).toBeGreaterThan(0);
    }
  });

  test("no folder or file kind that holds a required item is left with only that item", () => {
    for (const r of requiredOld.filter((x) => !UNIQUE.has(x.type))) {
      const folder = oldItems.filter(
        (i) => i.app === r.app && i.folder === r.folder && !required.has(i.id),
      );
      if (!folder.length) continue;
      expect(
        folder.filter((i) => kept.has(i.id)).length,
        `${r.app} ${r.folder}`,
      ).toBeGreaterThanOrEqual(Math.min(2, folder.length));
    }
  });
});

describe("saves made before the cut", () => {
  beforeEach(() => useGame.setState({ ...initialData(), started: true }));

  test("retired ids are recognised and kept ids are not", () => {
    for (const id of Object.keys(old))
      expect(isRetiredId(id), id).toBe(!contentById[id]);
    for (const id of [
      "chat:3",
      "tally:day:749",
      "frame_delivery",
      "hearth:Front Door",
    ])
      expect(isRetiredId(id), id).toBe(false);
  });

  test("an old checkpoint's ids load: retired ones are dropped, a pinned production file becomes its file card", () => {
    const rawFile = deletedBatch.find(
      (f) => f.contentRef === f.id && !contentById[f.id],
    )!;
    const save = {
      ...initialData(),
      chapter: 5,
      deductionsSolved: ownerPins.deductionsSolved,
      evidence: [...ownerPins.evidence, rawFile.id],
      openedFiles: Object.fromEntries(
        ownerIds.openedFiles.map((id, i) => [id, i]),
      ),
      photosTagged: ownerIds.photosTagged,
      tags: Object.fromEntries(ownerIds.tagged.map((id) => [id, "Personal"])),
    };
    expect(useGame.getState().load(save)).toBe(true);
    const s = useGame.getState();
    for (const id of [
      ...s.evidence,
      ...Object.keys(s.openedFiles),
      ...s.photosTagged,
      ...Object.keys(s.tags),
    ])
      expect(isRetiredId(id), id).toBe(false);
    // Kept pins stay, in order.
    expect(s.evidence.slice(0, -1)).toEqual(
      ownerPins.evidence.filter((id) => !isRetiredId(id)),
    );
    // Every content pin still shows as a card (file pins carry their own
    // card in a real save; this fixture holds ids only).
    for (const id of s.evidence.filter((x) => !!contentById[x]))
      expect(pinnedCard(id, s.pinCards), id).not.toBeNull();
    const card = "file:" + rawFile.folder + "\\" + rawFile.name;
    expect(s.evidence).toContain(card);
    expect(deletionBatchCardIds).toContain(card);
    expect(s.deductionsSolved).toEqual(ownerPins.deductionsSolved);
    // Opened files that survived the cut keep their times.
    for (const id of ownerIds.openedFiles)
      if (contentById[id]) expect(s.openedFiles[id], id).toBeDefined();
  });

  // The owner's own files, when a local read-only copy is present. They are
  // copied to a temporary folder first and read from there.
  const backup = join(
    __dirname,
    "..",
    ".scratch",
    "owner-save-backup-2026-11-09",
  );
  const temp = existsSync(backup) ? mkdtempSync(join(tmpdir(), "aw-cut-")) : "";
  afterAll(() => {
    if (temp) rmSync(temp, { recursive: true, force: true });
  });
  test.runIf(existsSync(backup))(
    "the owner's checkpoint and autosave load with no retired ids and every solved page still covered",
    () => {
      for (const name of ["chapter5.json", "autosave.json"]) {
        copyFileSync(join(backup, name), join(temp, name));
        const save = JSON.parse(readFileSync(join(temp, name), "utf8"));
        useGame.setState({ ...initialData() });
        expect(useGame.getState().load(save), name).toBe(true);
        const s = useGame.getState();
        expect(s.chapter, name).toBe(save.state.chapter);
        expect(s.deductionsSolved, name).toEqual(save.state.deductionsSolved);
        for (const id of [
          ...s.evidence,
          ...Object.keys(s.openedFiles),
          ...s.photosTagged,
        ])
          expect(isRetiredId(id), `${name} ${id}`).toBe(false);
        for (const id of s.evidence)
          expect(pinnedCard(id, s.pinCards), `${name} ${id}`).not.toBeNull();
        // Each solved page's card blanks are still covered by pinned cards.
        for (const d of deductions.filter((x) =>
          s.deductionsSolved.includes(x.id),
        ))
          for (const slot of d.slots)
            if (slot.type === "card" && !slot.answer.startsWith("E_MARCUS"))
              expect(
                acceptedCards(slot).some((c) => s.evidence.includes(c)),
                `${name} ${d.id}`,
              ).toBe(true);
      }
    },
  );
});
