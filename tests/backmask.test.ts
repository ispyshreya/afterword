// The Chapter 3 flipped-memo puzzle (content/recovered.ts, chapters/ch3.ts,
// engine/procedural/backmask.ts): the generated sound is only speech
// reversed at half speed, the setting reveals the words, reversed playback
// never counts as reaching a point in a recording, and older saves get the
// memo. Ids and mechanics only; no story prose lives in this file.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById, revealedFlag } from "../src/content";
import {
  BACKMASK_FILE,
  BACKMASK_RATE,
  BACKMASK_SECONDS,
  BACKMASK_WORDS,
} from "../src/content/recovered";
import {
  BACKMASK_MODE,
  BACKMASK_SOLVED,
  backmaskPuzzle,
} from "../src/content/chapters/ch3";
import { startReveals } from "../src/content/chapters";
import { playbackMode, PLAYBACK_RATES } from "../src/content/media";
import { chatDeliveries } from "../src/content/pins";
import { newsKey, newsSources } from "../src/content/news";
import { appItems, viewOf } from "../src/content/visibility";
import { fsView } from "../src/content/filesystem";
import {
  attackShare,
  backmaskRecording,
  forPlayback,
  heardAs,
  listen,
  pitchHz,
  SAMPLE_RATE,
  spokenVoice,
} from "../src/engine/procedural/backmask";
import {
  initialData,
  pickData,
  restoredData,
  useGame,
} from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { missingMustDo } from "../src/engine/state/progression";
import Waveline from "../src/apps/Waveline/Waveline";
import { hearBackmask } from "./desktop-puzzles";

const state = () => useGame.getState();
function startAt(chapter: number) {
  useGame.setState({
    ...chapterStartState(chapter, initialData()),
    run: "main",
    started: true,
  });
}
beforeEach(() => useGame.setState({ ...initialData() }));

describe("the sound is made in code and is only speech one way", () => {
  const recording = backmaskRecording(BACKMASK_SECONDS);

  test("the file lasts as long as its record says, and is levelled", () => {
    expect(recording.length).toBe(BACKMASK_SECONDS * SAMPLE_RATE);
    const peak = recording.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(peak).toBeGreaterThan(0.3);
    expect(peak).toBeLessThanOrEqual(0.5 + 1e-6);
    expect(contentById[BACKMASK_FILE].duration).toBe(BACKMASK_SECONDS);
    expect(contentById[BACKMASK_WORDS].duration).toBe(
      BACKMASK_SECONDS / BACKMASK_RATE,
    );
  });

  test("it is the same every time (no clock, no shared random state)", () => {
    const a = spokenVoice(3, 24000),
      b = spokenVoice(3, 24000);
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  test("Reverse plays it back to front", () => {
    const r = forPlayback(recording, true);
    expect(r[0]).toBe(recording[recording.length - 1]);
    expect(r[r.length - 1]).toBe(recording[0]);
    expect(forPlayback(recording, false)).toBe(recording);
  });

  test("spoken syllables start sharply; the file as recorded swells instead", () => {
    const voice = spokenVoice(8, 24000);
    expect(attackShare(voice, 24000)).toBeLessThan(0.3);
    expect(attackShare(recording, SAMPLE_RATE)).toBeGreaterThan(0.6);
  });

  test("half speed brings the pitch down an octave to a speaking voice", () => {
    const full = pitchHz(recording, SAMPLE_RATE),
      half = pitchHz(recording, SAMPLE_RATE * 0.5);
    expect(full).toBeGreaterThan(260);
    expect(half).toBeGreaterThan(80);
    expect(half).toBeLessThan(260);
    expect(full / half).toBeCloseTo(2, 0);
  });

  test("only reversed at half speed is speech; the controls agree with listening", () => {
    const heard: string[] = [];
    for (const reverse of [false, true])
      for (const rate of PLAYBACK_RATES) {
        const h = listen(recording, reverse, rate);
        expect(heardAs(reverse, rate), `${reverse} ${rate}`).toBe(h);
        if (h === "speech") heard.push(playbackMode(reverse, rate));
      }
    expect(heard).toEqual([BACKMASK_MODE]);
    expect(BACKMASK_MODE).toBe(playbackMode(true, 0.5));
  });
});

describe("the memo turns up in Chapter 3 and the setting reveals the words", () => {
  test("listed in Waveline from the start of Chapter 3 only, with a new-item mark", () => {
    startAt(2);
    expect(appItems("Waveline", viewOf(state())).map((i) => i.id)).not.toContain(
      BACKMASK_FILE,
    );
    startAt(3);
    const ids = appItems("Waveline", viewOf(state())).map((i) => i.id);
    expect(ids).toContain(BACKMASK_FILE);
    // The words are never a separate entry, in Waveline or My Files.
    expect(ids).not.toContain(BACKMASK_WORDS);
    expect(newsSources(state())).toContain(newsKey("Waveline", BACKMASK_FILE));
    expect(startReveals(3)).toEqual([BACKMASK_FILE]);
  });

  test("the words are never listed as a file of their own", () => {
    startAt(4);
    expect(state().flags).toContain(BACKMASK_SOLVED);
    const view = viewOf(state());
    expect(appItems("Waveline", view).map((i) => i.id)).not.toContain(
      BACKMASK_WORDS,
    );
    expect(fsView(view).files.map((f) => f.contentRef)).not.toContain(
      BACKMASK_WORDS,
    );
    expect(fsView(view).files.map((f) => f.contentRef)).toContain(
      BACKMASK_FILE,
    );
  });

  test("every other setting leaves it unsolved; reversed at half speed solves it", () => {
    startAt(3);
    state().openEvidence(BACKMASK_FILE);
    for (const mode of [
      playbackMode(false, 1),
      playbackMode(true, 1),
      playbackMode(false, 0.5),
    ]) {
      state().setPlayback(BACKMASK_FILE, mode);
      expect(state().flags, mode).not.toContain(BACKMASK_SOLVED);
    }
    // The right setting on another recording does nothing.
    state().setPlayback("episode1", BACKMASK_MODE);
    expect(state().flags).not.toContain(BACKMASK_SOLVED);
    expect(missingMustDo(state()).map((m) => m.id)).toContain("ch3.backmask");
    state().setPlayback(BACKMASK_FILE, BACKMASK_MODE);
    expect(state().flags).toContain(BACKMASK_SOLVED);
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      "ch3.backmask",
    );
  });

  test("the transcript shows the words only once the right setting is used", () => {
    startAt(3);
    const escaped = (t: string) => t.replace(/'/g, "&#x27;");
    const words = escaped(contentById[BACKMASK_WORDS].body.split("\n")[1]);
    const guess = escaped(contentById[BACKMASK_FILE].body.split("\n")[1]);
    const render = () => {
      Object.assign(useGame.getInitialState(), useGame.getState());
      return renderToStaticMarkup(
        createElement(Waveline, { fileId: BACKMASK_FILE }),
      );
    };
    let html = render();
    expect(html).toContain(guess);
    expect(html).not.toContain(words);
    expect(html).toContain('aria-pressed="false"');
    hearBackmask();
    // Once understood, the memo opens the way it is understood.
    html = render();
    expect(html).toContain(words);
    expect(html).not.toContain(guess);
  });

  test("the puzzle's payoff is the words, for a page of its chapter", () => {
    expect(backmaskPuzzle.payoff).toEqual({ item: BACKMASK_WORDS, feeds: "D3.1" });
    expect(backmaskPuzzle.solved).toEqual({
      flag: revealedFlag(BACKMASK_WORDS),
    });
  });
});

describe("reversed playback never reaches a point in a recording", () => {
  test("a supervisor line waiting for a recording's end ignores reversed play", () => {
    const d = chatDeliveries.find((x) => x.playback)!;
    startAt(d.fromChapter);
    const before = state().chatLog.length,
      pending = state().pendingChats.length;
    state().playback(d.playback!.file, d.playback!.at + 1, playbackMode(true, 1));
    state().playback(d.playback!.file, d.playback!.at + 1, playbackMode(true, 0.5));
    expect(state().chatLog.length).toBe(before);
    expect(state().pendingChats.length).toBe(pending);
    // Forward at half speed still counts: it is the same point in the file.
    state().playback(d.playback!.file, d.playback!.at + 1, playbackMode(false, 0.5));
    expect(
      state().chatLog.length + state().pendingChats.length,
    ).toBeGreaterThan(before + pending);
  });
});

describe("saves from before the memo existed", () => {
  /** A save as it was written before: no memo flag, no mark. */
  function olderSave(chapter: number) {
    startAt(chapter);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    saved.flags = saved.flags.filter(
      (f: string) =>
        f !== revealedFlag(BACKMASK_FILE) && f !== BACKMASK_SOLVED,
    );
    saved.fresh = [];
    return saved;
  }

  test("a save inside Chapter 3 gets the memo, marked new, and can finish the chapter", () => {
    const data = restoredData(olderSave(3));
    expect(data.flags).toContain(revealedFlag(BACKMASK_FILE));
    expect(data.fresh).toContain(newsKey("Waveline", BACKMASK_FILE));
    useGame.setState({ ...data, started: true });
    expect(appItems("Waveline", viewOf(state())).map((i) => i.id)).toContain(
      BACKMASK_FILE,
    );
    expect(missingMustDo(state()).map((m) => m.id)).toContain("ch3.backmask");
    hearBackmask();
    expect(missingMustDo(state()).map((m) => m.id)).not.toContain(
      "ch3.backmask",
    );
  });

  test("a later save gets the memo quietly; an earlier one does not", () => {
    const later = restoredData(olderSave(5));
    expect(later.flags).toContain(revealedFlag(BACKMASK_FILE));
    expect(later.fresh).not.toContain(newsKey("Waveline", BACKMASK_FILE));
    const earlier = restoredData(olderSave(2));
    expect(earlier.flags).not.toContain(revealedFlag(BACKMASK_FILE));
  });

  test("a save that already has it is left as it was", () => {
    startAt(3);
    const saved = JSON.parse(JSON.stringify(pickData(state())));
    const data = restoredData(saved);
    expect(data.flags).toEqual(saved.flags);
  });
});
