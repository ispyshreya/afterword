import { retired } from "./retired";
import { canon } from "./canon";
import { item } from "./library";
import { ContentItem } from "./types";
const reports: string[][] = [
  [
    "WREN: Before the girl, hear the town. [A harbor bell. Gulls. A truck reversing.] Port Ellery, Maine. An ordinary morning. Something terrible happened here, and people still need milk.",
    "WREN: Every October 17 since 1902, lanterns go out from Wharf Row. Not the outer jetty, as one early account says. The inner pier, where the water is calmer. We will be precise about small things. A lantern. A bicycle. Which part of the pier.",
    "ARCHIVE: On October 17, 2009, sixteen-year-old Callie Brandt attended the festival. She did not come home. Her bicycle was found near the Wharf Row jetty the next morning. No confirmed sighting was ever entered in the public record. Her brother asked people to keep looking. Then the story changed.",
    "WREN: Where was the bicycle exactly? Who moved it before the photograph? Who first said she was alone? We asked for the original incident notes. We got a summary. Not the same thing.",
    "RESIDENT: I was putting away tables. Those folding ones that catch your finger. I didn’t see her. WREN: A memory of the night. Not a witness statement.",
    "WREN: Someone else did not go home that night. Tomás Reyes, cannery worker and union organizer, was recovered from the water. Classified as accidental drowning. Filed separately from Callie. Who decided that?",
    "WREN: The appeal used a school photograph. Brown hair. The uncropped scan shows a notebook on the desk, a lantern drawn in its margin. A child’s doodle. Never meant to be evidence.",
    "WREN: Owen Brandt declined an interview. He asked us to leave his sister alone. We will keep asking, and keep his request in mind. Remembering a person is not owning her story.",
  ],
  [
    "WREN: The morning after, a few lanterns were caught under the pilings. An archive photo shows two volunteers freeing them with a pole. In its corner, the path toward the outer jetty begins. That photo shows where things were.",
    "WREN: We gave a map to three people who were there. All three put the lantern launch in the same place. Each put the bicycle somewhere different. One of those memories became the official location. No note says why.",
    "VOLUNTEER: We were told to stay off the jetty. Wet rocks. But at low tide you could get underneath from the shore. Kids did. WREN: Nothing says anyone searched under the pier before the tide came back. We found no search map for that first night.",
    "WREN: The family identified the bicycle. It was hers. But a bicycle only tells you where a bicycle ended up. Not whether she walked away, got into a car, or stayed hidden nearby.",
    "ARCHIVE READER: The public is asked not to conduct independent searches around the cannery premises. WREN: Published two days after she vanished. The cannery belonged to Kessler Seafood, the biggest employer in town. A boundary is not a crime. We want to know what happened on both sides of it.",
    "WREN: A former worker told me what the cannery meant. The rent. Due next week. That is why people hesitate.",
    "WREN: Callie’s brother was twenty. He identified objects and waited by a phone. Now he is a deputy sheriff. We will not guess what that means for him.",
    "WREN: The first version of a story gets to shape every fact after it. Next time, the man whose name gave Port Ellery a new one: Eli Voss. Until then, look at the photograph in the episode notes. Look past the lanterns.",
  ],
  [
    "WREN: Nobody saw anything. We heard it most. Sometimes nobody was looking. Sometimes nobody gave a statement. Sometimes there was one, and nobody could get a copy. Three facts. One sentence.",
    "WREN: Our records requests came back with page numbers missing. Fourteen, fifteen, eighteen. Withheld or lost? We were told the file was complete as released. That answers a different question. The letters are in the episode notes.",
    "WREN: One witness saw a man near the bait shop. Another heard an argument. Later summaries made that a suspicious man by the jetty. Then the phrase got a name. The final summary hides the doubt it removed.",
    "RESIDENT: People say you should have spoken up. Easy to say when you’re leaving on Sunday. WREN: This voice is blips at their request. The words are theirs. Being heard felt like it could cost them.",
    "WREN: A newsletter about the union dispute at Kessler Seafood is filed under business history, not the festival. That autumn, Tomás Reyes spoke at a public meeting about working hours. He gets his own episode later. For now, notice what a different folder can hide.",
    "WREN: Callie was called quiet. Then troubled. Then a possible runaway. The source: an article quoting an unnamed source, later cited by a police summary. The rumor came back wearing an official hat. No school record supports it.",
    "WREN: We keep three columns. What we know. What we think. What we can’t explain yet. The third is getting long. Better that than a short, wrong story.",
    "WREN: A listener asked what it would mean to Callie, if she survived, to hear strangers say her name now. I don’t have an answer. We are leaving the question in.",
  ],
  [
    "WREN: Eli Voss did seasonal work, town to town. The first article calls him a drifter before it mentions evidence. His own words are few. I did not know the girl. I was not at the jetty. Can I speak to my lawyer.",
    "WREN: He was charged over Callie. Rumor blamed him for everything else in Port Ellery. Reyes’s drowning stayed classified as accidental. Read the articles in order and the stories share a shadow. A stranger arrives. Something terrible happens. The grammar does the rest.",
    "PUBLIC DEFENDER’S STATEMENT: The identification is unconfirmed. Our client denies the allegation. WREN: That ran under a story about the town’s relief. Relief is not proof. We found no physical evidence linking Voss to Callie.",
    "WREN: The bait shop witness left town before the arrest. No follow-up interview. The summary calls his account corroborated. By what? The reply cited the summary.",
    "WREN: Voss was held at Hancock County Jail. On March 12, 2010, he was found dead in his cell. Called suicide. He was in an institution’s care. We want to know who checked its explanation. So did his family.",
    "WREN: The jail log we received has the on-duty officer’s name blacked out. Dates and cell-check times remain. We asked why. A black rectangle is not an answer. It marks where one should be.",
    "WREN: A friend sent a photo of Eli holding a fish he clearly resents. Cold, amused, young. I keep it open while I read. A label is harder to believe with a person looking back.",
    "WREN: Here the file seems to end. A girl missing. A man in the water. A suspect dead in a cell. A town told to go home. We are not home yet. Some records went north. Some stayed in plain sight. This is Low Tide.",
  ],
  [
    "WREN: Eli is the title of this episode because the other words have had enough turns. Drifter. Suspect. Troubled man. We asked people who knew him what he was like when nobody was making a statement. One person said he was terrible at cards because he laughed whenever he got a good hand. Another said he sent postcards without writing the weather on them. He thought the picture already did that job.",
    "WREN: The small details cannot prove innocence. They can remind us what the failure to prove guilt costs. Eli did not get a trial. The explanation for his death arrived before the unanswered questions about his arrest were resolved. His family’s letters ask for copies of records in the language of people afraid that being angry will make the institution stop replying. Please. Thank you. If it would not be too much trouble.",
    "WREN: We traced one piece of evidence from the first report to the last. The same uncertain sighting appears in three documents. Each time its uncertainty is shorter. By the end the witness is not a person trying to remember. He is a sentence that fits. We have placed the versions side by side. Read them slowly. The changes are small enough to miss and large enough to alter a life.",
    "WREN: A friend told us Eli had planned to leave Maine for a winter job. There was a bus timetable in his belongings. The timetable was described as evidence that he intended to flee. Seasonal workers travel for seasonal work. A fact does not arrive with its meaning attached. Somebody chooses the meaning. We could not find a note showing that anyone called the winter employer.",
    "WREN: We requested the unredacted jail roster again. No answer by publication. We also requested copies of local coverage from the weeks around his death. Newspapers print photographs as well as names. Archives are not tidy enough for a single account to control every copy. That is sometimes the only hopeful thing I can say about a filing system.",
    "WREN: If you knew Eli, we would like to hear from you. You do not need a theory. You do not need to make your memory useful. You can tell us about the cards, or the postcards, or the ordinary days. A person deserves to be remembered for something other than the explanation an institution found convenient. This is Low Tide. I am Wren Castellano.",
  ],
  [
    "WREN: Rumor is an efficient machine. It accepts a question and returns a fact without making you do the work in between. We have heard that Callie stole money, that she met a man, that she fell, that she left, that everyone knows what happened. We asked everyone how they knew. Most roads led back to another person saying everyone knows.",
    "WREN: The school archive contains no disciplinary record matching the stories. It does contain homework. A little uneven handwriting, a drawing in the margin, an arithmetic answer corrected by a teacher. We are not making the notebook a sacred object. We are asking what would happen if we treated the ordinary record of a child’s life with the same seriousness as the rumor about her last night at home.",
    "TESS: Can we take out the line about the bicycle meaning she meant to come back? WREN: Why? TESS: Because it might not mean that. Because you can leave a thing behind without deciding anything about the rest of your life. WREN: We took the line out. That is what editing is supposed to do. Not make a story smoother. Make it less sure where it has no right to be sure.",
    "WREN: One theory in the listener forum says she ran. People argue about whether that is a hopeful theory or a cruel one. It can be both. Running does not mean nothing happened. Staying away does not mean a person stopped caring about the people at home. We are not going to use survival as a way to make the night harmless.",
    "WREN: Power does not always sound like a threat. Sometimes it sounds like a reminder about a job, or a bed in a care home, or a favor somebody once did for your family. We have documents about financial relationships in Port Ellery. We are still checking them. We will not publish a person’s private medical details to make the point more dramatic.",
    "WREN: Here is what we know. The bicycle was hers. The town’s certainty exceeded the evidence. People who asked questions had reasons to worry about what the asking would cost. Here is what we do not know. Everything else. We are leaving those words in. Thank you for allowing a story to remain unfinished while we do the work.",
  ],
  [
    "WREN: North is a direction, not a theory. There are roads out of Port Ellery, shelters along those roads, bridges beyond them. A person can cross a bridge before deciding what to call the rest of her life. We are not going to identify anyone who has not agreed to be identified in this episode. I want that said at the beginning, where it cannot be mistaken for an omission.",
    "WREN: We spoke to people who worked with young people in 2009. Their records are private. Their memories are imperfect. One person explained something that should have been obvious to me: a child who is afraid of being found may not describe danger in terms an adult expects. They may ask about a bus. They may ask if a bed costs money. They may say nothing at all.",
    "WREN: The distance between a runaway and a person escaping danger can be one question somebody did not ask. It can also be a question somebody asked too loudly. We do not have a neat map of a journey to show you. We have a set of possible routes and a reason to stop treating the border as the edge of the story.",
    "WREN: Owen Brandt has not agreed to speak on the record. His sister’s absence is not an object that becomes public property because the years pass. We have questions about people who paid for things his family needed. We also understand that a family needing help is not a crime. The person arranging the conditions is the person whose decisions need explaining.",
    "WREN: Tess asked whether a person who survived would owe anyone an account of it. I said no, too quickly. Then she asked what our show was doing. We let the recorder run while we worked through that. You will not hear all of it. Some conversations need to make the people in them safer before they make an episode better.",
    "WREN: If this season has made you expect a revelation at the end of every hour, I need to disappoint you for a moment. A human being is not a mechanism for delivering a twist. There is something we are still asking permission to tell. We will tell it carefully or we will not tell it. Until then, this is Low Tide. Thank you for listening.",
  ],
  [
    "WREN: The first thing I want you to hear Tomás Reyes say is not about his death. It is about a hand around a cup. [Tape noise.] REYES: We are asking to go home. To have enough left in us to talk to our children. To close a hand around a cup without pain. WREN: That recording is from a union meeting in 1999. His family gave permission for us to use it.",
    "WREN: At Kessler Seafood, Reyes organized around hours, injuries, and a first-aid station that did not always have what it needed. A worker showed us an old payslip. Another brought photographs from a picket line. There are children in those photographs holding little flashlights. Reyes brought the lights. Someone remembered that before they remembered a single slogan.",
    "WREN: Daniel Kessler was vice president of the family company from 2008 to 2012. His face appeared on a cannery billboard. The business describes those years as a period of generational change. The workers we spoke to remembered changes to shifts, supervision, and how complaints were handled. Both descriptions can fit the same years while telling very different stories about who those years were for.",
    "WREN: Reyes was recovered from the water after Lantern Night. His death was classified as accidental. We asked what evidence excluded another person’s involvement. The summary cites the condition of the jetty and alcohol. We could not find a witness account of the fall itself. An explanation can be plausible without having been proved. Plausibility is the beginning of an investigation, not its end.",
    "WREN: There are two absent people at the center of this season. One is treated as a mystery. The other was treated as an unfortunate event. The filing decisions separated them. The calendar puts them on the same night, in the same small part of town. We have found a person who can speak to that distance. We are making arrangements for her words to be heard safely.",
    "WREN: Episode 9 will be called The Lantern. If I have done this properly, it will not be my voice you remember. It will be somebody who has spent a long time deciding whether she is allowed to have one. Do not mistake the quiet between episodes for nothing happening. Sometimes quiet is work. Sometimes it is someone taking a breath. This is Low Tide. Thank you for listening.",
  ],
];
const opening =
  "[Low Tide theme. Room tone. A microphone clicks.]\nWREN: This is Low Tide. I’m Wren Castellano. This season includes discussion of a missing child, drowning, and a death in custody. There are no graphic descriptions. The transcript is available if you would rather read.\n\n";
const closing =
  "\n\n[Long pause. Theme returns.]\nWREN: Reporting and writing by Wren Castellano. Produced by Tess Albright. Audio assistance by Jules Chen. Source documents, corrections, and accessibility transcripts are in the episode archive. Thank you to the people who let us ask, and to the people who told us when to stop. This is Low Tide. Thanks for listening.";
export const episodes: ContentItem[] = reports.map((parts, i) =>
  item(
    "episode" + (i + 1),
    `ep${String(i + 1).padStart(2, "0")}.wav — ${canon.episodes[i].title}`,
    "Waveline",
    opening + parts.join("\n\n") + closing,
    "Season 2",
    canon.episodes[i].date,
    i < 4 ? 2 : i < 7 ? 4 : 5,
    { kind: "audio", duration: i < 4 ? 180 : 210 },
  ),
);
const memoTexts: ([date: string, title: string, body: string] | null)[] = [
  ...retired(6),
  [
    "2025-12-01",
    "Professor’s bowl",
    "WREN: Moved the bowl from the cupboard to the shelf. Not a grand act of healing. Needed room for a pan. Still cried about it, which made the pan feel like an antagonist.\nWREN: He was the best boy. I wish I could say that without it sounding like something you say about every cat. Maybe that is fine. Maybe every cat gets to be the best boy to someone.",
  ],
  [
    "2026-01-19",
    "Two years",
    "WREN: Two years. I made a whole photograph of the chip like the chip did the hard part. I did the hard part. I am practicing saying that.\nWREN: Mom cried. I made a joke, then I stopped making a joke and told her I was proud too. That was harder.\nWREN: Tess brought soup. Sam brought a cake cat that looked like it had been assembled from second-hand triangles. Best cake I have ever had.",
  ],
  [
    "2026-02-06",
    "Day 749",
    "WREN: Rough week. Didn’t drink. Proud of me.\nWREN: That is the whole entry. I do not need to turn it into a speech.\nWREN: If this season gets finished, I am taking Mom to the sea. A bench out of the wind. No microphone. I have put it in the calendar so it counts as something I am allowed to do.\n[The recorder clicks off.]",
  ],
];
// A retired memo (retired.ts) keeps its number and its length.
export const voiceMemos: ContentItem[] = memoTexts.flatMap((memo, i) =>
  memo
    ? [
        item(
          "memo_" + i,
          `memo_${memo[0]}.m4a — ${memo[1]}`,
          "Waveline",
          memo[2],
          "Voice memos",
          memo[0],
          0,
          { kind: "audio", duration: 75 + (i % 3) * 20 },
        ),
      ]
    : [],
);
export const scripts: ContentItem[] = episodes.map((e, i) => ({
  ...e,
  id: "script" + (i + 1),
  app: "My Files",
  kind: "pdf",
  title: `ep${String(i + 1).padStart(2, "0")}_script.pdf`,
  folder: "LOW TIDE",
  body:
    `LOW TIDE · S2 E${i + 1}\n${canon.episodes[i].title}\nScript and accessibility transcript\n\n` +
    e.body,
}));
