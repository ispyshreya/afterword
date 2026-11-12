// Chat replies never expire: the current beat's replies (at most three) sit
// in a strip under the log, every other unanswered reply in the Earlier
// questions drawer, grouped by chapter. Ids and mechanics only; no story
// prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ASK_ANY_TIME,
  availableChoices,
  beatById,
  beatChapter,
  beatReminder,
  beats,
  replyLayout,
  STRIP_MAX,
} from "../src/content/chat";
import { decodeSave } from "../src/engine/state/saves";
import { initialData, pickData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import Chat from "../src/apps/Chat/Chat";

const state = () => useGame.getState();
beforeEach(() => useGame.setState({ ...initialData(), started: true }));

/** Scripted beats with replies (standing questions excluded), in script order. */
const scripted = beats.filter((b) => b.choices?.length && !b.offer);

/** Every reply is in the strip or the drawer, exactly once. */
function placed() {
  const l = replyLayout(state());
  const keys = [
    ...(l.strip?.options ?? []),
    ...l.earlier.flatMap((g) => g.questions.flatMap((q) => q.options)),
  ].map((o) => `${o.beat.id}.${o.choice.id}`);
  return { layout: l, keys };
}
function expectAllReachable() {
  const { layout, keys } = placed();
  const all = availableChoices(state()).map(
    (o) => `${o.beat.id}.${o.choice.id}`,
  );
  expect(new Set(keys).size).toBe(keys.length);
  expect([...keys].sort()).toEqual([...all].sort());
  expect(layout.strip?.options.length ?? 0).toBeLessThanOrEqual(STRIP_MAX);
  return layout;
}

describe("the reply strip and the Earlier questions drawer", () => {
  test("with every beat of the game opened and unanswered, at any chapter", () => {
    for (let chapter = 0; chapter <= 7; chapter++) {
      useGame.setState({
        ...initialData(),
        started: true,
        chapter,
        openBeats: scripted.map((b) => b.id),
      });
      const layout = expectAllReachable();
      // Nothing expires: every scripted beat still offers all its replies.
      for (const b of scripted)
        expect(
          availableChoices(state()).filter((o) => o.beat.id === b.id),
          `${b.id} at chapter ${chapter}`,
        ).toHaveLength(b.choices!.length);
      // The strip is only ever this chapter's beat.
      if (layout.strip) expect(beatChapter[layout.strip.beat.id]).toBe(chapter);
      // Grouped by chapter, newest chapter first.
      const order = layout.earlier.map((g) => g.chapter);
      expect(order).toEqual([...order].sort((a, b) => b - a));
      for (const g of layout.earlier)
        for (const q of g.questions)
          expect(beatChapter[q.beat.id]).toBe(g.chapter);
    }
  });

  test("the strip holds the newest beat of this chapter, the drawer the rest", () => {
    useGame.setState({ chapter: 2 });
    state().say("ch1.greeting");
    state().say("ch2.greeting");
    state().say("ch2.metadata");
    const l = expectAllReachable();
    expect(l.strip?.beat.id).toBe("ch2.metadata");
    const drawer = l.earlier.flatMap((g) => g.questions.map((q) => q.beat.id));
    expect(drawer).toEqual(
      expect.arrayContaining(["ch2.greeting", "ch1.greeting", "ch0.smalltalk"]),
    );
    expect(drawer).not.toContain("ch2.metadata");
    // Answering the current beat: the strip empties, nothing else moves up.
    expect(state().choose("ch2.metadata", beatById["ch2.metadata"].choices![0].id)).toBe(true);
    expect(replyLayout(state()).strip).toBeNull();
    expectAllReachable();
  });

  test("any drawer reply can be sent at any time, with its normal effects", () => {
    useGame.setState({ chapter: 6 });
    state().say("ch1.deletions");
    const choice = beatById["ch1.deletions"].choices![1];
    expect(
      replyLayout(state()).earlier.some((g) =>
        g.questions.some((q) => q.beat.id === "ch1.deletions"),
      ),
    ).toBe(true);
    const before = state().chatLog.length;
    expect(state().choose("ch1.deletions", choice.id)).toBe(true);
    for (const f of choice.flags) expect(state().flags).toContain(f);
    expect(state().chatLog.length).toBeGreaterThan(before);
    // Answered once: gone from the drawer, cannot be sent again.
    expect(state().choose("ch1.deletions", choice.id)).toBe(false);
    expectAllReachable();
  });

  test("a beat past its window leaves the strip for the drawer, never disappears", () => {
    const closing = scripted.find((b) => b.closes && "chapter" in b.closes)!;
    const c = beatChapter[closing.id];
    useGame.setState({ chapter: c });
    state().say(closing.id);
    expect(replyLayout(state()).strip?.beat.id).toBe(closing.id);
    useGame.setState({ chapter: (closing.closes as { chapter: number }).chapter });
    const l = expectAllReachable();
    expect(l.strip?.beat.id).not.toBe(closing.id);
    expect(
      l.earlier.flatMap((g) => g.questions).some((q) => q.beat.id === closing.id),
    ).toBe(true);
  });

  test("Chapter Select puts every earlier unanswered reply in the drawer", () => {
    for (let chapter = 1; chapter <= 7; chapter++) {
      useGame.setState({
        ...chapterStartState(chapter, initialData()),
        started: true,
      });
      const l = expectAllReachable();
      if (l.strip) expect(beatChapter[l.strip.beat.id]).toBe(chapter);
      for (const id of state().openBeats)
        if (beatChapter[id] < chapter && !state().chatChoices.some((k) => k.startsWith(id + ".")))
          expect(
            l.earlier.some((g) => g.questions.some((q) => q.beat.id === id)),
            `${id} at chapter ${chapter}`,
          ).toBe(true);
    }
  });

  test("an older save loads with its unanswered replies in the drawer", () => {
    const data = {
      ...pickData({ ...chapterStartState(5, initialData()), started: true }),
      openBeats: scripted.filter((b) => beatChapter[b.id] <= 5).map((b) => b.id),
      chatChoices: [],
    };
    const decoded = decodeSave(JSON.stringify({ state: data, version: 1 }));
    expect(decoded).not.toBeNull();
    useGame.setState({
      ...initialData(),
      ...(decoded as unknown as ReturnType<typeof initialData>),
      started: true,
    });
    const l = expectAllReachable();
    expect(l.earlierCount).toBeGreaterThan(STRIP_MAX);
  });

  test("every drawer question has a one-line reminder of what he asked", () => {
    for (const b of beats.filter((x) => x.choices?.length)) {
      const r = beatReminder(b);
      expect(r.length, b.id).toBeGreaterThan(5);
      expect(r.length, b.id).toBeLessThanOrEqual(91);
      expect(r, b.id).not.toMatch(/\{\w+\}|\n/);
      if (b.offer) expect(r).toBe(ASK_ANY_TIME);
    }
  });
});

describe("the chat window", () => {
  const render = () => {
    Object.assign(useGame.getInitialState(), useGame.getState());
    return renderToStaticMarkup(createElement(Chat));
  };

  test("the drawer is a labelled, collapsed toggle with its count", () => {
    useGame.setState({ chapter: 3, openBeats: scripted.map((b) => b.id) });
    const html = render();
    const n = replyLayout(state()).earlierCount;
    expect(html).toMatch(
      new RegExp(
        `<button class="chat-earlier-toggle" aria-expanded="false" aria-controls="chat-earlier-list"><span>Earlier questions \\(${n}\\)</span>`,
      ),
    );
    // Never more than three reply buttons outside the drawer.
    const strip = html.split('class="chat-replies"')[1] ?? "";
    expect((strip.match(/<button/g) ?? []).length).toBeLessThanOrEqual(STRIP_MAX);
  });

  test("with nothing unanswered there is no drawer", () => {
    useGame.setState({ chapter: 7, openBeats: [] });
    for (const o of availableChoices(state()))
      state().choose(o.beat.id, o.choice.id);
    expect(availableChoices(state())).toHaveLength(0);
    expect(render()).not.toContain("chat-earlier");
  });
});

describe("standing questions never expire", () => {
  const standing = beats.filter((b) => b.offer && b.choices?.length);

  test("every standing question offered in any chapter stays reachable via the drawer in every later chapter", () => {
    expect(standing.length).toBeGreaterThan(0);
    for (let offeredAt = 0; offeredAt <= 7; offeredAt++) {
      for (let chapter = offeredAt; chapter <= 7; chapter++) {
        useGame.setState({ ...initialData(), started: true, chapter });
        const offered = availableChoices(state()).map(
          (o) => `${o.beat.id}.${o.choice.id}`,
        );
        const drawer = replyLayout(state()).earlier.flatMap((g) =>
          g.questions.flatMap((q) =>
            q.options.map((o) => `${o.beat.id}.${o.choice.id}`),
          ),
        );
        for (const b of standing)
          for (const c of b.choices!) {
            const key = `${b.id}.${c.id}`;
            expect(offered, `${key} at chapter ${chapter}`).toContain(key);
            expect(drawer, `${key} at chapter ${chapter}`).toContain(key);
          }
        expectAllReachable();
      }
    }
  });

  test("a late answer is sent as written, and the strip never shows more than three", () => {
    useGame.setState({ chapter: 7 });
    for (const b of scripted) state().say(b.id);
    const layout = expectAllReachable();
    expect(layout.strip?.options.length ?? 0).toBeLessThanOrEqual(STRIP_MAX);
    const beat = standing[0];
    const choice = beat.choices![0];
    expect(state().choose(beat.id, choice.id)).toBe(true);
    for (const f of choice.flags) expect(state().flags).toContain(f);
    expect(
      availableChoices(state()).some((o) => o.choice === choice),
    ).toBe(false);
  });
});
