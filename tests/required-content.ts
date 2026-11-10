import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { content } from "../src/content";
import { canon } from "../src/content/canon";
import { deductions } from "../src/content/deductions";
import { sharedCalendar } from "../src/content/calendar";
import { photos } from "../src/content/photos";
import { chatDeliveries } from "../src/content/pins";
import { deletionBatchCardIds } from "../src/content/recycle";
import { ContentItem } from "../src/content/types";
import { reservedVocabulary } from "./reserved-vocabulary";

/**
 * The content the game cannot do without, built from the game's own data and
 * code rather than from a hand-kept list. Shared by the content-cut tests and
 * the volume report (scripts/content-volume.ts).
 *
 * An item is required when it is:
 * - evidence (it carries an evidence id);
 * - accepted by a deduction blank (the answer or any listed alternative);
 * - a supervisor chat trigger (a file whose opening or playback sends a line);
 * - named by id in game logic: chapter rules and tasks, chat, hints, people,
 *   puzzles, tools, endings, the save repair, the media tables, or a UI check
 *   script;
 * - named by file name in text the game shows about it (hints, chat lines,
 *   the readme, Notebook notes);
 * - counted whole by a task (every photograph in an album a task catalogs,
 *   every episode a task reviews);
 * - carrying a canon value (a password, the coordinates, the address, an
 *   executor number, the day count);
 * - protected authored content (the shared calendar, the release-day event
 *   and the special photographs; see the protected-content baseline);
 * - part of Wren's own research for the season (ordinary-looking text that
 *   uses the investigation's vocabulary, see reserved-vocabulary.ts).
 *
 * The Recycle Bin batch is one record of 312 files (canon count); which of
 * its files stay readable is decided by the batch rule in recycle.ts, not by
 * this list. Its authored files (episodes and scripts) are required here
 * through the task and chat rules above.
 */

/** Modules that define content. An id inside one is a definition, not a use. */
const DEFINING =
  /[\\/]content[\\/](evidence|library|photos|photoCollection|emails|messages|audio|calendar|calendarCollection|files|seasonTwo|mailThreads|relayThreads|recycle|browser|health|smarthome|processes|corkboard|canonChecks)\.ts$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!/node_modules|fixtures/.test(path)) walk(path, out);
    } else if (/\.(ts|tsx|cjs)$/.test(name)) out.push(path);
  }
  return out;
}

/** Comments name things in passing; only code and shown text count. */
const stripComments = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

/** Game logic and UI check scripts: where a use of an id means "needed". */
export function logicSources(): { path: string; text: string }[] {
  return (
    [...walk("src"), ...walk("scripts"), ...walk("audit/scripts")]
      // retiredIds.ts names the removed ids on purpose, so it is not a use.
      .filter((p) => !DEFINING.test(p) && !/retiredIds\.ts$/.test(p))
      .map((path) => ({
        path,
        text: stripComments(readFileSync(path, "utf8")),
      }))
  );
}

/** Canon values that must never disappear from the content they sit in. */
function canonValues(): string[] {
  return [
    ...Object.values(canon.passwords),
    canon.gps,
    canon.ip,
    canon.endpoint,
    canon.owenEmail,
    canon.executor,
    canon.previousExecutor,
    String(canon.soberDays),
  ];
}

/** Albums a task counts in full (chapters/taskLists.ts). */
const COUNTED_ALBUMS: [string, string][] = [
  ["Snapshots", "Port Ellery Research"],
];

export type Required = Map<string, string[]>;

export function requiredContent(
  source: readonly ContentItem[] = content,
): Required {
  const ids = new Set(source.map((i) => i.id));
  const out: Required = new Map();
  const batchIds = new Set(deletionBatchCardIds);
  const add = (id: string, why: string) => {
    if (!ids.has(id)) return;
    out.set(id, [...(out.get(id) ?? []), why]);
  };
  for (const i of source) if (i.evidenceId) add(i.id, "evidence");
  for (const d of deductions)
    for (const slot of d.slots)
      if (slot.type === "card")
        // Any file of the deleted batch stands for its deletion time; the
        // batch rule (recycle.ts) keeps that true, so a batch file is not
        // required one by one.
        for (const id of [slot.answer, ...(slot.accepts ?? [])])
          if (id === slot.answer || !batchIds.has(id))
            add(id, `accepted by ${d.id}`);
  for (const d of chatDeliveries) {
    for (const id of d.onOpen ?? []) add(id, "chat trigger");
    if (d.playback) add(d.playback.file, "chat trigger");
  }
  const sources = logicSources();
  const literal = /["'`]([A-Za-z0-9_.\-]+)["'`]/g;
  // A table keyed by an item's id (media profiles, file paths) uses it too.
  const key = /(?<![."'`\w])([A-Za-z][A-Za-z0-9_]*)\s*:(?!:)/g;
  for (const { path, text } of sources)
    for (const m of [...text.matchAll(literal), ...text.matchAll(key)])
      add(m[1], `used in ${path.replace(/\\/g, "/")}`);
  // Items named by their file name in game text (hints, chat, readme).
  const gameText = [
    ...sources.filter((s) => s.path.startsWith("src")).map((s) => s.text),
    ...Object.values(canon.texts),
  ].join("\n");
  for (const i of source)
    if (
      /\.\w{2,4}$/.test(i.title) &&
      i.title.length >= 6 &&
      (gameText.includes(i.title) ||
        (/^IMG_\d+\./.test(i.title) &&
          gameText.includes(i.title.replace(/\.\w+$/, ""))))
    )
      add(i.id, "named in game text");
  for (const [app, folder] of COUNTED_ALBUMS)
    for (const i of source)
      if (i.app === app && i.folder === folder) add(i.id, "counted by a task");
  for (let n = 1; n <= canon.episodes.length; n++) {
    add("episode" + n, "counted by a task");
    add("script" + n, "the episode's script");
  }
  for (const i of [
    ...sharedCalendar,
    ...photos.filter((p) => !/^photo_\d+$/.test(p.id)),
  ])
    add(i.id, "protected authored content");
  add("event_ep9_release", "protected authored content");
  const values = canonValues();
  for (const i of source)
    for (const v of values)
      if (
        new RegExp(
          `(^|[^0-9A-Za-z])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9A-Za-z]|$)`,
        ).test(i.body)
      )
        add(i.id, "carries a canon value");
  for (const i of source)
    if (
      !i.evidenceId &&
      ["Notes", "Driftwood"].includes(i.app) &&
      reservedVocabulary.test(i.body)
    )
      add(i.id, "Wren's research");
  return out;
}
