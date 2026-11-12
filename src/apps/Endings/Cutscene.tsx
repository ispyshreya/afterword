import { useEffect, useRef } from "react";
import { paintCutscene } from "../../art-next/cutscenePainters";
import {
  blinkTimes,
  CUTSCENE_FPS,
  CUTSCENE_H,
  CUTSCENE_W,
  eyesClosedAt,
  mouthAt,
  paintTime,
  PlannedShot,
} from "../../engine/vfx/cutscene";
import { audio } from "../../engine/audio/AudioEngine";

/** A spoken line in a shot: its blips (ms from the shot's start) and voice. */
export type Speech = { blips: readonly number[]; character: string };

const BACKDROP = "#2a1b33";

/**
 * One cutscene canvas. Two canvases are reused for the whole sequence: the
 * live one is redrawn on the frame clock (only when the frame changes), and
 * the one above it holds the last frame of the previous shot and fades out
 * (opacity only), so a change of shot is a cross-fade and never a jump.
 * With Reduce Motion a shot is one held frame; with Reduce Flashing its
 * lights hold one colour (the plan says which).
 */
export default function CutsceneCanvas({
  shot,
  shotKey,
  paused,
  speech,
  blinkSeed = 7,
  reduceMotion,
  scale = 4,
  label,
}: {
  shot: PlannedShot;
  /** Changes whenever a new shot (or spoken line) starts. */
  shotKey: string;
  paused: boolean;
  speech?: Speech;
  blinkSeed?: number;
  reduceMotion: boolean;
  /** Integer upscale of the 160 x 90 logical canvas. */
  scale?: number;
  /** What the picture shows, for screen readers (the caption says it too). */
  label: string;
}) {
  const live = useRef<HTMLCanvasElement>(null),
    fade = useRef<HTMLCanvasElement>(null),
    clock = useRef({ start: 0, pausedAt: 0, pausedFor: 0 }),
    pausedRef = useRef(paused);

  // The fading copy starts as the backdrop, so the first shot fades in.
  useEffect(() => {
    const ctx = fade.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = BACKDROP;
    ctx.fillRect(0, 0, CUTSCENE_W, CUTSCENE_H);
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    const c = clock.current;
    if (paused) c.pausedAt = performance.now();
    else if (c.pausedAt) {
      c.pausedFor += performance.now() - c.pausedAt;
      c.pausedAt = 0;
    }
  }, [paused]);

  useEffect(() => {
    const canvas = live.current,
      over = fade.current;
    if (!canvas || !over) return;
    const ctx = canvas.getContext("2d")!,
      overCtx = over.getContext("2d")!;
    // Hand the outgoing frame to the fading canvas, then fade it out.
    overCtx.drawImage(canvas, 0, 0);
    over.style.transition = "none";
    over.style.opacity = "1";
    void over.offsetWidth;
    over.style.transition = `opacity ${shot.fadeMs}ms linear`;
    over.style.opacity = "0";

    clock.current = {
      start: performance.now(),
      pausedAt: pausedRef.current ? performance.now() : 0,
      pausedFor: 0,
    };
    const blinks = blinkTimes(shot.ms, blinkSeed);
    let lastFrame = -1,
      lastT = -1,
      raf = 0;
    const draw = (t: number) => {
      const pt = paintTime(shot, t);
      const held = shot.frames === "held" || reduceMotion;
      const frame = held ? -2 : Math.floor(t / (1000 / CUTSCENE_FPS));
      if (frame === lastFrame) return;
      lastFrame = frame;
      ctx.fillStyle = BACKDROP;
      ctx.fillRect(0, 0, CUTSCENE_W, CUTSCENE_H);
      paintCutscene(ctx, shot.scene, {
        t: pt,
        steadyLights: shot.lightMode !== "alternating",
        // Reduce Motion holds the resting mouth and open eyes.
        mouth: held || !speech ? "rest" : mouthAt(t, speech.blips),
        eyesClosed: held ? false : eyesClosedAt(t, blinks),
      });
      canvas.dataset.frames = String(Number(canvas.dataset.frames || 0) + 1);
    };
    const tick = () => {
      const c = clock.current;
      const now = c.pausedAt || performance.now();
      const t = now - c.start - c.pausedFor;
      draw(t);
      // Voice blips fire as their moment passes, never while paused.
      if (speech && !c.pausedAt && lastT >= 0)
        for (const b of speech.blips)
          if (b > lastT && b <= t) audio.voice(speech.character);
      lastT = t;
      raf = requestAnimationFrame(tick);
    };
    canvas.dataset.frames = "0";
    draw(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shotKey]);

  const css = {
    width: CUTSCENE_W * scale,
    height: CUTSCENE_H * scale,
  };
  return (
    <div className="cutscene-frame" style={css} role="img" aria-label={label}>
      <canvas
        ref={live}
        className="cutscene-canvas"
        width={CUTSCENE_W}
        height={CUTSCENE_H}
        style={css}
      />
      <canvas
        ref={fade}
        className="cutscene-canvas cutscene-fade"
        width={CUTSCENE_W}
        height={CUTSCENE_H}
        style={css}
        aria-hidden="true"
      />
    </div>
  );
}
