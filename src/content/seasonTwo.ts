import { ContentItem } from "./types";
import { deletedBatch, DeletedFile, SEASON2_FOLDER } from "./recycle";

/**
 * The readable files of the Season 2 production folder. The Recycle Bin
 * batch still holds all 312 files (recycle.ts); after the content cut only
 * the files below open as text or audio with a transcript. They are the
 * production copies of episode 2 that also send the supervisor's chat line (pins.ts
 * episodeMaterial) and a few ordinary working files from the same batch.
 * Every other file in the batch is raw production material: it restores
 * with its name, size and folder and shows its details only.
 *
 * Ordinary working material: nothing here carries anything the story needs.
 */

type Entry = {
  body: string;
  date: string;
  kind: NonNullable<ContentItem["kind"]>;
  duration?: number;
};
const files: Record<string, Entry> = {
  "ep02_script_v1.docx": {
    kind: "text",
    date: "2025-09-02",
    body: "LOW TIDE · S2 E2 · After the Festival\nScript, first draft\nWorking runtime: about 28 minutes\n\nSTRUCTURE\n1. Cold open (1 min)\n2. The morning after, from the volunteers (8 min)\n3. The map exercise with three attendees (10 min)\n4. What families are owed by people like us (7 min)\n5. Next time (2 min)\n\nNOTE TO SELF\nThe map exercise is the spine of this one. If it doesn't land, the episode doesn't. Print the maps big. Bring good pens. People draw better with good pens.",
  },
  "ep02_script_v2.docx": {
    kind: "text",
    date: "2025-09-12",
    body: "LOW TIDE · S2 E2 · After the Festival\nScript, second draft\nTarget runtime: 31:05\n\nWHAT CHANGED SINCE THE FIRST DRAFT\n- Trimmed the map section by ninety seconds. Three people drawing is lovely, four is a lecture.\n- Took out the line about memory being 'unreliable'. People aren't machines. Rewrote it.\n- Added a pause before the family section. It needs a breath in front of it.",
  },
  "ep02_cold_open.txt": {
    kind: "text",
    date: "2025-09-17",
    body: "COLD OPEN · ep02 · After the Festival\n\n[Folding chairs being stacked. Someone sweeping. A radio in a parked truck.]\nWREN: Every festival has a morning after. Paper cups in the gutter. One glove on a fence post, waiting to be claimed.\nWREN: The morning after this festival was different, and the town has been tidying around that difference ever since.\n[Broom. A truck door. Theme.]\n\nNote: Not sure about 'tidying around'. Too cute? Read it twice tomorrow before deciding.",
  },
  "ep02_mix_master.wav": {
    kind: "audio",
    date: "2025-09-22",
    duration: 90,
    body: "00:00 [Final stereo mix · ep02 · After the Festival · 31:05]\n00:20 [Mastered to -16 LUFS integrated.]\n00:40 [The released episode, all four stems summed.]\n01:00 [Words and transcript: scripts\\ep02_script.pdf.]",
  },
  "int_harbormaster_2025-08-13_transcript.txt": {
    kind: "text",
    date: "2025-08-16",
    body: "INTERVIEW TRANSCRIPT\nRuth Pelletier, harbormaster · recorded 2025-08-13 by phone\nInterviewer: Wren Castellano\n\nPART 1\nWREN: Can you hear me okay? The line keeps doing a thing.\nRUTH: I can hear you. You sound like you're in a closet.\nWREN: I am in a closet. It's the quietest room I have.\nRUTH: Well. I'm in the harbor office with the window open, so you're getting gulls whether you like it or not.\nWREN: I like it. Tell me what the job is, for someone who's never had one.\nRUTH: Moorings, mostly. Who's on which ball, who hasn't paid, who's dragging. Fuel dock in summer. Phone calls about kayaks.\n\nPART 2\nWREN: How long have you been harbormaster?\nRUTH: Since 2011. Before that my uncle, and before him nobody in particular. It was whoever had a skiff and a clipboard.\nWREN: So in 2009 you weren't in the office.\nRUTH: I was on a boat, same as everybody. Hauling traps. I wasn't at the festival that year. I was asleep by nine. You get up at four, you don't do festivals.\nWREN: That's a very clear answer. I appreciate clear answers.\nRUTH: I don't have the other kind. My husband says it's a flaw.\n\nPART 3\nWREN: What does the harbor sound like at night? For the tape.\nRUTH: Halyards. Every sailboat in the mooring field has one loose line slapping the mast. Somebody's always forgotten to tie theirs off.\nRUTH: And the bell buoy at the mouth. You stop hearing it after a year. Then you go away for a week and it's the first thing you notice.\nWREN: Can I come record it?\nRUTH: Come in August. Bring a sweater. People from Oregon always think they know cold.\n\nTranscribed by Jules Chen. Checked against tape by Wren.",
  },
  "int_motel_night_clerk_2025-08-15_pt1.wav": {
    kind: "audio",
    date: "2025-08-15",
    duration: 134,
    body: "KYLE: You're in fourteen, right? The ice machine's on your side. Sorry in advance.\nWREN: I've already recorded the ice machine. It's beautiful.\nKYLE: Nobody's ever said that about the ice machine.\nWREN: How long have you worked nights here?\nKYLE: Since 2014. I was a kid in 2009. I was at the festival with my parents. I remember being bored and wanting a lemonade. That's genuinely it.\nWREN: That's more honest than most of what I get.\nKYLE: Checkout's eleven. I can do noon if you bring me a coffee.",
  },
  "2025-08-13_main_street_walk_take1.wav": {
    kind: "audio",
    date: "2025-08-13",
    duration: 150,
    body: "00:00 [Walking up Main Street from the water, recorder at chest height.]\n00:01 [Take 1 · 02:30 · 48 kHz stereo]\n01:15 [Log: Footsteps too loud. Wear the other shoes.]",
  },
};

const subfolder = (f: DeletedFile) => f.folder.slice(SEASON2_FOLDER.length + 1);

/** One readable content item per readable production file in the batch. */
export const seasonTwoFiles: ContentItem[] = deletedBatch
  .filter((f) => f.contentRef === f.id && files[f.name])
  .map((f) => {
    const entry = files[f.name];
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
    };
  });
