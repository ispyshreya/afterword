// Prints a digest of every content date and in-game clock label.
// tests/timezone.test.ts runs this under several TZ values and compares.
import { createHash } from "node:crypto";
import { content } from "../src/content";
import { health } from "../src/content/health";
import { lockEvents } from "../src/content/smarthome";
import { browserHistory } from "../src/content/browser";
import { chatClock } from "../src/content/pins";

export function dateFingerprint() {
  const lines = [
    ...content.map((i) => `${i.id}|${i.date}|${i.title}`),
    ...health.map((h) => h.date),
    ...lockEvents.map((e) => e.date),
    ...browserHistory.map((v) => v.date),
    ...[0, 59, 3600, 86399].map(chatClock),
  ];
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}

const invoked = (process.argv[1] ?? "").split(/[\\/]/).slice(-2).join("/");
if (invoked === "scripts/date-fingerprint.ts") console.log(dateFingerprint());
