/**
 * Tiny pixel hearts and stars, drawn in code (boot progress hearts and the
 * SOLVED confetti) so no font glyph stands in for them.
 */
const HEART_ROWS = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
const STAR_ROWS = ["..X..", ".XXX.", "XXXXX", ".XXX.", ".X.X."];
/** One SVG path of 1x1 squares for the X cells of a pixel pattern. */
const pixelPath = (rows: string[]) =>
  rows
    .flatMap((row, y) =>
      [...row].map((c, x) => (c === "X" ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
const HEART_PATH = pixelPath(HEART_ROWS),
  STAR_PATH = pixelPath(STAR_ROWS);

/** A tiny pixel heart or star drawn in the current text colour. */
export function PixelMark({
  shape,
  size = 11,
}: {
  shape: "heart" | "star";
  size?: number;
}) {
  const rows = shape === "heart" ? HEART_ROWS : STAR_ROWS;
  return (
    <svg
      className="pixel-mark"
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      width={size}
      height={(size * rows.length) / rows[0].length}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={shape === "heart" ? HEART_PATH : STAR_PATH} fill="currentColor" />
    </svg>
  );
}
