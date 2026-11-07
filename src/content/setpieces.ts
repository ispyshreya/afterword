/**
 * Full-screen story moments started by `playSetPiece` rule actions. The
 * visual layer (engine/vfx/StoryEffects.tsx) renders whatever is described
 * here; it doesn't know which moment is which.
 */
export type RevealPiece = {
  kind: "reveal";
  eyebrow: string;
  left: { seed: string; caption: string };
  right: { seed: string; caption: string };
  title: string;
  /** Under the portraits: matching doodles, or a typing indicator that never sends. */
  footer: "doodles" | "typing";
  /** How long the overlay stays, and the music and voices stay ducked. */
  ms: number;
  duckMs: number;
};
export type EffectPiece = {
  kind: "effect";
  /** A one-frame wallpaper glitch. */
  flicker?: boolean;
  /** Music ducks for this long. */
  duckMs?: number;
  sfx?: string;
};
export type SetPiece = RevealPiece | EffectPiece;

export const setPieces: Record<string, SetPiece> = {
  sameScar: {
    kind: "reveal",
    eyebrow: "THE SAME SCAR. THE SAME HAND.",
    left: { seed: "CallieAged", caption: "Callie Brandt, age-progressed" },
    right: { seed: "Tess", caption: "Tess Albright" },
    title: "Tess Albright is Callie Brandt.",
    footer: "doodles",
    ms: 4500,
    duckMs: 4500,
  },
  twoNames: {
    kind: "reveal",
    eyebrow: "TWO NAMES. ONE MAN.",
    left: { seed: "Dunleavy", caption: "Marcus Dunleavy, 2010" },
    right: { seed: "Marcus", caption: "Marcus Hale, Afterword" },
    title: "Afterword Assist — Marcus D.",
    footer: "typing",
    ms: 6500,
    duckMs: 7000,
  },
  flicker: { kind: "effect", flicker: true },
  newFile: { kind: "effect", duckMs: 10000, sfx: "notification" },
};
