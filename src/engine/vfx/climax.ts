import { WIPE_TOTAL_SECONDS } from "../systems/clock";
import type { EndingId } from "../../content/endings";

/**
 * The remote wipe's climax (round 15, E1): a staged escalation on top of the
 * existing wipe timeline (set piece 8). Everything here is a pure function of
 * the wipe's own clock (`wipeSeconds`, the seconds left), so the story state
 * never waits on it and a test can walk the whole schedule.
 *
 * Stages, by seconds into the wipe (paced so a quick player sees them):
 *   steady   – 0:00-1:00: files vanish batch by batch, the batch ticks, the
 *              camera light watches, small wallpaper flickers;
 *   unease   – 1:00-2:00: glitch bursts, a colour shift, deleted files fly
 *              to the bin, the supervisor starts writing in capitals;
 *   melt     – from 2:00: windows of wiped apps melt off the stage;
 *   collapse – the final 30 s: everything at full intensity (bursts close
 *              together, the bar shudders, the last windows go faster).
 * Every ending in which the wipe completes (the bar reaches 100%) fakes a
 * crash, goes black and reboots into its epilogue, once. Endings that stop
 * the wipe cut straight to their own sequence (no crash, no reboot).
 *
 * Nothing here removes or blocks anything an ending needs: only windows of
 * apps in MELT_APPS melt, a melting window never takes the pointer, and the
 * console, the mounted drive's apps, mail and the cached tips page stay.
 */
export type ClimaxStage = "steady" | "unease" | "melt" | "collapse";

/** Seconds into the wipe at which each stage begins, in order. */
export const CLIMAX_STAGES: readonly { stage: ClimaxStage; from: number }[] = [
  { stage: "steady", from: 0 },
  { stage: "unease", from: 60 },
  { stage: "melt", from: 120 },
  { stage: "collapse", from: WIPE_TOTAL_SECONDS - 30 },
];

/** Seconds since the wipe began, or null when it is not running. */
export function wipeElapsed(wipeSeconds: number | null): number | null {
  if (wipeSeconds === null) return null;
  return Math.max(
    0,
    Math.min(WIPE_TOTAL_SECONDS, WIPE_TOTAL_SECONDS - wipeSeconds),
  );
}

/** The stage for this many seconds left on the wipe, or null when not wiping. */
export function climaxStage(wipeSeconds: number | null): ClimaxStage | null {
  const elapsed = wipeElapsed(wipeSeconds);
  if (elapsed === null) return null;
  let stage: ClimaxStage = "steady";
  for (const s of CLIMAX_STAGES) if (elapsed >= s.from) stage = s.stage;
  return stage;
}

/** Stage order, for "at least this stage" checks. */
export const stageRank = (stage: ClimaxStage | null) =>
  stage === null ? -1 : CLIMAX_STAGES.findIndex((s) => s.stage === stage);

type Rand = () => number;
const between = (rand: Rand, lo: number, hi: number) => lo + rand() * (hi - lo);

/**
 * Milliseconds between glitch bursts per stage (full effects). The first
 * stage has none of its own: small wallpaper flickers stand in for them.
 */
export const CLIMAX_GLITCH_MS: Record<
  ClimaxStage,
  readonly [number, number] | null
> = {
  steady: null,
  unease: [14000, 20000],
  melt: [9000, 14000],
  collapse: [5000, 8000],
};

/**
 * Reduce Flashing's cadence, the spec's base wipe cadence: one gentle
 * change every 20-30 s at most, whatever the stage.
 */
export const GENTLE_CADENCE_MS: readonly [number, number] = [20000, 30000];

/**
 * Milliseconds until the next burst during the wipe, or null when the stage
 * has none. Reduce Flashing keeps the gentle cadence at every stage that
 * bursts, so the colour shift that replaces a burst never comes in quick
 * succession.
 */
export function climaxGlitchDelay(
  stage: ClimaxStage,
  reduceFlashing: boolean,
  rand: Rand = Math.random,
): number | null {
  const range = CLIMAX_GLITCH_MS[stage];
  if (!range) return null;
  const [lo, hi] = reduceFlashing ? GENTLE_CADENCE_MS : range;
  return between(rand, lo, hi);
}

/** Milliseconds between the first stage's small wallpaper flickers. */
export const CLIMAX_FLICKER_MS: readonly [number, number] = [6000, 12000];

/**
 * Milliseconds until the next small wallpaper flicker of the wipe, or null
 * outside the first stage (bursts take over from there). Reduce Flashing
 * spaces the slow dimming that replaces a flicker at the gentle cadence.
 */
export function climaxFlickerDelay(
  stage: ClimaxStage | null,
  reduceFlashing: boolean,
  rand: Rand = Math.random,
): number | null {
  if (stage !== "steady") return null;
  const [lo, hi] = reduceFlashing ? GENTLE_CADENCE_MS : CLIMAX_FLICKER_MS;
  return between(rand, lo, hi);
}

// --- Windows melting off-stage ----------------------------------------------

/**
 * Apps whose windows melt. Every one is wiped in batches (WIPE_POLICY) and
 * holds nothing an ending needs. The mounted drive's apps (My Files,
 * Waveline, Reel, file viewers), mail (Drafts), the browser (tips page),
 * the Recycle Bin and the sheet app (late notes), the Notebook, the chat,
 * the process list and This Device never melt.
 */
export const MELT_APPS: readonly string[] = [
  "Notes",
  "Snapshots",
  "Relay",
  "Calendar",
  "Corkboard",
  "Hearth Home",
  "Pulse",
  "MedDrop",
];

/** Apps an ending's actions use; a test keeps them out of MELT_APPS. */
export const ENDING_APPS: readonly string[] = [
  "Postbox",
  "Driftwood",
  "My Files",
  "Waveline",
  "Reel",
  "Document",
  "Recycle Bin",
  "Tally",
  "Notebook",
  "Chat",
  "Processes",
  "This Device",
  "TIDEPOOL",
];

/** One window melts at most this often in the melt stage. */
export const MELT_EVERY_SECONDS = 7;
/** ...and this often in the final stage, at full intensity. */
export const MELT_EVERY_SECONDS_COLLAPSE = 4;
/** How long a window takes to melt off the stage. */
export const MELT_MS = 1400;

/** Is a melt due at `elapsed` seconds, the last one having been at `last`? */
export function meltDue(
  wipeSeconds: number | null,
  lastMeltAt: number | null,
): boolean {
  const elapsed = wipeElapsed(wipeSeconds);
  if (
    elapsed === null ||
    stageRank(climaxStage(wipeSeconds)) < stageRank("melt")
  )
    return false;
  const every =
    climaxStage(wipeSeconds) === "collapse"
      ? MELT_EVERY_SECONDS_COLLAPSE
      : MELT_EVERY_SECONDS;
  return lastMeltAt === null || elapsed - lastMeltAt >= every;
}

export type MeltCandidate = {
  id: string;
  app: string;
  z: number;
  minimized: boolean;
};

/**
 * The next window to melt: the furthest back open window of a MELT_APPS
 * app that is not already melting. Null when there is none.
 */
export function meltVictim(
  windows: readonly MeltCandidate[],
  melting: readonly string[],
): string | null {
  const options = windows.filter(
    (w) => !w.minimized && MELT_APPS.includes(w.app) && !melting.includes(w.id),
  );
  if (!options.length) return null;
  return options.reduce((a, b) => (b.z < a.z ? b : a)).id;
}

// --- Files flying to the Recycle Bin -----------------------------------------

/** The wipe removes a batch every this many seconds (content/index.ts). */
export const WIPE_BATCH_SECONDS = 20;
/** File sprites launched per batch, at most. */
export const MAX_FLIGHTS_PER_BATCH = 6;
/** File sprites in the air at once, at most. */
export const MAX_FLIGHTS_LIVE = 12;
/** One file's flight to the bin. */
export const FILE_FLIGHT_MS = 900;
/** Gap between launches in one batch. */
export const FILE_FLIGHT_STAGGER_MS = 110;

/**
 * Did the wipe cross a batch edge between two readings of its clock, with
 * files flying from the unease stage on? Never under Reduce Motion (files
 * then simply leave with the existing 80 ms fade).
 */
export function batchFlightsDue(
  before: number | null,
  now: number | null,
  reduceMotion: boolean,
): boolean {
  if (reduceMotion || before === null || now === null) return false;
  if (stageRank(climaxStage(now)) < stageRank("unease")) return false;
  const a = wipeElapsed(before)!,
    b = wipeElapsed(now)!;
  return (
    Math.floor(b / WIPE_BATCH_SECONDS) > Math.floor(a / WIPE_BATCH_SECONDS)
  );
}

/** How many sprites to launch, given how many windows and live flights. */
export function flightCount(sources: number, live: number): number {
  if (sources <= 0) return 0;
  return Math.max(0, Math.min(MAX_FLIGHTS_PER_BATCH, MAX_FLIGHTS_LIVE - live));
}

// --- The tint ------------------------------------------------------------------

/** Opacity of the climax tint per stage (a steady layer, never pulsing). */
export const CLIMAX_TINT: Record<ClimaxStage, number> = {
  steady: 0,
  unease: 0.14,
  melt: 0.24,
  collapse: 0.34,
};
/** The tint eases to its next stage over this long (instant under Reduce Motion). */
export const CLIMAX_TINT_MS = 4000;

// --- Leaving the wipe ----------------------------------------------------------

/**
 * Endings in which the wipe completes: its bar reaches 100%, whichever way
 * the ending was reached. The others stop the wipe or never start it.
 */
export const WIPE_COMPLETES: readonly EndingId[] = ["A", "B"];

/**
 * How the desktop leaves for an ending. Every ending in which the wipe
 * completes fakes a crash and reboots into its epilogue; the others cut to
 * their own sequence.
 */
export type ClimaxExit = "crash" | "cut";
export function climaxExit(ending: EndingId | null): ClimaxExit {
  return ending !== null && WIPE_COMPLETES.includes(ending) ? "crash" : "cut";
}

export type CrashPhase = "tear" | "stop" | "black" | "reboot";
export type CrashStep = { phase: CrashPhase; at: number; ms: number };

/** The crash's phase lengths with full effects. */
export const CRASH_MS = {
  tear: 450,
  stop: 3600,
  black: 1200,
  reboot: 2800,
} as const;

/**
 * The fake crash, phase by phase. Reduce Flashing drops the torn-screen
 * phase and every change of screen fades over `fadeMs` instead of cutting;
 * Reduce Motion drops the tear too and fades in 80 ms (the holds, which are
 * timing rather than motion, stay). With both, the gentle fade wins: one
 * slow change per phase, never a sudden swing in brightness.
 */
export function crashTimeline(settings: {
  reduceMotion: boolean;
  reduceFlashing: boolean;
}): { steps: CrashStep[]; fadeMs: number; total: number } {
  const tear = !settings.reduceMotion && !settings.reduceFlashing;
  const fadeMs = settings.reduceFlashing ? 600 : settings.reduceMotion ? 80 : 0;
  const order: CrashPhase[] = tear
    ? ["tear", "stop", "black", "reboot"]
    : ["stop", "black", "reboot"];
  let at = 0;
  const steps = order.map((phase) => {
    const step = { phase, at, ms: CRASH_MS[phase] };
    at += step.ms;
    return step;
  });
  return { steps, fadeMs, total: at };
}

/** The crash phase at `ms` into the sequence, or null once it is over. */
export function crashPhaseAt(
  steps: readonly CrashStep[],
  ms: number,
): CrashPhase | null {
  for (const s of steps) if (ms >= s.at && ms < s.at + s.ms) return s.phase;
  return null;
}
