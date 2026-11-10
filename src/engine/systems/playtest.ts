/**
 * The offline playtest log (opt-in, off by default; Settings). While it is
 * on, the game counts on this computer only:
 *   - active play time per chapter (see `isActivePlay` for what counts),
 *   - Professor hints shown per question,
 *   - wrong solves per question,
 *   - active time since the last progress (a pin, a solved question, a
 *     finished task, a new chapter), and the longest such stretch per chapter.
 *
 * Nothing is ever sent anywhere. The report the player can copy holds only
 * numbers, chapter numbers and question ids (D1.1 ...): no titles, sentences,
 * names or answers. tests/playtest-log.test.ts scans a full run's report
 * against every piece of story text.
 *
 * This module is pure: the recorder (playtestRecorder.ts) feeds it.
 */
import { deductions } from "../../content/deductions";

/**
 * Seconds without mouse, keyboard or scrolling, and with no recording or
 * video playing, before play counts as idle.
 */
export const IDLE_AFTER_SECONDS = 180;
export const PLAYTEST_LOG_VERSION = 1;

export type ChapterLog = {
  /** Active play seconds spent in this chapter. */
  activeSeconds: number;
  /** Longest active stretch without progress that ran in this chapter. */
  longestStall: number;
};
export type PlaytestLog = {
  version: number;
  /** Active play seconds in all chapters. */
  activeSeconds: number;
  /** Chapter number (as text) -> its times. */
  chapters: Record<string, ChapterLog>;
  /** Question id -> hints shown. */
  hints: Record<string, number>;
  /** Question id -> wrong solves. */
  wrongSolves: Record<string, number>;
  /** Question ids solved while recording, in order. */
  solved: string[];
  /** `activeSeconds` at the last progress. */
  lastProgressAt: number;
  /** The chapter of the last recorded second or event. */
  chapter: number | null;
};

/** The only question ids a log or report may contain. */
export const QUESTION_IDS: readonly string[] = deductions.map((d) => d.id);
const questionIds = new Set(QUESTION_IDS);
const isChapter = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 7;
const count = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

export const emptyPlaytestLog = (): PlaytestLog => ({
  version: PLAYTEST_LOG_VERSION,
  activeSeconds: 0,
  chapters: {},
  hints: {},
  wrongSolves: {},
  solved: [],
  lastProgressAt: 0,
  chapter: null,
});

/** Per-question counts from a stored object: known ids, whole numbers. */
function questionCounts(raw: unknown) {
  const out: Record<string, number> = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw))
    for (const [id, n] of Object.entries(raw))
      if (questionIds.has(id) && count(n)) out[id] = count(n);
  return out;
}

/**
 * A stored log, or an empty one. Anything missing, unknown or malformed is
 * dropped, so an absent file (every profile from before the log existed) or
 * a damaged one never stops the game from starting.
 */
export function readPlaytestLog(raw: unknown): PlaytestLog {
  const log = emptyPlaytestLog();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return log;
  const r = raw as Record<string, unknown>;
  log.activeSeconds = count(r.activeSeconds);
  if (r.chapters && typeof r.chapters === "object")
    for (const [key, value] of Object.entries(r.chapters)) {
      if (!isChapter(Number(key)) || String(Number(key)) !== key) continue;
      const c = (value ?? {}) as Record<string, unknown>;
      log.chapters[key] = {
        activeSeconds: count(c.activeSeconds),
        longestStall: count(c.longestStall),
      };
    }
  log.hints = questionCounts(r.hints);
  log.wrongSolves = questionCounts(r.wrongSolves);
  if (Array.isArray(r.solved))
    log.solved = [
      ...new Set(
        r.solved.filter(
          (id): id is string => typeof id === "string" && questionIds.has(id),
        ),
      ),
    ];
  log.lastProgressAt = Math.min(count(r.lastProgressAt), log.activeSeconds);
  log.chapter = isChapter(r.chapter) ? r.chapter : null;
  return log;
}

/** Anything worth reporting has been recorded. */
export const hasPlaytestData = (log: PlaytestLog) =>
  log.activeSeconds > 0 ||
  log.solved.length > 0 ||
  Object.keys(log.hints).length > 0 ||
  Object.keys(log.wrongSolves).length > 0;

/**
 * Does this second count as active play? The window must be on screen and
 * in front, and the player must have used the mouse or keyboard, scrolled
 * a window, or had a recording or video playing, within the last
 * IDLE_AFTER_SECONDS. The game clock itself only runs on the desktop,
 * outside the portal and endings.
 */
export function isActivePlay(input: {
  visible: boolean;
  focused: boolean;
  secondsSinceInput: number;
}) {
  return (
    input.visible &&
    input.focused &&
    input.secondsSinceInput < IDLE_AFTER_SECONDS
  );
}

const chapterOf = (log: PlaytestLog, chapter: number): ChapterLog =>
  log.chapters[String(chapter)] ?? { activeSeconds: 0, longestStall: 0 };

/** One second of active play in `chapter`. */
export function addActiveSecond(
  log: PlaytestLog,
  chapter: number,
): PlaytestLog {
  if (!isChapter(chapter)) return log;
  const activeSeconds = log.activeSeconds + 1,
    current = chapterOf(log, chapter);
  return {
    ...log,
    activeSeconds,
    chapter,
    chapters: {
      ...log.chapters,
      [String(chapter)]: {
        activeSeconds: current.activeSeconds + 1,
        longestStall: Math.max(
          current.longestStall,
          activeSeconds - log.lastProgressAt,
        ),
      },
    },
  };
}

/** The player made progress: the stall clock starts again. */
export function addProgress(
  log: PlaytestLog,
  chapter: number,
  solvedQuestion?: string,
): PlaytestLog {
  const solved =
    solvedQuestion &&
    questionIds.has(solvedQuestion) &&
    !log.solved.includes(solvedQuestion)
      ? [...log.solved, solvedQuestion]
      : log.solved;
  return {
    ...log,
    solved,
    lastProgressAt: log.activeSeconds,
    chapter: isChapter(chapter) ? chapter : log.chapter,
  };
}

function bump(
  log: PlaytestLog,
  field: "hints" | "wrongSolves",
  question: string,
): PlaytestLog {
  if (!questionIds.has(question)) return log;
  return {
    ...log,
    [field]: { ...log[field], [question]: (log[field][question] ?? 0) + 1 },
  };
}
export const addHint = (log: PlaytestLog, question: string) =>
  bump(log, "hints", question);
export const addWrongSolve = (log: PlaytestLog, question: string) =>
  bump(log, "wrongSolves", question);

/** Active seconds since the last progress. */
export const secondsSinceProgress = (log: PlaytestLog) =>
  log.activeSeconds - log.lastProgressAt;

/** "45 s", "12 min 05 s", "1 h 02 min". Never a clock-style "h:mm". */
export function durationLabel(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    rest = s % 60;
  if (h) return `${h} h ${String(m).padStart(2, "0")} min`;
  return `${m} min ${String(rest).padStart(2, "0")} s`;
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * Every fixed piece of text the report uses. The report is these strings
 * with numbers, chapter numbers and question ids filled in, nothing else
 * (the scan test checks every word of a report against this list).
 */
export const REPORT_TEXT = {
  heading: "AFTERWORD playtest report",
  version: "Game version",
  intro:
    "Recorded on this computer only and never sent anywhere. Active play counts while the game window is in front on the desktop and the mouse or keyboard was used, a window was scrolled, or a recording or video was playing, in the last 3 minutes.",
  total: "Total active play",
  current: "Current chapter",
  sinceProgress: "Time since last progress",
  progressNote:
    "Progress means a pinned card, a solved question, a finished task or a new chapter.",
  chapters: "Chapters",
  chapter: "Chapter",
  active: "active",
  stall: "longest stretch without progress",
  questions: "Questions",
  solved: "solved",
  open: "not solved",
  hint: "hint",
  hints: "hints",
  wrong: "wrong solve",
  wrongs: "wrong solves",
  none: "Nothing recorded yet.",
  units: "s min h",
} as const;

/** The plain-text report: numbers, chapter numbers and question ids only. */
export function playtestReport(log: PlaytestLog, version?: string) {
  const t = REPORT_TEXT,
    lines: string[] = [t.heading];
  if (version && /^[0-9][0-9A-Za-z.+-]*$/.test(version))
    lines.push(`${t.version}: ${version}`);
  lines.push("", t.intro, "");
  if (!hasPlaytestData(log)) {
    lines.push(t.none);
    return lines.join("\n");
  }
  lines.push(`${t.total}: ${durationLabel(log.activeSeconds)}`);
  if (log.chapter !== null) lines.push(`${t.current}: ${log.chapter}`);
  lines.push(
    `${t.sinceProgress}: ${durationLabel(secondsSinceProgress(log))}`,
    t.progressNote,
    "",
    `${t.chapters}:`,
  );
  const chapters = Object.keys(log.chapters)
    .map(Number)
    .sort((a, b) => a - b);
  for (const c of chapters) {
    const entry = log.chapters[String(c)];
    lines.push(
      `  ${t.chapter} ${c}: ${durationLabel(entry.activeSeconds)} ${t.active}; ${t.stall} ${durationLabel(entry.longestStall)}`,
    );
  }
  lines.push("", `${t.questions}:`);
  for (const id of QUESTION_IDS) {
    const hints = log.hints[id] ?? 0,
      wrong = log.wrongSolves[id] ?? 0,
      solved = log.solved.includes(id);
    if (!hints && !wrong && !solved) continue;
    lines.push(
      `  ${id}: ${solved ? t.solved : t.open}; ${plural(hints, t.hint, t.hints)}; ${plural(wrong, t.wrong, t.wrongs)}`,
    );
  }
  return lines.join("\n");
}
