import { useEffect, useMemo, useState } from "react";
import { useGame } from "../state/store";
import { triggers } from "../systems/triggers";
import { chapterTitle } from "../../content/chapters";
import { nextFlickerDelay } from "./schedule";
import { climaxFlickerDelay, climaxStage } from "./climax";

let grainTile: string | null = null;
/** A 128 px tile of soft grey noise, drawn once. */
function noiseTile() {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c.toDataURL();
  return grainTile;
}

/**
 * Film grain from corruption level 3: a faint noise tile that jumps to a
 * new offset a few times a second (compositor-only transform steps). Still
 * under Reduce Motion or Reduce Flashing.
 */
export function FilmGrain() {
  const level = useGame((s) => s.corruption),
    still = useGame(
      (s) => s.settings.reduceMotion || s.settings.reduceFlashing,
    );
  const tile = useMemo(() => (level >= 3 ? noiseTile() : null), [level]);
  if (!tile) return null;
  return (
    <div className="film-grain" aria-hidden="true">
      <div
        className={still ? "still" : undefined}
        style={{ backgroundImage: `url(${tile})` }}
      />
    </div>
  );
}

/**
 * The wallpaper flicker: one frame where it turns darker (level 1+, every
 * 90–180 s), and on the story beat that asks for it. In the wipe's first
 * stage the flickers come every 6–12 s (vfx/climax.ts; 20–30 s with Reduce
 * Flashing). Reduce Flashing turns it into a slow dimming. Rendered just
 * above the wallpaper, under the icons.
 */
export function WallpaperFlicker() {
  const level = useGame((s) => s.corruption),
    gentle = useGame((s) => s.settings.reduceFlashing),
    climax = useGame((s) => climaxStage(s.wipeSeconds)),
    [on, setOn] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const plan = () => {
      const ms =
        climaxFlickerDelay(climax, gentle) ?? nextFlickerDelay(level);
      if (ms === null) return;
      timer = setTimeout(() => {
        setOn((n) => n + 1);
        plan();
      }, ms);
    };
    plan();
    const off = triggers.subscribe((e) => {
      if (e.type === "setPiece" && e.id === "flicker") setOn((n) => n + 1);
    });
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [level, climax, gentle]);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!on) return;
    setShown(true);
    // One frame at 60 fps (two to be sure it paints); a slow dim otherwise.
    const t = setTimeout(() => setShown(false), gentle ? 1600 : 34);
    return () => clearTimeout(t);
  }, [on]);
  if (!shown) return null;
  return (
    <div
      className={`wallpaper-flicker ${gentle ? "gentle" : ""}`}
      aria-hidden="true"
    />
  );
}

/** How long a chapter title card stays. */
export const CHAPTER_CARD_MS = 3400;

/** A title card between chapters (the chapter's own title, nothing more). */
export function ChapterCard() {
  const reduce = useGame((s) => s.settings.reduceMotion),
    [chapter, setChapter] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const off = triggers.subscribe((e) => {
      if (e.type !== "chapterChanged") return;
      clearTimeout(timer);
      setChapter(Number(e.id));
      timer = setTimeout(() => setChapter(null), CHAPTER_CARD_MS);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);
  if (chapter === null) return null;
  const [number, name] = chapterTitle(chapter).split(" — ");
  return (
    <div
      className="chapter-card"
      role="status"
      // Reduce Motion: no rise or fade, the card simply shows and goes.
      style={
        reduce
          ? { animation: "none" }
          : { animationDuration: `${CHAPTER_CARD_MS}ms` }
      }
    >
      <small>{number}</small>
      <strong>{name}</strong>
    </div>
  );
}
