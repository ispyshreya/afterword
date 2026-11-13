import {
  toolUnlocks,
  toolRequirements,
  toolGrantedOnlyWhenReady,
  lockdownOrder,
} from "../../content/chapters";
import { meets, RuleState } from "../../content/rules";

/**
 * Console tool availability. The store, the visibility rules and the
 * reachability test all use these two functions, so "which tools can the
 * player use right now" has exactly one answer. Which tool needs what is
 * chapter data (content/chapters/index.ts).
 */
export type ToolState = {
  chapter: number;
  flags: readonly string[];
  toolsUnlocked: readonly string[];
  deductionsSolved: readonly string[];
  lockdownAt: number | null;
  playtimeSeconds: number;
};

/** Seconds between one tool locking and the next once lockdown starts. */
export const LOCKDOWN_STEP_SECONDS = 90;

/** Tool requirements only read chapter, flags and solved deductions. */
function requirementState(
  chapter: number,
  flags: readonly string[],
  deductionsSolved: readonly string[],
): RuleState {
  return {
    chapter,
    flags,
    deductionsSolved,
    evidence: [],
    openedFiles: {},
    chatLog: [],
    chatChoices: [],
    closedAccounts: [],
    tags: {},
    mounted: false,
    mountSeconds: 0,
    lockdownAt: null,
    objectivesDone: [],
    extraObjectives: [],
    photosTagged: [],
  };
}

/** Tools granted on reaching a chapter, given the deductions solved so far. */
export function toolsForChapter(
  chapter: number,
  deductionsSolved: readonly string[],
): string[] {
  const s = requirementState(chapter, [], deductionsSolved);
  return Object.keys(toolUnlocks).filter(
    (t) =>
      toolUnlocks[t] <= chapter &&
      (!toolGrantedOnlyWhenReady.includes(t) || meets(toolRequirements[t], s)),
  );
}

export function isToolAvailable(tool: string, s: ToolState): boolean {
  if (!s.toolsUnlocked.includes(tool)) return false;
  if (
    !meets(
      toolRequirements[tool],
      requirementState(s.chapter, s.flags, s.deductionsSolved),
    )
  )
    return false;
  const order = lockdownOrder.indexOf(tool);
  return (
    s.lockdownAt === null ||
    order < 0 ||
    s.playtimeSeconds - s.lockdownAt < (order + 1) * LOCKDOWN_STEP_SECONDS
  );
}

/** Tools the lockdown takes away exactly at this play second. */
export function toolsLockingAt(
  lockdownAt: number | null,
  playtimeSeconds: number,
): string[] {
  if (lockdownAt === null) return [];
  const elapsed = playtimeSeconds - lockdownAt;
  return lockdownOrder.filter(
    (_, order) => elapsed === (order + 1) * LOCKDOWN_STEP_SECONDS,
  );
}

/** Unlocked tools the lockdown has already taken away. */
export function lockedByLockdown(tool: string, s: ToolState) {
  return (
    s.lockdownAt !== null &&
    lockdownOrder.includes(tool) &&
    s.toolsUnlocked.includes(tool) &&
    !isToolAvailable(tool, s)
  );
}

/**
 * Tools whose locking moment falls after `from` and no later than `to`
 * seconds into the lockdown (a hurried lockdown jumps over several seconds
 * at once; engine/state/store.ts).
 */
export function toolsLockingWithin(from: number, to: number): string[] {
  return lockdownOrder.filter((_, order) => {
    const at = (order + 1) * LOCKDOWN_STEP_SECONDS;
    return at > from && at <= to;
  });
}

/** Seconds into the lockdown when its last tool locks. */
export const LOCKDOWN_DONE_SECONDS = lockdownOrder.length * LOCKDOWN_STEP_SECONDS;
