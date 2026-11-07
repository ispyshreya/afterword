import { chapterRules, ObjectiveDef } from "../rules";
import { portElleryAlbumIds } from "./taskLists";

// Chapter 4 — "The Lantern Girl".

export const tasks: ObjectiveDef[] = [
  {
    id: "ch4.hidden",
    text: "Check hidden folders",
    counter: { of: { flags: ["showHidden"] }, target: 1 },
  },
  {
    id: "ch4.album",
    text: "Catalog Port Ellery Research photographs",
    counter: {
      of: { seen: portElleryAlbumIds },
      target: portElleryAlbumIds.length,
    },
  },
];

export const rules = chapterRules(4, [
  {
    id: "ch4.greeting",
    when: { event: "chapterStarted" },
    do: [{ chat: "ch4.greeting" }],
  },
  {
    id: "ch4.hiddenShown",
    when: {
      event: "toolUsed",
      id: "Show Hidden",
      value: "on",
      chapter: { min: 4 },
    },
    if: { notFlag: "showHidden" },
    do: [{ setFlag: "showHidden" }],
  },
  {
    id: "ch4.hiddenHidden",
    when: {
      event: "toolUsed",
      id: "Show Hidden",
      value: "off",
      chapter: { min: 4 },
    },
    do: [{ clearFlag: "showHidden" }],
  },
  {
    id: "ch4.reveal",
    when: { event: "deductionSolved", id: "D4.2" },
    do: [{ playSetPiece: "sameScar" }, { chat: "ch4.flagAudio" }],
  },
  {
    id: "ch4.nudge",
    when: { event: "timeInChapter", idle: 360 },
    do: [{ chat: "ch4.nudge" }],
  },
]);
