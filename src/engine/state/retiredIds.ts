import { contentById } from "../../content";
import { dateTimeLabel } from "../../content/dates";
import { kindOfName, typeLabel } from "../../content/filesystem";
import { deletedById, formatSize } from "../../content/recycle";
import type { PinCard } from "../../content/pins";

/**
 * Loading a save made before the Round 14 content cut. Saves name content by
 * id (pins, opened files, tags, kept photographs). An id from one of the
 * families the cut removed items from, that no longer names an item, was
 * retired: it is dropped, or mapped to what still stands for it.
 *
 * - A pinned Season 2 production file that no longer has readable content is
 *   still a file in the restored batch, so its pin becomes that file's card
 *   (same deletion time, still accepted wherever any batch file is).
 * - Anything else retired is dropped. Nothing outside these families is
 *   touched, so chat pins, Tally rows, door frames and file paths load as
 *   they always did.
 */
const RETIRED_FAMILIES =
  /^(mail_\d+_\d+|message_[A-Za-z]+_\d+|spam_\d+|photo_\d+|note_\d+|memo_\d+|event_\d+|meeting_\d{4}-\d\d-\d\d|web_[a-z0-9]+|draft_[a-z_]+|rule_[a-z]+|bank_\d+|rb_.+)$/;
/** Home-folder files the cut removed (their ids have no family pattern). */
const RETIRED_FILES = new Set([
  "lease",
  "taxes",
  "s1_script",
  "recipe_enchiladas",
  "recipe_sourdough",
  "car_insurance",
  "s1_notes",
  "s1_ep_list",
  "recorder_manual",
  "theme_demo",
]);

/** Was this content id removed by the content cut? */
export function isRetiredId(id: string): boolean {
  if (contentById[id]) return false;
  return RETIRED_FILES.has(id) || RETIRED_FAMILIES.test(id);
}

/** The card a retired batch file's pin becomes: the file in its folder. */
function batchFileCard(id: string): [string, PinCard] | null {
  const f = deletedById[id];
  if (!f) return null;
  const path = `${f.folder}\\${f.name}`;
  return [
    "file:" + path,
    {
      id: "file:" + path,
      title: f.name,
      app: "My Files",
      folder: f.folder,
      // The same card the restored file pins as (openFile.ts nodeItem).
      body: `${f.name}\n${typeLabel({ kind: kindOfName(f.name), name: f.name })} · ${formatSize(f.size)}\n${f.folder}\nDate deleted: ${dateTimeLabel(f.deletedAt)} · restored from the Recycle Bin`,
      date: f.deletedAt,
    },
  ];
}

type Saved = {
  evidence: string[];
  pinCards?: Record<string, PinCard>;
  openedFiles: Record<string, number>;
  photosTagged: string[];
  tags: Record<string, string>;
};

/** A save with every retired id dropped or mapped (see above). */
export function withoutRetiredIds<T extends Saved>(data: T): T {
  const pinCards: Record<string, PinCard> = { ...(data.pinCards ?? {}) };
  const evidence: string[] = [];
  for (const id of data.evidence) {
    if (!isRetiredId(id)) {
      if (!evidence.includes(id)) evidence.push(id);
      continue;
    }
    delete pinCards[id];
    const mapped = batchFileCard(id);
    if (mapped && !evidence.includes(mapped[0])) {
      evidence.push(mapped[0]);
      pinCards[mapped[0]] = pinCards[mapped[0]] ?? mapped[1];
    }
  }
  const keep = (id: string) => !isRetiredId(id);
  return {
    ...data,
    evidence,
    pinCards,
    openedFiles: Object.fromEntries(
      Object.entries(data.openedFiles).filter(([id]) => keep(id)),
    ),
    photosTagged: data.photosTagged.filter(keep),
    tags: Object.fromEntries(
      Object.entries(data.tags).filter(([id]) => keep(id)),
    ),
  };
}
