/** Pure pixel primitives shared by the unconnected art-next asset library. */
export type Sprite = { palette: Record<string, string | null>; rows: string[] };
export const TOKENS = {
  cream: '#fff6ec', blush: '#f7c6d0', lilac: '#cdb8f0', mint: '#bde8d4',
  sky: '#b9ddf5', butter: '#ffe7a3', peach: '#ffc9a8', ink: '#3b2e4a',
  plum: '#5c3f6b', hotpink: '#ff6fa3', blood: '#c8243b', bruise: '#2a1b33', static: '#7cffb2',
} as const;
export function mix(a: string, b: string, amount: number): string {
  const k = Math.max(0, Math.min(1, amount));
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
}
/** Shadow, base, light, specular. Warm lights; plum shadows instead of black. */
export function ramp(base: string): readonly [string, string, string, string] {
  return [mix(base, TOKENS.plum, .30), base, mix(base, TOKENS.cream, .45), mix(base, '#ffffff', .72)];
}
export class PixelGrid {
  readonly pixels: (string | null)[][];
  constructor(readonly width: number, readonly height: number) {
    this.pixels = Array.from({ length: height }, () => Array<string | null>(width).fill(null));
  }
  pixel(x: number, y: number, color: string | null) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y][x] = color;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, color: string | null) {
    const left = Math.round(x), top = Math.round(y);
    for (let py = top; py < top + Math.round(h); py++) for (let px = left; px < left + Math.round(w); px++) this.pixel(px, py, color);
    return this;
  }
  line(x1: number, y1: number, x2: number, y2: number, color: string | null) {
    x1 = Math.round(x1); y1 = Math.round(y1); x2 = Math.round(x2); y2 = Math.round(y2);
    const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1), sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.pixel(x1, y1, color); if (x1 === x2 && y1 === y2) break;
      const e = 2 * err; if (e >= dy) { err += dy; x1 += sx; } if (e <= dx) { err += dx; y1 += sy; }
    }
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string | null) {
    for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) for (let x = Math.ceil(cx - rx); x <= Math.floor(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.pixel(x, y, color);
    }
    return this;
  }
  polygon(points: readonly (readonly [number, number])[], color: string | null) {
    const low = Math.floor(Math.min(...points.map(p => p[1]))), high = Math.ceil(Math.max(...points.map(p => p[1])));
    for (let y = low; y <= high; y++) {
      const intersections: number[] = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i], b = points[j];
        if ((a[1] > y + .5) !== (b[1] > y + .5)) intersections.push(a[0] + (y + .5 - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i + 1 < intersections.length; i += 2) this.rect(Math.ceil(intersections[i] - .5), y, Math.floor(intersections[i + 1] - .5) - Math.ceil(intersections[i] - .5) + 1, 1, color);
    }
    for (let i = 0; i < points.length; i++) this.line(...points[i], ...points[(i + 1) % points.length], color);
    return this;
  }
  sprite(): Sprite {
    const palette: Record<string, string | null> = { '.': null }, codes = new Map<string, string>();
    const rows = this.pixels.map(row => row.map(color => {
      if (color === null) return '.';
      if (!codes.has(color)) { const code = String.fromCharCode(0x100 + codes.size); codes.set(color, code); palette[code] = color; }
      return codes.get(color)!;
    }).join(''));
    return { palette, rows };
  }
}
export function paintSprite(ctx: { fillStyle: string | CanvasGradient | CanvasPattern; fillRect(x: number, y: number, w: number, h: number): void }, sprite: Sprite, x = 0, y = 0) {
  sprite.rows.forEach((row, py) => [...row].forEach((key, px) => {
    const color = sprite.palette[key]; if (color) { ctx.fillStyle = color; ctx.fillRect(x + px, y + py, 1, 1); }
  }));
}
export function spriteSvg(sprite: Sprite): string {
  const rects = sprite.rows.flatMap((row, y) => [...row].map((key, x) => sprite.palette[key] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${sprite.palette[key]}"/>` : '')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sprite.rows[0].length}" height="${sprite.rows.length}" shape-rendering="crispEdges">${rects}</svg>`;
}
