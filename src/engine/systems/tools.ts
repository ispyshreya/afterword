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
