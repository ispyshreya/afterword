import { useGame } from "../engine/state/store";
import {
  askHint,
  hintCounter,
  hintsExhausted,
  hintTierOf,
} from "../engine/systems/hints";

/**
 * Professor's three-tier hint for a puzzle that is not a deduction page.
 * Same button, counter and saved tier as a Notebook page (keyed by `id`).
 */
export function ProfessorHint({
  id,
  hints,
}: {
  id: string;
  hints: readonly [string, string, string];
}) {
  const tier = useGame((s) => hintTierOf(s, id));
  return (
    <div className="professor-hint" data-hint={id}>
      <button
        type="button"
        disabled={hintsExhausted(tier)}
        onClick={() => askHint(id)}
      >
        Ask Professor {hintCounter(tier)}
      </button>
      {tier >= 0 && <p className="hint">{hints[tier]}</p>}
    </div>
  );
}
