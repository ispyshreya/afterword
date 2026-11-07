export type SaveShape = {
  chapter: number;
  playtimeSeconds: number;
  flags: string[];
  evidence: string[];
  deductionsSolved: string[];
  endingsSeen: string[];
  [key: string]: unknown;
};
export function decodeSave(input: unknown): SaveShape {
  const value = typeof input === "string" ? JSON.parse(input) : input;
  const data = value?.state || value;
  const fail = () => {
    throw new Error(
      "That save could not be read. Your previous autosave is still safe.",
    );
  };
  if (
    !data ||
    !Number.isInteger(data.chapter) ||
    data.chapter < 0 ||
    data.chapter > 7 ||
    !Number.isFinite(data.playtimeSeconds) ||
    data.playtimeSeconds < 0 ||
    ![
      "flags",
      "evidence",
      "deductionsSolved",
      "endingsSeen",
      "toolsUnlocked",
      "priyaNotes",
      "photosTagged",
      "closedAccounts",
      "notebookNotes",
    ].every(
      (key) =>
        Array.isArray(data[key]) &&
        data[key].every((v: unknown) => typeof v === "string"),
    )
  )
    return fail();
  if (
    !data.settings ||
    !["master", "music", "sfx", "ambience", "voice"].every(
      (key) =>
        typeof data.settings[key] === "number" &&
        data.settings[key] >= 0 &&
        data.settings[key] <= 100,
    ) ||
    ![100, 115, 130].includes(data.settings.textSize) ||
    !["normal", "fast", "instant"].includes(data.settings.transcriptSpeed) ||
    !["reduceMotion", "reduceFlashing", "crt", "fullscreen"].every(
      (key) => typeof data.settings[key] === "boolean",
    )
  )
    return fail();
  if (
    !Array.isArray(data.chatLog) ||
    !data.chatLog.every(
      (m: { who?: unknown; text?: unknown; at?: unknown }) =>
        ["Marcus", "You"].includes(m.who as string) &&
        typeof m.text === "string" &&
        typeof m.at === "number",
    ) ||
    !["openedFiles", "attempts", "tags"].every(
      (key) =>
        data[key] && typeof data[key] === "object" && !Array.isArray(data[key]),
    ) ||
    !["mounted", "killedOwnAfterglow", "started"].every(
      (key) => typeof data[key] === "boolean",
    ) ||
    !Number.isInteger(data.chapterSeconds) ||
    !Number.isFinite(data.mountSeconds) ||
    !Number.isInteger(data.corruption) ||
    data.corruption < 0 ||
    data.corruption > 5 ||
    !(
      data.wipeSeconds === null ||
      (Number.isFinite(data.wipeSeconds) &&
        data.wipeSeconds >= 0 &&
        data.wipeSeconds <= 300)
    ) ||
    !data.endingsSeen.every((id: string) =>
      ["E0", "A", "B", "C", "D"].includes(id),
    ) ||
    // Fields added after 1.0 saves were written are optional.
    !["pinCards", "cooldowns", "hintTiers"].every(
      (key) =>
        data[key] === undefined ||
        (data[key] &&
          typeof data[key] === "object" &&
          !Array.isArray(data[key])),
    ) ||
    !["chatChoices", "openBeats", "firedRules", "objectivesDone", "restoredFiles"].every(
      (key) =>
        data[key] === undefined ||
        (Array.isArray(data[key]) &&
          data[key].every((v: unknown) => typeof v === "string")),
    ) ||
    !(
      data.noHintEndings === undefined ||
      (Array.isArray(data.noHintEndings) &&
        data.noHintEndings.every((id: unknown) =>
          ["E0", "A", "B", "C", "D"].includes(id as string),
        ))
    ) ||
    !(data.run === undefined || ["main", "select"].includes(data.run)) ||
    !(
      data.completedWith === undefined ||
      data.completedWith === null ||
      ["E0", "A", "B", "C", "D"].includes(data.completedWith)
    ) ||
    !(
      data.pendingChats === undefined ||
      (Array.isArray(data.pendingChats) &&
        data.pendingChats.every(
          (p: { id?: unknown; due?: unknown }) =>
            typeof p?.id === "string" && Number.isFinite(p?.due),
        ))
    )
  )
    return fail();
  return data;
}
const memory: Record<string, unknown> = {};
export async function readSaves() {
  return typeof window !== "undefined" && window.afterword
    ? window.afterword.load()
    : memory;
}
export async function writeSave(key: string, value: unknown) {
  if (typeof window !== "undefined" && window.afterword)
    await window.afterword.save(JSON.stringify({ key, value }));
  else memory[key] = JSON.parse(JSON.stringify(value));
}
