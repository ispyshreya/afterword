import type { EndingId } from "./endings";

/**
 * The order of every ending's epilogue, step by step (BUILD_SPEC section 10
 * and set piece 9). The ending player (apps/Endings/EndingSequence.tsx)
 * renders whatever is listed here, in this order.
 */
export type NewsItem = {
  text: string;
  /** Shown only when this run flag is set. */ when?: string;
};
export type Lantern = "yellow" | "red" | "flicker";
export type EndingStep =
  /** A line from the supervisor, as a chat bubble. */
  | { kind: "chat"; text: string }
  /** A system toast card. */
  | { kind: "toast"; text: string }
  /** News notifications, one after another, `everyMs` apart. */
  | { kind: "news"; items: NewsItem[]; everyMs: number }
  /** A text card; `silent` cards are black and wordless around the text. */
  | { kind: "card"; text: string; silent?: boolean }
  /** The wipe bar runs on to 100% anyway. */
  | { kind: "wipeCompletes" }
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
  /** The desktop is gone; the webcam light stays on for `ms`. */
  | { kind: "ledShot"; ms: number }
  | { kind: "credits"; lantern: Lantern; short?: boolean }
  /** One last chat bubble arrives though the window was closed, then the window fades for good. */
  | { kind: "lastChat" }
  /** A new email in a plain contractor inbox. */
  | { kind: "inbox"; from: string; subject: string; body: string }
  /** Wren's wallpaper at full dawn, no UI, held; then the title. */
  | { kind: "titleCard"; holdMs: number }
  /** The closing card with the way back. */
  | { kind: "menu"; text: string };

const lowTideNews: NewsItem[] = [
  {
    text: "Hancock County reopens 2009 drowning of union organizer Tomás Reyes",
  },
  { text: "Jail log in 2010 death of Eli Voss unsealed" },
  { text: "Former corrections officer arrested at Portland airport" },
  { text: "Afterword CEO Daniel Kessler resigns" },
  { text: "Woman missing since 2009 walks into Port Ellery sheriff’s office." },
];

const lowTide: EndingStep[] = [
  { kind: "wipeFreezes" },
  { kind: "chatTypingCloses" },
  { kind: "windowsClose" },
  { kind: "dawn", ms: 20000 },
  { kind: "news", items: lowTideNews, everyMs: 4000 },
  { kind: "episode" },
  { kind: "credits", lantern: "yellow" },
];

export const endingSteps: Record<EndingId, EndingStep[]> = {
  E0: [
    { kind: "chat", text: "Thank you, 0419. Really. We’ll take it from here." },
    {
      kind: "news",
      items: [
        {
          text: "Podcast Producer Arrested; Revealed to Be Missing Maine Teen",
        },
        { text: "Case EXEC-0419 closed. Device wiped." },
      ],
      everyMs: 4000,
    },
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
    {
      kind: "news",
      items: [
        { text: "Low Tide Episode 9 Will Not Air, Family Says" },
        { text: "Tess Albright leaves Portland" },
        { text: "Owen Brandt sworn in as Hancock County Sheriff." },
        {
          text: "Line cook questioned in podcaster’s death; no charges.",
          when: "flaggedDevan",
        },
      ],
      everyMs: 4000,
    },
    { kind: "ledShot", ms: 1000 },
    { kind: "credits", lantern: "red" },
  ],
  B: [
    { kind: "wipeCompletes" },
    {
      kind: "news",
      items: [
        { text: "Late Podcaster’s Notes Accuse Tech CEO" },
        { text: "Afterword: ‘Baseless theories from a troubled woman’" },
        { text: "Kessler attorneys threaten suit" },
        {
          text: "Anonymous audio’s authenticity disputed",
          when: "pressTestimony",
        },
        { text: "Afterword announces leadership transition" },
        { text: "Former Afterword staffer Marcus Hale could not be reached." },
      ],
      // Thirty seconds across the notifications.
      everyMs: 5000,
    },
    {
      kind: "card",
      text: "Some of it got out. Not enough. Callie stayed hidden.",
    },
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

/** The news items a run actually sees. */
export const newsFor = (items: NewsItem[], flags: readonly string[]) =>
  items.filter((n) => !n.when || flags.includes(n.when));
