import { expect, test } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { portraitSpec } from "../src/content/portraits";
import baseline from "./fixtures/session-7-preservation.json";

test("owner portrait aliases select identical features", () => {
  expect(portraitSpec("Wren")).toEqual(portraitSpec("Wren Castellano"));
});
test("established character portrait definitions are unchanged", () => {
  expect(
    createHash("sha256")
      .update(readFileSync("src/content/portraits.ts"))
      .digest("hex"),
  ).toBe(baseline.otherPortraits);
});
test("login and case interfaces render the portrait component instead of initials", () => {
  // The login tile lives in the boot sequence (set piece 1).
  for (const file of [
    "src/engine/os/BootSequence.tsx",
    "src/apps/AppRouter.tsx",
  ]) {
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/>WC</);
    expect(source).toMatch(/<Portrait name="Wren"/);
  }
});
