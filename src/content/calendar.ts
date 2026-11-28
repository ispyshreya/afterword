import { dateRange, weekday } from "./dates";
import { item } from "./library";
import { ContentItem } from "./types";
import { everydayEvents, meetingNotes } from "./calendarCollection";
const events: ContentItem[] = [];
/**
 * The weekly group met every Tuesday and Thursday; after the content cut the
 * calendar keeps the evenings near the rest of the story. Every other
 * evening still advances the note rotation, so a kept evening keeps its note.
 */
const keptMeetings = new Set([
  "2025-06-12",
  "2025-07-24",
  "2025-08-12",
  "2025-08-14",
  "2025-08-28",
  "2025-09-16",
  "2025-10-02",
  "2025-10-21",
  "2025-10-23",
  "2025-11-18",
  "2026-01-08",
  "2026-01-27",
  "2026-01-29",
  "2026-02-03",
  "2026-02-05",
]);
/** Thursday evenings where her plans after the meeting are written down. */
export const THURSDAY_AFTER = "\nThen Moon Rabbit.";
export const thursdaysAfter = new Set([
  "2025-06-12",
  "2025-07-24",
  "2025-08-28",
  "2025-10-02",
  "2025-10-23",
  "2026-01-08",
]);
let meetingIndex = 0;
for (const date of dateRange("2025-06-01", "2026-02-06")) {
  if (weekday(date) !== 2 && weekday(date) !== 4) continue;
  const edition = (meetingIndex++ * 29) % 72;
  if (!keptMeetings.has(date)) continue;
  const [title, note] = meetingNotes[edition] ?? [
    "Recovery meeting",
    "Community room, east entrance. Coffee on. You can just sit.",
  ];
  events.push(
    item(
      "meeting_" + date,
      title + " · 7 PM",
      "Calendar",
      note +
        "\n7:00-8:00 PM. Weekly recovery group." +
        (thursdaysAfter.has(date) ? THURSDAY_AFTER : ""),
      "Wren",
      date,
      0,
      {
        schedule: {
          start: "19:00",
          durationMinutes: 60,
          recurring: true,
          category: "recovery",
        },
      },
    ),
  );
}
events.push(
  item(
    "event_ep9_release",
    "Ep 9 — The Lantern",
    "Calendar",
    "Release day. Upload by 6 AM Pacific. Tell Mom it's out before she finds it on her own.",
    "Wren",
    "2026-02-10",
  ),
);
// A retired appointment (retired.ts) keeps its number.
everydayEvents.forEach((entry, i) => {
  if (!entry) return;
  const [date, start, durationMinutes, category, title, note] = entry;
  events.push(
    item(
      "event_" + i,
      title,
      "Calendar",
      `${note}\nScheduled ${start}, ${durationMinutes} minutes.`,
      "Wren",
      date,
      0,
      { schedule: { start, durationMinutes, category } },
    ),
  );
});
export const calendar = events;

// Tess's calendar, shared with Wren. Ordinary production life; the layer is
// shown or hidden as a whole.
const sharedTess: [string, string, string][] = [
  ["2025-06-12", "Studio block", "Room B until 4. Bring the long XLR."],
  ["2025-07-08", "Dentist", "Unmovable. Do not book anything before noon."],
  [
    "2025-07-22",
    "Tape sync, eps 1–2",
    "Label everything twice. Once for us, once for future us.",
  ],
  [
    "2025-08-14",
    "Archive scans pickup",
    "Library basement, ask for the blue folder.",
  ],
  [
    "2025-08-29",
    "Mix notes due",
    "Ep 3 rough. Jules wants notes by end of day.",
  ],
  ["2025-09-16", "Studio block", "Room B again. Fridge off while recording."],
  [
    "2025-10-02",
    "Water the neighbor's plants",
    "Ferns twice, cactus never. Key under the blue pot.",
  ],
  ["2025-10-21", "Edit day", "Ep 6 pickups. Headphones, not speakers."],
  [
    "2025-11-18",
    "Sponsor call",
    "Fifteen minutes. Say no politely if they ask for approval.",
  ],
  ["2025-12-03", "Car in for service", "Bus to the studio. Leave early."],
  [
    "2025-12-17",
    "Holiday potluck",
    "Bring the lentil thing everyone pretends to like.",
  ],
  ["2026-01-09", "Studio block", "Trailer reads. Two takes, then stop."],
  ["2026-01-27", "Ep 9 outline review", "With Wren. Coffee first."],
  [
    "2026-02-03",
    "Mastering pass",
    "Ep 9. Check levels on the cheap earbuds too.",
  ],
];
export const sharedCalendar = sharedTess.map(([date, title, body], i) =>
  item("shared_tess_" + i, "Tess · " + title, "Calendar", body, "Tess", date),
);
