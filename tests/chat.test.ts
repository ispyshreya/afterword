import { SILENT_TYPING_MS, TITLE_DONE_MS } from "../src/content/setpieces";
// Supervisor chat scripts, replies and delivery pacing (AW-022).
// Beats are looked up by id; no story prose in this file.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  availableChoices,
  beatById,
  beats,
  chatScripts,
  endingChat,
  Line,
  typingDelay,
} from "../src/content/chat";
import { storyRules } from "../src/content/chapters";
import {
  chatDeliveries,
  chatPinId,
  replyQuestionOpen,
} from "../src/content/pins";
import { initialData, useGame } from "../src/engine/state/store";
import {
  chatIdle,
  startChatPacer,
  useChatPace,
} from "../src/engine/systems/chatPacer";

const state = () => useGame.getState();
beforeEach(() => {
  useGame.setState({ ...initialData(), started: true });
});
const rule = (id: string) => storyRules.find((r) => r.id === id)!;
const fireRule = (id: string) => {
  const r = rule(id);
  const ids = r.when.id;
  state().fire({
    type: r.when.event,
    id: Array.isArray(ids) ? ids[0] : ids,
    value: r.when.value,
  });
};
const last = () => state().chatLog.at(-1)!;

/**
 * Every supervisor beat BUILD_SPEC section 9 and the handoff's chat items
 * call for, by chapter. Each must exist and be started by a rule (or be the
 * opening line, a standing question, or part of an ending).
 */
const required: Record<number, string[]> = {
  0: ["ch0.greeting", "ch0.notebook", "ch0.smalltalk", "ch0.nudge"],
  1: [
    "ch1.greeting",
    "ch1.recovery",
    "ch1.deletions",
    "ch1.nudge",
    "ch1.queueClear",
  ],
  2: [
    "ch2.greeting",
    "ch2.metadata",
    "ch2.devan",
    "ch2.nudge",
    "ch2.queueClear",
  ],
  3: [
    "ch3.greeting",
    "ch3.unlockReact",
    "ch3.firstCrack",
    "ch3.nudge",
    "ch3.queueClear",
  ],
  4: ["ch4.greeting", "ch4.flagAudio", "ch4.nudge", "ch4.queueClear"],
  5: ["ch5.greeting", "ch5.forwarded", "ch5.queueClear"],
  6: ["ch6.quiet", "ch6.lockdown", "ch6.silence", "ch6.queueClear"],
  7: ["ch7.greeting", "ch7.wipe"],
};

describe("every scripted beat exists", () => {
  for (const [chapter, ids] of Object.entries(required))
    test(`chapter ${chapter}`, () => {
      for (const id of ids) {
        expect(beatById[id], id).toBeTruthy();
        expect(chatScripts[Number(chapter)]).toContain(beatById[id]);
        const started =
          id === "ch0.greeting" ||
          !!beatById[id].offer ||
          storyRules.some((r) =>
            r.do.some((a) => "chat" in a && a.chat === id),
          );
        expect(started, id).toBe(true);
      }
    });

  test("evidence lines from the supervisor are all deliverable", () => {
    for (const d of chatDeliveries) {
      const viaChoice = beats.some((b) =>
        (b.choices ?? []).some((c) =>
          (c.reply ?? []).some(
            (l: Line) =>
              typeof l === "object" &&
              "evidence" in l &&
              l.evidence === d.evidenceId,
          ),
        ),
      );
      const viaRule = storyRules.some((r) =>
        r.do.some((a) => "sayEvidence" in a && a.sayEvidence === d.evidenceId),
      );
      // Said inside a beat that a rule starts.
      const viaBeat =
        !!d.inBeat &&
        beatById[d.inBeat].lines.some(
          (l: Line) =>
            typeof l === "object" &&
            "evidence" in l &&
            l.evidence === d.evidenceId,
        ) &&
        storyRules.some((r) =>
          r.do.some((a) => "chat" in a && a.chat === d.inBeat),
        );
      expect(viaChoice || viaRule || viaBeat, "delivery").toBe(true);
    }
  });

  test("the endings' chat moments", () => {
    expect(endingChat.finaleTypingMs).toBeGreaterThan(0);
    expect(endingChat.lastWord.length).toBeGreaterThan(0);
  });
});

describe("replies", () => {
  test("every conversation offers two or three replies that set flags", () => {
    for (const beat of beats.filter((b) => b.choices?.length)) {
      expect(beat.choices!.length, beat.id).toBeGreaterThanOrEqual(2);
      expect(beat.choices!.length, beat.id).toBeLessThanOrEqual(3);
      const ids = beat.choices!.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const c of beat.choices!)
        expect(c.flags.length, `${beat.id}.${c.id}`).toBeGreaterThan(0);
    }
  });

  test("every chapter has at least one conversation with replies", () => {
    for (const script of chatScripts)
      expect(script.some((b) => b.choices?.length)).toBe(true);
  });

  test("a scripted beat closes after one answer; it cannot be repeated", () => {
    useGame.setState({ chapter: 3 });
    fireRule("ch3.firstCrack");
    const options = () =>
      availableChoices(state()).filter((o) => o.beat.id === "ch3.firstCrack");
    expect(options()).toHaveLength(2);
    expect(state().choose("ch3.firstCrack", "okCool")).toBe(true);
    expect(options()).toHaveLength(0);
    expect(state().choose("ch3.firstCrack", "okCool")).toBe(false);
    expect(state().choose("ch3.firstCrack", "installDate")).toBe(false);
  });

  test("standing questions can each be asked once", () => {
    const asked = () =>
      availableChoices(state()).filter((o) => o.beat.id === "ch0.smalltalk");
    const n = asked().length;
    expect(n).toBe(3);
    const first = asked()[0].choice.id;
    expect(state().choose("ch0.smalltalk", first)).toBe(true);
    expect(asked()).toHaveLength(n - 1);
    expect(state().choose("ch0.smalltalk", first)).toBe(false);
    const youLines = state().chatLog.filter((m) => m.who === "You");
    expect(youLines).toHaveLength(1);
  });

  test("the standing question without a time limit is offered until the last chapter", () => {
    const open = beatById["ch0.smalltalk"].choices!.find((c) => !c.offer)!;
    expect(open).toBeTruthy();
    for (let c = 0; c <= 7; c++) {
      useGame.setState({ ...initialData(), started: true, chapter: c });
      const offered = availableChoices(state()).some((o) => o.choice === open);
      expect(offered, `chapter ${c}`).toBe(replyQuestionOpen(c));
    }
  });

  test("no small-talk answer is a card any more: required lines come unasked", () => {
    for (const c of beatById["ch0.smalltalk"].choices!)
      expect(
        (c.reply ?? []).some((l) => typeof l === "object" && "evidence" in l),
        c.id,
      ).toBe(false);
  });

  test("replies set their flags and send their answers", () => {
    useGame.setState({ chapter: 4 });
    fireRule("ch4.reveal");
    const beat = beatById["ch4.flagAudio"];
    const [agree, decline] = beat.choices!;
    expect(state().choose(beat.id, decline.id)).toBe(true);
    for (const f of decline.flags) expect(state().flags).toContain(f);
    for (const f of agree.flags) expect(state().flags).not.toContain(f);
    // The answer arrives after a silence, not straight away.
    expect(last().pace?.[0]).toEqual({ pause: 3000 });

    useGame.setState({ ...initialData(), started: true, chapter: 4 });
    fireRule("ch4.reveal");
    state().choose(beat.id, agree.id);
    for (const f of agree.flags) expect(state().flags).toContain(f);
  });

  test("a long typing indicator, a stop, a restart, then two minutes of silence", () => {
    useGame.setState({ chapter: 3 });
    fireRule("ch3.firstCrack");
    state().choose("ch3.firstCrack", "installDate");
    const reply = last();
    expect(reply.pace).toEqual([
      { typing: 9000 },
      { pause: 2500 },
      { typing: "auto" },
    ]);
    expect(reply.holdAfter).toBe(120000);
  });

  test("a typing indicator that never sends anything", () => {
    useGame.setState({ chapter: 6 });
    fireRule("ch6.reveal");
    const ghost = last();
    expect(ghost.ghost).toBe(true);
    // It waits for the title bar to finish changing (set piece 5), then
    // the typing indicator stays for six seconds.
    expect(ghost.pace).toEqual([
      { pause: TITLE_DONE_MS },
      { typing: SILENT_TYPING_MS },
    ]);
    expect(SILENT_TYPING_MS).toBe(6000);
    expect(state().pin(chatPinId(state().chatLog.length - 1))).toBe(false);
  });
});

describe("typing delay", () => {
  test("35 ms per character between 600 and 3500 ms", () => {
    expect(typingDelay("hi")).toBe(600);
    expect(typingDelay("x".repeat(40))).toBe(1400);
    expect(typingDelay("x".repeat(400))).toBe(3500);
  });
});

describe("delivery pacing", () => {
  let stop: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    stop = startChatPacer();
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });
  const pace = () => useChatPace.getState();

  test("lines appear one by one after the typing indicator", () => {
    state().newGame();
    const log = state().chatLog;
    expect(log.length).toBeGreaterThanOrEqual(2);
    expect(pace().shown).toBe(0);
    expect(pace().typing).toBe(true);
    vi.advanceTimersByTime(typingDelay(log[0].text) - 1);
    expect(pace().shown).toBe(0);
    vi.advanceTimersByTime(1);
    expect(pace().shown).toBe(1);
    vi.advanceTimersByTime(typingDelay(log[1].text));
    expect(pace().shown).toBe(2);
    expect(chatIdle(pace(), state().chatLog.length)).toBe(true);
  });

  test("the player's own lines appear at once", () => {
    state().newGame();
    vi.advanceTimersByTime(10000);
    const shown = pace().shown;
    state().chat("hello", "You");
    expect(pace().shown).toBe(shown + 1);
  });

  test("enforced silence holds back replies and later lines", () => {
    state().newGame();
    vi.advanceTimersByTime(10000);
    useGame.setState({ chapter: 3 });
    fireRule("ch3.firstCrack");
    vi.advanceTimersByTime(4000);
    state().choose("ch3.firstCrack", "installDate");
    vi.advanceTimersByTime(9000 + 2500 + 3500);
    expect(pace().shown).toBe(state().chatLog.length);
    expect(pace().quiet).toBe(true);
    state().chat("later line");
    vi.advanceTimersByTime(60000);
    expect(pace().shown).toBe(state().chatLog.length - 1);
    expect(chatIdle(pace(), state().chatLog.length)).toBe(false);
    vi.advanceTimersByTime(60000 + 3500);
    expect(pace().quiet).toBe(false);
    expect(pace().shown).toBe(state().chatLog.length);
  });

  test("loading a run shows its history without replaying it", () => {
    state().newGame();
    const saved = {
      state: { ...state(), chatLog: [...state().chatLog, ...state().chatLog] },
    };
    state().load(saved);
    expect(pace().shown).toBe(state().chatLog.length);
    expect(pace().typing).toBe(false);
  });
});
