import { ContentItem } from "./types";
import { relaySpeakers } from "./relayThreads";
import { speakerLabels, stageDirections } from "../engine/audio/transcript";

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
export function photoArt(item: ContentItem): {
  scene: string;
  seed: string;
  variant?: string;
} {
  const scene =
    item.scene ||
    (/CHIP/.test(item.id)
      ? "chip"
      : /PHOTO/.test(item.id)
        ? "portrait"
        : /DOODLE/.test(item.id)
          ? "doodle"
          : "coffee");
  const variant =
    item.sceneVariant ?? (/^photo_\d+$/.test(item.id) ? "photo" : undefined);
  return {
    scene,
    seed: item.id === "E_TESS_PHOTO" ? "Tess" : item.id,
    ...(variant ? { variant } : {}),
  };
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
  /**
   * Voice-blip character for lines without a speaker label of their own
   * (see transcriptVoices); "" for none.
   */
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

/** Recordings whose unlabelled lines are someone other than Wren. */
const recordingVoices: Record<string, string> = {
  testimony: "Callie",
  // The archive tape has its own recipe (BUILD_SPEC section 6, "Voices").
  union_tape: "Reyes",
  E_TAPE_411: "",
};
/** Recordings with their own bed (BUILD_SPEC section 6, "Ambience"). */
const recordingBeds: Record<string, AudioProfile["bed"]> = {
  outro: null,
  E_TAPE_411: "festival",
  E_TESS_VOICEMAIL: "rain",
};
const bedFor = (item: ContentItem): AudioProfile["bed"] =>
  item.id in recordingBeds ? recordingBeds[item.id] : "room";

/**
 * Relay messages that are recordings, with their length in seconds, beyond
 * those whose own metadata says so (content/messages.ts marks voice memos).
 */
const voiceMessageSeconds: Record<string, number> = { E_TESS_VOICEMAIL: 48 };
/** Does this Relay message play as a voice message? */
export const isVoiceMessage = (item: ContentItem) =>
  item.app === "Relay" &&
  (item.kind === "audio" || item.id in voiceMessageSeconds);

/** The voice of whoever sends voice messages in a Relay thread. */
function senderVoice(thread: string) {
  const label = Object.values(relaySpeakers[thread] ?? {})[0];
  return label ? speakerVoice(label).voice : GUEST_VOICE;
}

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
  // Voice messages in Relay: the thread's sender speaks unlabelled lines.
  if (item.app === "Relay")
    return {
      duration: item.duration || voiceMessageSeconds[item.id] || 30,
      bed: bedFor(item),
      voice: senderVoice(item.folder),
    };
  return {
    duration:
      item.duration || (tape ? 390 : item.id.startsWith("episode") ? 300 : 90),
    bed: bedFor(item),
    voice: recordingVoices[item.id] ?? "Wren",
    ...(tape ? { cue: { at: 251, kind: "laugh" as const } } : {}),
    ...(item.id === "outro" ? { spectral: true } : {}),
  };
}

// --- Voices -----------------------------------------------------------------

/** Speaker labels in transcripts and the blip recipe each one speaks with. */
const speakerVoices: Record<string, string> = {
  WREN: "Wren",
  TESS: "Tess",
  CALLIE: "Callie",
  MARCUS: "Marcus",
  DEVAN: "Devan",
  OWEN: "Owen",
  KESSLER: "Kessler",
  FOUNDER: "Kessler",
  OKAFOR: "Okafor",
  LENA: "Okafor",
  REYES: "Reyes",
};
/** The recipe for anyone without one of their own. */
export const GUEST_VOICE = "Guest";

export type SpeakerVoice = { voice: string; pitch: number };

/**
 * The blip voice for a speaker label. Speakers without their own recipe
 * share the guest voice, pitched by name so two guests sound different.
 */
export function speakerVoice(label: string): SpeakerVoice {
  const name = label.trim().toUpperCase();
  const own = speakerVoices[name];
  if (own) return { voice: own, pitch: 1 };
  let hash = 7;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return { voice: GUEST_VOICE, pitch: 0.86 + (hash % 29) / 100 };
}

/** From character `from` on, this voice speaks ("" is silence). */
export type VoiceSpan = SpeakerVoice & { from: number };

/**
 * Who speaks each stretch of each transcript line. A line's own speaker
 * labels win; a line without one continues the previous speaker; before
 * any label the recording's default voice speaks. Stage directions in
 * brackets are silent.
 */
export function transcriptVoices(
  lines: readonly string[],
  fallback: string,
): VoiceSpan[][] {
  let speaking: SpeakerVoice = { voice: fallback, pitch: 1 };
  return lines.map((line) => {
    const turns: VoiceSpan[] = [{ from: 0, ...speaking }];
    for (const label of speakerLabels(line)) {
      speaking = speakerVoice(label.name);
      if (label.at === 0) turns[0] = { from: 0, ...speaking };
      else turns.push({ from: label.at, ...speaking });
    }
    const quiet = stageDirections(line);
    const silent = (i: number) => quiet.some(([a, b]) => i >= a && i < b);
    const cuts = [...new Set([0, ...turns.map((t) => t.from), ...quiet.flat()])]
      .filter((at) => at === 0 || at < line.length)
      .sort((a, b) => a - b);
    const spans: VoiceSpan[] = [];
    for (const at of cuts) {
      const turn = voiceAt(turns, at);
      const v = silent(at)
        ? { voice: "", pitch: 1 }
        : { voice: turn.voice, pitch: turn.pitch };
      const last = spans[spans.length - 1];
      if (!last || last.voice !== v.voice || last.pitch !== v.pitch)
        spans.push({ from: at, ...v });
    }
    return spans;
  });
}

/** The voice speaking character `index` of a line. */
export function voiceAt(spans: readonly VoiceSpan[], index: number) {
  let current = spans[0];
  for (const s of spans) if (s.from <= index) current = s;
  return current;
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
