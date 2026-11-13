// Normal-UI checks in the production app. All captures remain private.
import { _electron as electron } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { passBoot, skipColdOpen } from "./boot";
import { captureDir } from "./capture-dirs";

export async function verifyGameEnvironment() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  // Scratch folder by default (see capture-dirs.ts).
  const privateDir = captureDir("environment");
  await mkdir(privateDir, { recursive: true });
  const profile = await mkdtemp(join(tmpdir(), "afterword-environment-ui-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, AFTERWORD_TEST_PROFILE: profile } as Record<
      string,
      string
    >,
  });
  try {
    const page = await app.firstWindow();
    page.setDefaultTimeout(15000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const readyCanvas = async (selector: string) => {
      await page.waitForFunction((selector) => {
        const c = document.querySelector<HTMLCanvasElement>(selector);
        return c
          ?.getContext("2d")
          ?.getImageData(0, 0, c.width, c.height)
          .data.some((v, i) => i % 4 === 3 && v > 0);
      }, selector);
    };
    const closeAll = async () => {
      while (await page.locator(".os-window").count()) {
        await page
          .locator('.os-window.active button[title="Close"]')
          .last()
          .click();
        await page.waitForTimeout(180);
      }
    };
    const open = async (name: string) => {
      await closeAll();
      await page.locator(".taskbar .start").click();
      await page
        .locator(".start-menu")
        .getByRole("button", { name, exact: true })
        .click();
      await page.locator(`.os-window[data-window-id="${name}"]`).waitFor();
      // The window flies in from the Start menu (a spring of about half a
      // second). Measuring or pressing on it before it lands aims at a spot
      // the window then moves away from: wait until it has landed.
      await page.waitForFunction((id) => {
        const w = document.querySelector(`.os-window[data-window-id="${id}"]`);
        return !!w && getComputedStyle(w).transform === "none";
      }, name);
    };
    await page
      .getByRole("button", { name: "New assignment", exact: true })
      .click();
    await page
      .getByRole("button", { name: "I’m ready →", exact: true })
      .click();
    await skipColdOpen(page);
    await readyCanvas(".login-tile canvas");
    const login = await page
      .locator(".login-tile canvas")
      .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    await page
      .locator(".login-tile")
      .screenshot({ path: join(privateDir, "login-portrait.png") });
    await passBoot(page);
    await readyCanvas(".case-person canvas");
    const casePortrait = await page
      .locator(".case-person canvas")
      .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    assert.equal(casePortrait, login);
    console.log("PASS login and case portraits use identical generated pixels");
    const faceSamples = await page
      .locator(".case-person canvas")
      .evaluate((c) => {
        const ctx = (c as HTMLCanvasElement).getContext("2d")!;
        return [
          [20, 18],
          [20, 29],
          [10, 9],
          [20, 42],
        ].map(([x, y]) => [...ctx.getImageData(x + 4, y, 1, 1).data]);
      });
    await open("Notebook");
    await page.getByRole("tab", { name: "People", exact: true }).click();
    await readyCanvas('[data-person="wren"] canvas');
    const notebookSamples = await page
      .locator('[data-person="wren"] canvas')
      .evaluate((c) => {
        const ctx = (c as HTMLCanvasElement).getContext("2d")!;
        return [
          [20, 18],
          [20, 29],
          [10, 9],
          [20, 42],
        ].map(([x, y]) => [
          ...ctx.getImageData(
            Math.floor(60 + (x + 0.5) * 1.5),
            Math.floor(35 + (y + 0.5) * 1.5),
            1,
            1,
          ).data,
        ]);
      });
    assert.deepEqual(notebookSamples, faceSamples);
    console.log("PASS notebook uses the same owner portrait features");
    await page
      .locator('[data-person="wren"]')
      .screenshot({ path: join(privateDir, "notebook-portrait.png") });

    const opened = performance.now();
    await open("Snapshots");
    await page.waitForFunction(
      // The camera roll after the content cut: every photograph a new
      // assignment can see.
      () => document.querySelectorAll(".photo-grid canvas").length >= 12,
    );
    await readyCanvas(".photo-grid canvas");
    const galleryOpenMs = performance.now() - opened;
    await page.bringToFront();
    const scrolling = await page.evaluate(async () => {
      const pane = document.querySelector<HTMLElement>(".gallery-pane")!,
        samples: number[] = [];
      let previous = performance.now();
      for (let i = 0; i < 90; i++) {
        pane.scrollTop = i * 40;
        const now = await new Promise<number>((resolve) =>
          requestAnimationFrame(resolve),
        );
        if (i > 3) samples.push(now - previous);
        previous = now;
      }
      pane.scrollTop = 0;
      return {
        frameP95Ms: samples.sort((a, b) => a - b)[
          Math.floor(samples.length * 0.95)
        ],
        frames: samples.length,
      };
    });
    await page
      .locator(".app-sidebar")
      .getByRole("button", { name: "Professor", exact: true })
      .click();
    assert.equal(await page.locator(".photo-grid .polaroid").count(), 3);
    console.log("PASS Professor album displays its three photographs");
    await page.locator(".photo-open").first().click();
    await page
      .getByRole("button", { name: "Info / EXIF", exact: true })
      .click();
    assert.match(
      await page.locator(".photo-info").innerText(),
      /BramblePhone 6/,
    );
    console.log("PASS photograph selection and metadata display");
    await page
      .locator('.os-window[data-window-id="Snapshots"]')
      .screenshot({ path: join(privateDir, "professor-album.png") });

    await open("My Files");
    await page
      .getByRole("textbox", { name: "Folder address", exact: true })
      .fill("C:\\Users\\wren\\Pictures\\Professor");
    await page
      .getByRole("textbox", { name: "Folder address", exact: true })
      .press("Enter");
    assert.equal(await page.locator(".file-grid .file-icon").count(), 3);
    console.log(
      "PASS album files are navigable through the canonical filesystem",
    );

    await open("Calendar");
    await page
      .getByRole("button", { name: "Previous month", exact: true })
      .click();
    await page
      .locator(".calendar-grid")
      .getByRole("button", { name: "Desk reset" })
      .click();
    assert.match(
      await page.locator(".reader").innerText(),
      /Scheduled 09:30, 90 minutes/,
    );
    console.log(
      "PASS calendar month navigation, event selection and scheduled times",
    );
    const own = await page.locator(".calendar-grid button").count();
    await page.locator('.calendar-app input[type="checkbox"]').check();
    assert.ok((await page.locator(".calendar-grid button").count()) > own);
    console.log("PASS shared calendar layer remains functional");
    await page
      .locator('.os-window[data-window-id="Calendar"]')
      .screenshot({ path: join(privateDir, "calendar-ordinary.png") });
    await page
      .locator(".calendar-app .view-switch")
      .getByRole("button", { name: "Week", exact: true })
      .click();
    assert.equal(await page.locator(".calendar-week .week-day").count(), 7);
    const firstWeek = await page
      .locator(".week-stepper .month-label")
      .innerText();
    await page
      .getByRole("button", { name: "Previous week", exact: true })
      .click();
    assert.notEqual(
      await page.locator(".week-stepper .month-label").innerText(),
      firstWeek,
    );
    await page.locator(".calendar-week .week-day button").first().click();
    assert.ok((await page.locator(".reader").count()) > 0);
    await page
      .locator(".calendar-app .view-switch")
      .getByRole("button", { name: "Month", exact: true })
      .click();
    assert.ok((await page.locator(".calendar-grid button").count()) > 0);
    console.log("PASS calendar week view navigation and event selection");

    await open("Corkboard");
    const viewport = page.locator(".cork-viewport");
    for (let i = 0; i < 5; i++) {
      const fits = await viewport.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.scrollHeight <= el.clientHeight,
      );
      if (!fits) break;
      await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    }
    // A point on empty board space (not a card) to grab.
    const grab = await viewport.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const bottom = Math.min(r.bottom, window.innerHeight) - 20,
        right = Math.min(r.right, window.innerWidth) - 20;
      for (let y = r.top + 160; y < bottom; y += 12)
        for (let x = r.left + 160; x < right; x += 12) {
          const hit = document.elementFromPoint(x, y);
          if (hit && el.contains(hit) && !hit.closest(".cork-card, button"))
            return { x, y };
        }
      return null;
    });
    assert.ok(grab, "corkboard has empty space to grab");
    const before = await viewport.evaluate((el) => [
      el.scrollLeft,
      el.scrollTop,
    ]);
    await page.mouse.move(grab.x, grab.y);
    await page.mouse.down();
    await page.mouse.move(grab.x - 60, grab.y - 40, { steps: 6 });
    await page.mouse.move(grab.x - 140, grab.y - 90, { steps: 6 });
    await page.mouse.up();
    const after = await viewport.evaluate((el) => [
      el.scrollLeft,
      el.scrollTop,
    ]);
    assert.ok(
      after[0] > before[0] || after[1] > before[1],
      `board panned (${before} -> ${after})`,
    );
    assert.equal(await page.locator(".corkboard-app .reader").count(), 0);
    await page.locator(".cork-card").first().click();
    assert.ok((await page.locator(".corkboard-app .reader").count()) > 0);
    console.log("PASS corkboard drag-to-pan with cards still opening");

    await open("Driftwood");
    const address = page.getByRole("textbox", {
      name: "Cached website address",
    });
    const homeAddress = await address.inputValue();
    await page.getByRole("button", { name: "New tab", exact: true }).click();
    assert.equal(await page.locator(".browser-tab").count(), 2);
    await address.fill("not-a-cached-page.test");
    await address.press("Enter");
    await page.getByText("Driftwood is lost at sea.").waitFor();
    await page.locator(".browser-tab").first().click();
    assert.equal(await address.inputValue(), homeAddress);
    assert.equal(await page.getByText("Driftwood is lost at sea.").count(), 0);
    await page.locator(".browser-tab").nth(1).click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    assert.equal(await address.inputValue(), homeAddress);
    await page.locator(".tab-close").nth(1).click();
    assert.equal(await page.locator(".browser-tab").count(), 1);
    for (let i = 0; i < 8; i++) {
      const add = page.getByRole("button", { name: "New tab", exact: true });
      if (await add.isDisabled()) break;
      await add.click();
    }
    assert.ok(
      await page
        .getByRole("button", { name: "New tab", exact: true })
        .isDisabled(),
    );
    console.log(
      "PASS Driftwood tabs open, switch, keep their own history and close",
    );

    // A cached page's clip plays in Reel from the page's own player card.
    await open("Driftwood");
    await address.fill("moonrabbitpdx.com/events");
    await address.press("Enter");
    await page.locator(".cached-video").waitFor();
    await readyCanvas(".cached-video canvas");
    await page
      .locator('.os-window[data-window-id="Driftwood"]')
      .screenshot({ path: join(privateDir, "driftwood-page-clip.png") });
    await page.locator(".cached-video-poster").click();
    const clip = page.locator('.os-window[data-app="Reel"] .reel');
    await clip.waitFor();
    const clipId = await clip.getAttribute("data-video");
    assert.ok(clipId && clipId !== "onboarding", `clip ${clipId} plays`);
    await readyCanvas('.os-window[data-app="Reel"] .reel-screen canvas');
    await clip.getByRole("button", { name: "▷ Play", exact: true }).click();
    await page.waitForFunction(
      () =>
        !/^0:00 /.test(
          document.querySelector('.os-window[data-app="Reel"] .transport span')
            ?.textContent ?? "",
        ),
      undefined,
      { timeout: 5000 },
    );
    assert.ok(
      (await clip.locator(".video-caption").innerText()).trim().length > 0,
    );
    await page
      .locator('.os-window[data-app="Reel"]')
      .screenshot({ path: join(privateDir, "reel-page-clip.png") });
    console.log(
      "PASS a cached page's clip plays in Reel with frames and captions",
    );

    // An ordinary video file opens in Reel from the file explorer.
    await open("My Files");
    await page
      .getByRole("textbox", { name: "Folder address", exact: true })
      .fill("C:\\Users\\wren\\Videos");
    await page
      .getByRole("textbox", { name: "Folder address", exact: true })
      .press("Enter");
    await page.locator(".file-grid .file-icon").first().dblclick();
    const fileVideo = page.locator('.os-window[data-app="Reel"] .reel');
    await fileVideo.waitFor();
    assert.ok(
      ((await fileVideo.getAttribute("data-video")) ?? "onboarding") !==
        "onboarding",
    );
    console.log("PASS ordinary video files open and play in Reel");

    // Voice messages play in Relay with position, length and transcript.
    await open("Relay");
    await page
      .locator(".app-sidebar")
      .getByRole("button", { name: "Dr. Lena Okafor", exact: true })
      .click();
    const bubble = page
      .locator(".relay-message")
      .filter({ has: page.locator(".voice-player") })
      .first();
    await bubble.scrollIntoViewIfNeeded();
    const length = await bubble.locator(".voice-time").innerText();
    await bubble
      .getByRole("button", { name: "Play voice message", exact: true })
      .click();
    await bubble
      .getByRole("button", { name: "Pause voice message", exact: true })
      .waitFor();
    await page.waitForTimeout(1300);
    const position = Number(
      await bubble.locator(".voice-progress").inputValue(),
    );
    assert.ok(position > 0, `voice message advanced (${position}s)`);
    assert.ok((await bubble.locator(".voice-heard").count()) > 0);
    await bubble
      .getByRole("button", { name: "Pause voice message", exact: true })
      .click();
    assert.match(length, /^0:00 \/ \d+:\d\d$/);
    await bubble.screenshot({
      path: join(privateDir, "relay-voice-message.png"),
    });
    console.log("PASS Relay voice messages play with position and transcript");

    await open("Pulse");
    const day = page.getByLabel("Health day", { exact: true });
    await day.fill("2026-01-10");
    const firstLine = await page
      .locator('[data-series="heart-rate"]')
      .getAttribute("points");
    const firstSleep = await page.locator('[data-series="sleep"]').innerHTML();
    await page
      .locator('.os-window[data-window-id="Pulse"]')
      .screenshot({ path: join(privateDir, "health-ordinary.png") });
    await day.fill("2026-01-11");
    assert.notEqual(
      await page.locator('[data-series="heart-rate"]').getAttribute("points"),
      firstLine,
    );
    assert.notEqual(
      await page.locator('[data-series="sleep"]').innerHTML(),
      firstSleep,
    );
    console.log(
      "PASS ordinary health days display distinct heart-rate and sleep-stage charts",
    );
    assert.equal(errors.length, 0);
    console.log("PASS no renderer errors in environment UI checks");
    await writeFile(
      join(privateDir, "environment-ui-metrics.json"),
      JSON.stringify({ galleryOpenMs, scrolling, errors }, null, 2),
    );
    console.log(JSON.stringify({ galleryOpenMs, scrolling }));
  } finally {
    await app.evaluate(({ app }) => app.exit());
  }
}
