// Chapter 5 previous-versions puzzle: Properties > Previous versions lists
// a document's earlier saves, newest first; opening one reads it read-only;
// restoring puts it in place and keeps what it replaced, so nothing is ever
// lost. The puzzle arrives with its chapter, follows the puzzle hook rule,
// and older saves and Chapter Select stay completable. Ids and mechanics
// only; no story prose.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById, revealedFlag } from "../src/content";
import {
  CONTACTS_DRAFT,
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
  CONTACTS_FIRST_SAVE,
  versionsNote,
} from "../src/content/recovered";
import {
  currentVersion,
  LATEST_SAVE,
  restoredVersion,
  saveOf,
  versionHistories,
  versionsOf,
  VERSIONS_TOOL,
  versionKey,
} from "../src/content/versions";
import {
  DRAFT_VERSION_KEY,
  puzzles as ch5Puzzles,
  timedPuzzle,
  VERSIONS_SOLVED,
  versionsPuzzle,
} from "../src/content/chapters/ch5";
import { deductions } from "../src/content/deductions";
import { desktopFileNodes, newsKey, newsSources } from "../src/content/news";
import { fsView, HOME } from "../src/content/filesystem";
import { appItems, viewOf } from "../src/content/visibility";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import {
  chapterStartState,
  puzzleDots,
} from "../src/engine/state/startAtChapter";
import { missingMustDo } from "../src/engine/state/progression";
import { isFileItem, itemProperties } from "../src/engine/os/ContextMenu";
import { nodeProperties } from "../src/engine/os/openFile";
import { VersionsTab } from "../src/engine/os/VersionsTab";
import { openEarlierSave } from "./desktop-puzzles";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData() }));
const node = () =>
  fsView(viewOf(state())).files.find((f) => f.id === CONTACTS_FILE);
const tab = (fileId: string) => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(createElement(VersionsTab, { fileId }));
};

describe("the version list", () => {
  test("a file with earlier saves lists them newest first, not the one in place", () => {
    startAt(5);
    const rows = versionsOf(CONTACTS_FILE, state());
    expect(rows.map((r) => r.id)).toEqual([
      CONTACTS_DRAFT_SAVE,
      CONTACTS_FIRST_SAVE,
    ]);
    for (let i = 1; i < rows.length; i++)
      expect(rows[i - 1].date > rows[i].date).toBe(true);
    // Every earlier save is older than the save in place.
    const now = currentVersion(CONTACTS_FILE, state())!;
    for (const r of rows) expect(r.date < now.date).toBe(true);
    expect(rows.every((r) => r.name === node()!.name)).toBe(true);
  });

  test("every other file has none, and says so", () => {
    startAt(5);
    for (const i of content.filter((c) => isFileItem(c) && c.id !== CONTACTS_FILE))
      expect(versionsOf(i.id, state()), i.id).toEqual([]);
    const other = content.find((c) => c.app === "Notes" && c.chapter === 0)!;
    expect(tab(other.id)).toContain("There are no previous versions available.");
  });

  test("every file's Properties has the tab; messages and pages do not", () => {
    startAt(5);
    expect(nodeProperties(node()!).fileId).toBe(CONTACTS_FILE);
    const note = content.find((c) => c.app === "Notes" && c.chapter === 0)!;
    expect(itemProperties(note).fileId).toBe(note.id);
    const mail = content.find((c) => c.app === "Postbox")!;
    expect(itemProperties(mail).fileId).toBeUndefined();
    // A reading of a file is not a file of its own.
    expect(isFileItem(contentById[CONTACTS_DRAFT])).toBe(false);
  });

  test("the tab lists the versions with Open, Copy and Restore", () => {
    startAt(5);
    const html = tab(CONTACTS_FILE);
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain(`data-version="${CONTACTS_DRAFT_SAVE}"`);
    expect(html).toContain(`data-version="${CONTACTS_FIRST_SAVE}"`);
    for (const label of [">Open<", ">Copy<", ">Restore<"])
      expect(html).toContain(label);
    // Nothing is selected yet, so nothing can be acted on.
    expect(html.match(/disabled=""/g)).toHaveLength(3);
  });
});

describe("restoring", () => {
  test("a restored save goes in place and the one it replaced is listed", () => {
    startAt(5);
    const before = currentVersion(CONTACTS_FILE, state())!;
    state().restoreVersion(CONTACTS_FILE, CONTACTS_DRAFT_SAVE);
    expect(state().versionRestored[CONTACTS_FILE]).toBe(CONTACTS_DRAFT_SAVE);
    expect(currentVersion(CONTACTS_FILE, state())).toEqual(
      saveOf(CONTACTS_FILE, CONTACTS_DRAFT_SAVE),
    );
    const rows = versionsOf(CONTACTS_FILE, state()).map((r) => r.id);
    expect(rows).toEqual([LATEST_SAVE, CONTACTS_FIRST_SAVE]);
    expect(saveOf(CONTACTS_FILE, LATEST_SAVE)).toEqual(before);
  });

  test("restoring back leaves the file exactly as it was", () => {
    startAt(5);
    state().restoreVersion(CONTACTS_FILE, CONTACTS_FIRST_SAVE);
    state().restoreVersion(CONTACTS_FILE, LATEST_SAVE);
    expect(state().versionRestored).toEqual({});
    expect(state().renamed).toEqual({});
    expect(versionsOf(CONTACTS_FILE, state()).map((r) => r.id)).toEqual([
      CONTACTS_DRAFT_SAVE,
      CONTACTS_FIRST_SAVE,
    ]);
  });

  test("no version is ever lost: the list plus the one in place is every save", () => {
    startAt(5);
    const all = [
      ...versionHistories[CONTACTS_FILE].map((v) => v.id),
      LATEST_SAVE,
    ].sort();
    for (const id of all) {
      state().restoreVersion(CONTACTS_FILE, id);
      const listed = versionsOf(CONTACTS_FILE, state()).map((r) => r.save);
      const here = state().versionRestored[CONTACTS_FILE] ?? LATEST_SAVE;
      expect([...listed, here].sort()).toEqual(all);
    }
  });

  test("the pure restore changes only the two tables, and only for that file", () => {
    const s = { versionRestored: { other: "x" }, renamed: { other: "y.txt" } };
    const out = restoredVersion(
      CONTACTS_FILE,
      { name: "emergency_contacts.txt", save: CONTACTS_FIRST_SAVE },
      s,
    );
    expect(out.versionRestored).toEqual({
      other: "x",
      [CONTACTS_FILE]: CONTACTS_FIRST_SAVE,
    });
    expect(out.renamed).toEqual({ other: "y.txt" });
    expect(s.versionRestored).toEqual({ other: "x" });
  });

  test("the file opens at the save in place", () => {
    startAt(5);
    state().restoreVersion(CONTACTS_FILE, CONTACTS_DRAFT_SAVE);
    expect(currentVersion(CONTACTS_FILE, state())!.body).toBe(
      contentById[CONTACTS_DRAFT].body,
    );
  });
});

describe("the puzzle", () => {
  test("the file turns up on the desktop as Chapter 5 starts, marked new", () => {
    startAt(4);
    expect(node()).toBeUndefined();
    startAt(5);
    const n = node()!;
    expect(n.parent).toBe(`${HOME}\\Desktop`);
    expect(desktopFileNodes(fsView(viewOf(state())).files)).toHaveLength(1);
    expect(newsSources(state())).toContain(newsKey("Desktop", CONTACTS_FILE));
    expect(puzzleDots(5)).toContain(newsKey("Desktop", CONTACTS_FILE));
    expect(state().fresh).toContain(newsKey("Desktop", CONTACTS_FILE));
    // Its first save is older than its last one.
    expect(n.created < n.modified).toBe(true);
  });

  test("Wren's teaching note is in Notes in Chapter 5", () => {
    startAt(5);
    expect(appItems("Notes", viewOf(state())).map((i) => i.id)).toContain(
      versionsNote.id,
    );
  });

  test("opening the earlier save solves it; the first save does not", () => {
    startAt(5);
    state().openEvidence(CONTACTS_FILE);
    expect(missingMustDo(state()).map((m) => m.id)).toContain(
      versionsPuzzle.mustDo.id,
    );
    state().useTool(VERSIONS_TOOL, versionKey(CONTACTS_FILE, CONTACTS_FIRST_SAVE));
    expect(state().flags).not.toContain(VERSIONS_SOLVED);
    state().useTool(VERSIONS_TOOL, DRAFT_VERSION_KEY);
    expect(state().flags).toContain(VERSIONS_SOLVED);
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      versionsPuzzle.mustDo.id,
    );
  });

  test("restoring the earlier save solves it too", () => {
    startAt(5);
    state().restoreVersion(CONTACTS_FILE, CONTACTS_DRAFT_SAVE);
    expect(state().flags).toContain(VERSIONS_SOLVED);
  });

  test("once solved, the opened version can be pinned from the tab", () => {
    startAt(5);
    openEarlierSave();
    expect(state().flags).toContain(revealedFlag(CONTACTS_DRAFT));
    expect(state().pin(CONTACTS_DRAFT, contentById[CONTACTS_DRAFT])).toBe(true);
    expect(state().evidence).toContain(CONTACTS_DRAFT);
  });

  test("the chapter's two puzzles feed different pages, neither the last", () => {
    const pages = deductions.filter((d) => d.chapter === 5).map((d) => d.id);
    expect(ch5Puzzles).toEqual([versionsPuzzle, timedPuzzle]);
    expect(versionsPuzzle.payoff.feeds).toBe(pages[0]);
    expect(timedPuzzle.payoff.feeds).toBe(pages[1]);
    expect(ch5Puzzles.map((p) => p.payoff.feeds)).not.toContain(
      pages[pages.length - 1],
    );
  });

  test("Professor's first hint names the app; the hint shows once it is met", () => {
    expect(versionsPuzzle.hints[0]).toMatch(/My Files/);
    expect(versionsPuzzle.hints[2]).toMatch(/Previous versions/);
  });
});

describe("saves", () => {
  /** A save as it was written before: no file flags, no mark, no new fields. */
  function olderSave(chapter: number) {
    startAt(chapter);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    saved.flags = saved.flags.filter(
      (f: string) =>
        f !== revealedFlag(CONTACTS_FILE) && f !== VERSIONS_SOLVED,
    );
    saved.fresh = [];
    delete saved.versionRestored;
    delete saved.trashed;
    delete saved.ghost;
    return saved;
  }

  test("a Chapter 5 save from before gets the file on load, marked new, and can finish it", () => {
    const data = restoredData(olderSave(5));
    expect(data.flags).toContain(revealedFlag(CONTACTS_FILE));
    expect(data.fresh).toContain(newsKey("Desktop", CONTACTS_FILE));
    expect(data.versionRestored).toEqual({});
    useGame.setState({ ...data, started: true });
    expect(node()).toBeDefined();
    openEarlierSave();
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      versionsPuzzle.mustDo.id,
    );
  });

  test("a save from before new-item marks existed gets the file, unmarked", () => {
    const saved = olderSave(5);
    delete saved.fresh;
    const data = restoredData(saved);
    expect(data.flags).toContain(revealedFlag(CONTACTS_FILE));
    expect(data.fresh).toEqual([]);
  });

  test("later saves get the file without a mark; earlier ones do not", () => {
    const later = restoredData(olderSave(6));
    expect(later.flags).toContain(revealedFlag(CONTACTS_FILE));
    expect(later.fresh).not.toContain(newsKey("Desktop", CONTACTS_FILE));
    expect(restoredData(olderSave(4)).flags).not.toContain(
      revealedFlag(CONTACTS_FILE),
    );
  });

  test("a restored version survives a save and load; damaged entries are dropped", () => {
    startAt(5);
    state().restoreVersion(CONTACTS_FILE, CONTACTS_DRAFT_SAVE);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    expect(restoredData(saved).versionRestored).toEqual({
      [CONTACTS_FILE]: CONTACTS_DRAFT_SAVE,
    });
    saved.versionRestored = {
      [CONTACTS_FILE]: "no-such-save",
      missing_file: CONTACTS_DRAFT_SAVE,
      [CONTACTS_DRAFT]: 4,
    };
    expect(restoredData(saved).versionRestored).toEqual({});
    saved.versionRestored = "broken";
    expect(restoredData(saved).versionRestored).toEqual({});
  });

  test("Chapter Select starts with every file at its latest save", () => {
    for (const c of [5, 6, 7])
      expect(chapterStartState(c, initialData()).versionRestored).toEqual({});
  });
});
