import { gates } from "./chapters";
import { draftSendAction, SEND_OPEN_TOAST } from "./media";
export { SEND_OPEN_TOAST };
import { meets, RuleState } from "./rules";

/**
 * Postbox Send, in plain words. Sending stays paused until the final
 * actions open (content/chapters gates.finalActions); the note under the
 * button says what that waits for at each stage. Until then every draft
 * reads the same, so the note never points at one of them.
 */
export type SendState = { ready: boolean; note: string };

export const SEND_PAUSED =
  "Sending is paused while this device is under executor review.";
export const SEND_NOTES = {
  early: `${SEND_PAUSED} It stays paused until the last part of the assignment, so nothing here needs sending yet.`,
  beforeMount: `${SEND_PAUSED} It opens after TIDEPOOL is mounted and Afterword begins the wipe.`,
  beforeWipe: `${SEND_PAUSED} It opens when Afterword begins the wipe, which starts on its own soon.`,
  ready: "Sending is open. This draft can go now.",
  unscheduled:
    "This draft was never scheduled, so it stays paused. Only mail that was scheduled to go out can be sent now.",
};

export function draftSendState(
  draftId: string,
  s: RuleState & { mounted: boolean },
): SendState {
  if (meets(gates.finalActions, s))
    return draftSendAction(draftId)
      ? { ready: true, note: SEND_NOTES.ready }
      : { ready: false, note: SEND_NOTES.unscheduled };
  if (s.chapter < 7) return { ready: false, note: SEND_NOTES.early };
  if (!s.mounted) return { ready: false, note: SEND_NOTES.beforeMount };
  return { ready: false, note: SEND_NOTES.beforeWipe };
}
