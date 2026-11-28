import { THURSDAY_AFTER, thursdaysAfter } from "../src/content/calendar";
/**
 * Owner-requested text changes after the content cut (Round 15, R1), as
 * [before, after] pairs. Undoing each one restores the earlier item exactly,
 * which the preservation and content-cut tests check against their stored
 * hashes.
 */
export const REWORDED_PIECE: readonly [string, string] = [
  "3. the first letter of the first seven.\n",
  "3. the first letter of each of my season's first seven episodes, in order.\n",
];
export const REWORDED_LIST: readonly [string, string] = [
  "THE LANTERN GIRL\n",
  "THE LANTERN GIRL\nEpisodes, in order:\n",
];
/** Round 15 R9: one line of a voicemail, worded the owner's way. */
export const REWORDED_VOICEMAIL: readonly [string, string] = [
  "but if they print me, it's over, they'll know who I am and then he'll know where I am.",
  "but I can't have them look me up in the system. They'll know I'm Callie. And then he'll know where I am.",
];
/** Round 16: some Thursday meetings say where the evening went after. */
const MEETING_LINE = "7:00-8:00 PM. Weekly recovery group.";
export const REWORDED_THURSDAY: readonly [string, string] = [
  MEETING_LINE,
  MEETING_LINE + THURSDAY_AFTER,
];
/** Content ids whose text changed, with the change each one received. */
export const reworded: Readonly<Record<string, readonly [string, string]>> = {
  listener: REWORDED_PIECE,
  web_lowtide: REWORDED_LIST,
  E_TESS_VOICEMAIL: REWORDED_VOICEMAIL,
  ...Object.fromEntries(
    [...thursdaysAfter].map((d) => ["meeting_" + d, REWORDED_THURSDAY]),
  ),
};
