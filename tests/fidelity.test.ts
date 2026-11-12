// Session 5: spec fidelity and app depth. Test names stay spoiler-free;
// ids and seeds below are data, looked up by key.
import { beforeEach, describe, expect, test } from "vitest";
import {
  drawPortrait,
  faceRows,
  PixelTarget,
  SCAR_COLOR,
  SCAR_PIXELS,
} from "../src/engine/procedural/portrait";
import { portraitSpec } from "../src/content/portraits";
import { canon } from "../src/content/canon";
import { addDays } from "../src/content/dates";
import { content, contentById } from "../src/content";
import { evidenceById } from "../src/content/evidence";
import {
  crossedEntries,
  deviceStatesAt,
  lockEvents,
  scrubMinute,
} from "../src/content/smarthome";
import { hearthItems, viewOf } from "../src/content/visibility";
import { endingSteps, headlinesFor } from "../src/content/endingSteps";
import { chapterTasks, storyRules } from "../src/content/chapters";
import {
  countOf,
  objectiveDone,
  objectiveProgress,
  RuleState,
} from "../src/content/rules";
import { health, heartRateAt } from "../src/content/health";
import { waveformPeaks } from "../src/engine/procedural/waveform";
import { lineAt, transcriptLines } from "../src/engine/audio/transcript";
import { normalizeUrl, pageAt, pageUrl } from "../src/content/media";
import { appItems } from "../src/content/visibility";
import {
  initialData,
  noHintEndingsOf,
  useGame,
} from "../src/engine/state/store";
import { lockdownOrder } from "../src/content/chapters";
import { LOCKDOWN_STEP_SECONDS } from "../src/engine/systems/tools";
import {
  lockdownRoutine,
  PERMISSIONS_TOAST,
} from "../src/content/chapters/ch6";
import { setPieces } from "../src/content/setpieces";
import { readerIllustration } from "../src/content/media";

const W = 40,
  H = 48;
function grid(seed: string) {
  const px: string[] = Array(W * H).fill("bg");
  const t: PixelTarget & { fillStyle: string } = {
    fillStyle: "",
    fillRect(x, y, w, h) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++)
          if (i >= 0 && i < W && j >= 0 && j < H)
            px[j * W + i] = String(this.fillStyle).toLowerCase();
    },
  };
  drawPortrait(t, portraitSpec(seed));
  return px;
}
const ageSeed = readerIllustration(evidenceById.E_AGEPROG)!.seed;

describe("portraits", () => {
  test("portrait pairs required to match share their features without being identical", () => {
    const piece = setPieces.sameScar;
    if (piece.kind !== "reveal") throw new Error("reveal expected");
    const [a, b] = [piece.left.seed, piece.right.seed];
    expect(a).toBe(ageSeed);
    expect(a).not.toBe(b);
    const ga = grid(a),
      gb = grid(b);
    expect(ga.join()).not.toBe(gb.join());
    expect(portraitSpec(a).face).toBe(portraitSpec(b).face);
    expect(faceRows(portraitSpec(a).face)).toEqual(
      faceRows(portraitSpec(b).face),
    );
    for (const [x, y] of SCAR_PIXELS) {
      expect(ga[y * W + x]).toBe(SCAR_COLOR);
      expect(gb[y * W + x]).toBe(SCAR_COLOR);
    }
    // The mark is a 1px curve: no two mark pixels share a row-and-column run.
    expect(new Set(SCAR_PIXELS.map(([, y]) => y)).size).toBe(
      SCAR_PIXELS.length,
    );
  });

  test("a second required pair shares its face shape but differs in detail", () => {
    const piece = setPieces.twoNames;
    if (piece.kind !== "reveal") throw new Error("reveal expected");
    const left = portraitSpec(piece.left.seed),
      right = portraitSpec(piece.right.seed);
    expect(left.face).toBe(right.face);
    expect(left.mustache).toBeTruthy();
    expect(left.mustache).not.toBe(right.mustache);
    expect(grid(piece.left.seed).join()).not.toBe(
      grid(piece.right.seed).join(),
    );
  });

  test("the chat avatar changes in the late chapters", () => {
    const before = portraitSpec("Marcus"),
      after = portraitSpec("MarcusAfter");
    expect(before.eyeHighlight).toBe(true);
    expect(after.eyeHighlight).toBe(false);
    expect(after.mouth).toBe("flat");
  });

  test("only the required portraits carry the shared mark", () => {
    const marked = [
      "Wren",
      "Callie",
      "Marcus",
      "Dunleavy",
      "Kessler",
      "Owen Brandt",
    ];
    for (const seed of marked) {
      const g = grid(seed);
      expect(
        SCAR_PIXELS.every(([x, y]) => g[y * W + x] === SCAR_COLOR),
        seed,
      ).toBe(false);
    }
  });

  test("every person gets a distinct face", () => {
    const seeds = [
      "Wren",
      "Tess",
      "Callie",
      ageSeed,
      "Marcus",
      "Dunleavy",
      "Kessler",
      "Devan Roche",
      "Owen Brandt",
      "Priya Nand",
      "Dr. Lena Okafor",
      "Diane Castellano",
      "Tomás Reyes",
      "Eli Voss",
    ];
    expect(new Set(seeds.map((s) => grid(s).join())).size).toBe(seeds.length);
  });
});

describe("content continuity", () => {
  test("the day-count sheet and its note agree: the sobriety date is day zero", () => {
    expect(addDays(canon.dates.sobriety, canon.soberDays)).toBe("2026-02-06");
    const note = evidenceById.E_DAY749.body;
    expect(note).toContain("Day 0 was January 19, 2024");
    expect(note).not.toMatch(/Day 1 was/);
  });

  test("a junk-folder email has no continuity slip", () => {
    expect(evidenceById.E_DEVAN_JUNK.body).not.toMatch(/\bSam\b/);
  });

  test("file names are unique within each folder (AW-028)", () => {
    // A reading of another file (how it sounds played another way) is not
    // a file of its own.
    const files = content.filter(
      (c) =>
        !c.readingOf &&
        ["My Files", "Waveline", "Snapshots", "Tally", "Notes", "Reel"].includes(
          c.app,
        ),
    );
    const seen = new Map<string, string>();
    for (const f of files) {
      const key = `${f.app}|${f.folder}|${f.title.split(" — ")[0]}`;
      expect(seen.get(key), `${f.id} and ${seen.get(key)}`).toBeUndefined();
      seen.set(key, f.id);
    }
  });

  test("the front-door history has no impossible entries", () => {
    for (const e of lockEvents.filter((e) => e.method === "Keypad (Wren)"))
      expect(e.date <= canon.dates.wrenLock, e.id).toBe(true);
  });
});

describe("endings play in the specified order", () => {
  const kinds = (id: keyof typeof endingSteps) =>
    endingSteps[id].map((s) => s.kind);
  test("each ending's steps", () => {
    expect(kinds("E0")).toEqual([
      "chat",
      "cutscene",
      "card",
      "credits",
      "menu",
    ]);
    expect(kinds("A")).toEqual([
      "chat",
      "toast",
      "cutscene",
      "credits",
      "ledShot",
    ]);
    expect(kinds("B")).toEqual(["cutscene", "credits"]);
    expect(kinds("C")).toEqual([
      "wipeFreezes",
      "chatTypingCloses",
      "windowsClose",
      "dawn",
      "cutscene",
      "episode",
      "credits",
    ]);
    expect(kinds("D")).toEqual([
      ...kinds("C"),
      "lastChat",
      "inbox",
      "titleCard",
    ]);
  });
  test("timed ending shots use their specified lengths", () => {
    const led = endingSteps.A.find((s) => s.kind === "ledShot");
    expect(led && "ms" in led && led.ms).toBe(1000);
    const dawn = endingSteps.C.find((s) => s.kind === "dawn");
    expect(dawn && "ms" in dawn && dawn.ms).toBe(20000);
  });
  test("conditional headlines appear in their place, only for runs that earned them", () => {
    const cut = endingSteps.B.find((s) => s.kind === "cutscene");
    if (!cut || cut.kind !== "cutscene") throw new Error("cutscene expected");
    const plain = headlinesFor(cut.shots, []);
    const full = headlinesFor(cut.shots, ["pressTestimony"]);
    expect(full.length).toBe(plain.length + 1);
    const extra = full.find((t) => !plain.includes(t))!;
    // Fourth of six, before the last two headlines.
    expect(full.indexOf(extra)).toBe(3);
    const headlineMs = cut.shots
      .filter((s) => s.headline)
      .reduce((sum, s) => sum + s.ms, 0);
    expect(headlineMs).toBe(30000);
  });
  test("one ending's black card is silent", () => {
    const card = endingSteps.E0.find((s) => s.kind === "card");
    expect(card && card.kind === "card" && card.silent).toBe(true);
  });
});

const baseState = (): RuleState => ({
  ...initialData(),
  wipeSeconds: null,
});

describe("Marcus's queue (roadmap 2.5)", () => {
  test("every task in every chapter has a counter and can be completed", () => {
    for (let chapter = 0; chapter <= 7; chapter++) {
      const tasks = chapterTasks(chapter);
      expect(tasks.length, `chapter ${chapter}`).toBeGreaterThan(0);
      for (const task of tasks) {
        expect(task.counter.target, task.id).toBeGreaterThan(0);
        const s = baseState();
        expect(objectiveDone(task, s), task.id).toBe(false);
        expect(objectiveProgress(task, s).label).toBe(
          `0/${task.counter.target}`,
        );
        // Satisfy the counter.
        const of = task.counter.of as Record<string, unknown>;
        const done: RuleState = { ...s };
        if ("keptPhotos" in of)
          done.photosTagged = Array.from(
            { length: task.counter.target },
            (_, i) => "p" + i,
          );
        if ("opened" in of)
          done.openedFiles = Object.fromEntries(
            (of.opened as string[]).map((id) => [id, 1]),
          );
        if ("openedAny" in of)
          // One item of each group: the last, which is never the recording.
          done.openedFiles = Object.fromEntries(
            (of.openedAny as string[][]).map((group) => [group.at(-1)!, 1]),
          );
        if ("seen" in of)
          done.openedFiles = Object.fromEntries(
            (of.seen as string[]).map((id) => [id, 1]),
          );
        if ("closed" in of) done.closedAccounts = of.closed as string[];
        if ("flags" in of) done.flags = of.flags as string[];
        if ("tagged" in of)
          done.tags = Object.fromEntries(
            (of.tagged as string[]).map((id) => [
              id,
              (of.tag as string) ?? "Personal",
            ]),
          );
        expect(objectiveDone(task, done), task.id).toBe(true);
        expect(objectiveProgress(task, done).label).toBe(
          `${task.counter.target}/${task.counter.target}`,
        );
      }
    }
  });

  test("the photo task counts live", () => {
    const task = chapterTasks(1).find((t) => t.text.includes("photographs"))!;
    const photos = content.filter((c) => c.app === "Snapshots").slice(0, 4);
    const s = {
      ...baseState(),
      openedFiles: Object.fromEntries(photos.map((p) => [p.id, 1])),
    };
    expect(objectiveProgress(task, s).label).toBe("4/10");
    expect(countOf(task.counter.of, s)).toBe(4);
  });

  test("the store's queue carries the counter for the console", async () => {
    const { currentObjectives } = await import("../src/engine/state/store");
    useGame.setState({ ...initialData(), started: true });
    const q = currentObjectives(useGame.getState());
    expect(q.map((t) => t.progress.label)).toEqual([
      "0/1",
      "0/1",
      "0/1",
      "0/5",
    ]);
  });
});

describe("Hearth Home (roadmap 2.6)", () => {
  const all = hearthItems(viewOf({ ...initialData(), chapter: 0 }));
  test("the log is chronological and the front door follows the lock history exactly, from the start", () => {
    const dates = all.map((i) => i.date);
    expect([...dates].sort()).toEqual(dates);
    const door = all.filter((i) => i.folder === "Front Door");
    expect(door).toHaveLength(lockEvents.length);
    door.forEach((row, i) => expect(row.date).toBe(lockEvents[i].date));
  });
  test("a fast drag across the whole timeline crosses every logged moment", () => {
    const timeline = all.filter(
      (i) => i.folder !== "Saved Frames" && scrubMinute(i.date) !== null,
    );
    const crossed = crossedEntries(timeline, 0, 4000);
    const unlock = canon.dates.unlock;
    expect(crossed.some((i) => i.date === unlock)).toBe(true);
    // In order, and a tiny step that lands past the moment still counts.
    expect(crossed.map((i) => i.date)).toEqual(
      [...crossed.map((i) => i.date)].sort(),
    );
    const m = scrubMinute(unlock)!;
    expect(
      crossedEntries(timeline, m - 1, m + 30).some((i) => i.date === unlock),
    ).toBe(true);
    expect(
      crossedEntries(timeline, m + 1, m + 30).some((i) => i.date === unlock),
    ).toBe(false);
  });
  test("device states follow the slider", () => {
    const m = scrubMinute(canon.dates.unlock)!;
    expect(deviceStatesAt(m - 1, all).door.locked).toBe(true);
    expect(deviceStatesAt(m, all).door.locked).toBe(false);
    expect(
      deviceStatesAt(scrubMinute(canon.dates.manualLock)!, all).door.locked,
    ).toBe(true);
    expect(deviceStatesAt(60, all).thermostat).toBe("64°F");
    expect(deviceStatesAt(12 * 60, all).thermostat).toBe("67°F");
  });
  test("the saved-frame count is whatever the chapter shows", () => {
    const frames = (chapter: number) =>
      hearthItems(viewOf({ ...initialData(), chapter })).filter(
        (i) => i.folder === "Saved Frames",
      ).length;
    expect(frames(0)).toBeLessThan(frames(7));
  });
});

describe("Pulse (roadmap 2.6)", () => {
  test("each day's chart is its own data", () => {
    const shapes = health
      .slice(0, 30)
      .map((d) => d.heartRate.map((p) => p.bpm).join());
    expect(new Set(shapes).size).toBeGreaterThan(20);
    const sleep = health.slice(0, 10).map((d) => d.sleepStages.join());
    expect(new Set(sleep).size).toBeGreaterThan(3);
  });
  test("the last day's chart slows to its canonical value", () => {
    const last = health[health.length - 1];
    const zero =
      Number(canon.dates.heartZero.slice(11, 13)) * 60 +
      Number(canon.dates.heartZero.slice(14, 16));
    expect(heartRateAt(last, zero)).toBe(0);
    expect(heartRateAt(last, zero - 6)).toBeGreaterThan(
      heartRateAt(last, zero - 2),
    );
  });
});

describe("Waveline and Driftwood (roadmap 2.7)", () => {
  test("waveforms are seeded per file", () => {
    const [a, b] = content.filter((c) => c.app === "Waveline");
    expect(waveformPeaks(a.id, a.body, 200)).toEqual(
      waveformPeaks(a.id, a.body, 200),
    );
    expect(waveformPeaks(a.id, a.body, 200)).not.toEqual(
      waveformPeaks(b.id, b.body, 200),
    );
  });
  test("the transcript highlight follows timecodes and line lengths", () => {
    const tape = transcriptLines(evidenceById.E_TAPE_411.body);
    expect(lineAt(tape, 4 * 60 + 11, 390)).toBe(2);
    expect(lineAt(tape, 4 * 60 + 10, 390)).toBe(1);
    const lines = ["a".repeat(10), "b".repeat(30)];
    expect(lineAt(lines, 0, 40)).toBe(0);
    expect(lineAt(lines, 20, 40)).toBe(1);
  });
  test("only exact cached addresses load", () => {
    const pages = appItems(
      "Driftwood",
      viewOf({ ...initialData(), chapter: 7 }),
    );
    expect(pageAt(pages, "the")).toBeNull();
    expect(pageAt(pages, "lowtide")).toBeNull();
    expect(pageAt(pages, "https://www.LowTidePod.com/")?.id).toBe(
      "web_lowtide",
    );
    const urls = pages.map((p) => normalizeUrl(pageUrl(p)));
    expect(new Set(urls).size).toBe(urls.length);
    for (const p of pages) {
      expect(pageUrl(p)).not.toMatch(/\s/);
      expect(pageAt(pages, pageUrl(p))?.id).toBe(p.id);
    }
  });
});

describe("lockdown routine", () => {
  beforeEach(() => useGame.setState({ ...initialData(), started: true }));
  test("both triggers run the same routine", () => {
    const a = storyRules.find((r) => r.id === "ch6.lockdownOpened")!,
      b = storyRules.find((r) => r.id === "ch6.lockdownPinned")!;
    const shape = (r: typeof a) =>
      JSON.stringify(r.do).replace(/"file":"[^"]*"/, '"file":"?"');
    expect(shape(a)).toBe(shape(b));
    expect(shape(a)).toBe(
      JSON.stringify(lockdownRoutine("?")).replace(
        /"file":"[^"]*"/,
        '"file":"?"',
      ),
    );
  });
  test("the speech names the in-game time and every tile announces its lock", () => {
    useGame.setState({ chapter: 6, playtimeSeconds: 3600 });
    useGame.getState().tick();
    useGame.getState().perform(lockdownRoutine("x.txt"));
    const lines = useGame.getState().chatLog.map((m) => m.text);
    expect(lines.some((l) => l.includes("x.txt at 10:00 AM"))).toBe(true);
    expect(lines.length).toBeGreaterThanOrEqual(5);
    const toasts: string[] = [];
    const start = useGame.getState().lockdownAt!;
    for (let i = 1; i <= lockdownOrder.length * LOCKDOWN_STEP_SECONDS; i++) {
      useGame.setState({ toastText: "" });
      useGame.getState().tick();
      if (useGame.getState().toastText)
        toasts.push(useGame.getState().toastText);
    }
    expect(useGame.getState().playtimeSeconds - start).toBe(
      lockdownOrder.length * LOCKDOWN_STEP_SECONDS,
    );
    expect(toasts.filter((t) => t === PERMISSIONS_TOAST)).toHaveLength(
      lockdownOrder.length,
    );
  });
});

describe("badges", () => {
  test("a clean ending's badge survives a new run (AW-044)", () => {
    useGame.setState({ ...initialData(), started: true, hintsUsed: 0 });
    useGame.getState().setEnding("A");
    useGame.getState().newGame();
    expect(useGame.getState().noHintEndings).toEqual(["A"]);
    expect(useGame.getState().endingsSeen).toEqual(["A"]);
  });
  test("older saves keep their badge", () => {
    expect(
      noHintEndingsOf({
        flags: ["x", "endingNoHints_C"],
        noHintEndings: ["A"],
      }),
    ).toEqual(["A", "C"]);
  });
});

void contentById;
