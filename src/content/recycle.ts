import { canon } from "./canon";

/**
 * The Recycle Bin manifest: Wren's whole Season 2 production folder, deleted
 * in one batch. Every entry is a real file with its original folder, size
 * and deletion time, and every entry names the content item it opens as
 * (`contentRef`): the episodes and scripts, or the production file written
 * for it in content/seasonTwo.ts. Restoring brings each back readable.
 */
export type DeletedFile = {
  id: string;
  name: string;
  /** Original folder, e.g. C:\Users\wren\Documents\LOW TIDE\S2 - The Lantern Girl\tape */
  folder: string;
  /** Bytes. */
  size: number;
  deletedAt: string;
  /** Content item the file opens as (an episode, a script, or its own production file). */
  contentRef: string;
};

export const SEASON2_FOLDER =
  "C:\\Users\\wren\\Documents\\LOW TIDE\\S2 - The Lantern Girl";
/** Number of files in the batch (spec: the bin starts with 312 items). */
export const BATCH_COUNT = 312;

const KB = 1024,
  MB = 1024 * 1024;
/** Deterministic 0..1 from a string, so sizes never change between runs. */
function unit(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h % 10007) / 10007;
}
const sized = (seed: string, min: number, max: number) =>
  Math.round(min + unit(seed) * (max - min));
const ext = (name: string) => name.slice(name.lastIndexOf(".") + 1);
function sizeFor(sub: string, name: string): number {
  const e = ext(name);
  if (sub === "episodes") return sized(name, 38 * MB, 62 * MB);
  if (sub === "interviews" && e === "wav")
    return sized(name, 60 * MB, 220 * MB);
  if (sub === "tape") return sized(name, 8 * MB, 140 * MB);
  if (sub === "edit" && e === "wav") return sized(name, 40 * MB, 90 * MB);
  if (sub === "music") return sized(name, 4 * MB, 18 * MB);
  if (e === "wav") return sized(name, 20 * MB, 60 * MB);
  if (e === "sesx" || e === "bak") return sized(name, 120 * KB, 900 * KB);
  if (e === "txt") return sized(name, 2 * KB, 40 * KB);
  if (e === "pdf") return sized(name, 80 * KB, 4 * MB);
  if (e === "docx") return sized(name, 30 * KB, 120 * KB);
  if (e === "jpg") return sized(name, 1.2 * MB, 4.8 * MB);
  if (e === "png") return sized(name, 200 * KB, 3 * MB);
  if (e === "xlsx") return sized(name, 20 * KB, 90 * KB);
  return sized(name, 10 * KB, 500 * KB);
}

const eps = Array.from({ length: 8 }, (_, i) => String(i + 1).padStart(2, "0"));

/** Field recordings: date, place, takes. */
const tapes: [string, string, number][] = [
  ["2025-08-12", "harbor_dawn", 4],
  ["2025-08-12", "ferry_horn", 3],
  ["2025-08-12", "gulls_breakwater", 3],
  ["2025-08-13", "main_street_walk", 5],
  ["2025-08-13", "diner_room_tone", 2],
  ["2025-08-13", "church_bells_noon", 3],
  ["2025-08-14", "library_microfilm_room", 4],
  ["2025-08-14", "tide_coming_in", 5],
  ["2025-08-14", "motel_ice_machine", 2],
  ["2025-08-15", "bike_path_gravel", 4],
  ["2025-08-15", "lighthouse_stairs", 3],
  ["2025-08-15", "rain_on_rental_car", 4],
  ["2025-09-02", "studio_room_tone", 2],
  ["2025-09-02", "mic_test_wren_tess", 3],
  ["2025-09-20", "portland_rain_window", 3],
  ["2025-10-16", "festival_setup", 5],
  ["2025-10-17", "lantern_night_crowd", 6],
  ["2025-10-17", "lantern_night_water", 5],
  ["2025-10-17", "brass_band", 4],
  ["2025-10-18", "morning_after_beach", 4],
  ["2025-11-08", "bus_station_announcements", 3],
  ["2025-11-08", "courthouse_hallway", 4],
  ["2025-11-09", "records_office_printer", 2],
  ["2025-12-03", "walk_and_talk_waterfront", 5],
  ["2025-12-03", "vo_pickups_ep06", 4],
  ["2026-01-10", "vo_pickups_ep07", 5],
  ["2026-01-22", "vo_pickups_ep08", 6],
  ["2026-01-30", "studio_room_tone_winter", 2],
];

/** Interviews: who (by role), when, how many parts. */
const interviews: [string, string, number][] = [
  ["harbormaster", "2025-08-13", 3],
  ["ferry_operator", "2025-08-12", 2],
  ["retired_teacher", "2025-08-14", 3],
  ["diner_owner", "2025-08-13", 2],
  ["school_librarian", "2025-08-14", 2],
  ["festival_volunteer", "2025-10-16", 3],
  ["motel_night_clerk", "2025-08-15", 1],
  ["fisherman_dock3", "2025-08-12", 2],
  ["church_organist", "2025-10-18", 1],
  ["town_historian", "2025-08-15", 3],
  ["classmate_2009_anon", "2025-11-08", 2],
  ["bike_shop_owner", "2025-08-15", 2],
  ["newspaper_stringer", "2025-11-09", 2],
];

const music = [
  "cue_lights_on_the_water_v3.wav",
  "cue_after_the_festival.wav",
  "cue_nobody_saw_anything.wav",
  "cue_drifter_theme.wav",
  "cue_eli_piano.wav",
  "cue_rumors_pulse.wav",
  "cue_northbound_strings.wav",
  "cue_other_body_drone.wav",
  "cue_cold_open_bells.wav",
  "sting_tide_out.wav",
  "sting_tide_in.wav",
  "bed_ad_read_loop.wav",
  "transition_soft_whoosh.wav",
  "music_box_theme_s2.wav",
  "music_box_theme_s2_alt.wav",
  "credits_bed_s2.wav",
];

const research = [
  "festival_program_2009_p1.jpg",
  "festival_program_2009_p2.jpg",
  "festival_program_2009_p3.jpg",
  "festival_program_2009_p4.jpg",
  "lantern_night_flyer_scan.jpg",
  "town_council_minutes_2009-10.pdf",
  "town_council_minutes_2009-11.pdf",
  "tide_tables_october_2009.pdf",
  "ferry_timetable_fall_2009.pdf",
  "weather_report_2009-10-17.pdf",
  "records_request_draft.txt",
  "records_request_response_partial.pdf",
  "microfilm_notes_library.txt",
  "port_ellery_street_map_1998.png",
  "school_yearbook_2009_p41.jpg",
  "bus_schedule_2009.pdf",
  "festival_volunteer_photos_01.jpg",
  "festival_volunteer_photos_02.jpg",
  "festival_volunteer_photos_03.jpg",
  "festival_volunteer_photos_04.jpg",
];

const releaseRoles = [
  "harbormaster",
  "ferry_operator",
  "retired_teacher",
  "diner_owner",
  "school_librarian",
  "festival_volunteer",
  "town_historian",
  "bike_shop_owner",
  "newspaper_stringer",
  "fisherman_dock3",
];
const admin = [
  ...releaseRoles.map((r) => `release_form_${r}_signed.pdf`),
  "s2_budget.xlsx",
  "s2_ad_reads.txt",
  "s2_production_calendar.xlsx",
  "episode_descriptions_s2.txt",
  "listener_mail_s2.txt",
  "trailer_s2_v1.wav",
  "trailer_s2_v3_final.wav",
  ...eps.map((n) => `show_notes_ep${n}.txt`),
];
const artwork = [
  "s2_cover_v1.png",
  "s2_cover_v2.png",
  "s2_cover_v3.png",
  "s2_cover_v4.png",
  "s2_cover_final.png",
];

/** Final edit version per episode (how many times each one was reopened). */
const editVersion = [4, 6, 3, 5, 7, 4, 5, 6];

function build(): DeletedFile[] {
  const out: DeletedFile[] = [];
  const add = (sub: string, name: string, contentRef?: string) => {
    const id = `rb_${sub}_${name}`.replace(/[^A-Za-z0-9_.-]/g, "_");
    out.push({
      id,
      name,
      folder: `${SEASON2_FOLDER}\\${sub}`,
      size: sizeFor(sub, name),
      deletedAt: canon.dates.deletion,
      contentRef: contentRef ?? id,
    });
  };
  eps.forEach((n, i) => add("episodes", `ep${n}.wav`, `episode${i + 1}`));
  eps.forEach((n, i) => {
    add("scripts", `ep${n}_script.pdf`, `script${i + 1}`);
    add("scripts", `ep${n}_script_v1.docx`);
    add("scripts", `ep${n}_script_v2.docx`);
    add("scripts", `ep${n}_cold_open.txt`);
  });
  eps.forEach((n, i) => {
    const v = editVersion[i];
    add("edit", `ep${n}_edit_v${v}.sesx`);
    add("edit", `ep${n}_edit_v${v}.sesx.bak`);
    add("edit", `ep${n}_mix_master.wav`);
    for (const stem of ["DX", "MX", "FX", "AMB"])
      add("edit", `ep${n}_${stem}.wav`);
    add("edit", `ep${n}_loudness_report.txt`);
  });
  for (const [role, date, parts] of interviews) {
    for (let p = 1; p <= parts; p++)
      add("interviews", `int_${role}_${date}_pt${p}.wav`);
    add("interviews", `int_${role}_${date}_transcript.txt`);
  }
  music.forEach((m) => add("music", m));
  research.forEach((r) => add("research", r));
  admin.forEach((a) => add("admin", a));
  artwork.forEach((a) => add("admin\\artwork", a));
  // Field tape fills the rest of the folder.
  const tape: string[] = [];
  for (const [date, place, takes] of tapes)
    for (let t = 1; t <= takes; t++) tape.push(`${date}_${place}_take${t}.wav`);
  for (const name of tape.slice(0, BATCH_COUNT - out.length)) add("tape", name);
  return out;
}

/** The 312 files deleted together at 1:47 AM. */
export const deletedBatch: DeletedFile[] = build();
export const deletedById: Record<string, DeletedFile> = Object.fromEntries(
  deletedBatch.map((f) => [f.id, f]),
);
/** The batch file each content item came back as, by content id. */
export const batchFileFor: Record<string, DeletedFile> = Object.fromEntries(
  deletedBatch.map((f) => [f.contentRef, f]),
);
/** A folder of the batch as the Recycle Bin lists it, with the files still inside. */
export type DeletedFolder = {
  /** Pin id: "file:" and the folder's original path. */
  id: string;
  name: string;
  /** Where the folder lived (the season folder). */
  original: string;
  files: DeletedFile[];
};
/**
 * The batch as the Recycle Bin lists it. The deletion took whole folders,
 * and a deleted folder stays one entry in the bin (as on any desktop), so
 * the bin shows the season's folders rather than 312 rows. Restoring a
 * folder restores every file in it; the summary row still counts files.
 */
export function deletedFolders(files: readonly DeletedFile[]): DeletedFolder[] {
  // The season folder's own subfolders (a nested folder goes with its parent).
  const top = (f: DeletedFile) =>
    SEASON2_FOLDER +
    "\\" +
    f.folder.slice(SEASON2_FOLDER.length + 1).split("\\")[0];
  const by = new Map<string, DeletedFile[]>();
  for (const f of files) by.set(top(f), [...(by.get(top(f)) ?? []), f]);
  return [...by].map(([path, inside]) => ({
    id: "file:" + path,
    name: path.slice(path.lastIndexOf("\\") + 1),
    original: path.slice(0, path.lastIndexOf("\\")),
    files: inside,
  }));
}
/**
 * Every id a file from the batch can be pinned under: its folder's row in
 * the bin, its own path (a row in older saves, or the restored file), and
 * the file once restored (by content id). Any of them stands for the
 * batch's deletion time.
 */
export const deletionBatchCardIds: readonly string[] = [
  ...new Set([
    ...deletedFolders(deletedBatch).map((d) => d.id),
    ...deletedBatch.flatMap((f) => [
      `file:${f.folder}\\${f.name}`,
      f.contentRef,
      f.id,
    ]),
  ]),
];
/** Batch files that are an authored episode or script (not their own production file). */
export const isAuthoredBatchFile = (f: DeletedFile) => f.contentRef !== f.id;

/** "38.4 MB", "212 KB". */
export function formatSize(bytes: number): string {
  if (bytes >= 1024 * MB) return (bytes / (1024 * MB)).toFixed(1) + " GB";
  if (bytes >= MB) return (bytes / MB).toFixed(1) + " MB";
  return Math.max(1, Math.round(bytes / KB)) + " KB";
}
