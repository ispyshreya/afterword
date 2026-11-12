import { CSSProperties, useEffect, useMemo, useState } from "react";
import { PixelSprite } from "../../art-next/PixelSprite";
import { audio } from "../audio/AudioEngine";
import { crashPhaseAt, crashTimeline, CrashPhase } from "./climax";

/** Torn bands of the screen in the moment before the stop screen settles. */
const TEAR_BANDS = 8;
/** Blocks on the reboot progress row; they light one after another. */
const BOOT_BLOCKS = 10;
/** How often the reboot sequence re-reads its clock. */
const STEP_MS = 100;

/**
 * The end of the wipe (round 15, E1): a fake system crash in the desktop's
 * own pixel style, then black, then a reboot that hands over to the ending.
 * Phases and timings come from crashTimeline (vfx/climax.ts). With Reduce
 * Flashing there is no torn screen and each screen fades into the next; with
 * Reduce Motion nothing travels and the fades are 80 ms. No controls: it is
 * a few seconds long and the ending's own sequence follows.
 */
export default function CrashReboot({
  reduceMotion,
  reduceFlashing,
  onDone,
}: {
  reduceMotion: boolean;
  reduceFlashing: boolean;
  onDone: () => void;
}) {
  const plan = useMemo(
    () => crashTimeline({ reduceMotion, reduceFlashing }),
    [],
  );
  const [ms, setMs] = useState(0);
  const phase: CrashPhase | null = crashPhaseAt(plan.steps, ms);
  useEffect(() => {
    const start = performance.now();
    // The music and ambience hold their breath for the whole sequence.
    audio.silence(plan.total, ["sfx", "ui"]);
    const timer = setInterval(() => {
      const now = performance.now() - start;
      setMs(now);
      if (now >= plan.total) {
        clearInterval(timer);
        onDone();
      }
    }, STEP_MS);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (phase === "tear") audio.sfx("glitch");
    if (phase === "stop") audio.sfx("error");
    if (phase === "reboot") audio.sfx("chime");
  }, [phase]);
  const reboot = plan.steps.find((s) => s.phase === "reboot")!;
  const lit = Math.min(
    BOOT_BLOCKS,
    Math.floor(((ms - reboot.at) / reboot.ms) * (BOOT_BLOCKS + 1)),
  );
  const layer = (p: CrashPhase) =>
    `crash-layer crash-${p} ${phase === p ? "shown" : ""}`;
  return (
    <div
      className="crash-screen"
      data-phase={phase ?? "done"}
      data-gentle={reduceFlashing || undefined}
      style={{ "--crash-fade": `${plan.fadeMs}ms` } as CSSProperties}
    >
      {plan.steps.some((s) => s.phase === "tear") && (
        <div className={layer("tear")} aria-hidden="true">
          {Array.from({ length: TEAR_BANDS }, (_, i) => (
            <i
              key={i}
              style={
                {
                  top: `${(i * 100) / TEAR_BANDS}%`,
                  "--tear-dx": `${((i * 37) % 9) * (i % 2 ? -6 : 6)}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      <section
        className={layer("stop")}
        role="alert"
        aria-hidden={phase !== "stop"}
      >
        <span aria-hidden="true">
          <PixelSprite size={64} corrupt />
        </span>
        <h1>
          bramble <span>OS</span>
        </h1>
        <p>A fatal problem has occurred and the system has been halted.</p>
        <p className="crash-code">STOP 0x00000419 · REMOTE_WIPE_COMPLETE</p>
        <p>
          Local files removed. The device has been returned to its
          administrator.
        </p>
        <p className="crash-restart">Restarting…</p>
      </section>
      <div className={layer("black")} aria-hidden="true" />
      <section
        className={layer("reboot")}
        role="status"
        aria-hidden={phase !== "reboot"}
      >
        <h1>
          bramble <span>OS 3.1</span>
        </h1>
        <div className="crash-blocks" aria-hidden="true">
          {Array.from({ length: BOOT_BLOCKS }, (_, i) => (
            <i key={i} className={i < lit ? "on" : ""} />
          ))}
        </div>
        <p>Starting up</p>
      </section>
    </div>
  );
}
