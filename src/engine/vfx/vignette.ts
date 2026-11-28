/**
 * Waveline's episode playback panel, pure side: which beat is on screen for
 * the transcript line being spoken, whether the panel shows at all, and the
 * shot the shared cutscene canvas (apps/Endings/Cutscene.tsx) draws for it.
 *
 * Reduce Motion holds each picture still (its first frame) and cross-fades
 * in 80 ms; Reduce Flashing uses the gentle 600 ms fade, exactly as the
 * ending cutscenes do (engine/vfx/cutscene.ts planSelected).
 */
import { episodeVignettes, VignetteBeat } from "../../content/episodeVignettes";
import { CutsceneSettings, PlannedShot, planSelected } from "./cutscene";

/** A beat holds until the next one: long enough that its clock never ends. */
const BEAT_HOLD_MS = 60 * 60 * 1000;

export const vignetteBeats = (itemId: string | undefined) =>
  (itemId && episodeVignettes[itemId]) || [];

/** The index of the beat on screen while transcript line `line` plays. */
export function beatIndexAt(beats: readonly VignetteBeat[], line: number) {
  let at = 0;
  beats.forEach((b, i) => {
    if (line >= b.line) at = i;
  });
  return at;
}

/**
 * The panel shows for a recording with beats, once it is playing or has
 * been played (paused mid-way keeps the picture), and only forwards:
 * played backwards there is no script to follow.
 */
export const vignetteVisible = (o: {
  beats: readonly VignetteBeat[];
  playing: boolean;
  time: number;
  reverse: boolean;
}) => o.beats.length > 0 && !o.reverse && (o.playing || o.time > 0);

/** The planned shot for one beat under the current motion settings. */
export function vignetteShot(
  beat: VignetteBeat,
  settings: CutsceneSettings,
): PlannedShot {
  return planSelected(
    [
      {
        id: beat.scene,
        scene: beat.scene,
        ms: BEAT_HOLD_MS,
        caption: beat.label,
        motion: "idle",
        keyMs: 0,
      },
    ],
    settings,
  )[0];
}
