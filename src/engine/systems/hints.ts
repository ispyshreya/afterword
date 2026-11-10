import { useGame } from "../state/store";
import { triggers } from "./triggers";

/**
 * Professor's three-tier hints for a deduction page. A page starts with no
 * hint shown (tier -1); each ask reveals the next tier, up to the last one,
 * and counts toward the run's hints used (the "Without Professor" badge).
 */
export const HINT_TIERS = 3;
/** Wrong attempts after which the hint button pulses. */
export const HINT_PULSE_ATTEMPTS = 3;
export const NO_HINT = -1;

export const nextHintTier = (tier: number) =>
  Math.min(HINT_TIERS - 1, tier + 1);

/** The counter on the hint button: what the next ask will show. */
export const hintCounter = (tier: number) =>
  tier >= 0 ? `${Math.min(HINT_TIERS, tier + 2)}/${HINT_TIERS}` : "";

/** The hint button pulses while solving is paused or after repeated misses. */
export const hintShouldPulse = (attempts: number, pauseSeconds: number) =>
  pauseSeconds > 0 || attempts >= HINT_PULSE_ATTEMPTS;

/** The hint tier a deduction page shows (kept in the save, per deduction). */
export const hintTierOf = (
  s: { hintTiers: Record<string, number> },
  deduction: string,
) => s.hintTiers[deduction] ?? NO_HINT;

/** Every tier of this page has been shown; asking again changes nothing. */
export const hintsExhausted = (tier: number) => tier >= HINT_TIERS - 1;

/**
 * Records one ask for a deduction and returns the tier now shown. Asking
 * after the last tier neither moves the tier nor counts as another hint.
 */
export function askHint(deduction: string) {
  const tier = hintTierOf(useGame.getState(), deduction);
  if (hintsExhausted(tier)) return tier;
  const next = nextHintTier(tier);
  useGame.setState((s) => ({
    hintsUsed: s.hintsUsed + 1,
    hintTiers: { ...s.hintTiers, [deduction]: next },
  }));
  triggers.emit("hintShown", deduction, String(next));
  return next;
}
