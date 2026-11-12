import { PointerEvent as ReactPointerEvent, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { survivesWipe } from "../../content";
import { EvidenceReader } from "../AppRouter";
import { ContentItem } from "../../content/types";
import {
  clickTarget,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import Scene from "../../engine/procedural/Scene";
import { isRevealed, Knowledge } from "../../content/reveal";
import {
  CORK_COL,
  CORK_MARGIN,
  CORK_ROW,
  CorkCard,
  corkCards,
  corkPhoto,
  corkStrings,
  NIGHT_IN_ORDER,
  nightStripShown,
  visibleCorkCards,
} from "../../content/corkboard";
import { contentById } from "../../content";
import { NightStrip, STRIP_BOARD_HEIGHT } from "./NightStrip";
export default function Corkboard() {
  const g = useGame(),
    [zoom, setZoom] = useState(1),
    [selected, setSelected] = useState("");
  return (
    <div className="corkboard-app">
      <div className="app-toolbar">
        <h3>Wren’s research</h3>
        <button
          aria-label="Zoom out"
          disabled={zoom <= MIN_ZOOM + 0.001}
          onClick={() => setZoom(stepZoom(zoom, -1))}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM - 0.001}
          onClick={() => setZoom(stepZoom(zoom, 1))}
        >
          +
        </button>
        <span className="local-label">
          {Math.round(zoom * 100)}% ·{" "}
          {nightStripShown(g) ? "HER CARDS READ-ONLY" : "READ-ONLY"}
        </span>
      </div>
      {selected === NIGHT_IN_ORDER ? (
        <>
          <button onClick={() => setSelected("")}>← Board</button>
          <EvidenceReader item={contentById[NIGHT_IN_ORDER]} />
        </>
      ) : selected &&
        boardCards(g, g.wipeSeconds).some((c) => c.id === selected) ? (
        <>
          <button onClick={() => setSelected("")}>← Board</button>
          <EvidenceReader item={corkItem(selected)} />
        </>
      ) : (
        <PanViewport>
          <CorkSurface
            knowledge={g}
            wipeSeconds={g.wipeSeconds}
            zoom={zoom}
            onCard={(card) => setSelected(card.id)}
          >
            {nightStripShown(g) && survivesWipe(NIGHT_ITEM, g.wipeSeconds) && (
              <NightStrip
                zoom={zoom}
                onRead={() => setSelected(NIGHT_IN_ORDER)}
              />
            )}
          </CorkSurface>
        </PanViewport>
      )}
    </div>
  );
}
export const MIN_ZOOM = 0.7,
  MAX_ZOOM = 1.5;
/** One zoom step in or out, kept to tenths inside the allowed range. */
export function stepZoom(zoom: number, by: 1 | -1) {
  const next = Math.round((zoom + by * 0.1) * 10) / 10;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
}
/** Pixels the pointer must travel before a press on the board becomes a pan. */
export const PAN_THRESHOLD = 3;
type PanStart = { x: number; y: number; left: number; top: number };
/** Where the viewport should scroll to while the board is dragged. */
export function panScroll(start: PanStart, x: number, y: number) {
  return {
    left: Math.max(0, start.left - (x - start.x)),
    top: Math.max(0, start.top - (y - start.y)),
  };
}
/** Only empty board space starts a pan; cards keep their own drag and click. */
export function startsPan(target: Element | null) {
  return !target?.closest(".cork-card, button, a, input, textarea");
}
/**
 * The scrolling cork viewport. Dragging empty board space pans it, the
 * scrollbars still work, and arrow keys scroll it once it has focus.
 */
function PanViewport({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null),
    pan = useRef<(PanStart & { id: number; moved: boolean }) | null>(null),
    [panning, setPanning] = useState(false);
  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pan.current || pan.current.id !== e.pointerId) return;
    if (box.current?.hasPointerCapture(e.pointerId))
      box.current.releasePointerCapture(e.pointerId);
    pan.current = null;
    setPanning(false);
  };
  return (
    <div
      ref={box}
      className={`cork-viewport${panning ? " panning" : ""}`}
      tabIndex={0}
      role="region"
      aria-label="Research board. Drag empty space or use the arrow keys to move around."
      onPointerDown={(e) => {
        if (e.button !== 0 || !box.current) return;
        if (!startsPan(e.target as Element)) return;
        pan.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          left: box.current.scrollLeft,
          top: box.current.scrollTop,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        const p = pan.current;
        if (!p || p.id !== e.pointerId || !box.current) return;
        if (
          !p.moved &&
          Math.hypot(e.clientX - p.x, e.clientY - p.y) < PAN_THRESHOLD
        )
          return;
        if (!p.moved) {
          p.moved = true;
          box.current.setPointerCapture(e.pointerId);
          setPanning(true);
        }
        const to = panScroll(p, e.clientX, e.clientY);
        box.current.scrollLeft = to.left;
        box.current.scrollTop = to.top;
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {children}
    </div>
  );
}
/** Every card opens the same reader: the card itself, or the file pinned behind it. */
export function corkItem(cardId: string): ContentItem {
  const card = corkCards.find((c) => c.id === cardId)!;
  if (card.opens) return evidenceById[card.opens];
  return {
    id: "cork_" + card.id,
    title: card.title,
    app: "Corkboard",
    chapter: 0,
    folder: "Research board",
    date: "2026-02-03",
    body: card.body,
  };
}
const centre = (c: CorkCard) => [
  CORK_MARGIN + c.col * CORK_COL + 115,
  CORK_MARGIN + c.row * CORK_ROW + 72,
];
/**
 * Cards on the board now: revealed ones, less those the remote wipe has
 * taken (each card leaves with the batch of the item it opens).
 */
export function boardCards(
  knowledge: Knowledge,
  wipeSeconds: number | null = null,
): CorkCard[] {
  return visibleCorkCards(knowledge).filter((c) =>
    survivesWipe(corkItem(c.id), wipeSeconds),
  );
}
/** The board photograph is local data too. */
const BOARD_PHOTO = { id: "cork_photo", folder: "Research board" };
/** The player's cards are on the same board, and go with it. */
const NIGHT_ITEM = { id: "cork_night_strip", folder: "Research board" };
export function CorkSurface({
  knowledge,
  wipeSeconds = null,
  zoom = 1,
  onCard,
  children,
}: {
  knowledge: Knowledge;
  /** The player's own strip along the bottom (it pans and zooms with the board). */
  children?: React.ReactNode;
  /** Seconds left on the remote wipe, if it is running. */
  wipeSeconds?: number | null;
  zoom?: number;
  onCard?: (card: CorkCard) => void;
}) {
  const cards = boardCards(knowledge, wipeSeconds),
    byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const path = corkStrings
    .filter(([a, b]) => byId[a] && byId[b])
    .map(([a, b]) => {
      const [x1, y1] = centre(byId[a]),
        [x2, y2] = centre(byId[b]);
      return `M${x1} ${y1}L${x2} ${y2}`;
    })
    .join("");
  return (
    <div
      className="cork-surface"
      style={{
        transform: `scale(${zoom})`,
        transformOrigin: "top left",
        ...(children ? { height: STRIP_BOARD_HEIGHT } : {}),
      }}
    >
      <svg className="strings" viewBox="0 0 1130 860">
        <path d={path} stroke="#aa495f" fill="none" strokeWidth="2" />
      </svg>
      {cards.map((card, i) => (
        <button
          className="cork-card"
          key={card.id}
          data-card={card.id}
          style={{
            left: CORK_MARGIN + card.col * CORK_COL,
            top: CORK_MARGIN + card.row * CORK_ROW,
            rotate: `${i % 2 ? 3 : -3}deg`,
          }}
          draggable
          onDragStart={(e) => startPinDrag(e, corkItem(card.id))}
          onContextMenu={(e) =>
            openContext(e, corkItem(card.id), clickTarget(e))
          }
          onClick={() => onCard?.(card)}
        >
          <i className="pin-head" />
          <h3>{card.title}</h3>
          <p>{card.body}</p>
        </button>
      ))}
      {isRevealed(corkPhoto.when, knowledge) &&
        survivesWipe(BOARD_PHOTO, wipeSeconds) && (
          <div className="board-photo">
            <Scene scene="jetty" seed="research" width={160} />
          </div>
        )}
      {children}
    </div>
  );
}
