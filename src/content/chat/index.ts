import { ch0 } from "./ch0";
import { ch1 } from "./ch1";
import { ch2 } from "./ch2";
import { ch3 } from "./ch3";
import { ch4 } from "./ch4";
import { ch5 } from "./ch5";
import { ch6 } from "./ch6";
import { ch7 } from "./ch7";
import type { Beat, Choice, Line } from "./types";
import { meets, RuleState } from "../rules";

export * from "./types";
export { endingChat } from "./ch7";

/** Every chat beat, chapter by chapter. */
export const chatScripts: Beat[][] = [ch0, ch1, ch2, ch3, ch4, ch5, ch6, ch7];
export const beats: Beat[] = chatScripts.flat();
export const beatById: Record<string, Beat> = Object.fromEntries(
  beats.map((b) => [b.id, b]),
);

/** Choice ids are `<beat>.<choice>`; that is what chatChoice events carry. */
export const choiceKey = (beat: Beat, choice: Choice) =>
  `${beat.id}.${choice.id}`;

/** Text of a plain line, with {vars} filled in. */
export function fillLine(text: string, vars: Record<string, string> = {}) {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}
export const lineText = (line: Line) =>
  typeof line === "string" ? line : "text" in line ? line.text : "";

/** The opening line of each chapter (sent when the chapter starts). */
export const greetingBeat = (chapter: number) =>
  chatScripts[chapter].find((b) => b.id.endsWith(".greeting")) ??
  chatScripts[chapter][0];

/** Marcus is hint tier 0 in Chapters 0-4: a nudge after six idle minutes. */
export const NUDGE_AFTER_SECONDS = 360;
export const nudgeBeat = (chapter: number) =>
  beatById[`ch${chapter}.nudge`] ?? null;
export const nudgeLines = new Set(
  beats
    .filter((b) => b.id.endsWith(".nudge"))
    .flatMap((b) => b.lines.map(lineText)),
);

export type ChatState = RuleState & { openBeats: readonly string[] };

/** The chapter whose script declares each beat. */
export const beatChapter: Record<string, number> = Object.fromEntries(
  chatScripts.flatMap((script, chapter) => script.map((b) => [b.id, chapter])),
);

/**
 * Is this beat answered? Replies never expire (owner rule): a beat past its
 * `closes` condition only moves from the reply strip to the drawer.
 */
export function beatClosed(beat: Beat, s: ChatState) {
  if (!beat.choices?.length) return true;
  const asked = beat.choices.filter((c) =>
    s.chatChoices.includes(choiceKey(beat, c)),
  );
  return beat.offer ? asked.length === beat.choices.length : asked.length > 0;
}

/** Every reply the player can still send, in order. None ever expires. */
export function availableChoices(s: ChatState) {
  const out: { beat: Beat; choice: Choice }[] = [];
  for (const beat of beats) {
    const open = beat.offer
      ? meets(beat.offer, s)
      : s.openBeats.includes(beat.id);
    if (!open || beatClosed(beat, s)) continue;
    for (const choice of beat.choices ?? [])
      if (
        !s.chatChoices.includes(choiceKey(beat, choice)) &&
        meets(choice.offer, s)
      )
        out.push({ beat, choice });
  }
  // Scripted beats first, newest first; standing questions last.
  return out.sort((a, b) => {
    if (!!a.beat.offer !== !!b.beat.offer) return a.beat.offer ? 1 : -1;
    return s.openBeats.indexOf(b.beat.id) - s.openBeats.indexOf(a.beat.id);
  });
}

export type ReplyOption = { beat: Beat; choice: Choice };

/** At most this many replies show in the strip under the log. */
export const STRIP_MAX = 3;
/** The drawer's reminder for questions the player can raise on their own. */
export const ASK_ANY_TIME = "Things you can ask him whenever you like.";
const REMINDER_MAX = 90;

/**
 * One line that reminds the player what he asked: the beat's own
 * `reminder`, else its last line with a question in it, else its longest
 * line. Placeholders become an ellipsis; long lines are cut at a word.
 */
export function beatReminder(beat: Beat): string {
  if (beat.offer) return ASK_ANY_TIME;
  const texts = beat.lines
    .filter((l) => typeof l === "string" || "text" in l)
    .map((l) => lineText(l).replace(/\{\w+\}/g, "…").trim())
    .filter(Boolean);
  const line =
    beat.reminder ??
    [...texts].reverse().find((t) => t.includes("?")) ??
    texts.reduce((a, b) => (b.length > a.length ? b : a), "");
  if (line.length <= REMINDER_MAX) return line;
  const cut = line.slice(0, REMINDER_MAX);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.;:]$/, "") + "…";
}

export type EarlierQuestion = {
  beat: Beat;
  reminder: string;
  options: ReplyOption[];
};
export type ReplyLayout = {
  /** The current beat and its replies (at most STRIP_MAX), shown under the log. */
  strip: { beat: Beat; reminder: string; options: ReplyOption[] } | null;
  /** Every other unanswered reply, by chapter, newest chapter first. */
  earlier: { chapter: number; questions: EarlierQuestion[] }[];
  /** How many questions wait in the drawer. */
  earlierCount: number;
};

/**
 * Where each unanswered reply shows. The current beat is the one he opened
 * most recently, while it is unanswered, belongs to this chapter and its
 * `closes` window has not passed; its first STRIP_MAX replies go in the strip. Everything
 * else (earlier beats, earlier chapters, standing questions, any reply past
 * the strip's limit) waits in the drawer, where it can be sent any time.
 */
export function replyLayout(s: ChatState): ReplyLayout {
  const options = availableChoices(s);
  const byBeat = new Map<string, ReplyOption[]>();
  for (const o of options)
    byBeat.set(o.beat.id, [...(byBeat.get(o.beat.id) ?? []), o]);
  const scripted = [...byBeat.keys()]
    .filter((id) => !beatById[id].offer)
    .sort((a, b) => s.openBeats.indexOf(b) - s.openBeats.indexOf(a));
  // The beat he opened last, if it still waits for an answer. Once it is
  // answered the strip stays empty: older beats do not move up into it.
  const newest = s.openBeats.at(-1);
  const current =
    newest &&
    byBeat.has(newest) &&
    beatChapter[newest] === s.chapter &&
    !(beatById[newest].closes && meets(beatById[newest].closes, s))
      ? beatById[newest]
      : null;
  const stripOptions = current
    ? byBeat.get(current.id)!.slice(0, STRIP_MAX)
    : [];
  const inStrip = new Set(stripOptions.map((o) => o.choice));
  const groups = new Map<number, EarlierQuestion[]>();
  // Newest first: scripted beats by when they were opened, then standing ones.
  const order = [
    ...scripted,
    ...[...byBeat.keys()].filter((id) => beatById[id].offer),
  ];
  for (const id of order) {
    const rest = byBeat.get(id)!.filter((o) => !inStrip.has(o.choice));
    if (!rest.length) continue;
    const beat = beatById[id],
      chapter = beatChapter[id];
    groups.set(chapter, [
      ...(groups.get(chapter) ?? []),
      { beat, reminder: beatReminder(beat), options: rest },
    ]);
  }
  const earlier = [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([chapter, questions]) => ({ chapter, questions }));
  return {
    strip: current
      ? { beat: current, reminder: beatReminder(current), options: stripOptions }
      : null,
    earlier,
    earlierCount: earlier.reduce((n, g) => n + g.questions.length, 0),
  };
}

export { persona } from "./persona";
