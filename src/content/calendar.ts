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
