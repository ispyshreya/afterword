import {
  chapterRules,
  Condition,
  DesktopPuzzle,
  MustDo,
  ObjectiveDef,
  puzzleTasks,
  Rule,
} from "../rules";
import { dayCountCommentId } from "../media";
import { hearthDeviceKey, hearthDevices } from "./taskLists";
import { revealedFlag } from "../index";
import { BACKMASK_FILE, BACKMASK_WORDS, backmaskNote } from "../recovered";
import { playbackMode } from "../media";

// Chapter 3 — "Ghost in the Machine".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch3.diagnostics",
    text: "Run intake diagnostics",
    counter: { of: { flags: ["diagnosticsRun"] }, target: 1 },
  },
  {
    // Each Hearth Home device card counts once it has been looked at.
    id: "ch3.smarthome",
    text: "Review smart-home accounts for closure",
    counter: {
      of: { opened: hearthDevices.map(hearthDeviceKey) },
      target: hearthDevices.length,
    },
  },
];

/**
 * The watched desktop (engine/systems/watch.ts). A few seconds after the
 * player opens something, the camera light comes on and the supervisor has
 * a friendly word about exactly that. Two or three times in the chapter,
 * spaced out, never while he is in the middle of a long silence. After the
 * second time the Notebook notices the pattern.
 */
export const WATCH_SECONDS = 12;
/** Seconds into the chapter before the first time, and between times. */
export const WATCH_SETTLE = 20;
/** Apps whose opened items can draw a comment, with the beat each sends. */
export const watchApps = [
  "Snapshots",
  "Notes",
  "Postbox",
  "Relay",
  "Waveline",
  "Driftwood",
  "Calendar",
  "Pulse",
  "Tally",
  "My Files",
] as const;
export const watchBeat = (app: string) =>
  `ch3.watch.${app.replace(/\s+/g, "")}`;
export const watchFlag = (app: string) => `watched.${app.replace(/\s+/g, "")}`;
/** The smart-home log the supervisor already answers counts as one time. */
export const WATCH_FLAGS = [...watchApps.map(watchFlag), "saw_unlock"];
/** Set after the second time: the player has noticed. */
export const WATCH_NOTICED = "watchNoticed";
export const WATCH_NOTICED_NOTE =
  "Every time I open something, that little green light comes on… and then he has an opinion about it. That isn’t a coincidence.";
/** The most times the supervisor comments this way in the chapter. */
export const WATCH_LIMIT = 3;
const timesWatched = (min: number): Condition => ({
  count: { flags: WATCH_FLAGS },
  min,
});

/** Professor's hints while the pattern is still unnoticed (Notebook). */
export const WATCH_HINT = "ch3.watch";
export const watchHints: readonly [string, string, string] = [
  "Professor hides under the desk when the little green light is on.",
  "The light at the top of the screen comes on a few seconds after you open something. Keep an eye on the chat when it does.",
  "Open a photo in Snapshots and wait for the light. When it goes out, wait a little, then open a note in Notes. The second time it happens, the Notebook writes it down.",
];
/** The hint shows from the first time until the pattern is noticed. */
export const watchHintOpen: Condition = {
  all: [{ chapter: 3 }, { notFlag: WATCH_NOTICED }, timesWatched(1)],
};

const watchRules: Rule[] = [
  ...watchApps.map(
    (app): Rule => ({
      id: watchBeat(app),
      // The flipped memo draws its own line (backmaskSeen) instead.
      when: { event: "fileOpened", app, notId: [BACKMASK_FILE] },
      once: true,
      if: {
        all: [
          { chapterTime: WATCH_SETTLE },
          { watched: false },
          { watchRested: WATCH_SETTLE },
          { chatFree: true },
          { not: timesWatched(WATCH_LIMIT) },
        ],
      },
      do: [
        { watch: WATCH_SECONDS },
        { chat: watchBeat(app) },
        { setFlag: watchFlag(app) },
      ],
    }),
  ),
  {
    id: "ch3.watchNoticed",
    when: { event: "flagSet", id: WATCH_FLAGS },
    if: { all: [timesWatched(2), { notFlag: WATCH_NOTICED }] },
    do: [{ setFlag: WATCH_NOTICED }],
  },
  {
    // From the flag, so a chapter started from Chapter Select has the line.
    id: "ch3.watchNote",
    when: { event: "flagSet", id: WATCH_NOTICED },
    do: [{ notebookNote: WATCH_NOTICED_NOTE }],
  },
];

/** The chapter cannot end until the player has noticed the light. */
export const mustDo: MustDo[] = [
  {
    id: "ch3.watchNoticed",
    done: { flag: WATCH_NOTICED },
    // A player's first two times: a photo, then a note.
    replay: (["Snapshots", "Notes"] as const).flatMap((app) => [
      { chat: watchBeat(app) },
      { setFlag: watchFlag(app) },
    ]),
    note: "I keep feeling like someone is reading over my shoulder… I should open a few more things in Snapshots and keep an eye on the chat.",
  },
];

/**
 * A memo recorded to be heard another way (content/recovered.ts). It turns
 * up in Waveline as the chapter starts; set to play reversed at half speed it
 * is speech, and its transcript becomes the words.
 */
export const BACKMASK_SOLVED = revealedFlag(BACKMASK_WORDS);
/** The Waveline setting that turns it into words (see playbackMode). */
export const BACKMASK_MODE = playbackMode(true, 0.5);
export const BACKMASK_SEEN_NOTE =
  "That memo in Waveline squeaks like a tape on fast-forward, and the transcript is nonsense. Wren called it “flipped”… maybe it was made to be played some other way.";
/** Professor's hints once the memo has been opened (Notebook). */
export const BACKMASK_HINT = "ch3.backmask";
export const backmaskHints: readonly [string, string, string] = [
  "Professor has his ears flat at a squeaky memo in Waveline. It was recorded to be heard another way.",
  "Wren’s cold open idea in Notes says how she made it, and how to put it back. Waveline has a Reverse switch and a speed setting under the waveform.",
  "In Waveline, choose the flipped memo, switch Reverse on and set the speed to 0.5×. Press Play to hear it, or read the transcript.",
];
export const backmaskHintOpen: Condition = {
  all: [
    { chapter: 3 },
    { opened: BACKMASK_FILE },
    { notFlag: BACKMASK_SOLVED },
  ],
};

/** The memo as a puzzle: hook, Notebook question and payoff (see DesktopPuzzle). */
export const backmaskPuzzle: DesktopPuzzle = {
  id: BACKMASK_HINT,
  chapter: 3,
  hooks: [
    {
      task: {
        id: "ch3.unplayable",
        text: "Check the voice memo Waveline couldn’t transcribe",
        counter: { of: { opened: [BACKMASK_FILE] }, target: 1 },
        doneWhen: { flag: BACKMASK_SOLVED },
      },
    },
    // The memo turns up in Waveline with a new-item mark (content/news.ts).
    { dot: `Waveline::${BACKMASK_FILE}` },
    { note: backmaskNote.id },
  ],
  question: "Why does that memo in Waveline sound like nonsense?",
  met: { opened: BACKMASK_FILE },
  solved: { flag: BACKMASK_SOLVED },
  answer:
    "It had to be played backwards and slowly. Wren found a program on her laptop that she never installed… and she says to check when it arrived against her mail from that night.",
  payoff: { item: BACKMASK_WORDS, feeds: "D3.1" },
  mustDo: {
    id: "ch3.backmask",
    done: { flag: BACKMASK_SOLVED },
    // A player meets it by opening the memo.
    replay: [{ chat: "ch3.backmask" }, { notebookNote: BACKMASK_SEEN_NOTE }],
    note: "That squeaky memo in Waveline is still nonsense to me. Wren made it that way on purpose… I should try playing it differently.",
  },
  hints: backmaskHints,
  hintOpen: backmaskHintOpen,
};
export const puzzles: DesktopPuzzle[] = [backmaskPuzzle];
tasks.push(...puzzleTasks(puzzles));
mustDo.push(...puzzles.map((p) => p.mustDo));

export const rules = chapterRules(3, [
  ...watchRules,
  {
    // The memo shows up in Waveline (its mark says it is new).
    id: "ch3.backmaskArrives",
    when: { event: "chapterStarted" },
    if: { notFlag: revealedFlag(BACKMASK_FILE) },
    do: [{ revealFile: BACKMASK_FILE }],
  },
  {
    id: "ch3.backmaskSeen",
    // Marcus's line belongs to his chapters before the lockdown.
    when: {
      event: "fileOpened",
      id: BACKMASK_FILE,
      chapter: { min: 3, max: 5 },
    },
    once: true,
    if: { notFlag: BACKMASK_SOLVED },
    do: [{ chat: "ch3.backmask" }, { notebookNote: BACKMASK_SEEN_NOTE }],
  },
  {
    // Set to play reversed at half speed, Waveline transcribes it as words
    // (playing it is not needed: listening stays optional).
    id: "ch3.backmaskSet",
    when: {
      event: "playbackSet",
      id: BACKMASK_FILE,
      value: BACKMASK_MODE,
      chapter: { min: 3 },
    },
    if: { notFlag: BACKMASK_SOLVED },
    do: [{ revealFile: BACKMASK_WORDS }, { sfx: "unlock" }],
  },
  {
    id: "ch3.greeting",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch3.greeting" }],
  },
  {
    id: "ch3.diagnostics",
    when: { event: "appOpened", id: "Processes", chapter: { min: 3 } },
    if: { notFlag: "diagnosticsRun" },
    do: [{ setFlag: "diagnosticsRun" }],
  },
  {
    // The webcam light answers the first look at the intake agent.
    id: "ch3.processLed",
    when: { event: "fileOpened", id: "E_AFTERGLOW_PROC", chapter: { min: 3 } },
    if: { notFlag: "processLedSeen" },
    do: [{ setFlag: "processLedSeen" }, { ledBlink: 1 }],
  },
  {
    id: "ch3.doorSound",
    when: {
      event: "fileOpened",
      id: "E_HEARTH_UNLOCK_112",
      chapter: { min: 3 },
    },
    do: [{ sfx: "door" }],
  },
  {
    id: "ch3.unlockSeen",
    when: {
      event: "fileOpened",
      id: "E_HEARTH_UNLOCK_112",
      chapter: { min: 3 },
    },
    if: { notFlag: "saw_unlock" },
    do: [
      { watch: WATCH_SECONDS },
      { chat: "ch3.unlockReact" },
      { setFlag: "saw_unlock" },
    ],
  },
  {
    id: "ch3.firstCrack",
    when: {
      event: "evidencePinned",
      id: "E_AFTERGLOW_PROC",
      chapter: { min: 3 },
    },
    once: true,
    do: [{ chat: "ch3.firstCrack" }],
  },
  {
    // Priya's third note is a comment on the day-count sheet.
    id: "ch3.cellComment",
    when: { event: "fileOpened", id: dayCountCommentId, chapter: { min: 3 } },
    do: [{ readPriya: "cell" }],
  },
  {
    id: "ch3.portEllery",
    when: { event: "deductionSolved", id: "D3.3" },
    do: [{ notebookNote: "Owen Brandt is a deputy in Port Ellery…" }],
  },
  {
    id: "ch3.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch3.nudge" }],
  },
]);
