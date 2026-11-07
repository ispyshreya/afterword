import { canon } from "../../content/canon";
import { addSeconds, clockLabel, weekdayLabel } from "../../content/dates";

/**
 * The in-game clock. Play time drives everything: the laptop's wall clock
 * starts at the canon "present" and advances one second per tick while the
 * desktop is on screen. Dates stay zone-independent (see content/dates).
 */
export const TICK_MS = 1000;

/** Length of the remote wipe countdown, in seconds. */
export const WIPE_TOTAL_SECONDS = 300;

/** Wall-clock "YYYY-MM-DDTHH:MM:SS" after `playtimeSeconds` of play. */
export const gameClock = (playtimeSeconds: number) =>
  addSeconds(canon.dates.present, playtimeSeconds);

/** The taskbar tray text, e.g. "Mon 9:14 AM". */
export function trayClockLabel(playtimeSeconds: number) {
  const now = gameClock(playtimeSeconds);
  return `${weekdayLabel(now)} ${clockLabel(now)}`;
}

/** "m:ss" for a countdown. */
export const countdownLabel = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Calls `tick` once a second while `running()` is true. Returns a stop
 * function.
 */
export function startClock(tick: () => void, running: () => boolean) {
  const timer = setInterval(() => {
    if (running()) tick();
  }, TICK_MS);
  return () => clearInterval(timer);
}
