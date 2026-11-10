// Recording speaker selection (AW-055): each stretch of a transcript speaks
// in its own speaker's blip voice, line by line and mid-line, with stage
// directions silent. Test names stay spoiler-free; ids below are data.
import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { content, contentById } from "../src/content";
import {
  audioProfile,
  GUEST_VOICE,
  speakerVoice,
  transcriptVoices,
  voiceAt,
} from "../src/content/media";
import {
  speakerLabels,
  stageDirections,
  transcriptLines,
} from "../src/engine/audio/transcript";
import { blipVoices } from "../src/engine/audio/voiceBlips";

const voicesUsed = (id: string) => {
  const item = contentById[id];
  return new Set(
    transcriptVoices(transcriptLines(item.body), audioProfile(item).voice)
      .flat()
      .map((s) => s.voice)
      .filter(Boolean),
  );
};

describe("transcript parsing", () => {
  test("speaker labels are found at line starts and mid-line, never in timecodes", () => {
    expect(
      speakerLabels("WREN: Hello. [Noise.] GUEST NAME: Hi there."),
    ).toEqual([
      { at: 0, name: "WREN" },
      { at: 22, name: "GUEST NAME" },
    ]);
    expect(speakerLabels("4:11 [a sound] then quiet")).toEqual([]);
    expect(speakerLabels("Note: lower case is prose")).toEqual([]);
  });

  test("stage directions are silent ranges", () => {
    const line = "[Rain.] Hello. [long pause] Bye. [click";
    expect(stageDirections(line)).toEqual([
      [0, 7],
      [15, 27],
      [33, line.length],
    ]);
  });
});

describe("speaker selection per transcript line (AW-055)", () => {
  test("each line speaks with its own speaker's recipe, not one fixed voice", () => {
    const lines = [
      "WREN: First.",
      "TESS: Second.",
      "Continued.",
      "OKAFOR: Fourth.",
    ];
    const voices = transcriptVoices(lines, "Wren").map((s) => s[0].voice);
    expect(voices).toEqual(["Wren", "Tess", "Tess", "Okafor"]);
  });

  test("a line with two speakers switches voice where the second label starts", () => {
    const line = "WREN: Listen to this. [Tape noise.] REYES: We are asking.";
    const [spans] = transcriptVoices([line], "Wren");
    expect(voiceAt(spans, 3).voice).toBe("Wren");
    expect(voiceAt(spans, line.indexOf("Tape")).voice).toBe("");
    expect(voiceAt(spans, line.indexOf("We are")).voice).toBe("Reyes");
    expect(voiceAt(spans, line.length - 1).voice).toBe("Reyes");
  });

  test("unlabelled lines use the recording's default voice", () => {
    expect(transcriptVoices(["Hi. Hey. Okay."], "Wren")[0][0].voice).toBe(
      "Wren",
    );
    expect(transcriptVoices(["Plain description."], "")[0][0].voice).toBe("");
  });

  test("speakers without a recipe share the guest voice at their own pitch", () => {
    const a = speakerVoice("RUTH"),
      b = speakerVoice("GIL");
    expect(a.voice).toBe(GUEST_VOICE);
    expect(b.voice).toBe(GUEST_VOICE);
    expect(blipVoices[GUEST_VOICE]).toBeDefined();
    expect(a.pitch).not.toBe(b.pitch);
    expect(speakerVoice("RUTH")).toEqual(a);
    expect(a.pitch).toBeGreaterThan(0.8);
    expect(a.pitch).toBeLessThan(1.2);
    // The guest voice is its own recipe, never a named character's.
    const { Guest, ...named } = blipVoices;
    for (const v of Object.values(named)) expect(v).not.toEqual(Guest);
  });

  test("every voice any recording selects has a recipe", () => {
    let spans = 0;
    for (const item of content.filter((i) => i.kind === "audio"))
      for (const line of transcriptVoices(
        transcriptLines(item.body),
        audioProfile(item).voice,
      ))
        for (const s of line) {
          spans++;
          if (s.voice) expect(blipVoices[s.voice], s.voice).toBeDefined();
        }
    expect(spans).toBeGreaterThan(150);
  });

  test("multi-speaker recordings use more than one voice", () => {
    for (const id of ["E_NO_PILLS", "testimony", "episode6", "episode8"])
      expect(voicesUsed(id).size, id).toBeGreaterThanOrEqual(2);
    // Interviews: the host and a guest.
    const interviews = content.filter((i) => /_int_/.test(i.id));
    // The content cut keeps two interview files from the restored batch.
    expect(interviews.length).toBe(2);
    for (const item of interviews)
      expect([...voicesUsed(item.id)].sort(), item.id).toEqual(
        [GUEST_VOICE, "Wren"].sort(),
      );
  });

  test("the archive recording speaks only with its own separately specified recipe", () => {
    const item = contentById.union_tape;
    expect(audioProfile(item).voice).toBe("Reyes");
    expect(blipVoices.Reyes.tape).toBe(true);
    expect([...voicesUsed("union_tape")]).toEqual(["Reyes"]);
  });

  test("single-speaker recordings keep their one voice", () => {
    for (const id of ["memo_6", "memo_8"])
      expect([...voicesUsed(id)], id).toEqual(["Wren"]);
    expect(voicesUsed("E_TAPE_411").size).toBe(0);
  });

  test("the live transcript selects voices per line", () => {
    const wave = readFileSync("src/apps/Waveline/Waveline.tsx", "utf8");
    expect(wave).toMatch(/transcriptVoices\(/);
    expect(wave).toMatch(/voices=\{voices\[currentLine\]\}/);
    expect(wave).not.toMatch(/character=\{profile/);
  });
});
