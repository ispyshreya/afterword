/**
 * The seeded portrait generator (BUILD_SPEC section 4, "Portraits"). A face
 * is built from parts: face shape, skin, hair, eyes, brows, mouth, facial
 * hair, glasses, accessories, clothing, age marks and an optional scar. Who
 * looks like what is content (src/content/portraits.ts); this file only
 * draws a spec. It uses nothing but fillStyle and fillRect, so the same code
 * renders into a canvas in the game and into a pixel grid in tests.
 */

export type FaceShape = "oval" | "heart" | "square" | "long" | "round";
export type HairStyle =
  | "long"
  | "bob"
  | "ponytailBangs"
  | "receding"
  | "short"
  | "slick"
  | "curly"
  | "bald";
export type PortraitSpec = {
  face: FaceShape;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  brows: "straight" | "arched" | "thick";
  browColor: string;
  eyes: "round" | "narrow";
  /** White highlight pixels in the eyes. */
  eyeHighlight: boolean;
  mouth: "smile" | "flat" | "small";
  mustache?: string;
  glasses?: boolean;
  earrings?: string;
  clothing: "tee" | "polo" | "uniform" | "hoodie" | "suit" | "cardigan";
  clothingColor: string;
  /** Lines at the eyes and forehead. */
  older?: boolean;
  /** Crescent scar through the left eyebrow, a 1px #B4566A curve (dark rose, so it reads on skin and as a break in the brow). */
  scar?: boolean;
  /** Forensic age-progression render: grey backdrop, muted colours. */
  sketch?: boolean;
};

/** The scar colour the spec fixes, so the match is visually provable. */
export const SCAR_COLOR = "#b4566a";

/** Minimal drawing surface: a canvas context satisfies it. */
export type PixelTarget = {
  fillStyle: string | CanvasGradient | CanvasPattern;
  fillRect: (x: number, y: number, w: number, h: number) => void;
};

/** Face half-widths per row, from y = 10 (forehead) to y = 33 (chin). */
const FACE_TOP = 10;
const shapes: Record<FaceShape, number[]> = {
  oval: [
    6, 7, 8, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 8, 8, 7, 6, 5, 4,
    3,
  ],
  heart: [
    7, 8, 9, 10, 10, 10, 10, 11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 6, 6, 5, 4, 3,
    2, 2,
  ],
  square: [
    8, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9,
    9, 8, 7, 6,
  ],
  long: [
    6, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 6, 5, 4,
  ],
  round: [
    6, 8, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 6,
    5, 4, 3,
  ],
};
/** Face outline for a shape: half-width at each row (exported for tests). */
export const faceRows = (shape: FaceShape) => shapes[shape];
const CX = 20;

function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** Darken (amount < 0) or lighten a colour. */
export function shade(c: string, amount: number) {
  const [r, g, b] = hex(c);
  const t = amount < 0 ? 0 : 255,
    p = Math.abs(amount);
  return toHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
}
/** Pull a colour toward grey, for the age-progression print. */
function mute(c: string) {
  const [r, g, b] = hex(c),
    grey = 0.3 * r + 0.59 * g + 0.11 * b;
  return toHex(
    r + (grey - r) * 0.55,
    g + (grey - g) * 0.55,
    b + (grey - b) * 0.55,
  );
}

export function drawPortrait(ctx: PixelTarget, spec: PortraitSpec) {
  const col = (c: string) => (spec.sketch ? mute(c) : c);
  const rect = (c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = col(c);
    ctx.fillRect(x, y, w, h);
  };
  const exact = (c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const rows = shapes[spec.face];
  const skin = spec.skin,
    skinShade = shade(skin, -0.18),
    ink = "#3b2e4a";

  if (spec.sketch) {
    // The printout's grey card and a thin border.
    exact("#d9d6dc", 0, 0, 40, 48);
    exact("#b9b3bf", 0, 0, 40, 1);
    exact("#b9b3bf", 0, 47, 40, 1);
  }

  // Hair behind the head.
  const h = spec.hair;
  if (spec.hairStyle === "long") rect(h, CX - 12, 6, 24, 34);
  if (spec.hairStyle === "bob") rect(h, CX - 12, 6, 24, 23);
  if (spec.hairStyle === "curly") rect(h, CX - 12, 5, 24, 18);
  if (spec.hairStyle === "ponytailBangs") {
    rect(h, CX - 11, 6, 22, 16);
    rect(h, CX + 10, 12, 4, 14);
  }

  // Clothing and neck.
  const cloth = spec.clothingColor;
  rect(cloth, 4, 36, 32, 12);
  rect(cloth, 7, 34, 26, 2);
  rect(skin, CX - 4, 30, 8, 6);
  rect(skinShade, CX - 4, 33, 8, 1);
  if (spec.clothing === "polo") {
    rect(shade(cloth, 0.35), CX - 5, 34, 3, 2);
    rect(shade(cloth, 0.35), CX + 2, 34, 3, 2);
    // A tiny mascot logo on the chest.
    rect("#fff6ec", CX + 6, 39, 2, 2);
  }
  if (spec.clothing === "uniform") {
    rect(shade(cloth, -0.25), CX - 1, 36, 2, 12);
    rect("#ffe7a3", CX - 9, 39, 3, 3);
  }
  if (spec.clothing === "suit") {
    rect("#fff6ec", CX - 3, 35, 6, 6);
    rect("#c8243b", CX - 1, 36, 2, 5);
  }
  if (spec.clothing === "hoodie") {
    rect(shade(cloth, -0.15), CX - 8, 34, 16, 2);
    rect("#fff6ec", CX - 3, 37, 1, 4);
    rect("#fff6ec", CX + 2, 37, 1, 4);
  }
  if (spec.clothing === "cardigan") {
    rect(shade(cloth, 0.4), CX - 3, 35, 6, 13);
  }

  // The face, row by row: this is the face shape.
  rows.forEach((hw, i) => rect(skin, CX - hw, FACE_TOP + i, hw * 2, 1));
  // Ears.
  rect(skin, CX - rows[8] - 1, 19, 1, 5);
  rect(skin, CX + rows[8], 19, 1, 5);

  // Hair in front.
  if (spec.hairStyle === "long" || spec.hairStyle === "bob") {
    rect(h, CX - 11, 6, 22, 5);
    // A side part sweeping to the right, leaving the left brow clear.
    rect(h, CX - 2, 11, 12, 3);
    rect(h, CX + 6, 14, 4, 4);
    rect(h, CX - 11, 11, 2, spec.hairStyle === "long" ? 22 : 14);
    rect(h, CX + 9, 11, 2, spec.hairStyle === "long" ? 22 : 14);
  }
  if (spec.hairStyle === "ponytailBangs") {
    rect(h, CX - 11, 6, 22, 6);
    // Bangs down to the eyes, covering both brows.
    rect(h, CX - 10, 12, 20, 6);
    rect(skin, CX - 1, 16, 2, 2);
  }
  if (spec.hairStyle === "short") {
    rect(h, CX - 10, 6, 20, 6);
    rect(h, CX - 11, 9, 2, 10);
    rect(h, CX + 9, 9, 2, 10);
  }
  if (spec.hairStyle === "slick") {
    rect(h, CX - 9, 6, 18, 5);
    rect(shade(h, 0.3), CX - 4, 7, 1, 4);
    rect(h, CX - 10, 9, 2, 8);
    rect(h, CX + 8, 9, 2, 8);
  }
  if (spec.hairStyle === "curly") {
    for (let x = CX - 11; x < CX + 11; x += 3) rect(shade(h, 0.15), x, 5, 2, 2);
    rect(h, CX - 11, 10, 3, 12);
    rect(h, CX + 8, 10, 3, 12);
  }
  if (spec.hairStyle === "receding") {
    // Bare crown, hair only above the ears.
    rect(h, CX - rows[3] - 1, 13, 3, 10);
    rect(h, CX + rows[3] - 2, 13, 3, 10);
    rect(h, CX - rows[0], 10, 3, 3);
    rect(h, CX + rows[0] - 3, 10, 3, 3);
  }

  // Brows (y = 17).
  const bc = spec.browColor;
  const brow = (x: number) => {
    if (spec.brows === "straight") rect(bc, x, 17, 5, 1);
    if (spec.brows === "thick") rect(bc, x, 16, 5, 2);
    if (spec.brows === "arched") {
      rect(bc, x, 17, 1, 1);
      rect(bc, x + 1, 16, 3, 1);
      rect(bc, x + 4, 17, 1, 1);
    }
  };
  if (spec.hairStyle !== "ponytailBangs") {
    brow(CX - 7);
    brow(CX + 3);
  }

  // Eyes (y = 20).
  const eyeH = spec.eyes === "round" ? 3 : 2;
  rect(ink, CX - 6, 20, 3, eyeH);
  rect(ink, CX + 3, 20, 3, eyeH);
  if (spec.eyeHighlight) {
    exact("#fff6ec", CX - 5, 20, 1, 1);
    exact("#fff6ec", CX + 4, 20, 1, 1);
  }
  if (spec.glasses) {
    const g = "#3b2e4a";
    rect(g, CX - 8, 18, 7, 1);
    rect(g, CX - 8, 23, 7, 1);
    rect(g, CX - 8, 18, 1, 6);
    rect(g, CX - 2, 18, 1, 6);
    rect(g, CX + 1, 18, 7, 1);
    rect(g, CX + 1, 23, 7, 1);
    rect(g, CX + 1, 18, 1, 6);
    rect(g, CX + 7, 18, 1, 6);
    rect(g, CX - 1, 20, 2, 1);
  }

  // Age lines.
  if (spec.older) {
    rect(skinShade, CX - 8, 21, 1, 1);
    rect(skinShade, CX + 7, 21, 1, 1);
    rect(skinShade, CX - 4, 13, 8, 1);
    rect(skinShade, CX - 6, 25, 1, 3);
    rect(skinShade, CX + 5, 25, 1, 3);
  }

  // Nose.
  rect(skinShade, CX, 23, 1, 3);
  rect(skinShade, CX - 1, 25, 1, 1);

  // Mustache, mouth.
  if (spec.mustache) rect(spec.mustache, CX - 5, 26, 10, 2);
  const lip = "#9c625d";
  if (spec.mouth === "smile") {
    rect(lip, CX - 3, 29, 6, 1);
    rect(lip, CX - 4, 28, 1, 1);
    rect(lip, CX + 3, 28, 1, 1);
  }
  if (spec.mouth === "flat") rect(lip, CX - 3, 29, 6, 1);
  if (spec.mouth === "small") rect(lip, CX - 2, 29, 4, 1);

  if (spec.earrings) {
    exact(spec.earrings, CX - rows[8] - 1, 25, 1, 2);
    exact(spec.earrings, CX + rows[8], 25, 1, 2);
  }

  // The scar: a crescent through the left eyebrow, never muted.
  if (spec.scar)
    for (const [x, y] of SCAR_PIXELS) exact(SCAR_COLOR, x, y, 1, 1);
}

/** Where the crescent scar sits: a 1px curve crossing the left brow. */
export const SCAR_PIXELS: [number, number][] = [
  [CX - 4, 14],
  [CX - 5, 15],
  [CX - 5, 16],
  [CX - 5, 17],
  [CX - 4, 18],
];

/** A small seeded random spec for people without an authored face. */
export function hashedSpec(seed: string): PortraitSpec {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n >>>= 0;
  const pick = <T>(list: readonly T[], k: number) =>
    list[Math.floor(n / k) % list.length];
  return {
    face: pick(["oval", "square", "long", "round"] as const, 1),
    skin: pick(["#bd8c77", "#925f4f", "#e2b49b", "#a47c65", "#6e4434"], 3),
    hair: pick(["#49415b", "#6e4a38", "#c29666", "#312c36", "#88727c"], 7),
    hairStyle: pick(["short", "long", "curly", "bob", "slick"] as const, 11),
    brows: pick(["straight", "thick", "arched"] as const, 13),
    browColor: "#4e4144",
    eyes: pick(["round", "narrow"] as const, 17),
    eyeHighlight: true,
    mouth: pick(["smile", "small", "flat"] as const, 19),
    glasses: n % 3 === 0,
    clothing: pick(["tee", "hoodie", "cardigan"] as const, 23),
    clothingColor: pick(["#bb7d91", "#a1bfae", "#cdb8f0", "#b9ddf5"], 29),
  };
}
