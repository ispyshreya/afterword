// The encrypted volume's key: its third piece is taught by the in-game
// episode lists, and Professor's hints point there. Ids and canon values
// only; no story prose lives in this file.
import { beforeEach, describe, expect, test, vi } from "vitest";
vi.mock("../src/art-next/PixelSprite", async (real) => ({
  ...(await real<object>()),
  PixelSprite: () => null,
}));
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { canon } from "../src/content/canon";
import { contentById } from "../src/content";
import { episodes } from "../src/content/audio";
import { TIDEPOOL_HINT, tidepoolHints } from "../src/content/chapters";
import { validatePassword } from "../src/engine/systems/passwords";
import { askHint, hintTierOf } from "../src/engine/systems/hints";
import { initialData, useGame } from "../src/engine/state/store";
import { chapterStartState } from "../src/engine/state/startAtChapter";
import { QuestionsTab } from "../src/apps/Notebook/Notebook";

const SEVEN = canon.episodes.slice(0, 7);
const initials = SEVEN.map((e) => e.title[0].toUpperCase()).join("");
const render = () => {
  Object.assign(useGame.getInitialState(), useGame.getState());
  return renderToStaticMarkup(createElement(QuestionsTab));
};

beforeEach(() =>
  useGame.setState({
    ...chapterStartState(7, initialData()),
    started: true,
    mounted: false,
  }),
);

describe("the volume key's third piece", () => {
  test("the third piece of the volume key comes from the in-game season list", () => {
    const key = canon.passwords.tidepool;
    const days = String(canon.soberDays);
    const jetty = canon.gps.replace(/\D/g, "").slice(-2);
    expect(key.endsWith(jetty + initials + days)).toBe(true);
    const first = key.slice(0, key.length - (jetty + initials + days).length);
    expect(first.length).toBeGreaterThan(0);
    expect(validatePassword("tidepool", first + jetty + initials + days)).toBe(
      true,
    );
    // Any other run of seven titles would not fit.
    const shifted = canon.episodes
      .slice(1, 8)
      .map((e) => e.title[0].toUpperCase())
      .join("");
    expect(validatePassword("tidepool", first + jetty + shifted + days)).toBe(
      false,
    );
  });

  test("the podcast's home page lists the season numbered, in order", () => {
    const page = contentById.web_lowtide.body;
    let last = -1;
    SEVEN.forEach((e, i) => {
      const at = page.indexOf(`\n${i + 1}. ${e.title}`);
      expect(at, e.title).toBeGreaterThan(last);
      last = at;
    });
    expect(page).toMatch(/Episodes, in order:/);
  });

  test("Waveline lists every episode file with its title", () => {
    SEVEN.forEach((e, i) =>
      expect(episodes[i].title).toBe(
        `ep${String(i + 1).padStart(2, "0")}.wav — ${e.title}`,
      ),
    );
  });

  test("the note's third instruction names where to look", () => {
    expect(canon.texts.readme).toMatch(
      /first letter of each of my season's first seven episodes, in order/,
    );
    expect(contentById.listener.body).toBe(canon.texts.readme);
  });
});

describe("Professor's hints for the volume key", () => {
  test("three tiers; the first names an app and where to look", () => {
    expect(tidepoolHints).toHaveLength(3);
    expect(tidepoolHints[0]).toMatch(/Driftwood/);
    expect(tidepoolHints[0]).toMatch(/episode list/i);
    // The last tier explains each step without printing the key.
    expect(tidepoolHints[2].toUpperCase()).not.toContain(
      canon.passwords.tidepool,
    );
    expect(tidepoolHints[2].toUpperCase()).not.toContain(initials);
  });

  test("the Notebook offers them in the final chapter until the volume is mounted", () => {
    expect(render()).toContain(`data-hint="${TIDEPOOL_HINT}"`);
    expect(hintTierOf(useGame.getState(), TIDEPOOL_HINT)).toBe(-1);
    askHint(TIDEPOOL_HINT);
    expect(hintTierOf(useGame.getState(), TIDEPOOL_HINT)).toBe(0);
    expect(useGame.getState().hintsUsed).toBe(1);
    const html = render();
    expect(html).toContain("Ask Professor 2/3");
    useGame.setState({ mounted: true });
    expect(render()).not.toContain(`data-hint="${TIDEPOOL_HINT}"`);
  });
});
