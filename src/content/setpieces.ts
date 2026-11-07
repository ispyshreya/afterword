/**
 * Story moments started by `playSetPiece` rule actions (BUILD_SPEC section
 * 5, set pieces 4, 5, 7 and the chapter 2 flicker). The visual layer
 * (engine/vfx) renders whatever is described here; it doesn't know which
 * moment is which. Times are milliseconds from the start of the piece.
 */
export type RevealPiece = {
  kind: "reveal";
  /**
   * `overlay`: a split-screen overlay over the whole stage.
   * `chat`: played inside the chat window (photo beside the avatar, the
   * title bar changing one letter at a time, then a silent typing indicator).
   */
  stage: "overlay" | "chat";
  eyebrow: string;
  left: { seed: string; caption: string };
  right: { seed: string; caption: string };
  title: string;
  /** Under the portraits: matching doodles, or a typing indicator that never sends. */
  footer: "doodles" | "typing";
  /** The portraits slide together over this long. */
  slideMs: number;
  /** Overlay: the shared mark lights up. */
  markAt: number;
  /** Overlay: the doodles start drawing; each stroke takes `strokeMs`. */
  doodleAt: number;
  strokeMs: number;
  /** Overlay: the silent hold before the stamp; chat: the typing indicator. */
  holdMs: number;
  /** Chat: the title bar starts changing, one letter every `letterMs`. */
  titleAt: number;
  letterMs: number;
  /** Chat: the part of the title that stays while the rest is retyped. */
  titleKeep: string;
  /** How long the whole piece lasts. */
  ms: number;
  /** Music (and every other bus except the piece's own sounds) is silent this long. */
  silenceMs: number;
};
export type EffectPiece = {
  kind: "effect";
  /** A one-frame wallpaper flicker. */
  flicker?: boolean;
  /** Music and ambience are silent this long. */
  silenceMs?: number;
  sfx?: string;
  /** Aftie in the console turns to look at the desktop for this long. */
  aftieLooksMs?: number;
};
export type SetPiece = RevealPiece | EffectPiece;

/** Strokes in the lantern doodle (handle, body, flame, two rays). */
export const DOODLE_STROKES = 5;

/**
 * The title bar's letter-by-letter change: erase back to `keep`, then type
 * the new ending. Every step differs from the one before by one letter.
 */
export function letterSteps(from: string, to: string, keep: string) {
  const steps = [from];
  let now = from;
  while (now.length > keep.length) {
    now = now.slice(0, -1);
    steps.push(now);
  }
  for (const ch of to.slice(keep.length)) {
    now += ch;
    steps.push(now);
  }
  return steps;
}

const OLD_TITLE = "Afterword Assist — Marcus H.",
  NEW_TITLE = "Afterword Assist — Marcus D.",
  TITLE_KEEP = "Afterword Assist — ";
const TITLE_AT = 1100,
  LETTER_MS = 300;
/** When the retyped title is complete. */
export const TITLE_DONE_MS =
  TITLE_AT + (letterSteps(OLD_TITLE, NEW_TITLE, TITLE_KEEP).length - 1) * LETTER_MS;
/** The silent typing indicator that follows the title change. */
export const SILENT_TYPING_MS = 6000;

const sameScarDoodleAt = 1900,
  sameScarStroke = 340,
  sameScarHold = 2000;
const sameScarStampAt =
  sameScarDoodleAt + DOODLE_STROKES * sameScarStroke + sameScarHold;

export const setPieces: Record<string, SetPiece> = {
  sameScar: {
    kind: "reveal",
    stage: "overlay",
    eyebrow: "THE SAME SCAR. THE SAME HAND.",
    left: { seed: "CallieAged", caption: "Callie Brandt, age-progressed" },
    right: { seed: "Tess", caption: "Tess Albright" },
    title: "Tess Albright is Callie Brandt.",
    footer: "doodles",
    slideMs: 950,
    markAt: 1100,
    doodleAt: sameScarDoodleAt,
    strokeMs: sameScarStroke,
    holdMs: sameScarHold,
    titleAt: 0,
    letterMs: 0,
    titleKeep: "",
    ms: sameScarStampAt + 1900,
    silenceMs: sameScarStampAt,
  },
  twoNames: {
    kind: "reveal",
    stage: "chat",
    eyebrow: "TWO NAMES. ONE MAN.",
    left: { seed: "Dunleavy", caption: "Marcus Dunleavy, 2010" },
    right: { seed: "Marcus", caption: "Marcus Hale, Afterword" },
    title: NEW_TITLE,
    footer: "typing",
    slideMs: 900,
    markAt: 0,
    doodleAt: 0,
    strokeMs: 0,
    holdMs: SILENT_TYPING_MS,
    titleAt: TITLE_AT,
    letterMs: LETTER_MS,
    titleKeep: TITLE_KEEP,
    ms: TITLE_DONE_MS + SILENT_TYPING_MS,
    silenceMs: TITLE_DONE_MS + SILENT_TYPING_MS,
  },
  flicker: { kind: "effect", flicker: true },
  newFile: {
    kind: "effect",
    silenceMs: 10000,
    sfx: "chime",
    aftieLooksMs: 6000,
  },
};

/** The title the chat window had before the change. */
export const twoNamesFrom = OLD_TITLE;
