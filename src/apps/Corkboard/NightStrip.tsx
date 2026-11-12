import { PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { revealedFlag } from "../../content";
import {
  NIGHT_IN_ORDER,
  NIGHT_STRIP,
  nightCardById,
  nightCards,
  nightOrder,
  nightTime,
  StringState,
  stringState,
} from "../../content/corkboard";

/** Where the strip sits on the board, and its card grid. */
export const STRIP_TOP = 880;
export const STRIP_LEFT = 35;
export const NIGHT_COL = 205;
export const NIGHT_ROW = 112;
export const NIGHT_W = 176;
export const NIGHT_H = 92;
const CARDS_TOP = 56;
/** Board height once the strip is up. */
export const STRIP_BOARD_HEIGHT = STRIP_TOP + CARDS_TOP + 2 * NIGHT_ROW + 90;

const cardBox = (id: string) => {
  const c = nightCardById[id];
  return {
    left: c.col * NIGHT_COL,
    top: CARDS_TOP + c.row * NIGHT_ROW,
  };
};
const knot = (id: string): [number, number] => {
  const b = cardBox(id);
  return [b.left + NIGHT_W / 2, b.top + 12];
};

/** What the strip says about the string (read out as it changes). */
export function stringMessage(state: StringState, loose?: string) {
  switch (state.kind) {
    case "empty":
      return "No string tied yet.";
    case "partial":
      return `${state.cards} of ${nightCards.length} cards on the string. The loose end is at “${
        loose ? nightCardById[loose].text : ""
      }”.`;
    case "wrong":
      return `That isn’t how the night went: ${state.forward} of ${state.strings} strings run forward in time. Check each time where you saw it.`;
    case "right":
      return "In order.";
  }
}

/** A card can start a drag when nothing is tied yet, or when it is the loose end. */
export const canDragFrom = (chain: readonly string[], id: string) =>
  chain.length === 0 || chain[chain.length - 1] === id;

/**
 * The player's index cards for the night, along the bottom of the board.
 * Click or press Enter on a card to tie the string's loose end to it, or
 * drag from the loose end to the next card. Undo and Take down are always
 * there, so a wrong string is never a dead end.
 */
export function NightStrip({
  zoom = 1,
  onRead,
}: {
  zoom?: number;
  /** Open the night, in order, in the board's reader (once solved). */
  onRead?: () => void;
}) {
  const g = useGame();
  const solved = g.flags.includes(revealedFlag(NIGHT_IN_ORDER));
  const chain = solved ? [...nightOrder] : g.corkString;
  const state = solved ? ({ kind: "right" } as const) : stringState(chain);
  const loose = chain[chain.length - 1];
  const [drag, setDrag] = useState<{
    from: string;
    x: number;
    y: number;
    id: number;
  } | null>(null);
  const dragged = useRef(false);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!(NIGHT_STRIP in g.openedFiles)) g.openEvidence(NIGHT_STRIP);
  }, []);

  const tie = (id: string) => {
    if (solved) return;
    g.tieString(id);
  };
  const local = (e: ReactPointerEvent) => {
    const r = strip.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
  };
  const path = chain
    .map((id, i) => {
      const [x, y] = knot(id);
      return `${i ? "L" : "M"}${x} ${y}`;
    })
    .join("");

  return (
    <div
      className={`night-strip${solved ? " solved" : ""}`}
      ref={strip}
      style={{ top: STRIP_TOP, left: STRIP_LEFT }}
      role="group"
      aria-label="My cards: the night of Feb 6–7"
    >
      <h3 className="night-label">the night of Feb 6–7 · my cards</h3>
      <svg className="night-strings" aria-hidden="true">
        {chain.length > 1 && <path d={path} />}
        {drag &&
          (() => {
            const [x, y] = knot(drag.from);
            return (
              <line className="pulling" x1={x} y1={y} x2={drag.x} y2={drag.y} />
            );
          })()}
      </svg>
      {nightCards.map((card) => {
        const at = chain.indexOf(card.id);
        const box = cardBox(card.id);
        return (
          <button
            key={card.id}
            className={`night-card${at >= 0 ? " strung" : ""}${
              card.id === loose && !solved ? " loose" : ""
            }`}
            data-night={card.id}
            style={{ left: box.left, top: box.top }}
            aria-disabled={solved || undefined}
            aria-label={`${card.text}. Seen in ${card.seenIn}.${
              solved ? ` ${nightTime(card.id)}.` : ""
            } ${
              at >= 0
                ? `Card ${at + 1} on the string${card.id === loose && !solved ? ", the loose end" : ""}.`
                : "Not on the string."
            }`}
            onPointerDown={(e) => {
              dragged.current = false;
              if (solved || e.button !== 0 || !canDragFrom(chain, card.id))
                return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag({ from: card.id, ...local(e), id: e.pointerId });
            }}
            onPointerMove={(e) => {
              if (!drag || drag.id !== e.pointerId) return;
              dragged.current = true;
              setDrag({ ...drag, ...local(e) });
            }}
            onPointerUp={(e) => {
              if (!drag || drag.id !== e.pointerId) return;
              const target = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest<HTMLElement>("[data-night]")?.dataset.night;
              setDrag(null);
              if (!dragged.current || !target || target === drag.from) return;
              if (!chain.length) tie(drag.from);
              tie(target);
            }}
            onPointerCancel={() => setDrag(null)}
            onClick={() => {
              // A drag that ended on another card has already tied it.
              if (dragged.current) {
                dragged.current = false;
                return;
              }
              tie(card.id);
            }}
          >
            <i className="pin-head" />
            <p>{card.text}</p>
            <small>{card.seenIn}</small>
            {solved && <b className="night-time">{nightTime(card.id)}</b>}
          </button>
        );
      })}
      <div className="night-controls">
        <p role="status" aria-live="polite" className={`night-status ${state.kind}`}>
          {stringMessage(state, loose)}
        </p>
        {solved ? (
          <button onClick={() => onRead?.()}>Read it in order</button>
        ) : (
          <>
            <button disabled={!chain.length} onClick={() => g.untieString()}>
              Undo last string
            </button>
            <button disabled={!chain.length} onClick={() => g.clearString()}>
              Take the string down
            </button>
          </>
        )}
      </div>
    </div>
  );
}
