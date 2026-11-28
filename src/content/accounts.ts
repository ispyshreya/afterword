import { canon } from "./canon";
import { item } from "./library";
import { ContentItem } from "./types";

/**
 * The one account Wren kept out of her password vault (Chapter 1). Closing
 * it means resetting its password with its security questions, whose
 * answers are ordinary facts of her life found elsewhere on the laptop
 * (chapters/ch1.ts declares the puzzle; Close Account in AppRouter shows the
 * form). Answers are compared loosely: case, spacing, punctuation and a
 * leading "the" do not matter.
 */
export const RESET_ACCOUNT = "Stillwater";
/** Opening the account's reset form is recorded under this id. */
export const RESET_FORM = "stillwater_reset";
/** What the reset brings out: the account's export, kept in My Files. */
export const RESET_EXPORT = "stillwater_export";
/** The console tool and the value its successful reset reports. */
export const RESET_TOOL = "Close Account";
export const RESET_VALUE = `reset:${RESET_ACCOUNT}`;

export type SecurityQuestion = {
  id: string;
  question: string;
  /** Every accepted answer, already in normalized form (see normalizeAnswer). */
  accepts: readonly string[];
  /**
   * Content items a player can read the answer in (each reachable by the
   * puzzle's chapter; tests/account-reset.test.ts checks it).
   */
  sources: readonly string[];
};

/** Lower case, no punctuation or spaces, no leading article. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .trim()
    .replace(/^(the|a|an|my)\s+/, "")
    .replace(/\s+/g, "");
}

export const securityQuestions: readonly SecurityQuestion[] = [
  {
    id: "pet",
    question: "What is your pet’s name?",
    accepts: ["professor", "prof", "professorcastellano"],
    sources: ["photo_professor", "note_1", "mail_3_0"],
  },
  {
    id: "mother",
    question: "What is your mother’s first name?",
    accepts: ["diane", "dianecastellano"],
    sources: ["mail_0_0", "mail_0_1", "E_POLICE_REPORT"],
  },
  {
    id: "thursdays",
    question: "Where do you spend your Thursday nights?",
    accepts: [
      "moonrabbit",
      "moonrabbitpdx",
      "moonrabbitpdxcom",
      "moonrabbitkaraoke",
      "moonrabbitbar",
      "karaokeatmoonrabbit",
      "moonrabbitkaraokethursdays",
    ],
    sources: ["web_karaoke", "meeting_2026-01-08"],
  },
];

/** Does `value` answer question `id`? */
export function answersQuestion(id: string, value: string): boolean {
  const q = securityQuestions.find((x) => x.id === id);
  return !!q && q.accepts.includes(normalizeAnswer(value));
}

/** Every question answered: the reset goes through. */
export const resetAccepted = (answers: Record<string, string>) =>
  securityQuestions.every((q) => answersQuestion(q.id, answers[q.id] ?? ""));

/** Wren's note about the account she never saved (Notes, Chapter 1). */
export const loginsNote: ContentItem = item(
  "note_logins",
  "Logins, and the one that isn’t",
  "Notes",
  "Everything with a password lives in Lockbox now. Tess made me. She was right.\n\nExcept Stillwater. Stillwater stays out of the vault on purpose. If I ever want to cancel it at two in the morning, I want that to be annoying. I want to have to sit there and answer its little questions like a person.\n\nAnd if I lock myself out of it, fine. The reset questions are the three most boring facts about me: the best boy who ever slept on a router, the woman who still mails me scarves, and where I am every Thursday night. Anyone who has known me for a week could get in. That’s sort of the point of the place.",
  "Wren’s notes",
  "2025-06-02",
  1,
);

/** The account's export, written to My Files when the reset goes through. */
export const resetExport: ContentItem = item(
  RESET_EXPORT,
  "stillwater_export.txt",
  "My Files",
  `STILLWATER · daily check-ins · account export\nMember: Wren C. · member since January 2024\nStreak at last check-in: ${canon.soberDays} days\n\nLAST CHECK-INS\nFeb 2 · checked in · “Meeting. The coffee was a crime.”\nFeb 3 · checked in · “Long day. Didn’t drink.”\nFeb 4 · checked in · “Proud of today.”\nFeb 5 · checked in · “Called Lena. She asked if I’d eaten. I had not.”\nFeb 6 · checked in · “rough week. didn’t drink. proud of me.”\nFeb 7 · no check-in\nFeb 8 · no check-in\n\nMY PLAN FOR BAD NIGHTS (written by the member)\nNothing in the house I could talk myself into. No alcohol. No pills of any kind, not even the ones for sleep, not even NyQuil. If a night gets bad: record a memo for Lena and say it out loud instead.\n\nThe family has asked for this account to be closed. Check-in history is kept for 30 days after closure.`,
  "Documents",
  "2026-03-23",
  1,
  { kind: "text", path: "Documents\\recovery", requires: "revealed" },
);
