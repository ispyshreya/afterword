import { create } from "zustand";

/**
 * Presentation-only state for set pieces and effects. Nothing here is saved
 * or read by the story; it only tells components how to look right now.
 */
export type FxState = {
  /** While set, the chat window's title bar shows this instead of its title. */
  chatTitle: string | null;
  /** A portrait seed shown sliding in beside the chat avatar. */
  chatPhoto: string | null;
  /** Window id -> extra class on that window (e.g. a greyed title bar). */
  windowClass: Record<string, string>;
  /** How Aftie in the console behaves for a moment. */
  aftie: "look" | "wave" | null;
  /** Tool tiles that are flipping over right now. */
  flipping: string[];
  /** Increments for each glitch burst; the stage listens for changes. */
  glitch: number;
  /**
   * The ghost cursor (engine/vfx/GhostCursor.tsx): the desktop item it has
   * clicked on, and the one it is carrying (shown faded where it was).
   */
  ghostPicked: string | null;
  ghostHeld: string | null;
  /** A one-off camera light blink is lit right now (systems/watch.ts cameraLit). */
  ledBlink: boolean;
};

export const useFx = create<FxState>(() => ({
  chatTitle: null,
  chatPhoto: null,
  windowClass: {},
  aftie: null,
  flipping: [],
  glitch: 0,
  ghostPicked: null,
  ghostHeld: null,
  ledBlink: false,
}));

/** Give a window an extra class for `ms` milliseconds. */
export function flashWindowClass(id: string, cls: string, ms: number) {
  useFx.setState((s) => ({ windowClass: { ...s.windowClass, [id]: cls } }));
  setTimeout(() => {
    useFx.setState((s) => {
      if (s.windowClass[id] !== cls) return s;
      const next = { ...s.windowClass };
      delete next[id];
      return { windowClass: next };
    });
  }, ms);
}

let aftieTimer: ReturnType<typeof setTimeout> | null = null;
/** Aftie looks or waves for `ms`. */
export function aftieMood(mood: "look" | "wave", ms: number) {
  useFx.setState({ aftie: mood });
  if (aftieTimer) clearTimeout(aftieTimer);
  aftieTimer = setTimeout(() => useFx.setState({ aftie: null }), ms);
}

/** Start a glitch burst (the stage layer decides how it looks). */
export const glitchBurst = () => useFx.setState((s) => ({ glitch: s.glitch + 1 }));
