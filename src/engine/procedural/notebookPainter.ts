/** Shared pen drawing, on an integer grid, for photographed and printed paper. */
export function paintLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
) {
  const r = (a: number, b: number, w: number, h: number) =>
    ctx.fillRect(x + a, y + b, w, h);
  ctx.fillStyle = "#5c3f6b";
  // Crooked hanging handle, chimney and flared roof.
  for (const rect of [
    [13, 0, 7, 2],
    [11, 2, 2, 6],
    [19, 2, 2, 3],
    [20, 5, 2, 5],
    [12, 10, 10, 3],
    [9, 13, 16, 2],
    [6, 15, 22, 2],
    [4, 17, 26, 2],
    [7, 19, 2, 27],
    [25, 19, 2, 27],
    [9, 44, 16, 2],
    [5, 46, 24, 3],
    [3, 49, 28, 2],
    // Three short rays above the flame, inside the glass housing.
    [12, 25, 2, 4],
    [17, 23, 2, 5],
    [22, 25, 2, 4],
    // A tapered flame and wick distinguish the lantern from a keyhole.
    [17, 31, 2, 3],
    [15, 34, 6, 3],
    [14, 37, 8, 3],
    [15, 40, 6, 2],
    [17, 42, 2, 2],
  ])
    r(...(rect as [number, number, number, number]));
}

export function paintNotebook(ctx: CanvasRenderingContext2D, margin = false) {
  const r = (c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  r("#b39189", 0, 0, 160, 120);
  r("#5c3f6b", 20, 9, 126, 107);
  r("#fff6ec", 16, 5, 126, 107);
  r("#e4d5df", 16, 5, 6, 107);
  for (let y = 24; y < 108; y += 12) r("#b9ddf5", 23, y, 115, 1);
  r("#f7c6d0", margin ? 96 : 40, 9, 1, 99);
  for (let y = 14; y < 104; y += 18) {
    r("#5c3f6b", 12, y, 11, 2);
    r("#fff6ec", 13, y, 6, 1);
  }
  // Quiet handwritten marks stay separate from the drawing and reading area.
  for (let row = 0; row < 6; row++) {
    const x = margin ? 29 : 88,
      y = 32 + row * 12;
    r("#5c3f6b", x, y, margin ? 54 : 37, 1);
    r("#5c3f6b", x + 3, y - 2, 7, 1);
  }
  paintLantern(ctx, margin ? 103 : 48, 43);
  r("#f7c6d0", 133, 5, 9, 9);
  r("#fff6ec", 133, 5, 4, 4);
}
