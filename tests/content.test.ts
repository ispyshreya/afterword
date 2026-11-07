import { test, expect } from "vitest";
import { content } from "../src/content";
import { emails } from "../src/content/emails";
import { messages } from "../src/content/messages";
import { photos } from "../src/content/photos";
import { notes } from "../src/content/library";
import { calendar } from "../src/content/calendar";
import { episodes, voiceMemos } from "../src/content/audio";
test("the ordinary-life archive meets its collection sizes", () => {
  expect(emails).toHaveLength(180);
  expect(messages).toHaveLength(400);
  expect(photos).toHaveLength(140);
  expect(notes).toHaveLength(25);
  expect(calendar).toHaveLength(120);
  expect(episodes).toHaveLength(8);
  // Ten voice memos in Waveline: the ordinary ones plus the one that is evidence.
  expect(voiceMemos).toHaveLength(9);
  expect(
    content.filter((c) => c.app === "Waveline" && c.folder === "Voice memos"),
  ).toHaveLength(10);
});
test("every item has real content and a unique identifier", () => {
  expect(new Set(content.map((c) => c.id)).size).toBe(content.length);
  for (const item of content) {
    expect(item.body.length, item.id).toBeGreaterThan(10);
    expect(item.title.length).toBeGreaterThan(2);
    expect(
      Number.isNaN(Date.parse(item.date)),
      item.id + ": " + item.date,
    ).toBe(false);
  }
});
test("the whole archive contains no unfinished text or corrupted UTF-8", () => {
  const text = JSON.stringify(content);
  expect(text).not.toMatch(/TODO|lorem|placeholder|\bxxx\b|\bTBD\b/i);
  expect(text).not.toMatch(/â€|â†|Ã—|Â·|�/);
});
test("Wren does not send mail or texts after her death", () => {
  for (const c of [...emails, ...messages])
    expect(c.date.slice(0, 10) <= "2026-02-06", c.id).toBe(true);
});
test("recovery meetings remain Tuesday or Thursday at seven", () => {
  for (const e of calendar.filter((e) => e.id.startsWith("meeting_"))) {
    expect([2, 4]).toContain(new Date(e.date + "T12:00:00").getDay());
    expect(e.title).toContain("7 PM");
  }
});
test("message speakers alternate correctly in Wren’s personal threads", () => {
  expect(messages.find((m) => m.id === "message_Tess_0")!.body).toMatch(
    /^TESS:/,
  );
  expect(messages.find((m) => m.id === "message_Tess_1")!.body).toMatch(
    /^WREN:/,
  );
  expect(messages.find((m) => m.id === "message_Tess_66")!.body).toMatch(
    /^WREN:/,
  );
  expect(messages.find((m) => m.id === "message_Mom_0")!.body).toMatch(/^MOM:/);
  expect(messages.find((m) => m.id === "message_Devan_1")!.body).toMatch(
    /^WREN:/,
  );
});
