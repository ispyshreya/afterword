import { contentById } from "./index";
import { healthDayItem } from "./health";
import { chatLineEvidence, detailCards, tallyRowItem } from "./pins";
import { deletedBatch, deletedFolders } from "./recycle";
import { doorbellFrames } from "./smarthome";
import { CardKind, ContentItem, SourceKind } from "./types";

/**
 * The kind of source a pinned card comes from, read from where the player
 * finds it: a cached page, a mail, a text, a voicemail, a device or app log
 * line, a picture, a file. Card blanks name the kind they take
 * (content/deductions.ts), and a test holds every blank to the kind of all
 * the cards it accepts.
 */
const extensionOf = (name: string) =>
  /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";
const PICTURE = ["png", "jpg", "jpeg", "gif"];
const SOUND = ["wav", "m4a", "mp3", "flac", "mp4", "mov"];

/** Kind of a file by its name alone (files restored from the deleted batch). */
function fileKind(name: string): SourceKind {
  const ext = extensionOf(name);
  if (PICTURE.includes(ext)) return "a photo";
  if (SOUND.includes(ext)) return "a recording";
  if (ext === "exe") return "a program";
  return "a document";
}

/** Apps whose cards are lines of a device, health or system record. */
const LOG_APPS = new Set([
  "Hearth Home",
  "Pulse",
  "MedDrop",
  "Processes",
  "Recycle Bin",
]);
const frameIds = new Set(doorbellFrames.map((f) => f.id));
const headerIds = new Set(Object.values(detailCards));

function itemKind(item: ContentItem): SourceKind {
  const name = item.title.split(" — ")[0];
  if (item.kind === "image" || frameIds.has(item.id)) return "a photo";
  switch (item.app) {
    case "Driftwood":
      return "a web page";
    case "Relay":
      return /voicemail/i.test(item.title) ? "a voicemail" : "a message";
    case "Chat":
      // A delivered chat line, or the supervisor's profile picture.
      return chatLineEvidence.has(item.id) ? "a message" : "a photo";
    case "Console Settings":
      return "a settings page";
    case "Calendar":
      return "a calendar entry";
    case "Postbox":
      if (headerIds.has(item.id)) return "an email";
      if (/mail rules/i.test(item.title)) return "a settings page";
      return extensionOf(name) ? fileKind(name) : "an email";
  }
  if (LOG_APPS.has(item.app) && !extensionOf(name)) return "a log entry";
  if (item.kind === "audio" || item.kind === "video") return "a recording";
  return fileKind(name);
}

const folderRows = new Set(deletedFolders(deletedBatch).map((d) => d.id));
const batchNames = new Map<string, string>(
  deletedBatch.flatMap((f) => [
    [`file:${f.folder}\\${f.name}`, f.name],
    [f.id, f.name],
  ]),
);

/** The source kind of a pinned card id, or null for an id nothing pins. */
export function sourceKindOf(id: string): SourceKind | null {
  const item = contentById[id];
  if (item) return itemKind(item);
  // A folder row of the deleted batch is a line of the bin's record.
  if (folderRows.has(id)) return "a log entry";
  const batchName = batchNames.get(id);
  if (batchName) return fileKind(batchName);
  const day = /^tally:day:(\d+)$/.exec(id);
  if (day) return itemKind(tallyRowItem(Number(day[1])));
  const sheet = /^pulse_(\d{4}-\d\d-\d\d)$/.exec(id);
  if (sheet) {
    const item = healthDayItem(sheet[1]);
    return item ? itemKind(item) : null;
  }
  return null;
}

/** The label a blank taking these cards shows: their shared kind, else "a source". */
export function blankLabelFor(ids: readonly string[]): CardKind {
  const kinds = new Set(ids.map(sourceKindOf));
  const [only] = kinds;
  return kinds.size === 1 && only ? only : "a source";
}
