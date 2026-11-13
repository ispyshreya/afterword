/**
 * The watched state. While the laptop is being watched the camera light is
 * on, the tray ghost's eyes are open and the fan works harder. A rule starts
 * it (`{ watch: seconds }`, content/rules.ts); it ends by itself when play
 * time passes `watchedUntil`. Rules read it through the `watched` and
 * `watchRested` conditions; components and later systems read it here.
 */
export type WatchState = { playtimeSeconds: number; watchedUntil?: number };

/** Is the laptop being watched right now? */
export const isWatched = (s: WatchState) =>
  s.playtimeSeconds < (s.watchedUntil ?? 0);

/** Seconds of watching left (0 when not watched). */
export const watchSecondsLeft = (s: WatchState) =>
  Math.max(0, (s.watchedUntil ?? 0) - s.playtimeSeconds);

/**
 * Is the camera light on? It is on for the whole watched state, and for
 * the moment of a one-off blink (a `ledBlink` rule action; `blinking` is
 * that blink, engine/vfx/fxStore.ts).
 */
export const cameraLit = (s: WatchState, blinking = false) =>
  isWatched(s) || blinking;

/**
 * The tray ghost's eyes, in every chapter: open exactly while the camera
 * light is on (the player is being watched), shut otherwise.
 */
export const trayEyesOpen = cameraLit;

/**
 * The supervisor's presence (S6). From Chapter 4 until the lockdown (so
 * never in the last chapter, nor during the wipe), his status cycles: for the last `AWAY_SECONDS` of every
 * `PRESENCE_CYCLE` seconds of the chapter he is away, unless he has said
 * anything since that stretch began (speaking brings him back). While he is
 * away the camera light is off and the laptop is never watched.
 */
export const PRESENCE_FROM_CHAPTER = 4;
export const PRESENCE_CYCLE = 150;
export const AWAY_SECONDS = 45;

export type PresenceState = WatchState & {
  chapter: number;
  chapterSeconds?: number;
  lockdownAt: number | null;
  wipeSeconds?: number | null;
  chatLog: readonly { who?: string; at?: number }[];
};

/** Is the supervisor away from his desk right now? */
export function isAway(s: PresenceState): boolean {
  if (s.chapter < PRESENCE_FROM_CHAPTER) return false;
  if (s.lockdownAt !== null || s.wipeSeconds != null) return false;
  const phase = (s.chapterSeconds ?? 0) % PRESENCE_CYCLE,
    from = PRESENCE_CYCLE - AWAY_SECONDS;
  if (phase < from) return false;
  const since = s.playtimeSeconds - (phase - from);
  return !s.chatLog.some((m) => m.who === "Marcus" && (m.at ?? 0) >= since);
}
