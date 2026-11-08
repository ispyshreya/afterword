// Evidence must look exactly like everything else. For every evidence item,
// the shared renderers produce byte-identical markup whether or not the item
// is flagged as evidence, and no app surface carries a clue-only control.
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createElement, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { content, visibleContent } from "../src/content";
import { evidence, evidenceById } from "../src/content/evidence";
import { deductions } from "../src/content/deductions";
import { chatLineEvidence } from "../src/content/pins";
import { ContentItem } from "../src/content/types";
import { isVoiceMessage } from "../src/content/media";
import { initialData, useGame } from "../src/engine/state/store";
import AppRouter, { EvidenceReader, preloadApps } from "../src/apps/AppRouter";

// Apps are code-split; load them so every surface renders synchronously.
beforeAll(() => preloadApps());
import { RelayMessage } from "../src/apps/Relay/Relay";
import { ChatBubble } from "../src/apps/Chat/Chat";

function syncSnapshot() {
  Object.assign(useGame.getInitialState(), useGame.getState());
}
const render = (el: ReactElement) => {
  syncSnapshot();
  return renderToStaticMarkup(el);
};
const plain = (item: ContentItem): ContentItem => {
  const copy = { ...item };
  delete copy.evidenceId;
  return copy;
};
/** Markup with text, per-item ids and lengths removed: what the eye sees as layout. */
const shape = (html: string) =>
  html
    .replace(/>[^<]+</g, "><")
    .replace(/ (data-item|data-chat|aria-label|title|max)="[^"]*"/g, "");

/** A late-game state with every tool and reveal flag, so every surface renders. */
function lateGame() {
  const solved = deductions.filter((d) => d.chapter < 7);
  useGame.setState({
    ...initialData(),
    started: true,
    chapter: 7,
    toolsUnlocked: [
      "Catalog",
      "Tag",
      "Close Account",
      "Metadata Inspector",
      "Process & Log Viewer",
      "Show Hidden",
      "Recovery",
      "Decryptor",
      "Incident Report",
    ],
    flags: [
      "consoleOpened",
      "desktopCataloged",
      "vaultUnlocked",
      "recovered",
      "showHidden",
      "sessionDecrypted",
      "threadTagged",
      "listenerAppeared",
    ],
    deductionsSolved: solved.map((d) => d.id),
  });
  for (const id of chatLineEvidence) useGame.getState().sayEvidence(id);
}
beforeEach(lateGame);

describe("identical markup for evidence and ordinary items", () => {
  test("the shared reader ignores the evidence flag", () => {
    for (const item of evidence) {
      const a = render(createElement(EvidenceReader, { item })),
        b = render(createElement(EvidenceReader, { item: plain(item) }));
      expect(a, item.app).toBe(b);
    }
  });

  test("text messages ignore the evidence flag and share one layout", () => {
    const messages = content.filter((c) => c.app === "Relay");
    // Compare like with like: a voice message with an ordinary voice
    // message, a text with an ordinary text.
    const ordinaryShape = (fromWren: boolean, voice: boolean) =>
      shape(
        render(
          createElement(RelayMessage, {
            item: messages.find(
              (m) =>
                !m.evidenceId &&
                isVoiceMessage(m) === voice &&
                m.body.startsWith("WREN:") === fromWren,
            )!,
            showDevice: true,
          }),
        ),
      );
    for (const item of messages.filter((m) => m.evidenceId)) {
      const a = render(createElement(RelayMessage, { item, showDevice: true })),
        b = render(
          createElement(RelayMessage, { item: plain(item), showDevice: true }),
        );
      expect(a).toBe(b);
      expect(shape(a)).toBe(
        ordinaryShape(item.body.startsWith("WREN:"), isVoiceMessage(item)),
      );
    }
  });

  test("chat bubbles ignore the evidence flag and share one layout", () => {
    const log = useGame.getState().chatLog;
    const ordinary = log.findIndex((m) => m.who === "Marcus" && !m.evidenceId);
    const base = shape(
      render(createElement(ChatBubble, { message: log[ordinary], index: 0 })),
    );
    log.forEach((message, index) => {
      if (!message.evidenceId) return;
      const copy = { ...message };
      delete copy.evidenceId;
      const a = render(createElement(ChatBubble, { message, index })),
        b = render(createElement(ChatBubble, { message: copy, index }));
      expect(a).toBe(b);
      expect(shape(a)).toBe(base);
    });
  });
});

describe("no clue-only controls on any app surface", () => {
  const apps = [
    ...new Set([
      ...evidence.map((e) => e.app),
      "Snapshots",
      "Relay",
      "Postbox",
      "My Files",
      "Recycle Bin",
      "Calendar",
      "Notes",
      "Chat",
    ]),
  ];
  const forbidden = [
    "Pin to Notebook",
    "pin-button",
    "Pinned",
    "Pin Day",
    "Pin comparison",
    "pinnable",
    "suspicious",
    "rideshare receipt →",
    "Doesn",
  ];
  for (const app of apps)
    test(`${app} renders without pin buttons or highlighted rows`, () => {
      const html = render(
        createElement(AppRouter, { app, id: "", open: () => {} }),
      );
      for (const word of forbidden) expect(html, word).not.toContain(word);
    });

  test("every visible evidence item opens in the shared reader", () => {
    for (const item of evidence) {
      if (!visibleContent(item.app, 7, useGame.getState().flags).length)
        continue;
      const html = render(createElement(EvidenceReader, { item }));
      expect(html.startsWith('<article class="reader"')).toBe(true);
    }
  });
});

test("evidence files carry the same file types as ordinary files", () => {
  for (const item of evidence) {
    const ext = /\.([a-z0-9]+)$/i.exec(item.title)?.[1]?.toLowerCase();
    const expected =
      ext && ["png", "jpg"].includes(ext)
        ? "image"
        : ext && ["wav", "m4a"].includes(ext)
          ? "audio"
          : ext === "pdf"
            ? "pdf"
            : undefined;
    if (expected) expect(evidenceById[item.id].kind).toBe(expected);
  }
});
