import type { EndingId } from "./endings";
import type { Shot } from "../engine/vfx/cutscene";
import { endingCutscenes } from "./cutscenes";

/**
 * The order of every ending's epilogue, step by step (BUILD_SPEC section 10
 * and set piece 9). The ending player (apps/Endings/EndingSequence.tsx)
 * renders whatever is listed here, in this order.
 */
export type Lantern = "yellow" | "red" | "flicker";
export type EndingStep =
  /** A line from the supervisor, as a chat bubble. */
  | { kind: "chat"; text: string }
  /** A system toast card. */
  | { kind: "toast"; text: string }
  /**
   * An animated pixel-art cutscene (content/cutscenes.ts): shot after shot,
   * each with its caption, the ending's news headlines on theirs.
   */
  | { kind: "cutscene"; shots: Shot[] }
  /** A text card; `silent` cards are black and wordless around the text. */
  | { kind: "card"; text: string; silent?: boolean }
  /** The wipe bar freezes at 97%, glitches and stops. */
  | { kind: "wipeFreezes" }
  /** The supervisor's chat window shows typing, then closes on its own. */
  | { kind: "chatTypingCloses" }
  /** Every open window closes, one after another. */
  | { kind: "windowsClose" }
  /** The tide comes back in and night turns to dawn. */
  | { kind: "dawn"; ms: number }
  /** Episode 9, played in Reel. */
  | { kind: "episode" }
  /**
   * The desktop is gone; the webcam light turns on and holds for `ms`.
   * `final`: it stays on through the closing screen (the last shot).
   */
  | { kind: "ledShot"; ms: number; final?: boolean }
  | { kind: "credits"; lantern: Lantern; short?: boolean }
  /** One last chat bubble arrives though the window was closed, then the window fades for good. */
  | { kind: "lastChat" }
  /** A new email in a plain contractor inbox. */
  | { kind: "inbox"; from: string; subject: string; body: string }
  /** Wren's wallpaper at full dawn, no UI, held; then the title. */
  | { kind: "titleCard"; holdMs: number }
  /** The closing card with the way back. */
  | { kind: "menu"; text: string };

const lowTide: EndingStep[] = [
  { kind: "wipeFreezes" },
  { kind: "chatTypingCloses" },
  { kind: "windowsClose" },
  { kind: "dawn", ms: 20000 },
  { kind: "cutscene", shots: endingCutscenes.C },
  { kind: "episode" },
  { kind: "credits", lantern: "yellow" },
];

export const endingSteps: Record<EndingId, EndingStep[]> = {
  E0: [
    { kind: "chat", text: "Thank you, 0419. Really. We’ll take it from here." },
    { kind: "cutscene", shots: endingCutscenes.E0 },
    { kind: "card", text: "Callie’s recording was never found.", silent: true },
    { kind: "credits", lantern: "red", short: true },
    { kind: "menu", text: "Something about this didn’t sit right." },
  ],
  A: [
    { kind: "chat", text: "You did right by her, kid." },
    {
      kind: "toast",
      text: "$500 diligence bonus added to your contractor account.",
    },
    { kind: "cutscene", shots: endingCutscenes.A },
    { kind: "credits", lantern: "red" },
    // The last shot: the player's own camera light comes on, and stays.
    { kind: "ledShot", ms: 1000, final: true },
  ],
  // The wipe completes before this epilogue: the shell plays its crash and
  // reboot first (engine/vfx/climax.ts), as for the ending above.
  B: [
    // The closing line is the cutscene's last shot.
    { kind: "cutscene", shots: endingCutscenes.B },
    { kind: "credits", lantern: "flicker" },
  ],
  C: lowTide,
  D: [
    ...lowTide,
    { kind: "lastChat" },
    {
      kind: "inbox",
      from: "unknown sender",
      subject: "0388",
      body: "I’m alive. They moved me to a ‘special project’ in Maine and I walked out. Thank you for finishing it. — P.N. (0388)",
    },
    { kind: "titleCard", holdMs: 8000 },
  ],
};

/** The news headlines a run actually sees, in order. */
export const headlinesFor = (
  shots: readonly Shot[],
  flags: readonly string[],
) =>
  shots
    .filter((s) => s.headline && (!s.when || flags.includes(s.when)))
    .map((s) => s.headline!);
