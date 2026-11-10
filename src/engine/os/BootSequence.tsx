import { CSSProperties, useEffect, useState } from "react";
import { PixelSprite } from "../../art-next/PixelSprite";
import { Portrait } from "../procedural/Scene";
import { audio } from "../audio/AudioEngine";
import { motionMs } from "../vfx/effects";
import { PixelMark } from "../sprites/PixelMark";

/**
 * Set piece 1, the boot sequence (BUILD_SPEC section 5), played every time
 * the laptop is entered from the contractor portal:
 *
 *   black → Aftie fades in with his lantern → "afterword" types on →
 *   "Connecting to device WREN-MBP…" with hearts bouncing along the bar →
 *   the Bramble OS shell opens → login tile → the desktop slides up.
 *
 * The first boot plays in full; after that it can be skipped.
 */
export const WORDMARK = "afterword";
export const BOOT_STAGES = [
  { id: "black", at: 0 },
  { id: "aftie", at: 700 },
  { id: "wordmark", at: 1700 },
  { id: "connect", at: 2700 + WORDMARK.length * 110 },
  { id: "shell", at: 6200 },
  { id: "login", at: 7900 },
] as const;
export type BootStage = (typeof BOOT_STAGES)[number]["id"];
/** How long the connection bar takes to fill. */
export const CONNECT_MS = BOOT_STAGES[4].at - BOOT_STAGES[3].at - 300;
/** How long the login screen takes to slide away. */
export const SLIDE_UP_MS = 650;

export function stageAt(ms: number): BootStage {
  let stage: BootStage = "black";
  for (const s of BOOT_STAGES) if (ms >= s.at) stage = s.id;
  return stage;
}

export default function BootSequence({
  skippable,
  reduceMotion,
  onDone,
}: {
  /** False the very first time the game boots. */
  skippable: boolean;
  reduceMotion: boolean;
  onDone: () => void;
}) {
  const [ms, setMs] = useState(0),
    [leaving, setLeaving] = useState(false);
  const stage = stageAt(ms);
  useEffect(() => {
    const started = performance.now();
    const timer = setInterval(() => {
      const now = performance.now() - started;
      setMs(now);
      if (now >= BOOT_STAGES[5].at) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, []);
  // A soft note as the shell opens.
  useEffect(() => {
    if (stage === "shell") audio.sfx("unlock");
  }, [stage]);
  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(onDone, motionMs(SLIDE_UP_MS, reduceMotion));
  };
  useEffect(() => {
    if (!skippable) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        leave();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [skippable, leaving]);
  const typed = Math.max(
    0,
    Math.min(WORDMARK.length, Math.floor((ms - BOOT_STAGES[2].at) / 110)),
  );
  const fill = Math.max(
    0,
    Math.min(1, (ms - BOOT_STAGES[3].at) / CONNECT_MS),
  );
  const past = (id: BootStage) =>
    BOOT_STAGES.findIndex((s) => s.id === stage) >=
    BOOT_STAGES.findIndex((s) => s.id === id);
  return (
    <div
      className={`boot-sequence stage-${stage} ${leaving ? "leaving" : ""}`}
      data-stage={stage}
      style={{ "--slide-ms": `${SLIDE_UP_MS}ms` } as CSSProperties}
    >
      {stage !== "login" && stage !== "shell" && past("aftie") && (
        <div className="boot-brand">
          <span className="boot-aftie">
            <PixelSprite size={96} />
          </span>
          <h1 className="boot-wordmark" aria-label={WORDMARK}>
            {WORDMARK.slice(0, typed)}
            {past("wordmark") && typed < WORDMARK.length && (
              <span className="boot-caret" />
            )}
          </h1>
          {past("connect") && (
            <div className="boot-connect">
              <p>Connecting to device WREN-MBP…</p>
              <div
                className="boot-bar"
                role="progressbar"
                aria-label="Connecting to device"
                aria-valuenow={Math.round(fill * 100)}
              >
                <i style={{ width: `${fill * 100}%` }} />
                {[0, 1, 2, 3, 4].map((h) => (
                  <span
                    key={h}
                    className="boot-heart"
                    style={{
                      left: `calc(${Math.max(0, fill * 100 - h * 4)}% - 6px)`,
                      animationDelay: `${h * 120}ms`,
                      opacity: fill * 100 > h * 4 ? 1 : 0,
                    }}
                  >
                    <PixelMark shape="heart" size={13} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {stage === "shell" && (
        <div className="boot-shell" aria-label="Bramble OS">
          <svg viewBox="0 0 64 56" width="128" height="112" aria-hidden="true">
            <g className="shell-top">
              <path d="M6 30 C6 12 58 12 58 30 Z" />
              <path className="ridge" d="M32 30 L32 15 M32 30 L20 17 M32 30 L44 17 M32 30 L11 23 M32 30 L53 23" />
            </g>
            <g className="shell-bottom">
              <path d="M6 30 C10 46 54 46 58 30 Z" />
              <path className="ridge" d="M32 31 L32 43 M32 31 L21 41 M32 31 L43 41" />
            </g>
            <circle className="shell-pearl" cx="32" cy="31" r="4" />
          </svg>
          <h2>
            <span>bramble</span> OS 3.1
          </h2>
        </div>
      )}
      {stage === "login" && (
        <div className="boot-login">
          <div className="login-tile">
            <span>
              <Portrait name="Wren" size={48} />
            </span>
            <div>
              Wren Castellano<small>Password reset by Afterword</small>
            </div>
          </div>
          <button className="primary" onClick={leave}>
            Enter Bramble OS →
          </button>
        </div>
      )}
      {skippable && stage !== "login" && (
        <button
          className="boot-skip bare"
          aria-label="Skip boot sequence"
          onClick={leave}
        >
          Skip ›
        </button>
      )}
    </div>
  );
}
