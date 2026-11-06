// Reveal conditions: the single answer to "does the player know this yet?".
// UI that shows story knowledge (People cards, report lists, corkboard cards)
// must go through `isRevealed` rather than reading canon or chapter directly.

export type RevealCondition =
  | { chapter: number }
  | { flag: string }
  | { solved: string }
  | { pinned: string }
  | { opened: string | string[] }
  | { any: RevealCondition[] }
  | { all: RevealCondition[] };

export type Knowledge = {
  chapter: number;
  flags: readonly string[];
  deductionsSolved: readonly string[];
  evidence: readonly string[];
  openedFiles: Readonly<Record<string, number>>;
};

function openedMatches(
  ids: string | string[],
  opened: Knowledge["openedFiles"],
) {
  const list = Array.isArray(ids) ? ids : [ids];
  const keys = Object.keys(opened);
  return list.some((id) =>
    id.endsWith("*")
      ? keys.some((k) => k.startsWith(id.slice(0, -1)))
      : id in opened,
  );
}

export function isRevealed(
  condition: RevealCondition | undefined,
  k: Knowledge,
): boolean {
  if (!condition) return true;
  if ("chapter" in condition) return k.chapter >= condition.chapter;
  if ("flag" in condition) return k.flags.includes(condition.flag);
  if ("solved" in condition)
    return k.deductionsSolved.includes(condition.solved);
  if ("pinned" in condition) return k.evidence.includes(condition.pinned);
  if ("opened" in condition)
    return openedMatches(condition.opened, k.openedFiles);
  if ("any" in condition) return condition.any.some((c) => isRevealed(c, k));
  return condition.all.every((c) => isRevealed(c, k));
}
