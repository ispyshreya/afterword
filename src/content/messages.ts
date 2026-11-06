import { item } from "./library";
import { ContentItem } from "./types";
type Exchange = [string, string, string, string];
const conversations: Record<string, Exchange[]> = {
  Tess: [
    [
      "I brought the spare cable. The good one, not the one that smells like the bus.",
      "That cable has seen things. We should credit it as a producer.",
      "Please just let it retire. I am outside.",
      "Door’s open. Coffee’s on. My professional standards are somewhere in the middle.",
    ],
    [
      "Do we have a title for the trailer?",
      "The current title is a distressed noise I made into my sleeve.",
      "That will not fit on the artwork.",
      "Low Tide, Season Two. Simple. Legible. Less honest about the sleeve.",
    ],
    [
      "You cut the silence after her answer.",
      "It was eleven seconds. I thought the file had stopped.",
      "She was deciding whether to tell you the next thing. Leave it.",
      "You are right. Putting it back. Thank you for hearing that.",
    ],
    [
      "Can I borrow your green mug? The wide one.",
      "Borrow is an interesting word for a mug that has lived at your house for a month.",
      "I am giving it a stable home.",
      "Fine. Send proof of life occasionally. It likes a window.",
    ],
    [
      "The archive sent a photograph of the jetty.",
      "Put it in the research album with the original location data.",
      "Already done. You have trained me too well.",
      "Not possible. I still called the last mix FINAL_final and you let me live.",
    ],
    [
      "I don’t like the way that sponsor asks for approval.",
      "Then we do not take their money.",
      "We need the money.",
      "We need to be able to say what we found more. We will work it out.",
    ],
    [
      "Are you actually at the grocery store?",
      "Physically yes. Emotionally I am staring at a wall of identical rice.",
      "Buy rice. Buy something green. Come home.",
      "A plan with achievable milestones. You should manage projects.",
    ],
    [
      "Your mother called me to check if you are eating.",
      "A coordinated campaign. I respect her strategy.",
      "I said yes. Do not make me a liar.",
      "I have soup. Please tell the coalition I have soup.",
    ],
    [
      "I need a day without talking about this season.",
      "Done. No recording. No notes. What do you want to do?",
      "Move the chair and watch something stupid.",
      "I can be profoundly stupid. This is within my qualifications.",
    ],
    [
      "Jules is worried his first mix is bad.",
      "His first mix is better than my fifth was. Did you tell him that?",
      "Yes, but he thinks I’m being nice.",
      "Send him my fifth. Humility is a service we can provide.",
    ],
    [
      "I found another lantern drawing in the scan.",
      "Save the full page, not just the drawing.",
      "I did. Maths on the back. Mostly wrong maths.",
      "Good. She had homework. People keep forgetting that part.",
    ],
    [
      "You can stop recording whenever you want.",
      "I know. I just forget I’m allowed to need time.",
      "I can wait. The show can wait.",
      "Thank you. Can we leave the recorder in the bag tonight?",
    ],
    [
      "Two years. I am so proud of you.",
      "I’m proud of me too. That still feels strange to write.",
      "Write it again.",
      "I’m proud of me. Also I want the least dignified cake available.",
    ],
  ],
  Devan: [
    [
      "There is a bowl of soup with your name on it at the restaurant.",
      "My legal name or the nickname I have asked you to stop using?",
      "The legal one. I am capable of growth.",
      "Leave it with the host. I am twenty minutes away. Thank you.",
    ],
    [
      "You left your scarf here.",
      "Keep it until the weather gets colder. It is an argument with the concept of fabric.",
      "It is a very long scarf.",
      "It contains all the confidence I do not have about winter.",
    ],
    [
      "Did the kitchen photo come out?",
      "You look like you are fighting the grill and winning.",
      "That is the entire job description.",
      "Can I put it in the photo album? No podcast reason. Just like it.",
    ],
    [
      "I can’t come Thursday. We are short two people.",
      "Okay. Tell me before I put shoes on next time?",
      "You are right. I should have said earlier.",
      "Thank you. We can do lunch another day. Sleep first.",
    ],
    [
      "Do you want the bread recipe?",
      "I want the bread without the intervening chemistry.",
      "It is flour, water, salt, time.",
      "Time is the ingredient I keep failing to purchase.",
    ],
    [
      "You are working at dinner again.",
      "I know. I am sorry. Phone going away.",
      "I am not asking you to stop caring. Just to sit here with me.",
      "I can do that. Thank you for saying it instead of letting it become a fight.",
    ],
    [
      "I miss when you talked about things that were not the show.",
      "So do I. I don’t know when I got this narrow.",
      "Maybe a little space would help.",
      "Maybe it would. I want to say something kinder than maybe but I don’t know what is true yet.",
    ],
    [
      "Can I get the pan back sometime?",
      "Yes. Sam can leave it with the host if that is easier.",
      "That would be easier. Thank you.",
      "I washed it. I hope you are sleeping. I mean that normally, not as a question you have to answer.",
    ],
    [
      "Your mug is in the same bag as the pan.",
      "The green one? Tess has legal custody of that now.",
      "The blue one with the chip.",
      "Mine. Thank you. Please take care of your hand at work.",
    ],
    [
      "I listened to the trailer. It is good.",
      "Thank you. You do not have to listen just to be nice.",
      "I am not. It is good.",
      "That means a lot. I do not know how to make this part less awkward.",
    ],
    [
      "A listener came into the restaurant and recognized my voice.",
      "I can remove the old restaurant segment if it bothers you.",
      "No. It was fine. Just strange.",
      "Let me know if it stops being fine. I can change it.",
    ],
    [
      "Sam has the rest of your things.",
      "Got the message. Thank you for packing them carefully.",
      "I do not want us to be people who break things on purpose.",
      "Me neither. I hope the next shift is a quieter one.",
    ],
    [
      "I hope your holiday was okay.",
      "It was. There was a deeply suspicious pie. How was the kitchen?",
      "Loud. Lots of butter. Normal.",
      "Normal sounds good. I hope you got a day off afterward.",
    ],
  ],
  Mom: [
    [
      "Pam has given me fourteen lemons.",
      "What is her long game? Is she trying to control the neighborhood tea supply?",
      "She has a tree, sweetheart.",
      "A convenient cover story. Make something nice with them.",
    ],
    [
      "The terrier is back in the garden.",
      "Are we sure it is a terrier this time?",
      "It has the look of a terrier.",
      "Last time it was a cat with ambition. Please send evidence.",
    ],
    [
      "Are you taking a coat to Maine?",
      "Yes. A real coat. This is a very satisfying answer to be able to give you.",
      "And shoes you can walk in?",
      "Shoes and coat. I am practically an outdoor professional.",
    ],
    [
      "I found your old school photograph.",
      "If it contains the fringe we do not speak of, destroy it.",
      "You were very pleased with that fringe.",
      "I was a child. Adults should have protected me from geometry.",
    ],
    [
      "You sound tired on the show.",
      "It is the edit. Also possibly my entire face.",
      "You do not need to make a joke.",
      "I am tired. I am eating dinner and going to bed after this.",
    ],
    [
      "What did you have for dinner?",
      "An arrangement of vegetables that mostly required a knife and optimism.",
      "That sounds like a salad.",
      "Yes. I have invented a salad. Please alert the papers.",
    ],
    [
      "Did Tess like the scarf I sent?",
      "She has worn it three days running. You have defeated the local scarf economy.",
      "I am glad. She is good to you.",
      "She is. I do tell her. Probably not enough.",
    ],
    [
      "The library has your podcast on a display.",
      "Mom. Did you ask them to do that?",
      "I may have mentioned it once.",
      "I love you. Please do not start handing out QR codes at the supermarket.",
    ],
    [
      "Can you send that picture of Professor again?",
      "Router Professor or Extremely Disappointed Professor?",
      "The one where he looks important.",
      "That describes both, but I know which one. Sending.",
    ],
    [
      "I am making the potatoes you like.",
      "This is long-distance emotional warfare.",
      "There will be some in the freezer when you visit.",
      "I would like to visit for reasons beyond potatoes, but potatoes help.",
    ],
    [
      "You do not have to come for the holiday.",
      "I know. Thank you for saying it. We will put you on the screen.",
      "Please do not put me on the little screen in the kitchen again.",
      "Big screen. Proper guest. No view of the sink.",
    ],
    [
      "I wrote the day on my calendar. Two years.",
      "I wrote it on a little chip. Mine is portable.",
      "I am proud of you.",
      "I am trying to be proud without making it a performance. Today I am managing it.",
    ],
    [
      "The sea wall bench sounds lovely.",
      "It has no stairs. Nobody will have to be brave about stairs.",
      "I can manage stairs.",
      "I know. You can also manage sitting on a bench where someone already thought of you.",
    ],
    [
      "Can we talk Sunday about something ordinary?",
      "We can talk about anything. The lemon situation is developing.",
      "Excellent. I have questions prepared for the lemon inquiry.",
      "You do not need to interview me, sweetheart. You can just call.",
    ],
  ],
  "Dr. Lena Okafor": [
    [
      "[Voice memo] I am at the door and I don’t want to go in.",
      "[Voice memo transcript] You do not have to say anything when you get inside. A chair is enough.",
      "[Voice memo] I know. I am going in. I wanted someone to know I got this far.",
      "[Voice memo transcript] I know. Call afterward if you want. No report required.",
    ],
    [
      "[Voice memo] I had a good day and now I feel suspicious of the good day.",
      "[Voice memo transcript] You are allowed to have one without paying it back.",
      "[Voice memo] That sounds obvious when you say it.",
      "[Voice memo transcript] Many useful things do. Go eat dinner.",
    ],
    [
      "[Voice memo] I stayed up finishing an edit again.",
      "[Voice memo transcript] What would you tell Jules if he sent you that sentence?",
      "[Voice memo] I resent how effective that question is.",
      "[Voice memo transcript] Then use the answer. Rest is part of the work.",
    ],
    [
      "[Voice memo] I miss Professor. Not an emergency. Just wanted to say it.",
      "[Voice memo transcript] You can miss him on an ordinary Tuesday. You don’t need an anniversary.",
      "[Voice memo] His bowl is still in the cupboard.",
      "[Voice memo transcript] It can stay until you want it somewhere else.",
    ],
    [
      "[Voice memo] I said no to something I wanted because it did not feel right.",
      "[Voice memo transcript] How does it feel now?",
      "[Voice memo] Frustrating. And like I can breathe properly.",
      "[Voice memo transcript] Both can be true. You did the difficult part.",
    ],
    [
      "[Voice memo] I keep turning every feeling into an investigation.",
      "[Voice memo transcript] What if you let the feeling be there before interviewing it?",
      "[Voice memo] It might need a consent form.",
      "[Voice memo transcript] You can make a joke and still answer the question.",
    ],
    [
      "[Voice memo] A friend told me something hard. I am worried about doing right by her.",
      "[Voice memo transcript] Ask what she needs from you. Don’t decide for her.",
      "[Voice memo] Time. I think she needs time.",
      "[Voice memo transcript] Then giving time is doing something. It is not doing nothing.",
    ],
    [
      "[Voice memo] I got the two-year chip. I am trying to let it matter.",
      "[Voice memo transcript] It matters because you kept showing up, not because the metal says so.",
      "[Voice memo] It is very good metal, though.",
      "[Voice memo transcript] Then take a photograph. Call your mother. Let people be proud with you.",
    ],
  ],
  Sam: [
    [
      "I have your mail. One important envelope, three unimportant envelopes.",
      "On what evidence have you ranked the envelopes?",
      "The important one says IMPORTANT.",
      "A robust methodology. Leave them on the table. Thank you.",
    ],
    [
      "The plant is alive.",
      "I knew it could do it with the support of a qualified adult.",
      "I watered it once.",
      "Do not minimize your role in this survival story.",
    ],
    [
      "There is a package downstairs. Not heavy.",
      "Can you take it up? I am still at the studio.",
      "Already did. I am asking for a biscuit in payment.",
      "Approved. The good ones are behind the oats, where responsible people would never look.",
    ],
    [
      "Moon Rabbit tonight?",
      "My opening argument is that I have work.",
      "My rebuttal is that you always have work.",
      "Devastating. I will be there at eight.",
    ],
    [
      "I found a gray cat outside and thought of Professor.",
      "Was it glaring at you like you were late with a report?",
      "Exactly.",
      "A professional colleague. Please give it my respects.",
    ],
    [
      "The landlord is replacing the bulb in the hall.",
      "Does this mean I can stop using my phone as a lighthouse?",
      "We are entering a golden age of not falling over.",
      "I will try to use my new powers responsibly.",
    ],
    [
      "Your smoke alarm is doing the tiny beep.",
      "I bought batteries. They are on the shelf next to the thing I keep forgetting to fix.",
      "That does not narrow it down.",
      "Fair. Kitchen. Top left. Thank you for saving me from my administrative systems.",
    ],
    [
      "Do you need company or do you need nobody to need you?",
      "Company, I think. Quiet company.",
      "I can read on the other end of the couch.",
      "That would be really good. No need to entertain me.",
    ],
    [
      "Devan left a bag at the restaurant for you.",
      "I know. I will get it tomorrow. Is it awkward for you?",
      "No. You are both allowed to be a little sad without appointing a side.",
      "Thank you. That is a generous amount of normal.",
    ],
    [
      "I brought bread. It is technically a loaf this time.",
      "A strong improvement on the previous geological sample.",
      "You said you liked that one.",
      "I liked your commitment. My jaw had separate feedback.",
    ],
    [
      "Is your window leaking again?",
      "No water. Just a draft. The curtain is doing a small dance.",
      "I can bring weather strip when I come over.",
      "Yes please. I will provide tea and a deeply unhelpful running commentary.",
    ],
    [
      "We are putting you on a cake.",
      "Please do not put a human face on a cake. It never goes well.",
      "Cat face?",
      "Cat face. Anatomical accuracy optional. Two years, zero dignity.",
    ],
    [
      "I have a spare hour if you need groceries brought up.",
      "I have groceries. I might need someone to make me turn the laptop off.",
      "I can be irritating on command.",
      "A friend with a specialized skill set. Come by after seven?",
    ],
  ],
  "low tide crew": [
    [
      "JULES: Is the file named final_mix2 the final mix?",
      "WREN: Philosophically, no. Practically, also no.",
      "TESS: Use the version with the date. We have a naming rule.",
      "WREN: A rule created to contain a specific threat. Me.",
    ],
    [
      "JULES: The refrigerator is in the room tone again.",
      "WREN: It wants a production credit.",
      "TESS: Turn it off, then write TURN IT BACK ON on the door.",
      "WREN: Last time the milk became a learning experience. I remember.",
    ],
    [
      "TESS: Press copy is due at five.",
      "WREN: How many words?",
      "JULES: Fifty. You have sent two hundred and eleven.",
      "WREN: Some of those words were emotional support words.",
    ],
    [
      "JULES: I made a version with less music under the interview.",
      "WREN: Good. Let the voice be the interesting part.",
      "TESS: Listen at a low volume too. Most people are on buses.",
      "JULES: Listening on terrible headphones in honor of the audience.",
    ],
    [
      "WREN: Somebody remind me to eat before the call.",
      "TESS: Eat before the call.",
      "JULES: Eat before the call.",
      "WREN: A community of skilled communicators. Thank you.",
    ],
    [
      "TESS: No new sponsor without a script-independence clause.",
      "JULES: Is that a normal clause?",
      "WREN: It is normal if we insist on it.",
      "TESS: Correct. We do not sell the conclusion in advance.",
    ],
    [
      "JULES: The archive captions list two different locations.",
      "WREN: Mark both, don’t guess. We will check the full photograph.",
      "TESS: Full-resolution original is in the research album.",
      "JULES: Found it. Keeping the uncertainty note until we verify.",
    ],
    [
      "WREN: I want the opening to sound less like a haunted-house advertisement.",
      "JULES: Taking out the low drone.",
      "TESS: Taking out the adjective haunting.",
      "WREN: We are healing.",
    ],
    [
      "JULES: Do we caption the long silence?",
      "TESS: Only if there is a sound someone needs context for.",
      "WREN: A pause is a pause. Not every pause is ominous.",
      "JULES: Noted. Leaving the person room.",
    ],
    [
      "WREN: Nobody work on Sunday.",
      "TESS: Including you.",
      "JULES: Especially you?",
      "WREN: I regret creating a workplace where people hold me to my statements.",
    ],
    [
      "JULES: Invoice attached with the real hours this time.",
      "TESS: Approved. Thank you.",
      "WREN: We are celebrating a successful invoice with actual dinner.",
      "JULES: A confusing but welcome management philosophy.",
    ],
    [
      "TESS: Backups checked. Original recorder files remain offline.",
      "JULES: Edited copies are dated and checksummed.",
      "WREN: Look at us being professionals. Nobody mention the green microphone.",
      "JULES: I already put a little green square on the inventory sheet.",
    ],
  ],
};
const counts: Record<string, number> = {
  Tess: 78,
  Devan: 65,
  Mom: 70,
  "Dr. Lena Okafor": 48,
  Sam: 65,
  "low tide crew": 72,
};
export const messages: ContentItem[] = Object.entries(conversations).flatMap(
  ([contact, scenes]) => {
    const total = counts[contact];
    return Array.from({ length: total }, (_, i) => {
      const scene = Math.floor(i / 6) % scenes.length,
        part = i % 6,
        exchange = scenes[scene];
      const date = new Date("2025-06-05T12:00:00");
      date.setDate(date.getDate() + scene * 17 + Math.floor(part / 2));
      if (exchange.join(" ").match(/Two years|two years|two-year chip/i))
        date.setTime(
          new Date("2026-01-19T12:00:00").getTime() +
            Math.floor(part / 2) * 86400000,
        );
      const core =
        part < 4
          ? exchange[part]
          : part === 4
            ? contact === "Dr. Lena Okafor"
              ? "[Voice memo delivery] Recording listened to. Thank you for making time."
              : contact === "low tide crew"
                ? "TESS: Saved this conversation with the production notes. See you at the studio."
                : `WREN: Putting ${["the kettle on", "the phone down for dinner", "the laptop away", "my shoes on", "the recorder in its bag"][scene % 5]}. Talk later.`
            : contact === "Dr. Lena Okafor"
              ? "[Voice memo transcript] You can call again. No need to wait until something is wrong."
              : contact === "low tide crew"
                ? "JULES: Received. Project copy saved locally. I am signing off for the evening."
                : `${contact === "Mom" ? "MOM" : contact.toUpperCase()}: ${["Sounds good. Take care of yourself.", "See you soon. No rush.", "Thank you. I mean that.", "Okay. I will be around if you need anything.", "Good. We can finish this conversation another day."][scene % 5]}`;
      const sender =
        core.includes(":") || core.startsWith("[")
          ? ""
          : (part % 2 === 0) !== (contact === "Tess" && scene === 11)
            ? contact.toUpperCase() + ": "
            : "WREN: ";
      return item(
        "message_" + contact.replace(/\W/g, "") + "_" + i,
        contact + " · " + date.toISOString().slice(0, 10),
        "Relay",
        sender + core,
        contact,
        date.toISOString().slice(0, 10) +
          `T${String(12 + part).padStart(2, "0")}:14:00`,
        0,
        { meta: { "Sent via": "Phone" } },
      );
    });
  },
);
messages.push(
  item(
    "spam_0",
    "unknown number",
    "Relay",
    "Your parcel is awaiting address verification. Reply to confirm.",
    "unknown number",
    "2025-09-03",
  ),
  item(
    "spam_1",
    "unknown number",
    "Relay",
    "Final reminder: address verification required.",
    "unknown number",
    "2025-09-04",
  ),
);
