import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGame } from "../state/store";
import { audio } from "../audio/AudioEngine";
import { glitchBurst, useFx } from "./fxStore";
import { glitchShape, GlitchShape, nextGlitchDelay } from "./schedule";
import { glitchVariant, STILL_GLITCH_MS } from "./effects";
import { climaxGlitchDelay, climaxStage } from "./climax";

const FILTER_ID = "aw-glitch";
const GENTLE_MS = 1200;

/**
 * Glitch bursts (BUILD_SPEC section 5): the whole stage is cut into
 * horizontal strips that jump sideways, with a red/cyan split, for a few
 * frames, and a burst of static. Built as an SVG filter applied to the stage,
 * so the real desktop is what tears. With Reduce Flashing the stage only
 * shifts colour gently. With Reduce Motion nothing moves: the stage holds a
 * still tint for 80 ms (softer when Reduce Flashing is on too).
 *
 * Bursts come from `glitchBurst()` (story beats) and on their own at
 * corruption level 5 and while the wipe runs: from its second stage on,
 * closer and closer together as its climax escalates (vfx/climax.ts; the
 * first stage has small wallpaper flickers instead). Reduce Flashing keeps
 * a 20–30 s cadence throughout.
 */
export default function GlitchLayer() {
  const burst = useFx((s) => s.glitch),
    level = useGame((s) => s.corruption),
    wiping = useGame((s) => s.wipeSeconds !== null),
    climax = useGame((s) => climaxStage(s.wipeSeconds)),
    reduceFlashing = useGame((s) => s.settings.reduceFlashing),
    reduceMotion = useGame((s) => s.settings.reduceMotion),
    [shape, setShape] = useState<GlitchShape | null>(null),
    first = useRef(burst);
  // Random bursts.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const plan = () => {
      const ms = climax
        ? climaxGlitchDelay(climax, reduceFlashing)
        : nextGlitchDelay(level, wiping);
      if (ms === null) return;
      timer = setTimeout(() => {
        glitchBurst();
        plan();
      }, ms);
    };
    plan();
    return () => clearTimeout(timer);
  }, [level, wiping, climax, reduceFlashing]);
  // Play each burst.
  useEffect(() => {
    if (burst === first.current) return;
    const stage = document.querySelector<HTMLElement>(".stage");
    if (!stage) return;
    audio.sfx("glitch");
    const variant = glitchVariant({ reduceMotion, reduceFlashing });
    if (variant !== "strips") {
      // A data attribute, not a class: React owns the stage's className.
      delete stage.dataset.glitch;
      void stage.offsetWidth;
      stage.dataset.glitch = variant;
      setTimeout(
        () => {
          if (stage.dataset.glitch === variant) delete stage.dataset.glitch;
        },
        variant === "gentle" ? GENTLE_MS : STILL_GLITCH_MS,
      );
      return;
    }
    setShape(glitchShape());
  }, [burst]);
  // The filter exists in the DOM before the stage points at it.
  useLayoutEffect(() => {
    if (!shape) return;
    const stage = document.querySelector<HTMLElement>(".stage");
    if (stage) stage.dataset.glitch = "strips";
    const t = setTimeout(() => setShape(null), shape.ms);
    return () => {
      clearTimeout(t);
      if (stage?.dataset.glitch === "strips") delete stage.dataset.glitch;
    };
  }, [shape]);
  if (!shape) return null;
  return (
    <svg className="glitch-defs" width="0" height="0" aria-hidden="true">
      <filter
        id={FILTER_ID}
        x="0"
        y="0"
        width="1280"
        height="720"
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        {shape.strips.map((s, i) => (
          <feOffset
            key={i}
            in="SourceGraphic"
            dx={s.dx}
            dy="0"
            x="0"
            y={s.y}
            width="1280"
            height={s.h}
            result={`strip${i}`}
          />
        ))}
        <feMerge result="sliced">
          {shape.strips.map((_, i) => (
            <feMergeNode key={i} in={`strip${i}`} />
          ))}
        </feMerge>
        <feColorMatrix
          in="sliced"
          type="matrix"
          values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
          result="red"
        />
        <feOffset in="red" dx={shape.split} dy="0" result="redShift" />
        <feColorMatrix
          in="sliced"
          type="matrix"
          values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
          result="cyan"
        />
        <feOffset in="cyan" dx={-shape.split} dy="0" result="cyanShift" />
        <feBlend in="redShift" in2="cyanShift" mode="screen" />
      </filter>
    </svg>
  );
}
