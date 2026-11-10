import { retired } from "./retired";
import { browserPages } from "./library";

/**
 * Wren's browsing history: authored visits, each "YYYY-MM-DD HH:MM address".
 * A visit opens the cached copy when Driftwood has one; otherwise the address
 * is only a history entry and opens the offline page.
 */
const visits: (string | null)[] = [
  "2025-06-02 08:14 lowtidepod.com",
  "2025-06-02 08:31 weather.gov/pqr",
  "2025-06-03 21:47 seekr.com/search?q=how+long+do+receipts+need+to+be+kept",
  ...retired(1),
  "2025-06-05 18:20 recoverypdx.org/meetings",
  ...retired(2),
  "2025-06-10 14:40 seekr.com/search?q=xlr+cable+crackle+only+when+touched",
  ...retired(1),
  "2025-06-12 11:58 roomtone.audio/guide",
  "2025-06-13 23:05 seekr.com/search?q=desert+print+scarf+tucson+fourth+avenue",
  ...retired(10),
  "2025-07-01 13:58 soundbarn.com/orders",
  ...retired(1),
  "2025-07-03 10:40 seekr.com/search?q=how+to+tell+someone+their+mix+is+good+without+sounding+fake",
  "2025-07-05 19:12 moonrabbitpdx.com/events",
  ...retired(5),
  "2025-07-15 08:46 almostdinner.blog/lemon-chickpeas",
  "2025-07-16 12:35 seekr.com/search?q=karaoke+songs+with+short+intros",
  "2025-07-17 23:40 lyricsden.com/songs-with-spoken-word-bridge",
  ...retired(8),
  "2025-07-29 11:43 seekr.com/search?q=1987+planning+commission+portland+hedge",
  "2025-07-30 12:51 emberandsalt.com/menu",
  ...retired(1),
  "2025-08-03 15:26 portellery.me.gov/lantern-night",
  "2025-08-04 11:42 portelleryhistory.org/visit",
  "2025-08-05 20:09 seekr.com/search?q=maine+in+august+do+i+need+a+coat",
  "2025-08-06 22:18 bangordailynews.com/2009/ellery-teen",
  ...retired(23),
  "2025-09-08 22:25 lowtidehosting.com/episodes/scheduled",
  "2025-09-09 06:05 lowtidepod.com/season-two",
  "2025-09-10 21:15 bangordailynews.com/2010/voss-arrest",
  ...retired(11),
  "2025-09-29 14:47 nwaudiogathering.org/schedule",
  ...retired(19),
  "2025-10-28 22:13 tidewatchers.net/callie-thread",
  "2025-10-29 23:20 seekr.com/search?q=best+reuben+portland",
  "2025-10-30 13:50 theroomtone.substack.com/p/issue-51",
  ...retired(5),
  "2025-11-08 14:20 seriouslybread.com/no-knead-loaf",
  ...retired(14),
  "2025-12-01 10:02 elleryarchive.org/reyes",
  "2025-12-02 09:10 trimet.org/alerts",
  "2025-12-04 10:40 seekr.com/search?q=how+to+make+yourself+close+the+laptop",
  "2025-12-06 11:12 seekr.com/search?q=gift+ideas+for+someone+who+bakes+badly",
  ...retired(12),
  "2025-12-30 12:58 meddrop.health",
  "2025-12-31 21:10 seekr.com/search?q=new+years+eve+fireworks+portland+time",
  "2026-01-02 11:20 lowtidehosting.com/reports/2025",
  ...retired(8),
  "2026-01-21 19:40 pdxcatrescue.org/adopt",
  ...retired(2),
  "2026-01-25 21:12 northcoastguesthouse.com/rooms",
  ...retired(6),
];

export type BrowserVisit = {
  id: string;
  url: string;
  date: string;
  /** The cached page this visit opens, when Driftwood saved one. */
  contentId?: string;
};

// A retired visit (retired.ts) keeps its number, so later visits keep theirs.
export const browserHistory: BrowserVisit[] = visits.flatMap((line, i) => {
  if (line === null) return [];
  const [day, time, url] = line.split(" ");
  const page = browserPages.find((p) => p.title === url);
  return [
    {
      id: "visit_" + i,
      url,
      date: `${day}T${time}:00`,
      ...(page ? { contentId: page.id } : {}),
    },
  ];
});
