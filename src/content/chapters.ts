export const chapterNames = [
  "Intake",
  "Inventory",
  "Dead Air",
  "Ghost in the Machine",
  "The Lantern Girl",
  "Undertow",
  "Executor",
  "TIDEPOOL",
];
export const corruptionLevels = [0, 0, 1, 2, 3, 3, 4, 5];
export const toolUnlocks: Record<string, number> = {
  Catalog: 0,
  Tag: 0,
  "Close Account": 0,
  "Vault Hint Reader": 1,
  Recovery: 1,
  "Metadata Inspector": 2,
  "Process & Log Viewer": 3,
  "Show Hidden": 4,
  Decryptor: 5,
  "Incident Report": 5,
};
export const lockdownOrder = [
  "Metadata Inspector",
  "Decryptor",
  "Recovery",
  "Process & Log Viewer",
  "Show Hidden",
  "Catalog",
];
export const surfaceTasks = [
  [
    "Open the Executor Console",
    "Catalog the Desktop folder",
    "Close the Streamly account",
    "Tag 5 photos Keep for Family",
  ],
  [
    "Catalog 40 photographs",
    "Close Tunebox, CorePDX Gym and Cloudnest Storage",
    "Unlock Lockbox for financial closure",
    "Tag 6 bank statements Financial",
  ],
  ["Review Episodes 1–4 rough cuts", "Tag each Relay thread"],
  ["Run intake diagnostics", "Review smart-home accounts for closure"],
  ["Check hidden folders", "Catalog Port Ellery Research photographs"],
  [
    "Submit an incident report if appropriate",
    "Review the remaining recordings",
  ],
  ["Stay inside the Catalog", "Follow Trust & Safety instructions"],
  ["Submit recovered materials to Trust & Safety"],
];
export const marcusGreetings = [
  "lol welcome aboard 0419!! ok so the vibe here is gentle + thorough. we're basically digital funeral directors. if you see anything weird just ping me, most 'weird' is sync junk. coffee's on me (metaphorically, I'm in Boston)",
  "look at you go. ok here's your real queue → open Lockbox for financial closure. the hint reader should help. family photos in the bin? restore 'em. people delete stuff by accident when they're struggling.",
  "the rough cuts finished indexing! here, metadata inspector, so your exports have proper timestamps for the police packet. ex-boyfriend. it's always the ex. tag that thread Sensitive, the family will want it for police.",
  "run the intake diagnostics for me? just open Process & Log Viewer and screenshot nothing lol, it's automatic. then review the smart-home accounts for closure.",
  "family asked if there were hidden photo folders, can you check?",
  "if you think anyone's responsible, file it here, we pass reports to the authorities. honestly? the producer lied about being there. just saying.",
  "you've been quiet for a while. everything ok over there?",
  "You've spent enough time with her. Finish the assignment.",
];
// Supervisor lines sent when a specific deduction is solved, before any
// chapter transition it causes.
export const marcusOnSolve: Record<string, string> = {
  "D4.2":
    "wow. good catch. did Wren record Tess saying any of this? flag every audio file straight to me. don't open them, they might be evidence.",
};

/** Supervisor reactions the first time a specific card is pinned. */
export const pinReactions: Record<string, { line: string; lockdown?: boolean }> =
  {
    E_DELETED_147: {
      line: "ha, cloud sync does that. ghost deletions. seen it a hundred times. don't sweat it, just catalog what's left.",
    },
    E_AFTERGLOW_PROC: {
      line: "oh that's ours! Afterword intake agent, totally normal.",
    },
    E_BANGOR_2010: {
      line: "I can see what you are opening. Stay inside the Catalog.",
      lockdown: true,
    },
  };

/** Notebook lines added when a deduction is solved. */
export const notebookOnSolve: Record<string, string> = {
  "D3.3": "Owen Brandt is a deputy in Port Ellery…",
};

/** Sent the first time a Relay thread is tagged from Chapter 2 on. */
export const threadTaggedLine =
  "here, so your exports have proper timestamps for the police packet.";

/** Sent once a chapter has run this long without moving on (Chapters 0-4). */
export const NUDGE_AFTER_SECONDS = 360;
export const nudgeLine =
  "little nudge: the Notebook keeps your open questions. Professor might have an idea :)";
