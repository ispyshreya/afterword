import { toolUnlocks, lockdownOrder } from "../../content/chapters";

/**
 * Console tool availability. The store, the visibility rules and the
 * reachability test all use these two functions, so "which tools can the
 * player use right now" has exactly one answer.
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

/** Tools granted on reaching a chapter, given the deductions solved so far. */
export function toolsForChapter(
  chapter: number,
  deductionsSolved: readonly string[],
): string[] {
  return Object.keys(toolUnlocks).filter(
    (t) =>
      toolUnlocks[t] <= chapter &&
      (t !== "Decryptor" || deductionsSolved.includes("D5.1")),
  );
}

export function isToolAvailable(tool: string, s: ToolState): boolean {
  if (!s.toolsUnlocked.includes(tool)) return false;
  if (
    tool === "Metadata Inspector" &&
    !s.flags.includes("threadTagged") &&
    s.chapter === 2
  )
    return false;
  if (tool === "Recovery" && !s.flags.includes("vaultUnlocked")) return false;
  if (tool === "Decryptor" && !s.deductionsSolved.includes("D5.1"))
    return false;
  const order = lockdownOrder.indexOf(tool);
  return (
    s.lockdownAt === null ||
    order < 0 ||
    s.playtimeSeconds - s.lockdownAt < (order + 1) * LOCKDOWN_STEP_SECONDS
  );
}
