import { evidence } from "./evidence";
import {
  notes,
  browserPages,
  specialFiles,
  documents,
  drafts,
  mailRules,
} from "./library";
import { photos } from "./photos";
import { ContentItem } from "./types";
import { emails } from "./emails";
import { messages } from "./messages";
import { episodes, voiceMemos, scripts } from "./audio";
import {
  backmaskFiles,
  backmaskNote,
  contactsFiles,
  darkNote,
  darkPhotoFiles,
  laptopNote,
  nightShotsNote,
  recoveredFiles,
  timedNotes,
  versionsNote,
} from "./recovered";
import { loginsNote, resetExport } from "./accounts";
import { nightInOrder } from "./corkboard";
import { calendar, sharedCalendar } from "./calendar";
import { homeFiles } from "./files";
import { seasonTwoFiles } from "./seasonTwo";
export const content: ContentItem[] = [
  ...evidence,
  ...notes,
  ...browserPages,
  ...specialFiles,
  ...documents,
  ...homeFiles,
  ...drafts,
  ...mailRules,
  ...photos,
  ...emails,
  ...messages,
  ...episodes,
  ...voiceMemos,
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
  ...scripts,
  ...seasonTwoFiles,
  ...calendar,
  ...sharedCalendar,
];
export const contentById = Object.fromEntries(content.map((c) => [c.id, c]));
/**
 * Items the remote wipe never reaches: the cached tips page, and the readme
 * and encrypted volume that belong with the mounted drive.
 */
export const wipeExemptIds: ReadonlySet<string> = new Set([
  "web_tips",
  "listener",
  "tidepool_volume",
  "tidepool_shortcut",
]);
/**
 * Does an item survive the remote wipe with `remaining` seconds left? The
 * wipe takes local data in fifteen batches, one every twenty seconds; an
 * item's batch comes from its id, so every app that shows the same item
 * loses it at the same moment. The mounted drive (folder "T:") and mail
 * drafts are never deleted.
 */
export function survivesWipe(
  item: Pick<ContentItem, "id" | "folder">,
  remaining: number | null,
) {
  if (
    remaining === null ||
    item.folder === "T:" ||
    item.folder === "Drafts" ||
    wipeExemptIds.has(item.id)
  )
    return true;
  let hash = 0;
  for (const c of item.id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const batch = Math.floor((300 - remaining) / 20);
  return hash % 15 >= batch;
}
export function visibleContent(
  app: string,
  chapter: number,
  flags: string[],
  mounted = false,
  wipeSeconds: number | null = null,
  source: readonly ContentItem[] = content,
) {
  return source.filter(
    (item) =>
      item.app === app &&
      !item.readingOf &&
      (item.chapter <= chapter || flags.includes(revealedFlag(item.id))) &&
      (!item.requires ||
        (item.requires === "mounted" && mounted) ||
        (item.requires === "revealed" &&
          flags.includes(revealedFlag(item.id)))) &&
      (!item.hidden || flags.includes("showHidden")) &&
      (item.id !== "E_AGEPROG" || flags.includes("showHidden")) &&
      (item.id !== "E_SESSION_NOTES" || flags.includes("sessionDecrypted")) &&
      (item.id !== "listener" || flags.includes("listenerAppeared")) &&
      survivesWipe(item, wipeSeconds),
  );
}
/** Files on drives the player has mounted this session (none until a volume is mounted). */
export function mountedDriveFiles(mounted: boolean): ContentItem[] {
  return mounted ? content.filter((item) => item.requires === "mounted") : [];
}
/** The recovered file whose presence changes how a sent message or tip is received. */
export const keyRecordingId = "testimony";

/** Flag a `revealFile` rule action sets: the file shows before its chapter. */
export const revealedFlag = (id: string) => "revealed:" + id;

/** The app a tagged id belongs to: a file, or a message thread. */
export function tagTargetApp(id: string): string | undefined {
  return (
    contentById[id]?.app ??
    (content.some((i) => i.app === "Relay" && i.folder === id)
      ? "Relay"
      : undefined)
  );
}
