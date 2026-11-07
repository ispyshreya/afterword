import { useEffect } from "react";
import { useGame } from "../state/store";

/** Wait this long after the last keystroke before a query counts as a search. */
export const SEARCH_SETTLE_MS = 700;

/**
 * Report an app's search box to the trigger bus (`searchRun`) once the
 * player stops typing, so story rules can react to what they look for.
 */
export function useSearchReport(app: string, query: string) {
  const searched = useGame((s) => s.searched);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(() => searched(app, q), SEARCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [app, query]);
}
