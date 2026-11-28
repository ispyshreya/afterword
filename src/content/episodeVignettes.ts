/**
 * The pictures Waveline's playback panel shows during the first four
 * season episodes, synced to the transcript: each beat starts at a
 * transcript line (an index into transcriptLines of the episode body) and
 * holds until the next beat.
 *
 * Every picture is a generic place or object that the recording describes
 * aloud at that point (a studio, a harbor, water, papers). None shows a
 * person, a name, writing or anything the listener has not just heard, so
 * the panel never adds information. Labels are plain descriptions for
 * screen readers, with no proper names.
 */
export type VignetteBeat = {
  /** The transcript line this beat starts on. */
  line: number;
  /** A painter id (art-next/vignettePainters.ts). */
  scene: string;
  /** What the picture shows, for screen readers. */
  label: string;
};

const STUDIO = "A microphone on a studio desk";
const HARBOR = "A harbor in the morning";
const LANTERNS = "Small lanterns floating on evening water";
const PAPERS = "A stack of papers on a desk";
const TIDE = "Low tide under a pier";
const NOTEBOOK = "An open notebook with blank pages";
const NIGHT = "Rain on a window at night";

// Line 0 is the opening theme, line 1 the introduction; the episode body
// runs from line 2; the closing theme is the second-to-last line.
export const episodeVignettes: Record<string, VignetteBeat[]> = {
  episode1: [
    { line: 0, scene: "vStudio", label: STUDIO },
    { line: 2, scene: "vHarbor", label: HARBOR },
    { line: 3, scene: "vLanterns", label: LANTERNS },
    { line: 5, scene: "vPapers", label: PAPERS },
    { line: 7, scene: "vTide", label: TIDE },
    { line: 10, scene: "vStudio", label: STUDIO },
  ],
  episode2: [
    { line: 0, scene: "vStudio", label: STUDIO },
    { line: 2, scene: "vLanterns", label: LANTERNS },
    { line: 4, scene: "vTide", label: TIDE },
    { line: 6, scene: "vPapers", label: PAPERS },
    { line: 10, scene: "vStudio", label: STUDIO },
  ],
  episode3: [
    { line: 0, scene: "vStudio", label: STUDIO },
    { line: 2, scene: "vNight", label: NIGHT },
    { line: 3, scene: "vPapers", label: PAPERS },
    { line: 8, scene: "vNotebook", label: NOTEBOOK },
    { line: 10, scene: "vStudio", label: STUDIO },
  ],
  episode4: [
    { line: 0, scene: "vStudio", label: STUDIO },
    { line: 2, scene: "vPapers", label: PAPERS },
    { line: 6, scene: "vNight", label: NIGHT },
    { line: 9, scene: "vHarbor", label: HARBOR },
    { line: 10, scene: "vStudio", label: STUDIO },
  ],
};
