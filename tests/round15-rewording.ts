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
/** Content ids whose text changed, with the change each one received. */
export const reworded: Readonly<Record<string, readonly [string, string]>> = {
  listener: REWORDED_PIECE,
  web_lowtide: REWORDED_LIST,
};
