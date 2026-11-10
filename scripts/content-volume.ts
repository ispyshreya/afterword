// Content volume report: how much the player can read in each app and
// chapter, and a reading-time estimate for a first playthrough.
//
//   npx tsx scripts/content-volume.ts          (table)
//   npx tsx scripts/content-volume.ts --json   (machine-readable)
//
// Counts and words come from the content tables. The time estimate is a
// model, not a measurement:
//   - a player meets an item in the chapter it first appears (restored
//     Season 2 files in Chapter 1, the mounted drive in Chapter 7);
//   - every list row costs a glance (ROW_SECONDS);
//   - an item's words are read at READ_WPM when it is opened, and a player
//     opens a share of each app's items (OPEN_RATE); required items are
//     always opened;
//   - each deduction page costs PAGE_MINUTES of thinking, pinning and
//     solving, and each chapter CHAPTER_MINUTES of tasks, chat and set pieces.
// OPEN_RATE was fitted once so that the model reproduces a real first
// playthrough's Chapters 0 to 4 (2 h 19 min) on the content before the cut.
import { content } from "../src/content";
import { browserHistory } from "../src/content/browser";
import { deletedBatch } from "../src/content/recycle";
import { deductions } from "../src/content/deductions";
import { requiredContent } from "../tests/required-content";
import { ContentItem } from "../src/content/types";

const READ_WPM = 220;
const ROW_SECONDS = 1.5;
const PAGE_MINUTES = 3;
const CHAPTER_MINUTES = 4;
/** Share of an app's ordinary items a first-time player opens (fitted). */
export const OPEN_RATE = Number(process.env.AFTERWORD_OPEN_RATE ?? 0.21);

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const batch = new Set(deletedBatch.map((f) => f.contentRef));
/** The chapter a player first meets an item. */
function chapterOf(i: ContentItem) {
  if (i.requires === "mounted" || i.folder === "T:") return 7;
  if (batch.has(i.id)) return Math.max(1, i.chapter);
  if (i.hidden || i.folder === "Hidden") return Math.max(4, i.chapter);
  return i.chapter;
}
/** The kind of thing an item is, for the report's rows. */
function typeOf(i: ContentItem) {
  if (batch.has(i.id))
    return /^episode\d$/.test(i.id) ? "episodes" : "restored Season 2 files";
  if (i.app === "Postbox")
    return i.folder === "Drafts"
      ? "drafts"
      : i.folder === "Rules"
        ? "mail rules"
        : "emails";
  if (i.app === "Relay") return "messages";
  if (i.app === "Snapshots") return "photos";
  if (i.app === "Calendar") return "calendar events";
  if (i.app === "Notes") return "notes";
  if (i.app === "Driftwood") return "cached pages";
  if (i.app === "Waveline") return "recordings";
  if (i.app === "Recycle Bin") return "Recycle Bin entries";
  if (i.app === "My Files") return "files";
  return "records (" + i.app + ")";
}

export function volume() {
  const required = requiredContent();
  const rows: Record<
    string,
    { count: number; words: number; byChapter: number[] }
  > = {};
  const add = (type: string, chapter: number, w: number) => {
    const r = (rows[type] ??= {
      count: 0,
      words: 0,
      byChapter: Array(8).fill(0),
    });
    r.count++;
    r.words += w;
    r.byChapter[chapter]++;
  };
  for (const i of content) add(typeOf(i), chapterOf(i), words(i.body));
  for (let n = 0; n < browserHistory.length; n++) add("history visits", 0, 0);
  // Batch files with nothing to read: names in a folder only.
  const binRows = deletedBatch.filter(
    (f) => !content.some((c) => c.id === f.contentRef),
  );
  for (let n = 0; n < binRows.length; n++)
    add("raw Season 2 files (no text)", 1, 0);

  const seconds = Array(8).fill(0);
  const pages = Array(8).fill(0);
  for (const d of deductions) pages[d.chapter]++;
  // Required items are read in full when they first appear. An episode's
  // script and its production copies are other ways to the same words, so
  // they are not read twice.
  const sameWords = (i: ContentItem) =>
    /^script\d$/.test(i.id) || (batch.has(i.id) && !/^episode\d$/.test(i.id));
  let ordinaryWords = 0,
    rowCount = browserHistory.length + binRows.length;
  for (const i of content) {
    rowCount++;
    if (required.has(i.id) && !sameWords(i))
      seconds[chapterOf(i)] += (words(i.body) / READ_WPM) * 60;
    else if (!required.has(i.id)) ordinaryWords += words(i.body);
  }
  // Ordinary items are read while hunting for clues, so their time follows
  // the deduction pages: a chapter with more pages sees more browsing.
  const browsing =
    (OPEN_RATE * ordinaryWords * 60) / READ_WPM + rowCount * ROW_SECONDS;
  for (let c = 0; c < 8; c++) {
    seconds[c] += (browsing * pages[c]) / deductions.length;
    seconds[c] += pages[c] * PAGE_MINUTES * 60 + CHAPTER_MINUTES * 60;
  }
  const total = seconds.reduce((a, b) => a + b, 0);
  return {
    rows,
    items: content.length,
    words: content.reduce((n, i) => n + words(i.body), 0),
    minutesByChapter: seconds.map((s) => Math.round(s / 60)),
    minutesToChapter5: Math.round(
      seconds.slice(0, 5).reduce((a, b) => a + b, 0) / 60,
    ),
    totalMinutes: Math.round(total / 60),
  };
}

if (process.argv[1]?.endsWith("content-volume.ts")) {
  const v = volume();
  if (process.argv.includes("--json")) console.log(JSON.stringify(v, null, 1));
  else {
    console.log("type".padEnd(32), "count", "words", " by chapter 0-7");
    for (const [type, r] of Object.entries(v.rows).sort())
      console.log(
        type.padEnd(32),
        String(r.count).padStart(5),
        String(r.words).padStart(6),
        " " + r.byChapter.join(" "),
      );
    console.log("items", v.items, "words", v.words);
    console.log("estimated minutes by chapter", v.minutesByChapter.join(" "));
    console.log("estimated minutes, Chapters 0-4:", v.minutesToChapter5);
    console.log("estimated minutes, whole game:", v.totalMinutes);
  }
}
