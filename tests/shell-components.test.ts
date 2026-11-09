// The desktop shell lives in its own components under engine/os, and the
// clock and hint rules in engine/systems (requirements matrix B7).
import { describe, expect, test, vi } from "vitest";
import { createElement, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
vi.mock("../src/engine/sprites/PixelSprite", async (real) => ({
  ...(await real<object>()),
  PixelSprite: () => null,
  Icon: () => null,
}));
import { appNames } from "../src/engine/sprites/PixelSprite";
import { initialData, pickData, useGame } from "../src/engine/state/store";
import Dialog from "../src/engine/os/Dialog";
import {
  ChatToastCard,
  ToastCard,
  unreadLabel,
  WipeBanner,
} from "../src/engine/os/Notifications";
import Taskbar from "../src/engine/os/Taskbar";
import type { WindowSystem } from "../src/engine/os/WindowManager";

import { visibleDesktopApps } from "../src/engine/os/Desktop";
import { startMenuApps } from "../src/engine/os/StartMenu";
import {
  countdownLabel,
  gameClock,
  startClock,
  trayClockLabel,
  WIPE_TOTAL_SECONDS,
} from "../src/engine/systems/clock";
import {
  askHint,
  hintTierOf,
  hintsExhausted,
  hintCounter,
  hintShouldPulse,
  NO_HINT,
} from "../src/engine/systems/hints";
import { canon } from "../src/content/canon";
import { addSeconds, clockLabel, weekdayLabel } from "../src/content/dates";

const html = (el: ReactElement) => renderToStaticMarkup(el);

describe("App.tsx no longer inlines the shell", () => {
  test("desktop, taskbar, start menu, dialogs, toast and debug are components", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    for (const cls of [
      "desktop-icons",
      "taskbar",
      "start-menu",
      "modal-overlay",
      "toast",
      "wipe-bar",
      "debug-panel",
    ])
      expect(app, cls).not.toContain(`className="${cls}`);
  });
});

describe("clock", () => {
  test("game clock starts at the present and counts play seconds", () => {
    expect(gameClock(0)).toBe(addSeconds(canon.dates.present, 0));
    expect(gameClock(3661)).toBe(addSeconds(canon.dates.present, 3661));
  });

  test("tray label matches the weekday and time of the game clock", () => {
    const t = addSeconds(canon.dates.present, 5400);
    expect(trayClockLabel(5400)).toBe(`${weekdayLabel(t)} ${clockLabel(t)}`);
  });

  test("countdown label is m:ss", () => {
    expect(countdownLabel(300)).toBe("5:00");
    expect(countdownLabel(65)).toBe("1:05");
    expect(countdownLabel(9)).toBe("0:09");
  });

  test("ticks once a second only while running", () => {
    vi.useFakeTimers();
    let running = false,
      ticks = 0;
    const stop = startClock(
      () => ticks++,
      () => running,
    );
    vi.advanceTimersByTime(3000);
    expect(ticks).toBe(0);
    running = true;
    vi.advanceTimersByTime(3000);
    expect(ticks).toBe(3);
    stop();
    vi.advanceTimersByTime(3000);
    expect(ticks).toBe(3);
    vi.useRealTimers();
  });
});

describe("hints", () => {
  test("tiers advance to the third and stop, and asks past the last tier are not counted", () => {
    useGame.setState({ ...initialData(), hintsUsed: 0 });
    let tier = NO_HINT;
    const counters = [hintCounter(tier)];
    for (let i = 0; i < 4; i++) {
      tier = askHint("D1.1");
      counters.push(hintCounter(tier));
    }
    expect(tier).toBe(2);
    expect(counters).toEqual(["", "2/3", "3/3", "3/3", "3/3"]);
    expect(useGame.getState().hintsUsed).toBe(3);
  });

  test("the hint tier is kept per deduction in the game state (AW-043)", () => {
    useGame.setState({ ...initialData() });
    askHint("D1.1");
    askHint("D1.1");
    askHint("D1.2");
    const s = useGame.getState();
    expect(hintTierOf(s, "D1.1")).toBe(1);
    expect(hintTierOf(s, "D1.2")).toBe(0);
    expect(hintTierOf(s, "D2.1")).toBe(NO_HINT);
    // The tier is saved data, so a closed and reopened Notebook shows it again.
    expect(pickData(s).hintTiers).toEqual({ "D1.1": 1, "D1.2": 0 });
    expect(hintsExhausted(2)).toBe(true);
  });

  test("the hint button pulses on a pause or after three misses", () => {
    expect(hintShouldPulse(0, 0)).toBe(false);
    expect(hintShouldPulse(2, 0)).toBe(false);
    expect(hintShouldPulse(3, 0)).toBe(true);
    expect(hintShouldPulse(0, 5)).toBe(true);
  });
});

describe("desktop and start menu", () => {
  test("all sixteen desktop icons show until the wipe starts", () => {
    expect(visibleDesktopApps(null)).toEqual(appNames.slice(0, 16));
    expect(visibleDesktopApps(WIPE_TOTAL_SECONDS)).toHaveLength(16);
  });

  test("icons drop one every twenty seconds of the wipe, mail stays", () => {
    expect(visibleDesktopApps(WIPE_TOTAL_SECONDS - 40)).toHaveLength(14);
    // One second left: only the first two icons and the mail app remain.
    expect(visibleDesktopApps(1)).toEqual(
      appNames.slice(0, 16).filter((n, i) => i < 2 || n === "Postbox"),
    );
  });

  test("start menu lists every app plus chat and case file", () => {
    const hidden = startMenuApps(false),
      shown = startMenuApps(true);
    expect(hidden.slice(-2)).toEqual(["Chat", "Case File"]);
    expect(hidden).not.toContain("TIDEPOOL");
    expect(shown.length).toBe(appNames.length + 2);
  });
});

describe("dialogs and notifications", () => {
  test("dialog renders title, body and both choices", () => {
    const out = html(
      createElement(Dialog, {
        label: "Example",
        title: "Title here",
        body: "Body here",
        cancel: { label: "No", onClick: () => {} },
        confirm: { label: "Yes", onClick: () => {} },
      }),
    );
    expect(out).toContain('class="modal-overlay"');
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-label="Example"');
    expect(out).toContain("<h2>Title here</h2>");
    expect(out).toContain("<p>Body here</p>");
    expect(out).toContain("<button>No</button>");
    expect(out).toContain('<button class="primary">Yes</button>');
  });

  test("dialog without a label has no dialog role", () => {
    const out = html(
      createElement(Dialog, {
        title: "T",
        body: "B",
        cancel: { label: "No", onClick: () => {} },
        confirm: { label: "Yes", onClick: () => {} },
      }),
    );
    expect(out).not.toContain("role=");
  });

  test("chat toast names the sender, shows the line and opens the chat", () => {
    const out = html(
      createElement(ChatToastCard, {
        name: "Sender",
        portrait: "Sender",
        text: "first line",
        count: 2,
        index: 3,
        onOpen: () => {},
      }),
    );
    expect(out).toContain(
      '<button class="toast chat-toast" data-chat-index="3">',
    );
    expect(out).toContain("Sender");
    expect(out).toContain("first line");
    expect(out).toContain("2 new messages");
    expect(out).toContain("Open chat");
  });

  test("the taskbar keeps a chat button with the chat closed, and the tray ghost opens it", () => {
    const wm = { windows: [] } as unknown as WindowSystem;
    const out = html(
      createElement(Taskbar, { wm, open: () => {}, onToggleStart: () => {} }),
    );
    expect(out).toMatch(
      /<button class="task-chat[^"]*" data-window-id="Chat"[^>]*aria-pressed="false"><span>Chat<\/span><\/button>/,
    );
    expect(out).toMatch(
      /class="tray-icon tray-aftie"[^>]*aria-label="Open chat"/,
    );
    expect(unreadLabel(1)).toBe("1 unread message");
    expect(unreadLabel(3)).toBe("3 unread messages");
  });

  test("toast card shows its text", () => {
    expect(html(createElement(ToastCard, { text: "Saved." }))).toContain(
      "<span>Saved.</span>",
    );
  });

  test("wipe banner shows the countdown and progress", () => {
    const out = html(createElement(WipeBanner, { seconds: 125 }));
    expect(out).toContain('class="wipe-bar"');
    expect(out).toContain("<strong>2:05</strong>");
    expect(out).toContain('value="175"');
  });
});
