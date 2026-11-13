/**
 * How the Properties > Previous versions tab reports an opened or restored
 * version to the rule tables (content/versions.ts has the version lists).
 * Kept apart so a chapter table can name a version without importing the
 * filesystem.
 */
export const VERSIONS_TOOL = "Previous versions";
/** The value it reports: `<file id>/<version id>`. */
export const versionKey = (fileId: string, versionId: string) =>
  `${fileId}/${versionId}`;
