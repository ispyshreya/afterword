import { item } from "./library";
import { ContentItem } from "./types";
const events: ContentItem[] = [];
for (
  let d = new Date("2025-06-01T12:00:00");
  d <= new Date("2026-02-06T12:00:00");
  d.setDate(d.getDate() + 1)
) {
  const date = d.toISOString().slice(0, 10);
  if (d.getDay() === 2 || d.getDay() === 4)
    events.push(
      item(
        "meeting_" + date,
        "Recovery meeting · 7 PM",
        "Calendar",
        "Community room, east entrance. Bring the key if chairing. Coffee on. You can just sit.",
        "Wren",
        date,
      ),
    );
}
const errands = [
  [
    "Studio with Tess",
    "Bring spare recorder batteries. Leave the fridge off only while recording.",
  ],
  ["Call Mom", "Ask about the lemon tree. Tell her something ordinary."],
  ["Invoice Jules", "Pay the full hours. Get the headphone receipt."],
  ["Library holds", "Return the gardening book. Pick up oral history guide."],
  [
    "Groceries & actual dinner",
    "Lemons. Chickpeas. Things that go in a fridge instead of an inbox.",
  ],
  ["Karaoke with Sam", "Moon Rabbit. Water, fries, no ironic singing."],
];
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
for (let i = 0; events.length < 120; i++) {
  const d = new Date("2025-06-03T12:00:00");
  d.setDate(d.getDate() + i * 5);
  const [title, body] = errands[i % errands.length];
  events.push(
    item(
      "event_" + i,
      title,
      "Calendar",
      body,
      "Wren",
      d.toISOString().slice(0, 10),
    ),
  );
}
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
