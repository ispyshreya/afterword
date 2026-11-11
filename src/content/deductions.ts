import { deletionBatchCardIds } from "./recycle";
import { canon } from "./canon";
import { clockLabel } from "./dates";
import { CardKind, Deduction, DeductionSlot } from "./types";
/**
 * A blank that takes a card. `accepts` lists other cards that carry the same
 * fact: the same record reached from another app or view, or a sibling file
 * from the same batch. Never an unrelated item. The full list per blank is
 * recorded in the private dev notes.
 */
const card = (
  answer: string,
  kind: CardKind,
  accepts?: readonly string[],
): DeductionSlot =>
  accepts?.length
    ? { type: "card", answer, kind, accepts }
    : { type: "card", answer, kind };
const word = (answer: string, options: string[]): DeductionSlot => ({
  type: "word",
  answer,
  options,
});
// What the Notebook shows before the player has pinned anything that bears on
// a page: a neutral question with no answer choices.
const openQuestions: Record<string, string> = {
  "D1.1": "What were Wren's last ordinary weeks like?",
  "D1.2": "Why are so many of her files gone?",
  "D2.1": "Where did the angry messages on her phone come from?",
  "D2.2": "Is everything in her outbox really hers?",
  "D2.3": "Why did some of her mail never reach her?",
  "D3.1": "What else is running on this laptop?",
  "D3.2": "What happened at her apartment that night?",
  "D3.3": "Where did the odd deliveries in her last months come from?",
  "D4.1": "Was everyone honest about that night?",
  "D4.2": "Why did the old Maine story matter so much to Wren?",
  "D5.1": "What happened in the last hours of the night?",
  "D5.2": "Who stood to lose the most from her season?",
  "D5.3": "Where does the data on this laptop go?",
  "D6.1": "What else did Wren find in the old newspaper archive?",
  "D6.2": "Who was at her door?",
  "D6.3": "Who can you trust with what you have found?",
};
// What a solved page collapses into: the finding in plain words, in the
// player's voice. Times and numbers come from canon.
const at = (event: keyof typeof canon.dates) => clockLabel(canon.dates[event]);
const facts: Record<string, string> = {
  "D1.1": `Wren had been sober for ${canon.soberDays} days when she died, and she didn’t keep any medicine at home.`,
  "D1.2": `Wren’s files were deleted at ${at("deletion")}, after she had already died. Someone else deleted them.`,
  "D2.1":
    "Devan’s threatening message was sent while he was live on camera at work. It really came from Wren’s laptop.",
  "D2.2": `Wren’s ${at("forgedReply")} “reply” to Devan was sent while she was in deep sleep. She didn’t write it.`,
  "D2.3": `Devan’s plea, “I didn’t send those,” was hidden by a mail rule made at ${at("mailRule")}. Someone else was using Wren’s computer.`,
  "D3.1":
    "Wren’s laptop was taken over by afterglow_svc, installed from the email “a tape from 2009”.",
  "D3.2": `At ${at("unlock")} Wren’s front door was opened by Wren’s laptop. Her heart stopped at ${at("heartZero")}.`,
  "D3.3":
    "The sleeping pills were ordered from Wren’s own laptop, and the tape came from Port Ellery, Maine. Whoever was inside her laptop is connected to Port Ellery, Maine.",
  "D4.1": `Tess’s code opened Wren’s door at ${at("tessArrival")}, but she told police she last saw Wren on Friday afternoon. Tess lied.`,
  "D4.2":
    "Callie’s age-progressed picture and Tess’s photo show the same scar, and the lanterns in Callie’s 2009 notebook match the ones in Tess’s script. Tess Albright is Callie Brandt.",
  "D5.1": `Wren’s heart stopped at ${at("heartZero")}. Tess didn’t reach her building until 2:12 AM. Tess found her already dead, and said so in her ${at("voicemail")} voicemail.`,
  "D5.2": `Callie saw Daniel Kessler drown ${canon.names.reyes}. D.K. is Daniel Kessler of Kessler Seafood, who founded Afterword.`,
  "D5.3": `The spyware reported to ${canon.endpoint}, the same place my console reports to. The spyware is Afterword’s.`,
  "D6.1": `The officer on duty when ${canon.names.voss} died was ${canon.names.dunleavy}. He is the same man as ${canon.names.marcus}.`,
  "D6.2": `The man at Wren’s door at ${at("doorbell")} wore the watch Kessler gave Marcus, and Marcus was on the west coast in early February.`,
  "D6.3": `Marcus named callie_lanternnight.wav before anyone had found it. ${canon.names.marcus} killed Wren.`,
};
function d(
  id: string,
  chapter: number,
  title: string,
  sentence: string,
  slots: DeductionSlot[],
  hints: [string, string, string],
): Deduction {
  return {
    id,
    chapter,
    title,
    sentence,
    slots,
    hints,
    question: openQuestions[id],
    fact: facts[id],
  };
}
export const deductions: Deduction[] = [
  d(
    "D1.1",
    1,
    "A life in recovery",
    "The day count in {0} runs to the night she died, and she {1} at home, as she says in {2}.",
    [
      // The day count: the sheet, its last row, or the same day's voice memo.
      card("E_DAY749", "a source", ["tally:day:749", "memo_8"]),
      word("didn't keep any medicine", [
        "kept sleeping pills",
        "didn't keep any medicine",
        "drank every night",
      ]),
      card("E_NO_PILLS", "a recording"),
    ],
    [
      "Professor curls up by the recovery folder. Try Tally, then Waveline.",
      "Compare her day count with her December voice memo.",
      "Pin days.xlsx in Tally and memo_2025-12-30.m4a in Waveline. She did not keep medicine.",
    ],
  ),
  d(
    "D1.2",
    1,
    "The deletions",
    "The deletion time in {0} is {1} the time of death in {2}. So {3} deleted Wren's files.",
    [
      // The deletion time: the batch record, any file deleted with it, or
      // the earlier contractor's scratch note that gives the same time.
      card("E_DELETED_147", "a source", [
        ...deletionBatchCardIds,
        "priya_scratch",
      ]),
      word("after", ["before", "after"]),
      card("E_POLICE_REPORT", "a document", ["E_PRIYA_NOTES"]),
      word("someone else", ["Wren", "a sync glitch", "someone else"]),
    ],
    [
      "Professor sniffs at the Recycle Bin, then wanders over to Postbox.",
      "Look at when the files were deleted, not what they were.",
      "Pin the deleted batch in the Recycle Bin (its summary row, or any file from it, even restored) and Diane’s medical examiner report in Postbox. 1:47 AM is after 1:00–1:40 AM.",
    ],
  ),
  d(
    "D2.1",
    2,
    "From the line",
    "Devan's message in {0} was sent while he was live in {1}. It really came from {2}.",
    [
      card("E_DEVAN_THREAT", "a message"),
      card("E_DEVAN_LIVESTREAM", "a web page"),
      word("Wren's laptop", ["Devan's phone", "Wren's laptop", "Tess's phone"]),
    ],
    [
      "Two places at once? Compare Relay with Driftwood.",
      "His work has a public feed.",
      "Pin Devan’s threat in Relay and @devan.cooks in Driftwood. Metadata identifies WREN-MBP.",
    ],
  ),
  d(
    "D2.2",
    2,
    "While she slept",
    "Wren's 'reply' in {0} was sent during the sleep recorded in {1}.",
    [
      card("E_WREN_0304", "a message"),
      // The sleep record, or the same night's day sheet seen before Chapter 2.
      card("E_SLEEP_DEC14", "a log entry", ["pulse_2025-12-14"]),
    ],
    [
      "Professor is excellent at sleeping. So is Pulse at keeping time. Check it against Relay.",
      "Check the watch on December 14.",
      "Pin Wren’s 3:04 AM Relay reply and Pulse’s December 14 deep-sleep record.",
    ],
  ),
  d(
    "D2.3",
    2,
    "A quiet inbox",
    "Devan's plea in {0} was hidden by the mail rule in {1}. Someone else was {2}.",
    [
      card("E_DEVAN_JUNK", "an email"),
      card("E_MAILRULE_0311", "a settings page"),
      word("using Wren's computer", [
        "stalking Devan",
        "using Wren's computer",
        "hacking Devan's phone",
      ]),
    ],
    [
      "Even unwanted mail is mail. Look around Postbox.",
      "Postbox has Rules as well as Junk.",
      "Pin “I didn’t send those” in Junk and the Dec 14 3:11 AM mail rule. Someone was using Wren’s computer.",
    ],
  ),
  d(
    "D3.1",
    3,
    "An intake agent",
    "The program in {0} took over Wren's laptop. Its install time matches the arrival time in {1}.",
    [
      // The service: its process row or its network row.
      card("E_AFTERGLOW_PROC", "a log entry", ["E_AFTERGLOW_NET"]),
      // Where it came from: the email, or the installer it delivered.
      card("E_LANTERN_EMAIL", "a source", ["lossless"]),
    ],
    [
      "Professor watches the webcam light. Look in Processes, then Postbox.",
      "A process has a birthday. Compare it to an email.",
      "Pin afterglow_svc in Processes and search lantern_keeper in Postbox Archive.",
    ],
  ),
  d(
    "D3.2",
    3,
    "An open door",
    "The unlock in {0} shows the front door was opened by {1}. The heart-rate log in {2} shows when her heart stopped.",
    [
      card("E_HEARTH_UNLOCK_112", "a log entry"),
      word("Wren's laptop", ["Wren", "Tess", "Wren's laptop"]),
      card("E_HR_ZERO_130", "a log entry"),
    ],
    [
      "Not every key is a key. Look in Hearth Home, then Pulse.",
      "Read the unlock method and the health log.",
      "Pin Hearth Home’s 1:12 AM Desktop App unlock and Pulse’s Feb 7 flatline at 1:30 AM.",
    ],
  ),
  d(
    "D3.3",
    3,
    "Where it began",
    "The order record in {0} shows where the sleeping pills were ordered from, and the sender address in {1} shows where the tape came from. Whoever was inside her laptop is connected to {2}.",
    [
      card("E_MEDDROP_DEVICE", "a log entry"),
      card("E_PORT_ELLERY_IP", "an email"),
      word("Port Ellery, Maine", ["Portland", "Port Ellery, Maine", "Tucson"]),
    ],
    [
      "Professor follows the parcel through MedDrop and Postbox.",
      "The order and email both have device information.",
      "Pin MedDrop order metadata and “Received headers · a tape from 2009” (the headers of lantern_keeper’s email) in Postbox. The IP is in Port Ellery, Maine.",
    ],
  ),
  d(
    "D4.1",
    4,
    "The second arrival",
    "The time Tess's code opened the door in {0} doesn't match what she told police in {1}. Tess {2}.",
    [
      card("E_TESS_CODE_214", "a log entry"),
      card("E_TESS_STATEMENT", "a web page"),
      word("lied", ["told the truth", "lied"]),
    ],
    [
      "Read past the first unlock in Hearth Home, then check Driftwood.",
      "Compare Hearth Home with the newspaper statement.",
      "Pin the 2:14 AM Tess unlock and the Portland Tribune article in Driftwood. She lied about last seeing Wren Friday afternoon.",
    ],
  ),
  d(
    "D4.2",
    4,
    "The lantern girl",
    "The face in {0} and the face in {1} share the same {2}. The doodle in {3} matches the doodle in {4}. Tess Albright is {5}.",
    [
      card("E_AGEPROG", "a photo"),
      card("E_TESS_PHOTO", "a photo"),
      word("scar", ["eyes", "scar", "hair"]),
      card("E_DOODLE_2009", "a photo"),
      card("E_DOODLE_SCRIPT", "a document"),
      word("Callie Brandt", [
        "Callie's sister",
        "Callie Brandt",
        "Callie's killer",
      ]),
    ],
    [
      "A face changes. Habits stay. Look in My Files and Snapshots.",
      "Look in hidden files, then compare the school notebook with Tess’s script.",
      "Pin callie_age_progression.png in hidden My Files, IMG_1980 and IMG_0874 in Snapshots, and ep06_script_TA_edits.pdf in My Files. Match the scar and lantern doodles.",
    ],
  ),
  d(
    "D5.1",
    5,
    "Too late",
    "The heart-rate log in {0} stops before Tess's arrival in {1}. Tess {2}, as she says in {3}.",
    [
      card("E_HR_ZERO_130", "a log entry"),
      card("E_TESS_RIDESHARE", "a calendar entry"),
      word("found her already dead", ["killed her", "found her already dead"]),
      card("E_TESS_VOICEMAIL", "a voicemail"),
    ],
    [
      "Professor sits between two times. Pulse, Calendar and Relay each hold one.",
      "Tess’s shared calendar tells you where she was before 2:14.",
      "Pin the Pulse flatline, Tess’s Calendar rideshare, and her 2:52 AM Relay voicemail. She found Wren already dead.",
    ],
  ),
  d(
    "D5.2",
    5,
    "D.K.",
    "In {0}, Callie says she saw D.K. drown Tomás Reyes. D.K. is {1}. The vice president in {2} is the same man as the founder in {3}.",
    [
      card("E_SESSION_NOTES", "a document"),
      word("Daniel Kessler", ["Deputy Kane", "Daniel Kessler", "Dale Kirby"]),
      card("E_KESSLER_SEAFOOD", "a web page"),
      // The founder: Console Settings → Help → About, or Afterword's team page.
      card("E_ABOUT_AFTERWORD", "a source", ["web_team"]),
    ],
    [
      "The bike was found somewhere with a name. Start in Notes, then Driftwood and the Console.",
      "The Corkboard gives the Session notes key: place plus year.",
      "Decrypt Session notes with WharfRow2009. Pin it, Kessler Seafood’s about page, and Console Settings → Help (or Afterword’s team page in Driftwood).",
    ],
  ),
  d(
    "D5.3",
    5,
    "One endpoint",
    "The address the spyware reports to in {0} is the one my console reports to in {1}. The spyware is {2}.",
    [
      card("E_AFTERGLOW_NET", "a log entry"),
      card("E_NETWORK_ENDPOINT", "a settings page"),
      word("Afterword's", ["a hacker's", "Afterword's", "the police's"]),
    ],
    [
      "Professor doesn’t trust the mint buttons. Compare Processes with the Console.",
      "Check the Console’s Network settings.",
      "Pin the afterglow_svc network record and Console Settings → Network. Both use sync.afterglow-cdn.net:443.",
    ],
  ),
  d(
    "D6.1",
    6,
    "A familiar face",
    "The officer pictured in {0}, on duty when Eli Voss died, has the same face as the man in {1}.",
    [
      card("E_BANGOR_2010", "a web page"),
      // His face today: the chat avatar, or the anniversary page and its video.
      card("E_MARCUS_AVATAR", "a source", ["E_KEYNOTE_WATCH"]),
    ],
    [
      "Some names are easier to change than faces. Look in Driftwood and the chat.",
      "Search Voss in Driftwood’s history.",
      "Pin the Bangor 2010 article and Marcus’s avatar in Assist.",
    ],
  ),
  d(
    "D6.2",
    6,
    "The watch",
    "The watch on the man at Wren's door in {0} matches the watch Kessler gave Marcus in {1}, and in {2} Marcus says where he was that week.",
    [
      card("E_DOORBELL_109", "a photo"),
      card("E_KEYNOTE_WATCH", "a web page"),
      card("E_MARCUS_WESTCOAST", "a message"),
    ],
    [
      "Professor notices something that catches the light in Hearth Home. Driftwood and the chat help too.",
      "A gift in a corporate video matches the doorbell frame.",
      "Pin Hearth Home’s 1:09 AM saved frame, Afterword’s fifth-anniversary page in Driftwood, and Marcus’s early-February west-coast chat.",
    ],
  ),
  d(
    "D6.3",
    6,
    "Before you found it",
    "The file Marcus names in {0} hadn't been found by anyone yet. Marcus Hale {1}.",
    [
      card("E_MARCUS_SLIP", "a message"),
      word("killed Wren", ["is protecting me", "killed Wren", "is Priya"]),
    ],
    [
      "A name in an old conversation. Scroll back through the chat.",
      "He told you not to play a tape he should not have known about.",
      "Pin Marcus’s Chapter 2 message naming callie_lanternnight.wav. He knew because he sent it.",
    ],
  ),
];
const acceptSets = new WeakMap<DeductionSlot, ReadonlySet<string>>();
/** Does this card (by pinned id) fill this blank? */
export function slotAccepts(slot: DeductionSlot, id: string) {
  if (id === slot.answer) return true;
  if (slot.type === "word" || !slot.accepts) return false;
  let set = acceptSets.get(slot);
  if (!set) acceptSets.set(slot, (set = new Set(slot.accepts)));
  return set.has(id);
}
/** Every card that fills a card blank: its answer first. */
export function acceptedCards(slot: DeductionSlot): readonly string[] {
  return slot.type === "card" ? [slot.answer, ...(slot.accepts ?? [])] : [];
}
/** The pinned card a solved blank shows: the answer if pinned, else an accepted one. */
export function cardShownFor(slot: DeductionSlot, pinned: readonly string[]) {
  if (slot.type !== "card") return slot.answer;
  return (
    acceptedCards(slot).find((id) => pinned.includes(id)) ??
    pinned.find((id) => slotAccepts(slot, id)) ??
    slot.answer
  );
}
/**
 * Cards the Notebook files under "Solved": a card a solved page used (for
 * each card blank of each solved page, the pinned card it shows) that no
 * unsolved page still takes. A card pinned but never used stays active, and
 * so does a used card that a page still open (in any chapter) can take.
 */
export function cardsUsedBy(
  solved: readonly string[],
  pinned: readonly string[],
): Set<string> {
  const used = new Set<string>();
  for (const d of deductions)
    if (solved.includes(d.id))
      for (const slot of d.slots)
        if (slot.type === "card") {
          const id = cardShownFor(slot, pinned);
          if (pinned.includes(id)) used.add(id);
        }
  for (const d of deductions)
    if (!solved.includes(d.id))
      for (const slot of d.slots)
        if (slot.type === "card")
          for (const id of used) if (slotAccepts(slot, id)) used.delete(id);
  return used;
}
export function checkDeduction(deduction: Deduction, answers: string[]) {
  return (
    answers.length === deduction.slots.length &&
    deduction.slots.every((slot, i) => slotAccepts(slot, answers[i]))
  );
}
/**
 * A deduction page opens once the player has pinned at least one card that
 * belongs on it. Before that, the Notebook shows only the neutral question.
 */
export function pageRevealed(
  deduction: Deduction,
  pinned: string[],
  solved: string[],
) {
  return (
    solved.includes(deduction.id) ||
    deduction.slots.some(
      (slot) =>
        slot.type === "card" && pinned.some((id) => slotAccepts(slot, id)),
    )
  );
}
/** Wrong solves allowed on one page before Professor asks for a pause. */
export const WRONG_SOLVES_BEFORE_PAUSE = 3;
/** Length of that pause, in seconds of play. */
export const SOLVE_PAUSE_SECONDS = 20;
