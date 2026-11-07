import { storyRules } from "../../content/chapters";
import {
  Action,
  GameEvent,
  matches,
  meets,
  Rule,
  RuleState,
} from "../../content/rules";
import { triggers } from "./triggers";

/**
 * The rule engine. Every game event is matched against the chapter rule
 * tables (src/content/chapters/chN.ts); matching rules whose conditions hold
 * run their actions through the host. The store is the live host; Chapter
 * Select uses a quiet host to replay a normal run (startAtChapter.ts).
 */
export interface RuleHost {
  state(): RuleState & { firedRules: readonly string[] };
  markFired(ruleId: string): void;
  run(action: Action, rule: Rule, event: GameEvent): void;
}

/** Rules that fire rules (a flag set by a rule) nest at most this deep. */
const MAX_DEPTH = 8;
let depth = 0;

export function runRules(
  event: GameEvent,
  host: RuleHost,
  rules: readonly Rule[] = storyRules,
) {
  if (depth >= MAX_DEPTH) return [];
  depth++;
  const fired: string[] = [];
  try {
    // Scope is decided by the chapter the event happened in, even if a rule
    // moves the story on halfway through.
    const chapter = host.state().chapter;
    for (const rule of rules) {
      if (!matches(rule, event, chapter)) continue;
      const s = host.state();
      if (rule.once && s.firedRules.includes(rule.id)) continue;
      if (!meets(rule.if, s)) continue;
      if (rule.once) host.markFired(rule.id);
      fired.push(rule.id);
      triggers.emit("rule", rule.id, event.type);
      for (const action of rule.do) host.run(action, rule, event);
    }
  } finally {
    depth--;
  }
  return fired;
}

/** Every rule id, for tests and the debug menu. */
export const ruleIds = () => storyRules.map((r) => r.id);
