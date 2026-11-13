import {
  content,
  revealedFlag,
  survivesWipe,
  visibleContent,
} from "./index";
import { ContentItem } from "./types";
import { timedNote } from "./recovered";
import { doorbellFrames, hearthLog, lockEvents } from "./smarthome";
import { health, healthDayItem } from "./health";
import { processRows, networkRows, systemLog } from "./processes";
import { isToolAvailable, ToolState } from "../engine/systems/tools";
import { batchFileFor, deletedBatch } from "./recycle";
import { videoProfile } from "./media";
import { browserHistory, BrowserVisit } from "./browser";

/**
 * What each app lists for the player right now. Components render exactly
 * these lists, and tests/reachability.test.ts walks them chapter by chapter,
 * so a clue that an app stops listing fails the build.
 *
 * Every function takes an optional `source` so tests can run the same rules
 * over a modified copy of the content.
 */
export type PlayerView = {
  chapter: number;
  flags: readonly string[];
  mounted: boolean;
  wipeSeconds: number | null;
  tool: (name: string) => boolean;
  /** Recycle Bin entries restored one by one (Restore All sets `recovered`). */
  restored?: readonly string[];
  /** File id -> the name the player gave it in My Files. */
  renamed?: Readonly<Record<string, string>>;
  /** Files sitting in the Recycle Bin after being thrown away this run. */
  trashed?: readonly string[];
};

export function viewOf(
  s: ToolState & {
    mounted: boolean;
    wipeSeconds: number | null;
    restoredFiles?: readonly string[];
    renamed?: Readonly<Record<string, string>>;
    trashed?: readonly string[];
  },
): PlayerView {
  return {
    chapter: s.chapter,
    flags: s.flags,
    mounted: s.mounted,
    wipeSeconds: s.wipeSeconds,
    tool: (name) => isToolAvailable(name, s),
    restored: s.restoredFiles ?? [],
    renamed: s.renamed ?? {},
    trashed: s.trashed ?? [],
  };
}

/**
 * Hidden files show only while "Show hidden" is switched on and the tool
 * that switches it is still available (a locked tool hides them again).
 */
export const hiddenShown = (v: PlayerView) =>
  v.flags.includes("showHidden") && v.tool("Show Hidden");

/** A Recycle Bin entry is back in its folder (restored alone, or with Restore All). */
export const isRestored = (binId: string, v: PlayerView, inBatch = true) =>
  (inBatch && v.flags.includes("recovered")) ||
  (v.restored ?? []).includes(binId);

/** The deleted batch's entries still in the Recycle Bin store (the wipe empties it too). */
export const binBatchEntries = (v: Pick<PlayerView, "wipeSeconds">) =>
  deletedBatch.filter((f) =>
    survivesWipe({ id: f.id, folder: "" }, v.wipeSeconds),
  );

/** Files in hidden folders. */
const isHiddenFile = (i: ContentItem) => !!i.hidden || i.folder === "Hidden";

type Source = readonly ContentItem[];
const find = (source: Source, id: string) =>
  source.find((i) => i.id === id) || null;

const generic = (app: string, v: PlayerView, source: Source) =>
  visibleContent(
    app,
    v.chapter,
    v.flags as string[],
    v.mounted,
    v.wipeSeconds,
    source,
  );

/** My Files: the device's documents, recordings, sheets and pictures. */
export function myFilesItems(v: PlayerView, source: Source = content) {
  return source.filter(
    (i) =>
      ["My Files", "Notes", "Tally", "Waveline", "Snapshots"].includes(i.app) &&
      !i.readingOf &&
      i.chapter <= v.chapter &&
      (!i.requires ||
        (i.requires === "mounted" && v.mounted) ||
        // A revealed file is listed, unless another file here already holds it.
        (i.requires === "revealed" &&
          v.flags.includes(revealedFlag(i.id)) &&
          !source.some((o) => o.disguises === i.id))) &&
      (!isHiddenFile(i) || hiddenShown(v)) &&
      (i.id !== "listener" || v.flags.includes("listenerAppeared")) &&
      (i.id !== "E_SESSION_NOTES" || v.flags.includes("sessionDecrypted")) &&
      // Season 2 files were deleted; they are back once restored.
      (!batchFileFor[i.id] || isRestored(batchFileFor[i.id].id, v)),
  );
}

/**
 * Notes that closed themselves on a timer show as a closed card until they
 * are opened (chapters/ch5.ts). The ids of the cards showing now.
 */
export function closedNoteCards(v: PlayerView): string[] {
  return v.chapter >= timedNote.chapter &&
    !v.flags.includes(revealedFlag(timedNote.id)) &&
    v.wipeSeconds === null
    ? [timedNote.card]
    : [];
}

/** Postbox: one message stays invisible until its headers can be read. */
export function postboxItems(v: PlayerView, source: Source = content) {
  return generic("Postbox", v, source).filter(
    (i) =>
      i.id !== "E_PORT_ELLERY_IP" ||
      v.tool("Metadata Inspector") ||
      v.chapter >= 6,
  );
}

/** Doorbell stills that are not part of the authored item list. */
export const doorbellFrameItems: ContentItem[] = doorbellFrames
  .filter((f) => !f.id.startsWith("E_"))
  .map((f) => ({
    id: "frame_" + f.id,
    title: "Doorbell Cam · " + f.date.slice(11, 16),
    app: "Hearth Home",
    chapter: 0,
    folder: "Saved Frames",
    date: f.date,
    body: f.caption + "\nSaved still frame.",
    scene: f.scene,
  }));

/**
 * Hearth Home: one chronological log, oldest first. The front door's
 * history is the device's lock event list and is always complete (every
 * entry was in the log from the start); other devices' records and saved
 * frames appear with their chapter.
 */
export function hearthItems(
  v: Pick<PlayerView, "chapter" | "wipeSeconds">,
  source: Source = content,
) {
  const door = lockEvents
    .map((e) =>
      e.evidenceId
        ? find(source, e.evidenceId)
        : hearthLog.find((i) => i.id === e.id) || null,
    )
    .filter((i): i is ContentItem => !!i);
  return [
    ...door,
    ...hearthLog.filter((i) => i.folder !== "Front Door"),
    ...doorbellFrameItems,
    ...source.filter(
      (i) =>
        i.app === "Hearth Home" &&
        i.folder !== "Front Door" &&
        i.chapter <= v.chapter,
    ),
  ]
    .filter((i) => survivesWipe(i, v.wipeSeconds))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const PULSE_FINAL_DAY = "2026-02-07";
const PULSE_SLEEP_DAY = "2025-12-14";

/**
 * The sheet Pulse opens for a day, or null when the day has none yet (or
 * the wipe has removed it).
 */
export function pulseSheet(
  date: string,
  v: Pick<PlayerView, "chapter"> & { wipeSeconds?: number | null },
  source: Source = content,
): ContentItem | null {
  const sheet = pulseSheetUnwiped(date, v, source);
  return sheet && survivesWipe(sheet, v.wipeSeconds ?? null) ? sheet : null;
}

/** Has the wipe removed this day's record from Pulse? */
export function pulseDayWiped(
  date: string,
  v: Pick<PlayerView, "chapter"> & { wipeSeconds?: number | null },
) {
  const sheet = pulseSheetUnwiped(date, v) ?? healthDayItem(date);
  return !!sheet && !survivesWipe(sheet, v.wipeSeconds ?? null);
}

function pulseSheetUnwiped(
  date: string,
  v: Pick<PlayerView, "chapter">,
  source: Source = content,
): ContentItem | null {
  if (date === PULSE_FINAL_DAY)
    return v.chapter >= 3 ? find(source, "E_HR_ZERO_130") : null;
  if (date === PULSE_SLEEP_DAY && v.chapter >= 2)
    return find(source, "E_SLEEP_DEC14");
  return healthDayItem(date);
}

export function pulseItems(v: PlayerView, source: Source = content) {
  return health
    .map((day) => pulseSheet(day.date, v, source))
    .filter((i): i is ContentItem => !!i);
}

/** Processes: every row, or nothing once diagnostics are locked. */
export function processItems(v: PlayerView, source: Source = content) {
  if (!v.tool("Process & Log Viewer")) return { processes: [], network: [] };
  const resolve = (rows: typeof processRows) =>
    rows.flatMap((r) => {
      const item = r.item.evidenceId ? find(source, r.item.id) : r.item;
      return item ? [{ label: r.label, item }] : [];
    });
  return { processes: resolve(processRows), network: resolve(networkRows) };
}

/** System Log lines the player may see now (none while the viewer is locked). */
export function systemLogEntries(v: PlayerView) {
  if (!v.tool("Process & Log Viewer")) return [];
  return systemLog.filter((e) => e.chapter <= v.chapter);
}

/** MedDrop order details; device fingerprint needs the Metadata Inspector. */
export function medDropItems(v: PlayerView, source: Source = content) {
  return [
    find(source, "E_MEDDROP_ORDER"),
    v.chapter >= 3 && v.tool("Metadata Inspector")
      ? find(source, "E_MEDDROP_DEVICE")
      : null,
  ].filter((i): i is ContentItem => !!i && survivesWipe(i, v.wipeSeconds));
}

/** The order card itself shows while its order record is on the device. */
export const medDropOrderShown = (v: PlayerView, source: Source = content) =>
  medDropItems(v, source).some((i) => i.id === "E_MEDDROP_ORDER");

/** Tally always shows its one sheet (until the wipe removes it). */
export function tallyItems(v: PlayerView, source: Source = content) {
  return [find(source, "E_DAY749")].filter(
    (i): i is ContentItem => !!i && survivesWipe(i, v.wipeSeconds),
  );
}

/** Chat: the contact card is always on screen. Chat lines come from the log. */
export function chatItems(_v: PlayerView, source: Source = content) {
  return [find(source, "E_MARCUS_AVATAR")].filter((i): i is ContentItem => !!i);
}

/** Calendar: Wren's own events, plus the shared layer when it is switched on. */
export function calendarLayers(v: PlayerView, source: Source = content) {
  const all = generic("Calendar", v, source);
  return {
    own: all.filter((e) => e.folder !== "Tess"),
    shared: all.filter((e) => e.folder === "Tess"),
  };
}

/** Everything an app can show, flattened, keyed by app name. */
export function appItems(
  app: string,
  v: PlayerView,
  source: Source = content,
): ContentItem[] {
  switch (app) {
    case "My Files":
      // The explorer applies the same rule per file node (visibleFiles).
      return myFilesItems(v, source).filter((i) =>
        survivesWipe(i, v.wipeSeconds),
      );
    case "Postbox":
      return postboxItems(v, source);
    case "Hearth Home":
      return hearthItems(v, source);
    case "Pulse":
      return pulseItems(v, source);
    case "Processes": {
      const p = processItems(v, source);
      return [...p.processes, ...p.network].map((r) => r.item);
    }
    case "MedDrop":
      return medDropItems(v, source);
    case "Tally":
      return tallyItems(v, source);
    case "Chat":
      return chatItems(v, source);
    default:
      return generic(app, v, source);
  }
}

/**
 * A video the player can play right now (a visible video file, or a visible
 * cached page with a clip) and how it plays. Reel asks this rather than
 * trusting the id it was opened with, so nothing plays before its time.
 */
export function playableVideo(
  id: string,
  v: PlayerView,
  source: Source = content,
) {
  for (const app of ["My Files", "Driftwood"]) {
    const item = appItems(app, v, source).find((i) => i.id === id),
      video = item ? videoProfile(item) : null;
    if (item && video) return { item, video };
  }
  return null;
}

/**
 * Driftwood history, newest last. A visit to a page the player can't see
 * (not yet, or wiped) is left out; a visit with no cached copy is itself a
 * local record and goes with its own wipe batch.
 */
export function historyVisits(
  v: PlayerView,
  source: Source = content,
): BrowserVisit[] {
  const pages = new Set(appItems("Driftwood", v, source).map((p) => p.id));
  return browserHistory.filter((h) =>
    h.contentId
      ? pages.has(h.contentId)
      : survivesWipe({ id: h.id, folder: "" }, v.wipeSeconds),
  );
}

/**
 * Deletion policy while the remote wipe runs (set piece 8), one entry per
 * data-backed surface. "batches": the surface's local records leave with
 * their wipe batch (survivesWipe), in every open view at the same moment
 * as in the explorer. "kept": the surface is not data stored on the device,
 * so the wipe does not touch it. In every app the mounted drive, mail
 * drafts and the cached tips page survive; pinned Notebook cards are the
 * contractor's own copies and stay readable.
 */
export const WIPE_POLICY: Record<
  string,
  { rule: "batches" | "kept"; scope: string }
> = {
  "My Files": {
    rule: "batches",
    scope: "files and folders' contents; the mounted drive and its readme stay",
  },
  "Recycle Bin": { rule: "batches", scope: "every deleted entry and record" },
  Notes: { rule: "batches", scope: "every note" },
  Snapshots: { rule: "batches", scope: "every photograph" },
  Waveline: {
    rule: "batches",
    scope: "every recording; the mounted drive's recording stays",
  },
  Reel: { rule: "batches", scope: "video files and page clips it can play" },
  Postbox: { rule: "batches", scope: "every folder except Drafts" },
  Relay: { rule: "batches", scope: "every message" },
  Driftwood: {
    rule: "batches",
    scope: "cached pages and history; the tips page stays",
  },
  Calendar: { rule: "batches", scope: "own and shared events" },
  Corkboard: { rule: "batches", scope: "cards, the photograph and documents" },
  "Hearth Home": { rule: "batches", scope: "device log and saved frames" },
  Pulse: { rule: "batches", scope: "each day's health record" },
  MedDrop: { rule: "batches", scope: "order records" },
  Tally: { rule: "batches", scope: "the sheet" },
  Document: { rule: "batches", scope: "a file viewer closes on its file" },
  Notebook: { rule: "kept", scope: "the contractor's pinned cards" },
  Chat: { rule: "kept", scope: "the console channel, not device data" },
  Processes: { rule: "kept", scope: "live process table and system log" },
};

/** Apps the player can open to look for things. */
export const browsableApps = [
  "My Files",
  "Recycle Bin",
  "Notes",
  "Snapshots",
  "Waveline",
  "Postbox",
  "Driftwood",
  "Relay",
  "Calendar",
  "Hearth Home",
  "Pulse",
  "Processes",
  "MedDrop",
  "Tally",
  "Chat",
  "Console Settings",
];

/**
 * How the player sets each progress flag. UI that grants a flag checks the
 * same rule, so a locked tool can never grant it.
 */
export const flagSources: Record<string, (v: PlayerView) => boolean> = {
  vaultUnlocked: (v) => v.chapter >= 1,
  recovered: (v) => v.tool("Recovery"),
  threadTagged: (v) => v.chapter >= 2,
  showHidden: (v) => v.chapter >= 4 && v.tool("Show Hidden"),
  sessionDecrypted: (v) => v.tool("Decryptor"),
  listenerAppeared: (v) => v.chapter >= 7,
};
export const canSetFlag = (flag: string, v: PlayerView) =>
  !!flagSources[flag]?.(v);
