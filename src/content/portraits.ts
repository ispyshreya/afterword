import { hashedSpec, PortraitSpec } from "../engine/procedural/portrait";

/**
 * Who looks like what. Every portrait in the game (People cards, chat
 * avatar, photos, printed pictures, reveal overlays, video frames) is drawn
 * from one of these specs, chosen by seed name. Two specs that share a face
 * shape and a scar are the same person at different times; they are never
 * pixel-identical.
 */
const wren: PortraitSpec = {
  face: "oval",
  skin: "#bd8c77",
  hair: "#744636",
  hairStyle: "long",
  brows: "straight",
  browColor: "#5a3a30",
  eyes: "round",
  eyeHighlight: true,
  mouth: "smile",
  clothing: "tee",
  clothingColor: "#bb7d91",
};

/** Face shape and scar shared by the producer and the age-progressed print. */
const producerFace = { face: "heart", skin: "#d8a98c", scar: true } as const;

const tess: PortraitSpec = {
  ...producerFace,
  hair: "#2f2833",
  hairStyle: "bob",
  brows: "arched",
  browColor: "#3b2e4a",
  eyes: "narrow",
  eyeHighlight: true,
  mouth: "flat",
  earrings: "#ffe7a3",
  clothing: "tee",
  clothingColor: "#9696b3",
};

const ageProgressed: PortraitSpec = {
  ...producerFace,
  hair: "#684536",
  hairStyle: "long",
  brows: "arched",
  browColor: "#5a3a30",
  eyes: "narrow",
  eyeHighlight: false,
  mouth: "small",
  clothing: "tee",
  clothingColor: "#b9b3bf",
  sketch: true,
};

/** The 2009 school photograph: bangs over the brows, a younger face. */
const schoolPhoto: PortraitSpec = {
  face: "round",
  skin: "#d8a98c",
  hair: "#684536",
  hairStyle: "ponytailBangs",
  brows: "arched",
  browColor: "#5a3a30",
  eyes: "round",
  eyeHighlight: true,
  mouth: "smile",
  clothing: "hoodie",
  clothingColor: "#f7c6d0",
};

/** The supervisor's face; the 2010 photo shares its shape, darker and younger. */
const supervisorFace = { face: "square", skin: "#d9b5a2" } as const;
const supervisor: PortraitSpec = {
  ...supervisorFace,
  hair: "#79747f",
  hairStyle: "receding",
  brows: "thick",
  browColor: "#8a838d",
  eyes: "round",
  eyeHighlight: true,
  mouth: "smile",
  mustache: "#b0a5ae",
  clothing: "polo",
  clothingColor: "#90bca7",
  older: true,
};
/** Chapter 6 on: the smile goes flat and the eyes lose their highlights. */
const supervisorAfter: PortraitSpec = {
  ...supervisor,
  eyeHighlight: false,
  mouth: "flat",
};
const officer2010: PortraitSpec = {
  ...supervisorFace,
  hair: "#4e4144",
  hairStyle: "short",
  brows: "thick",
  browColor: "#4e4144",
  eyes: "round",
  eyeHighlight: true,
  mouth: "flat",
  mustache: "#4e4144",
  clothing: "uniform",
  clothingColor: "#4d5a7a",
};

const founder: PortraitSpec = {
  face: "long",
  skin: "#e2b49b",
  hair: "#c29666",
  hairStyle: "slick",
  brows: "straight",
  browColor: "#8d6951",
  eyes: "narrow",
  eyeHighlight: true,
  mouth: "small",
  clothing: "suit",
  clothingColor: "#3d354d",
};

const specs: Record<string, PortraitSpec> = {
  wren,
  tess,
  ageProgressed,
  schoolPhoto,
  supervisor,
  supervisorAfter,
  officer2010,
  founder,
  devan: {
    face: "oval",
    skin: "#a47c65",
    hair: "#312c36",
    hairStyle: "curly",
    brows: "thick",
    browColor: "#312c36",
    eyes: "round",
    eyeHighlight: true,
    mouth: "small",
    clothing: "tee",
    clothingColor: "#e8c1b5",
  },
  owen: {
    face: "square",
    skin: "#d8a98c",
    hair: "#684536",
    hairStyle: "short",
    brows: "thick",
    browColor: "#5a3a30",
    eyes: "narrow",
    eyeHighlight: true,
    mouth: "flat",
    clothing: "uniform",
    clothingColor: "#b59c72",
  },
  priya: {
    face: "oval",
    skin: "#925f4f",
    hair: "#1f1a22",
    hairStyle: "long",
    brows: "straight",
    browColor: "#1f1a22",
    eyes: "round",
    eyeHighlight: true,
    mouth: "small",
    glasses: true,
    clothing: "cardigan",
    clothingColor: "#a1bfae",
  },
  lena: {
    face: "oval",
    skin: "#6e4434",
    hair: "#241d26",
    hairStyle: "curly",
    brows: "straight",
    browColor: "#241d26",
    eyes: "round",
    eyeHighlight: true,
    mouth: "smile",
    glasses: true,
    clothing: "cardigan",
    clothingColor: "#f4eef2",
  },
  diane: {
    face: "oval",
    skin: "#bd8c77",
    hair: "#b8b0b8",
    hairStyle: "bob",
    brows: "straight",
    browColor: "#8a838d",
    eyes: "round",
    eyeHighlight: true,
    mouth: "smile",
    glasses: true,
    clothing: "cardigan",
    clothingColor: "#cdb8f0",
    older: true,
  },
  reyes: {
    face: "square",
    skin: "#a8735c",
    hair: "#2b2328",
    hairStyle: "short",
    brows: "thick",
    browColor: "#2b2328",
    eyes: "round",
    eyeHighlight: true,
    mouth: "smile",
    mustache: "#2b2328",
    clothing: "tee",
    clothingColor: "#7f9fb8",
  },
  voss: {
    face: "long",
    skin: "#e2b49b",
    hair: "#9a7a52",
    hairStyle: "short",
    brows: "straight",
    browColor: "#6e5a40",
    eyes: "round",
    eyeHighlight: true,
    mouth: "small",
    clothing: "tee",
    clothingColor: "#a1bfae",
  },
};

/** Seed names used across the game, mapped to the face they draw. */
const aliases: Record<string, keyof typeof specs> = {
  Wren: "wren",
  "Wren Castellano": "wren",
  Tess: "tess",
  "Tess Albright": "tess",
  CallieAged: "ageProgressed",
  Callie: "schoolPhoto",
  "Callie Brandt": "schoolPhoto",
  Marcus: "supervisor",
  "Marcus Hale": "supervisor",
  MarcusAfter: "supervisorAfter",
  Dunleavy: "officer2010",
  Kessler: "founder",
  "Daniel Kessler": "founder",
  "Devan Roche": "devan",
  "Owen Brandt": "owen",
  "Priya Nand": "priya",
  "Dr. Lena Okafor": "lena",
  "Diane Castellano": "diane",
  "Tomás Reyes": "reyes",
  "Eli Voss": "voss",
};

/** The spec a portrait seed draws. Unknown seeds get a stable random face. */
export function portraitSpec(seed: string): PortraitSpec {
  const key = aliases[seed];
  return key ? specs[key] : hashedSpec(seed);
}

/** Every authored face, by seed (used by tests and the portrait sheet). */
export const portraitSeeds = Object.keys(aliases);
