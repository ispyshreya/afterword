import { addSeconds } from "./dates";
import { item } from "./library";
import { relayHistory, relaySpeakers } from "./relayThreads";
import { ContentItem } from "./types";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Dec 20, 9:41 PM", the same label style the evidence messages use. */
export function messageLabel(wall: string) {
  const [, m, d, h, min] = /^\d{4}-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(wall)!;
  const hour = Number(h);
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${hour % 12 || 12}:${min} ${hour < 12 ? "AM" : "PM"}`;
}

/** A small, stable reply gap in minutes, varied by the line itself. */
function naturalGap(text: string, sameSpeaker: boolean) {
  let hash = 7;
  for (const c of text) hash = (hash * 33 + c.charCodeAt(0)) >>> 0;
  return sameSpeaker ? hash % 2 : 1 + (hash % 5);
}

/** Audio fields for a voice message; nothing for a text. */
function voiceMessage(text: string): Partial<ContentItem> {
  const seconds = voiceMessageSeconds(text);
  return seconds === null ? {} : { kind: "audio", duration: seconds };
}

/** Parse one authored line: optional "+N" gap, speaker code, text. */
function parseLine(line: string) {
  const m = /^(?:\+(\d+) )?([A-Z]) (.+)$/.exec(line);
  if (!m) throw new Error("Malformed Relay line: " + line);
  return { gap: m[1] ? Number(m[1]) : null, code: m[2], text: m[3] };
}

/**
 * A voice message's length from its "[Voice memo · m:ss]" marker, or null
 * for a text message. Voice messages play in Relay as audio bubbles.
 */
export function voiceMessageSeconds(text: string) {
  const m = /^\[Voice memo · (\d+):(\d\d)\]/.exec(text);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export const messages: ContentItem[] = Object.entries(relayHistory).flatMap(
  ([contact, bursts]) => {
    const names = relaySpeakers[contact];
    const out: ContentItem[] = [];
    // Message numbers count every line ever written in the thread, including
    // removed ones (see relayThreads.ts), so ids stay stable.
    let number = 0;
    for (const burst of bursts) {
      if (typeof burst === "number") {
        number += burst;
        continue;
      }
      const [start, lines] = burst;
      let at = start.replace(" ", "T") + ":00",
        previous = "";
      lines.forEach((line, i) => {
        const { gap, code, text } = parseLine(line);
        const speaker = code === "W" ? "WREN" : names[code];
        if (!speaker) throw new Error(`Unknown speaker ${code} in ${contact}`);
        if (i > 0)
          at = addSeconds(
            at,
            60 * (gap ?? naturalGap(text, speaker === previous)),
          );
        previous = speaker;
        out.push(
          item(
            "message_" + contact.replace(/\W/g, "") + "_" + number++,
            contact + " · " + messageLabel(at),
            "Relay",
            `${speaker}: ${text}`,
            contact,
            at,
            0,
            {
              meta: { "Sent via": "Phone" },
              ...voiceMessage(text),
            },
          ),
        );
      });
    }
    return out;
  },
);
messages.push(
  item(
    "spam_0",
    "unknown number",
    "Relay",
    "Your parcel is awaiting address verification. Reply to confirm.",
    "unknown number",
    "2025-09-03T11:42:00",
  ),
  item(
    "spam_1",
    "unknown number",
    "Relay",
    "Final reminder: address verification required.",
    "unknown number",
    "2025-09-04T16:07:00",
  ),
);
