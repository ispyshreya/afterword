import { contentById } from "./index";
import {
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
  CONTACTS_FIRST_SAVE,
  contactsBodies,
  contactsSaveDates,
} from "./recovered";
import { fileNameOf } from "./filesystem";

/**
 * Previous versions (Bramble OS keeps older saves of a document): every
 * file's Properties has the tab, and most files have nothing in it. A file
 * listed here has authored earlier saves; its own content item is the save
 * in place now. Restoring a save puts it in place and keeps the one it
 * replaced in the list, so nothing is ever lost.
 *
 * A file renamed by something other than the player (the Chapter 6 ghost
 * cursor, engine/systems/ghost.ts) also lists the save from before the
 * rename: restoring it gives the file its name back.
 */
export type AuthoredSave = { id: string; date: string; body: string };

/** Earlier saves per file, oldest first. */
export const versionHistories: Readonly<Record<string, readonly AuthoredSave[]>> =
  {
    [CONTACTS_FILE]: [
      {
        id: CONTACTS_FIRST_SAVE,
        date: contactsSaveDates.first,
        body: contactsBodies.first,
      },
      {
        id: CONTACTS_DRAFT_SAVE,
        date: contactsSaveDates.draft,
        body: contactsBodies.draft,
      },
    ],
  };

/** The save a file's own item holds (the one in place before any restore). */
export const LATEST_SAVE = "latest";
export { VERSIONS_TOOL, versionKey } from "./versionKeys";

/** What the version list reads from the game state. */
export type VersionState = {
  /** File id -> the save restored in its place (absent: its latest save). */
  versionRestored: Readonly<Record<string, string>>;
  renamed: Readonly<Record<string, string>>;
  /** The ghost cursor's record, when it renamed something. */
  ghost?: {
    target: string;
    renamedFrom?: string;
    renamedTo?: string;
    clock: string;
  } | null;
};

/** One row of the Previous versions tab. */
export type VersionRow = {
  /** Save id; "rename" for the save from before a rename. */
  id: string;
  date: string;
  /** The file's name in that save. */
  name: string;
  /** Which save's text it holds. */
  save: string;
  body: string;
};

/** A file's original name (its item's file name). */
export function originalName(fileId: string): string | null {
  const item = contentById[fileId];
  return item ? fileNameOf(item) : null;
}

/** The text and date of one save of a file. */
export function saveOf(
  fileId: string,
  save: string,
): { body: string; date: string } | null {
  const item = contentById[fileId];
  if (!item) return null;
  if (save === LATEST_SAVE) return { body: item.body, date: item.date };
  const found = versionHistories[fileId]?.find((v) => v.id === save);
  return found ? { body: found.body, date: found.date } : null;
}

/** The save in place now. */
export const currentSave = (fileId: string, s: VersionState) =>
  s.versionRestored[fileId] && saveOf(fileId, s.versionRestored[fileId])
    ? s.versionRestored[fileId]
    : LATEST_SAVE;

/** The file's text and modified date as it stands now. */
export function currentVersion(fileId: string, s: VersionState) {
  return saveOf(fileId, currentSave(fileId, s));
}

/**
 * Every earlier version a file can go back to, newest first. A row is a
 * (name, save) pair that differs from what is in place; two rows with the
 * same pair are one version (the newer date is kept).
 */
export function versionsOf(fileId: string, s: VersionState): VersionRow[] {
  const original = originalName(fileId);
  if (!original) return [];
  const name = s.renamed[fileId] ?? original;
  const save = currentSave(fileId, s);
  const rows: VersionRow[] = [];
  const add = (id: string, date: string, rowName: string, rowSave: string) => {
    const text = saveOf(fileId, rowSave);
    if (!text) return;
    rows.push({ id, date, name: rowName, save: rowSave, body: text.body });
  };
  const history = versionHistories[fileId] ?? [];
  for (const v of history) add(v.id, v.date, original, v.id);
  if (history.length) add(LATEST_SAVE, contentById[fileId].date, original, LATEST_SAVE);
  const ghost = s.ghost;
  if (ghost?.target === fileId && ghost.renamedFrom && ghost.renamedTo === name)
    add("rename", ghost.clock, ghost.renamedFrom, save);
  const differs = rows.filter((r) => r.name !== name || r.save !== save);
  const byPair = new Map<string, VersionRow>();
  for (const r of differs) {
    const key = `${r.name}\n${r.save}`;
    const kept = byPair.get(key);
    if (!kept || r.date > kept.date) byPair.set(key, r);
  }
  return [...byPair.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * The state after restoring a version: its save goes in place and the file
 * takes that version's name. Returns only the two tables it changes.
 */
export function restoredVersion(
  fileId: string,
  row: Pick<VersionRow, "name" | "save">,
  s: VersionState,
): Pick<VersionState, "versionRestored" | "renamed"> {
  const versionRestored = { ...s.versionRestored };
  if (row.save === LATEST_SAVE) delete versionRestored[fileId];
  else versionRestored[fileId] = row.save;
  const renamed = { ...s.renamed };
  if (row.name === originalName(fileId)) delete renamed[fileId];
  else renamed[fileId] = row.name;
  return { versionRestored, renamed };
}
