/**
 * Content removed to shorten the game (Round 14 content cut).
 *
 * Several tables number their entries by position: photographs, mail
 * threads, notes, voice memos, calendar appointments and history visits
 * (`photo_12`, `mail_3_1`, ...), and saves refer to those numbers. A removed
 * entry therefore keeps its place as `...retired(n)`, so every entry after it
 * keeps its id and its generated details (date, file size, metadata). Relay
 * threads do the same with a plain line count in place of a removed burst.
 */
export const retired = (count: number): null[] => Array(count).fill(null);
