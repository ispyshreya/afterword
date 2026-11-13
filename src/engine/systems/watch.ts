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
