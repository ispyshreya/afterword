// Check scripts must never overwrite tracked files by default: every capture
// goes to the git-ignored scratch folder unless the caller opts in.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  captureDir,
  captureKinds,
  CaptureKind,
  SCRATCH_ROOT,
  TRACKED_FLAG,
  TRACKED_OPT_IN,
} from "../scripts/capture-dirs";

const kinds = Object.keys(captureKinds) as CaptureKind[];
const root = join(__dirname, "..");

/** True when git would ignore this (relative) path. */
function ignoredByGit(path: string) {
  try {
    execFileSync("git", ["check-ignore", "-q", "--no-index", path], {
      cwd: root,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

describe("check script output folders", () => {
  it("default to the scratch folder for every kind of capture", () => {
    for (const kind of kinds) {
      const dir = captureDir(kind, {}, []);
      expect(dir.startsWith(SCRATCH_ROOT + "/"), kind).toBe(true);
      expect(dir).not.toMatch(/^(audit|build)\b/);
    }
  });

  it("the scratch folder is ignored by git, the tracked folders are not", () => {
    for (const kind of kinds) {
      const sample = `${captureDir(kind, {}, [])}/sample.png`;
      expect(ignoredByGit(sample), sample).toBe(true);
    }
    expect(ignoredByGit("audit/screenshots/desktop-ch0-1280x720.png")).toBe(
      false,
    );
    const listed = execFileSync("git", ["ls-files", SCRATCH_ROOT], {
      cwd: root,
      encoding: "utf8",
    });
    expect(listed.trim()).toBe("");
  });

  it("writes to tracked folders only on the explicit opt-in", () => {
    for (const kind of kinds) {
      const { tracked } = captureKinds[kind];
      expect(captureDir(kind, { [TRACKED_OPT_IN]: "1" }, [])).toBe(tracked);
      expect(captureDir(kind, {}, ["node", "x", TRACKED_FLAG])).toBe(tracked);
      expect(captureDir(kind, { [TRACKED_OPT_IN]: "0" }, [])).not.toBe(
        tracked,
      );
      expect(captureDir(kind, { [TRACKED_OPT_IN]: "" }, [])).not.toBe(
        tracked,
      );
    }
  });

  it("keeps the existing per-script folder variables working", () => {
    const custom = "C:/somewhere/else/";
    for (const [kind, variable] of [
      ["routes", "AFTERWORD_ROUTE_SCREENSHOTS"],
      ["desktop", "AFTERWORD_DESKTOP_SCREENSHOTS"],
      ["environment", "AFTERWORD_ENVIRONMENT_SCREENSHOTS"],
      ["environmentContact", "AFTERWORD_ENVIRONMENT_SCREENSHOTS"],
      ["setpieces", "AFTERWORD_SETPIECE_FRAMES"],
    ] as const) {
      expect(captureDir(kind, { [variable]: custom }, [])).toBe(
        "C:/somewhere/else",
      );
      // A named folder wins over the tracked opt-in too.
      expect(
        captureDir(kind, { [variable]: custom, [TRACKED_OPT_IN]: "1" }, []),
      ).toBe("C:/somewhere/else");
    }
  });

  it("every capturing script takes its folder from the shared helper", () => {
    const files = [
      ...readdirSync(join(root, "scripts")).map((f) => join("scripts", f)),
      ...readdirSync(join(root, "audit", "scripts")).map((f) =>
        join("audit", "scripts", f),
      ),
    ]
      .filter((f) => /\.(ts|cjs|mjs|js)$/.test(f))
      // The helper itself, and the icon generator, whose output is the
      // packaging icon (a build input, not a check capture).
      .filter((f) => !/capture-dirs|make-icon/.test(f));
    const capturing = files.filter((f) => {
      const text = readFileSync(join(root, f), "utf8");
      return /\.screenshot\(|PNG\.sync\.write|writeFile(Sync)?\([^;]*\.png/.test(
        text,
      );
    });
    expect(capturing.length).toBeGreaterThanOrEqual(10);
    for (const f of capturing) {
      const text = readFileSync(join(root, f), "utf8");
      expect(text, f).toMatch(/captureDir\(/);
      // No hard-coded tracked output folder anywhere in the script.
      expect(text, f).not.toMatch(/["'`](audit\/screenshots|audit\/test-results|build\/)/);
    }
  });
});
