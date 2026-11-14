/**
 * Trailer / screenshot mode. Only available in debug builds or when the
 * game was launched with --capture; a packaged release never offers it.
 * Ctrl+Shift+T hides the cursor and every HUD layer, Ctrl+Shift+L loops the
 * ending set piece that is playing, Ctrl+Shift+J jumps to the next one.
 */
export function trailerAllowed(v: {
  debug?: boolean;
  capture?: boolean;
}): boolean {
  return v.debug === true || v.capture === true;
}

/** The set piece after `current` in `ids`, wrapping; the first when none. */
export function nextSetPiece<T extends string>(
  ids: readonly T[],
  current: T | null,
): T | null {
  if (ids.length === 0) return null;
  const i = current === null ? -1 : ids.indexOf(current);
  return ids[(i + 1) % ids.length];
}
