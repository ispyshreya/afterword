import { item } from "./library";
import { ContentItem } from "./types";

/**
 * Ordinary files in Wren's home folder: the things any laptop collects.
 * Each sits at a canonical path (relative to C:\Users\wren\) so the file
 * explorer can file it. None of them is a clue.
 */
const file = (
  id: string,
  title: string,
  path: string,
  date: string,
  body: string,
  extra: Partial<ContentItem> = {},
) =>
  item(id, title, "My Files", body, path.split("\\").pop() || path, date, 0, {
    path,
    ...extra,
  });

export const homeFiles: ContentItem[] = [
  file(
    "sticky_note",
    "Sticky Note.note",
    "Desktop",
    "2026-02-03",
    "ep 9 — DON'T let T talk you out of it.\n— w.",
  ),
  file(
    "recipe_shakshuka",
    "shakshuka_attempt_3.txt",
    "Documents\\recipes",
    "2025-10-12",
    "Attempt three. Onions slower than I think. Then slower again.\nCumin, paprika, the good tomatoes, a pinch of sugar because Mom says so and Mom is never wrong about sugar.\nCrack eggs into little wells. Lid. Do NOT walk away to answer an email about microphone stands.\n\nResult: edible. Tess had seconds, which is the only review that counts.",
  ),
  file(
    "recipe_enchiladas",
    "moms_enchiladas.txt",
    "Documents\\recipes",
    "2025-07-06",
    "Dictated over the phone, so some of this is just Mom saying “you know.”\nRed sauce: dried chiles, toasted until they smell like a campfire, soaked, blended. Strain it. “You don’t want to be chewing on skins, mija.”\nCorn tortillas, quick fry, dip, roll, cheese, onion.\nBake until the edges go crispy and the kitchen smells like her house.\n\nMake these for her birthday. Practise twice first.",
  ),
  file(
    "recipe_sourdough",
    "sourdough_starter_log.txt",
    "Documents\\recipes",
    "2025-06-19",
    "Day 1: flour, water, hope.\nDay 3: bubbles! named him Gerald.\nDay 6: Gerald smells like a gym bag.\nDay 9: forgot Gerald behind the toaster for two days. Gerald survived. Gerald is stronger than me.\nDay 14: first loaf. Dense. Shiny. Could be used as a doorstop. Ate half of it standing up.",
  ),
  file(
    "resume",
    "Wren_Castellano_resume_2025.pdf",
    "Documents",
    "2025-08-30",
    "WREN CASTELLANO\nAudio journalist · Portland, OR\n\nCreator and host, Low Tide (2023–present). Two seasons, independently produced.\nFreelance editor and transcriptionist for oral-history archives.\nSkills: field recording, interview prep, records requests, dialogue editing, keeping a straight face during very long silences.",
  ),
  file(
    "car_insurance",
    "renters_insurance_2025.pdf",
    "Documents",
    "2025-06-02",
    "POLICY SUMMARY\nRenters coverage · personal property · liability.\nPolicyholder: Wren Castellano.\nScheduled items: field recorder, two microphones, one laptop (WREN-MBP).\n\nHandwritten note on the printout: “does ‘studio equipment’ include a closet full of moving blankets? asking for a podcast.”",
  ),
  file(
    "gratitude_jan",
    "gratitude_january.txt",
    "Documents\\recovery",
    "2026-01-28",
    "Three things, every night, no prizes.\n\nJan 3: the bus driver who waited. Soup. Tess laughing so hard at the edit she had to lie down.\nJan 11: a quiet meeting. Snow that didn’t stick. Remembered to call Mom first for once.\nJan 19: two years. Dr. Okafor said “that’s a lot of Tuesdays.” It is a lot of Tuesdays.\nJan 26: the coffee shop guy remembered my order. Small. Counts.",
  ),
  file(
    "step_work",
    "step_work_notes.txt",
    "Documents\\recovery",
    "2025-11-20",
    "Notes for my sponsor. Not for anyone else.\n\nWhat I keep coming back to: honesty isn’t one big confession, it’s a lot of small true sentences.\nHomework: write down the people I owe a phone call. Make the calls slowly. Don’t make them about me.\n\nThis week went better than the list makes it look.",
  ),
  file(
    "recovery_schedule",
    "meeting_schedule_winter.pdf",
    "Documents\\recovery",
    "2025-12-01",
    "SE PORTLAND · WINTER SCHEDULE\nTuesday 7:00 PM · church basement, side entrance\nThursday 7:00 PM · community center, room B\nSaturday 9:00 AM · coffee and literature\n\nCircled in pen: Tuesdays and Thursdays. Underlined twice: “bring the good cookies this time.”",
  ),
  file(
    "invoice_1099",
    "1099_archive_transcription_2025.pdf",
    "Documents\\taxes",
    "2026-01-24",
    "Form 1099-NEC (copy B). Nonemployee compensation: oral-history transcription contract, Multnomah County Library archive project.\n\nWren’s sticky note: “I typed 41 hours of retired ferry captains. I deserve a medal or at least a deduction.”",
  ),
  file(
    "receipts_scan",
    "receipts_blue_envelope.pdf",
    "Documents\\taxes",
    "2026-01-24",
    "Scanned receipts, 23 pages. Recorder batteries (many). Train tickets. A hotel in Maine that charged for parking a car I didn’t have. Headphones for Jules. Coffee, coffee, coffee, a muffin, coffee.",
  ),
  file(
    "lowtide_logo",
    "lowtide_logo.png",
    "Documents\\LOW TIDE\\Assets",
    "2024-11-02",
    "The Low Tide logo: a pale moon over a long flat beach, the water pulled far back. Exported at 3000 × 3000 for the podcast feeds.",
    { kind: "image", scene: "beach" },
  ),
  file(
    "s1_notes",
    "s1_season_notes.txt",
    "Documents\\LOW TIDE\\S1 - Harrow Street Fire",
    "2024-09-30",
    "Season 1 wrap notes.\n\nWhat worked: the porch interviews, the fire chief’s long pause, Mrs. Vale’s chair.\nWhat didn’t: episode 4 ran 20 minutes long because I fell in love with the insurance paperwork.\nNext time: fewer documents read aloud. More people. Let silence do some of the work.",
  ),
  file(
    "s1_ep_list",
    "s1_episode_list.txt",
    "Documents\\LOW TIDE\\S1 - Harrow Street Fire",
    "2024-09-30",
    "1. The Smoke Alarm\n2. Who Called It In\n3. The Insurance Man\n4. Paperwork (sorry)\n5. Mrs. Vale\n6. The Porch\n\nAll six mastered and uploaded. Raw tapes archived to the external drive.",
  ),
  file(
    "press_kit",
    "lowtide_press_kit.zip",
    "Downloads",
    "2025-09-02",
    "Compressed archive · 7 files\nlowtide_logo_square.png · host_photo_wren.jpg · season2_one_sheet.pdf · trailer_s2.mp3 · fact_sheet.txt · quotes.txt · contact.txt",
  ),
  file(
    "recorder_manual",
    "field_recorder_manual.pdf",
    "Downloads",
    "2025-06-21",
    "Field recorder · operating manual. Chapter 4: dual-channel recording. Chapter 7: what to do when your batteries die halfway through the best interview of your life (bring more batteries).",
  ),
  file(
    "transit_receipt",
    "transit_pass_february.pdf",
    "Downloads",
    "2026-02-01",
    "Monthly transit pass · February 2026 · adult · auto-renew on.",
  ),
  file(
    "theme_demo",
    "low_tide_theme_demo.txt",
    "Music",
    "2024-03-15",
    "Music notes for the theme. Music box, eight bars, the last note held too long on purpose so it feels like the water going out. Jules says it’s “sad but in a cozy way.” That’s the whole show, Jules.",
  ),
  file(
    "karaoke_list",
    "karaoke_setlist.txt",
    "Music",
    "2025-11-07",
    "Approved setlist (per the Karaoke Constitution):\n1. Dreams — only if Tess does the harmony\n2. Total Eclipse of the Heart — emergencies only\n3. Anything by Heart, for the pun\nBanned: any song that has a key change I can’t see coming.",
  ),
  file(
    "professor_video",
    "professor_window_birds.mp4",
    "Videos",
    "2023-04-09",
    "Video · 0:42\nProfessor on the window sill, tail going like a metronome, watching two crows argue on the wire. Wren, off camera: “he thinks he’s on a nature documentary.” He chirps at the crows. The crows are unimpressed.",
    { kind: "video", duration: 42, scene: "cat" },
  ),
  file(
    "jules_lesson",
    "jules_editing_lesson.mp4",
    "Videos",
    "2025-10-25",
    "Screen recording · 18:03\nWren walking Jules through a dialogue edit: cutting breaths, keeping the ones that mean something, never cutting a laugh in half. At 11:40 the kettle screams and both of them pretend it was a sound effect.",
    { kind: "video", duration: 1083, scene: "mic" },
  ),
];
