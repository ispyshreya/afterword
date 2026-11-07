import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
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
  visibleCorkCards,
} from "../../content/corkboard";
export default function Corkboard() {
  const g = useGame(),
    [zoom, setZoom] = useState(1),
    [selected, setSelected] = useState("");
  return (
    <div className="corkboard-app">
      <div className="app-toolbar">
        <h3>Wren’s research</h3>
        <button onClick={() => setZoom(Math.max(0.7, zoom - 0.1))}>−</button>
        <button onClick={() => setZoom(Math.min(1.5, zoom + 0.1))}>+</button>
        <span className="local-label">
          {Math.round(zoom * 100)}% · READ-ONLY
        </span>
      </div>
      {selected ? (
        <>
          <button onClick={() => setSelected("")}>← Board</button>
          <EvidenceReader item={corkItem(selected)} />
        </>
      ) : (
        <div className="cork-viewport">
          <CorkSurface
            knowledge={g}
            zoom={zoom}
            onCard={(card) => setSelected(card.id)}
          />
        </div>
      )}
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
export function CorkSurface({
  knowledge,
  zoom = 1,
  onCard,
}: {
  knowledge: Knowledge;
  zoom?: number;
  onCard?: (card: CorkCard) => void;
}) {
  const cards = visibleCorkCards(knowledge),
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
      style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
    >
      <svg className="strings" viewBox="0 0 1130 660">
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
          onContextMenu={(e) => openContext(e, corkItem(card.id), clickTarget(e))}
          onClick={() => onCard?.(card)}
        >
          <i className="pin-head" />
          <h3>{card.title}</h3>
          <p>{card.body}</p>
        </button>
      ))}
      {isRevealed(corkPhoto.when, knowledge) && (
        <div className="board-photo">
          <Scene scene="jetty" seed="research" width={160} />
        </div>
      )}
    </div>
  );
}
