import { CSSProperties, useEffect, useState } from "react";
import { Portrait } from "../procedural/Scene";
import { PixelMark } from "../sprites/PixelMark";
import { SCAR_PIXELS } from "../procedural/portrait";
import { DOODLE_STROKES, RevealPiece } from "../../content/setpieces";

/**
 * The lantern doodle drawn as five pen strokes, in the same shape as the
 * painted doodle (procedural/Scene.tsx "doodle": an arched handle over a
 * tall body with a flame inside). With `strokeMs` each stroke draws on in
 * turn, starting at `delayMs`; without it the doodle is drawn whole.
 */
export function LanternDoodle({
  delayMs = 0,
  strokeMs = 0,
  size = 72,
}: {
  delayMs?: number;
  strokeMs?: number;
  size?: number;
}) {
  // Coordinates are the painted doodle's own (a 160x120 canvas).
  const strokes = [
    "M73 52 A7 7 0 0 1 87 52",
    "M72 54 V77",
    "M72 77 H89",
    "M89 77 V54 H72",
    "M80.5 72 C77 69 78 64 80.5 60 C83 64 84 69 80.5 72",
  ];
  if (strokes.length !== DOODLE_STROKES)
    throw new Error("Doodle stroke count changed");
  return (
    <svg
      className={`lantern-doodle ${strokeMs ? "drawing" : ""}`}
      viewBox="66 42 30 38"
      width={size}
      height={size * (38 / 30)}
      aria-hidden="true"
    >
      {strokes.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          style={
            strokeMs
              ? ({
                  animationDelay: `${delayMs + i * strokeMs}ms`,
                  animationDuration: `${strokeMs}ms`,
                } as CSSProperties)
              : undefined
          }
        />
      ))}
    </svg>
  );
}

/** A pink rubber stamp that lands with a thunk. */
export function SolvedStamp({ className = "" }: { className?: string }) {
  return <strong className={`stamp stamp-land ${className}`}>SOLVED</strong>;
}

/** Twenty tiny hearts and stars bursting from a point. */
export function Confetti({ seed = 0 }: { seed?: number }) {
  const bits = Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * Math.PI * 2 + ((seed * 7 + i * 13) % 10) / 20;
    const reach = 60 + ((seed * 31 + i * 17) % 50);
    return {
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach - 30,
      r: ((i * 47 + seed) % 120) - 60,
      heart: i % 2 === 0,
      color: ["#ff6fa3", "#cdb8f0", "#ffe7a3", "#bde8d4", "#b9ddf5"][i % 5],
    };
  });
  return (
    <span className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          className={b.heart ? "heart" : "star"}
          style={
            {
              "--cx": `${b.x}px`,
              "--cy": `${b.y}px`,
              "--cr": `${b.r}deg`,
              color: b.color,
              animationDelay: `${(i % 4) * 25}ms`,
            } as CSSProperties
          }
        >
          <PixelMark shape={b.heart ? "heart" : "star"} />
        </i>
      ))}
    </span>
  );
}

const PORTRAIT_SIZE = 192;
/** Portrait canvases draw the 48 px face 4 px in from the left. */
const PORTRAIT_OFFSET_X = 4;

/** A portrait with its shared mark outlined, for the split-screen reveal. */
function MarkedPortrait({ seed, marked }: { seed: string; marked: boolean }) {
  const px = PORTRAIT_SIZE / 48;
  return (
    <span className="marked-portrait">
      <Portrait name={seed} size={PORTRAIT_SIZE} />
      {marked &&
        SCAR_PIXELS.map(([x, y], i) => (
          <i
            key={i}
            className="mark-pixel"
            style={{
              left: (x + PORTRAIT_OFFSET_X) * px,
              top: y * px,
              width: px,
              height: px,
              animationDelay: `${i * 60}ms`,
            }}
          />
        ))}
    </span>
  );
}

/**
 * Set piece 4: a split-screen overlay. The portraits slide together from
 * either side, the shared mark lights up pink, the doodles draw on stroke by
 * stroke beside them, the screen holds in silence, then SOLVED lands.
 */
export function RevealOverlay({
  piece,
  reduceMotion,
  onStamp,
}: {
  piece: RevealPiece;
  reduceMotion: boolean;
  onStamp: () => void;
}) {
  const [phase, setPhase] = useState(0);
  const stampAt =
    piece.doodleAt + DOODLE_STROKES * piece.strokeMs + piece.holdMs;
  useEffect(() => {
    const at = [piece.markAt, piece.doodleAt, stampAt];
    const timers = at.map((ms, i) =>
      setTimeout(() => {
        setPhase(i + 1);
        if (i === 2) onStamp();
      }, ms),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div
      className={`story-piece split-reveal phase-${phase}`}
      data-piece="overlay"
      style={{ "--slide-ms": `${piece.slideMs}ms` } as CSSProperties}
    >
      <div className="split-half left" />
      <div className="split-half right" />
      <div className="eyebrow">{piece.eyebrow}</div>
      <div className="reveal-portraits">
        <div className="reveal-side from-left">
          {phase >= 2 && (
            <LanternDoodle
              strokeMs={reduceMotion ? 0 : piece.strokeMs}
              size={64}
            />
          )}
          <figure>
            <MarkedPortrait seed={piece.left.seed} marked={phase >= 1} />
            <figcaption>{piece.left.caption}</figcaption>
          </figure>
        </div>
        <div className="reveal-side from-right">
          <figure>
            <MarkedPortrait seed={piece.right.seed} marked={phase >= 1} />
            <figcaption>{piece.right.caption}</figcaption>
          </figure>
          {phase >= 2 && (
            <LanternDoodle
              strokeMs={reduceMotion ? 0 : piece.strokeMs}
              size={64}
            />
          )}
        </div>
      </div>
      <div className="reveal-footer">
        {phase >= 3 && (
          <>
            <h1>{piece.title}</h1>
            <SolvedStamp />
          </>
        )}
      </div>
    </div>
  );
}
