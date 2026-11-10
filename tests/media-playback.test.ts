// Media playback (AW-052). Every video item plays in the video player from
// its content metadata, cached pages hand their clips to it, and voice
// messages play in the message app in their speakers' voices. Test names
// stay spoiler-free; ids below are data.
import { beforeEach, describe, expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, contentById } from "../src/content";
import {
  audioProfile,
  isVoiceMessage,
  onboardingVideo,
  speakerVoice,
  transcriptVoices,
  videoProfile,
} from "../src/content/media";
import { PlayerView, playableVideo, viewOf } from "../src/content/visibility";
import { fsView } from "../src/content/filesystem";
import { toolsForChapter } from "../src/engine/systems/tools";
import { openNode } from "../src/engine/os/openFile";
import {
  lineAt,
  transcriptLines,
  videoCaptions,
} from "../src/engine/audio/transcript";
import { blipVoices } from "../src/engine/audio/voiceBlips";
import { paintScene } from "../src/engine/procedural/Scene";
import { initialData, useGame } from "../src/engine/state/store";
import Reel from "../src/apps/Reel/Reel";
import Driftwood from "../src/apps/Driftwood/Driftwood";
import { RelayMessage } from "../src/apps/Relay/Relay";
import { readFileSync } from "node:fs";

function viewAt(chapter: number, mounted = false): PlayerView {
  return viewOf({
    chapter,
    flags: [],
    toolsUnlocked: toolsForChapter(chapter, []),
    deductionsSolved: [],
    lockdownAt: null,
    playtimeSeconds: 0,
    mounted,
    wipeSeconds: null,
    restoredFiles: [],
  });
}
function at(chapter: number, mounted = false) {
  useGame.setState({
    ...initialData(),
    started: true,
    chapter,
    mounted,
    toolsUnlocked: toolsForChapter(chapter, []),
  });
  Object.assign(useGame.getInitialState(), useGame.getState());
}
const render = (el: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(el);
beforeEach(() => at(0));

const videoItems = content.filter((i) => i.kind === "video");
const pageClips = content.filter(
  (i) => i.app === "Driftwood" && videoProfile(i),
);

describe("video and voice-message transcripts", () => {
  test("video captions split long paragraphs at sentence ends", () => {
    const long = "One sentence here. ".repeat(12).trim();
    const captions = videoCaptions(`Short line.\n${long}`);
    expect(captions[0]).toBe("Short line.");
    expect(captions.length).toBe(13);
    expect(captions.every((c) => c.length <= 160)).toBe(true);
  });

  test("every voice a video or voice message selects has a recipe", () => {
    const sources = [
      ...content.filter(isVoiceMessage).map((i) => ({
        lines: transcriptLines(i.body),
        fallback: audioProfile(i).voice,
      })),
      ...[onboardingVideo, ...[...videoItems, ...pageClips].map(videoProfile)]
        .filter((v) => v !== null)
        .map((v) => ({ lines: videoCaptions(v!.body), fallback: v!.voice })),
    ];
    let spans = 0;
    for (const { lines, fallback } of sources)
      for (const line of transcriptVoices(lines, fallback))
        for (const s of line) {
          spans++;
          if (s.voice) expect(blipVoices[s.voice], s.voice).toBeDefined();
        }
    expect(spans).toBeGreaterThan(50);
  });

  test("the video player selects voices per caption line", () => {
    const reel = readFileSync("src/apps/Reel/Reel.tsx", "utf8");
    expect(reel).toMatch(/transcriptVoices\(/);
    expect(reel).toMatch(/voices=\{voices\[at\]\}/);
    // The onboarding speaker maps to the founder's own recipe.
    const [spans] = transcriptVoices(
      videoCaptions(onboardingVideo.body),
      onboardingVideo.voice,
    );
    expect(spans[0].voice).toBe(onboardingVideo.voice);
  });
});

describe("video dispatch (AW-052)", () => {
  test("every video file carries video metadata and opens in the video player", () => {
    expect(videoItems.length).toBeGreaterThanOrEqual(3);
    for (const item of videoItems) {
      const video = videoProfile(item)!;
      expect(video, item.id).not.toBeNull();
      expect(video.duration, item.id).toBeGreaterThan(0);
      expect(video.frames.length, item.id).toBeGreaterThan(0);
    }
    const fs = fsView(viewAt(7, true));
    const opened: unknown[][] = [];
    for (const node of fs.files.filter((f) => f.kind === "video")) {
      openNode((...args) => opened.push(args), node);
      expect(opened.at(-1)?.[0], node.name).toBe("Reel");
      expect(contentById[opened.at(-1)?.[1] as string]?.kind).toBe("video");
    }
    expect(opened.length).toBeGreaterThanOrEqual(3);
  });

  test("ordinary video files in the home folder are video files", () => {
    const names = videoItems.filter((i) => i.chapter === 0).map((i) => i.title);
    expect(names.every((n) => n.endsWith(".mp4"))).toBe(true);
    expect(names.length).toBeGreaterThanOrEqual(2);
  });

  test("the player plays any visible video, not only two fixed ones", () => {
    const view0 = viewAt(0);
    for (const item of videoItems.filter((i) => !i.requires))
      expect(playableVideo(item.id, view0)?.item.id, item.id).toBe(item.id);
    for (const page of pageClips.filter((p) => p.chapter === 0))
      expect(playableVideo(page.id, view0)?.video.id).toBe(page.id);
    expect(pageClips.length).toBeGreaterThanOrEqual(4);
  });

  test("nothing plays before the player could see it", () => {
    const later = pageClips.filter((p) => p.chapter > 0);
    expect(later.length).toBeGreaterThan(0);
    for (const page of later) {
      expect(playableVideo(page.id, viewAt(page.chapter - 1))).toBeNull();
      expect(playableVideo(page.id, viewAt(page.chapter))).not.toBeNull();
    }
    const drive = videoItems.filter((i) => i.requires === "mounted");
    expect(drive.length).toBeGreaterThan(0);
    for (const item of drive) {
      expect(playableVideo(item.id, viewAt(7, false))).toBeNull();
      expect(playableVideo(item.id, viewAt(7, true))).not.toBeNull();
    }
    expect(playableVideo("no_such_item", viewAt(7, true))).toBeNull();
  });

  test("the player draws frames and captions from the item's own profile", () => {
    at(7, true);
    for (const item of [...videoItems, ...pageClips]) {
      const html = render(createElement(Reel, { fileId: item.id }));
      expect(html, item.id).toContain(`data-video="${item.id}"`);
      expect(html).toContain("<canvas");
      expect(html).toContain("Video position");
    }
    const none = render(createElement(Reel, { fileId: "no_such_item" }));
    expect(none).toContain("reel-empty");
    expect(render(createElement(Reel, {}))).toContain(
      `data-video="${onboardingVideo.id}"`,
    );
  });

  test("a clip's frames follow its captions", () => {
    for (const page of pageClips) {
      const video = videoProfile(page)!;
      const captions = videoCaptions(video.body);
      expect(video.frames.length, page.id).toBeLessThanOrEqual(captions.length);
      // The last caption is reached before the end and shows the last frame.
      const last = lineAt(captions, video.duration - 0.5, video.duration);
      expect(Math.min(last, video.frames.length - 1)).toBe(
        video.frames.length - 1,
      );
    }
  });

  test("cached pages with a clip show one shared player card", () => {
    at(7, true);
    const cards = pageClips.map((page) => {
      const html = render(
        createElement(Driftwood, { initialPage: page.id, open: () => {} }),
      );
      const card = /<figure class="cached-video">.*?<\/figure>/.exec(html)?.[0];
      expect(card, page.id).toBeDefined();
      return card!
        .replace(/>[^<]+</g, "><")
        .replace(/ aria-label="[^"]*"/g, "");
    });
    expect(new Set(cards).size).toBe(1);
    const plain = render(
      createElement(Driftwood, { initialPage: "web_lowtide", open: () => {} }),
    );
    expect(plain).not.toContain("cached-video");
  });

  test("cross-app visual comparison works through rendered video frames", () => {
    // The close-up frame paints with the same colors the other app's saved
    // frame uses for the same object.
    const css = readFileSync("src/styles/global.css", "utf8");
    const rule = /\.watch-dial \{([^}]*)\}/.exec(css)![1];
    expect(rule).toMatch(/#c8ccd1/);
    expect(rule).toMatch(/var\(--mint\)/);
    const mint = /--mint: (#[0-9a-f]{6})/.exec(
      readFileSync("src/styles/tokens.css", "utf8"),
    )![1];
    const frames = videoProfile(contentById.E_KEYNOTE_WATCH)!.frames;
    const colors = new Set<string>();
    const target = {
      set fillStyle(v: string) {
        colors.add(String(v).toLowerCase());
      },
      fillRect() {},
      beginPath() {},
      arc() {},
      fill() {},
      moveTo() {},
      lineTo() {},
      save() {},
      restore() {},
      translate() {},
      scale() {},
    };
    for (const f of frames.filter((f) => f.scene !== "portrait"))
      paintScene(
        target as unknown as CanvasRenderingContext2D,
        f.scene,
        f.seed,
        f.variant,
      );
    expect(colors.has("#c8ccd1")).toBe(true);
    expect(colors.has(mint)).toBe(true);
  });
});

describe("voice messages (AW-052)", () => {
  const relay = content.filter((i) => i.app === "Relay");
  const voice = relay.filter(isVoiceMessage);

  test("voice memos and voicemail are voice messages with a length", () => {
    // The voicemail is never the only voice message on the phone.
    expect(voice.length).toBeGreaterThanOrEqual(3);
    expect(voice.some((v) => v.evidenceId)).toBe(true);
    for (const item of voice)
      expect(audioProfile(item).duration, item.id).toBeGreaterThan(0);
    // Texts stay texts.
    expect(relay.filter((i) => !isVoiceMessage(i)).length).toBeGreaterThan(20);
  });

  test("a voice message renders a player above its transcript; a text does not", () => {
    for (const item of voice) {
      const html = render(
        createElement(RelayMessage, { item, showDevice: false }),
      );
      expect(html, item.id).toContain('class="voice-player"');
      expect(html).toContain("Play voice message");
      expect(html).toContain("Voice message position");
      expect(html.indexOf("voice-player")).toBeLessThan(html.indexOf("<p>"));
    }
    const text = relay.find((i) => !isVoiceMessage(i))!;
    expect(
      render(createElement(RelayMessage, { item: text, showDevice: false })),
    ).not.toContain("voice-player");
  });

  test("a voice message speaks in its sender's voice", () => {
    for (const item of voice) {
      const profile = audioProfile(item);
      expect(blipVoices[profile.voice], item.id).toBeDefined();
      const [spans] = transcriptVoices([item.body], profile.voice);
      const speaking = spans.filter((s) => s.voice);
      expect(speaking.length, item.id).toBeGreaterThan(0);
    }
    const sender = voice.find((v) => v.evidenceId)!;
    expect(audioProfile(sender).voice).toBe(
      speakerVoice(sender.folder.toUpperCase()).voice,
    );
  });
});
