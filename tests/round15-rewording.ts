import { THURSDAY_AFTER, thursdaysAfter } from "../src/content/calendar";
import { contentById } from "../src/content";
import recut from "./fixtures/episodes-before-recut.json";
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
/**
 * Round 16 (16-2): Season 2 episodes 1-4 were cut for length, recording and
 * script alike. The fixture keeps each recording's earlier transcript and
 * length; the recording and its script share the transcript.
 */
export const RECUT_EPISODES = recut as Record<
  string,
  { body: string; duration: number }
>;
const recutPairs = Object.entries(RECUT_EPISODES).flatMap(([id, was]) => {
  const pair: readonly [string, string] = [was.body, contentById[id].body];
  return [
    [id, pair],
    [id.replace("episode", "script"), pair],
  ] as const;
});
/** Earlier recording lengths of recut items, by content id. */
export const retimed: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(RECUT_EPISODES).flatMap(([id, was]) => [
    [id, was.duration],
    [id.replace("episode", "script"), was.duration],
  ]),
);
/** Content ids whose text changed, with the change each one received. */
export const reworded: Readonly<Record<string, readonly [string, string]>> = {
  listener: REWORDED_PIECE,
  web_lowtide: REWORDED_LIST,
  E_TESS_VOICEMAIL: REWORDED_VOICEMAIL,
  ...Object.fromEntries(
    [...thursdaysAfter].map((d) => ["meeting_" + d, REWORDED_THURSDAY]),
  ),
  ...Object.fromEntries(recutPairs),
};
