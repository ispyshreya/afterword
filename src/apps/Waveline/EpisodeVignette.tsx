import CutsceneCanvas from "../Endings/Cutscene";
import { useGame } from "../../engine/state/store";
import { beatIndexAt, vignetteShot } from "../../engine/vfx/vignette";
import type { VignetteBeat } from "../../content/episodeVignettes";

/**
 * The small picture panel beside an episode's playback: one code-drawn
 * vignette per script beat, on the shared cutscene canvas. Hide/Show is a
 * real button (keyboard and screen reader) and the choice is remembered in
 * settings. The picture is decorative support for what is said aloud, so
 * its label is a plain description and it holds still with Reduce Motion.
 */
export default function EpisodeVignette({
  itemId,
  beats,
  line,
  playing,
}: {
  itemId: string;
  beats: readonly VignetteBeat[];
  /** The transcript line being spoken. */
  line: number;
  playing: boolean;
}) {
  const open = useGame((s) => s.settings.episodeVisuals),
    reduceMotion = useGame((s) => s.settings.reduceMotion),
    reduceFlashing = useGame((s) => s.settings.reduceFlashing),
    setting = useGame((s) => s.setting);
  const index = beatIndexAt(beats, line),
    beat = beats[index];
  const panelId = `vignette-${itemId}`;
  return (
    <section
      className={`episode-vignette ${open ? "open" : "closed"}`}
      aria-label="Episode pictures"
      data-beat={open ? index : undefined}
    >
      <button
        type="button"
        className="vignette-toggle"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setting("episodeVisuals", !open)}
      >
        {open ? "Hide pictures" : "Show pictures"}
      </button>
      {open && beat && (
        <div id={panelId} className="vignette-picture">
          <CutsceneCanvas
            shot={vignetteShot(beat, { reduceMotion, reduceFlashing })}
            shotKey={`${itemId}:${index}:${reduceMotion}:${reduceFlashing}`}
            paused={!playing}
            reduceMotion={reduceMotion}
            scale={2}
            label={beat.label}
          />
        </div>
      )}
    </section>
  );
}
