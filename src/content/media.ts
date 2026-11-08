import { ContentItem } from "./types";

/**
 * How specific files look and sound. Apps ask these functions instead of
 * testing item ids, so no component knows which items matter.
 */

// --- Pictures ---------------------------------------------------------------

/** Portrait seeds: a person's face is drawn the same way wherever it appears. */
const portraitSeeds: Record<string, string> = {
  E_AGEPROG: "CallieAged",
  E_MARCUS_AVATAR: "Marcus",
  E_BANGOR_2010: "Dunleavy",
};

/**
 * The picture a document reader shows: an image file, a printed photograph,
 * a profile picture, a doodled margin. Photos in Snapshots are already shown
 * by the album, so the reader doesn't repeat them.
 */
export function readerIllustration(
  item: ContentItem,
): { scene: string; seed: string; variant?: string } | null {
  if (item.app === "Snapshots") return null;
  if (portraitSeeds[item.id])
    return { scene: "portrait", seed: portraitSeeds[item.id] };
  if (item.id === "E_DOODLE_SCRIPT") return { scene: "doodle", seed: item.id };
  if (item.kind === "image")
    return {
      scene: item.scene || "beach",
      seed: item.id,
      ...(item.sceneVariant ? { variant: item.sceneVariant } : {}),
    };
  return null;
}

/** How Snapshots paints a photo. */
export function photoArt(item: ContentItem): { scene: string; seed: string; variant?: string } {
  const scene =
    item.scene ||
    (/CHIP/.test(item.id)
      ? "chip"
      : /PHOTO/.test(item.id)
        ? "portrait"
        : /DOODLE/.test(item.id)
          ? "doodle"
          : "coffee");
  const variant = item.sceneVariant ?? (/^photo_\d+$/.test(item.id) ? "photo" : undefined);
  return { scene, seed: item.id === "E_TESS_PHOTO" ? "Tess" : item.id, ...(variant ? { variant } : {}) };
}

/** How a saved doorbell frame is painted, and whether a figure stands in it. */
export function frameArt(item: ContentItem) {
  const visitor = item.id === "E_DOORBELL_109";
  return {
    scene: item.scene || "rain",
    seed: visitor ? "doorbell" : item.id,
    figure: visitor,
  };
}

// --- Sheets -----------------------------------------------------------------

/** The comment on the day-count sheet's last row (opening it is an event). */
export const dayCountCommentId = "days_comment";

// --- Web pages --------------------------------------------------------------

/** Addresses of cached pages whose title is a headline, not a URL. */
const pageUrls: Record<string, string> = {
  E_DEVAN_LIVESTREAM: "pixelgram.com/devan.cooks",
  E_TESS_STATEMENT: "portlandtribune.com/2026/02/09/podcaster-found-dead",
  E_BANGOR_2010: "bangordailynews.com/2010/voss-death",
  E_KEYNOTE_WATCH: "afterword.com/blog/five-years",
};
const looksLikeUrl = (title: string) =>
  /^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(title);
/** The address a cached page lives at. */
export function pageUrl(page: ContentItem) {
  return pageUrls[page.id] ?? (looksLikeUrl(page.title) ? page.title : page.id);
}
/** Address for a page id (used where only the id is known). */
export const pageUrlFor = (id: string) => pageUrls[id] ?? id;

/** One spelling for an address: no scheme, no www., no trailing slash, lower case. */
export function normalizeUrl(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");
}

/**
 * The cached page at an address, or null. Only an exact (normalized) match
 * loads; the browser never guesses from words on a page.
 */
export function pageAt<T extends ContentItem>(
  pages: readonly T[],
  address: string,
): T | null {
  const want = normalizeUrl(address);
  if (!want) return null;
  return pages.find((p) => normalizeUrl(pageUrl(p)) === want) ?? null;
}

// --- Mail -------------------------------------------------------------------

/** Drafts whose Send button does something once the device allows it. */
const draftActions: Record<string, "owen"> = { E_OWEN_DRAFT: "owen" };
export const draftSendAction = (id: string) => draftActions[id] ?? null;

// --- Audio ------------------------------------------------------------------

export type AudioProfile = {
  duration: number;
  /** Ambience under the recording; null for none. */
  bed: "room" | "festival" | "rain" | null;
  /** Voice-blip character for the live transcript; "" for none. */
  voice: string;
  /** A short synthesized sound at a moment in the recording. */
  cue?: { at: number; kind: "laugh" };
  /** The track with something hidden in its high frequencies. */
  spectral?: boolean;
};

/** Restored Season 2 production audio (content/seasonTwo.ts). */
const isProductionAudio = (item: ContentItem) => item.id.startsWith("rb_");
/** Does a transcript have spoken lines ("NAME: ...")? */
const hasSpeech = (body: string) => /^[A-Z][A-Z .'-]*:/m.test(body);

export function audioProfile(item: ContentItem): AudioProfile {
  const tape = item.id === "E_TAPE_411";
  if (isProductionAudio(item)) {
    const name = item.title.toLowerCase();
    return {
      duration: item.duration || 90,
      bed: /music|cue|sting|bed_|transition|_mx|master/.test(name)
        ? null
        : /rain/.test(name)
          ? "rain"
          : /festival|crowd|brass|night_water/.test(name)
            ? "festival"
            : "room",
      voice: hasSpeech(item.body) ? "Wren" : "",
    };
  }
  return {
    duration:
      item.duration || (tape ? 390 : item.id.startsWith("episode") ? 300 : 90),
    bed:
      item.id === "outro"
        ? null
        : tape
          ? "festival"
          : item.id === "E_TESS_VOICEMAIL"
            ? "rain"
            : "room",
    voice: tape ? "" : item.id === "testimony" ? "Callie" : "Wren",
    ...(tape ? { cue: { at: 251, kind: "laugh" as const } } : {}),
    ...(item.id === "outro" ? { spectral: true } : {}),
  };
}

// --- Video ------------------------------------------------------------------

/** Wren's video on the recovered drive. */
export const HI_VIDEO_ID = "hi";
export const HI_VIDEO_SECONDS = 160;

export type VideoProfile = {
  id: string;
  duration: number;
  seed: string;
  voice: string;
  mark: string;
  heading: string;
  /** The viewer can jump to the end. */
  skippable: boolean;
};

export const onboardingVideo = {
  id: "onboarding",
  duration: 65,
  seed: "Kessler",
  voice: "Kessler",
  mark: "AFTERWORD · EXECUTOR ONBOARDING",
  heading: "Everyone deserves a gentle goodbye.",
  skippable: false,
  body: "FOUNDER: Everyone deserves a gentle goodbye. Even their data.\n\nFOUNDER: At Afterword we believe the things a person leaves behind deserve the same care as the person. Our executors don’t just remove data. They preserve what matters.\n\nFOUNDER: Take your time with each device. Be gentle with what you find. And whenever you aren’t sure, ask your supervisor. That’s what we’re here for.",
};

export const recoveredVideo = {
  id: HI_VIDEO_ID,
  duration: HI_VIDEO_SECONDS,
  seed: "Wren",
  voice: "Wren",
  mark: "FEB 3, 2026 · WREN’S COUCH",
  heading: "hi.mp4",
  skippable: true,
};
