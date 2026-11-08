import { canon } from "./canon";
import { addDays } from "./dates";
import { ContentItem } from "./types";
import {
  deletedBatch,
  DeletedFile,
  isAuthoredBatchFile,
  SEASON2_FOLDER,
} from "./recycle";

/**
 * The Season 2 production folder, file by file. Every entry in the Recycle
 * Bin batch that is not an authored episode or script opens as one of these
 * items once it is restored: drafts, edit sessions, stems, interviews, field
 * tape, music cues, research scans and the admin paperwork of an independent
 * podcast. It is ordinary working material, written so the folder reads like
 * a real production and never carries anything the story needs.
 */

const pad = (n: number) => String(n).padStart(2, "0");
const shift = addDays;
const clock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
const release = (n: number) => canon.episodes[n - 1].date;
const epTitle = (n: number) => canon.episodes[n - 1].title;
const ep = (n: number) => `ep${pad(n)}`;

type Kind = NonNullable<ContentItem["kind"]>;
type Entry = {
  body: string;
  date: string;
  kind: Kind;
  duration?: number;
  scene?: string;
  sceneVariant?: string;
};
const files: Record<string, Entry> = {};
const put = (name: string, entry: Entry) => {
  files[name] = entry;
};

// --- Episodes: drafts, cold opens, edit sessions, stems, show notes ---------

type Episode = {
  runtime: number;
  coldOpen: string[];
  coldNote: string;
  acts: [string, number][];
  draftNote: string;
  revisions: string[];
  markers: [number, string][];
  backupNote: string;
  loudness: [number, number, number];
  loudnessNote: string;
  dialogue: string;
  effects: string[];
  ambience: string[];
  cues: string[];
  thanks: string;
  correction: string;
  description: string;
};

const season: Episode[] = [
  {
    runtime: 34 * 60 + 12,
    coldOpen: [
      "[Harbor at first light. A bell buoy. One outboard engine, far off.]",
      "WREN: There's a sound a small harbor makes before anyone's awake. It isn't silence. It's rope, and water, and a bell nobody rings.",
      "WREN: I've been listening to this town for months now. This season is about one night in it.",
      "[Bell buoy. Hold two beats.]",
      "WREN: From Low Tide, this is season two.",
      "[Theme in.]",
    ],
    coldNote:
      "Keep the second bell. Jules wants to trim it. Jules is wrong, and has been told so with love.",
    acts: [
      ["Cold open", 1],
      ["Town sound, who we are this season", 6],
      ["The festival, explained for people who have never been", 9],
      ["What the public record says, and what it leaves out", 11],
      ["How corrections work on this show", 4],
      ["Credits", 2],
    ],
    draftNote:
      "First episode has one job: make people trust us before we ask them to trust anything else. Fewer adjectives. Read it out loud on the bus and cut whatever makes me wince.",
    revisions: [
      "Moved the corrections policy from the end of the season to the end of this episode. People should know the rules before the game starts.",
      "Cut the paragraph about my own first visit. Nobody needs my feelings in minute four.",
      "Room tone under the record section instead of music. Music was telling people how to feel.",
      "Spelled out the content note in full. Tess was right that 'heavy themes' is a cop-out.",
    ],
    markers: [
      [0, "cold open, bell buoy"],
      [74, "theme out, first narration"],
      [412, "resident tape, the folding tables"],
      [955, "record section, room tone only"],
      [1650, "corrections policy"],
      [1980, "credits, long theme"],
    ],
    backupNote:
      "The backup still has the music bed under the record section. Current version swaps it for room tone.",
    loudness: [-16.1, -1.4, 6.2],
    loudnessNote:
      "Narration sits a hair hot in the second act. Within spec. Leaving it.",
    dialogue: "Narration recorded dry in the closet booth. One resident interview.",
    effects: ["bell buoy", "folding table clatter", "a truck reversing"],
    ambience: ["harbor dawn", "studio room tone"],
    cues: [
      "cue_cold_open_bells.wav",
      "cue_lights_on_the_water_v3.wav",
      "credits_bed_s2.wav",
    ],
    thanks:
      "Thanks to the harbor office, the historical society and everyone who let us stand in their kitchen with a microphone.",
    correction: "No corrections yet.",
    description:
      "A small town in Maine, a festival that has run for over a century, and one October night in 2009. Season two begins with what the record says, and what it doesn't.",
  },
  {
    runtime: 31 * 60 + 5,
    coldOpen: [
      "[Folding chairs being stacked. Someone sweeping. A radio in a parked truck.]",
      "WREN: Every festival has a morning after. Paper cups in the gutter. One glove on a fence post, waiting to be claimed.",
      "WREN: The morning after this festival was different, and the town has been tidying around that difference ever since.",
      "[Broom. A truck door. Theme.]",
    ],
    coldNote:
      "Not sure about 'tidying around'. Too cute? Read it twice tomorrow before deciding.",
    acts: [
      ["Cold open", 1],
      ["The morning after, from the volunteers", 8],
      ["The map exercise with three attendees", 10],
      ["What families are owed by people like us", 7],
      ["Next time", 2],
    ],
    draftNote:
      "The map exercise is the spine of this one. If it doesn't land, the episode doesn't. Print the maps big. Bring good pens. People draw better with good pens.",
    revisions: [
      "Trimmed the map section by ninety seconds. Three people drawing is lovely, four is a lecture.",
      "Took out the line about memory being 'unreliable'. People aren't machines. Rewrote it.",
      "Added a pause before the family section. It needs a breath in front of it.",
    ],
    markers: [
      [0, "cold open, broom"],
      [65, "volunteer tape starts"],
      [560, "map exercise, attendee one"],
      [905, "map exercise, attendee three"],
      [1330, "family section, breath first"],
      [1810, "next time"],
    ],
    backupNote:
      "Backup still has four map attendees. The fourth is gone in the current cut.",
    loudness: [-16.0, -1.6, 5.8],
    loudnessNote: "Clean. The broom is louder than it should be and I like it.",
    dialogue: "Narration plus three map attendees and two volunteers.",
    effects: ["broom on asphalt", "stacked chairs", "truck door"],
    ambience: ["festival setup", "morning beach"],
    cues: ["cue_after_the_festival.wav", "sting_tide_out.wav"],
    thanks:
      "Thanks to the three people who drew us maps and didn't laugh at my handwriting.",
    correction:
      "An earlier version gave the wrong day of the week for the festival in 2009. It was a Saturday. Fixed.",
    description:
      "The morning after. Three people draw the same night on the same map, and the maps don't match.",
  },
  {
    runtime: 33 * 60 + 48,
    coldOpen: [
      "[Diner. Cutlery. A coffee pot set down hard.]",
      "WREN: I asked forty-one people what they saw that night. I counted.",
      "WREN: The most common answer was a sentence I've now heard so often it sounds like a motto.",
      "VOICES (cut together): Nobody saw anything. / I didn't see anything. / Nobody saw a thing.",
      "WREN: That's a lot of people not seeing the same thing.",
      "[Hard cut to theme.]",
    ],
    coldNote:
      "Six voices in the montage, maximum. Any more and it turns into a joke.",
    acts: [
      ["Cold open, the montage", 1],
      ["Three meanings of the same sentence", 9],
      ["The records request and what came back", 10],
      ["A voice we've changed, and why", 7],
      ["Filed in the wrong place", 5],
    ],
    draftNote:
      "This is the episode about paperwork. Paperwork episodes die unless every document has a person attached to it. Find the person for each one.",
    revisions: [
      "Read the records response letter in full instead of summarizing it. The tone of it is the point.",
      "Swapped the order of acts two and three. The sentence has to come before the paperwork.",
      "Added a plain explanation of why one voice is altered. Listeners shouldn't have to guess.",
      "Cut 'stonewalled'. We don't know that. We know it was slow.",
    ],
    markers: [
      [0, "montage, six voices"],
      [70, "three meanings"],
      [640, "records letter read in full"],
      [1250, "altered voice, explanation first"],
      [1700, "archive folders"],
      [2010, "credits"],
    ],
    backupNote:
      "Backup has the paperwork act first. Swapped in the current version.",
    loudness: [-16.3, -1.2, 7.1],
    loudnessNote:
      "Altered voice section is quieter than everything around it. Raised it 1.5 dB. Re-checked.",
    dialogue: "Narration, montage of six residents, one altered voice.",
    effects: ["coffee pot", "paper shuffle", "filing drawer"],
    ambience: ["diner room tone", "records office"],
    cues: ["cue_nobody_saw_anything.wav", "sting_tide_in.wav"],
    thanks:
      "Thanks to the town clerk's office for answering every one of our emails, eventually.",
    correction: "No corrections.",
    description:
      "The sentence we heard more than any other, the paperwork behind it, and what gets lost when information is filed in the wrong folder.",
  },
  {
    runtime: 29 * 60 + 56,
    coldOpen: [
      "[Rain on a car roof. Wipers on low.]",
      "WREN: Every small-town story has a stranger in it. Somebody passing through. Somebody nobody quite knew.",
      "WREN: It's a comfortable shape for a story. The danger came from outside. It left again. The town is still the town.",
      "WREN: This episode is about how comfortable that shape is.",
      "[Wipers stop. Theme.]",
    ],
    coldNote:
      "Lawyer read before release. Make sure the first minute doesn't point at anyone specific.",
    acts: [
      ["Cold open", 1],
      ["Where the word came from", 8],
      ["How a description becomes a person", 9],
      ["What we can say, and what we can't", 8],
      ["Next time", 2],
    ],
    draftNote:
      "Careful one. Every sentence about a real person gets a source in the margin. If it doesn't have a source, it doesn't go in.",
    revisions: [
      "Every claim now has a margin source. Two sentences cut because they didn't.",
      "Legal read came back with one change: 'was described as' instead of 'was'. Done.",
      "Shortened the outro. The next episode should be a surprise, not a trailer.",
    ],
    markers: [
      [0, "cold open, wipers"],
      [62, "where the word came from"],
      [540, "description becomes a person"],
      [1080, "legal change, 'was described as'"],
      [1620, "next time"],
    ],
    backupNote:
      "Backup is pre-legal-read. Do not export from it.",
    loudness: [-15.9, -1.5, 6.6],
    loudnessNote: "Rain bed fights the narration a little in act one. Ducked 2 dB.",
    dialogue: "Narration, two archive readings, one phone interview.",
    effects: ["wipers", "turn signal", "newspaper page"],
    ambience: ["rain on the rental car", "studio room tone"],
    cues: ["cue_drifter_theme.wav", "transition_soft_whoosh.wav"],
    thanks: "Thanks to our legal reader, who is very patient with semicolons.",
    correction: "No corrections.",
    description:
      "Every small-town story has a stranger in it. This episode is about how a description turns into a person.",
  },
  {
    runtime: 27 * 60 + 31,
    coldOpen: [
      "[A ceiling fan with a tick in it. Paper being turned.]",
      "WREN: This one is about a person, not a theory.",
      "WREN: We're going to take our time.",
      "[Paper. Fan. Theme.]",
    ],
    coldNote:
      "Shortest cold open of the season. Leave it short. Tess agrees, which settles it.",
    acts: [
      ["Cold open", 1],
      ["Who he was before anyone wrote about him", 9],
      ["The documents we asked for", 8],
      ["Letters", 6],
      ["Credits", 2],
    ],
    draftNote:
      "Less narration than any episode so far. Let the documents and the letters carry it. My job is to get out of the way.",
    revisions: [
      "Act one used to start with the headlines. Now it starts with the person. Headlines moved to act two.",
      "The letters section was eleven minutes. Six is enough. Keep the one about the dog.",
      "Piano cue under the letters, very low. If anyone notices the music, it's too loud.",
    ],
    markers: [
      [0, "cold open, fan"],
      [48, "who he was"],
      [600, "documents section"],
      [1080, "letters, piano very low"],
      [1520, "credits"],
    ],
    backupNote:
      "Backup still opens with the headlines. Current version opens with the person.",
    loudness: [-16.2, -1.8, 5.4],
    loudnessNote:
      "Quietest episode of the season by design. Integrated is still in spec.",
    dialogue: "Narration, letters read by Tess, one family statement.",
    effects: ["paper turned", "ceiling fan tick", "envelope"],
    ambience: ["studio room tone", "records office"],
    cues: ["cue_eli_piano.wav", "music_box_theme_s2.wav"],
    thanks:
      "Thanks to the family who shared letters with us and asked for nothing except accuracy.",
    correction:
      "We gave the wrong county for one document in the first version. Fixed in the archive copy.",
    description:
      "An episode about a person, not a theory. Documents, letters, and what a family asked us to get right.",
  },
  {
    runtime: 26 * 60 + 44,
    coldOpen: [
      "[A crowded room. Glasses. Someone laughing at the far end.]",
      "WREN: A rumor is a story that has stopped needing a source.",
      "WREN: In a small town it can outlast the reason it started.",
      "[Room noise swells, then cuts. Theme.]",
    ],
    coldNote:
      "The crowded-room tape is from our own karaoke night. Nobody will ever be able to tell. Do not tell anyone.",
    acts: [
      ["Cold open", 1],
      ["Five rumors, sourced and unsourced", 10],
      ["The forum years", 7],
      ["What a rumor costs the people inside it", 6],
      ["Credits", 2],
    ],
    draftNote:
      "Structure idea: each rumor gets a card on screen in the video version and a sting in the audio. Keep the stings short. They're punctuation, not drama.",
    revisions: [
      "Dropped rumor six. It had no source at all and repeating it would only spread it.",
      "Forum section: paraphrase every post. No usernames. Those people did not agree to be on a podcast.",
      "Final act was too tidy. Left it messier on purpose.",
    ],
    markers: [
      [0, "cold open, karaoke room"],
      [60, "rumor one"],
      [420, "rumor four, sting"],
      [690, "forum years, paraphrase only"],
      [1150, "what it costs"],
      [1490, "credits"],
    ],
    backupNote:
      "Backup still has rumor six. It is gone for a reason. Don't bring it back.",
    loudness: [-16.0, -1.3, 6.9],
    loudnessNote: "Stings peak hot. Limited them to -1.3. Fine.",
    dialogue: "Narration, two residents, forum posts paraphrased by Wren.",
    effects: ["glasses clink", "chair scrape", "keyboard typing"],
    ambience: ["crowded room", "studio room tone"],
    cues: ["cue_rumors_pulse.wav", "sting_tide_out.wav"],
    thanks:
      "Thanks to our karaoke friends for unknowingly providing a crowd. You were very convincing.",
    correction:
      "The archive copy restores a word dropped in act one and fixes a name in the credits.",
    description:
      "Five rumors, where they came from, and what they cost the people they were about.",
  },
  {
    runtime: 28 * 60 + 9,
    coldOpen: [
      "[Turn signal. Tires on a wet road.]",
      "WREN: Most of what happens on a highway is people going home.",
      "WREN: This episode is about maps, and about what we decide a road means.",
      "[Signal stops. Theme.]",
    ],
    coldNote:
      "Record the turn signal in a rental. Rental cars have a better click than mine.",
    acts: [
      ["Cold open", 1],
      ["Roads out of a small town", 8],
      ["Calls we made", 8],
      ["What we won't publish, and why", 7],
      ["Credits", 2],
    ],
    draftNote:
      "This is the one I'm most nervous about. Anything that could identify anyone who hasn't agreed comes out, even if it's good. Especially if it's good.",
    revisions: [
      "Took out the place names in act two. They didn't add anything and they could hurt someone.",
      "Rewrote the end so it asks a question instead of answering one.",
      "Strings cue moved earlier. It was doing too much work at the end.",
    ],
    markers: [
      [0, "cold open, turn signal"],
      [58, "roads"],
      [560, "calls"],
      [1050, "what we won't publish"],
      [1580, "credits"],
    ],
    backupNote:
      "Backup has the place names in act two. They come out. Leave them out.",
    loudness: [-16.1, -1.7, 6.0],
    loudnessNote: "Road noise under act one reads as hiss on small speakers. High-passed it.",
    dialogue: "Narration, two phone interviews, one long pause left in.",
    effects: ["turn signal", "tires on wet road", "gas station door chime"],
    ambience: ["rain on the rental car", "bus station"],
    cues: ["cue_northbound_strings.wav", "transition_soft_whoosh.wav"],
    thanks:
      "Thanks to everyone who took our calls at the end of long shifts.",
    correction: "The archive copy corrects a figure misread in act two.",
    description:
      "Roads, maps, and the things we've decided not to publish.",
  },
  {
    runtime: 30 * 60 + 22,
    coldOpen: [
      "[Rain on a high window. A wall clock.]",
      "WREN: This is the episode we should have made first.",
      "[Clock. Theme.]",
    ],
    coldNote:
      "Jules wants the clock gone. I think the clock is the whole point. Compromise: quieter clock.",
    acts: [
      ["Cold open", 1],
      ["A voice on old tape", 7],
      ["Work, and what it cost", 9],
      ["What the calendar shows", 8],
      ["What comes next", 3],
    ],
    draftNote:
      "Archival tape is rough. Don't clean it so much that it stops sounding like a room full of people.",
    revisions: [
      "De-noised the archival tape by half as much as the first pass. It sounds like a room again.",
      "Act three needs a map. Added a description for the transcript so people reading get the same picture.",
      "End line rewritten four times. Version four stays.",
    ],
    markers: [
      [0, "cold open, clock"],
      [40, "old tape, light de-noise only"],
      [480, "work section"],
      [1020, "the calendar"],
      [1640, "what comes next"],
    ],
    backupNote:
      "Backup has the heavy de-noise on the archival tape. Sounded like a robot. Current version is lighter.",
    loudness: [-16.0, -1.4, 7.4],
    loudnessNote:
      "Archival tape pushes the loudness range up. Within spec. It should feel uneven.",
    dialogue: "Narration, archival meeting tape, two former workers.",
    effects: ["wall clock", "rain on glass", "folding chairs"],
    ambience: ["studio room tone, winter", "rain on the window"],
    cues: ["cue_other_body_drone.wav", "credits_bed_s2.wav"],
    thanks:
      "Thanks to the former workers who brought their own photographs and wouldn't let us pay for lunch.",
    correction:
      "The archive copy fixes a date read aloud wrong in act two. The transcript was always right.",
    description:
      "A voice on old tape, and the work that shaped a town.",
  },
];

season.forEach((e, i) => {
  const n = i + 1,
    out = release(n),
    name = ep(n),
    head = `LOW TIDE · S2 E${n} · ${epTitle(n)}`;
  const minutes = e.acts.reduce((sum, [, m]) => sum + m, 0);
  put(`${name}_script_v1.docx`, {
    kind: "text",
    date: shift(out, -21),
    body: [
      head,
      "Script, first draft",
      `Working runtime: about ${minutes} minutes`,
      "",
      "STRUCTURE",
      ...e.acts.map(([label, m], a) => `${a + 1}. ${label} (${m} min)`),
      "",
      "NOTE TO SELF",
      e.draftNote,
    ].join("\n"),
  });
  put(`${name}_script_v2.docx`, {
    kind: "text",
    date: shift(out, -11),
    body: [
      head,
      "Script, second draft",
      `Target runtime: ${clock(e.runtime).replace(/^0/, "")}`,
      "",
      "WHAT CHANGED SINCE THE FIRST DRAFT",
      ...e.revisions.map((r) => `- ${r}`),
    ].join("\n"),
  });
  put(`${name}_cold_open.txt`, {
    kind: "text",
    date: shift(out, -6),
    body: [
      `COLD OPEN · ${name} · ${epTitle(n)}`,
      "",
      ...e.coldOpen,
      "",
      `Note: ${e.coldNote}`,
    ].join("\n"),
  });
  const version = Number(
    deletedBatch
      .find((f) => f.name.startsWith(`${name}_edit_v`) && f.name.endsWith(".sesx"))!
      .name.match(/_v(\d+)\./)![1],
  );
  put(`${name}_edit_v${version}.sesx`, {
    kind: "text",
    date: shift(out, -2),
    body: [
      `Edit session · ${name}_edit_v${version}`,
      `48 kHz · 24-bit · 4 tracks to stereo master · length ${clock(e.runtime)}`,
      "Tracks: DX (dialogue) · MX (music) · FX (effects) · AMB (ambience)",
      "",
      "MARKERS",
      ...e.markers.map(([t, label]) => `${clock(t)}  ${label}`),
      "",
      `Saved ${shift(out, -2)} · opened ${version} times`,
    ].join("\n"),
  });
  put(`${name}_edit_v${version}.sesx.bak`, {
    kind: "text",
    date: shift(out, -3),
    body: [
      `Automatic backup · ${name}_edit_v${version - 1}`,
      `Written when version ${version} was first saved. Length ${clock(e.runtime + 37 + n * 11)}.`,
      "",
      e.backupNote,
    ].join("\n"),
  });
  const stem = (
    label: string,
    lines: string[],
  ): Entry => ({
    kind: "audio",
    date: shift(out, -1),
    duration: 90,
    body: [
      `00:00 [${label} · ${name} · ${epTitle(n)} · ${clock(e.runtime)}]`,
      ...lines.map((l, k) => `${clock((k + 1) * 20)} ${l}`),
    ].join("\n"),
  });
  put(
    `${name}_mix_master.wav`,
    stem("Final stereo mix", [
      `[Mastered to ${e.loudness[0]} LUFS integrated.]`,
      "[The released episode, all four stems summed.]",
      `[Words and transcript: scripts\\${name}_script.pdf.]`,
    ]),
  );
  put(
    `${name}_DX.wav`,
    stem("Dialogue stem", [
      `[${e.dialogue}]`,
      "[No music, no effects. Breaths left in.]",
    ]),
  );
  put(
    `${name}_MX.wav`,
    stem("Music stem", e.cues.map((c) => `[${c.replace(/\.wav$/, "")}]`)),
  );
  put(
    `${name}_FX.wav`,
    stem("Effects stem", e.effects.map((f) => `[${f}]`)),
  );
  put(
    `${name}_AMB.wav`,
    stem("Ambience stem", e.ambience.map((a) => `[${a}, looped under narration]`)),
  );
  const [lufs, peak, lra] = e.loudness;
  put(`${name}_loudness_report.txt`, {
    kind: "text",
    date: shift(out, -1),
    body: [
      `LOUDNESS REPORT · ${name}_mix_master.wav`,
      `Duration ............ ${clock(e.runtime)}`,
      `Integrated .......... ${lufs.toFixed(1)} LUFS (target -16.0)`,
      `True peak ........... ${peak.toFixed(1)} dBTP (limit -1.0)`,
      `Loudness range ...... ${lra.toFixed(1)} LU`,
      `Result .............. PASS`,
      "",
      `Note: ${e.loudnessNote}`,
    ].join("\n"),
  });
  put(`show_notes_${name}.txt`, {
    kind: "text",
    date: out,
    body: [
      `Low Tide · Season 2, Episode ${n}: ${epTitle(n)}`,
      `Released ${out} · ${clock(e.runtime)}`,
      "",
      e.description,
      "",
      "Content note: this season discusses a missing child and loss. No graphic descriptions. A full transcript is available.",
      "",
      "Reported and written by Wren Castellano. Produced by Tess Albright. Audio by Jules Chen.",
      `Music: ${e.cues.map((c) => c.replace(/\.wav$/, "")).join(", ")}.`,
      e.thanks,
      "",
      `Corrections: ${e.correction}`,
    ].join("\n"),
  });
});

// --- Interviews ---------------------------------------------------------------

type Interview = {
  speaker: string;
  label: string;
  phone?: boolean;
  parts: string[][];
};
const interviews: Record<string, Interview> = {
  harbormaster: {
    speaker: "RUTH",
    label: "Ruth Pelletier, harbormaster",
    phone: true,
    parts: [
      [
        "WREN: Can you hear me okay? The line keeps doing a thing.",
        "RUTH: I can hear you. You sound like you're in a closet.",
        "WREN: I am in a closet. It's the quietest room I have.",
        "RUTH: Well. I'm in the harbor office with the window open, so you're getting gulls whether you like it or not.",
        "WREN: I like it. Tell me what the job is, for someone who's never had one.",
        "RUTH: Moorings, mostly. Who's on which ball, who hasn't paid, who's dragging. Fuel dock in summer. Phone calls about kayaks.",
      ],
      [
        "WREN: How long have you been harbormaster?",
        "RUTH: Since 2011. Before that my uncle, and before him nobody in particular. It was whoever had a skiff and a clipboard.",
        "WREN: So in 2009 you weren't in the office.",
        "RUTH: I was on a boat, same as everybody. Hauling traps. I wasn't at the festival that year. I was asleep by nine. You get up at four, you don't do festivals.",
        "WREN: That's a very clear answer. I appreciate clear answers.",
        "RUTH: I don't have the other kind. My husband says it's a flaw.",
      ],
      [
        "WREN: What does the harbor sound like at night? For the tape.",
        "RUTH: Halyards. Every sailboat in the mooring field has one loose line slapping the mast. Somebody's always forgotten to tie theirs off.",
        "RUTH: And the bell buoy at the mouth. You stop hearing it after a year. Then you go away for a week and it's the first thing you notice.",
        "WREN: Can I come record it?",
        "RUTH: Come in August. Bring a sweater. People from Oregon always think they know cold.",
      ],
    ],
  },
  ferry_operator: {
    speaker: "GIL",
    label: "Gil Thibodeau, ferry operator",
    phone: true,
    parts: [
      [
        "WREN: You run the island ferry.",
        "GIL: I run it, I fix it, I sell the tickets if Linda's out. Forty minutes each way. Four runs a day in season, two in winter.",
        "WREN: What do people talk about on a forty-minute ferry?",
        "GIL: Weather. Whose dog that is. Whether the store on the island still has the good bread. You'd be surprised how much of a town is bread.",
      ],
      [
        "WREN: Were you running the ferry in 2009?",
        "GIL: Last run of the night was eight-fifteen back then. I tied up by nine and went home. Festival nights I put my feet up. You see enough water at work.",
        "WREN: Do you remember that year in particular?",
        "GIL: I remember the week after. Everybody on the boat was quiet. Nobody wanted the radio on. That's what I've got, and I'd rather give you that than make something up.",
        "WREN: Thank you for being careful about that.",
        "GIL: It's the only honest way to remember something that long ago.",
      ],
    ],
  },
  retired_teacher: {
    speaker: "PEG",
    label: "Margaret Whitcomb, retired English teacher",
    parts: [
      [
        "WREN: How long did you teach in town?",
        "PEG: Thirty-one years. English, and the newspaper club when nobody else would take it. I've taught three generations of some families. That's not a boast. It's a warning.",
        "WREN: A warning?",
        "PEG: In a town this size you never stop being somebody's teacher. I still correct grocery lists in my head.",
      ],
      [
        "WREN: What was the school like that autumn?",
        "PEG: Quiet. Children aren't quiet, so you notice. We had a counselor come up from the county for two weeks. She was very good. Two weeks is not very long.",
        "PEG: I'll tell you what I remember and no more than that. I remember the attendance sheet. I remember not knowing what to do with my hands in the morning.",
        "WREN: That's enough. Thank you.",
      ],
      [
        "WREN: What should someone like me be careful about, coming here?",
        "PEG: Don't decide who the good people are in the first week. You'll be wrong, and you'll be wrong in the direction that makes a nicer story.",
        "PEG: And eat at the diner. Darlene will talk to you once you've eaten there three times. Not before.",
        "WREN: Three times. Noted.",
        "PEG: Four, if you order the salad.",
      ],
    ],
  },
  diner_owner: {
    speaker: "DARLENE",
    label: "Darlene Murch, owner of the Harbor Diner",
    parts: [
      [
        "DARLENE: You've been in here three times. Peg sent you.",
        "WREN: Peg sent me.",
        "DARLENE: Sit at the counter, then. The booths are for people who aren't going to ask me questions.",
        "WREN: How long has the diner been open?",
        "DARLENE: My mother opened it in 1979. Same griddle. Different everything else.",
      ],
      [
        "WREN: What's a festival day like in here?",
        "DARLENE: We open at five, we close when the coffee runs out. Chowder by the gallon. Everybody wants a booth at once and nobody wants to leave.",
        "WREN: And in 2009?",
        "DARLENE: Same as every year until it wasn't. The morning after, people came in and sat and didn't order. I poured coffee for a lot of people who didn't drink it.",
        "DARLENE: That's all I've got. I'm not being cagey. I was behind a counter for fourteen hours.",
      ],
    ],
  },
  school_librarian: {
    speaker: "ANITA",
    label: "Anita Coombs, school and town librarian",
    parts: [
      [
        "ANITA: The microfilm reader is from 1994. It hums. You'll want to record the hum, I can see it on your face.",
        "WREN: I absolutely want to record the hum.",
        "ANITA: Everybody from away wants the hum. Locals want the parking ordinance from 1987. I can find both.",
        "WREN: What do people come in for, mostly?",
        "ANITA: Printing. Tax forms. Somebody's grandfather in an old newspaper. The internet doesn't know who anybody's grandfather was. We do.",
      ],
      [
        "WREN: Do you get a lot of requests about 2009?",
        "ANITA: Every few years. A student project, a reporter. You're the first one who asked what we have before asking for what you want.",
        "WREN: Is that unusual?",
        "ANITA: It's polite. It also means I'll actually look in the basement for you, instead of the first drawer.",
        "ANITA: The yearbooks are on the bottom shelf. Don't lean on the shelf. It's been leaning on its own since the eighties.",
      ],
    ],
  },
  festival_volunteer: {
    speaker: "BEV",
    label: "Bev Haskell, festival committee",
    parts: [
      [
        "BEV: Twenty-two years on the committee. I do the tables, the permits and the porta-potties. Nobody thanks the porta-potty person.",
        "WREN: Thank you.",
        "BEV: Don't patronize me, I've been doing this since you were in diapers.",
        "WREN: Fair.",
      ],
      [
        "WREN: Walk me through a festival day.",
        "BEV: Setup at seven. Tables out, bunting up, the brass band arrives at four and wants coffee. Food tents by five. Dusk is the main event and everyone stands by the water. Then cleanup until midnight.",
        "BEV: The lights go out on the water at dusk and for ten minutes nobody says anything. It's the only ten minutes a year this town is quiet on purpose.",
      ],
      [
        "WREN: What changed after 2009?",
        "BEV: More volunteers walking the green at the end of the night. A rule that kids under sixteen go home with a grown-up. We still have the rule. Kids hate it.",
        "WREN: Do you think about that year when you set up?",
        "BEV: Every year. Then I think about the tables. You have to think about the tables or you'd never set up at all.",
      ],
    ],
  },
  motel_night_clerk: {
    speaker: "KYLE",
    label: "Kyle Doane, night clerk at the Seabreeze Motel",
    parts: [
      [
        "KYLE: You're in fourteen, right? The ice machine's on your side. Sorry in advance.",
        "WREN: I've already recorded the ice machine. It's beautiful.",
        "KYLE: Nobody's ever said that about the ice machine.",
        "WREN: How long have you worked nights here?",
        "KYLE: Since 2014. I was a kid in 2009. I was at the festival with my parents. I remember being bored and wanting a lemonade. That's genuinely it.",
        "WREN: That's more honest than most of what I get.",
        "KYLE: Checkout's eleven. I can do noon if you bring me a coffee.",
      ],
    ],
  },
  fisherman_dock3: {
    speaker: "ARLO",
    label: "Arlo Gray, lobsterman, Dock 3",
    phone: true,
    parts: [
      [
        "ARLO: I'm on the boat. You're on speaker. If I go quiet it's because I'm hauling.",
        "WREN: That's completely fine.",
        "ARLO: [Engine. Winch.] Okay. Go.",
        "WREN: What's a good day?",
        "ARLO: Full traps, no fog, nobody's line wrapped around my prop. A good day's three things going right at once. It happens about twice a summer.",
      ],
      [
        "WREN: Do people talk about 2009 on the docks?",
        "ARLO: Not to people with microphones.",
        "WREN: That's fair.",
        "ARLO: I'm not saying that to be hard. I'm saying it because that's the answer. You want the docks, come down at five in the morning and help unload. Then maybe somebody talks to you about the weather. That's how it starts.",
        "WREN: Five in the morning.",
        "ARLO: Four-thirty if you want coffee.",
      ],
    ],
  },
  church_organist: {
    speaker: "EDITH",
    label: "Edith Lord, organist, First Congregational",
    parts: [
      [
        "EDITH: The noon bells are on a timer now. They used to be me. I'm not bitter. I'm a little bitter.",
        "WREN: Can you play something for the tape?",
        "EDITH: I can play the hymn we play every October. Not the words. Just the tune. The words are for Sunday.",
        "[She plays. One wrong note, then she laughs and starts again.]",
        "EDITH: Leave the wrong note in. It's more honest. Every October somebody plays a wrong note.",
      ],
    ],
  },
  town_historian: {
    speaker: "WALTER",
    label: "Walter Snow, Port Ellery Historical Society",
    parts: [
      [
        "WALTER: The festival goes back to 1902. A shipping disaster, the winter before. Families floated lights for the men who didn't come home. Then it became a tradition, and then it became a festival, and now it has a food truck.",
        "WREN: Is that sad, to you?",
        "WALTER: No. Things that last have to change. The food truck does a very good lobster roll.",
      ],
      [
        "WREN: What's in the society's collection?",
        "WALTER: Photographs, mostly. Programs from every festival since 1946. Ships' logs. A great many letters from people complaining about parking. Parking is the oldest civic grievance in Maine.",
        "WALTER: The photographs are the best thing we have. Anybody can bring one in and we'll scan it. People bring in a shoebox and leave with their grandmother's face on a disc.",
      ],
      [
        "WREN: Do you have programs from 2009?",
        "WALTER: We do. Four pages. Band schedule, food tents, a map that's wrong about where the bathrooms are. You can photograph them. Don't use a flash.",
        "WREN: No flash. Promise.",
        "WALTER: Everyone promises. Then the flash goes off. It's a law of nature.",
      ],
    ],
  },
  classmate_2009_anon: {
    speaker: "CLASSMATE",
    label: "A former student, class of 2011 (voice altered, name withheld at their request)",
    phone: true,
    parts: [
      [
        "WREN: Before we start: you can stop any time, and you can take anything back afterwards. I mean that.",
        "CLASSMATE: Okay. Thanks. I've never done this.",
        "WREN: Most people haven't. What was it like being sixteen there?",
        "CLASSMATE: Small. Everybody knew your car, your mom, your grades. You couldn't buy gum without somebody's aunt seeing you.",
      ],
      [
        "WREN: What changed at school that year?",
        "CLASSMATE: Teachers were nicer and stricter at the same time. We weren't allowed to walk anywhere alone for a while. Kids made jokes about it because that's what kids do. Then we felt bad about the jokes.",
        "CLASSMATE: I don't want to say anything about anyone. I just wanted somebody to know that we were kids, and we didn't understand it, and some of us still don't.",
        "WREN: That's enough. That's exactly enough.",
      ],
    ],
  },
  bike_shop_owner: {
    speaker: "DENNY",
    label: "Denny Carver, Carver Cycle & Rental",
    parts: [
      [
        "DENNY: Rentals in summer, repairs in winter. Every kid in town has had a flat fixed here. Some of them twice a week.",
        "WREN: What's the most common repair?",
        "DENNY: Chains. Salt air eats chains. You leave a bike by the water for a month, it looks a hundred years old.",
      ],
      [
        "WREN: People must ask you about 2009.",
        "DENNY: People ask whether I sold that bike. I didn't. I never saw it. It went to the police and then I suppose to the family. I don't know any more than what was in the paper.",
        "DENNY: I'd tell you if I did. I've had a long time to think about whether I know anything, and I don't.",
        "WREN: Thank you for saying it straight.",
        "DENNY: You want a rental while you're here? I'll do you the weekly rate.",
      ],
    ],
  },
  newspaper_stringer: {
    speaker: "JOAN",
    label: "Joan Fairley, former stringer for the county weekly",
    parts: [
      [
        "JOAN: I got paid by the inch. Festival was always fourteen inches and a photo. Band, weather, how many people, a quote from Bev.",
        "WREN: Did you cover it in 2009?",
        "JOAN: I wrote the festival piece. Fourteen inches. Then the next week the paper sent somebody from the city for the other story. I was the festival person. I stayed the festival person.",
      ],
      [
        "WREN: Do you still have your notes?",
        "JOAN: I threw out every notebook when I moved in 2016. I'm sorry. Everybody asks and I'm always sorry.",
        "JOAN: What I remember is the weather. It was clear and cold. My hands were too cold to write, so I wrote the whole piece from memory the next morning, and then the school board meeting took my afternoon.",
        "WREN: The school board meeting won.",
        "JOAN: The school board meeting always wins. Write that down.",
      ],
    ],
  },
};

/** Who typed each transcript up (it rotated through the season). */
const transcribers = [
  "Transcribed by Jules Chen. Checked against tape by Wren.",
  "Transcribed by Wren on a long bus ride. Jules fixed the spelling.",
  "Auto-transcript, corrected by hand. Every name checked twice.",
  "Typed up by Jules from the field tape. Timecodes in the session file.",
];
for (const f of deletedBatch.filter((f) => f.folder.endsWith("\\interviews"))) {
  const m = f.name.match(/^int_(.+)_(\d{4}-\d\d-\d\d)_(pt(\d)|transcript)\./)!;
  const [, role, date, , part] = m;
  const who = interviews[role];
  const header = `${who.label} · recorded ${date}${who.phone ? " by phone" : ""}`;
  if (part) {
    const lines = who.parts[Number(part) - 1];
    put(f.name, {
      kind: "audio",
      date,
      duration: 50 + lines.join(" ").length / 6,
      body: lines.join("\n"),
    });
  } else
    put(f.name, {
      kind: "text",
      date: shift(date, 3),
      body: [
        "INTERVIEW TRANSCRIPT",
        header,
        "Interviewer: Wren Castellano",
        "",
        ...who.parts.flatMap((lines, p) =>
          who.parts.length > 1 ? [`PART ${p + 1}`, ...lines, ""] : [...lines, ""],
        ),
        transcribers[Object.keys(interviews).indexOf(role) % transcribers.length],
      ].join("\n"),
    });
}

// --- Music --------------------------------------------------------------------

const music: Record<string, [string, number, string, string, string[]]> = {
  // name: [date, seconds, key and tempo, made by, timecoded notes]
  "cue_lights_on_the_water_v3.wav": [
    "2025-08-28",
    96,
    "D major · 68 BPM",
    "Jules Chen",
    ["[Felt piano, slow.]", "[Bowed glass enters.]", "[Resolves on an open fifth.]"],
  ],
  "cue_after_the_festival.wav": [
    "2025-09-14",
    82,
    "G major · 74 BPM",
    "Jules Chen",
    ["[Brushed snare, very soft.]", "[Upright bass walks down.]", "[Fades on a ride cymbal.]"],
  ],
  "cue_nobody_saw_anything.wav": [
    "2025-09-29",
    64,
    "E minor · 90 BPM",
    "Jules Chen",
    ["[Muted guitar, one note repeated.]", "[A second guitar answers, late.]"],
  ],
  "cue_drifter_theme.wav": [
    "2025-10-11",
    110,
    "A minor · 60 BPM",
    "Driftlight Music Library (licensed)",
    ["[Harmonium drone.]", "[Fiddle, far away.]", "[Drone cuts out early.]"],
  ],
  "cue_eli_piano.wav": [
    "2025-10-26",
    124,
    "F major · 58 BPM",
    "Jules Chen",
    ["[Solo piano, upright, a little out of tune on purpose.]", "[Left hand drops away.]", "[Last chord held.]"],
  ],
  "cue_rumors_pulse.wav": [
    "2025-11-09",
    58,
    "C minor · 104 BPM",
    "Jules Chen",
    ["[Synth pulse, eighth notes.]", "[Filter opens slowly.]"],
  ],
  "cue_northbound_strings.wav": [
    "2025-11-24",
    132,
    "B-flat major · 64 BPM",
    "Driftlight Music Library (licensed)",
    ["[Cellos, sustained.]", "[Violas enter a third above.]", "[Swell, then silence.]"],
  ],
  "cue_other_body_drone.wav": [
    "2025-12-07",
    148,
    "D minor · free time",
    "Jules Chen",
    ["[Low drone, bowed cymbal.]", "[Room tone of an empty hall, pitched down.]", "[Drone thins to a single tone.]"],
  ],
  "cue_cold_open_bells.wav": [
    "2025-08-30",
    22,
    "no key",
    "Wren Castellano (field recording, edited)",
    ["[Bell buoy, three strikes, slowed down by half.]"],
  ],
  "sting_tide_out.wav": [
    "2025-09-03",
    6,
    "E-flat · stinger",
    "Jules Chen",
    ["[Reversed piano note into a short swell.]"],
  ],
  "sting_tide_in.wav": [
    "2025-09-03",
    7,
    "E-flat · stinger",
    "Jules Chen",
    ["[Short swell resolving onto a single piano note.]"],
  ],
  "bed_ad_read_loop.wav": [
    "2025-09-05",
    40,
    "C major · 92 BPM",
    "Driftlight Music Library (licensed)",
    ["[Ukulele and shaker. Aggressively cheerful.]", "[Loops cleanly at forty seconds.]"],
  ],
  "transition_soft_whoosh.wav": [
    "2025-09-05",
    3,
    "no key",
    "Jules Chen",
    ["[Breath of filtered noise, left to right.]"],
  ],
  "music_box_theme_s2.wav": [
    "2025-08-24",
    54,
    "A major · 80 BPM",
    "Jules Chen",
    ["[Music box, season two theme melody.]", "[Second pass, slower, the box winding down.]"],
  ],
  "music_box_theme_s2_alt.wav": [
    "2025-08-25",
    48,
    "A major · 76 BPM",
    "Jules Chen",
    ["[Same melody on celesta instead of music box.]", "[Ends a bar early. Kept as an alternate.]"],
  ],
  "credits_bed_s2.wav": [
    "2025-09-06",
    75,
    "D major · 70 BPM",
    "Jules Chen",
    ["[Theme on acoustic guitar.]", "[Piano doubles the melody.]", "[Long tail, room for names.]"],
  ],
};
for (const [name, [date, seconds, key, by, notes]] of Object.entries(music))
  put(name, {
    kind: "audio",
    date,
    duration: Math.max(20, seconds),
    body: [
      `00:00 [${name.replace(/\.wav$/, "")} · ${key} · ${clock(seconds)} · ${by}]`,
      ...notes.map((note, k) => `${clock(Math.max(1, Math.round(((k + 1) * Math.max(20, seconds)) / (notes.length + 1))))} ${note}`),
    ].join("\n"),
  });

// --- Research -----------------------------------------------------------------

const research: Record<string, Entry> = {
  "festival_program_2009_p1.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-19",
    body: "Festival program, October 2009, page 1 (cover).\nScanned at the historical society, no flash, as promised.\n\nA line drawing of the harbor, the year in big serif numbers, and 'Welcome Home' underneath. Somebody's coffee ring in the corner, not ours.",
  },
  "festival_program_2009_p2.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-19",
    body: "Festival program, October 2009, page 2.\nBand schedule: Ellery Brass at 4:00, the high school jazz band at 5:15, a fiddler listed only as 'Uncle Ted'.\nFood tents: chowder, whoopie pies, the Rotary's fried dough.",
  },
  "festival_program_2009_p3.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-19",
    body: "Festival program, October 2009, page 3.\nVolunteer thank-yous in very small print. Raffle prizes: a quilt, a cord of firewood, dinner for two at the Harbor Diner.\nWalter says the raffle was won by the same family three years running and nobody has ever let them forget it.",
  },
  "festival_program_2009_p4.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-19",
    body: "Festival program, October 2009, page 4 (back).\nA map of the festival grounds. Walter is right: the bathrooms are in the wrong place.\nAdvertisements: a hardware store, a realtor, Carver Cycle ('Tune-ups $25!').",
  },
  "lantern_night_flyer_scan.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-20",
    body: "Festival flyer, 2009. Scanned from the library's vertical file.\nHand-lettered, photocopied a bit crooked. 'Saturday, October 17 · Music from 4 · Lights at dusk · Bring a sweater.'\nThe library has eleven copies. I asked for one. Anita gave me two.",
  },
  "town_council_minutes_2009-10.pdf": {
    kind: "pdf",
    date: "2025-08-21",
    body: "TOWN OF PORT ELLERY · REGULAR COUNCIL MEETING · OCTOBER 5, 2009\nPresent: five councilors, the town manager, eleven residents.\n\n1. Harbor dredging bid: tabled pending a second quote.\n2. Festival permits approved. Road closure on Water Street from 2 PM to midnight.\n3. Parking on Elm: residents asked again. Councilor Grant promised signage by spring.\n4. Public comment: a request for a crosswalk by the school. Referred to the state.\nAdjourned 8:42 PM.\f\nWren's note: the crosswalk got built in 2014. Five years for a crosswalk. Every town is the same town.",
  },
  "town_council_minutes_2009-11.pdf": {
    kind: "pdf",
    date: "2025-08-21",
    body: "TOWN OF PORT ELLERY · REGULAR COUNCIL MEETING · NOVEMBER 2, 2009\nPresent: five councilors, the town manager, twenty-six residents.\n\n1. The chair thanked the volunteers who assisted in October.\n2. Harbor dredging: second quote received, higher than the first. Approved anyway.\n3. Winter parking ban begins December 1.\n4. Public comment: several residents asked about streetlights near the water. The town manager will report back.\nAdjourned 9:15 PM.\f\nWren's note: twenty-six residents, up from eleven. The streetlights went in the next summer.",
  },
  "tide_tables_october_2009.pdf": {
    kind: "pdf",
    date: "2025-08-22",
    body: "HARBOR OFFICE · PRINT REQUEST\nRequested: tide tables, October 2009, local station.\nSent: tide tables, October 2009, Bar Harbor station.\f\nWren's note: wrong station. Ruth says ours runs about ten minutes behind Bar Harbor and nobody local would bother with the difference. Re-requested anyway, because I am a person who re-requests.",
  },
  "ferry_timetable_fall_2009.pdf": {
    kind: "pdf",
    date: "2025-08-22",
    body: "ISLAND FERRY · FALL SCHEDULE · SEPTEMBER 8 TO NOVEMBER 30, 2009\nDepart mainland: 7:00 AM · 11:30 AM · 3:45 PM · 7:30 PM\nDepart island: 7:45 AM · 12:15 PM · 4:30 PM · 8:15 PM\nNo service on Thanksgiving Day. Vehicles by reservation.\f\nWren's note: Gil confirms the 8:15 was the last run back. He also says the coffee on board was 'a crime' in 2009 and is 'a misdemeanor' now.",
  },
  "weather_report_2009-10-17.pdf": {
    kind: "pdf",
    date: "2025-08-23",
    body: "DAILY WEATHER RECORD · COASTAL STATION · SATURDAY, OCTOBER 17, 2009\nHigh 52 F · Low 38 F\nSky: clear, a few high clouds after sunset.\nWind: northwest, 5 to 10 mph, easing after dark.\nPrecipitation: none.\nSunset: 5:52 PM.\f\nWren's note: matches what Joan remembers. Clear and cold. Her hands were too cold to write.",
  },
  "records_request_draft.txt": {
    kind: "text",
    date: "2025-07-29",
    body: "To the Town Clerk, Town of Port Ellery:\n\nUnder the state's public records law, I request copies of the following for October 1 to November 30, 2009:\n1. Festival permits and road-closure orders.\n2. The volunteer roster the festival committee filed with the town.\n3. Harbor office logbook entries for October 16 to 19.\n\nI'm happy to pay reasonable copying fees and to receive records electronically.\n\nThank you,\nWren Castellano, Low Tide\n\n(Note: send Monday, not Friday. Nobody reads a records request on a Friday.)",
  },
  "records_request_response_partial.pdf": {
    kind: "pdf",
    date: "2025-09-02",
    body: "TOWN OF PORT ELLERY · OFFICE OF THE TOWN CLERK\nRe: your request dated July 29, 2025\n\nDear Ms. Castellano,\nEnclosed are records responsive to items 1 and 3. Item 2 is under review; the committee's roster includes home addresses and phone numbers, and we are preparing a copy with those removed.\nCopying fee: $14.50, waived.\n\nSincerely,\nOffice of the Town Clerk\f\nWren's note: waived! I'm framing this. Roster arrived three weeks later with the addresses blacked out, which is exactly right.",
  },
  "microfilm_notes_library.txt": {
    kind: "text",
    date: "2025-08-21",
    body: "Microfilm, county weekly, Oct to Nov 2009. Reader hums in B-flat (recorded it).\n\nOct 15: festival preview, Joan's byline. Weather 'promising'.\nOct 22: festival recap, fourteen inches as foretold. Brass band 'in fine form'.\nOct 22, page 1: the appeal, reprinted from the state police release.\nOct 29: harvest supper, a letter about parking, a recipe for apple crisp.\nNov 5: council meeting coverage. Streetlights.\nNov 12: high school football loses in overtime. Coach 'proud anyway'.\n\nTo do: ask Anita whether the film for December exists. The reel box says it does. The drawer says it doesn't.",
  },
  "port_ellery_street_map_1998.png": {
    kind: "image",
    scene: "streetmap",
    date: "2025-08-20",
    body: "Port Ellery street map, 1998 edition (the newest the society has).\nWater Street along the harbor, Elm and Main up the hill, the school, the church, the diner, the cannery on the point.\nMarked in pencil by a previous owner: 'good blueberries' at the end of the cemetery road.",
  },
  "school_yearbook_2009_p41.jpg": {
    kind: "image",
    scene: "scan",
    date: "2025-08-21",
    body: "Port Ellery High yearbook, 2009-2010, page 41: activities spread.\nSailing club, the jazz band, the bake sale that raised $212 for new music stands. Small group photos, faces too small to make out at this scan size.\nScanned for the look of the year, not for anyone in it.",
  },
  "festival_volunteer_photos_01.jpg": {
    kind: "image",
    scene: "beach",
    sceneVariant: "photo",
    date: "2025-10-20",
    body: "Festival setup, from the committee's shared album (Bev sent it).\nTables going out on the green in the morning, a ladder, somebody's dog supervising.\nUsed with permission. Credit: Port Ellery Festival Committee.",
  },
  "festival_volunteer_photos_02.jpg": {
    kind: "image",
    scene: "sunset",
    sceneVariant: "photo",
    date: "2025-10-20",
    body: "Festival at dusk, from the committee's shared album.\nThe harbor going orange, the crowd along the water's edge, a stroller with a balloon tied to it.\nUsed with permission. Credit: Port Ellery Festival Committee.",
  },
  "festival_volunteer_photos_03.jpg": {
    kind: "image",
    scene: "night",
    sceneVariant: "photo",
    date: "2025-10-20",
    body: "Water Street after dark, from the committee's shared album.\nStreetlamps, the brass band packing up, the food tents with their strings of bulbs.\nUsed with permission. Credit: Port Ellery Festival Committee.",
  },
  "festival_volunteer_photos_04.jpg": {
    kind: "image",
    scene: "coffee",
    sceneVariant: "photo",
    date: "2025-10-20",
    body: "Cleanup, the next morning, from the committee's shared album.\nA folding table, a thermos, a box of paper cups, the long tired face of a volunteer who has been up since five.\nUsed with permission. Credit: Port Ellery Festival Committee.",
  },
  "bus_schedule_2009.pdf": {
    kind: "pdf",
    date: "2025-08-23",
    body: "COASTAL BUS LINES · WEEKDAY AND SATURDAY SCHEDULE · 2009\nPort Ellery (post office) to Bangor (bus terminal)\nDepart 6:40 AM · 12:10 PM · 5:25 PM\nSaturday: 8:15 AM · 3:00 PM only. No Sunday service.\f\nWren's note: the post office stop is still a stop. The bench is the same bench. It has been repainted green four times, according to the woman waiting on it.",
  },
};
for (const [name, entry] of Object.entries(research)) put(name, entry);

// --- Admin and artwork ----------------------------------------------------------

const releases: Record<string, [string, string, string]> = {
  // role: [name, signed, condition]
  harbormaster: ["Ruth Pelletier", "2025-08-13", "Use of the harbor office window sound is fine. Please don't mention my husband's boat by name."],
  ferry_operator: ["Gil Thibodeau", "2025-08-12", "No conditions."],
  retired_teacher: ["Margaret Whitcomb", "2025-08-14", "Please spell Whitcomb without an e. Everyone adds an e."],
  diner_owner: ["Darlene Murch", "2025-08-13", "The diner may be named. The salad may not be criticized."],
  school_librarian: ["Anita Coombs", "2025-08-14", "Library recordings may be used. The microfilm reader consents too."],
  festival_volunteer: ["Beverly Haskell", "2025-10-16", "Credit the committee, not me personally."],
  town_historian: ["Walter Snow", "2025-08-15", "Historical society photographs credited as 'Port Ellery Historical Society'."],
  bike_shop_owner: ["Dennis Carver", "2025-08-15", "No conditions. Come back for the weekly rate."],
  newspaper_stringer: ["Joan Fairley", "2025-11-09", "Please describe me as 'former stringer', not 'retired journalist'. I was never that grand."],
  fisherman_dock3: ["Arlo Gray", "2025-08-12", "Boat name not to be used. Engine noise may be used."],
};
for (const [role, [who, signed, condition]] of Object.entries(releases))
  put(`release_form_${role}_signed.pdf`, {
    kind: "pdf",
    date: signed,
    body: `LOW TIDE · AUDIO RELEASE\nParticipant: ${who}\nDate: ${signed}\n\nI agree that recordings of my interview with Low Tide may be edited and published in the podcast, its transcripts and its promotion. I may ask for any part of my interview to be withdrawn before the episode it appears in is released.\n\nConditions: ${condition}\n\nSigned: ${who}\nFor Low Tide: Wren Castellano`,
  });

put("s2_budget.xlsx", {
  kind: "sheet",
  date: "2026-01-04",
  body: [
    "SEASON 2 BUDGET · actuals to January 4",
    "",
    "Line\tBudget\tSpent\tNote",
    "Travel (flights, car)\t$1,800\t$2,140\tthe tiny red car was worth it",
    "Lodging\t$900\t$1,016\tSeabreeze, room 14, ice machine included",
    "Jules (audio)\t$4,800\t$5,350\tworth every cent, paid every cent",
    "Music licensing\t$600\t$420\ttwo library cues",
    "Records and copying\t$150\t$61.50\tone fee waived!",
    "Legal read\t$750\t$750\tsemicolons",
    "Hosting\t$288\t$288\t",
    "Total\t$9,288\t$10,025.50\tover by $737.50. listener support covers it",
  ].join("\n"),
});
put("s2_production_calendar.xlsx", {
  kind: "sheet",
  date: "2025-12-18",
  body: [
    "SEASON 2 PRODUCTION CALENDAR",
    "",
    ["Episode", "Script locked", "Mix", "Release"].join("\t"),
    ...canon.episodes.slice(0, 8).map((e, i) =>
      [`${ep(i + 1)} ${e.title}`, shift(e.date, -9), shift(e.date, -2), e.date].join("\t"),
    ),
    [`${ep(9)} (title held)`, "", "", canon.episodes[8].date].join("\t"),
  ].join("\n"),
});
put("s2_ad_reads.txt", {
  kind: "text",
  date: "2025-09-04",
  body: "AD READS · SEASON 2 (host-read, keep it honest)\n\nGROUNDS FOR COMFORT COFFEE\nI drink a lot of coffee while I edit. Grounds for Comfort is a little roaster in southeast Portland and their Low Tide Blend is real, I tasted it, it's good. Code LOWTIDE for ten percent off.\n\nSHELFLIFE LIBRARY APP\nYour library card works for audiobooks too. ShelfLife finds your library and logs you in. It's free. I'm being paid to say that, but it's also just true.\n\nLISTENER SUPPORT\nLow Tide is independent. That means no network and no notes from anyone except us. If you can chip in, the link is in the show notes. If you can't, telling one friend is worth just as much to us.",
});
put("episode_descriptions_s2.txt", {
  kind: "text",
  date: "2025-12-12",
  body: [
    "FEED DESCRIPTIONS · SEASON 2",
    ...season.map((e, i) => `${ep(i + 1)} · ${epTitle(i + 1)}\n${e.description}`),
    `${ep(9)}\nTitle and description held until the episode is finished.`,
  ].join("\n\n"),
});
put("listener_mail_s2.txt", {
  kind: "text",
  date: "2026-01-21",
  body: "LISTENER MAIL · SEASON 2 (the keepers)\n\n- From a retired sailor in Rhode Island: a bell buoy is not a foghorn, and he was very kind about it. We said bell buoy. He was checking.\n- From a teacher in Ohio: she plays episode one for her journalism class every year now. Asked if we'd answer questions. Yes. Obviously yes.\n- From a listener in Tucson: 'Your mother says hello and that you should call her.' This was my mother.\n- From someone who grew up two towns over: the fried dough at the Rotary tent was better in the nineties. Noted for the record.\n- From a transcription volunteer: three typos in the episode four transcript. All fixed. She would not accept payment, only thanks.\n- From a listener in Glasgow: asked how to pronounce Ellery. We are no longer sure.",
});
put("trailer_s2_v1.wav", {
  kind: "audio",
  date: "2025-08-27",
  duration: 70,
  body: "WREN: Season two of Low Tide is about a small town in Maine.\nWREN: It's about a festival, and a night in October, and sixteen years of people telling the same story the same way.\nWREN: Rough version. Too many 'ands'. Doing it again tomorrow.",
});
put("trailer_s2_v3_final.wav", {
  kind: "audio",
  date: "2025-09-01",
  duration: 62,
  body: "[Bell buoy.]\nWREN: There's a town on the coast of Maine where, every October, everyone stands by the water at dusk.\nWREN: In 2009, one of them didn't come home.\nWREN: Low Tide, season two. September ninth.\n[Theme.]",
});
const covers: [string, string, string][] = [
  ["s2_cover_v1.png", "2025-08-08", "Version one. Too busy. There is a boat, a moon, a lighthouse and a seagull, and Tess asked whether the seagull was the host."],
  ["s2_cover_v2.png", "2025-08-12", "Version two. Lost the seagull. The type is too thin to read at phone size."],
  ["s2_cover_v3.png", "2025-08-18", "Version three. Bolder type, darker water. Feels like a horror movie. It isn't one."],
  ["s2_cover_v4.png", "2025-08-25", "Version four. Warmer. The moon is back. Almost."],
  ["s2_cover_final.png", "2025-09-02", "Final. Dusk blue, one warm light on the water, LOW TIDE in the bottom third. Exported at 3000 px square for the feed."],
];
for (const [name, date, note] of covers)
  put(name, {
    kind: "image",
    scene: "cover",
    date,
    body: `Season 2 cover art · ${name.replace(/\.png$/, "")}\n${note}`,
  });

// --- Field tape -------------------------------------------------------------------

const tape: Record<string, [string, string[]]> = {
  // place: [what it is, one note per take]
  harbor_dawn: [
    "Harbor before sunrise. Halyards, the bell buoy, one engine far out.",
    ["Too much wind on the mic. Usable for the first minute.", "Better. A gull lands close at 0:41. Keep it.", "Best take. Engine starts and fades across the whole thing.", "Backup. Slightly brighter, one cough at the end (mine)."],
  ],
  ferry_horn: [
    "The island ferry leaving the mainland dock.",
    ["Horn clipped. Gain too high.", "Clean horn, engine underneath, gulls after.", "From further back. More harbor, less ferry."],
  ],
  gulls_breakwater: [
    "Gulls on the breakwater rocks at low water.",
    ["Mostly wind. Discard unless desperate.", "Gulls arguing, close and loud. Very good.", "Quieter, the sea in the gaps. Use under narration."],
  ],
  main_street_walk: [
    "Walking up Main Street from the water, recorder at chest height.",
    ["Footsteps too loud. Wear the other shoes.", "Better shoes. Shop bell at 1:12.", "Somebody says good morning at 0:58. Leave it in.", "A truck idles the whole way. Unusable.", "Slow walk, no truck, church bells at the end."],
  ],
  diner_room_tone: [
    "The Harbor Diner at the mid-morning lull, from the counter.",
    ["Coffee machine, cutlery, low talk. Perfect bed.", "Same, plus the griddle. A little busier."],
  ],
  church_bells_noon: [
    "First Congregational noon bells, from across the green.",
    ["Bells start before I'm ready. Partial.", "Full twelve. A car passes on seven.", "Full twelve, clean. Use this one."],
  ],
  library_microfilm_room: [
    "The library's microfilm reader, and the room around it.",
    ["The hum, close. B-flat, roughly.", "The crank and the click of the reel advancing.", "Room only, reader off. For contrast.", "Anita laughing in the next room. Not for use, just nice."],
  ],
  tide_coming_in: [
    "Small waves over pebbles, slowly getting closer.",
    ["Start of the flood. Very quiet.", "Twenty minutes later. Louder, more rhythm.", "Mic too close, wet. Cleaned it.", "Wider, the whole cove.", "Best. Long, even, no wind."],
  ],
  motel_ice_machine: [
    "The Seabreeze ice machine, room 14 side.",
    ["The clunk, then the rattle. Magnificent.", "Second cycle. Kyle walks past saying sorry."],
  ],
  bike_path_gravel: [
    "Rental bike on the gravel path along the shore.",
    ["Chain rattle too loud. Oiled it.", "Smooth, gravel crunch, birds.", "Downhill section, wind noise. Partial.", "Stopped at the bench, just the path and the water."],
  ],
  lighthouse_stairs: [
    "The lighthouse stairwell, walking up.",
    ["Echo is great, my breathing is not.", "Slower climb. Better.", "From the top, wind against the glass."],
  ],
  rain_on_rental_car: [
    "Rain on the roof of the tiny red rental car.",
    ["Heavy rain, wipers off. Lovely.", "Wipers on low. Used in ep04 and ep07.", "Rain easing, a car passes.", "Engine on, heater fan. Too much fan."],
  ],
  studio_room_tone: [
    "The closet booth, empty, door shut.",
    ["Fridge hum from the kitchen. Unplugged it.", "Clean room tone. One minute. Label it MASTER."],
  ],
  mic_test_wren_tess: [
    "Level check before the season two sessions.",
    ["Both mics, counting to ten. Levels matched.", "Swapped chairs to check the second mic. Fine.", "Long silence for noise floor. Someone's stomach. Not mine."],
  ],
  portland_rain_window: [
    "Rain on the living room window at home.",
    ["Gutter overflowing. Very dramatic.", "Softer, after the gutter was fixed. Better bed.", "Bus going past in the wet. Keep for transitions."],
  ],
  festival_setup: [
    "Festival setup on the green, the morning before.",
    ["Tables unfolding, Bev directing traffic.", "Bunting going up, a ladder, a radio.", "The brass band's first warm-up notes.", "Generator for the food tents. Unusable, but honest.", "Wide, from the edge of the green. Everything at once."],
  ],
  lantern_night_crowd: [
    "The festival crowd at dusk, from the edge of the water.",
    ["Crowd talk, a kid asking for fried dough.", "Closer to the band tent. Too much band.", "The quiet ten minutes start. Hold your breath.", "During the quiet. Only water and somebody's baby.", "After. Clapping, then talk comes back.", "Walking out through the crowd. Good movement."],
  ],
  lantern_night_water: [
    "The water at dusk during the festival, as close as the crowd allows.",
    ["Small waves, a paddle somewhere.", "Somebody's dog drinking from the edge. Very close.", "Quiet. The best ninety seconds of the trip.", "Wind picks up. Partial.", "Last take as the crowd thins."],
  ],
  brass_band: [
    "Ellery Brass, from the second row of folding chairs.",
    ["Warm-up, tuba missing.", "Full set opener. A child sings along.", "The hymn tune Edith played. Different key.", "Encore. Applause. Band clearly wants dinner."],
  ],
  morning_after_beach: [
    "The town beach the morning after the festival.",
    ["Cleanup crew raking. Rhythmic.", "Just waves. Everyone gone for coffee.", "A man walking a dog says 'big night' to nobody.", "Long take, sun coming up, birds."],
  ],
  bus_station_announcements: [
    "Bus station waiting room, boarding announcements.",
    ["PA too distorted. Partial.", "Clean announcement, rolling suitcase after.", "Vending machine, then the PA again. Keep."],
  ],
  courthouse_hallway: [
    "Courthouse hallway on a weekday morning.",
    ["Footsteps on marble, a door with a slow closer.", "A clerk calling names. Not usable. Privacy.", "Empty hallway, ventilation. Good bed.", "Elevator ding. Twice."],
  ],
  records_office_printer: [
    "The records office printer, printing our request.",
    ["Printer warming up, then pages.", "The stapler. Very satisfying."],
  ],
  walk_and_talk_waterfront: [
    "Walk-and-talk along the river path at home, for the ep06 pickups.",
    ["Too windy. Try again after lunch.", "Good, a jogger at 1:40.", "Joggers everywhere. Partial.", "Rain starts. Ran for the bridge. Kept recording.", "Under the bridge, dry, traffic overhead. Usable."],
  ],
  vo_pickups_ep06: [
    "Narration pickups for the ep06 archive version.",
    ["Line 14, three reads. Second is best.", "Line 22 re-record, dropped a word in the original.", "Corrected credits read.", "Wild lines, breaths, for patching."],
  ],
  vo_pickups_ep07: [
    "Narration pickups for the ep07 archive version.",
    ["Opening line, warmer read.", "Act two correction, five reads.", "Act two correction, fresh voice next morning. Use this.", "Credits with the new thanks.", "Room tone to match the original session."],
  ],
  vo_pickups_ep08: [
    "Narration pickups for the ep08 archive version.",
    ["The date correction, read slowly.", "Date correction again. Sounded tired.", "Date correction, third time. Good.", "Closing line, two options.", "Closing line, option two, final.", "Room tone, winter. Heater off."],
  ],
  studio_room_tone_winter: [
    "The closet booth in January, heater off.",
    ["Room tone. Colder sounding, somehow.", "Second minute. Neighbor's trumpet in the distance. Of course."],
  ],
};
for (const f of deletedBatch.filter((f) => f.folder.endsWith("\\tape"))) {
  const m = f.name.match(/^(\d{4}-\d\d-\d\d)_(.+)_take(\d+)\.wav$/)!;
  const [, date, place, take] = m;
  const [about, notes] = tape[place];
  const seconds = 45 + ((Number(take) * 37 + place.length * 13) % 140);
  put(f.name, {
    kind: "audio",
    date,
    duration: seconds,
    body: [
      `00:00 [${about}]`,
      `00:01 [Take ${take} · ${clock(seconds)} · 48 kHz stereo]`,
      `${clock(Math.round(seconds / 2))} [Log: ${notes[Number(take) - 1]}]`,
    ].join("\n"),
  });
}

// --- Items ------------------------------------------------------------------------

const subfolder = (f: DeletedFile) => f.folder.slice(SEASON2_FOLDER.length + 1);

/** One readable content item per production file in the batch. */
export const seasonTwoFiles: ContentItem[] = deletedBatch
  .filter((f) => !isAuthoredBatchFile(f))
  .map((f) => {
    const entry = files[f.name];
    if (!entry) throw new Error(`Season 2 file without content: ${f.name}`);
    return {
      id: f.contentRef,
      title: f.name,
      app: "My Files",
      chapter: 0,
      folder: subfolder(f),
      body: entry.body,
      date: entry.date,
      kind: entry.kind,
      sizeBytes: f.size,
      ...(entry.duration ? { duration: Math.round(entry.duration) } : {}),
      ...(entry.scene ? { scene: entry.scene } : {}),
      ...(entry.sceneVariant ? { sceneVariant: entry.sceneVariant } : {}),
    };
  });
