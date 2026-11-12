import type { Condition } from "../rules";

/**
 * Supervisor chat scripts (BUILD_SPEC section 7, "Chat system").
 *
 * A beat is a short exchange: Marcus's lines, then (usually) two or three
 * replies for the player. Rule tables start scripted and reactive beats with
 * a `chat` action. Standing beats (`offer`) are questions the player can raise
 * on their own while the condition holds.
 */

/** One step of Marcus's delivery: the typing indicator, or a silence. */
export type Pace = { typing: number | "auto" } | { pause: number };

export type Line =
  | string
  | {
      text: string;
      /** Delivery before the line appears. Default: one typing step sized to the text. */
      pace?: Pace[];
      /** Milliseconds of enforced silence after the line. */
      holdAfter?: number;
    }
  /** An evidence line: Marcus says that evidence item's text. */
  | { evidence: string }
  /**
   * The typing indicator shows for `ghost` ms, then stops. Nothing is sent.
   * `after` is a silence before the indicator appears.
   */
  | { ghost: number; after?: number };

export type Choice = {
  id: string;
  /** Button text. */
  label: string;
  /** What the player sends; defaults to the label. */
  say?: string;
  /** Flags this answer sets. Every scripted answer sets at least one. */
  flags: string[];
  reply?: Line[];
  /** Standing beats: this question is only offered while this holds. */
  offer?: Condition;
};

export type Beat = {
  id: string;
  lines: Line[];
  choices?: Choice[];
  /**
   * Standing beat: offered without a trigger while this holds. Each of its
   * choices can be asked once. Other beats close after one answer.
   */
  offer?: Condition;
  /**
   * Once this holds the beat is no longer the current one: its replies leave
   * the reply strip for the Earlier questions drawer. Replies never expire.
   */
  closes?: Condition;
  /**
   * The drawer's one-line reminder of what he asked, when no line of the beat
   * does it on its own (see beatReminder).
   */
  reminder?: string;
};

/** Typing delay for a line (BUILD_SPEC: 35 ms per character, 600-3500 ms). */
export const TYPING_MS_PER_CHAR = 35;
export const TYPING_MIN_MS = 600;
export const TYPING_MAX_MS = 3500;
export function typingDelay(text: string) {
  return Math.min(
    TYPING_MAX_MS,
    Math.max(TYPING_MIN_MS, text.length * TYPING_MS_PER_CHAR),
  );
}
