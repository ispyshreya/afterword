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

/** Seconds after mounting before the wipe starts on its own. */
export const WIPE_AFTER_MOUNT_SECONDS = 180;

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
    do: [{ chat: "ch7.wipe" }, { toast: SEND_OPEN_TOAST }],
  },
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
