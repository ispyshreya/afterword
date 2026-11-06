import { canon } from "./canon";
import { item } from "./library";
import { ContentItem } from "./types";
const reports: string[][] = [
  [
    "WREN: Before we talk about the girl, I want you to hear the town. [A harbor bell. Gulls. A truck reversing.] This is Port Ellery, Maine, on a perfectly ordinary morning. The water looks silver. Somebody is opening a shop. Somebody is late for work. A place does not stop being ordinary because something terrible happened there. People still need milk. People still wave across the street.",
    "WREN: Every October 17, since 1902, lanterns have been floated from Wharf Row. Not the outer jetty, as one early account says. The inner pier, where the water is calmer. We are going to be precise about small things this season because the big story has been told so many times that the small things have started to disappear. A lantern. A bicycle. Which part of the pier a person meant.",
    "ARCHIVE: On the night of October 17, 2009, sixteen-year-old Callie Brandt attended the festival. She did not come home. Her bicycle was found near the Wharf Row jetty the following morning. No confirmed sighting after the festival has ever been entered in the public record. Her brother asked people to keep looking. People did, at first. Then the weather changed. Then the story changed.",
    "WREN: You can read those sentences and feel as though you know the shape of what happened. A girl goes out. A girl disappears. A bicycle remains. But the shape is not an explanation. Where was the bicycle exactly? Who moved it before the photograph? Who first said the girl had been alone? We asked for the original incident notes. We received a summary. Those are different things.",
    "RESIDENT: I was putting away tables. That is what I remember. We had those awful folding tables that catch your finger. Everybody asks whether I saw her, and I did not. But I remember the tables, and I remember my wife saying we would be late. WREN: Ordinary memories can tell us what the night was like without making the person remembering into a witness they never claimed to be.",
    "WREN: Another person did not go home that night. Tomás Reyes, a cannery worker and union organizer, was recovered from the water. His death was classified as accidental drowning. The missing-person investigation and the drowning were handled separately. Separate folders, separate summaries, separate questions. We are not going to pretend we already know whether that separation was justified. We are going to ask who decided it was.",
    "WREN: The public appeal used a school photograph. Brown hair. A face that is still deciding how to look at a camera. In the uncropped scan there is a notebook on the desk. Someone has drawn a lantern in the margin. That notebook has arithmetic in it, and spelling corrections, and a doodle made by a child who did not know that strangers would someday examine it for meaning.",
    "WREN: We contacted the Brandt family before making this episode. Owen Brandt declined a recorded interview. His reply was brief. He asked us to leave his sister alone. We will keep that request in mind even as we keep asking questions. There is a difference between remembering a person and owning their story. I do not think a microphone grants us the second one.",
  ],
  [
    "WREN: The morning after the festival, the lanterns were mostly gone. A few had caught under the pilings. A photograph in the archive shows two volunteers using a long pole to free them. In the corner of that photograph you can see the beginning of the path toward the outer jetty. It is not the dramatic photograph people put in articles. It is the photograph that tells you where things were.",
    "WREN: We brought a printed map to three people who attended that night. Each drew the lantern launch in roughly the same place. Each drew the bicycle in a different one. A person remembering sixteen years later is not a faulty machine. They are a person. What concerns us is that one of those memories became the official location without a note explaining why. Certainty appears in the record before the evidence for certainty does.",
    "VOLUNTEER: We were told to stay off the jetty. The rocks were wet. You could still go underneath from the shore if the tide was out. Kids did, even when they were told not to. WREN: The town’s festival notice confirms the warning about the outer stones. The public appeal for Callie does not say whether anyone searched under the pier before the tide returned. We could not find a search map for that first night.",
    "WREN: The bicycle was identified by the family. That matters. It means this is not a case built around the wrong bike. But a bicycle can tell you where a bicycle ended up. It cannot tell you whether its owner walked away, got into a car, or stayed hidden nearby. Those possibilities were treated very differently in the interviews we were allowed to read. We will come back to that difference.",
    "ARCHIVE READER: Search volunteers are thanked for their work. Members of the public are asked not to conduct independent searches around the cannery premises. WREN: That sentence was published two days after the disappearance. The cannery belonged to Kessler Seafood, the largest employer in town. A request to respect private property is not, by itself, evidence of a crime. It is a boundary. We want to know what happened on either side of it.",
    "WREN: I asked a former worker what the cannery meant to Port Ellery. He said it meant the rent. Not an abstract symbol of a family’s influence. The actual rent, due next week. If you want to understand why somebody might hesitate before telling a story about a powerful family, start there. Start with what happens if the next shift disappears from the board.",
    "WREN: Callie’s brother was twenty when she disappeared. He was asked to identify objects, answer questions, and wait by a phone. He is now a deputy sheriff. We have not decided what that means. Becoming part of an institution that failed your family could mean you trust it. It could mean you want to change it. It could mean nothing a stranger can responsibly infer. We will not fill that silence for him.",
    "WREN: The first version of a story has an advantage. Every later fact arrives inside its outline. A bicycle by the water becomes proof of a particular kind of ending. A request to leave a family alone becomes a reason not to look. Next time, we meet the man whose name gave Port Ellery a different outline: Eli Voss. Until then, look at the photograph in the episode notes. Look past the lanterns.",
  ],
  [
    "WREN: Nobody saw anything. It is the sentence we heard most often. Sometimes it meant exactly that. A person had been looking elsewhere. Sometimes it meant nobody had made a statement. Sometimes it meant there was a statement but the person telling me could not get a copy. Those are three different facts, and using the same words for all three makes a place seem quieter than it was.",
    "WREN: Our public-records requests came back with missing pages. Not blank pages. Missing page numbers. A sequence would run fourteen, fifteen, eighteen. We asked whether the omitted pages had been withheld or lost. We were told the file was complete as released. That is a very careful answer to a different question. We have included the request and response in the episode notes so you can judge it yourself.",
    "WREN: One witness remembered a man near the bait shop. Another remembered an argument. Neither could identify the people involved. Later summaries condensed those accounts into a suspicious man by the jetty. Then that phrase acquired a name. If you read only the final summary, you never see the uncertainty being removed. You arrive after it has already happened and assume it was never there.",
    "RESIDENT: People say you should have spoken up. It is easy to say that when you are leaving on Sunday. WREN: We have changed this speaker’s voice to blips and withheld identifying details at their request. The words are theirs. We are not asking you to accept the statement as proof of anything except that someone felt there could be a cost to being heard. That feeling deserves to be reported accurately too.",
    "WREN: The town archive has a newsletter about the union dispute at Kessler Seafood. It is filed under business history, not the festival. A public meeting about working hours happened earlier that autumn. Tomás Reyes spoke. There were photographs. We will spend a whole episode with him later in the season. For now, notice how easily information can become invisible when it is stored in a different folder.",
    "WREN: Callie was described as quiet, then troubled, then possibly a runaway. I asked for the source of the second description. I received a copy of an article that cited an unnamed source. The article was then cited in a police summary. A statement went around a circle and came back wearing an official hat. We could not locate a school record supporting it. Her school notebooks look like school notebooks.",
    "WREN: There is a temptation in reporting to treat contradictions as evidence that somebody is lying. Sometimes they are. Sometimes two people have remembered two true parts of a bad night. We keep a column for what we know, another for what we think, and another for what we cannot yet explain. The third column is getting long. I would rather have a long third column than a short story that is wrong.",
    "WREN: A listener asked me this week what it would mean if Callie survived. Not where she went, or why she did not call, but what it would mean to her now to hear strangers say her name. I did not have a good answer. I still do not. We are going to leave that question in the episode instead of editing it out. It belongs here, before we decide we know the ending.",
  ],
  [
    "WREN: Eli Voss did seasonal work. He moved between towns. In the first article naming him, the word drifter appears before anything about the evidence. By the third article, it has become a description of his character. We looked for his own words. There are not many in the file. I did not know the girl. I was not at the jetty. Can I speak to my lawyer. Ordinary sentences that did not become headlines.",
    "WREN: The charge connected him to Callie’s disappearance. The public narrative connected him to everything strange that happened around Port Ellery. Those were not the same claim. Reyes’s drowning was still classified as accidental. But if you read the articles in order, you can watch the two stories begin to share a shadow. A stranger had arrived in town. Something terrible had happened. The grammar did the rest.",
    "PUBLIC DEFENDER’S STATEMENT: The identification is unconfirmed. Our client denies the allegation. We ask the public not to substitute rumor for evidence. WREN: That statement appeared near the bottom of an article describing the town’s relief. Relief is a powerful reason to stop asking questions. It does not make an answer true. We could find no physical evidence linking Voss to Callie in the material released to us.",
    "WREN: The man who remembered seeing somebody near the bait shop had left town by the time of the arrest. We could not locate a follow-up interview. The summary referred to his account as corroborated. We asked what corroborated it. The response pointed us back to the summary. This is not an entertaining problem. It is a person’s life being passed between documents that refer to each other.",
    "WREN: Voss was held at Hancock County Jail. On March 12, 2010, he was found dead in his cell. The death was described as suicide. We are keeping the account of his death brief. You do not need graphic details to understand what matters: he was in the care of an institution, and that institution gave an explanation. We want to know how that explanation was checked. His family wanted to know too.",
    "WREN: The jail log we received has the on-duty officer’s name blacked out. Dates remain. Cell-check times remain. A name is missing. A redaction can have a legitimate reason. We asked for the reason, the exemption, and a review. We have included every reply. Do not mistake the existence of a black rectangle for an answer. It marks the place where an answer should be.",
    "WREN: Someone who knew Eli sent us a photograph of him holding a fish he was clearly not pleased to be holding. He looks cold and amused and very young. I keep that photograph open while I read the reports. It is harder to let a label do the thinking when there is a person looking back. He was not born as the suspect in somebody else’s story. He had mornings before this one.",
    "WREN: This is where the file seems to end. A girl missing. A man in the water. A suspect dead in a cell. A town told it could put away the tables and go home. We are not home yet. In the second half of the season we follow the records outside the folders where they were kept. Some of them went north. Some of them stayed in plain sight. Thank you for listening. This is Low Tide.",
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
    { kind: "audio", duration: i < 4 ? 300 : 210 },
  ),
);
const memoTexts = [
  [
    "2025-06-04",
    "A note for future me",
    "WREN: If this sounds like I am recording in a cupboard, it is because I am recording in a cupboard. The neighbor is learning the trumpet. I support art in principle. In practice I would like art to learn a second note.\nWREN: Season Two. A girl. A bicycle. I need to ask whether I am doing this because it matters or because I want the next thing to be bigger than the last thing. Both, probably. Need to be honest about the both.",
  ],
  [
    "2025-07-11",
    "The mug problem",
    "WREN: Tess has stolen the green mug. She says it is borrowed, but it has acquired a permanent position by her window and I think that constitutes adverse possession.\nWREN: Note: look up whether mugs can be adversely possessed before saying that on the show.\nWREN: Also note: buy her a mug. She works too hard and she makes me eat actual food. A mug seems cheaper than the value of that service.",
  ],
  [
    "2025-08-21",
    "After the archive",
    "WREN: It was the homework that got me. Not the missing-person appeal. The homework. She had crossed out an answer and written another one underneath, and I kept thinking there was a whole afternoon where the important thing was whether the arithmetic was right.\nWREN: I do not want to make her into a symbol. I want to leave the homework in. Not publish it. Just remember it is there.",
  ],
  [
    "2025-09-08",
    "Before release",
    "WREN: The trailer is scheduled. I have checked the spelling of every name so many times the letters no longer look like letters. Tess says it is ready. Jules says the mix is ready. The part of my brain that does not believe anything is ready has not replied to the email.\nWREN: I am going to a meeting. The episode can be an episode without me watching its progress bar all night.",
  ],
  [
    "2025-10-05",
    "Room tone",
    "WREN: Lena asked what I do when I am not working. I made the mistake of answering honestly and there was a silence. A very professional silence. I would have left it in an interview.\nWREN: So I went for a walk with no recorder. It turns out the city keeps making sounds even if I do not capture them. Remarkable. Could save a lot of storage.",
  ],
  [
    "2025-11-10",
    "Permission",
    "WREN: A person told me something yesterday. I am not recording the thing here. I am recording that I have to be better about asking what happens to her after I have my story.\nWREN: She can stop any time. That cannot just be the nice sentence I say before I turn the recorder on. It has to stay true after I know how good the tape is.",
  ],
  [
    "2025-12-01",
    "Professor’s bowl",
    "WREN: Moved the bowl from the cupboard to the shelf. Not a grand act of healing. Needed room for a pan. Still cried about it, which made the pan feel like an antagonist.\nWREN: He was the best boy. I wish I could say that without it sounding like something you say about every cat. Maybe that is fine. Maybe every cat gets to be the best boy to someone.",
  ],
  [
    "2025-12-30",
    "The parcel",
    "WREN: I don’t keep anything in the house. Not even NyQuil. You know that.\nOKAFOR: I know. Have you contacted the pharmacy?\nWREN: I have the order number. They say it was from my account. I am looking at the box and I feel ridiculous for being frightened of a box.\nOKAFOR: You are not ridiculous. Write it down. Keep the packaging. Let someone stay with you tonight.",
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
export const voiceMemos: ContentItem[] = memoTexts.map(
  ([date, title, body], i) =>
    item(
      "memo_" + i,
      `memo_${date}.m4a — ${title}`,
      "Waveline",
      body,
      "Voice memos",
      date,
      0,
      { kind: "audio", duration: 75 + (i % 3) * 20 },
    ),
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
