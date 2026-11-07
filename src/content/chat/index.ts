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

/** Is this beat finished (answered, or past its window)? */
export function beatClosed(beat: Beat, s: ChatState) {
  if (!beat.choices?.length) return true;
  if (beat.closes && meets(beat.closes, s)) return true;
  const asked = beat.choices.filter((c) =>
    s.chatChoices.includes(choiceKey(beat, c)),
  );
  return beat.offer ? asked.length === beat.choices.length : asked.length > 0;
}

/** The replies the player can pick right now, in order. */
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

export { persona } from "./persona";
