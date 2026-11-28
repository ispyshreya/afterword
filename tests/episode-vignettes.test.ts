// Waveline's episode picture panel (round 16): beats follow the transcript,
// Reduce Motion holds every picture still, and Hide/Show is remembered.
// Test names stay component-level; episode content is looked up by id.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contentById } from "../src/content";
import { episodeVignettes } from "../src/content/episodeVignettes";
import {
  H,
  paintCutscene,
  painters,
  W,
} from "../src/art-next/cutscenePainters";
import { vignettePainters } from "../src/art-next/vignettePainters";
import {
  GENTLE_FADE_MS,
  paintTime,
  STILL_FADE_MS,
} from "../src/engine/vfx/cutscene";
import {
  beatIndexAt,
  vignetteBeats,
  vignetteShot,
  vignetteVisible,
} from "../src/engine/vfx/vignette";
import { lineAt, transcriptLines } from "../src/engine/audio/transcript";
import {
  defaultSettings,
  initialData,
  useGame,
} from "../src/engine/state/store";
import EpisodeVignette from "../src/apps/Waveline/EpisodeVignette";

const IDS = ["episode1", "episode2", "episode3", "episode4"];
const settings = (reduceMotion: boolean, reduceFlashing = false) => ({
  reduceMotion,
  reduceFlashing,
});

function paint(scene: string, t: number) {
  const px: string[] = Array(W * H).fill("none");
  const target = {
    fillStyle: "#000000" as string,
    fillRect(x: number, y: number, w: number, h: number) {
      for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(W, x + w); i++)
          px[j * W + i] = String(target.fillStyle);
    },
  };
  paintCutscene(target, scene, {
    t,
    steadyLights: true,
    mouth: "rest",
    eyesClosed: false,
  });
  return px;
}

describe("episode beats", () => {
  test("each of the first four episodes has three to six beats in script order", () => {
    for (const id of IDS) {
      const beats = episodeVignettes[id];
      const lines = transcriptLines(contentById[id].body);
      expect(beats.length, id).toBeGreaterThanOrEqual(3);
      expect(beats.length, id).toBeLessThanOrEqual(6);
      expect(beats[0].line, id).toBe(0);
      beats.forEach((b, i) => {
        expect(b.line, id).toBeLessThan(lines.length);
        if (i) expect(b.line, id).toBeGreaterThan(beats[i - 1].line);
        if (i) expect(b.scene, id).not.toBe(beats[i - 1].scene);
        expect(painters[b.scene], b.scene).toBe(vignettePainters[b.scene]);
      });
    }
  });

  test("only the first four episodes have pictures", () => {
    expect(Object.keys(episodeVignettes).sort()).toEqual(IDS);
    expect(vignetteBeats("episode5")).toEqual([]);
    expect(vignetteBeats(undefined)).toEqual([]);
  });

  test("labels are plain descriptions without names or numbers", () => {
    for (const id of IDS)
      for (const b of episodeVignettes[id]) {
        expect(b.label.slice(1), b.scene).toBe(b.label.slice(1).toLowerCase());
        expect(b.label, b.scene).not.toMatch(/\d/);
      }
  });
});

describe("beat sync", () => {
  test("the beat on screen follows the line being spoken through playback", () => {
    for (const id of IDS) {
      const item = contentById[id],
        duration = item.duration!,
        lines = transcriptLines(item.body),
        beats = episodeVignettes[id];
      const seen: number[] = [];
      let last = 0;
      for (let t = 0; t <= duration; t += 0.25) {
        const line = lineAt(lines, t, duration);
        const at = beatIndexAt(beats, line);
        expect(at, id).toBeGreaterThanOrEqual(last);
        expect(beats[at].line, id).toBeLessThanOrEqual(line);
        if (beats[at + 1]) expect(beats[at + 1].line, id).toBeGreaterThan(line);
        last = at;
        if (!seen.includes(at)) seen.push(at);
      }
      // Every beat gets its turn on screen during a full play.
      expect(seen, id).toEqual(beats.map((_, i) => i));
    }
  });

  test("the panel shows only while an episode plays forwards or is paused mid-way", () => {
    const beats = episodeVignettes.episode1;
    expect(
      vignetteVisible({ beats, playing: false, time: 0, reverse: false }),
    ).toBe(false);
    expect(
      vignetteVisible({ beats, playing: true, time: 0, reverse: false }),
    ).toBe(true);
    expect(
      vignetteVisible({ beats, playing: false, time: 12, reverse: false }),
    ).toBe(true);
    expect(
      vignetteVisible({ beats, playing: true, time: 12, reverse: true }),
    ).toBe(false);
    expect(
      vignetteVisible({ beats: [], playing: true, time: 12, reverse: false }),
    ).toBe(false);
  });
});

describe("motion", () => {
  const scenes = Object.keys(vignettePainters);

  test("Reduce Motion holds every picture on one frame", () => {
    for (const scene of scenes) {
      const shot = vignetteShot(
        { line: 0, scene, label: "a picture" },
        settings(true),
      );
      expect(shot.frames, scene).toBe("held");
      expect(shot.fadeMs, scene).toBe(STILL_FADE_MS);
      const times = [0, 1700, 5200, 23000].map((t) => paintTime(shot, t));
      expect(new Set(times).size, scene).toBe(1);
      expect(paint(scene, times[0]).join(), scene).toBe(
        paint(scene, times[3]).join(),
      );
    }
  });

  test("Reduce Flashing uses the gentle fade", () => {
    const shot = vignetteShot(
      { line: 0, scene: "vStudio", label: "a picture" },
      settings(false, true),
    );
    expect(shot.fadeMs).toBe(GENTLE_FADE_MS);
  });

  test("with full effects each picture moves, and only a little", () => {
    for (const scene of scenes) {
      const shot = vignetteShot(
        { line: 0, scene, label: "a picture" },
        settings(false),
      );
      expect(shot.frames, scene).toBe("animated");
      const frames = [0, 1000, 2000, 3000, 4000, 5000, 6000].map((t) =>
        paint(scene, paintTime(shot, t)),
      );
      let moved = false;
      for (let i = 1; i < frames.length; i++) {
        const changed = frames[i].filter(
          (c, k) => c !== frames[i - 1][k],
        ).length;
        if (changed) moved = true;
        expect(changed / (W * H), scene).toBeLessThan(0.1);
      }
      expect(moved, scene).toBe(true);
    }
  });

  test("pictures never use the reserved corruption colours", () => {
    for (const scene of scenes)
      for (const t of [0, 2500]) {
        const colours = new Set(paint(scene, t));
        expect(colours.has("#c8243b"), scene).toBe(false);
        expect(colours.has("#7cffb2"), scene).toBe(false);
      }
  });
});

describe("hide and show", () => {
  const render = () => {
    Object.assign(useGame.getInitialState(), useGame.getState());
    return renderToStaticMarkup(
      createElement(EpisodeVignette, {
        itemId: "episode1",
        beats: episodeVignettes.episode1,
        line: 3,
        playing: true,
      }),
    );
  };
  beforeEach(() => {
    useGame.setState({ ...initialData(), settings: { ...defaultSettings } });
  });

  test("open by default, with a labelled picture and a Hide button", () => {
    expect(defaultSettings.episodeVisuals).toBe(true);
    const html = render();
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("Hide pictures");
    expect(html).toContain('role="img"');
    expect(html).toContain(
      `aria-label="${episodeVignettes.episode1[2].label}"`,
    );
    expect(html).toContain('data-beat="2"');
  });

  test("hiding removes the picture and is remembered in settings", () => {
    useGame.getState().setting("episodeVisuals", false);
    expect(useGame.getState().settings.episodeVisuals).toBe(false);
    const html = render();
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Show pictures");
    expect(html).not.toContain("<canvas");
    useGame.getState().setting("episodeVisuals", true);
    expect(render()).toContain("<canvas");
  });

  test("a settings file from before the panel loads with it open", () => {
    const { episodeVisuals: _, ...old } = defaultSettings;
    expect({ ...defaultSettings, ...old }.episodeVisuals).toBe(true);
  });
});
