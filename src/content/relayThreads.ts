/**
 * Relay texting history, written as bursts of real conversation.
 *
 * Each burst is [start, lines]. The start is a wall-clock "YYYY-MM-DD HH:MM".
 * Each line begins with a speaker code: W is Wren; any other letter is a
 * person in the thread (see `relaySpeakers`). An optional leading "+N" sets
 * the minutes since the previous line; without it the reply gap is a short,
 * natural pause derived from the line itself.
 *
 * Ordinary life only. Evidence messages live in evidence.ts and are unchanged.
 */
export type Burst = [start: string, lines: string[]];

export const relaySpeakers: Record<string, Record<string, string>> = {
  Tess: { T: "TESS" },
  Devan: { D: "DEVAN" },
  Mom: { M: "MOM" },
  "Dr. Lena Okafor": { L: "LENA" },
  Sam: { S: "SAM" },
  "low tide crew": { T: "TESS", J: "JULES" },
};

const tess: (Burst | number)[] = [
  158,
  [
    "2025-12-17 22:55",
    [
      "T You left your scarf at the potluck. The long one.",
      "W of course i did. it has to be returned to me like a lost pet",
    ],
  ],
  30,
  [
    "2026-02-03 17:45",
    [
      "T Trailer checked on the cheap earbuds. It holds up.",
      "W thank you. truly",
    ],
  ],
  [
    "2026-02-05 12:10",
    [
      "W i bought the good oats. this is your official notice that we are a good oats household now",
      "T I'm proud and slightly concerned.",
    ],
  ],
  4,
];

const devan: (Burst | number)[] = [
  80,
  [
    "2025-12-08 17:45",
    [
      "D my sister's in town next week and wants to play your show in the car. is that weird",
      "W not weird. tell her to start at episode 1. tell her i say hi",
      "D will do",
    ],
  ],
];

const mom: (Burst | number)[] = [
  78,
  [
    "2025-12-12 09:30",
    [
      "M You don't have to come for Christmas.",
      "W i know. thank you for saying it. we'll put you on the screen",
      "M Please don't put me on the little screen in the kitchen again.",
      "W big screen. proper guest. no view of the sink",
    ],
  ],
  27,
];

const lena: (Burst | number)[] = [
  38,
  [
    "2025-12-22 21:30",
    [
      "W [Voice memo · 0:52] the season's done. all eight out. i thought i'd feel finished and mostly i feel like i carried a couch up the stairs and someone said you can put it down now",
      "L [Voice memo · 0:37] Put it down, then. Rest before you pick up the next one.",
    ],
  ],
  7,
];

const sam: (Burst | number)[] = [
  73,
  [
    "2025-12-21 13:30",
    [
      "W i made banana bread. it's good. it's very dense. you've been a bad influence",
      "S dense is a texture. coming over",
    ],
  ],
  14,
];

const crew: (Burst | number)[] = [
  77,
  [
    "2025-12-09 13:16",
    [
      "T This year's invoices are filed. All of them.",
      "J episode folders are dated and labeled",
      "W look at us being professionals. nobody mention the green microphone",
      "J i already put a little green square on the inventory sheet",
    ],
  ],
  24,
];

/**
 * Each thread as written, oldest burst first. A number stands for that many
 * lines removed in the content cut (retired.ts), so later messages keep
 * their ids.
 */
export const relayHistory: Record<string, (Burst | number)[]> = {
  Tess: tess,
  Devan: devan,
  Mom: mom,
  "Dr. Lena Okafor": lena,
  Sam: sam,
  "low tide crew": crew,
};

/** The bursts still on the phone, by thread. */
export const relayThreads: Record<string, Burst[]> = Object.fromEntries(
  Object.entries(relayHistory).map(([contact, bursts]) => [
    contact,
    bursts.filter((b): b is Burst => typeof b !== "number"),
  ]),
);
