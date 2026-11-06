import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { visibleContent } from "../../content";
import Scene from "../../engine/procedural/Scene";
import { EvidenceReader } from "../AppRouter";
import { openContext, startPinDrag } from "../../engine/os/ContextMenu";
export default function Snapshots() {
  const g = useGame(),
    [album, setAlbum] = useState("All"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [info, setInfo] = useState(false);
  const all = visibleContent("Snapshots", g.chapter, g.flags),
    items = all.filter(
      (i) =>
        (album === "All" || i.folder === album) &&
        `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
    ),
    current = all.find((i) => i.id === selected);
  const scene = (id: string, kind?: string) =>
    kind ||
    (/CHIP/.test(id)
      ? "chip"
      : /PHOTO/.test(id)
        ? "portrait"
        : /DOODLE/.test(id)
          ? "doodle"
          : "coffee");
  return (
    <div className="app-list-layout">
      <div className="app-toolbar">
        <button onClick={() => setSelected("")}>← Albums</button>
        <input
          data-app-search
          aria-label="Search photographs"
          placeholder="Search captions…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="local-label">{all.length} MEMORIES</span>
      </div>
      <div className="split-app">
        <aside className="app-sidebar">
          <h3>Snapshots</h3>
          {[
            "All",
            "Favorites",
            "Low Tide",
            "Professor",
            "Port Ellery Research",
          ].map((a) => (
            <button
              key={a}
              className={a === album ? "selected" : ""}
              onClick={() => {
                setAlbum(a);
                setSelected("");
              }}
            >
              {a}
            </button>
          ))}
          <small>{g.photosTagged.length} kept for family</small>
        </aside>
        <div className="gallery-pane">
          {current ? (
            <>
              <div className="photo-tools">
                <button onClick={() => g.tag(current.id, "Keep for Family")}>
                  {g.photosTagged.includes(current.id)
                    ? "✓ Kept for Family"
                    : "Keep for Family"}
                </button>
                <button onClick={() => setInfo(!info)}>Info / EXIF</button>
              </div>
              <div
                className="polaroid large"
                draggable
                onDragStart={(e) => startPinDrag(e, current)}
                onContextMenu={(e) => openContext(e, current)}
              >
                <Scene
                  scene={scene(current.id, current.scene)}
                  seed={current.id === "E_TESS_PHOTO" ? "Tess" : current.id}
                  width={400}
                />
                <p>{current.body}</p>
              </div>
              {info && (
                <dl className="photo-info">
                  {Object.entries(
                    current.meta || {
                      Camera: "BramblePhone",
                      Date: current.date,
                      Subject: current.body,
                    },
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <EvidenceReader item={current} />
            </>
          ) : (
            <div className="photo-grid">
              {items.map((photo, i) => (
                <article
                  className="polaroid"
                  key={photo.id}
                  style={{ rotate: `${(i % 3) - 1}deg` }}
                >
                  <button
                    className="photo-open"
                    draggable
                    onDragStart={(e) => startPinDrag(e, photo)}
                    onContextMenu={(e) => openContext(e, photo)}
                    onClick={() => {
                      setSelected(photo.id);
                      g.openEvidence(photo.id);
                    }}
                  >
                    <Scene
                      scene={scene(photo.id, photo.scene)}
                      seed={photo.id === "E_TESS_PHOTO" ? "Tess" : photo.id}
                      width={160}
                    />
                    <span>{photo.body.slice(0, 58)}</span>
                  </button>
                  <footer>
                    <small>{photo.title}</small>
                    <button
                      title="Keep for Family"
                      className={
                        g.photosTagged.includes(photo.id) ? "kept" : ""
                      }
                      onClick={() => g.tag(photo.id, "Keep for Family")}
                    >
                      {g.photosTagged.includes(photo.id) ? "✓" : "+"}
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
