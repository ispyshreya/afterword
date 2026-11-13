import { item } from "./library";
import { ContentItem } from "./types";
import { canon } from "./canon";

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

/**
 * A memo recorded to be heard another way (Chapter 3): Wren sped it up and
 * flipped it, so it plays as a squeak. Waveline's Reverse with the speed at
 * half puts it back (engine/procedural/backmask.ts makes the sound). The
 * file's own transcript is the auto-transcriber's guess; the words are the
 * second item, revealed the first time it is heard the right way round.
 */
export const BACKMASK_FILE = "memo_backmask";
export const BACKMASK_WORDS = "memo_backmask_words";
/** The playback setting that makes it speech: reversed, at half speed. */
export const BACKMASK_RATE = 0.5;
/** Length of the file as recorded (it lasts twice this at half speed). */
export const BACKMASK_SECONDS = 26;
const BACKMASK_DATE = "2026-01-31";

/** The auto-transcriber's guess at a fast, reversed voice. */
const backmaskGuess = [
  "[Auto-transcript · confidence 4% · language not detected]",
  "skee-ra lo'ob vahn tee-sik oom-pa",
  "deer-ta noh-voh shee kal-ip mor-toh",
  "rah-veek ta-loh sim-pa, dree-ah von",
  "oh-sin te-rak, vee-loh oom kah-rash",
  "[Auto-transcript stopped: no recognisable speech]",
].join("\n");

export const backmaskFiles: ContentItem[] = [
  item(
    BACKMASK_FILE,
    `memo_${BACKMASK_DATE}.m4a — cold open, flipped`,
    "Waveline",
    backmaskGuess,
    "Voice memos",
    BACKMASK_DATE,
    3,
    {
      kind: "audio",
      duration: BACKMASK_SECONDS,
      requires: "revealed",
      sizeBytes: 1248420,
    },
  ),
  item(
    BACKMASK_WORDS,
    `memo_${BACKMASK_DATE}.m4a — reversed, half speed`,
    "Waveline",
    "WREN: Okay. If you can understand this, you played it backwards and slowly. Good. You were patient.\nWREN: There is a program on this laptop I did not install. It sits in the process list with a cheerful little name, and the fan wakes up for it at night.\nWREN: It has a birthday. October third, late, a few minutes after I opened something I should never have trusted. Put the time it was installed next to my mail from that night.\nWREN: I am not taking it off. If I take it off, whoever put it there will know I found it.\nWREN: So I am saying this backwards and fast. It reads everything I type. I do not think it listens.\nWREN: Lid down when you are not using it. Say goodnight to the plant.\n[The recorder clicks off.]",
    "Voice memos",
    BACKMASK_DATE,
    3,
    {
      kind: "audio",
      duration: BACKMASK_SECONDS / BACKMASK_RATE,
      requires: "revealed",
      readingOf: BACKMASK_FILE,
    },
  ),
];

/** Wren's note about the trick (Notes, Chapter 3). */
export const backmaskNote: ContentItem = item(
  "note_backmask",
  "Cold open idea (probably too much)",
  "Notes",
  "Cold open idea, stolen from every album my mom owned: record a line, then speed it up and flip it, so it plays as a squeaky backwards mess. The listener who cares can put it back. In Waveline that is Reverse, then half speed. It only turns into words with both at once. One or the other is just a different kind of mess.\n\nTess says this is “a lot”. Tess is right. Keeping the file anyway. Might be useful for something one day.",
  "Wren’s notes",
  "2025-11-20",
  3,
);

/**
 * A page photographed with the lamp off (Chapter 4). As taken it is nearly
 * black; Snapshots' Adjust (engine/procedural/darkPhoto.ts draws the pixels
 * and measures them) brings the page and its writing back. The second item
 * is the writing, revealed the first time it is made readable.
 */
export const DARK_PHOTO = "snap_darkpage";
export const DARK_WORDS = "snap_darkpage_words";
const DARK_DATE = "2026-02-01";

export const darkPhotoFiles: ContentItem[] = [
  item(
    DARK_PHOTO,
    "IMG_2421.png",
    "Snapshots",
    "no caption · flash off",
    "All",
    DARK_DATE,
    4,
    {
      kind: "image",
      scene: "darkpage",
      requires: "revealed",
      meta: {
        Camera: "BramblePhone",
        Date: DARK_DATE,
        Time: "23:48",
        Flash: "Off",
        Exposure: "1/15 s · ISO 3200",
      },
    },
  ),
  item(
    DARK_WORDS,
    "IMG_2421.png — brightened",
    "Snapshots",
    "A notebook page, photographed from above with the lamp off. A pencil lies across one corner. Wren’s capitals, one line under another:\n\nKEEP OFF THE SCREEN\nAGE PROGRESSION:\n  HIDDEN IN .CACHE\\TP\nSCHOOL NOTEBOOK SCAN:\n  LANTERNS, EVERY PAGE\nCOMPARE. DON’T ASK\nYET.",
    "All",
    DARK_DATE,
    4,
    { kind: "image", requires: "revealed", readingOf: DARK_PHOTO },
  ),
];

/** Wren's note about night shots (Notes, Chapter 4). */
export const nightShotsNote: ContentItem = item(
  "note_nightshots",
  "Night shots",
  "Notes",
  "The phone does a thing after dark: anything I shoot with the lamp off comes out as a black square. It is not black. Everything is still in there, just very quietly.\n\nIn Snapshots, open it and use Adjust. Brightness up until the room comes back, then Contrast until the lines stand apart from the paper. Tess calls this “developing the void”. Tess should have her own show.\n\nSome pages I only photograph with the lamp off now. Habit. A laptop can’t read what it can’t see.",
  "Wren’s notes",
  "2026-01-31",
  4,
);

/**
 * A document with older saves (Chapter 5). The file on the Desktop is its
 * current version; Bramble keeps earlier saves of it, listed under
 * Properties > Previous versions (content/versions.ts). The second item is
 * the save from the evening before, revealed the first time it is opened
 * there; it shows inside that tab, never as a file of its own.
 */
export const CONTACTS_FILE = "doc_contacts";
export const CONTACTS_DRAFT = "doc_contacts_draft";
/** The earlier saves, oldest first (ids used by content/versions.ts). */
export const CONTACTS_FIRST_SAVE = "doc_contacts_v1";
export const CONTACTS_DRAFT_SAVE = "doc_contacts_v2";
const CONTACTS_FIRST_DATE = "2025-11-30T18:05:00";
const CONTACTS_DRAFT_DATE = "2026-02-06T21:40:00";

const contactsHead =
  "EMERGENCY CONTACTS\n(for whoever needs this. hi.)\n\nMom: Diane, in Tucson. Call her first, and gently.\nSam, next door: has the mail key.\nLandlord: only for the window. Not for anything else, he will try.";

/** Each save's own text: the first list, the evening draft, the last save. */
export const contactsBodies = {
  first: `${contactsHead}\n\nTess: has the door code.`,
  draft: `${contactsHead}\n\nTess: has the door code. If I go quiet on you, she is the one who will come, before anyone else does. Let her in. She is family I picked.`,
  last: `${contactsHead}\n\nTess: we are not speaking right now. Please don’t give her the door code, and don’t let her in.`,
} as const;
export const contactsSaveDates = {
  first: CONTACTS_FIRST_DATE,
  draft: CONTACTS_DRAFT_DATE,
  last: canon.dates.deletion,
} as const;

export const contactsFiles: ContentItem[] = [
  item(
    CONTACTS_FILE,
    "emergency_contacts.txt",
    "My Files",
    contactsBodies.last,
    "Desktop",
    contactsSaveDates.last,
    5,
    { kind: "text", path: "Desktop", requires: "revealed" },
  ),
  item(
    CONTACTS_DRAFT,
    "emergency_contacts.txt — saved Feb 6",
    "My Files",
    contactsBodies.draft,
    "Desktop",
    contactsSaveDates.draft,
    5,
    { kind: "text", requires: "revealed", readingOf: CONTACTS_FILE },
  ),
];

/** Wren's note about older saves (Notes, Chapter 5). */
export const versionsNote: ContentItem = item(
  "note_versions",
  "Small mercies",
  "Notes",
  "Small mercy of the week: Bramble keeps older saves of every document. Right-click the file, Properties, Previous versions. Open one to read it the way it was. Restore puts it back, and the newer one is kept too, so nothing is lost either way.\n\nIt has saved me from myself four times this season, and once from Jules.\n\nA file only remembers its last save. Bramble remembers the rest.",
  "Wren’s notes",
  "2026-01-24",
  5,
);

/**
 * Wren's note about the camera light (Notes, Chapter 4). It turns up as the
 * chapter starts, with the new-item mark, and teaches the watched desktop
 * from then on (chapters/stealth.ts): the light comes on after things are
 * opened, it goes dark again, and sometimes it stays dark for a long while.
 */
export const DARK_NOTE = "note_dark";
export const darkNote: ContentItem = item(
  DARK_NOTE,
  "Lights out",
  "Notes",
  "New house rule, for me and for this laptop.\n\nThe little green light comes on by itself now. Not when I’m on a call. When I open things. A few seconds after, like someone leaning in to read over my shoulder. Then it goes dark again, and it stays dark for a while.\n\nSo nothing that matters gets opened while it’s on. I open something boring, I wait for the dark, and then I open what I came for. Kettle on, kettle off, light out.\n\nSome evenings it stays dark for ages, as if whoever it is has stepped away from their desk. Those are the good minutes.\n\nProfessor worked this out before I did. He hides under the desk until it’s over.\n\n— W",
  "Wren’s notes",
  "2026-02-01",
  4,
  { requires: "revealed" },
);
