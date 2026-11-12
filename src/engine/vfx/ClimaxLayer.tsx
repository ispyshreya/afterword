import { CSSProperties, useEffect, useRef, useState } from "react";
import { useGame } from "../state/store";
import { Icon } from "../../art-next/PixelSprite";
import { shownRect, type WindowSystem } from "../os/WindowManager";
import { desktopIconCells } from "../os/Desktop";
import { WIPE_POLICY } from "../../content/visibility";
import { useFx } from "./fxStore";
import { motionMs } from "./effects";
import {
  batchFlightsDue,
  CLIMAX_TINT,
  CLIMAX_TINT_MS,
  climaxStage,
  FILE_FLIGHT_MS,
  FILE_FLIGHT_STAGGER_MS,
  flightCount,
  MELT_MS,
  meltDue,
  meltVictim,
  wipeElapsed,
} from "./climax";

type Flight = {
  key: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  icon: string;
};

/** File kinds a flying sprite can be (code-drawn 16 px icons). */
const FLIGHT_ICONS = ["Text File", "Image File", "Audio File", "PDF", "Sheet"];
/** The bin's squash when a file lands in it. */
const GULP_MS = 240;

/**
 * The wipe's climax on the live desktop (engine/vfx/climax.ts): a tint that
 * deepens stage by stage, windows of wiped apps melting off the bottom of
 * the stage, and deleted files flying into the Recycle Bin at each batch.
 * Presentation only: it reads the wipe clock and never changes story state.
 * When it unmounts (an ending, or leaving the desktop) every timer stops,
 * a half-melted window finishes leaving at once, and nothing is left over.
 */
export default function ClimaxLayer({ wm }: { wm: WindowSystem }) {
  const wipeSeconds = useGame((s) => s.wipeSeconds),
    reduceMotion = useGame((s) => s.settings.reduceMotion),
    stage = climaxStage(wipeSeconds),
    [flights, setFlights] = useState<Flight[]>([]);
  const wmRef = useRef(wm);
  wmRef.current = wm;
  const motion = useRef(reduceMotion);
  motion.current = reduceMotion;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const melting = useRef<string[]>([]);
  const lastMelt = useRef<number | null>(null);
  const previous = useRef<number | null>(wipeSeconds);
  const live = useRef(0);
  const later = (ms: number, fn: () => void) =>
    timers.current.push(setTimeout(fn, ms));

  // Cleanup: stop everything; a window caught mid-melt leaves at once.
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      for (const id of melting.current) wmRef.current.close(id, true);
      if (melting.current.length)
        useFx.setState((s) => {
          const next = { ...s.windowClass };
          for (const id of melting.current) delete next[id];
          return { windowClass: next };
        });
      melting.current = [];
      document
        .querySelector<HTMLElement>('.desktop-icon[data-icon="Recycle Bin"]')
        ?.removeAttribute("data-gulp");
    },
    [],
  );

  useEffect(() => {
    const before = previous.current;
    previous.current = wipeSeconds;
    if (wipeSeconds === null) return;
    const windows = wmRef.current.windows;
    // One window melts at a time, the furthest back first. Never while the
    // player is dragging something.
    const dragging = !!document.querySelector(".stage[data-dragging]");
    if (!dragging && meltDue(wipeSeconds, lastMelt.current)) {
      const id = meltVictim(windows, melting.current);
      if (id) {
        lastMelt.current = wipeElapsed(wipeSeconds);
        melting.current = [...melting.current, id];
        useFx.setState((s) => ({
          windowClass: { ...s.windowClass, [id]: "melting" },
        }));
        // A window that is leaving is never the one in front: focus passes
        // to the next window, as it would when the window closed.
        const shown = windows.filter(
          (w) => !w.minimized && !melting.current.includes(w.id),
        );
        const victim = windows.find((w) => w.id === id)!;
        if (shown.length && shown.every((w) => w.z < victim.z))
          wmRef.current.focus(shown.reduce((a, b) => (b.z > a.z ? b : a)).id);
        later(motionMs(MELT_MS, motion.current), () => {
          melting.current = melting.current.filter((m) => m !== id);
          wmRef.current.close(id, true);
          useFx.setState((s) => {
            const next = { ...s.windowClass };
            delete next[id];
            return { windowClass: next };
          });
        });
      }
    }
    // Files fly into the bin when a batch goes (full motion only).
    if (!batchFlightsDue(before, wipeSeconds, motion.current)) return;
    const bin = desktopIconCells["Recycle Bin"];
    const target = { x: bin.x + bin.w / 2 - 16, y: bin.y + 4 };
    const sources = windows
      .filter(
        (w) =>
          !w.minimized &&
          !melting.current.includes(w.id) &&
          WIPE_POLICY[w.app]?.rule !== "kept",
      )
      .sort((a, b) => b.z - a.z)
      .map(shownRect);
    const count = flightCount(sources.length, live.current);
    for (let i = 0; i < count; i++) {
      const r = sources[i % sources.length];
      const x = Math.round(r.x + 24 + Math.random() * Math.max(0, r.w - 80)),
        y = Math.round(r.y + 40 + Math.random() * Math.max(0, r.h - 90));
      const flight: Flight = {
        key: Date.now() + i + Math.random(),
        x,
        y,
        dx: target.x - x,
        dy: target.y - y,
        icon: FLIGHT_ICONS[Math.floor(Math.random() * FLIGHT_ICONS.length)],
      };
      live.current++;
      later(i * FILE_FLIGHT_STAGGER_MS, () =>
        setFlights((f) => [...f, flight]),
      );
      later(i * FILE_FLIGHT_STAGGER_MS + FILE_FLIGHT_MS, () => {
        live.current--;
        setFlights((f) => f.filter((x) => x.key !== flight.key));
        const binIcon = document.querySelector<HTMLElement>(
          '.desktop-icon[data-icon="Recycle Bin"]',
        );
        if (!binIcon) return;
        binIcon.dataset.gulp = "true";
        later(GULP_MS, () => binIcon.removeAttribute("data-gulp"));
      });
    }
  }, [wipeSeconds]);

  if (!stage || !flights.length) return null;
  return (
    <div className="climax-flights" aria-hidden="true">
      {flights.map((f) => (
        <span
          key={f.key}
          className="file-flight"
          style={
            {
              left: f.x,
              top: f.y,
              "--dx": `${f.dx}px`,
              "--dy": `${f.dy}px`,
              animationDuration: `${FILE_FLIGHT_MS}ms`,
            } as CSSProperties
          }
        >
          <Icon name={f.icon} size={32} />
        </span>
      ))}
    </div>
  );
}

/**
 * The climax's tint: a steady layer over the wallpaper, under the icons and
 * windows (so no text sits under it), deepening stage by stage. It eases to
 * each new stage over a few seconds, instantly under Reduce Motion, and
 * never pulses.
 */
export function ClimaxTint() {
  const stage = useGame((s) => climaxStage(s.wipeSeconds)),
    reduceMotion = useGame((s) => s.settings.reduceMotion);
  if (!stage) return null;
  return (
    <div
      className="climax-tint"
      aria-hidden="true"
      style={{
        opacity: CLIMAX_TINT[stage],
        transitionDuration: `${reduceMotion ? 0 : CLIMAX_TINT_MS}ms`,
      }}
    />
  );
}
