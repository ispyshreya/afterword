/**
 * Feeds the offline playtest log (playtest.ts) while the Settings option is
 * on. It listens to the trigger bus for hints, wrong solves and progress, and
 * counts one active second per clock second when `isActivePlay` agrees.
 * Only the player's own assignment is recorded (not Chapter Select replays).
 *
 * The log is written to the profile's saves folder as playtest.json through
 * the same local save channel as settings.json. Nothing is sent anywhere.
 */
import { create } from "zustand";
import { useGame } from "../state/store";
import { writeSave } from "../state/saves";
import { BusEvent, triggers } from "./triggers";
import {
  addActiveSecond,
  addHint,
  addProgress,
  addWrongSolve,
  emptyPlaytestLog,
  isActivePlay,
  PlaytestLog,
  readPlaytestLog,
} from "./playtest";

/** The save key (saves/playtest.json). */
export const PLAYTEST_SAVE_KEY = "playtest";
/** Unsaved changes are written at most this often while playing. */
const FLUSH_EVERY_MS = 15000;

export const usePlaytest = create<{ log: PlaytestLog }>(() => ({
  log: emptyPlaytestLog(),
}));

let dirty = false;
let lastFlush = 0;
const update = (change: (log: PlaytestLog) => PlaytestLog) => {
  const before = usePlaytest.getState().log,
    log = change(before);
  if (log === before) return;
  usePlaytest.setState({ log });
  dirty = true;
};

/** Write the log now if it changed. */
export async function flushPlaytest() {
  if (!dirty) return;
  dirty = false;
  lastFlush = Date.now();
  await writeSave(PLAYTEST_SAVE_KEY, usePlaytest.getState().log).catch(() => {
    dirty = true;
  });
}

/** The stored log from the profile (missing or damaged: an empty log). */
export function loadPlaytest(raw: unknown) {
  usePlaytest.setState({ log: readPlaytestLog(raw) });
  dirty = false;
}

/** Forget everything recorded, on screen and on disk. */
export async function clearPlaytest() {
  usePlaytest.setState({ log: emptyPlaytestLog() });
  dirty = true;
  await flushPlaytest();
}

/** Is this moment recorded: the option on, in the player's own started run. */
export function recording() {
  const g = useGame.getState();
  return (
    g.settings.playtestLog === true &&
    g.run === "main" &&
    g.started &&
    !g.ending &&
    !g.completedWith
  );
}

/** Progress events: the same moments the game counts as progress. */
const PROGRESS = new Set([
  "evidencePinned",
  "deductionSolved",
  "objectiveDone",
  "chapterChanged",
]);

/** Apply one trigger-bus event to the log (when recording). */
export function playtestEvent(event: BusEvent) {
  if (!recording()) return;
  const chapter = useGame.getState().chapter;
  if (event.type === "hintShown" && event.id)
    update((log) => addHint(log, event.id!));
  else if (event.type === "deductionWrong" && event.id)
    update((log) => addWrongSolve(log, event.id!));
  else if (PROGRESS.has(event.type))
    update((log) =>
      addProgress(
        log,
        chapter,
        event.type === "deductionSolved" ? event.id : undefined,
      ),
    );
}

/** One clock second: counted when recording and `active`. */
export function playtestSecond(active: boolean) {
  if (!active || !recording()) return;
  update((log) => addActiveSecond(log, useGame.getState().chapter));
}

/**
 * Browser events that count as the player being there. Scrolling counts in
 * any app window: a scroll event does not bubble, but the window hears it in
 * the capture phase wherever it happens, whether it came from the wheel, the
 * keyboard or a dragged scrollbar.
 */
export const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "scroll",
] as const;

/**
 * Start listening in the browser. `running` says whether the game clock is
 * running (the desktop is on screen). Returns a stop function.
 */
export function startPlaytestRecorder(running: () => boolean) {
  let lastInput = Date.now(),
    // Set by the main process when the window is minimized or hidden.
    away = false;
  const touched = () => {
    lastInput = Date.now();
  };
  const left = () => {
    away = true;
    void flushPlaytest();
  };
  const back = () => {
    away = false;
  };
  for (const type of ACTIVITY_EVENTS)
    window.addEventListener(type, touched, { passive: true, capture: true });
  const stopBus = triggers.subscribe((event) => {
    // A recording or video playing counts as being there.
    if (event.type === "playback") touched();
    playtestEvent(event);
  });
  const timer = setInterval(() => {
    if (running())
      playtestSecond(
        isActivePlay({
          visible: !away && document.visibilityState === "visible",
          focused: document.hasFocus(),
          secondsSinceInput: (Date.now() - lastInput) / 1000,
        }),
      );
    if (dirty && Date.now() - lastFlush >= FLUSH_EVERY_MS) void flushPlaytest();
  }, 1000);
  const flushNow = () => void flushPlaytest();
  const hidden = () => {
    if (document.visibilityState === "hidden") flushNow();
  };
  document.addEventListener("visibilitychange", hidden);
  window.addEventListener("afterword-quit", flushNow);
  window.addEventListener("beforeunload", flushNow);
  window.addEventListener("afterword-away", left);
  window.addEventListener("afterword-back", back);
  return () => {
    for (const type of ACTIVITY_EVENTS)
      window.removeEventListener(type, touched, { capture: true });
    stopBus();
    clearInterval(timer);
    document.removeEventListener("visibilitychange", hidden);
    window.removeEventListener("afterword-quit", flushNow);
    window.removeEventListener("beforeunload", flushNow);
    window.removeEventListener("afterword-away", left);
    window.removeEventListener("afterword-back", back);
    flushNow();
  };
}
