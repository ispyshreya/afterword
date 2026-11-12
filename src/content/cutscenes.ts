import type { EndingId } from "./endings";
import { shotsFor, type Shot } from "../engine/vfx/cutscene";
import type { PortraitSpec } from "../engine/procedural/portrait";
import { portraitSpec } from "./portraits";

/**
 * The epilogue cutscenes, one shot list per ending (BUILD_SPEC section 10,
 * round 15 E2/E3). Each headline is the ending's specified news line, in
 * its specified order; the shots around them show it happening. Painters
 * live in art-next/cutscenePainters.ts, keyed by `scene`.
 */

/** A small full-length figure in a wide shot. */
export type FigureLook = {
  skin: string;
  hair: string;
  hairStyle: "bob" | "short" | "receding" | "curly" | "long" | "cap";
  top: string;
  legs: string;
  /** Moustache colour (small figures only show it as one row). */
  mustache?: string;
};

const producer = portraitSpec("Tess"),
  brother = portraitSpec("Owen Brandt"),
  ex = portraitSpec("Devan Roche"),
  supervisor = portraitSpec("Marcus");

/**
 * Episode 9's speaker at the mic: the producer's own face shape, skin and
 * mark (the shared face rows and the fixed brow curve), with her natural
 * hair colour back, a softer mouth and a cardigan. Same model, a later
 * day: never a pixel copy of either existing portrait.
 */
export const episodeSpeaker: PortraitSpec = {
  ...producer,
  hair: "#684536",
  browColor: "#5a3a30",
  mouth: "small",
  clothing: "cardigan",
  clothingColor: "#cdb8f0",
};

/** Close-up portraits the painters draw. */
export const closeUps = {
  speaker: episodeSpeaker,
  brother,
  ex,
} as const;

/** Wide-shot figures. */
export const cast: Record<string, FigureLook> = {
  producer: {
    skin: producer.skin,
    hair: producer.hair,
    hairStyle: "bob",
    top: producer.clothingColor,
    legs: "#3b2e4a",
  },
  speaker: {
    skin: episodeSpeaker.skin,
    hair: episodeSpeaker.hair,
    hairStyle: "bob",
    top: episodeSpeaker.clothingColor,
    legs: "#5c3f6b",
  },
  brother: {
    skin: brother.skin,
    hair: brother.hair,
    hairStyle: "short",
    top: brother.clothingColor,
    legs: "#6a5843",
  },
  ex: {
    skin: ex.skin,
    hair: ex.hair,
    hairStyle: "curly",
    top: ex.clothingColor,
    legs: "#3b2e4a",
  },
  supervisor: {
    skin: supervisor.skin,
    hair: supervisor.hair,
    hairStyle: "receding",
    top: "#6b5b4e",
    legs: "#3b2e4a",
    mustache: supervisor.mustache,
  },
  officer: {
    skin: "#c99a7e",
    hair: "#2f3b5c",
    hairStyle: "cap",
    top: "#3e4f7a",
    legs: "#2a2f45",
  },
  officer2: {
    skin: "#8f6450",
    hair: "#2f3b5c",
    hairStyle: "cap",
    top: "#3e4f7a",
    legs: "#2a2f45",
  },
  spokesperson: {
    skin: "#e0b9a0",
    hair: "#8a6a4a",
    hairStyle: "long",
    top: "#5c3f6b",
    legs: "#3b2e4a",
  },
  worker: {
    skin: "#b98466",
    hair: "#3b2e4a",
    hairStyle: "short",
    top: "#e2a35a",
    legs: "#4a5a7a",
  },
  passer: {
    skin: "#d6a283",
    hair: "#5a3a30",
    hairStyle: "short",
    top: "#a1bfae",
    legs: "#3b2e4a",
  },
};

const shot = (s: Shot) => s;

/** The good endings' shared epilogue, between the dawn and the episode. */
const lowTideShots: Shot[] = [
  shot({
    id: "lt-email",
    scene: "owenEmail",
    ms: 7000,
    caption:
      "Port Ellery, early morning. Owen opens Wren’s email and presses play.",
    motion: "idle",
    keyMs: 3000,
  }),
  shot({
    id: "lt-wharf",
    scene: "wharf",
    ms: 4000,
    headline:
      "Hancock County reopens 2009 drowning of union organizer Tomás Reyes",
    caption: "Wharf Row. Divers go back under the old pier.",
    motion: "idle",
    keyMs: 2000,
  }),
  shot({
    id: "lt-records",
    scene: "records",
    ms: 4000,
    headline: "Jail log in 2010 death of Eli Voss unsealed",
    caption: "A jail log comes back without its black bars.",
    motion: "idle",
    keyMs: 3600,
  }),
  shot({
    id: "lt-airport",
    scene: "airport",
    ms: 4000,
    headline: "Former corrections officer arrested at Portland airport",
    caption: "Portland airport. Two officers meet a passenger at the gate.",
    motion: "walk",
    keyMs: 3800,
  }),
  shot({
    id: "lt-office",
    scene: "afterwordRaid",
    ms: 4000,
    headline: "Afterword CEO Daniel Kessler resigns",
    caption: "Afterword’s office. Officers carry the servers out to the vans.",
    motion: "walk",
    keyMs: 3950,
    lights: true,
  }),
  shot({
    id: "lt-kitchen",
    scene: "devanKitchen",
    ms: 6000,
    caption:
      "Ember & Salt, after close. The messages were never his, and now everyone knows. Devan sits with that for a while.",
    motion: "idle",
    keyMs: 0,
  }),
  shot({
    id: "lt-walkin",
    scene: "walkIn",
    ms: 6500,
    headline:
      "Woman missing since 2009 walks into Port Ellery sheriff’s office.",
    caption: "She doesn’t walk in alone. Her brother holds the door.",
    motion: "walk",
    keyMs: 6400,
  }),
];

export const endingCutscenes: Record<EndingId, Shot[]> = {
  E0: [
    shot({
      id: "e0-arrest",
      scene: "e0Arrest",
      ms: 5000,
      headline: "Podcast Producer Arrested; Revealed to Be Missing Maine Teen",
      caption:
        "Portland, before dawn. Officers walk Wren’s producer to a waiting car.",
      motion: "walk",
      keyMs: 4900,
      lights: true,
    }),
    shot({
      id: "e0-wiped",
      scene: "e0Wiped",
      ms: 4000,
      headline: "Case EXEC-0419 closed. Device wiped.",
      caption: "The laptop finishes its last job and goes quiet.",
      motion: "idle",
      keyMs: 3900,
    }),
  ],
  A: [
    shot({
      id: "a-studio",
      scene: "studioEmpty",
      ms: 4000,
      headline: "Low Tide Episode 9 Will Not Air, Family Says",
      caption: "The Low Tide studio. Nobody sits down at the mic.",
      motion: "idle",
      keyMs: 0,
    }),
    shot({
      id: "a-bus",
      scene: "busDeparts",
      ms: 4000,
      headline: "Tess Albright leaves Portland",
      caption:
        "A night bus north. She takes the back seat and keeps her head down.",
      motion: "walk",
      keyMs: 3900,
    }),
    shot({
      id: "a-oath",
      scene: "swornIn",
      ms: 4000,
      headline: "Owen Brandt sworn in as Hancock County Sheriff.",
      caption:
        "Hancock County. A new sheriff takes the oath. The flowers up front are from the Kessler family.",
      motion: "idle",
      keyMs: 3000,
    }),
    shot({
      id: "a-station",
      scene: "devanStation",
      ms: 4000,
      when: "flaggedDevan",
      headline: "Line cook questioned in podcaster’s death; no charges.",
      caption:
        "Devan walks out of the station into the rain. Nobody apologizes.",
      motion: "idle",
      keyMs: 0,
    }),
  ],
  B: [
    shot({
      id: "b-paper",
      scene: "newsstand",
      ms: 5000,
      headline: "Late Podcaster’s Notes Accuse Tech CEO",
      caption: "Portland. Wren’s notes reach the front page by morning.",
      motion: "walk",
      keyMs: 2500,
    }),
    shot({
      id: "b-podium",
      scene: "pressPodium",
      ms: 5000,
      headline: "Afterword: ‘Baseless theories from a troubled woman’",
      caption: "A spokesperson reads a statement and takes no questions.",
      motion: "idle",
      keyMs: 0,
      lights: true,
    }),
    shot({
      id: "b-letter",
      scene: "lawLetter",
      ms: 5000,
      headline: "Kessler attorneys threaten suit",
      caption:
        "A letter on heavy paper goes out to every newsroom that ran it.",
      motion: "idle",
      keyMs: 4000,
    }),
    shot({
      id: "b-audio",
      scene: "audioDisputed",
      ms: 5000,
      when: "pressTestimony",
      headline: "Anonymous audio’s authenticity disputed",
      caption:
        "An evening panel plays ten seconds of the tape and argues about it.",
      motion: "idle",
      keyMs: 1000,
    }),
    shot({
      id: "b-sign",
      scene: "officeSign",
      ms: 5000,
      headline: "Afterword announces leadership transition",
      caption: "A new name plate on the door. Same building, same servers.",
      motion: "idle",
      keyMs: 4500,
    }),
    shot({
      id: "b-desk",
      scene: "emptyDesk",
      ms: 5000,
      headline: "Former Afterword staffer Marcus Hale could not be reached.",
      caption: "His desk is already cleared. His chat status reads away.",
      motion: "still",
      keyMs: 0,
    }),
    shot({
      id: "b-hidden",
      scene: "hiddenWindow",
      ms: 6000,
      caption: "Some of it got out. Not enough. Callie stayed hidden.",
      motion: "idle",
      keyMs: 0,
    }),
  ],
  C: lowTideShots,
  D: lowTideShots,
};

/** The run-dependent shots a run with `flags` gets in ending `id`. */
export const conditionalShotIds = (
  id: EndingId,
  flags: readonly string[],
): string[] =>
  shotsFor(endingCutscenes[id], flags)
    .filter((s) => s.when)
    .map((s) => s.id);
