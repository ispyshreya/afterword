import { create } from "zustand";
import { useGame, ChatMessage } from "../state/store";
import { triggers } from "./triggers";
import { audio } from "../audio/AudioEngine";
import { typingDelay, Pace } from "../../content/chat";

/**
 * Delivers Marcus's lines at typing speed. The store appends lines to the
 * chat log at once (so the story state is never waiting on an animation);
 * this pacer decides how many of them the player has seen, and when the
 * typing indicator shows. It keeps running while the chat window is closed.
 *
 * - "You" lines appear immediately.
 * - Each Marcus line plays its `pace` (default: one typing step of
 *   35 ms per character, 600-3500 ms), then appears.
 * - `holdAfter` keeps the conversation silent: nothing else arrives and no
 *   replies are offered until it ends.
 */
export type ChatPace = {
  /** How many chat log entries have been delivered. */
  shown: number;
  typing: boolean;
  /** Enforced silence: no new lines, no replies. */
  quiet: boolean;
};
export const useChatPace = create<ChatPace>(() => ({
  shown: 0,
  typing: false,
  quiet: false,
}));

/** True when everything has been delivered and the player may answer. */
export const chatIdle = (pace: ChatPace, logLength: number) =>
  pace.shown >= logLength && !pace.typing && !pace.quiet;

/** Told the log index of each line Marcus delivers in play (not on a load). */
const delivered = new Set<(index: number) => void>();
export function onChatDelivered(fn: (index: number) => void) {
  delivered.add(fn);
  return () => {
    delivered.delete(fn);
  };
}

let generation = 0,
  busy = false,
  started = false;
const timers = new Set<ReturnType<typeof setTimeout>>();

function wait(ms: number, gen: number, then: () => void) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    if (gen === generation) then();
  }, ms);
  timers.add(timer);
}

function stepsFor(m: ChatMessage): { typing: boolean; ms: number }[] {
  const pace: Pace[] = m.pace ?? [{ typing: "auto" }];
  return pace.map((p) =>
    "pause" in p
      ? { typing: false, ms: p.pause }
      : {
          typing: true,
          ms: p.typing === "auto" ? typingDelay(m.text) : p.typing,
        },
  );
}

function pump() {
  if (busy) return;
  const log = useGame.getState().chatLog,
    { shown } = useChatPace.getState();
  if (shown >= log.length) return;
  const m = log[shown];
  if (m.who !== "Marcus") {
    if (!m.ghost) audio.sfx("out");
    useChatPace.setState({ shown: shown + 1 });
    pump();
    return;
  }
  busy = true;
  const gen = generation,
    steps = stepsFor(m);
  const next = (i: number) => {
    if (i < steps.length) {
      useChatPace.setState({ typing: steps[i].typing });
      wait(steps[i].ms, gen, () => next(i + 1));
      return;
    }
    if (!m.ghost) audio.sfx("chat");
    useChatPace.setState({
      typing: false,
      shown: useChatPace.getState().shown + 1,
      quiet: !!m.holdAfter,
    });
    if (!m.ghost) delivered.forEach((fn) => fn(shown));
    const done = () => {
      useChatPace.setState({ quiet: false });
      busy = false;
      pump();
    };
    if (m.holdAfter) wait(m.holdAfter, gen, done);
    else done();
  };
  next(0);
}

/** Stop whatever is being typed and show `shown` entries. */
function reset(shown: number) {
  generation++;
  busy = false;
  timers.forEach(clearTimeout);
  timers.clear();
  useChatPace.setState({ shown, typing: false, quiet: false });
  pump();
}

/** Show the whole log at once (after a load, a chapter jump, or skipping timers). */
export const settleChat = () => reset(useGame.getState().chatLog.length);

/** Start pacing (once, from the app shell). Returns a stop function. */
export function startChatPacer() {
  if (started) return () => {};
  started = true;
  const settleWhenRestored = () => settleChat();
  if (useGame.persist?.hasHydrated?.() ?? true) settleChat();
  const offHydrate = useGame.persist?.onFinishHydration?.(settleWhenRestored);
  const offStore = useGame.subscribe((s, prev) => {
    if (s.chatLog === prev.chatLog) return;
    // A shorter log means a different run was loaded.
    if (s.chatLog.length < useChatPace.getState().shown) settleChat();
    else pump();
  });
  const offBus = triggers.subscribe((e) => {
    if (e.type === "chatSettle") settleChat();
    else if (e.type === "chatReset") reset(0);
  });
  return () => {
    started = false;
    offHydrate?.();
    offStore();
    offBus();
    reset(useChatPace.getState().shown);
  };
}
