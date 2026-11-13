import { useEffect, useRef, useState } from "react";
import { useGame } from "../state/store";
import { useFx } from "./fxStore";
import { audio } from "../audio/AudioEngine";
import { Icon } from "../../art-next/PixelSprite";
import { centerOf } from "../os/WindowManager";
import { desktopFileKey, desktopIconCells, STICKY_NOTE } from "../os/Desktop";
import { STAGE_W } from "../os/windowGeometry";
import { GHOST_NAME, nextGhostStep, onDesktop } from "../systems/ghost";
import { contentById } from "../../content";
import { REDUCED_MS } from "./effects";
import { fileNameOf } from "../../content/filesystem";

/**
 * The ghost cursor on screen (set piece M1; what it may do is decided in
 * engine/systems/ghost.ts). A second pointer, drawn in pixels and plainly
 * not the player's, comes down from the camera, clicks a file on the
 * desktop, types it a new name and drags it into the Recycle Bin. Each step
 * is reported to the store as it lands, so a save keeps exactly what it did
 * and a load resumes what it had left.
 *
 * It never takes the player's pointer or focus: the layer is aria-hidden and
 * lets every press through. While the player holds a button down it waits.
 * If the player reaches for the file (or the bin) while it works, it lets
 * go and leaves; whatever it had already done stays, and can be undone.
 * Reduce Motion: it fades out and back in at each place instead of gliding,
 * and the name appears at once. No part of it flashes.
 */

type Pt = { x: number; y: number };
const CANCEL = Symbol("cancel");

/** A 16 x 11 pixel arrow: O outline, F fill, E the two hollow eyes. */
const ARROW = [
  "O..........",
  "OO.........",
  "OFO........",
  "OFFO.......",
  "OFFFO......",
  "OFFFFO.....",
  "OFFFFFO....",
  "OFEFEFFO...",
  "OFFFFFFFO..",
  "OFFFFFFFFO.",
  "OFFFFFOOOOO",
  "OFFOFFO....",
  "OFO.OFFO...",
  "OO..OFFO...",
  "O....OFFO..",
  "......OO...",
];
const CELL = 2;

/** Seconds-scale timings (ms) of the choreography. */
export const GHOST_TIMING = {
  appear: 300,
  approach: 1500,
  settle: 400,
  select: 500,
  perChar: 70,
  carry: 1600,
  leave: 600,
  fade: 200,
};

function ArrowSprite() {
  return (
    <svg
      width={11 * CELL}
      height={16 * CELL}
      viewBox={`0 0 ${11 * CELL} ${16 * CELL}`}
      shapeRendering="crispEdges"
    >
      {ARROW.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "." ? null : (
            <rect
              key={`${x}-${y}`}
              x={x * CELL}
              y={y * CELL}
              width={CELL}
              height={CELL}
              className={`ghost-px-${c}`}
            />
          ),
        ),
      )}
    </svg>
  );
}

/** Where the ghost reaches for its target on the stage. */
function targetPoint(id: string): Pt {
  if (id === STICKY_NOTE) {
    const at = centerOf(document.querySelector(".sticky"));
    if (at) return at;
    return { x: 300, y: 600 };
  }
  const cell = desktopIconCells[desktopFileKey(id)];
  return { x: cell.x + cell.w / 2, y: cell.y + 18 };
}
const binPoint = (): Pt => {
  const cell = desktopIconCells["Recycle Bin"];
  return { x: cell.x + cell.w / 2, y: cell.y + 18 };
};

export default function GhostCursor() {
  const record = useGame((s) => s.ghost),
    chapter = useGame((s) => s.chapter),
    wiping = useGame((s) => s.wipeSeconds !== null),
    reduceMotion = useGame((s) => s.settings.reduceMotion);
  const running = record?.state === "running";
  const target = record?.target ?? null;
  const cursor = useRef<HTMLDivElement>(null),
    carry = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false),
    [carrying, setCarrying] = useState<string | null>(null),
    [label, setLabel] = useState<{ at: Pt; text: string; picked: boolean } | null>(
      null,
    );
  const motion = useRef(reduceMotion);
  motion.current = reduceMotion;

  // It belongs to Chapter 6 before the wipe: anywhere else it lets go.
  useEffect(() => {
    if (running && (chapter !== 6 || wiping))
      useGame.getState().ghostEnd(true);
  }, [running, chapter, wiping]);

  useEffect(() => {
    if (!running || !target || chapter !== 6 || wiping) return;
    const run = { cancelled: false, unmounted: false };
    let pos: Pt = { x: STAGE_W / 2, y: 6 };
    let frame = 0;
    let pressing = false;
    const place = (p: Pt) => {
      pos = p;
      if (cursor.current)
        cursor.current.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
      if (carry.current) {
        carry.current.style.transform = `translate(${Math.round(p.x) - 6}px, ${Math.round(p.y) + 14}px)`;
        carry.current.style.opacity = "1";
      }
    };
    // Its fades are short and still under Reduce Motion (as every fade is).
    const fadeMs = () => (motion.current ? REDUCED_MS : GHOST_TIMING.fade);
    const opacity = (v: number) => {
      if (!cursor.current) return;
      cursor.current.style.transitionDuration = `${fadeMs()}ms`;
      cursor.current.style.opacity = String(v);
    };
    /** Wait `ms` of unpaused time (a player's held button pauses it). */
    const wait = (ms: number, onFrame?: (k: number) => void) =>
      new Promise<void>((resolve, reject) => {
        let t = 0,
          last = performance.now();
        const step = (now: number) => {
          if (run.cancelled) return reject(CANCEL);
          if (!pressing) t += now - last;
          last = now;
          const k = ms <= 0 ? 1 : Math.min(1, t / ms);
          onFrame?.(k);
          if (k >= 1) resolve();
          else frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      });
    const ease = (k: number) =>
      k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    /** Move to `to`: a glide, or (Reduce Motion) a fade out and back in. */
    const go = async (to: Pt, ms: number) => {
      if (motion.current) {
        opacity(0);
        await wait(fadeMs());
        place(to);
        opacity(1);
        await wait(GHOST_TIMING.fade);
        return;
      }
      const from = pos;
      await wait(ms, (k) => {
        const e = ease(k);
        place({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
      });
    };
    const g = () => useGame.getState();
    const currentName = (id: string) =>
      g().renamed[id] ?? (contentById[id] ? fileNameOf(contentById[id]) : id);

    // The player reaching for the file or the bin makes it let go.
    const reach = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (
        el?.closest?.(`[data-desktop-file="${target}"]`) ||
        el?.closest?.('[data-icon="Recycle Bin"]')
      )
        run.cancelled = true;
      pressing = true;
    };
    const release = () => {
      pressing = false;
    };
    window.addEventListener("pointerdown", reach, true);
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    // ...and so does opening, pinning or renaming it any other way.
    const start = g();
    const openedAt = start.openedFiles[target];
    const unsubscribe = useGame.subscribe((s) => {
      const r = s.ghost;
      const expected = r?.renamedTo ?? start.renamed[target];
      if (
        s.openedFiles[target] !== openedAt ||
        s.evidence.includes(target) ||
        s.renamed[target] !== expected
      )
        run.cancelled = true;
    });

    const sequence = async () => {
      const first = g().ghost;
      if (!first) return;
      if (nextGhostStep(first) && !onDesktop(target, g())) throw CANCEL;
      place(pos);
      opacity(0);
      setShown(true);
      await wait(16);
      place(pos);
      opacity(1);
      await wait(motion.current ? fadeMs() : GHOST_TIMING.appear);
      const at = targetPoint(target);
      await go(at, GHOST_TIMING.approach);
      await wait(GHOST_TIMING.settle);
      audio.sfx("click");
      useFx.setState({ ghostPicked: target });
      let step = nextGhostStep(g().ghost!);
      if (step === "rename") {
        const box = { x: at.x, y: at.y + 24 };
        setLabel({ at: box, text: currentName(target), picked: true });
        await wait(GHOST_TIMING.select);
        if (motion.current) {
          setLabel({ at: box, text: GHOST_NAME, picked: false });
          await wait(GHOST_TIMING.select);
        } else
          for (let i = 1; i <= GHOST_NAME.length; i++) {
            setLabel({ at: box, text: GHOST_NAME.slice(0, i), picked: false });
            await wait(GHOST_TIMING.perChar);
          }
        g().ghostStep("rename");
        setLabel(null);
        await wait(GHOST_TIMING.settle);
        step = nextGhostStep(g().ghost!);
      }
      if (step === "trash") {
        setCarrying(currentName(target));
        useFx.setState({ ghostHeld: target });
        await wait(16);
        place(pos);
        await go(binPoint(), GHOST_TIMING.carry);
        g().ghostStep("trash");
        setCarrying(null);
        useFx.setState({ ghostHeld: null, ghostPicked: null });
        await wait(GHOST_TIMING.settle);
      }
      useFx.setState({ ghostPicked: null });
      if (!motion.current)
        await go({ x: pos.x + 120, y: pos.y - 80 }, GHOST_TIMING.leave);
      opacity(0);
      await wait(fadeMs());
      setShown(false);
      g().ghostEnd(false);
    };
    sequence().catch((err) => {
      if (err !== CANCEL) throw err;
      setLabel(null);
      setCarrying(null);
      useFx.setState({ ghostHeld: null, ghostPicked: null });
      setShown(false);
      // Leaving the desktop (a save and quit) keeps it to resume later.
      if (!run.unmounted) g().ghostEnd(true);
    });
    return () => {
      run.unmounted = true;
      run.cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", reach, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      unsubscribe();
      useFx.setState({ ghostHeld: null, ghostPicked: null });
    };
  }, [running, target, chapter, wiping]);

  if (!shown) return null;
  return (
    <div className="ghost-layer" aria-hidden="true">
      {label && (
        <div
          className={`ghost-rename ${label.picked ? "picked" : ""}`}
          style={{ left: Math.round(label.at.x), top: Math.round(label.at.y) }}
        >
          {label.text}
          {!label.picked && <span className="ghost-caret" />}
        </div>
      )}
      {carrying && (
        <div className="ghost-carry" ref={carry}>
          <Icon name="Text File" size={32} />
          <span>{carrying}</span>
        </div>
      )}
      <div className="ghost-cursor" ref={cursor}>
        <ArrowSprite />
      </div>
    </div>
  );
}
