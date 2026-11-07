// Canon-consistency scanner (roadmap 4.2). Reads every player-visible string
// and reports any claim that contradicts src/content/canon.ts: times on the
// key night, event dates, people's names, episode titles and dates, and the
// fixed identifiers (device, executor IDs, endpoint, address, coordinates).
// The scanner only reads canon; it never changes it.
import { canon, CanonEvent } from "../src/content/canon";

export interface CorpusEntry {
  /** Where the text came from (module and path, or file and line). */
  source: string;
  text: string;
}

export interface Conflict {
  rule: string;
  source: string;
  found: string;
  expected: string;
  excerpt: string;
}

// ---------------------------------------------------------------- times

/** Minutes after midnight for "HH:MM". */
const minutes = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** The canonical night: every canon event between 22:00 and 04:00 around it. */
const NIGHT_START = "2026-02-06T22:00";
const NIGHT_END = "2026-02-07T04:00";
const nightEvents = (Object.keys(canon.dates) as CanonEvent[]).filter((k) => {
  const v = canon.dates[k];
  return v.length > 10 && v >= NIGHT_START && v < NIGHT_END;
});
const nightTimes = new Map(
  nightEvents.map((k) => [k, canon.dates[k].slice(11, 16)] as const),
);

/**
 * Authored supporting detail on that night that is not itself a canon event
 * (a sampled measurement series and a trip's pickup and drop-off). Listed
 * so the scanner can tell them apart from a typo in a canon time.
 */
export const supportingNightTimes = new Set([
  "01:18",
  "01:20",
  "01:24",
  "01:27",
  "01:29",
  "01:31",
  "01:58",
  "02:12",
]);

/**
 * Words that tie a phrase to one canonical event on that night. A phrase
 * that names exactly one of these events and states exactly one time must
 * state the canonical time.
 */
const nightEventWords: Partial<Record<CanonEvent, RegExp>> = {
  doorbell: /doorbell|saved frame/i,
  unlock: /desktop app/i,
  lights: /\blights?\b|brightness|switch/i,
  heartZero: /flat ?line/i,
  deletion: /delet|cancell?ed/i,
  tessArrival: /keypad|code opened/i,
  voicemail: /voicemail/i,
};

const TIME =
  /(?<![\d:.T])([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?!\d)\s*(AM|PM|am|pm|a\.m\.|p\.m\.)?/g;
const RANGE_GAP = /^\s*(?:[–—-]|to|and)\s*$/;

interface TimeToken {
  index: number;
  end: number;
  raw: string;
  /** Minutes after midnight, 24-hour. */
  at: number;
  inRange: boolean;
}

function timeTokens(text: string): TimeToken[] {
  const tokens: TimeToken[] = [];
  for (const m of text.matchAll(TIME)) {
    let h = Number(m[1]);
    const suffix = (m[3] || "").toLowerCase().replace(/\./g, "");
    if (suffix === "pm" && h < 12) h += 12;
    if (suffix === "am" && h === 12) h = 0;
    tokens.push({
      index: m.index!,
      end: m.index! + m[0].length,
      raw: m[0].trim(),
      at: h * 60 + Number(m[2]),
      inRange: false,
    });
  }
  for (let i = 0; i + 1 < tokens.length; i++) {
    const gap = text.slice(tokens[i].end, tokens[i + 1].index);
    if (RANGE_GAP.test(gap)) tokens[i].inRange = tokens[i + 1].inRange = true;
  }
  return tokens;
}

/** Early-morning window in which the canonical night's events fall. */
const inNightWindow = (at: number) => at < 4 * 60 || at >= 22 * 60;

const KEY_NIGHT =
  /\b(?:Feb(?:ruary)?\.? 7(?:th)?\b(?:,? 2026)?|0?2\/0?7(?:\/(?:20)?26)?\b|2026-02-07)/;
const ISO_DATETIME = /\b(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::\d{2})?/g;

/** Split into clauses: one claim each, as far as plain text allows. */
const clauses = (text: string) =>
  text.split(/(?<=[.!?])\s+|\n|;\s|,\s(?=\D)|\s·\s|\s(?:and|then)\s/);

function nightConflicts(entry: CorpusEntry, out: Conflict[]) {
  const allowed = new Set([...nightTimes.values(), ...supportingNightTimes]);
  // ISO timestamps on the night.
  for (const m of entry.text.matchAll(ISO_DATETIME)) {
    const stamp = `${m[1]}T${m[2]}:${m[3]}`;
    if (stamp < NIGHT_START || stamp >= NIGHT_END) continue;
    if (!allowed.has(`${m[2]}:${m[3]}`))
      out.push({
        rule: "night-timestamp",
        source: entry.source,
        found: m[0],
        expected: [...nightTimes.values()].join(", "),
        excerpt: excerpt(entry.text, m.index!),
      });
  }
  const text = entry.text.replace(ISO_DATETIME, (s) => " ".repeat(s.length));
  // Lines that name the night: every early-morning time on them is canonical
  // or documented supporting detail.
  for (const line of text.split("\n")) {
    const marks = [...line.matchAll(new RegExp(KEY_NIGHT, "g"))];
    if (!marks.length) continue;
    for (const t of timeTokens(line)) {
      if (t.index < marks[0].index! || t.inRange || !inNightWindow(t.at))
        continue;
      if (!allowed.has(hhmm(t.at)))
        out.push({
          rule: "night-time",
          source: entry.source,
          found: t.raw,
          expected: [...nightTimes.values()].join(", "),
          excerpt: excerpt(line, t.index),
        });
    }
  }
  // Clauses that name one event and state one time.
  for (const clause of clauses(text)) {
    // Only after midnight: late-evening entries belong to other nights.
    const times = timeTokens(clause).filter(
      (t) => !t.inRange && t.at < 4 * 60,
    );
    if (times.length !== 1) continue;
    const named = (Object.keys(nightEventWords) as CanonEvent[]).filter((k) =>
      nightEventWords[k]!.test(clause),
    );
    if (named.length !== 1) continue;
    const expected = nightTimes.get(named[0])!;
    if (hhmm(times[0].at) !== expected)
      out.push({
        rule: `night-event:${named[0]}`,
        source: entry.source,
        found: times[0].raw,
        expected,
        excerpt: excerpt(clause, times[0].index),
      });
  }
}

// ---------------------------------------------------------------- dates

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];
const TEXT_DATE =
  /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?\b/g;
const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;

interface DateToken {
  index: number;
  raw: string;
  /** "MM-DD", plus the year when the text states one. */
  monthDay: string;
  year?: string;
}

function dateTokens(text: string): DateToken[] {
  const tokens: DateToken[] = [];
  for (const m of text.matchAll(TEXT_DATE)) {
    const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1;
    const day = Number(m[2]);
    if (!month || day < 1 || day > 31) continue;
    tokens.push({
      index: m.index!,
      raw: m[0],
      monthDay: `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      year: m[3],
    });
  }
  for (const m of text.matchAll(ISO_DATE))
    tokens.push({
      index: m.index!,
      raw: m[0],
      monthDay: `${m[2]}-${m[3]}`,
      year: m[1],
    });
  return tokens;
}

/**
 * Canon events that are recalled by date in prose, with the words that tie
 * a phrase to each. A phrase that names one of these and states one date
 * must state the canonical date (and year, when it gives one).
 */
const datedEventWords: Partial<Record<CanonEvent, RegExp>> = {
  vossDeath: /\b(?:died|death|found dead|hanged|in custody)\b/i,
  ruling: /\bruling\b|\bruled\b/i,
  sobriety: /\bsober|sobriety|\bclean since\b|day one\b|day 1\b/i,
  discovery: /\bfound her\b|\bwellness check\b|\bdiscovered (?:her|the body)\b/i,
  spywareDiscovered: /\bspyware\b|\bfound (?:their|the) program\b/i,
};

function dateConflicts(entry: CorpusEntry, out: Conflict[]) {
  for (const clause of clauses(entry.text)) {
    const dates = dateTokens(clause);
    if (dates.length !== 1) continue;
    const named = (Object.keys(datedEventWords) as CanonEvent[]).filter((k) =>
      datedEventWords[k]!.test(clause),
    );
    if (named.length !== 1) continue;
    const canonDate = canon.dates[named[0]].slice(0, 10);
    const [year, month, day] = canonDate.split("-");
    const d = dates[0];
    if (d.monthDay !== `${month}-${day}` || (d.year && d.year !== year))
      out.push({
        rule: `event-date:${named[0]}`,
        source: entry.source,
        found: d.raw,
        expected: canonDate,
        excerpt: excerpt(clause, d.index),
      });
  }
}

// ---------------------------------------------------------------- episodes

function episodeConflicts(entry: CorpusEntry, out: Conflict[]) {
  const titles = canon.episodes.map((e) => e.title);
  const text = entry.text;
  // "Ep 9 — Title", "Episode 9: Title", "Episode 9 will be called Title",
  // and numbered lists "9. Title — 2026-02-10".
  const patterns = [
    /\b(?:Ep\.?|Episode) (\d{1,2})(?: will be called|:| —| -|,) ([A-Z][^.\n—,:]*)/g,
    /(?:^|\s)(\d{1,2})\. ([A-Z][^.\n—]*?) — (\d{4}-\d{2}-\d{2})/g,
  ];
  for (const re of patterns)
    for (const m of text.matchAll(re)) {
      const n = Number(m[1]);
      const episode = canon.episodes[n - 1];
      const claimed = m[2].trim();
      const known = titles.find((t) => claimed.startsWith(t));
      // Only a phrase that states some episode's title is a title claim.
      if (!known && !re.source.startsWith("(?:^")) continue;
      if (!episode || !claimed.startsWith(episode.title))
        out.push({
          rule: "episode-title",
          source: entry.source,
          found: `${n}: ${claimed}`,
          expected: episode ? episode.title : `episodes 1-${titles.length}`,
          excerpt: excerpt(text, m.index!),
        });
      if (m[3] && episode && m[3] !== episode.date)
        out.push({
          rule: "episode-date",
          source: entry.source,
          found: m[3],
          expected: episode.date,
          excerpt: excerpt(text, m.index!),
        });
    }
  // "Episode 9 was scheduled for February 10."
  for (const m of text.matchAll(
    /\bEpisode (\d{1,2})\b[^.\n]{0,40}?\b(?:scheduled|airs?|air(?:ed|ing)|released?|out) (?:for|on) /g,
  )) {
    const episode = canon.episodes[Number(m[1]) - 1];
    const rest = text.slice(m.index! + m[0].length, m.index! + m[0].length + 25);
    const d = dateTokens(rest)[0];
    if (!episode || !d || d.index !== 0) continue;
    if (d.monthDay !== episode.date.slice(5) || (d.year && d.year !== episode.date.slice(0, 4)))
      out.push({
        rule: "episode-date",
        source: entry.source,
        found: d.raw,
        expected: episode.date,
        excerpt: excerpt(text, m.index!),
      });
  }
}

// ---------------------------------------------------------------- names

const personNames = Object.values(canon.names).map((full) => {
  const parts = full.replace(/^Dr\. /, "").split(" ");
  return { full, first: parts[0], last: parts[parts.length - 1] };
});
/** Short forms of a first name that the writing uses for the same person. */
export const nameAliases: Record<string, string[]> = { Daniel: ["Danny"] };

const firstNames = new Map<string, Set<string>>();
for (const p of personNames)
  for (const first of [p.first, ...(nameAliases[p.first] || [])]) {
    if (!firstNames.has(first)) firstNames.set(first, new Set());
    firstNames.get(first)!.add(p.last);
  }
const surnames = new Set(personNames.map((p) => p.last));

/** Levenshtein distance, small inputs only. */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = cur;
    }
  }
  return row[b.length];
}

/** Long enough that a one- or two-letter slip cannot be another word. */
const spellingTargets = [
  ...new Set(
    personNames.flatMap((p) => [p.first, p.last]).filter((n) => n.length >= 6),
  ),
];
/** Ordinary words within two letters of a name, which are not misspellings. */
export const notMisspellings = new Set<string>(["Brand"]);

function nameConflicts(entry: CorpusEntry, out: Conflict[]) {
  const text = entry.text;
  for (const m of text.matchAll(/\b([A-Z][\p{L}]+) ([A-Z][\p{L}]+)\b/gu)) {
    const [, first, last] = m;
    const allowed = firstNames.get(first);
    if (allowed && surnames.has(last) && !allowed.has(last))
      out.push({
        rule: "name-pair",
        source: entry.source,
        found: m[0],
        expected: [...allowed].map((l) => `${first} ${l}`).join(" or "),
        excerpt: excerpt(text, m.index!),
      });
  }
  for (const m of text.matchAll(/\b[A-Z][\p{L}]{4,}\b/gu)) {
    const word = m[0];
    if (notMisspellings.has(word)) continue;
    for (const target of spellingTargets) {
      if (word === target) break;
      const d = distance(word, target);
      if (d > 0 && d <= (target.length >= 8 ? 2 : 1)) {
        out.push({
          rule: "name-spelling",
          source: entry.source,
          found: word,
          expected: target,
          excerpt: excerpt(text, m.index!),
        });
        break;
      }
    }
  }
}

// ---------------------------------------------------------------- identifiers

const identifierRules: { rule: string; pattern: RegExp; allowed: string[] }[] = [
  {
    rule: "executor-id",
    pattern: /\bEXEC-\d{3,5}\b/g,
    allowed: [canon.executor, canon.previousExecutor],
  },
  { rule: "device", pattern: /\bWREN-[A-Z0-9]+\b/g, allowed: [canon.device] },
  {
    rule: "endpoint",
    pattern: /\b[\w.-]*afterglow-cdn\.[a-z]+(?::\d+)?/g,
    allowed: [canon.endpoint],
  },
  {
    rule: "address",
    pattern: /\b66\.212\.\d{1,3}\.\d{1,3}\b/g,
    allowed: [canon.ip],
  },
  {
    rule: "email",
    pattern: /\b[\w.]+@hancockso\.[\w.]*[a-z]/g,
    allowed: [canon.owenEmail],
  },
  {
    rule: "day-count",
    pattern: /\bDay (7\d\d)\b/g,
    allowed: [`Day ${canon.soberDays}`],
  },
];

function identifierConflicts(entry: CorpusEntry, out: Conflict[]) {
  for (const { rule, pattern, allowed } of identifierRules)
    for (const m of entry.text.matchAll(pattern))
      if (!allowed.includes(m[0]))
        out.push({
          rule,
          source: entry.source,
          found: m[0],
          expected: allowed.join(" or "),
          excerpt: excerpt(entry.text, m.index!),
        });
  // Coordinates near the canonical point must be the canonical point.
  const [lat, lon] = canon.gps.split(", ");
  for (const m of entry.text.matchAll(/\b(44\.3\d{3,5}), ?(-68\.2\d{3,5})\b/g))
    if (m[1] !== lat || m[2] !== lon)
      out.push({
        rule: "coordinates",
        source: entry.source,
        found: m[0],
        expected: canon.gps,
        excerpt: excerpt(entry.text, m.index!),
      });
}

// ---------------------------------------------------------------- driver

function excerpt(text: string, at: number) {
  return text
    .slice(Math.max(0, at - 40), at + 50)
    .replace(/\s+/g, " ")
    .trim();
}

/** Every conflict with canon in the corpus. Empty means consistent. */
export function scanCorpus(corpus: CorpusEntry[]): Conflict[] {
  const out: Conflict[] = [];
  for (const entry of corpus) {
    nightConflicts(entry, out);
    dateConflicts(entry, out);
    episodeConflicts(entry, out);
    nameConflicts(entry, out);
    identifierConflicts(entry, out);
  }
  return out;
}

/** Every string reachable from a module's exports, with its path. */
export function collectStrings(
  source: string,
  value: unknown,
  out: CorpusEntry[] = [],
  seen = new Set<unknown>(),
  path = "",
): CorpusEntry[] {
  if (typeof value === "string") {
    out.push({ source: `${source}${path}`, text: value });
    return out;
  }
  if (!value || typeof value !== "object" || seen.has(value)) return out;
  seen.add(value);
  for (const [k, v] of Object.entries(value as Record<string, unknown>))
    collectStrings(source, v, out, seen, `${path}.${k}`);
  return out;
}

export const canonicalNightTimes = nightTimes;
