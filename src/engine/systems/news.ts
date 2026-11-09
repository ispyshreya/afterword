import { useGame, GameData } from "../state/store";
import { triggers } from "./triggers";
import {
  newsKey,
  newsSources,
  nextFresh,
  NewsKey,
  placeHasNews,
} from "../../content/news";

/**
 * Keeps the "new" marks (content/news.ts) in step with what the player can
 * see. Whenever the view changes in play (a new chapter, a tool, a flag, a
 * mounted drive, a restored file), everything that appeared is marked.
 *
 * A load, a new assignment or a chapter start is not "something appearing":
 * after one of those the view is taken as it is, with the marks the save
 * already carried.
 */

/** The fields that decide what can appear. The clock tick changes none of them. */
const VIEW_FIELDS = [
  "chapter",
  "flags",
  "toolsUnlocked",
  "deductionsSolved",
  "mounted",
  "restoredFiles",
  "lockdownAt",
] as const satisfies readonly (keyof GameData)[];

/**
 * The app the player is looking at (the window in front). Something that
 * arrives in it while it is in front does not dot its icon: the player is
 * already there. Items inside still get their own marks.
 */
let lookingAt: () => string | null = () => null;
export function setLookingAt(fn: () => string | null) {
  lookingAt = fn;
  return () => {
    lookingAt = () => null;
  };
}

let started = false,
  before: NewsKey[] | null = null,
  rebase = true,
  queued = false;

/** Compare the view now with the last one and update the marks. */
export function syncNews() {
  queued = false;
  // The saved run is still being restored at launch: what changes now is
  // the restore, not something appearing. The view is taken once it is done.
  if (!(useGame.persist?.hasHydrated?.() ?? true)) {
    rebase = true;
    return;
  }
  const s = useGame.getState();
  const now = newsSources(s);
  if (rebase || !before) {
    rebase = false;
    before = now;
    // Marks for things that are gone (a save from another run) go too.
    const present = new Set(now);
    const kept = s.fresh.filter((k) => present.has(k));
    if (kept.length !== s.fresh.length) s.setFresh(kept);
    return;
  }
  const next = nextFresh(s.fresh, before, now);
  before = now;
  if (next.length !== s.fresh.length || next.some((k, i) => k !== s.fresh[i]))
    s.setFresh(next, lookingAt() ?? undefined);
}

/** Take the current view as it is: nothing in it is new. */
export function rebaseNews() {
  rebase = true;
  queue();
}

function queue() {
  if (queued) return;
  queued = true;
  // After the action that changed the view has finished: a load emits its
  // settle event right after it replaces the state.
  queueMicrotask(syncNews);
}

/** Start following the store (once, from the app shell). */
export function startNews() {
  if (started) return () => {};
  started = true;
  rebase = true;
  before = null;
  queue();
  const offStore = useGame.subscribe((s, prev) => {
    if (VIEW_FIELDS.some((k) => s[k] !== prev[k])) queue();
  });
  const offBus = triggers.subscribe((e) => {
    if (e.type === "chatSettle" || e.type === "chatReset") rebaseNews();
  });
  const offHydrate = useGame.persist?.onFinishHydration?.(() => rebaseNews());
  return () => {
    started = false;
    offStore();
    offBus();
    offHydrate?.();
  };
}

/** Is this thing marked new? */
export const useIsNew = (place: string, id: string) =>
  useGame((s) => s.fresh.includes(newsKey(place, id)));
/** Does this app (or the console, or the desktop) hold anything new? */
export const useHasNews = (place: string) =>
  useGame((s) => placeHasNews(s.fresh, place));
