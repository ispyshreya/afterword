import { retired } from "./retired";
import { canon } from "./canon";
import { ContentItem } from "./types";
export function item(
  id: string,
  title: string,
  app: string,
  body: string,
  folder = "All",
  date = "2025-09-01",
  chapter = 0,
  extra: Partial<ContentItem> = {},
): ContentItem {
  return { id, title, app, body, folder, date, chapter, ...extra };
}
const notesData: ([title: string, body: string] | null)[] = [
  ...retired(1),
  [
    "Things Professor did",
    "Slept on the warm router. Ate the corner of my tenancy agreement. Met every guest by staring at them from the hall like a tiny disappointed landlord.\n\nHe used to sit outside the bathroom and put one paw under the door. I used to say, sir, this is a private establishment.\n\n2023 was a bad year. He was a good boy. Those can both be true.",
  ],
  ...retired(3),
  [
    "Recipe I will definitely make",
    "Roast chickpeas with lemon and herbs. Actual dinner. Future Wren is a domestic goddess.\n\n1 can chickpeas, drained and DRIED (important apparently). Olive oil. Paprika. Salt. Roast until crunchy.\n\nServe with yogurt and cucumber.\n\nUpdate: ate chickpeas cold over sink. Future Wren remains uncontactable.",
  ],
  [
    "Sponsor call",
    "Things to tell Lena: I am angry and I think anger is useful until it isn’t. I want to finish an episode before sleeping. I need to stop calling that work ethic.\n\nThings Lena will say: have you eaten? have you told anyone? is the thing urgent or does it only feel urgent?\n\nPreemptive answers: yes, now; yes, Tess; no idea.",
  ],
  ...retired(1),
  [
    "Harrow Street follow-up",
    "Season 1 is finished but Mrs. Vale wrote again. Send the fire records to her grandson in a normal format, not the monstrous archive I sent last time.\n\nHer porch was repaired. She wanted us to know.\n\nMaybe the point of the show is not the show. Maybe it’s the repaired porch.",
  ],
  ...retired(2),
  [
    "Meeting chair checklist",
    "Key. Tea. Decaf coffee. Open the windows. Put the chairs in a circle. Don’t count people before they arrive; don’t count them after they leave.\n\nIf someone is new, say hello. If someone is back, say hello. Same hello.\n\nNobody needs to earn the chair.",
  ],
  [
    "Questions for Owen",
    "What did Callie like doing? Did she draw? Who did she spend time with?\n\nAvoid opening with the police questions. He has had sixteen years of those.\n\nAsk what the bike meant. Ask who actually identified it.\n\nHe is angry. I would be angry too. Anger is not the same as an answer.",
  ],
  [
    "Apartment notes",
    "Landlord: call about the window before rain gets in again. Thermostat: minimum 64 when away.\n\nHearth has a desktop app now. Not sure why the front door needs to be on my laptop but apparently everything does.\n\nSam has the mail key. Tess has the door code. Nobody gets a code “just in case” without asking me first.",
  ],
  [
    "Mom’s birthday",
    "Send the desert-print scarf. She said no presents, which means definitely send the scarf.\n\nTell her about the chip before she asks whether I’m sleeping. Ask about the neighbor’s lemon tree. Remember the neighbor is now called Pam, not “the lemon criminal.”\n\nDon’t make every phone call an update on the case. Be her daughter for twenty minutes.",
  ],
  [
    "Port Ellery packing",
    "Recorder. Spare recorder batteries. Raincoat. Shoes that can survive a jetty. Consent forms. Coffee money in cash.\n\nDo not go under the pier at high tide for “atmosphere.” No episode needs that.\n\nTake the photo with location data on. I keep forgetting which side of the wharf I’m looking at.",
  ],
  [
    "The rules of being scared",
    "First: eat something. Second: call somebody. Third: write down what happened without deciding what it means.\n\nA webcam light is a light. A process is a process. If there is a pattern, it will still be a pattern tomorrow.\n\nI wish I was better at following my own advice.",
  ],
  ...retired(1),
  [
    "Lanterns",
    "Lantern Night isn’t just a spooky name. Every Oct 17 since 1902, people float lanterns off Wharf Row.\n\nListen to the old union tape before the memorial material. Tomás was a person while he was alive. Don’t let his death be the first thing the listener knows.\n\nHe gave the kids little flashlights at the strike. Need to find someone who remembers that.",
  ],
  ...retired(2),
  [
    "Archive naming rules",
    "Use dates first. Use the name someone gave you, not the name an old newspaper gave them. Keep original filenames on source recordings.\n\nIf there’s an edited version, keep the original somewhere offline. It is embarrassing that I need to tell myself this.\n\nJules: please stop naming things FINAL_final_actuallyfinal.wav.",
  ],
  ...retired(2),
  [
    "Ep 9 — promise",
    "The Lantern. Not “the missing girl.” Not “the cold case.” The Lantern.\n\nSomeone should get to tell her own story at least once.\n\nI told her she could stop any time. I meant it. I need to keep meaning it if she changes her mind.\n\nAsk Owen to listen first. Before the station. Before the town. Before anyone gets to say what it means.",
  ],
];
// Notes whose date or availability must follow the story's reveal schedule
// rather than the default spread.
const noteSchedule: Record<number, { date: string; chapter: number }> = {
  16: { date: "2026-01-31", chapter: 3 },
  24: { date: "2025-11-10", chapter: 5 },
};
// A retired note (retired.ts) keeps its number, date and chapter slot.
export const notes: ContentItem[] = notesData.flatMap((note, i) =>
  note
    ? [
        item(
          "note_" + i,
          note[0],
          "Notes",
          note[1],
          "Wren’s notes",
          noteSchedule[i]?.date ??
            `2025-${String(6 + (i % 7)).padStart(2, "0")}-${String(2 + (i % 25)).padStart(2, "0")}`,
          noteSchedule[i]?.chapter ?? (i >= 16 ? 3 : 0),
        ),
      ]
    : [],
);
// More of Wren's ordinary notes, each with the day she wrote it.
const moreNotes: ([title: string, date: string, body: string] | null)[] = [
  ...retired(1),
  [
    "Moon Rabbit songs (aspirational)",
    "2025-07-17",
    "Songs I will sing one day when I am brave:\n- the long one with the key change that Sam says \"belongs to the professionals\"\n- the duet, if Tess will do it (she won't)\n- anything by a woman with a guitar and a grudge\n\nSongs I actually sing:\n- the one with the spoken bit, because the spoken bit is all acting and I can act\n- the cowboy one, badly, with my whole heart\n\nRules for me: pick a song with a short intro. Long intros are where courage goes to die. Drink the water. Clap for the man who sings the same ballad every single Thursday, because he means it every single time and that's the whole point of karaoke.",
  ],
  ...retired(3),
  [
    "Gratitude: autumn",
    "2025-10-26",
    "Leaves on the bus floor that people brought in on their shoes. Apples from the market that were actually crisp. A cat in Ingrid's photo sitting on a speaker like a little producer.\n\nThe new person at Thursday's meeting stayed for the whole hour and took a second biscuit, which is how you know.\n\nSam reading on the other end of the couch and not needing anything from me.\n\nMom learning the word \"podcast\" and using it in sentences that don't need it.\n\nAnd, fine: the radiator coming on for the first time and clanking like it's apologizing. I forgive you, radiator.",
  ],
  ...retired(1),
  [
    "Things Sam has baked, ranked",
    "2025-11-09",
    "1. Yesterday's loaf. Technically a loaf. Soft in the middle. A triumph.\n2. The banana muffins that were mostly banana. Wet, but kind.\n3. Cornbread that he called \"rustic\" because the bottom was black.\n4. The first loaf, which I refer to as the geological sample. Dense enough to have its own weather.\n5. The cookies he baked at midnight with salt instead of sugar. (Like Devan's new guy. Is this a curse? Is everyone in my life doing this?)\n\nHonorable mention: the cat cake he hasn't made yet but has threatened to make for January.\n\nNote: never tell him the ranking. Just say \"oh, this is a good one\" every time. It's always a good one in the way that matters.",
  ],
  [
    "Green microphone: a defense",
    "2025-11-12",
    "Exhibit A: it was hand-painted by someone who loved it.\nExhibit B: it has survived three apartments, two falls and one attempted return.\nExhibit C: it sounds green. I know that isn't a measurement. Jules agrees it has \"a little hum around 120 Hz,\" which is basically the sound of green.\n\nCounterarguments from Tess: it's an old dynamic mic and it's not as good as the other one. True. Irrelevant.\n\nRuling: the green microphone stays. It may not be used for anything important. It may be used for voice memos, karaoke rehearsals and saying hello to the room before we start.",
  ],
  ...retired(2),
  [
    "Books for after the season",
    "2025-11-15",
    "The Peregrine (bought it, haven't opened it, it looks at me).\nA Field Guide to Getting Lost (Tess recommended, said it's \"good on a bus\").\nSomething with a murder in it that I don't have to solve. A cozy one. A vicar. A village.\nA cookbook I'll read like a novel and never cook from.\nThe Sea Around Us, again, for the third time, because some books are a place you go back to.\n\nRule: no reading anything for work in bed. Bed books are for joy only.",
  ],
  ...retired(1),
  [
    "Window draft, a war diary",
    "2025-12-11",
    "Day 1: Noticed the curtain moving. Assumed ghost. Was draft.\nDay 3: Sam brought weather strip. We applied it with great confidence and no instructions.\nDay 4: Curtain still dancing, slightly less. Progress.\nDay 6: Put a rolled towel on the sill. The towel is now a permanent part of the apartment. I've named it.\nDay 8: Electric company emailed me about drafts. I felt personally attacked.\n\nConclusion: I live with the draft now. It's a roommate. It doesn't pay rent but it keeps the coffee cool.",
  ],
  [
    "Sunday reset",
    "2026-01-11",
    "Laundry. Change the sheets. Water the plant (it doesn't need it but it likes the attention).\nMeal plan: soup Monday, eggs Tuesday before the meeting, Wednesday is leftovers, Thursday eat BEFORE the meeting, Friday is a mystery.\nCall Mom. Ask about Pam's terrier and how it feels about the lemons.\nAnswer three listener emails. Only three. Pick the kind ones.\nTake a walk without headphones. Notice one thing.\n\nThing I noticed: a kid on the bus explaining to his dad that rain is \"just clouds being sad on purpose.\" Write that down. Done.",
  ],
];
notes.push(
  ...moreNotes.flatMap((note, i) =>
    note
      ? [
          item(
            "note_" + (notesData.length + i),
            note[0],
            "Notes",
            note[2],
            "Wren’s notes",
            note[1],
            0,
          ),
        ]
      : [],
  ),
);
export const browserPages: ContentItem[] = [
  item(
    "web_lowtide",
    "lowtidepod.com",
    "Driftwood",
    `LOW TIDE\nIndependent reporting with Wren Castellano and Tess Albright.\n\nSEASON TWO: THE LANTERN GIRL\nEpisodes, in order:\n${canon.episodes.map((e, i) => `${i + 1}. ${e.title} — ${e.date}`).join("\n")}\n\nEpisode 9 was scheduled for February 10. No release is available.\n\nCorrections are part of reporting. Send us what we got wrong.`,
    "Bookmarks",
  ),
  item(
    "web_town",
    "portellery.me.gov/lantern-night",
    "Driftwood",
    "PORT ELLERY · Lantern Night\nLanterns have floated off Wharf Row every Oct 17 since 1902. The cannery once paid for every lantern; today the historical society carries the tradition.\n\nPlease keep children away from the outer jetty. The stones become slippery after dark. Old photographs are held in the town archive.\n\nThis year’s volunteer sign-up opens in September.",
    "Bookmarks",
  ),
  item(
    "web_2009",
    "bangordailynews.com/2009/ellery-teen",
    "Driftwood",
    "BANGOR DAILY NEWS · Oct 19, 2009\nPort Ellery Teen Missing After Lantern Night\n\nCallie Brandt, 16, did not return home after Saturday’s festival. Her bicycle was found at the Wharf Row jetty. Her brother Owen asked anyone who saw her to contact the sheriff.\n\nA search also recovered the body of cannery worker and union organizer Tomás Reyes. Authorities say the incidents are being investigated separately.",
    "History",
    "2009-10-19",
    2,
  ),
  item(
    "web_voss",
    "bangordailynews.com/2010/voss-arrest",
    "Driftwood",
    "Eli Voss has been charged in connection with the disappearance of Callie Brandt. His public defender says the evidence consists of an unconfirmed sighting near Wharf Row and a witness who has since left town.\n\nNo body has been found. Voss denies knowing the girl.\n\nThe Reyes drowning remains classified as accidental.",
    "History",
    "2010-02-04",
    2,
  ),
  item(
    "web_afterword",
    "afterword.com",
    "Driftwood",
    "AFTERWORD\nEveryone deserves a gentle goodbye.\n\nWe help families close digital accounts, preserve memories, and securely remove what should stay private. Our trained executors treat every device with care.\n\nComplimentary grief services are available through selected partners. Your memories are in safe hands.",
    "Bookmarks",
  ),
  item(
    "web_team",
    "afterword.com/team",
    "Driftwood",
    "A team that cares.\n\nDaniel Kessler — Founder and CEO. Building better endings since 2019.\nMarcus Hale — Head of Trust & Safety. An experienced hand when it matters most.\n\nExecutor contractors are independently vetted and work through our secure console.\n\nBehind every device is a person. Behind every person is a story.",
    "Bookmarks",
    "2025-09-01",
    5,
  ),
  item(
    "web_tips",
    "portlandtribune.com/tips",
    "Driftwood",
    "PORTLAND TRIBUNE · Share a tip\n\nHave documents or information in the public interest? Our newsroom reviews submissions confidentially.\n\nDescribe what you know. Include source material when possible. A claim is a starting point; documentation helps us verify it.\n\nThis cached form supports a document handoff.",
    "Bookmarks",
  ),
  item(
    "web_hearth",
    "hearthhome.com/support",
    "Driftwood",
    "HEARTH HOME · Support\nDesktop unlocks are recorded with the name of the computer that issued the request. Keypad unlocks show the code holder. “Manual” indicates the physical thumb turn.\n\nActivity records remain available after a device is offline. A saved still is not the same as a motion clip.\n\nChange passwords if you believe someone else has access to your computer.",
    "History",
  ),
  item(
    "web_meddrop",
    "meddrop.health",
    "Driftwood",
    "MEDDROP · Better rest, delivered\n\nReview your orders, delivery history, and consultation record. Asynchronous consultations may not include a live appointment.\n\nIf an order was placed without your consent, contact support. Keep the parcel label and order number.\n\nFor immediate health concerns, contact a qualified clinician.",
    "History",
  ),
  item(
    "web_forum",
    "tidewatchers.net/callie-thread",
    "Driftwood",
    "TIDEWATCHERS · Did she run?\n\nshorebird: You can’t say nobody saw anything. Somebody found the bike.\noldmariner: That’s the point. They found what they were supposed to find.\npierkid: My grandmother says Callie drew lanterns on everything. School books. Napkins. Her hand.\nquietwater: Maybe she ran. Maybe that means she’s alive. Can we not make her a ghost before we know?",
    "History",
    "2025-10-28",
    2,
  ),
  item(
    "web_meetings",
    "recoverypdx.org/meetings",
    "Driftwood",
    "PORTLAND RECOVERY MEETINGS\nTuesday and Thursday, 7 PM. Community room, east entrance. Coffee available. All are welcome.\n\nYou do not have to speak. You do not have to explain your absence. You can come back.\n\nAccessibility: step-free entrance on the south side. Please leave the hallway clear.",
    "Bookmarks",
  ),
  item(
    "web_professor",
    "wren.space/professor",
    "Driftwood",
    "PROFESSOR · 2011–2023\n\nA small gray tabby with a white chest and absolutely no academic credentials.\n\nHe liked the router, the window, the exact spot on the couch where you were about to sit, and occasionally me.\n\nHe was the best boy. There is not a joke at the end of this one.\n\n— Wren",
    "Bookmarks",
  ),
  item(
    "web_recipe",
    "almostdinner.blog/lemon-chickpeas",
    "Driftwood",
    "CRISPY LEMON CHICKPEAS\n\nDry your chickpeas thoroughly. Toss with olive oil, paprika, salt, and lemon zest. Roast at 400°F until golden, about 25 minutes, shaking the tray halfway through.\n\nMix yogurt with lemon juice and a pinch of salt. Serve with cucumber and herbs.\n\nComment by wren.c: does eating these cold over the sink affect the nutritional profile.",
    "History",
  ),
  item(
    "web_karaoke",
    "moonrabbitpdx.com/events",
    "Driftwood",
    "MOON RABBIT · Karaoke Thursdays\n\nSign-up from 8 PM. Bring a friend. Bring a song. No minimum spend. Soft drinks, tea, and the world’s least glamorous fries are available.\n\nPlease be kind to first-time singers.\n\nStaff pick: the woman who phones her mom during the chorus. You know who you are.",
    "Bookmarks",
  ),
  item(
    "web_sound",
    "roomtone.audio/guide",
    "Driftwood",
    "Recording a quiet room\n\nA room is never completely silent. Record thirty seconds before you begin. Listen for the fridge, traffic, the neighbor’s television, your own chair.\n\nA spectrogram reveals tones you might not notice by ear. Time runs left to right. Frequency runs bottom to top.\n\nPreserve original audio before cleaning it.",
    "History",
  ),
  item(
    "web_union",
    "elleryarchive.org/reyes",
    "Driftwood",
    "Tomás Reyes · Union archive\n\nReyes organized cannery workers around safe hours, fair pay, and a functioning first-aid station. In the 1999 recording he reminds the room that asking to come home with all your fingers is not a radical demand.\n\nHis family requested that recordings remain available for educational use.\n\nHe was remembered for bringing little flashlights for the children during the strike.",
    "History",
    "2025-12-01",
    4,
  ),
  item(
    "web_panel",
    "nwaudiogathering.org/schedule",
    "Driftwood",
    "NORTHWEST AUDIO GATHERING · Saturday schedule\n\n10:00 Keynote: Radio That Listens Back (Main Hall)\n11:30 Workshop: Field Recording in the Rain\n1:00 Lunch (sandwiches)\n2:15 Panel: Small Shows, Big Archives. Independent research podcasting with Wren Castellano (Low Tide), produced with Tess Albright; Dee Aranda (Paper Route); and Kofi Mensah (The Long Way Home). Room C.\n3:30 Listening session: student work\n5:00 Closing remarks and raffle (prize: a really nice cable)",
    "History",
    "2025-09-29",
  ),
  item(
    "web_bread",
    "seriouslybread.com/no-knead-loaf",
    "Driftwood",
    "THE NO-KNEAD LOAF (for people who are scared of bread)\n\n3 cups flour, 1½ tsp salt, ¼ tsp yeast, 1½ cups warm water. Stir. Cover. Leave it alone for 18 hours. That's it. That's the secret: leaving it alone.\n\nShape gently. Bake in a hot covered pot at 450°F for 30 minutes, then uncovered for 15.\n\nComments (212)\nsam_bakes_badly: what if you leave it for 30 hours\nseriouslybread: please don't\nwren.c: sending this to my neighbor, who needs it, with love",
    "History",
    "2025-11-08",
  ),
  item(
    "web_guesthouse",
    "northcoastguesthouse.com/rooms",
    "Driftwood",
    "NORTH COAST GUESTHOUSE\nThree rooms, one garden, five minutes to the sea wall.\n\nThe Garden Room: ground floor, step-free, quiet. Queen bed and a window seat.\nThe Harbor Room: ground floor, twin beds, view of the street and a slice of sea.\nThe Attic: up two flights, for the brave and the young at heart.\n\nBreakfast is served at the big table at eight. We are happy to recommend a bench out of the wind.\nNo deposit until you confirm. Spring weekdays are usually available.",
    "Bookmarks",
    "2026-01-25",
  ),
  item(
    "web_catrescue",
    "pdxcatrescue.org/adopt",
    "Driftwood",
    "PDX CAT RESCUE · Meet our adults\n\nBiscuit (9): gray tabby, white chest. Prefers quiet homes and warm electronics. Will supervise your work.\nMarigold (4): orange, opinions about breakfast.\nOld Tom (12): has seen everything and is unimpressed by all of it. Loves laps.\n\nAdopting an older cat is a gift for both of you. Visiting hours Saturday and Sunday, 11–3. You don't have to decide today.",
    "History",
    "2026-01-21",
  ),
  item(
    "web_transit",
    "trimet.org/alerts",
    "Driftwood",
    "TRIMET SERVICE ALERTS\n\nLine 15: detour on Burnside due to construction. Use temporary stop at 11th Ave.\nLine 77: delays of up to 10 minutes during evening rush.\nMAX Green Line: trains every 15 minutes this weekend.\n\nRiding during the holidays? Plan ahead and allow extra time. Hop cards can be reloaded online or at any participating store.",
    "History",
    "2025-12-02",
  ),
];
export const specialFiles: ContentItem[] = [
  item(
    "priya_scratch",
    "0388_scratch.txt",
    "Recycle Bin",
    "1:47 deletions weren't sync. look at the process list.",
    "Deleted files",
    canon.dates.scratchDeleted,
    1,
    {
      deleted: true,
      meta: {
        "Deleted by": "svc_trustsafety",
        "Original location": "C:\\Afterword_Intake\\0388_scratch.txt",
      },
    },
  ),
  item(
    "listener",
    "READ_ME_LISTENER.txt",
    "My Files",
    canon.texts.readme,
    "Desktop",
    canon.dates.trailCreated,
    7,
  ),
  item(
    "tidepool_volume",
    "tidepool.vol",
    "My Files",
    "A shell-shaped encrypted volume. Wren left the key in four different kinds of memory.",
    "Hidden",
    canon.dates.trailCreated,
    4,
    { hidden: true },
  ),
  item(
    "testimony",
    "callie_testimony.wav",
    "My Files",
    canon.texts.testimony,
    "T:",
    canon.dates.confession,
    7,
    { kind: "audio", duration: 2292, requires: "mounted" },
  ),
  item(
    "hi",
    "hi.mp4",
    "My Files",
    canon.texts.hi,
    "T:",
    canon.dates.trailCreated,
    7,
    { kind: "video", duration: 160, requires: "mounted" },
  ),
  item(
    "dossier",
    "dossier.pdf",
    "My Files",
    "1 — LANTERN NIGHT\nOctober 17, 2009. Callie Brandt was under the Wharf Row pier. She saw Daniel Kessler hold Tomás Reyes under the water. Her bicycle was found the next morning. She was not.\f2 — THE CANNERY\nTomás organized the workers at Kessler Seafood. Safe shifts. A functioning first-aid station. Things a person shouldn’t have to bargain for. The son of the family had a reason to want him quiet.\f3 — ELI\nEli Voss was an answer the town could live with. He died in Hancock County Jail on March 12, 2010. The officer on duty was Marcus Dunleavy. Someone blacked that name out. A newspaper forgot to.\f4 — TWO NAMES\nDunleavy left corrections, worked Kessler Seafood security, and became Marcus Hale at Afterword. Compare the old photograph with the team headshot. Follow the face, not the name.\f5 — AFTERGLOW\nafterglow_svc was installed with the Lossless Player on October 3, 2025. Its endpoint is sync.afterglow-cdn.net:443. The same endpoint as their executor console. They call it an intake agent. It was on my laptop months before I was an intake.\f6 — WHAT I NEED\nOwen needs to reopen Reyes. He needs to hear his sister. Attach the recording to the email in Drafts. They cancelled its schedule at 1:47, but they never check Drafts. Not properly. That folder is the gap.\n\nI can’t promise you they’ll listen. I can only ask you to give her the chance.\n— W",
    "T:",
    canon.dates.trailCreated,
    7,
    { kind: "pdf", requires: "mounted" },
  ),
  item(
    "outro",
    "lowtide_outro.wav",
    "Waveline",
    "00:00 [A music-box melody. The tide comes in.]\n00:20 [A faint high hiss beneath the last phrase.]\n00:32 [The melody resolves.]\n00:40 [Room tone.]",
    "Assets",
    "2026-02-03",
    2,
    { kind: "audio", duration: 40 },
  ),
  item(
    "union_tape",
    "tomas_union_1999.wav",
    "Waveline",
    "REYES: Before we vote, I want to say one thing. Nobody here is asking to get rich. We are asking to go home. To have enough left in us to talk to our children. To be able to close a hand around a cup without pain.\nREYES: They keep saying this town is a family. A family doesn’t ask you to lose a finger to prove you belong.\n[Applause. A child drops a small flashlight.]\nREYES: That one’s yours, mija. Everybody gets a light.",
    "Research",
    "1999-05-06",
    4,
    { kind: "audio", duration: 60 },
  ),
];
export const documents: ContentItem[] = [
  // The content cut keeps these statements; the numbering is the bank's.
  ...[1, 2, 3, 4].map((i) =>
    item(
      "bank_" + i,
      `Bank statement ${i + 1}.pdf`,
      "My Files",
      `WREN CASTELLANO · PERSONAL CHECKING\nStatement ${i + 1} · ${["July", "August", "September", "October", "November", "December"][i]} 2025\n\nRent: $1,460.00\nUtilities: $${76 + i * 3}.00\nGroceries: $${241 + i * 7}.43\nLow Tide hosting: $24.00\nCommunity room donation: $20.00\n\nNo overdraft charges. Paperless statements enabled.\nWren’s annotation: boring is a financial goal.`,
      "Financial",
      `2025-${String(7 + i).padStart(2, "0")}-28`,
      1,
      { kind: "pdf" },
    ),
  ),
  item(
    "reyes_obit",
    "reyes_obituary.pdf",
    "My Files",
    "Tomás Reyes is remembered by his family, his coworkers at Kessler Seafood, and the children who followed him around the picket line because he always had a spare flashlight.\n\nA service will be held at the community hall. His family requests donations to the workers’ emergency fund instead of flowers.\n\nHe believed people could be kinder than the systems they worked inside.",
    "LOW TIDE",
    "2009-10-22",
    2,
    { kind: "pdf" },
  ),
  item(
    "festival_map",
    "festival_map.png",
    "My Files",
    "PORT ELLERY · WHARF ROW\nBandstand west of the cannery. Lantern launch at the inner pier. Bicycle racks at the old bait shop. Jetty beyond the marked public path.\n\nWren’s annotation: distance from bandstand to jetty, about four minutes walking. Under-pier access only at low tide.",
    "LOW TIDE",
    "2025-08-19",
    2,
    { kind: "image", scene: "jetty" },
  ),
  item(
    "lossless",
    "LosslessPlayer_setup.exe",
    "My Files",
    "LOSSLESS PLAYER INSTALLER\nPublisher: Unknown\nDownloaded Oct 3, 2025, 10:22 PM\nInstall log: elevated service requested at 10:31 PM. Service name: afterglow_svc.\n\nAfterword prevents execution of programs recovered from source devices. The installation record can be read safely.",
    "Downloads",
    canon.dates.lanternEmail,
    3,
  ),
];
// Unsent mail Wren left in Drafts. Ordinary life, so the folder reads like
// anyone's half-finished outbox.
export const drafts: ContentItem[] = [
  item(
    "draft_jules",
    "ep 4 stems + invoice",
    "Postbox",
    'To: Jules Chen\nSubject: ep 4 stems + invoice\n\nJules!! the ep 4 stems are perfect, you fixed the fridge hum with what I can only describe as witchcraft. one tiny thing: can you label them like a person and not like a cryptic crossword? I spent ten minutes on "AMB_final_FINAL_b2".\n\ninvoice whenever. please put "witchcraft" as a line item, I want to see what the accountant does\n\n(also do you still have my XLR adapter or did it',
    "Drafts",
    "2025-12-03T16:40:00",
  ),
  item(
    "draft_mom_trip",
    "the sea, in spring",
    "Postbox",
    "To: Mom\nSubject: the sea, in spring\n\nMom,\n\nOkay. Hear me out. When this season is finished I want to take you to the coast. Not a work trip. No microphone, no notes app, no me pretending I'm \"just checking one thing.\" A bench out of the wind, chowder in a paper cup, and you telling me the gulls are rude.\n\nI'm looking at April. You can say no, but you have to say no to my face, and you've never once managed that.",
    "Drafts",
    "2026-01-24T21:05:00",
  ),
  item(
    "draft_meeting",
    "coffee rota",
    "Postbox",
    "To: Thursday group\nSubject: coffee rota\n\nHi all, quick one. I'm happy to take coffee duty for February since I keep \"forgetting\" and drinking everyone else's. I'll bring the good decaf and the bad biscuits, as is tradition.\n\nIf anyone wants to swap a week, reply here and not in the group chat, which has become 90% photos of Marjorie's dog. (No complaints about the dog.)",
    "Drafts",
    "2026-01-29T19:52:00",
  ),
];

// Ordinary mail rules, so the Rules page looks like anyone's settings.
export const mailRules: ContentItem[] = [
  item(
    "rule_tess",
    "Mail rule · Flag Tess",
    "Postbox",
    "Rule: Flag messages from Tess Albright\nEnabled: Yes\nCreated Jul 23, 2025 · 11:05 AM\nCreated from WREN-MBP.\nNotify on matching mail. Sound: Chime.",
    "Rules",
    "2025-07-23T11:05:00",
  ),
  item(
    "rule_newsletters",
    "Mail rule · Newsletters",
    "Postbox",
    'Rule: Mark messages from Roost Coffee and The Room Tone as read\nEnabled: No\nCreated Aug 7, 2025 · 2:41 PM\nCreated from WREN-MBP.\nDisabled Aug 9, 2025: "turns out I do read them"',
    "Rules",
    "2025-08-07T14:41:00",
  ),
];
