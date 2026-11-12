import { item } from "./library";
import { ContentItem } from "./types";

/**
 * Files that are not what they first look like: a recording saved under a
 * text name (My Files, Rename), and a note that closed itself on a date
 * (Notes, the taskbar clock). Each real item carries `requires: "revealed"`
 * and shows once its rule reveals it (chapters/ch2.ts, chapters/ch5.ts).
 */

/** The recording saved with a text file's name, and the recording itself. */
export const MISNAMED_FILE = "memo_misnamed";
export const MISNAMED_RECORDING = "memo_misnamed_audio";

/** What a text viewer makes of the recording's bytes. */
const recordingAsText = [
  "····ftypM4A ····isomM4A mp42",
  "···ämoov···lmvhd····å¨±Äå¨±Ä··¬D",
  "trak · mdia · hdlr · soun · SoundHandler",
  "©too Bramble Voice Recorder 2.1",
  "mdat",
  "Þ··Lavc ÿñP€·¿ü!·E··P·Fÿñ P€·ßü!·E··Q·Fÿñ",
  "ø³¬¶░▒¤Ðæþ▒░µð§Þ▓¿×ø░░æ¬±▒þÐ¶§░ðÞ¤▓æø³░¬▒×¿",
  "▒¶§░ðÞ¤▓æø³░¬▒×¿þµ░▓Ð§¶▒øæ¤░Þð▒³×▓¬þ░µæ§▒ø",
  "¤░Þð▒³×▓¬þ░µæ§▒øÐ¶░¿▓Þ¤ð▒±ø³¬¶░▒¤Ðæþ▒░µð§Þ▓",
  "þµ░▓Ð§¶▒øæ¤░Þð▒³×▓¬þ░µæ§▒øÐ¶░¿▓Þ¤ð▒±▒¶§░ðÞ¤",
  "[2,611,208 more bytes]",
].join("\n");

const MEMO_DATE = "2026-01-11";
const MEMO_BYTES = 2611520;

export const recoveredFiles: ContentItem[] = [
  item(
    MISNAMED_FILE,
    `memo_${MEMO_DATE}.txt`,
    "My Files",
    recordingAsText,
    "All",
    MEMO_DATE,
    2,
    {
      kind: "text",
      path: "Music\\Voice Memos",
      sizeBytes: MEMO_BYTES,
      disguises: MISNAMED_RECORDING,
    },
  ),
  item(
    MISNAMED_RECORDING,
    `memo_${MEMO_DATE}.m4a — Note for the edit`,
    "Waveline",
    "WREN: Testing. Is this on? Okay. The little light is on.\nWREN: Note for the edit. The cold open runs long. Cut the second harbor bell. Nobody needs two bells.\nWREN: Note for me. Devan swears he never sent the parking message. He says he was at work all night, on that live cooking thing he does, and half the city watched him do it. My phone says it came in at nine forty-one. One of us is wrong, and for once I am not sure it is him.\nWREN: He says he wrote to me after, too. If he did, I never saw it. Look at where those messages actually came from. Look at the times. Not tonight.\nWREN: Also, the recorder did the thing again. I shut the lid before it finished and it saved me as a text file. I am not a text file. I contain at least some audio.\nWREN: Buy cat food. [pause] No. Buy coffee.\n[The recorder clicks off.]",
    "Voice memos",
    MEMO_DATE,
    2,
    { kind: "audio", duration: 81, requires: "revealed", sizeBytes: MEMO_BYTES },
  ),
];

/** The note about the laptop's habits (Notes, from the second chapter). */
export const laptopNote: ContentItem = item(
  "note_laptop",
  "This laptop, a list of grievances",
  "Notes",
  "Things this laptop does that I have decided to live with:\n\n- The voice recorder. If I shut the lid before a memo finishes saving, it saves the thing as a text file. It is not text. It is still me, talking. Rename it so it ends like the other memos and it plays fine. (Right-click, Rename. Two years and I still hunt for it every time.)\n\n- The fan. It sounds like a very small plane whenever the laptop is thinking about something. Lately it thinks a lot.\n\n- The clock. My timed notes go by whatever the laptop’s clock says, not by the actual day. Found that out the embarrassing way, on a flight.\n\n- Professor’s fur in the keyboard. Not a fault. Leaving it.",
  "Wren’s notes",
  "2026-01-12",
  2,
);

/** A note that closed itself at `closes`, by the laptop's own clock. */
export const TIMED_NOTE = "note_timed";
/** Opening the closed note's card in Notes is recorded under this id. */
export const TIMED_NOTE_CARD = "note_timed_card";
export const timedNote = {
  id: TIMED_NOTE,
  card: TIMED_NOTE_CARD,
  title: "For tomorrow-me",
  closes: "2026-02-04T21:00:00",
  chapter: 5,
} as const;

export const timedNotes: ContentItem[] = [
  item(
    TIMED_NOTE,
    timedNote.title,
    "Notes",
    "Tomorrow-me. Four things, then bed.\n\n1. Call Mom back. She rang twice. She is fine; she wants to hear about the bench by the sea again.\n\n2. Return the library books. They are not decorative, no matter how good they look on the shelf.\n\n3. Eat something that is not toast.\n\n4. Change the key on the session notes. I locked them with the place and the year from the first card on the corkboard, run together. If tired me can remember it, so can anyone.\n\nThat is the list. Lid down. Proud of today.\n\n— W\n\n(This note closes at 9 so I stop fiddling with it.)",
    "Wren’s notes",
    "2026-02-04",
    timedNote.chapter,
    { requires: "revealed" },
  ),
];
