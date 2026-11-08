// F11 / AW-054: a tool unlock is checkpointed straight away. Ids only.
import { beforeEach, describe, expect, test, vi } from "vitest";

const writes: { key: string; value: unknown }[] = [];
vi.mock("../src/engine/state/saves", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/engine/state/saves")>();
  return {
    ...actual,
    writeSave: async (key: string, value: unknown) => {
      writes.push({ key, value: JSON.parse(JSON.stringify(value)) });
      return actual.writeSave(key, value);
    },
  };
});

const { initialData, useGame } = await import("../src/engine/state/store");
const { chapterStartState } = await import(
  "../src/engine/state/startAtChapter"
);
const { deductions } = await import("../src/content/deductions");

const state = () => useGame.getState();
/** Let queued microtasks (the deferred checkpoint) run. */
const settle = () => new Promise((r) => setTimeout(r, 0));
const autosaves = () => writes.filter((w) => w.key === "autosave");
const toolsIn = (w: { value: unknown }) =>
  (w.value as { state: { toolsUnlocked: string[] } }).state.toolsUnlocked;

/** A main run at the start of the chapter where the decryption tool is earned. */
function atChapter5(run: "main" | "select" = "main") {
  useGame.setState({
    ...chapterStartState(5, initialData()),
    run,
    started: true,
  });
}

beforeEach(async () => {
  await settle();
  useGame.setState({ ...initialData() });
  writes.length = 0;
});

describe("tool unlock checkpoint (F11)", () => {
  test("a rule unlock action writes exactly one autosave holding the tool", async () => {
    atChapter5();
    expect(state().toolsUnlocked).not.toContain("Decryptor");
    state().perform([{ unlockTool: "Decryptor" }]);
    await settle();
    expect(writes).toHaveLength(1);
    expect(writes[0].key).toBe("autosave");
    expect(toolsIn(writes[0])).toContain("Decryptor");
  });

  test("the rule executor path (event to rule to unlock) saves once", async () => {
    atChapter5();
    state().fire({ type: "deductionSolved", id: "D5.1" });
    expect(state().toolsUnlocked).toContain("Decryptor");
    await settle();
    expect(autosaves()).toHaveLength(1);
    expect(toolsIn(autosaves()[0])).toContain("Decryptor");
  });

  test("several unlocks in one batch share one write", async () => {
    useGame.setState({ ...initialData(), started: true });
    state().perform([
      { unlockTool: "Decryptor" },
      { unlockTool: "Show Hidden" },
    ]);
    await settle();
    expect(writes).toHaveLength(1);
    expect(toolsIn(writes[0])).toEqual(
      expect.arrayContaining(["Decryptor", "Show Hidden"]),
    );
  });

  test("re-granting a tool already held writes nothing", async () => {
    useGame.setState({ ...initialData(), started: true });
    state().perform([{ unlockTool: initialData().toolsUnlocked[0] }]);
    await settle();
    expect(writes).toHaveLength(0);
  });

  test("an unlock inside a solve rides on the solve's own save", async () => {
    atChapter5();
    const d = deductions.find((x) => x.id === "D5.1")!;
    for (const slot of d.slots)
      if (slot.type === "card") state().pin(slot.answer);
    expect(
      state().solve(
        d.id,
        d.slots.map((s) => s.answer),
      ),
    ).toBe(true);
    expect(state().toolsUnlocked).toContain("Decryptor");
    const issued = autosaves().length;
    expect(issued).toBeGreaterThan(0);
    expect(toolsIn(autosaves()[0])).toContain("Decryptor");
    await settle();
    // No extra write once the deferred checkpoint runs.
    expect(autosaves()).toHaveLength(issued);
  });

  test("a Chapter Select run checkpoints to its own slot, never the main autosave", async () => {
    atChapter5("select");
    state().perform([{ unlockTool: "Decryptor" }]);
    await settle();
    expect(writes.map((w) => w.key)).toEqual(["select"]);
    expect(toolsIn(writes[0])).toContain("Decryptor");
  });

  test("starting from Chapter Select seeds tools without touching the main slots", async () => {
    await state().startAtChapter(6);
    await settle();
    expect(state().toolsUnlocked).toContain("Decryptor");
    const keys = writes.map((w) => w.key);
    expect(keys).not.toContain("autosave");
    expect(keys).not.toContain("chapter5");
    expect(keys.filter((k) => k === "select")).toHaveLength(1);
  });
});
