import { chapterRules, ObjectiveDef } from "../rules";
import { HI_VIDEO_SECONDS, SEND_OPEN_TOAST } from "../media";

// Chapter 7 — "TIDEPOOL".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch7.submit",
    text: "Submit recovered materials to Trust & Safety",
    counter: { of: { flags: ["handedOver"] }, target: 1 },
  },
];

export const notebookIntro = {
  title: "Four pieces. One more person.",
  lines: [
    "Wren left a file on the Desktop. Her own words are the instructions.",
    "Music. A photograph. Seven titles. A day count.",
  ],
};

/**
 * Professor's hints for the encrypted volume's key, saved under
 * `TIDEPOOL_HINT` like a deduction page's. The first names where the third
 * piece is listed; the last spells out each step without the key itself.
 */
export const TIDEPOOL_HINT = "TIDEPOOL";
export const tidepoolHints: readonly [string, string, string] = [
  "Professor naps on the Low Tide home page in Driftwood. Piece three is in its Season 2 episode list.",
  "Piece three: the first letter of each of the first seven episode titles, in order. The others wait in Waveline (the outro, seen instead of heard), Snapshots (where the jetty is) and Tally (the day count).",
  "In order, no spaces: the word lowtide_outro.wav shows in Waveline’s Spectrogram, the last two digits of the GPS in IMG_0917’s Info, the first letters of episodes 1 to 7, and the last day number in days.xlsx.",
];

/** Seconds after mounting before the wipe starts on its own. */
export const WIPE_AFTER_MOUNT_SECONDS = 180;

/**
 * Seconds the camera light watches the desktop once the wipe starts: the
 * whole of the climax's first stage (engine/vfx/climax.ts).
 */
export const WIPE_WATCH_SECONDS = 60;

/**
 * The supervisor's lines during the wipe's climax, by seconds into the
 * wipe, from the climax's second stage on (engine/vfx/climax.ts). A line
 * only fires inside its own window, so a run loaded late in the wipe gets
 * the line for where it is, not a pile of earlier ones.
 */
export const CLIMAX_LINES: readonly { beat: string; at: number }[] = [
  { beat: "ch7.climax1", at: 70 },
  { beat: "ch7.climax2", at: 130 },
  { beat: "ch7.climax3", at: 200 },
  { beat: "ch7.climax4", at: 275 },
];

export const rules = chapterRules(7, [
  {
    id: "ch7.greeting",
    when: { event: "chapterStarted" },
    do: [{ ledBlink: 1 }, { chat: "ch7.greeting" }],
  },
  {
    // Twenty seconds in, a new file fades onto the Desktop. A soft chime
    // is the only sound (set piece 7): no toast.
    id: "ch7.listener",
    when: { event: "timeInChapter", atLeast: 20 },
    if: { notFlag: "listenerAppeared" },
    do: [
      { setFlag: "listenerAppeared" },
      { revealFile: "listener" },
      { playSetPiece: "newFile" },
    ],
  },
  {
    id: "ch7.wipeTimer",
    when: { event: "timeInChapter" },
    if: { mountedFor: WIPE_AFTER_MOUNT_SECONDS },
    do: [{ startWipe: true }],
  },
  {
    // The wipe also starts when Wren's video ends.
    id: "ch7.videoEnded",
    when: { event: "playback", id: "hi", atLeast: HI_VIDEO_SECONDS },
    if: { mounted: true },
    do: [{ startWipe: true }],
  },
  {
    id: "ch7.wipeStarted",
    when: { event: "wipeStarted" },
    // Sending opens with the wipe: say so where the player will see it.
    // The camera light watches through the climax's first stage.
    do: [
      { chat: "ch7.wipe" },
      { toast: SEND_OPEN_TOAST },
      { watch: WIPE_WATCH_SECONDS },
    ],
  },
  ...CLIMAX_LINES.map(({ beat, at }, i) => ({
    id: `${beat}.line`,
    when: { event: "timeInChapter" as const },
    if: {
      all: [
        { wipeElapsed: at },
        ...(CLIMAX_LINES[i + 1]
          ? [{ not: { wipeElapsed: CLIMAX_LINES[i + 1].at } }]
          : []),
      ],
    },
    once: true,
    do: [{ chat: beat }],
  })),
  {
    id: "ch7.handedOver",
    when: { event: "finishAttempt", id: "handover" },
    do: [{ setFlag: "handedOver" }],
  },
  {
    id: "ch7.tipAttached",
    when: { event: "finishAttempt", id: "press", value: "attached" },
    do: [{ setFlag: "pressTestimony" }],
  },
  {
    id: "ch7.thisDevice",
    when: { event: "appOpened", id: "This Device" },
    if: { notFlag: "thisDeviceFound" },
    do: [{ setFlag: "thisDeviceFound" }],
  },
]);
