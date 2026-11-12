// The remote wipe's climax in the built app (round 15, E1), part of
// npm run test:a11y. For full effects, Reduce Motion, Reduce Flashing and
// both, on a run loaded inside the wipe's melt stage:
//   1. a window of a wiped app melts off the stage (Reduce Motion: an 80 ms
//      fade), the window an ending needs stays open and clickable, and the
//      melting window never takes the pointer;
//   2. at a batch edge, files fly into the Recycle Bin (never under Reduce
//      Motion), at most six at a time, and the frame rate stays at 55+;
//   3. Reduce Flashing: no strip glitch at any point;
//   4. the supervisor's line for the stage arrives in capitals;
//   5. when the wipe completes (the timer running out with two settings,
//      the console's submit button with the other two): the crash phases
//      in order (no torn screen with either setting), one crash only, then
//      the ending, with nothing of the climax left on screen.
// The run loads at a point in the melt stage (climaxStage), and the stage
// mark on the screen must match it.
// Prints settings, phases, counts and timings only (never story text).
import { _electron as electron, Page } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initialData, pickData } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { REDUCED_MS } from "../src/engine/vfx/effects";
import {
  climaxStage,
  crashTimeline,
  MAX_FLIGHTS_PER_BATCH,
  MELT_MS,
  WIPE_BATCH_SECONDS,
} from "../src/engine/vfx/climax";
import { WIPE_TOTAL_SECONDS } from "../src/engine/systems/clock";
import { CLIMAX_LINES } from "../src/content/chapters/ch7";
import { beatById } from "../src/content/chat";
import { passBoot } from "./boot";

type Combo = { reduceMotion: boolean; reduceFlashing: boolean };
const combos: Combo[] = [
  { reduceMotion: false, reduceFlashing: false },
  { reduceMotion: true, reduceFlashing: false },
  { reduceMotion: false, reduceFlashing: true },
  { reduceMotion: true, reduceFlashing: true },
];
/** Seconds into the wipe when the run loads: the melt stage, just before a batch edge. */
const LOADED_AT = 172;
/** The frame rate the climax must hold (as for dragging, test:windows). */
const MIN_FPS = 55;
/** Timer slack (a frame or two plus a tick). */
const SLACK_MS = 1200;

async function profile(combo: Combo) {
  const dir = await mkdtemp(join(tmpdir(), "afterword-climax-"));
  await mkdir(join(dir, "saves"), { recursive: true });
  const state = {
    ...pickData({ ...chapterStartState(7, initialData()), started: true }),
    corruption: 5,
    mounted: true,
    wipeSeconds: WIPE_TOTAL_SECONDS - LOADED_AT,
  };
  await writeFile(
    join(dir, "saves", "autosave.json"),
    JSON.stringify({ state, version: 1, savedAt: "2026-11-12T00:00:00Z" }),
  );
  await writeFile(
    join(dir, "saves", "settings.json"),
    JSON.stringify({ bootSeen: true, ...combo }),
  );
  return dir;
}

/** Record climax events on the page: melts, flights, glitch values, crash phases. */
async function watch(page: Page) {
  await page.evaluate(() => {
    type Log = {
      melts: { app: string; animation: string; ms: number; pointer: string }[];
      maxFlights: number;
      glitch: string[];
      phases: string[];
      crashMounts: number;
      fades: string[];
    };
    const log: Log = {
      melts: [],
      maxFlights: 0,
      glitch: [],
      phases: [],
      crashMounts: 0,
      fades: [],
    };
    (window as unknown as { __climax: Log }).__climax = log;
    const stage = document.querySelector<HTMLElement>(".stage")!;
    let crash: Element | null = null;
    const seen = new Set<Element>();
    new MutationObserver(() => {
      for (const w of document.querySelectorAll<HTMLElement>(
        ".os-window.melting",
      ))
        if (!seen.has(w)) {
          seen.add(w);
          const cs = getComputedStyle(w);
          log.melts.push({
            app: w.dataset.app ?? "",
            animation: cs.animationName,
            ms:
              parseFloat(cs.animationDuration) *
              (cs.animationDuration.endsWith("ms") ? 1 : 1000),
            pointer: cs.pointerEvents,
          });
        }
      log.maxFlights = Math.max(
        log.maxFlights,
        document.querySelectorAll(".file-flight").length,
      );
      const g = stage.dataset.glitch;
      if (g && log.glitch.at(-1) !== g) log.glitch.push(g);
      if (
        document.querySelector(".glitch-defs") &&
        log.glitch.at(-1) !== "strips"
      )
        log.glitch.push("strips");
      const now = document.querySelector<HTMLElement>(".crash-screen");
      if (now && now !== crash) {
        log.crashMounts++;
        log.fades.push(
          getComputedStyle(now).getPropertyValue("--crash-fade").trim(),
        );
      }
      crash = now;
      const phase = now?.dataset.phase;
      if (phase && log.phases.at(-1) !== phase) log.phases.push(phase);
    }).observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ["class", "data-glitch", "data-phase"],
    });
  });
}

const read = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __climax: {
            melts: {
              app: string;
              animation: string;
              ms: number;
              pointer: string;
            }[];
            maxFlights: number;
            glitch: string[];
            phases: string[];
            crashMounts: number;
            fades: string[];
          };
        }
      ).__climax,
  );

async function openProgram(page: Page, name: string) {
  await page.locator(".taskbar .start").click();
  await page
    .locator(".start-menu .start-grid")
    .getByRole("button", { name, exact: true })
    .click();
  await page.locator(`.os-window[data-window-id="${name}"]`).waitFor();
}

export async function verifyClimax() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const capsLines = new Set(
    CLIMAX_LINES.map((l) => beatById[l.beat].lines[0] as string),
  );
  assert.equal(climaxStage(WIPE_TOTAL_SECONDS - LOADED_AT), "melt");
  for (const combo of combos) {
    // Half the runs complete the wipe from the console instead of the timer.
    const viaConsole = combo.reduceMotion !== combo.reduceFlashing;
    const label = `motion=${combo.reduceMotion} flashing=${combo.reduceFlashing} end=${viaConsole ? "console" : "timer"}`;
    const app = await electron.launch({
      args: ["."],
      env: {
        ...process.env,
        AFTERWORD_TEST_PROFILE: await profile(combo),
      } as Record<string, string>,
    });
    try {
      const page = await app.firstWindow();
      page.setDefaultTimeout(15000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.evaluate("globalThis.__name = (f) => f");
      await page
        .getByRole("button", { name: "Continue assignment →", exact: true })
        .click();
      await passBoot(page);
      await page.locator(".taskbar").waitFor();
      await watch(page);
      // Close whatever the run opened, then a melting app and two an ending needs.
      for (
        let i = 0;
        i < 20 && (await page.locator(".os-window").count());
        i++
      ) {
        await page
          .locator('.os-window.active .window-controls button[title="Close"]')
          .last()
          .click()
          .catch(() => {});
        await page.waitForTimeout(150);
      }
      await openProgram(page, "Postbox");
      await openProgram(page, "Chat");
      await openProgram(page, "Notes");
      // The stage is marked for its CSS.
      assert.equal(
        await page.locator(".stage").getAttribute("data-climax"),
        "melt",
        `${label}: stage not marked`,
      );
      // 1. Notes melts away; Postbox and Chat stay.
      await page
        .locator('.os-window[data-window-id="Notes"]')
        .waitFor({ state: "detached", timeout: 20000 });
      let log = await read(page);
      const melt = log.melts.find((m) => m.app === "Notes");
      assert.ok(melt, `${label}: no melt recorded`);
      assert.equal(
        melt.pointer,
        "none",
        `${label}: melting window takes the pointer`,
      );
      if (combo.reduceMotion) {
        assert.equal(melt.animation, "wipe-fade", label);
        assert.ok(melt.ms <= REDUCED_MS, `${label}: melt ${melt.ms} ms`);
      } else {
        assert.equal(melt.animation, "window-melt", label);
        assert.equal(melt.ms, MELT_MS, label);
      }
      assert.ok(
        !log.melts.some((m) => m.app !== "Notes"),
        `${label}: ${log.melts.map((m) => m.app)}`,
      );
      assert.equal(
        await page.locator('.os-window[data-window-id="Postbox"]').count(),
        1,
      );
      // The mail window still answers clicks.
      await page
        .locator('.os-window[data-window-id="Postbox"] .app-toolbar')
        .getByRole("button", { name: "Drafts", exact: true })
        .click();
      // 4. The stage's line, in capitals, in the chat window.
      // (The chat paces its lines in like typing, so give it a moment.)
      await page.waitForFunction(
        (lines) =>
          [
            ...document.querySelectorAll(
              '.os-window[data-window-id="Chat"] .chat-bubble p',
            ),
          ].some((p) => lines.includes((p.textContent ?? "").trim())),
        [...capsLines],
        { timeout: 15000 },
      );
      // 2. A batch edge passes (the run loaded just before one).
      const edge =
        (Math.floor(LOADED_AT / WIPE_BATCH_SECONDS) + 1) * WIPE_BATCH_SECONDS;
      // Frame rate across the edge, while files fly and the bin squashes.
      await page.waitForFunction(
        (edge) =>
          (document.querySelector<HTMLProgressElement>(".wipe-bar progress")
            ?.value ?? 0) >=
          edge - 1,
        edge,
        { timeout: (edge - LOADED_AT + 15) * 1000 },
      );
      const fps = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            let frames = 0;
            const start = performance.now();
            const frame = (t: number) => {
              frames++;
              if (t - start < 3000) requestAnimationFrame(frame);
              else resolve((frames * 1000) / (t - start));
            };
            requestAnimationFrame(frame);
          }),
      );
      assert.ok(
        fps >= MIN_FPS,
        `${label}: ${fps.toFixed(1)} fps across a batch`,
      );
      await page.waitForFunction(
        ([total, edge]) => {
          const bar =
            document.querySelector<HTMLProgressElement>(".wipe-bar progress");
          return !!bar && bar.value >= edge + 2 && total > 0;
        },
        [WIPE_TOTAL_SECONDS, edge],
        { timeout: (edge - LOADED_AT + 15) * 1000 },
      );
      log = await read(page);
      if (combo.reduceMotion)
        assert.equal(log.maxFlights, 0, `${label}: files flew`);
      else {
        assert.ok(log.maxFlights > 0, `${label}: no files flew`);
        assert.ok(
          log.maxFlights <= MAX_FLIGHTS_PER_BATCH,
          `${label}: ${log.maxFlights} flights`,
        );
      }
      // 5. Complete the wipe: run the timer out from the debug menu, or
      // submit from the console.
      let start: number;
      if (viaConsole) {
        const submit = page.getByRole("button", {
          name: "Submit recovered materials to Trust & Safety",
          exact: true,
        });
        await submit.waitFor();
        start = Date.now();
        await submit.click();
      } else {
        await page.keyboard.press("Control+Shift+D");
        const panel = page.locator(".debug-panel");
        await panel.waitFor();
        await panel
          .getByRole("button", { name: "Skip timers", exact: true })
          .click();
        await panel.getByRole("button", { name: "Close", exact: true }).click();
        start = Date.now();
      }
      await page.locator(".crash-screen").waitFor({ timeout: 5000 });
      await page.locator(".ending-screen").waitFor({ timeout: 15000 });
      const crashMs = Date.now() - start;
      // The ending follows the crash's own length (plus the tick it waited for).
      assert.ok(
        crashMs <= crashTimeline(combo).total + SLACK_MS + 1000,
        `${label}: ${crashMs} ms`,
      );
      await page.waitForTimeout(600);
      log = await read(page);
      const expected =
        combo.reduceMotion || combo.reduceFlashing
          ? ["stop", "black", "reboot"]
          : ["tear", "stop", "black", "reboot"];
      assert.deepEqual(log.phases, expected, label);
      assert.equal(
        log.crashMounts,
        1,
        `${label}: crash shown ${log.crashMounts} times`,
      );
      const fade = combo.reduceFlashing
        ? "600ms"
        : combo.reduceMotion
          ? `${REDUCED_MS}ms`
          : "0ms";
      assert.deepEqual(log.fades, [fade], label);
      if (combo.reduceFlashing)
        assert.ok(
          !log.glitch.includes("strips"),
          `${label}: strip glitch with Reduce Flashing`,
        );
      for (const leftover of [
        ".crash-screen",
        ".climax-tint",
        ".climax-flights",
        ".os-window.melting",
        ".wipe-bar",
      ])
        assert.equal(
          await page.locator(leftover).count(),
          0,
          `${label}: ${leftover} left on screen`,
        );
      assert.deepEqual(errors, [], label);
      console.log(
        `PASS ${label}: melt ${melt.animation} ${melt.ms} ms (pointer ${melt.pointer}), flights max ${log.maxFlights} at ${fps.toFixed(0)} fps, crash ${log.phases.join(">")} fade ${log.fades[0]} in ${(crashMs / 1000).toFixed(1)} s, glitch ${log.glitch.join(",") || "none"}`,
      );
    } finally {
      await app.evaluate(({ app }) => app.exit()).catch(() => {});
    }
  }
  console.log("CLIMAX CHECKS PASSED");
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/verify-climax.ts"))
  verifyClimax().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
