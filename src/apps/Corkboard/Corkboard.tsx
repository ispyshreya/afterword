import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { evidenceById } from "../../content/evidence";
import { EvidenceReader } from "../AppRouter";
import Scene from "../../engine/procedural/Scene";
export default function Corkboard() {
  const g = useGame(),
    [zoom, setZoom] = useState(1),
    [selected, setSelected] = useState("");
  const cards = [
    [
      "Lantern Night",
      "Oct 17, 2009. Wharf Row. A girl. A bike. A man in the water.",
    ],
    ["bike found", "Wharf Row jetty. 10/18/09. Nobody saw her leave."],
    ["Eli Voss", "The town’s answer. Where is the original witness statement?"],
    ["Voss_jail_log.pdf", "Officer name redacted. Why?"],
    ["Mrs. Brandt", "who pays for Mrs. Brandt’s care home??"],
    ["session notes key", "where the bike was + the year"],
    ["Tomás Reyes", "Union organizer. Not “the other body.” A person."],
    [
      "Talk to Tess",
      "Ask again. Ask gently. Don’t make her a witness before she’s ready.",
    ],
  ];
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
          <EvidenceReader item={evidenceById[selected]} />
        </>
      ) : (
        <div className="cork-viewport">
          <div
            className="cork-surface"
            style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
          >
            <svg className="strings" viewBox="0 0 900 640">
              <path
                d="M110 80L380 100L640 80L420 340L150 310L120 80M420 340L720 350L660 80M150 310L280 550L720 350"
                stroke="#aa495f"
                fill="none"
                strokeWidth="2"
              />
            </svg>
            {cards.map(([title, body], i) => (
              <button
                className="cork-card"
                key={title}
                style={{
                  left: 35 + (i % 3) * 275,
                  top: 35 + Math.floor(i / 3) * 200,
                  rotate: `${i % 2 ? 3 : -3}deg`,
                }}
                onClick={() => {
                  if (i === 3 && g.chapter >= 4) setSelected("E_JAIL_REDACTED");
                  else g.toast(body);
                }}
              >
                <i className="pin-head" />
                <h3>{title}</h3>
                <p>{body}</p>
              </button>
            ))}
            <div className="board-photo">
              <Scene scene="jetty" seed="research" width={160} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
