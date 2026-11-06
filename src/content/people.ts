import { Knowledge, RevealCondition, isRevealed } from "./reveal";

// Every person the player can learn about. A card appears only when its
// `when` condition holds, and each description line has its own condition,
// so the Notebook People tab and the Incident Report list grow with the
// player's actual knowledge. Line ids are stable keys used by tests.
export type PersonLine = {
  id: string;
  text: string;
  when?: RevealCondition;
  /** Written by the player in the margin rather than printed on the card. */
  hand?: boolean;
};
export type Person = {
  id: string;
  name: string;
  /** Seed for the procedural portrait. */
  portrait: string;
  when: RevealCondition;
  lines: PersonLine[];
  /** Listed in the Incident Report person-of-interest dropdown. */
  reportable: boolean;
};

const s2Public: string[] = [
  "web_2009",
  "web_voss",
  "web_forum",
  "episode1",
  "episode2",
  "episode3",
  "episode4",
  "script1",
  "script2",
  "script3",
  "script4",
];

export const people: Person[] = [
  {
    id: "wren",
    name: "Wren Castellano",
    portrait: "Wren Castellano",
    when: { chapter: 0 },
    reportable: false,
    lines: [
      { id: "wren.l1", text: "31. Host of Low Tide. Portland, Oregon." },
      {
        id: "wren.l2",
        text: "Sober since January 19, 2024.",
        when: {
          any: [
            { opened: ["E_SOBER_CHIP", "E_DAY749"] },
            { pinned: "E_SOBER_CHIP" },
            { solved: "D1.1" },
          ],
        },
      },
      {
        id: "wren.l3",
        text: "Someone else deleted her files after she died.",
        when: { solved: "D1.2" },
        hand: true,
      },
      {
        id: "wren.l4",
        text: "Someone was inside her laptop.",
        when: { solved: "D2.3" },
        hand: true,
      },
    ],
  },
  {
    id: "marcus",
    name: "Marcus Hale",
    portrait: "Marcus Hale",
    when: { chapter: 0 },
    reportable: true,
    lines: [
      { id: "marcus.l1", text: "Your supervisor. Trust & Safety, Afterword." },
      {
        id: "marcus.l2",
        text: "Marcus Dunleavy.",
        when: { solved: "D6.1" },
        hand: true,
      },
      {
        id: "marcus.l3",
        text: "The man at her door.",
        when: { solved: "D6.3" },
        hand: true,
      },
    ],
  },
  {
    id: "diane",
    name: "Diane Castellano",
    portrait: "Diane Castellano",
    when: { chapter: 0 },
    reportable: false,
    lines: [
      {
        id: "diane.l1",
        text: "Wren’s mother. Tucson, Arizona. Asked for the photographs.",
      },
    ],
  },
  {
    id: "tess",
    name: "Tess Albright",
    portrait: "Tess Albright",
    when: { chapter: 0 },
    reportable: true,
    lines: [
      { id: "tess.l1", text: "Producer of Low Tide. Wren’s best friend." },
      {
        id: "tess.l2",
        text: "Her code opened the door at 2:14. She said she wasn’t there.",
        when: { solved: "D4.1" },
        hand: true,
      },
      {
        id: "tess.l3",
        text: "Callie Brandt.",
        when: { solved: "D4.2" },
        hand: true,
      },
      {
        id: "tess.l4",
        text: "She found Wren already gone.",
        when: { solved: "D5.1" },
        hand: true,
      },
    ],
  },
  {
    id: "devan",
    name: "Devan Roche",
    portrait: "Devan Roche",
    when: { chapter: 0 },
    reportable: true,
    lines: [
      { id: "devan.l1", text: "Wren’s ex. Line cook." },
      {
        id: "devan.l2",
        text: "He was on a livestream when ‘his’ message was sent.",
        when: { solved: "D2.1" },
        hand: true,
      },
      {
        id: "devan.l3",
        text: "His warning was hidden from her.",
        when: { solved: "D2.3" },
        hand: true,
      },
    ],
  },
  {
    id: "lena",
    name: "Dr. Lena Okafor",
    portrait: "Dr. Lena Okafor",
    when: { chapter: 0 },
    reportable: false,
    lines: [{ id: "lena.l1", text: "Wren’s sponsor. Voice memos, mostly." }],
  },
  {
    id: "owen",
    name: "Owen Brandt",
    portrait: "Owen Brandt",
    when: {
      any: [
        { opened: ["E_OWEN_DRAFT", "E_OWEN_EMAILS", ...s2Public] },
        { chapter: 3 },
      ],
    },
    reportable: true,
    lines: [
      { id: "owen.l1", text: "Someone Wren kept trying to reach." },
      {
        id: "owen.l2",
        text: "Callie Brandt’s older brother.",
        when: {
          any: [{ opened: ["E_OWEN_EMAILS", ...s2Public] }, { chapter: 3 }],
        },
      },
      {
        id: "owen.l3",
        text: "A deputy in Port Ellery…",
        when: { solved: "D3.3" },
        hand: true,
      },
    ],
  },
  {
    id: "callie",
    name: "Callie Brandt",
    portrait: "Callie Brandt",
    when: { any: [{ opened: s2Public }, { chapter: 3 }] },
    reportable: true,
    lines: [
      {
        id: "callie.l1",
        text: "Sixteen. Missing since Lantern Night, October 17, 2009.",
      },
      {
        id: "callie.l2",
        text: "She survived. She is Tess.",
        when: { solved: "D4.2" },
        hand: true,
      },
    ],
  },
  {
    id: "reyes",
    name: "Tomás Reyes",
    portrait: "Tomás Reyes",
    when: {
      any: [
        { opened: ["reyes_obit", "union_tape", "web_union", ...s2Public] },
        { chapter: 3 },
      ],
    },
    reportable: false,
    lines: [
      {
        id: "reyes.l1",
        text: "Union organizer at the cannery. Drowned on Lantern Night.",
      },
      {
        id: "reyes.l2",
        text: "Callie saw it happen.",
        when: { solved: "D5.2" },
        hand: true,
      },
    ],
  },
  {
    id: "voss",
    name: "Eli Voss",
    portrait: "Eli Voss",
    when: {
      any: [
        { opened: ["web_voss", "episode3", "episode4", "script3", "script4"] },
        { chapter: 3 },
      ],
    },
    reportable: false,
    lines: [
      {
        id: "voss.l1",
        text: "Blamed for Callie’s disappearance. Died in Hancock County Jail, 2010.",
      },
    ],
  },
  {
    id: "kessler",
    name: "Daniel Kessler",
    portrait: "Daniel Kessler",
    when: {
      any: [
        {
          opened: [
            "E_KESSLER_SEAFOOD",
            "E_ABOUT_AFTERWORD",
            "web_team",
            "episode8",
            "script8",
          ],
        },
        { solved: "D5.2" },
      ],
    },
    reportable: true,
    lines: [
      {
        id: "kessler.l1",
        text: "Kessler Seafood, vice president 2008–2012.",
        when: { opened: ["E_KESSLER_SEAFOOD", "episode8", "script8"] },
      },
      {
        id: "kessler.l2",
        text: "Founder of Afterword.",
        when: { opened: ["E_ABOUT_AFTERWORD", "web_team"] },
      },
      { id: "kessler.l3", text: "D.K.", when: { solved: "D5.2" }, hand: true },
    ],
  },
  {
    id: "priya",
    name: "Priya",
    portrait: "Priya Nand",
    when: { any: [{ flag: "askedAbout0388" }, { opened: "E_PRIYA_NOTES" }] },
    reportable: true,
    lines: [
      {
        id: "priya.l1",
        text: "EXEC-0388. The executor before you. Reassigned.",
      },
      {
        id: "priya.l2",
        text: "She asked about the deletions.",
        when: { opened: "E_PRIYA_NOTES" },
        hand: true,
      },
    ],
  },
];

export type RevealedPerson = Omit<Person, "lines" | "when"> & {
  lines: PersonLine[];
};

export function revealedPeople(k: Knowledge): RevealedPerson[] {
  return people
    .filter((p) => isRevealed(p.when, k))
    .map(({ when: _when, lines, ...rest }) => ({
      ...rest,
      lines: lines.filter((l) => isRevealed(l.when, k)),
    }));
}

export function reportablePeople(k: Knowledge): RevealedPerson[] {
  return revealedPeople(k).filter((p) => p.reportable);
}

export const personById = Object.fromEntries(people.map((p) => [p.id, p]));
