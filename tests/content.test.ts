import { test, expect } from "vitest";
import { content } from "../src/content";
import { emails } from "../src/content/emails";
import { messages } from "../src/content/messages";
import { photos } from "../src/content/photos";
import { notes } from "../src/content/library";
import { calendar } from "../src/content/calendar";
import { episodes, voiceMemos } from "../src/content/audio";
test("the ordinary-life archive meets its collection sizes", () => {
  // Round 14 content cut: what the story needs plus a few ordinary items
  // around each clue (tests/content-cut.test.ts proves which and why).
  expect(emails).toHaveLength(23);
  expect(messages).toHaveLength(23);
  expect(photos).toHaveLength(14);
  expect(notes).toHaveLength(20);
  expect(calendar).toHaveLength(31);
  expect(episodes).toHaveLength(8);
  // Four voice memos in Waveline: the ordinary ones plus the one that is
  // evidence; a fifth is the recording found by renaming its file, a sixth
  // turns up in Chapter 3, and a seventh is how that one reads played
  // another way.
  expect(voiceMemos).toHaveLength(3);
  expect(
    content.filter((c) => c.app === "Waveline" && c.folder === "Voice memos"),
  ).toHaveLength(7);
  expect(
    content.filter(
      (c) =>
        c.app === "Waveline" &&
        c.folder === "Voice memos" &&
        c.requires !== "revealed",
    ),
  ).toHaveLength(4);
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
test("every text in Wren’s personal threads names a speaker from that thread", () => {
  const speakers: Record<string, string[]> = {
    Tess: ["TESS"],
    Devan: ["DEVAN"],
    Mom: ["MOM"],
    "Dr. Lena Okafor": ["LENA"],
    Sam: ["SAM"],
    "low tide crew": ["TESS", "JULES"],
  };
  for (const m of messages.filter((m) => m.folder !== "unknown number")) {
    const who = m.body.split(":")[0];
    expect(["WREN", ...speakers[m.folder]], m.id).toContain(who);
  }
  for (const thread of Object.keys(speakers)) {
    const bodies = messages.filter((m) => m.folder === thread);
    expect(
      bodies.some((m) => m.body.startsWith("WREN:")),
      thread,
    ).toBe(true);
    expect(
      bodies.some((m) => !m.body.startsWith("WREN:")),
      thread,
    ).toBe(true);
  }
});
test("threads read in order and mail stays in its folders", () => {
  const sorted = (xs: string[]) => [...xs].sort();
  for (const thread of new Set(messages.map((m) => m.folder))) {
    const dates = messages
      .filter((m) => m.folder === thread)
      .map((m) => m.date);
    expect(dates, thread).toEqual(sorted(dates));
  }
  for (const mail of emails) {
    const fromWren = mail.body.startsWith("From: Wren Castellano");
    expect(mail.folder === "Sent", mail.id).toBe(fromWren);
    expect(["Inbox", "Sent", "Archive", "Junk"]).toContain(mail.folder);
  }
  // Spam reaches Junk, so the folder never holds only one message; Wren
  // never replies from it.
  expect(
    emails.filter((m) => m.folder === "Junk").length,
  ).toBeGreaterThanOrEqual(2);
});
