// Where check scripts write their screenshots, recordings and reports.
//
// By default every capture goes to a git-ignored scratch folder, so no check
// run can overwrite a tracked file. Writing into the tracked audit folders
// (audit/screenshots, audit/test-results) or build/ needs an explicit opt-in:
//
//   AFTERWORD_CAPTURE_TRACKED=1   every script writes to its tracked folder
//   --capture-tracked             the same, as a command-line flag
//
// The per-script variables (AFTERWORD_ROUTE_SCREENSHOTS and friends below)
// still send one script's output to any folder you name; they win over both.

/** The git-ignored scratch folder (listed in .gitignore). */
export const SCRATCH_ROOT = ".scratch";
export const TRACKED_OPT_IN = "AFTERWORD_CAPTURE_TRACKED";
export const TRACKED_FLAG = "--capture-tracked";

export const captureKinds = {
  artNext: { env: "AFTERWORD_ART_OUTPUT", tracked: ".scratch/art-next" },
  artNextPrivate: { env: "AFTERWORD_ART_PRIVATE_OUTPUT", tracked: "audit/screenshots/SPOILERS/art-next" },
  /** Route script (npm run test:ui) screenshots. */
  routes: {
    env: "AFTERWORD_ROUTE_SCREENSHOTS",
    tracked: "audit/screenshots/SPOILERS/routes",
  },
  /** Chapter 0 desktop captures from npm run test:windows. */
  desktop: {
    env: "AFTERWORD_DESKTOP_SCREENSHOTS",
    tracked: "audit/screenshots",
  },
  /** Private captures and metrics from npm run test:environment. */
  environment: {
    env: "AFTERWORD_ENVIRONMENT_SCREENSHOTS",
    tracked: "audit/screenshots/SPOILERS/session-7",
  },
  /** Contact sheets from npm run test:environment. */
  environmentContact: {
    env: "AFTERWORD_ENVIRONMENT_SCREENSHOTS",
    tracked: "audit/screenshots",
  },
  /** Frame sequences from npm run record:setpieces. */
  setpieces: {
    env: "AFTERWORD_SETPIECE_FRAMES",
    tracked: "audit/screenshots/SPOILERS/setpieces",
  },
  /** Portrait sheets from scripts/render-portraits.ts. */
  portraits: {
    env: "AFTERWORD_PORTRAIT_OUTPUT",
    tracked: "audit/screenshots/SPOILERS/portraits",
  },
  /** Spoiler-free audit probe captures (audit/scripts/probe.ts). */
  probe: {
    env: "AFTERWORD_PROBE_OUTPUT",
    tracked: "audit/screenshots",
  },
  /** Spoiler-bearing audit probe captures. */
  probeSpoilers: {
    env: "AFTERWORD_PROBE_OUTPUT",
    tracked: "audit/screenshots/SPOILERS",
  },
  /** Audit probe results (runtime-probe.json, failure capture). */
  probeResults: {
    env: "AFTERWORD_PROBE_OUTPUT",
    tracked: "audit/test-results",
  },
  /** Failure capture from npm run test:deductions (shows game content). */
  deductions: {
    env: "AFTERWORD_DEDUCTION_CAPTURES",
    tracked: "audit/screenshots/SPOILERS/deductions",
  },
  /** Ending cutscene shots from the cutscene check (opt-in, story content). */
  cutscenes: {
    env: "AFTERWORD_CUTSCENE_SHOTS",
    tracked: "audit/screenshots/SPOILERS/cutscenes",
  },
  /** Packaged-build checks: layout, portable launch, smoke test. */
  build: {
    env: "AFTERWORD_BUILD_CAPTURES",
    tracked: "build",
  },
} as const;

export type CaptureKind = keyof typeof captureKinds;

type Env = Record<string, string | undefined>;

/** True when the caller explicitly asked to write into tracked folders. */
export function wantsTrackedCaptures(
  env: Env = process.env,
  argv: readonly string[] = process.argv,
) {
  const value = (env[TRACKED_OPT_IN] || "").trim().toLowerCase();
  return (
    argv.includes(TRACKED_FLAG) || ["1", "true", "yes"].includes(value)
  );
}

/**
 * The folder one kind of capture goes to (relative to the project root,
 * without a trailing slash). A per-script variable wins, then the tracked
 * opt-in, then the scratch default.
 */
export function captureDir(
  kind: CaptureKind,
  env: Env = process.env,
  argv: readonly string[] = process.argv,
): string {
  const { env: variable, tracked } = captureKinds[kind];
  const chosen = env[variable]?.trim();
  const dir = chosen
    ? chosen
    : wantsTrackedCaptures(env, argv)
      ? tracked
      : `${SCRATCH_ROOT}/${kind}`;
  return dir.replace(/[\\/]+$/, "");
}
