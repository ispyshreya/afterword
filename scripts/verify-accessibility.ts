// Accessibility pass for release QA (roadmap 4.6), in the built app:
//
//   1. WCAG 2.1 contrast of every visible text element against what is
//      really behind it, in every app and the shell, at corruption 0-5.
//      AA: 4.5:1, or 3:1 for large text (24px, or 18.66px bold).
//   2. Keyboard: every control in every app is in the tab order, has an
//      accessible name and shows a visible focus indicator; nothing is
//      clickable by mouse only.
//   3. Text size 115% and 130%: no text is clipped in any app.
//   4. Reduce Motion (alone and with Reduce Flashing) and Reduce Flashing
//      alone: glitch variants and animation timings (verify-reduce-motion.ts).
//   5. Reader and menu states, not only initial views: a reader open in each
//      app type (text, image, audio, sheet, video, file viewer, messages, the
//      Notebook's pages and card list) and the context menu open (default,
//      keyboard-focused entry, ticked tag, Properties dialog) get the contrast
//      check at every corruption level, and the clipping and text-size checks
//      at 115% and 130%.
//   6. Keyboard-only pinning with real key presses (verify-keyboard-pin.ts,
//      also npm run test:keyboard).
//   7. The wipe's climax: the supervisor's late chat lines, the fake crash's
//      stop screen and the reboot card get the contrast check at the top
//      corruption level; then its motion and flashing variants run
//      (verify-climax.ts).
//   8. The ending cutscenes, replayed from the gallery: the captions, the
//      news headline cards, the episode's speaker captions and the closing
//      camera-light screen get the contrast check; then every ending's
//      shots, their motion and flashing variants, keyboard Continue and the
//      frame rate run (verify-cutscenes.ts).
//
// Prints component selectors, colours and counts only (never the text).
// Run after `npm run build`:  npm run test:a11y
// AFTERWORD_A11Y_LEVELS=0,5 limits the corruption levels.
import { _electron as electron, ElectronApplication, Page } from "@playwright/test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { initialData, pickData } from "../src/engine/state/store";
import { captureDir } from "./capture-dirs";
import { passBoot } from "./boot";
import { verifyReduceMotion } from "./verify-reduce-motion";
import { verifyKeyboardPin } from "./verify-keyboard-pin";
import { verifyClimax } from "./verify-climax";
import { verifyCutscenes } from "./verify-cutscenes";
import { securityQuestions } from "../src/content/accounts";
import { corruptionLevels } from "../src/content/chapters";
import { AWAY_SECONDS, PRESENCE_CYCLE } from "../src/engine/systems/watch";
import { contentById } from "../src/content";
import {
  BACKMASK_FILE,
  CONTACTS_DRAFT_SAVE,
  CONTACTS_FILE,
  DARK_PHOTO,
} from "../src/content/recovered";
import { nightOrder } from "../src/content/corkboard";
import { ADJUST_STEP, READ_SETTINGS } from "../src/engine/procedural/darkPhoto";

const levels = (process.env.AFTERWORD_A11Y_LEVELS || "0,1,2,3,4,5")
  .split(",")
  .map(Number);
/** Chapter for the sweep: every console tool up to the last is unlocked. */
const CHAPTER = 5;

async function profileAt(corruption: number, textSize = 100) {
  const profile = await mkdtemp(join(tmpdir(), "afterword-a11y-"));
  // The chapter's real starting state: a chat log, pinned cards, open pages.
  const state = {
    ...pickData({ ...chapterStartState(CHAPTER, initialData()), started: true }),
    chapter: CHAPTER,
    corruption,
  };
  await mkdir(join(profile, "saves"), { recursive: true });
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-06T00:00:00Z" }),
  );
  await writeFile(
    join(profile, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, textSize, reduceMotion: true, reduceFlashing: true }),
  );
  // A recorded playtest log, so Settings shows its report buttons enabled
  // and switching the log off shows the offer to clear it.
  await writeFile(
    join(profile, "saves", "playtest.json"),
    JSON.stringify({
      version: 1,
      activeSeconds: 600,
      chapters: { "5": { activeSeconds: 600, longestStall: 240 } },
      hints: { "D5.1": 1 },
      wrongSolves: {},
      solved: [],
      lastProgressAt: 500,
      chapter: 5,
    }),
  );
  return profile;
}

async function launch(profile: string) {
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<string, string>,
  });
  const page = await app.firstWindow();
  await page.getByRole("button", { name: "New assignment", exact: true }).waitFor();
  await page.waitForTimeout(600);
  return { app, page };
}

async function toDesktop(page: Page) {
  await page.getByRole("button", { name: "Continue assignment →", exact: true }).click();
  await passBoot(page);
  await page.locator(".taskbar").waitFor();
  await page.waitForTimeout(1200);
}

async function closeAll(page: Page) {
  for (let i = 0; i < 30 && (await page.locator(".os-window").count()); i++) {
    await page
      .locator('.os-window.active .window-controls button[title="Close"]')
      .last()
      .click()
      .catch(() => {});
    await page.waitForTimeout(250);
  }
}

/** Every program in the Start menu plus every console tool that opens. */
async function surfaces(page: Page) {
  await page.locator(".taskbar .start").click();
  const programs = await page
    .locator(".start-menu .start-grid button")
    .allInnerTexts();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const tools = await page
    .locator(".executor .tools-grid button:not([disabled])")
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || ""));
  return {
    programs: programs.map((p) => p.trim()).filter(Boolean),
    tools: tools.filter(Boolean),
  };
}

async function openSurface(page: Page, kind: "program" | "tool", name: string) {
  await closeAll(page);
  if (kind === "program") {
    await page.locator(".taskbar .start").click();
    await page
      .locator(".start-menu .start-grid")
      .getByRole("button", { name, exact: true })
      .click();
  } else {
    await page
      .locator(".executor .tools-grid")
      .getByRole("button", { name, exact: true })
      .click();
  }
  await page.waitForTimeout(900);
  return (await page.locator(".os-window.active").count()) > 0;
}

// ------------------------------------------------------------ states

/** A view past the initial one: how to get there (mouse is fine for setup). */
type StateView = {
  name: string;
  program?: string;
  tool?: string;
  /** Start-menu search that lists a file to open. */
  file?: string;
  /** Clicked in order, in the active window; the last must exist. */
  steps: string[];
};

/** A reader or page open in each app type. */
const READER_STATES: StateView[] = [
  { name: "Postbox reader", program: "Postbox", steps: [".item-list .item", ".reader"] },
  { name: "Notes reader", program: "Notes", steps: ['.notes-sidebar > button[draggable="true"]', ".reader"] },
  { name: "Notes closed note", program: "Notes", steps: [".closed-note", "[data-closed-note]"] },
  { name: "Snapshots photo", program: "Snapshots", steps: [".photo-grid .photo-open", ".polaroid.large"] },
  { name: "Waveline recording", program: "Waveline", steps: ['.audio-sidebar > button[draggable="true"]', ".reader"] },
  { name: "Driftwood page", program: "Driftwood", steps: ['.browser-sidebar > button[draggable="true"]', ".reader"] },
  { name: "Calendar event", program: "Calendar", steps: ['button[draggable="true"]', ".reader"] },
  { name: "Recycle Bin item", program: "Recycle Bin", steps: ["button[data-bin-id]", ".reader"] },
  { name: "Corkboard card", program: "Corkboard", steps: [".cork-card", ".reader"] },
  { name: "Process viewer row", tool: "Process & Log Viewer", steps: [".process-row", ".reader"] },
  { name: "Hearth Home log", program: "Hearth Home", steps: ['[data-device="Front Door"]', ".log-entry", ".reader"] },
  { name: "Hearth Home frame", program: "Hearth Home", steps: ['[data-device="Doorbell Cam"]', ".saved-frame", ".reader"] },
  { name: "Pulse sheet", program: "Pulse", steps: [".reader"] },
  { name: "Tally sheet", program: "Tally", steps: [".reader"] },
  { name: "MedDrop order", program: "MedDrop", steps: [".meddrop-order button", ".reader"] },
  { name: "Relay thread", program: "Relay", steps: [".relay-message"] },
  { name: "Chat log", program: "Chat", steps: [".chat-bubble"] },
  { name: "Reel video", file: ".mp4", steps: [".reel-screen"] },
  // Playback states of the shared transport (Reel and Waveline): playing,
  // paused, ended, a hovered control and a keyboard-focused control.
  ...(["Waveline", "Reel"] as const).flatMap((player): StateView[] => {
    const open =
      player === "Waveline"
        ? { program: "Waveline", first: ['.audio-sidebar > button[draggable="true"]'] }
        : { file: ".mp4", first: [] as string[] };
    const at = (name: string, steps: string[]): StateView => ({
      name: `${player} ${name}`,
      ...(open.program ? { program: open.program } : { file: open.file }),
      steps: [...open.first, ...steps, ".transport"],
    });
    return [
      at("playing", ["@play"]),
      at("paused", ["@play", "@pause"]),
      at("ended", ["@end"]),
      at("hovered control", ["@play", "@hover"]),
      at("focused control", ["@play", "@focus"]),
    ];
  }),
  // The episode pictures panel while an early episode plays: open, hidden
  // with its button, then shown again (the choice is remembered).
  { name: "Waveline episode pictures", program: "Waveline", steps: ['.audio-sidebar > button:has-text("ep01.wav")', "@play", ".episode-vignette .cutscene-frame"] },
  { name: "Waveline episode pictures hidden", program: "Waveline", steps: ['.audio-sidebar > button:has-text("ep01.wav")', "@play", ".vignette-toggle", '.vignette-toggle[aria-expanded="false"]'] },
  { name: "Waveline episode pictures shown", program: "Waveline", steps: ['.audio-sidebar > button:has-text("ep01.wav")', "@play", ".vignette-toggle", '.episode-vignette .cutscene-frame[role="img"]'] },
  { name: "File viewer", file: ".txt", steps: [".reader"] },
  { name: "Notebook questions", program: "Notebook", steps: [".questions-layout"] },
  { name: "Notebook card list", program: "Notebook", steps: [".card-slot", "@enter", ".slot-picker"] },
  { name: "Notebook evidence", program: "Notebook", steps: ['[role="tab"]:has-text("Evidence")', ".evidence-solved .tray-solved-toggle", ".evidence-card"] },
  { name: "Notebook people", program: "Notebook", steps: ['[role="tab"]:has-text("People")', ".people-grid"] },
  { name: "Notebook timeline", program: "Notebook", steps: ['[role="tab"]:has-text("Timeline")', ".timeline"] },
  // The playtest log switched on, then off: the offer to clear it.
  { name: "Settings playtest offer", program: "Settings", steps: [".playtest-toggle", ".playtest-toggle", ".playtest-offer"] },
];

/** Where the context menu is opened (right-click), per kind of surface. */
const MENU_STATES: (StateView & { target: string })[] = [
  { name: "row menu", program: "Postbox", steps: [".item-list .item"], target: ".item-list .item" },
  { name: "reader menu", program: "Postbox", steps: [".item-list .item", ".reader"], target: ".reader h1" },
  { name: "message menu", program: "Relay", steps: [".relay-message"], target: ".relay-message" },
  { name: "chat bubble menu", program: "Chat", steps: [".chat-bubble"], target: ".chat-bubble" },
  { name: "photo menu", program: "Snapshots", steps: [".photo-open"], target: ".photo-open" },
  { name: "folder menu", program: "My Files", steps: [".tree-row .tree-label"], target: ".tree-row .tree-label" },
  { name: "desktop icon menu", steps: [], target: ".desktop-icon" },
];

/**
 * Fonts the text-size setting must move, per reader state, at 100/115/130.
 * It scales reading text: documents, messages, sheets, deduction sentences
 * and Notebook cards. Window chrome and the context menu stay fixed by design.
 */
const textFonts: Record<string, Record<number, number>> = {};
const fontSample = `(() => {
  const el = document.querySelector(".os-window.active :is(.document-text, .pdf-page, .sheet-view, .reader [style*='font-size'], .relay-message > p, .chat-bubble p, .deduction-sentence, .evidence-card p, .people-grid p, .timeline p)");
  return el ? parseFloat(getComputedStyle(el).fontSize) : 0;
})()`;

async function clickWhen(page: Page, selector: string) {
  const el = page.locator(`.os-window.active ${selector}`).first();
  if (!(await el.count())) return false;
  await el.click({ timeout: 4000 });
  await page.waitForTimeout(250);
  return true;
}

/** The active window's transport: play/pause button, position slider. */
const transport = (page: Page) => page.locator(".os-window.active .transport");
const toggle = (page: Page) => transport(page).locator("button").first();
/** Steps that drive playback; each returns false if the control is missing. */
const PLAYBACK_STEPS: Record<string, (page: Page) => Promise<boolean>> = {
  // Start playback unless it is already running.
  "@play": async (page) => {
    if (!(await toggle(page).count())) return false;
    if (/play/i.test(await toggle(page).innerText())) await toggle(page).click();
    return /pause/i.test(await toggle(page).innerText());
  },
  "@pause": async (page) => {
    if (/pause/i.test(await toggle(page).innerText())) await toggle(page).click();
    return /play/i.test(await toggle(page).innerText());
  },
  // Jump to the end with the keyboard, as a player would.
  "@end": async (page) => {
    const slider = transport(page).locator('input[type="range"]');
    if (!(await slider.count())) return false;
    await slider.focus();
    await page.keyboard.press("End");
    await page.waitForTimeout(300);
    return (await slider.inputValue()) === (await slider.getAttribute("max"));
  },
  "@hover": async (page) => {
    await toggle(page).hover();
    return true;
  },
  // Keyboard focus (focus-visible): from the slider, back one control.
  "@focus": async (page) => {
    await transport(page).locator('input[type="range"]').focus();
    await page.keyboard.press("Shift+Tab");
    return transport(page).evaluate((t) => t.contains(document.activeElement) && document.activeElement !== t.querySelector("input"));
  },
};

async function openState(page: Page, s: StateView) {
  await closeAll(page);
  if (s.program) {
    await page.locator(".taskbar .start").click();
    await page.locator(".start-menu .start-grid").getByRole("button", { name: s.program, exact: true }).click();
  } else if (s.tool) {
    await page.locator(".executor .tools-grid").getByRole("button", { name: s.tool, exact: true }).click();
  } else if (s.file) {
    await page.locator(".taskbar .start").click();
    await page.locator(".start-search").fill(s.file);
    await page.waitForTimeout(150);
    await page.locator(".start-results button:not([aria-label])").first().click();
  }
  await page.waitForTimeout(500);
  for (let i = 0; i < s.steps.length; i++) {
    const step = s.steps[i];
    if (step === "@enter") {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      continue;
    }
    if (step in PLAYBACK_STEPS) {
      if (!(await PLAYBACK_STEPS[step](page).catch(() => false))) return false;
      await page.waitForTimeout(400);
      continue;
    }
    const last = i === s.steps.length - 1;
    const found = last
      ? (await page.locator(`.os-window.active ${step}`).count()) > 0
      : await clickWhen(page, step).catch(() => false);
    if (!found) return false;
  }
  return true;
}

/**
 * Dialogs outside the app windows: the explorer's Rename box (with a name
 * it refuses, so its message shows) and the tray's Date & time panel (set
 * by hand, so its fields are enabled). Each opener returns false when the
 * dialog did not appear.
 */
const DIALOG_STATES: { name: string; open: (page: Page) => Promise<boolean> }[] = [
  {
    name: "Rename dialog",
    open: async (page) => {
      if (!(await openState(page, { name: "My Files", program: "My Files", steps: [] }))) return false;
      await page.locator(".os-window.active").getByRole("textbox", { name: "Search files", exact: true }).fill("memo");
      await page.waitForTimeout(200);
      await page.locator(".os-window.active .file-pane button").first().click({ button: "right" });
      await page.locator(".context-menu").getByRole("menuitem", { name: "Rename", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Rename" });
      await dialog.getByLabel("New name", { exact: true }).fill("a/b");
      await dialog.getByRole("button", { name: "Rename", exact: true }).click();
      return (await dialog.locator(".rename-problem").innerText()).length > 0;
    },
  },
  {
    name: "Date and time panel",
    open: async (page) => {
      await closeAll(page);
      await page.locator(".tray-clock").click();
      const panel = page.getByRole("dialog", { name: "Date and time" });
      await panel.getByRole("checkbox", { name: "Set time automatically", exact: true }).uncheck();
      return panel.getByLabel("Date", { exact: true }).isEnabled();
    },
  },
];

/** Right-click the state's target. Opens the menu; false if it did not. */
async function openMenuOn(page: Page, m: StateView & { target: string }) {
  const scope = m.program ? ".os-window.active " : "";
  await page.locator(`${scope}${m.target}`).first().click({ button: "right", timeout: 4000 });
  await page.waitForTimeout(200);
  return (await page.locator(".context-menu").count()) > 0;
}

/** Inside the stage, with no entry cut off. */
const collectMenuFit = `(() => {
  const menu = document.querySelector(".context-menu");
  if (!menu) return ["no menu"];
  const out = [];
  const stage = document.querySelector(".stage").getBoundingClientRect();
  const r = menu.getBoundingClientRect();
  if (r.bottom > stage.bottom + 1 || r.right > stage.right + 1 || r.top < stage.top - 1 || r.left < stage.left - 1) out.push("menu leaves the stage");
  for (const b of menu.querySelectorAll("button")) {
    if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) out.push("entry clipped");
    const e = b.getBoundingClientRect();
    if (e.bottom > r.bottom + 1 || e.right > r.right + 1) out.push("entry outside the menu");
  }
  return [...new Set(out)];
})()`;

// ------------------------------------------------------------ contrast

interface TextSample {
  selector: string;
  fg: number[];
  /** Resolved background colours (one per gradient stop), or null when the
   * background is a picture and must be sampled from pixels. */
  bg: number[][] | null;
  rect: { x: number; y: number; w: number; h: number };
  large: boolean;
}

/** Runs in the page: every visible text element with its colours. */
const collectText = `(() => {
  const parse = (c) => {
    const m = c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return [0, 0, 0, 0];
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const over = (top, under) => {
    const a = top[3] + under[3] * (1 - top[3]);
    if (!a) return [0, 0, 0, 0];
    return [0, 1, 2].map((i) => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a).concat(a);
  };
  const path = (el) => {
    const parts = [];
    for (let e = el; e && parts.length < 4 && !e.classList?.contains("stage"); e = e.parentElement) {
      const cls = [...(e.classList || [])].filter((c) => !/^(active|focused|selected|open)$/.test(c)).slice(0, 2).join(".");
      parts.unshift(e.tagName.toLowerCase() + (cls ? "." + cls : ""));
    }
    const win = el.closest(".os-window");
    // The app's ID, never its window title (titles can name people).
    const app = win ? win.getAttribute("data-app") || "window" : "shell";
    return app + " :: " + parts.join(" > ");
  };
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(".stage *")) {
    if (!(el instanceof HTMLElement)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    if (el.closest("[aria-hidden='true'], :disabled, [aria-disabled='true'], .drag-shield")) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== "visible" || cs.display === "none") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
    // Is it actually on top at its centre (not covered by another window)?
    const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.left + Math.min(r.width / 2, 8)), r.top + r.height / 2);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) continue;
    // Background layers from the text down to the first opaque one. A CSS
    // gradient counts as each of its colour stops; a real picture (url or
    // nothing opaque behind, e.g. the painted wallpaper) is sampled later.
    let opacity = 1;
    let layers = [[0, 0, 0, 0]];
    let image = false;
    let opaque = false;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      opacity *= Number(s.opacity);
      if (opaque || image) continue;
      const bi = s.backgroundImage;
      const stops = [];
      if (bi && bi !== "none") {
        if (/url\\(/.test(bi) || !/gradient/.test(bi)) { image = true; continue; }
        for (const m of bi.matchAll(/rgba?\\([^)]+\\)/g)) stops.push(parse(m[0]));
      }
      const solid = parse(s.backgroundColor);
      const under = stops.length ? stops.map((c) => over(c, solid)) : [solid];
      // Everything above sits on each of these colours.
      layers = layers.flatMap((top) => under.map((u) => over(top, u))).slice(0, 16);
      if (layers.every((c) => c[3] >= 0.999)) opaque = true;
    }
    if (opacity < 0.15) continue;
    const bgs = image || !opaque ? null : layers;
    const fg = parse(cs.color);
    fg[3] *= opacity;
    const size = parseFloat(cs.fontSize);
    const bold = Number(cs.fontWeight) >= 700;
    const key = path(el) + fg.join() + (bgs ? bgs.join(";") : "img");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      selector: path(el),
      fg,
      bg: bgs,
      rect: { x: r.left, y: r.top, w: r.width, h: r.height },
      large: size >= 24 || (bold && size >= 18.66),
    });
  }
  return out;
})()`;

const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (c: number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
export const contrast = (a: number[], b: number[]) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const blend = (fg: number[], bg: number[]) =>
  [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3]));

/**
 * For text over a picture (the painted wallpaper, images): the background
 * is read from a ring of pixels just outside the text box (inside it,
 * antialiased glyph edges would read as background). The 10th-percentile
 * contrast against those pixels is taken.
 */
function sampledRatio(png: PNG, s: TextSample, scale: number) {
  const ratios: number[] = [];
  const fg = s.fg;
  const x0 = Math.floor((s.rect.x - 3) * scale),
    y0 = Math.floor((s.rect.y - 3) * scale);
  const x1 = Math.ceil((s.rect.x + s.rect.w + 3) * scale),
    y1 = Math.ceil((s.rect.y + s.rect.h + 3) * scale);
  const inner = (x: number, y: number) =>
    x > x0 + 2 * scale && x < x1 - 2 * scale && y > y0 + 2 * scale && y < y1 - 2 * scale;
  for (let y = Math.max(0, y0); y < Math.min(png.height, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(png.width, x1); x++) {
      if (inner(x, y)) continue;
      const i = (y * png.width + x) * 4;
      const px = [png.data[i], png.data[i + 1], png.data[i + 2]];
      ratios.push(contrast(blend(fg, px), px));
    }
  if (!ratios.length) return null;
  ratios.sort((a, b) => a - b);
  return ratios[Math.floor(ratios.length * 0.1)];
}

interface Failure {
  level: number;
  selector: string;
  ratio: number;
  needed: number;
  fg: string;
  bg: string;
}
const hex = (c: number[]) =>
  "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Per corruption level: text pairs checked and the lowest ratio met. */
const perLevel: Record<number, { pairs: number; lowest: number; lowestLarge: number }> = {};
/** The same per kind of state: initial views, readers, menus. */
const perScope: Record<string, { pairs: number; lowest: number; lowestLarge: number }> = {};

async function contrastPass(page: Page, level: number, failures: Failure[], counts: { pairs: number }, scope = "initial") {
  const stats = (perLevel[level] ??= { pairs: 0, lowest: Infinity, lowestLarge: Infinity });
  const scoped = (perScope[scope] ??= { pairs: 0, lowest: Infinity, lowestLarge: Infinity });
  const samples = (await page.evaluate(collectText)) as TextSample[];
  const scale = await page.evaluate(() => devicePixelRatio);
  let png: PNG | null = null;
  for (const s of samples) {
    counts.pairs++;
    const needed = s.large ? 3 : 4.5;
    let ratio: number | null;
    let bgHex = "picture";
    if (s.bg) {
      // The worst stop of a gradient.
      let worst = Infinity;
      for (const bg of s.bg) {
        const r = contrast(blend(s.fg, bg), bg);
        if (r < worst) {
          worst = r;
          bgHex = hex(bg);
        }
      }
      ratio = worst;
    } else {
      png ??= PNG.sync.read(await page.screenshot());
      ratio = sampledRatio(png, s, scale);
    }
    if (ratio !== null) {
      stats.pairs++;
      scoped.pairs++;
      if (s.large) {
        stats.lowestLarge = Math.min(stats.lowestLarge, ratio);
        scoped.lowestLarge = Math.min(scoped.lowestLarge, ratio);
      } else {
        stats.lowest = Math.min(stats.lowest, ratio);
        scoped.lowest = Math.min(scoped.lowest, ratio);
      }
    }
    if (ratio !== null && ratio < needed)
      failures.push({ level, selector: s.selector, ratio: Number(ratio.toFixed(2)), needed, fg: hex(s.fg) + (s.fg[3] < 1 ? `@${s.fg[3].toFixed(2)}` : ""), bg: bgHex });
  }
}

// ------------------------------------------------------------ wipe climax

/**
 * The wipe's late chat lines, the crash's stop screen and the reboot card,
 * at the top corruption level, with the reduced-effect settings the sweep
 * uses (the crash's screens fade; each is measured once it has settled).
 */
async function climaxPass(failures: Failure[], counts: { pairs: number }, missing: Set<string>) {
  const profile = await profileAt(5);
  const state = {
    ...pickData({ ...chapterStartState(7, initialData()), started: true }),
    corruption: 5,
    mounted: true,
    // Late in the wipe: its last stage, with time to read the chat first.
    wipeSeconds: 24,
  };
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  const { app, page } = await launch(profile);
  try {
    await toDesktop(page);
    await closeAll(page);
    await openSurface(page, "program", "Chat");
    const caps = page.locator(".os-window.active .chat-bubble").last();
    await caps.waitFor({ timeout: 10000 });
    await contrastPass(page, 5, failures, counts, "climax");
    for (const phase of ["stop", "reboot"]) {
      const shown = page.locator(`.crash-screen[data-phase="${phase}"]`);
      if (!(await shown.waitFor({ timeout: 40000 }).then(() => true, () => false))) {
        missing.add(`crash ${phase}`);
        continue;
      }
      await page.waitForTimeout(750);
      await contrastPass(page, 5, failures, counts, "climax");
    }
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

// ------------------------------------------------------------ desktop puzzles

/** A profile at the start of `chapter`, at that chapter's corruption. */
async function chapterProfile(chapter: number) {
  const profile = await profileAt(corruptionLevels[chapter]);
  const state = {
    ...pickData({ ...chapterStartState(chapter, initialData()), started: true }),
    corruption: corruptionLevels[chapter],
  };
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  return launch(profile);
}

/**
 * The Chapter 1 account reset (its questions with every "doesn't match"
 * message, then the export it brings out) and the Chapter 3 flipped memo
 * (Waveline's direction and speed row, the caption while it plays the wrong
 * way, then its words), each at its own chapter's corruption level.
 */
async function puzzlePass(failures: Failure[], counts: { pairs: number }, missing: Set<string>) {
  {
    const { app, page } = await chapterProfile(1);
    const level = corruptionLevels[1];
    try {
      await toDesktop(page);
      await openSurface(page, "tool", "Close Account");
      const win = page.locator(".os-window.active");
      await win.getByRole("button", { name: "Reset password", exact: true }).click();
      await win.getByRole("button", { name: "Check answers", exact: true }).click();
      if (!(await win.locator(".reset-miss").count())) missing.add("reset form messages");
      else await contrastPass(page, level, failures, counts, "puzzle");
      for (const q of securityQuestions)
        await win.getByLabel(q.question, { exact: true }).fill(q.accepts[0]);
      await win.getByRole("button", { name: "Check answers", exact: true }).click();
      if (!(await win.locator(".reset-export .reader").waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("reset export");
      else await contrastPass(page, level, failures, counts, "puzzle");
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  {
    const { app, page } = await chapterProfile(3);
    const level = corruptionLevels[3];
    try {
      await toDesktop(page);
      await openSurface(page, "program", "Waveline");
      const win = page.locator(".os-window.active");
      await win.locator(".audio-sidebar button", { hasText: contentById[BACKMASK_FILE].title }).click();
      await win.getByRole("button", { name: "Reverse", exact: true }).click();
      await win.getByRole("button", { name: "▷ Play", exact: true }).click();
      if (!(await win.locator(".heard-caption").waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("flipped memo caption");
      else await contrastPass(page, level, failures, counts, "puzzle");
      await win.getByRole("button", { name: "0.5×", exact: true }).click();
      await win.getByRole("button", { name: "▷ Play", exact: true }).click();
      if (!(await win.locator('.live-transcript[data-heard="speech"]').waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("flipped memo words");
      else await contrastPass(page, level, failures, counts, "puzzle");
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  {
    // Chapter 4: the Corkboard's night strip (untied, part tied, tied wrong,
    // in order) and Snapshots' Adjust panel with the photo's words.
    const { app, page } = await chapterProfile(4);
    const level = corruptionLevels[4];
    try {
      await toDesktop(page);
      await openSurface(page, "program", "Corkboard");
      const win = page.locator(".os-window.active");
      const strip = win.locator(".night-strip");
      if (!(await strip.waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("night strip");
      else {
        const card = (id: string) => strip.locator(`[data-night="${id}"]`);
        const status = strip.locator(".night-status");
        await strip.locator(".night-controls").scrollIntoViewIfNeeded();
        await contrastPass(page, level, failures, counts, "puzzle");
        await card(nightOrder[1]).click();
        await card(nightOrder[0]).click();
        await strip.locator(".night-controls").scrollIntoViewIfNeeded();
        await contrastPass(page, level, failures, counts, "puzzle");
        for (const id of nightOrder.slice(2)) await card(id).click();
        if (!(await status.filter({ hasText: "strings run forward" }).waitFor({ timeout: 5000 }).then(() => true, () => false)))
          missing.add("night strip feedback");
        else await contrastPass(page, level, failures, counts, "puzzle");
        await strip.getByRole("button", { name: "Take the string down", exact: true }).click();
        for (const id of nightOrder) await card(id).click();
        if (!(await strip.locator(".night-time").first().waitFor({ timeout: 5000 }).then(() => true, () => false)))
          missing.add("night strip in order");
        else {
          await strip.locator(".night-controls").scrollIntoViewIfNeeded();
          await contrastPass(page, level, failures, counts, "puzzle");
        }
      }
      await openSurface(page, "program", "Snapshots");
      const snaps = page.locator(".os-window.active");
      await snaps.locator(".photo-open", { hasText: contentById[DARK_PHOTO].body }).click();
      await snaps.getByRole("button", { name: "Adjust", exact: true }).click();
      await contrastPass(page, level, failures, counts, "puzzle");
      await snaps.getByRole("slider", { name: "Brightness" }).focus();
      for (let i = 0; i < READ_SETTINGS.brightness / ADJUST_STEP; i++) await page.keyboard.press("ArrowRight");
      await snaps.getByRole("slider", { name: "Contrast" }).focus();
      for (let i = 0; i < READ_SETTINGS.contrast / ADJUST_STEP; i++) await page.keyboard.press("ArrowRight");
      const words = snaps.locator(".gallery-pane > .reader").nth(1);
      if (!(await words.waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("dark photo words");
      else {
        await words.scrollIntoViewIfNeeded();
        await contrastPass(page, level, failures, counts, "puzzle");
      }
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  {
    // Chapter 5: a file's Properties with its tabs, the Previous versions
    // list with a version selected, and a version opened read-only.
    const { app, page } = await chapterProfile(5);
    const level = corruptionLevels[5];
    try {
      await toDesktop(page);
      await closeAll(page);
      await page.locator(`[data-desktop-file="${CONTACTS_FILE}"]`).click({ button: "right" });
      await page.locator(".context-menu").getByRole("menuitem", { name: "Properties", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Properties" });
      await dialog.getByRole("tab", { name: "General", exact: true }).waitFor();
      await contrastPass(page, level, failures, counts, "puzzle");
      await dialog.getByRole("tab", { name: "Previous versions", exact: true }).click();
      if (!(await dialog.locator(".version-list").waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("previous versions list");
      else {
        await dialog.locator(`[data-version="${CONTACTS_DRAFT_SAVE}"]`).click();
        await contrastPass(page, level, failures, counts, "puzzle");
        await dialog.getByRole("button", { name: "Open", exact: true }).click();
        if (!(await dialog.locator(".version-text").waitFor({ timeout: 5000 }).then(() => true, () => false)))
          missing.add("previous version opened");
        else await contrastPass(page, level, failures, counts, "puzzle");
      }
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  {
    // Chapter 6: the ghost cursor's rename box and the file it carries
    // (glide timing, so each stays on screen long enough to measure), then
    // the Recycle Bin holding what it threw away while Recovery is locked.
    const level = corruptionLevels[6];
    const profile = await profileAt(level);
    const start = chapterStartState(6, initialData());
    const state = {
      ...pickData({ ...start, started: true }),
      corruption: level,
      lockdownAt: start.playtimeSeconds - 600,
    };
    await writeFile(join(profile, "saves", "autosave.json"), JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }));
    await writeFile(join(profile, "saves", "settings.json"), JSON.stringify({ bootSeen: true, reduceMotion: false, reduceFlashing: true }));
    const { app, page } = await launch(profile);
    try {
      await toDesktop(page);
      for (const [sel, name] of [[".ghost-rename", "ghost rename box"], [".ghost-carry", "ghost carried file"]] as const) {
        if (!(await page.locator(sel).waitFor({ timeout: 30000 }).then(() => true, () => false))) missing.add(name);
        else await contrastPass(page, level, failures, counts, "puzzle");
      }
      await page.locator(".ghost-layer").waitFor({ state: "detached", timeout: 30000 });
      // The supervisor's line that follows arrives as a toast: measure once
      // it has finished coming in.
      await page.locator(".chat-toast").waitFor({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(800);
      await openSurface(page, "program", "Recycle Bin");
      const bin = page.locator(".os-window.active .recycle-bin");
      const row = bin.locator(`[data-bin-id="${CONTACTS_FILE}"]`);
      if (!(await row.waitFor({ timeout: 5000 }).then(() => true, () => false))) missing.add("thrown file in the bin");
      else {
        await row.click();
        await contrastPass(page, level, failures, counts, "puzzle");
        await bin.getByRole("button", { name: "Details", exact: true }).click();
        await contrastPass(page, level, failures, counts, "puzzle");
      }
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  {
    // Chapter 5 stealth: a page locked for a while because it was opened
    // under the camera light (its countdown card), and the chat while the
    // supervisor is away (his status line). The save sits a little way into
    // an away stretch with a page locked for ten minutes.
    const level = corruptionLevels[5];
    const profile = await profileAt(level);
    const start = chapterStartState(5, initialData());
    const into = PRESENCE_CYCLE - AWAY_SECONDS + 3;
    const playtimeSeconds = start.playtimeSeconds + into;
    const state = {
      ...pickData({ ...start, started: true }),
      corruption: level,
      playtimeSeconds,
      chapterSeconds: into,
      relocked: { web_team: playtimeSeconds + 600 },
    };
    await writeFile(join(profile, "saves", "autosave.json"), JSON.stringify({ state, version: 1, savedAt: "2026-11-13T00:00:00Z" }));
    const { app, page } = await launch(profile);
    try {
      await toDesktop(page);
      await openSurface(page, "program", "Driftwood");
      const win = page.locator(".os-window.active");
      await win.getByRole("textbox", { name: "Search browser history" }).fill(contentById.web_team.title);
      await win.locator(".browser-sidebar button").filter({ hasText: contentById.web_team.title }).first().click();
      if (!(await win.locator("[data-relocked]").waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("locked page card");
      else await contrastPass(page, level, failures, counts, "stealth");
      await openSurface(page, "program", "Chat");
      if (!(await page.locator('.chat-contact [data-presence="away"]').waitFor({ timeout: 5000 }).then(() => true, () => false)))
        missing.add("chat while away");
      else await contrastPass(page, level, failures, counts, "stealth");
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
}

// ------------------------------------------------------------ ending cutscenes

/**
 * The cutscene captions and headline cards, an episode line and the closing
 * camera-light screen, replayed from the endings gallery with the sweep's
 * reduced-effect settings (each shot is then one held frame).
 */
async function cutscenePass(failures: Failure[], counts: { pairs: number }, missing: Set<string>) {
  const profile = await profileAt(0);
  const state = {
    ...pickData({ ...chapterStartState(2, initialData()), started: true }),
    endingsSeen: ["E0", "A", "B", "C", "D"],
  };
  await writeFile(
    join(profile, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  const { app, page } = await launch(profile);
  const remember = async (n: number) => {
    await page.locator(".ending-grid article").nth(n).getByRole("button", { name: "Remember", exact: true }).click();
  };
  const next = () => page.getByRole("button", { name: "Continue →", exact: true }).click({ timeout: 2000 }).catch(() => undefined);
  try {
    await page.getByRole("button", { name: /^Endings/ }).click();
    // A good ending: through the finale to its cutscene, then the episode.
    await remember(3);
    await page.getByRole("button", { name: "Continue to epilogue →", exact: true }).click({ timeout: 10000 }).catch(() => undefined);
    const cut = page.locator(".cutscene");
    if (!(await cut.waitFor({ timeout: 10000 }).then(() => true, () => false))) missing.add("cutscene shot");
    else {
      for (let i = 0; i < 12; i++) {
        await page.waitForTimeout(700);
        await contrastPass(page, 0, failures, counts, "cutscene");
        if (await page.locator(".episode-stage").count()) break;
        await next();
        await page.waitForTimeout(100);
        if (await page.locator(".episode-stage").count()) {
          await page.waitForTimeout(700);
          await contrastPass(page, 0, failures, counts, "cutscene");
          break;
        }
      }
      if (!(await page.locator(".episode-stage").count())) missing.add("episode speaker");
    }
    for (let i = 0; i < 20 && !(await page.getByRole("button", { name: "Back to the gallery", exact: true }).count()); i++) {
      await next();
      await page.waitForTimeout(300);
    }
    await page.getByRole("button", { name: "Back to the gallery", exact: true }).click();
    // The ending that closes on the camera light: its caption and closing line.
    await remember(1);
    for (let i = 0; i < 20 && !(await page.locator('[data-step="ledShot"]').count()); i++) {
      await next();
      await page.waitForTimeout(300);
    }
    if (!(await page.locator('[data-step="ledShot"]').count())) missing.add("camera light shot");
    else {
      await page.waitForTimeout(1200);
      await contrastPass(page, 0, failures, counts, "cutscene");
      await page.locator('[data-step="done"]').waitFor({ timeout: 5000 });
      await contrastPass(page, 0, failures, counts, "cutscene");
    }
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

/**
 * The opening before a new assignment's first boot (O1): contrast once the
 * log, the file list (some files gone) and the connection line are on screen,
 * then the Skip control by keyboard.
 */
async function coldOpenPass(failures: Failure[], counts: { pairs: number }, missing: Set<string>) {
  const profile = await profileAt(0);
  const { app, page } = await launch(profile);
  try {
    await page.getByRole("button", { name: "New assignment", exact: true }).click();
    // A profile with a save in progress asks before replacing it.
    const over = page.getByRole("button", { name: "Start over", exact: true });
    if (await over.waitFor({ timeout: 1500 }).then(() => true, () => false)) await over.click();
    await page.getByRole("button", { name: "I’m ready →", exact: true }).click();
    const cold = page.locator(".cold-open");
    if (!(await cold.waitFor({ timeout: 5000 }).then(() => true, () => false))) {
      missing.add("cold open");
      return;
    }
    await page.locator(".cold-open-files").waitFor({ timeout: 15000 });
    await page.locator(".cold-open-files li.gone").first().waitFor({ timeout: 8000 });
    await contrastPass(page, 0, failures, counts, "coldopen");
    await page.locator(".cold-open-connect").waitFor({ timeout: 15000 });
    await page.waitForTimeout(1700);
    await contrastPass(page, 0, failures, counts, "coldopen");
    await page.keyboard.press("Escape");
    if (!(await cold.waitFor({ state: "detached", timeout: 3000 }).then(() => true, () => false)))
      missing.add("cold open skip by keyboard");
  } finally {
    await app.evaluate(({ app }) => app.exit()).catch(() => {});
  }
}

// ------------------------------------------------------------ camera notch

/** Per corruption level: the notch against the wallpaper, the lit light against the notch. */
const notchLevels: Record<number, { notch: number; light: number }> = {};
const notchIssues: string[] = [];

/**
 * The camera notch must read at every corruption level (non-text contrast,
 * 3:1): its body against the wallpaper just below it, and the lit light
 * against the notch. It must also let the pointer through.
 */
async function notchPass(page: Page, level: number) {
  const box = await page.locator(".webcam-notch").boundingBox();
  if (!box) {
    notchIssues.push(`level ${level}: notch not shown`);
    return;
  }
  // Light the socket for the measurement, as a watched moment would.
  await page.evaluate(() => {
    const led = document.createElement("div");
    led.className = "webcam-led on notch-probe";
    document.querySelector(".stage")?.appendChild(led);
  });
  await page.waitForTimeout(50);
  const ledBox = await page.locator(".webcam-led.on.notch-probe").boundingBox();
  const passThrough = await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    return !el?.closest(".webcam-notch, .webcam-led");
  }, [box.x + box.width / 2 - 14, box.y + box.height / 2]);
  const scale = await page.evaluate(() => devicePixelRatio);
  const png = PNG.sync.read(await page.screenshot());
  await page.evaluate(() => document.querySelector(".notch-probe")?.remove());
  const at = (x: number, y: number) => {
    const i = (Math.round(y * scale) * png.width + Math.round(x * scale)) * 4;
    return [png.data[i], png.data[i + 1], png.data[i + 2]];
  };
  // Logical notch pixels to screen: the stage is scaled to the window.
  const u = box.width / 56;
  const body = at(box.x + 6 * u, box.y + 4 * u),
    rim = at(box.x + box.width / 2, box.y + 9 * u),
    below = at(box.x + box.width / 2, box.y + box.height + 6 * u);
  // Its edge reads if either the dark body or the light rim stands out.
  const notch = Math.max(contrast(body, below), contrast(rim, below));
  const light = ledBox ? contrast(at(ledBox.x + ledBox.width / 2, ledBox.y + ledBox.height / 2), body) : 0;
  notchLevels[level] = { notch: Number(notch.toFixed(2)), light: Number(light.toFixed(2)) };
  if (notch < 3) notchIssues.push(`level ${level}: notch ${notch.toFixed(2)}:1 on the wallpaper`);
  if (light < 3) notchIssues.push(`level ${level}: lit light ${light.toFixed(2)}:1 on the notch`);
  if (!passThrough) notchIssues.push(`level ${level}: the notch takes the pointer`);
}

// ------------------------------------------------------------ keyboard

const collectControls = `(() => {
  const win = document.querySelector(".os-window.active");
  if (!win) return [];
  const body = win.querySelector(".window-body") || win;
  const path = (el) => {
    const parts = [];
    for (let e = el; e && e !== win && parts.length < 3; e = e.parentElement) {
      const cls = [...(e.classList || [])].slice(0, 2).join(".");
      parts.unshift(e.tagName.toLowerCase() + (cls ? "." + cls : "") + (e.getAttribute("role") ? "[role=" + e.getAttribute("role") + "]" : ""));
    }
    return parts.join(" > ");
  };
  const name = (el) => {
    const by = el.getAttribute("aria-labelledby");
    const labelled = by ? by.split(" ").map((id) => document.getElementById(id)?.textContent || "").join(" ") : "";
    const label = el.id ? document.querySelector('label[for="' + el.id + '"]')?.textContent || "" : "";
    const wrap = el.closest("label")?.textContent || "";
    const alt = [...el.querySelectorAll("img[alt]")].map((i) => i.alt).join(" ");
    return (el.getAttribute("aria-label") || labelled || label || wrap || el.getAttribute("title") || alt || el.textContent || (el.tagName === "INPUT" ? el.getAttribute("placeholder") : "") || "").trim();
  };
  const interactive = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="switch"], [role="slider"], [role="link"], [role="treeitem"], [tabindex]:not([tabindex="-1"])';
  const out = [];
  for (const el of body.querySelectorAll("*")) {
    if (!(el instanceof HTMLElement)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.visibility !== "visible" || r.width < 1 || r.height < 1) continue;
    if (el.closest("[aria-hidden='true'], :disabled, [inert]")) continue;
    const isControl = el.matches(interactive);
    // Clickable by mouse only: a pointer cursor with no control semantics
    // anywhere above it.
    const mouseOnly = !isControl && cs.cursor === "pointer" && !el.closest(interactive) && !(el.parentElement && getComputedStyle(el.parentElement).cursor === "pointer");
    if (!isControl && !mouseOnly) continue;
    out.push({
      path: path(el),
      index: out.length,
      mouseOnly,
      // A roving list's items are one tab stop and the arrow keys.
      tabbable: el.tabIndex >= 0 || el.hasAttribute("data-roving"),
      named: !!name(el),
    });
    el.setAttribute("data-a11y-probe", String(out.length - 1));
  }
  return out;
})()`;

const focusStyle = (i: number) => `(() => {
  const el = document.querySelector('[data-a11y-probe="${i}"]');
  if (!el) return null;
  const snap = () => {
    const s = getComputedStyle(el);
    return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join("|");
  };
  el.blur();
  const before = snap();
  el.focus();
  const focused = document.activeElement === el;
  const after = snap();
  // A focused descendant ring (e.g. a styled wrapper) also counts.
  const parent = el.parentElement ? getComputedStyle(el.parentElement).outlineStyle : "none";
  el.blur();
  return { focused, visible: before !== after || (parent !== "none" && parent !== ""), };
})()`;

interface KeyboardIssue {
  app: string;
  path: string;
  issue: string;
}

async function keyboardPass(page: Page, app: string, issues: KeyboardIssue[], totals: { controls: number }) {
  // Keyboard modality, so :focus-visible styles apply to programmatic focus.
  await page.keyboard.press("Shift");
  await page.keyboard.press("Tab");
  const controls = (await page.evaluate(collectControls)) as {
    path: string;
    index: number;
    mouseOnly: boolean;
    tabbable: boolean;
    named: boolean;
  }[];
  const seen = new Set<string>();
  for (const c of controls) {
    totals.controls++;
    const key = c.path;
    const add = (issue: string) => {
      if (seen.has(key + issue)) return;
      seen.add(key + issue);
      issues.push({ app, path: c.path, issue });
    };
    if (c.mouseOnly) {
      add("clickable without keyboard support");
      continue;
    }
    if (!c.tabbable) add("not in the tab order");
    if (!c.named) add("no accessible name");
    const f = (await page.evaluate(focusStyle(c.index))) as { focused: boolean; visible: boolean } | null;
    if (f && !f.focused && c.tabbable) add("cannot take focus");
    else if (f && !f.visible) add("no visible focus indicator");
  }
}

// ------------------------------------------------------------ clipping

const collectClipping = `(() => {
  const win = document.querySelector(".os-window.active");
  if (!win) return [];
  const out = [];
  for (const el of win.querySelectorAll("*")) {
    if (!(el instanceof HTMLElement)) continue;
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!text) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== "visible" || cs.display === "none") continue;
    if (cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none") continue;
    const clipsX = /hidden|clip/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
    const clipsY = /hidden|clip/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
    // Text that spills past a clipping ancestor.
    let cut = false;
    const r = el.getBoundingClientRect();
    for (let a = el.parentElement; a && a !== win.parentElement; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/hidden|clip/.test(s.overflowX + s.overflowY) && !/auto|scroll/.test(s.overflowY)) {
        const ar = a.getBoundingClientRect();
        if (r.right > ar.right + 2 || r.bottom > ar.bottom + 2) cut = true;
        break;
      }
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break;
    }
    if (clipsX || clipsY || cut) {
      const name = (e) => e.tagName.toLowerCase() + ([...e.classList].slice(0, 2).map((c) => "." + c).join(""));
      out.push((el.parentElement ? name(el.parentElement) + " > " : "") + name(el) + (clipsX ? " [x]" : "") + (clipsY ? " [y]" : "") + (cut ? " [cut]" : ""));
    }
  }
  return [...new Set(out)];
})()`;

// ------------------------------------------------------------ driver

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const out = captureDir("build");
  await mkdir(out, { recursive: true });
  const failures: Failure[] = [];
  const counts = { pairs: 0 };
  const keyboard: KeyboardIssue[] = [];
  const totals = { controls: 0 };
  const clipping: Record<string, string[]> = {};
  const missing = new Set<string>();
  const corruptionMoved = new Set<string>();
  let surfaceCount = 0;
  let app: ElectronApplication | undefined;

  for (const level of levels) {
    ({ app } = await launch(await profileAt(level)));
    const page = await app.firstWindow();
    try {
      await contrastPass(page, level, failures, counts); // portal
      await toDesktop(page);
      await contrastPass(page, level, failures, counts); // empty desktop
      await notchPass(page, level);
      const { programs, tools } = await surfaces(page);
      const all = [
        ...programs.map((n) => ["program", n] as const),
        ...tools.map((n) => ["tool", n] as const),
      ];
      surfaceCount = Math.max(surfaceCount, all.length);
      for (const [kind, name] of all) {
        if (!(await openSurface(page, kind, name))) continue;
        await contrastPass(page, level, failures, counts);
        if (level === levels[0]) await keyboardPass(page, name, keyboard, totals);
      }
      // Reader states: a reader open in each app type.
      for (const s of READER_STATES) {
        if (!(await openState(page, s).catch(() => false))) {
          missing.add(s.name);
          continue;
        }
        await contrastPass(page, level, failures, counts, "reader");
        if (level === levels[0]) {
          await keyboardPass(page, s.name, keyboard, totals);
          (textFonts[s.name] ??= {})[100] = (await page.evaluate(fontSample)) as number;
        }
        if ((await page.locator(".stage").getAttribute("data-corruption")) !== String(level)) corruptionMoved.add(s.name);
      }
      // Menu states: default, with the keyboard on an entry, a ticked tag,
      // and the Properties dialog.
      for (const m of MENU_STATES) {
        if (!(await openState(page, m).catch(() => false)) || !(await openMenuOn(page, m).catch(() => false))) {
          missing.add(m.name);
          continue;
        }
        await contrastPass(page, level, failures, counts, "menu");
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(100);
        await contrastPass(page, level, failures, counts, "menu");
        const tag = page.locator(".context-menu button", { hasText: "Keep for Family" });
        if (await tag.count()) {
          await tag.click();
          await page.waitForTimeout(150);
          if (!(await openMenuOn(page, m).catch(() => false))) missing.add(m.name + " (tagged)");
          else await contrastPass(page, level, failures, counts, "menu");
        }
        const properties = page.locator(".context-menu button", { hasText: "Properties" });
        if (await properties.count()) {
          await properties.click();
          await page.waitForTimeout(200);
          await contrastPass(page, level, failures, counts, "menu");
          await page
            .locator(".properties-dialog")
            .getByRole("button", { name: "Close", exact: true })
            .click();
          await page.waitForTimeout(150);
        } else missing.add(m.name + " (properties)");
      }
      for (const d of DIALOG_STATES) {
        if (!(await d.open(page).catch(() => false))) {
          missing.add(d.name);
          continue;
        }
        await contrastPass(page, level, failures, counts, "dialog");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
      }
      await closeAll(page);
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
    console.log(`corruption ${level}: ${failures.filter((f) => f.level === level).length} contrast failures`);
  }

  await climaxPass(failures, counts, missing);
  await puzzlePass(failures, counts, missing);
  await cutscenePass(failures, counts, missing);
  await coldOpenPass(failures, counts, missing);

  for (const size of [115, 130]) {
    ({ app } = await launch(await profileAt(0, size)));
    const page = await app.firstWindow();
    try {
      await toDesktop(page);
      const { programs, tools } = await surfaces(page);
      for (const [kind, name] of [
        ...programs.map((n) => ["program", n] as const),
        ...tools.map((n) => ["tool", n] as const),
      ]) {
        if (!(await openSurface(page, kind, name))) continue;
        const clipped = (await page.evaluate(collectClipping)) as string[];
        if (clipped.length) clipping[`${size}% ${name}`] = clipped;
      }
      for (const s of READER_STATES) {
        if (!(await openState(page, s).catch(() => false))) {
          missing.add(`${s.name} at ${size}%`);
          continue;
        }
        const clipped = (await page.evaluate(collectClipping)) as string[];
        if (clipped.length) clipping[`${size}% ${s.name}`] = clipped;
        (textFonts[s.name] ??= {})[size] = (await page.evaluate(fontSample)) as number;
      }
      for (const m of MENU_STATES) {
        if (!(await openState(page, m).catch(() => false)) || !(await openMenuOn(page, m).catch(() => false))) {
          missing.add(`${m.name} at ${size}%`);
          continue;
        }
        const fit = (await page.evaluate(collectMenuFit)) as string[];
        if (fit.length) clipping[`${size}% ${m.name}`] = fit;
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
      }
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }

  // Unique failures (one line per selector and colour pair).
  const unique = new Map<string, Failure & { levels: number[] }>();
  for (const f of failures) {
    const k = `${f.selector}|${f.fg}|${f.bg}`;
    const u = unique.get(k);
    if (u) {
      u.levels.push(f.level);
      u.ratio = Math.min(u.ratio, f.ratio);
    } else unique.set(k, { ...f, levels: [f.level] });
  }
  for (const u of unique.values())
    console.log(`CONTRAST ${u.ratio}:1 < ${u.needed}:1  ${u.fg} on ${u.bg}  ${u.selector}  (levels ${[...new Set(u.levels)].join(",")})`);
  for (const k of keyboard) console.log(`KEYBOARD ${k.app} :: ${k.path} — ${k.issue}`);
  for (const [k, v] of Object.entries(clipping)) console.log(`CLIPPED ${k}: ${v.join(", ")}`);
  for (const k of missing) console.log(`MISSING state ${k}`);
  for (const k of corruptionMoved) console.log(`NOTE corruption level moved while in ${k}`);
  for (const k of notchIssues) console.log(`NOTCH ${k}`);
  // A larger text size must really make the text larger in these states.
  // A state with no reading text at all (a video frame) is listed, not failed.
  const noReadingText = Object.entries(textFonts).filter(([, f]) => !f[100] && !f[115] && !f[130]).map(([k]) => k);
  if (noReadingText.length) console.log(`NOTE no reading text in: ${noReadingText.join(", ")}`);
  const textSizeIssues = Object.entries(textFonts).filter(
    ([k, f]) => !noReadingText.includes(k) && !(f[100] > 0 && f[130] > f[115] && f[115] > f[100]),
  );
  for (const [k, f] of textSizeIssues) console.log(`TEXT SIZE ${k}: ${JSON.stringify(f)}`);
  const summary = {
    levels,
    surfaces: surfaceCount,
    textPairsChecked: counts.pairs,
    contrastFailures: unique.size,
    controlsChecked: totals.controls,
    keyboardIssues: keyboard.length,
    clippedSurfaces: Object.keys(clipping).length,
    readerStates: READER_STATES.length,
    menuStates: MENU_STATES.length,
    missingStates: missing.size,
    textSizeIssues: textSizeIssues.length,
    notch: notchLevels,
    perScope: Object.fromEntries(
      Object.entries(perScope).map(([k, v]) => [
        k,
        { pairs: v.pairs, lowestNormal: Number(v.lowest.toFixed(2)), lowestLarge: Number(v.lowestLarge.toFixed(2)) },
      ]),
    ),
    perLevel: Object.fromEntries(
      Object.entries(perLevel).map(([k, v]) => [
        k,
        { pairs: v.pairs, lowestNormal: Number(v.lowest.toFixed(2)), lowestLarge: Number(v.lowestLarge.toFixed(2)) },
      ]),
    ),
  };
  console.log(JSON.stringify(summary));
  await writeFile(
    join(out, "accessibility-report.json"),
    JSON.stringify({ summary, contrast: [...unique.values()], keyboard, clipping }, null, 2),
  );
  if (unique.size || keyboard.length || Object.keys(clipping).length || missing.size || textSizeIssues.length || notchIssues.length) {
    console.log("FAIL accessibility checks");
    process.exitCode = 1;
  } else console.log("ALL ACCESSIBILITY CHECKS PASSED");
}

main()
  .then(verifyReduceMotion)
  .then(verifyClimax)
  .then(verifyCutscenes)
  .then(verifyKeyboardPin)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
