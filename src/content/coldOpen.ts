import { canon } from "./canon";

/**
 * The cold open (round 15, O1): about twenty seconds before the first boot of
 * a new assignment. Black, a device log ticking through the times of one
 * night, a few files going away one by one, then the connection line the boot
 * sequence picks up. The log's times come from canon; the lines say nothing
 * about what happened. All timing lives here so the screen and the tests read
 * the same schedule, and it is identical under every setting.
 */

/** Night log: clock time from canon, then a neutral device event. */
const logTimes = [
  canon.dates.textTess,
  canon.dates.doorbell,
  canon.dates.unlock,
  canon.dates.lights,
  canon.dates.heartZero,
  canon.dates.manualLock,
  canon.dates.deletion,
].map((iso) => iso.slice(11, 16));
const logEvents = [
  "session resumed",
  "sync paused",
  "sync resumed",
  "index updated",
  "session resumed",
  "volume locked",
  "removed 6 items",
];
export const COLD_OPEN_LOG = logTimes.map((time, i) => ({
  time,
  text: logEvents[i],
}));

/** Files that go away in the second part, in order. */
export const COLD_OPEN_FILES = [
  "untitled_03.wav",
  "draft_notes.txt",
  "scratch_rec.mp4",
  "voice_0207.m4a",
  "thread_export.txt",
  "IMG_5583.jpg",
] as const;

/** Wait before the first log line. */
export const COLD_OPEN_BLACK_MS = 1200;
/** Between log lines. */
export const COLD_OPEN_LOG_STEP_MS = 1100;
/** After the last log line, before the first file goes. */
export const COLD_OPEN_FILES_GAP_MS = 1100;
/** Between files going. */
export const COLD_OPEN_FILE_STEP_MS = 700;
/** After the last file, before the connection line. */
export const COLD_OPEN_CONNECT_GAP_MS = 1300;
/** The connection line is on screen this long before the sequence ends. */
export const COLD_OPEN_CONNECT_MS = 5000;

export const COLD_OPEN_FILES_AT =
  COLD_OPEN_BLACK_MS +
  COLD_OPEN_LOG.length * COLD_OPEN_LOG_STEP_MS +
  COLD_OPEN_FILES_GAP_MS;
export const COLD_OPEN_CONNECT_AT =
  COLD_OPEN_FILES_AT +
  COLD_OPEN_FILES.length * COLD_OPEN_FILE_STEP_MS +
  COLD_OPEN_CONNECT_GAP_MS;
export const COLD_OPEN_TOTAL_MS = COLD_OPEN_CONNECT_AT + COLD_OPEN_CONNECT_MS;
export const COLD_OPEN_CONNECT_LINE = `Connecting to device ${canon.device}…`;

export type ColdOpenFrame = {
  /** Log lines on screen. */
  logShown: number;
  /** The file list is on screen (from the last log line). */
  filesShown: boolean;
  /** Files already gone. */
  filesGone: number;
  /** The connection line is on screen. */
  connecting: boolean;
  /** Fraction of the connection line typed, 0..1. */
  typed: number;
};

/** What is on screen `ms` after the start. */
export function coldOpenFrame(ms: number): ColdOpenFrame {
  const logShown = Math.max(
    0,
    Math.min(
      COLD_OPEN_LOG.length,
      Math.floor((ms - COLD_OPEN_BLACK_MS) / COLD_OPEN_LOG_STEP_MS) + 1,
    ),
  );
  const filesGone = Math.max(
    0,
    Math.min(
      COLD_OPEN_FILES.length,
      Math.floor((ms - COLD_OPEN_FILES_AT) / COLD_OPEN_FILE_STEP_MS) + 1,
    ),
  );
  const filesShown = logShown === COLD_OPEN_LOG.length;
  const connecting = ms >= COLD_OPEN_CONNECT_AT;
  const typed = connecting
    ? Math.min(1, (ms - COLD_OPEN_CONNECT_AT) / 1500)
    : 0;
  return { logShown, filesShown, filesGone, connecting, typed };
}
