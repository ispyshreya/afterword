import { useEffect, useRef, useState } from "react";
import { useGame } from "../../engine/state/store";
import { appItems, viewOf } from "../../content/visibility";
import Scene from "../../engine/procedural/Scene";
import { EvidenceReader } from "../AppRouter";
import {
  clickTarget,
  menuOnEnter,
  openContext,
  startPinDrag,
} from "../../engine/os/ContextMenu";
import { hasHiddenWriting, photoArt } from "../../content/media";
import { useSearchReport } from "../../engine/os/useSearchReport";
import { content, revealedFlag } from "../../content";
import { ContentItem } from "../../content/types";
import { newsKey } from "../../content/news";
import { NewsDot, newsProps } from "../../engine/os/NewsDot";
import { ADJUST_TOOL } from "../../content/chapters/ch4";
import {
  Adjust,
  ADJUST_MAX,
  ADJUST_MIN,
  ADJUST_STEP,
  isAdjusted,
  NO_ADJUST,
  READ_SETTINGS,
  writingReadable,
} from "../../engine/procedural/darkPhoto";

/** What a photo turns out to show once it has been read (its words). */
const readingOf = (photo: ContentItem) =>
  content.find((i) => i.readingOf === photo.id);

/**
 * With Reduce Flashing on, the picture follows the sliders gently (a few
 * steps a frame) so a jump from dark to bright never lands in one frame.
 */
export const EASE_PER_FRAME = 4;
export function easeToward(from: number, to: number) {
  return Math.abs(to - from) <= EASE_PER_FRAME
    ? to
    : from + Math.sign(to - from) * EASE_PER_FRAME;
}
function useEased(target: Adjust, gentle: boolean): Adjust {
  const [shown, setShown] = useState(target);
  const frame = useRef(0);
  useEffect(() => {
    if (!gentle) {
      setShown(target);
      return;
    }
    const step = () =>
      setShown((s) => {
        const next = {
          brightness: easeToward(s.brightness, target.brightness),
          contrast: easeToward(s.contrast, target.contrast),
        };
        if (
          next.brightness !== target.brightness ||
          next.contrast !== target.contrast
        )
          frame.current = requestAnimationFrame(step);
        return next;
      });
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [target.brightness, target.contrast, gentle]);
  return gentle ? shown : target;
}

const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`;

/** Snapshots' Adjust panel: two sliders and a reset, all keyboard operable. */
export function AdjustPanel({
  value,
  onChange,
}: {
  value: Adjust;
  onChange: (next: Adjust) => void;
}) {
  const slider = (key: keyof Adjust, name: string) => (
    <label className="adjust-row">
      <span>{name}</span>
      <input
        type="range"
        min={ADJUST_MIN}
        max={ADJUST_MAX}
        step={ADJUST_STEP}
        value={value[key]}
        aria-valuetext={signed(value[key])}
        onChange={(e) => onChange({ ...value, [key]: Number(e.target.value) })}
      />
      <output>{signed(value[key])}</output>
    </label>
  );
  return (
    <fieldset className="adjust-panel">
      <legend>Adjust</legend>
      {slider("brightness", "Brightness")}
      {slider("contrast", "Contrast")}
      <button disabled={!isAdjusted(value)} onClick={() => onChange(NO_ADJUST)}>
        Reset
      </button>
    </fieldset>
  );
}

export default function Snapshots() {
  const g = useGame(),
    [album, setAlbum] = useState("All"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [info, setInfo] = useState(false),
    [adjusting, setAdjusting] = useState(false),
    [adjust, setAdjust] = useState<Adjust>(NO_ADJUST);
  // Shared visibility model (the wipe removes photographs in batches).
  const all = appItems("Snapshots", viewOf(g)),
    items = all.filter(
      (i) =>
        (album === "All" || i.folder === album) &&
        `${i.title} ${i.body}`.toLowerCase().includes(query.toLowerCase()),
    ),
    current = all.find((i) => i.id === selected);
  useSearchReport("Snapshots", query);
  const isNew = (id: string) => g.fresh.includes(newsKey("Snapshots", id));
  // A photo with writing in the dark: its words once read. When its writing
  // reads on screen, Snapshots says so (content/chapters/ch4.ts).
  const words =
      current && hasHiddenWriting(current) ? readingOf(current) : undefined,
    read = !!words && g.flags.includes(revealedFlag(words.id)),
    shown = useEased(adjust, g.settings.reduceFlashing);
  useEffect(() => {
    if (current && words && !read && writingReadable(adjust))
      g.useTool(ADJUST_TOOL, current.id);
  }, [current?.id, adjust.brightness, adjust.contrast, read]);
  const open = (photo: ContentItem) => {
    setSelected(photo.id);
    const known =
      hasHiddenWriting(photo) &&
      g.flags.includes(revealedFlag(readingOf(photo)?.id ?? ""));
    setAdjust(known ? READ_SETTINGS : NO_ADJUST);
    setAdjusting(known);
    g.openEvidence(photo.id);
  };
  const label = !current
    ? undefined
    : hasHiddenWriting(current)
      ? `${current.title}: ${
          writingReadable(shown)
            ? "a notebook page; the pencil writing stands out from the paper"
            : "almost black; the shape of a page is barely there"
        }`
      : `${current.title}: ${current.body}`;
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
            "Screenshots",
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
                <button
                  aria-expanded={adjusting}
                  onClick={() => setAdjusting(!adjusting)}
                >
                  Adjust
                </button>
              </div>
              {adjusting && <AdjustPanel value={adjust} onChange={setAdjust} />}
              <div
                className="polaroid large"
                tabIndex={0}
                draggable
                onDragStart={(e) => startPinDrag(e, current)}
                onContextMenu={(e) => openContext(e, current)}
                onKeyDown={menuOnEnter}
              >
                <Scene
                  {...photoArt(current)}
                  width={480}
                  adjust={shown}
                  label={label}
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
              {words && read && <EvidenceReader item={words} />}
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
                    {...newsProps(isNew(photo.id))}
                    onDragStart={(e) => startPinDrag(e, photo)}
                    onContextMenu={(e) => openContext(e, photo, clickTarget(e))}
                    onClick={() => open(photo)}
                  >
                    <Scene {...photoArt(photo)} width={160} />
                    <span>{photo.body.slice(0, 58)}</span>
                  </button>
                  <footer>
                    <small>
                      {photo.title}
                      {isNew(photo.id) && <NewsDot />}
                    </small>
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
