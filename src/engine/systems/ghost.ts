import { contentById, survivesWipe, wipeExemptIds } from "../../content";
import { acceptedCards, deductions } from "../../content/deductions";
import { desktopPuzzles } from "../../content/chapters";
import { CONTACTS_FILE } from "../../content/recovered";
import { fsView, HOME } from "../../content/filesystem";
import { viewOf } from "../../content/visibility";
import type { ToolState } from "./tools";

/**
 * The ghost cursor (Chapter 6, set piece M1): a second pointer that is not
 * the player's moves on its own across the desktop, renames a file and
 * drags it into the Recycle Bin. It runs once per run, some time after the
 * lockdown. Everything it does can be undone: the Recycle Bin always
 * restores what it threw away (no console tool needed), and the file's
 * Previous versions keep the name it had (content/versions.ts).
 *
 * It never touches anything the story needs: no card of any page, nothing
 * a desktop puzzle or an ending needs, nothing pinned, no mail draft,
 * nothing on the mounted drive. This file only decides what it may do;
 * engine/vfx/GhostCursor.tsx shows it and reports each step to the store.
 */

/** Seconds the camera light stays on once it starts (the watched state). */
export const GHOST_WATCH_SECONDS = 20;
/** The name it gives a file it renames (same ending: the file still opens). */
export const GHOST_NAME = "~contacts.tmp";

export type GhostStep = "rename" | "trash";

/**
 * What it may go for, in order of preference, and what it does to each:
 * the contact list on the Desktop (renamed, then dragged to the bin), else
 * the sticky note beside the icons (dragged to the bin).
 */
export const ghostCandidates: readonly {
  id: string;
  steps: readonly GhostStep[];
}[] = [
  { id: CONTACTS_FILE, steps: ["rename", "trash"] },
  { id: "sticky_note", steps: ["trash"] },
];

/** Its saved record: what it went for, when, and what it has done. */
export type GhostRecord = {
  target: string;
  steps: GhostStep[];
  /** Play second it started. */
  at: number;
  /** In-game time it started (ISO), for the bin and Previous versions. */
  clock: string;
  renamedFrom?: string;
  renamedTo?: string;
  trashed?: boolean;
  /** running: on screen now (or resumes after a load); done; cancelled. */
  state: "running" | "done" | "cancelled";
};

/**
 * Items no page or puzzle can do without (every card, payoff and puzzle
 * file), and what the wipe spares. Evidence of any kind (every card, the
 * notes the endings count, the drafts) is ruled out on its own below.
 */
const storyItems: ReadonlySet<string> = new Set([
  ...deductions.flatMap((d) => d.slots.flatMap((s) => acceptedCards(s))),
  ...desktopPuzzles.flatMap((p) => [
    p.payoff.item,
    ...("opened" in p.met ? [p.met.opened] : []),
  ]),
  ...wipeExemptIds,
]);

export type GhostState = ToolState & {
  evidence: readonly string[];
  mounted: boolean;
  wipeSeconds: number | null;
  restoredFiles?: readonly string[];
  renamed?: Readonly<Record<string, string>>;
  trashed?: readonly string[];
};

/**
 * Is this item one the ghost must never touch? Story items stay required
 * until their own chapter is over (a puzzle item while its chapter runs),
 * pinned items always, and so do drafts, the mounted drive and anything
 * the wipe spares.
 */
export function ghostMayNotTouch(id: string, s: GhostState): boolean {
  const item = contentById[id];
  if (!item) return true;
  if (s.evidence.includes(id) || (item.evidenceId && s.evidence.includes(item.evidenceId)))
    return true;
  if (item.evidenceId) return true;
  if (item.folder === "Drafts" || item.folder === "T:" || item.requires === "mounted")
    return true;
  if (survivesWipe(item, 0)) return true;
  const puzzle = desktopPuzzles.find(
    (p) => p.payoff.item === id || ("opened" in p.met && p.met.opened === id),
  );
  if (puzzle) return puzzle.chapter >= s.chapter;
  return storyItems.has(id);
}

/** Is it on the desktop right now, where the ghost can reach it? */
export function onDesktop(id: string, s: GhostState): boolean {
  if (s.trashed?.includes(id)) return false;
  return fsView(viewOf(s)).files.some(
    (f) => f.id === id && f.parent === `${HOME}\\Desktop`,
  );
}

/** What it goes for now, or null when nothing on the desktop is fair game. */
export function ghostTarget(
  s: GhostState,
): { id: string; steps: GhostStep[] } | null {
  for (const c of ghostCandidates)
    if (!ghostMayNotTouch(c.id, s) && onDesktop(c.id, s))
      return { id: c.id, steps: [...c.steps] };
  return null;
}

/** The next step a running record still has to do. */
export function nextGhostStep(r: GhostRecord): GhostStep | null {
  if (r.state !== "running") return null;
  if (r.steps.includes("rename") && !r.renamedTo) return "rename";
  if (r.steps.includes("trash") && !r.trashed) return "trash";
  return null;
}

/** A saved ghost record, or null when it is missing or unreadable. */
export function savedGhost(v: unknown): GhostRecord | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const r = v as Partial<GhostRecord>;
  if (typeof r.target !== "string" || !contentById[r.target]) return null;
  if (r.state !== "running" && r.state !== "done" && r.state !== "cancelled")
    return null;
  const steps = Array.isArray(r.steps)
    ? r.steps.filter((x): x is GhostStep => x === "rename" || x === "trash")
    : [];
  return {
    target: r.target,
    steps,
    at: typeof r.at === "number" && Number.isFinite(r.at) ? r.at : 0,
    clock: typeof r.clock === "string" ? r.clock : "",
    state: r.state,
    ...(typeof r.renamedFrom === "string" ? { renamedFrom: r.renamedFrom } : {}),
    ...(typeof r.renamedTo === "string" ? { renamedTo: r.renamedTo } : {}),
    ...(r.trashed === true ? { trashed: true } : {}),
  };
}
