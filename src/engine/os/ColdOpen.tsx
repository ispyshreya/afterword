import { useEffect, useRef, useState } from "react";
import {
  coldOpenFrame,
  COLD_OPEN_CONNECT_LINE,
  COLD_OPEN_FILES,
  COLD_OPEN_LOG,
  COLD_OPEN_TOTAL_MS,
} from "../../content/coldOpen";

/** How often the opening re-reads its clock. */
const STEP_MS = 100;

/**
 * The cold open (round 15, O1): a short, skippable opening before the first
 * boot of a new assignment. It plays only from the new-assignment path, never
 * on a load or from Chapter Select. Skip with the button, Escape, Space,
 * Enter or a click anywhere; Reduce Motion drops the fades (lines and
 * vanishing files change in place) and nothing here flashes, so Reduce
 * Flashing needs no separate path. The screen reader gets one summary line
 * instead of the ticking text.
 */
export default function ColdOpen({
  reduceMotion,
  onDone,
}: {
  reduceMotion: boolean;
  onDone: () => void;
}) {
  const [ms, setMs] = useState(0);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      const now = performance.now() - start;
      setMs(now);
      if (now >= COLD_OPEN_TOTAL_MS) {
        clearInterval(timer);
        finish();
      }
    }, STEP_MS);
    const key = (e: KeyboardEvent) => {
      if (["Escape", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const frame = coldOpenFrame(ms);
  const line = COLD_OPEN_CONNECT_LINE.slice(
    0,
    Math.ceil(frame.typed * COLD_OPEN_CONNECT_LINE.length),
  );
  return (
    <div
      className="cold-open"
      data-reduce-motion={reduceMotion || undefined}
      onClick={finish}
    >
      <p className="sr-only" role="status">
        Opening: a device log from one night, some files removed, then
        connecting to the device. Press Escape, Space or Enter to skip.
      </p>
      <div className="cold-open-body" aria-hidden="true">
        <ol className="cold-open-log">
          {COLD_OPEN_LOG.slice(0, frame.logShown).map((l, i) => (
            <li key={i}>
              <time>{l.time}</time> {l.text}
            </li>
          ))}
        </ol>
        {frame.filesShown && (
          <ul className="cold-open-files">
            {COLD_OPEN_FILES.map((f, i) => (
              <li key={f} className={i < frame.filesGone ? "gone" : ""}>
                {f}
              </li>
            ))}
          </ul>
        )}
        {frame.connecting && (
          <p className="cold-open-connect">
            {line}
            {frame.typed < 1 && <span className="boot-caret" />}
          </p>
        )}
      </div>
      <button
        className="boot-skip bare"
        aria-label="Skip opening"
        autoFocus
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
      >
        Skip ›
      </button>
    </div>
  );
}
