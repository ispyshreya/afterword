/**
 * Relay texting history, written as bursts of real conversation.
 *
 * Each burst is [start, lines]. The start is a wall-clock "YYYY-MM-DD HH:MM".
 * Each line begins with a speaker code: W is Wren; any other letter is a
 * person in the thread (see `relaySpeakers`). An optional leading "+N" sets
 * the minutes since the previous line; without it the reply gap is a short,
 * natural pause derived from the line itself.
 *
 * Ordinary life only. Evidence messages live in evidence.ts and are unchanged.
 */
export type Burst = [start: string, lines: string[]];

export const relaySpeakers: Record<string, Record<string, string>> = {
  Tess: { T: "TESS" },
  Devan: { D: "DEVAN" },
  Mom: { M: "MOM" },
  "Dr. Lena Okafor": { L: "LENA" },
  Sam: { S: "SAM" },
  "low tide crew": { T: "TESS", J: "JULES" },
};

const tess: Burst[] = [
  [
    "2025-06-05 08:12",
    [
      "T I brought the spare cable. The good one, not the one that smells like the bus.",
      "W that cable has seen things. we should credit it as a producer",
      "T Please let it retire. I'm outside.",
      "W door's open. coffee's on. my professional standards are somewhere in the middle",
    ],
  ],
  [
    "2025-06-11 13:40",
    [
      "W do you have the long xlr or did it go home with you again",
      "+6 T It's in my bag. It's always in my bag. That's why it still works.",
      "W rude but fair",
    ],
  ],
  [
    "2025-06-22 22:47",
    [
      "T Do we have a title for the trailer?",
      "W current title is a distressed noise i made into my sleeve",
      "T That won't fit on the artwork.",
      "W Low Tide, Season Two. simple. legible. less honest about the sleeve",
      'W wait. "Season 2" with the number?? numbers look more confident',
      "T Number. Go to bed.",
      "W going",
      "+51 W i lied but i'm in bed now. typing from bed. that counts",
    ],
  ],
  [
    "2025-06-27 18:05",
    [
      "T Are you at Sam's yet?",
      "W on the bus. it smells like the cable",
      "T Then you're nearly home.",
    ],
  ],
  [
    "2025-07-03 10:22",
    [
      "T Jules is worried his first full mix is bad.",
      "W his first mix is better than my fifth was. did you tell him that",
      "T Yes, but he thinks I'm being nice.",
      "W send him my fifth. humility is a service we can provide",
      '+14 T Sent. He replied "oh no" and then "oh no I see".',
      "W growth",
    ],
  ],
  [
    "2025-07-08 23:31",
    [
      "T You cut the silence after her answer.",
      "W it was eleven seconds?? i thought the file had stopped",
      "T She was deciding whether to tell you the next thing. Leave it.",
      "W you're right. putting it back. thank you for hearing that",
    ],
  ],
  [
    "2025-07-10 06:48",
    [
      "W at the airport. the coffee here costs $7 and tastes like a parking garage",
      "T Text me when you land. Tell your mom I said hi.",
      "+297 W landed. it's 104 degrees. the air feels like a hair dryer with opinions",
      "T Drink water. Wear the hat.",
      "W mom has already put a hat on me. hats are coming at me from several directions",
    ],
  ],
  [
    "2025-07-14 21:15",
    [
      "W home. the apartment smells like nothing, which is how i know i've been gone",
      "T Welcome back. Studio Wednesday?",
      "W wednesday. bring the green mug back",
      "+3 T Absolutely not.",
    ],
  ],
  [
    "2025-07-26 16:02",
    [
      "T Can I borrow your green mug? The wide one.",
      'W "borrow" is an interesting word for a mug that has lived at your house for a month',
      "T I'm giving it a stable home.",
      "W fine. send proof of life occasionally. it likes a window",
      "+128 T [Photo: the green mug on a windowsill, full of pens]",
      "W oh it looks so happy. i'm happy for it. i'm sad for me",
    ],
  ],
  [
    "2025-08-04 11:50",
    [
      "W the historical society wrote back. tuesday the 19th. they said bring a pencil like it's the SATs",
      "T Bring two pencils.",
      "W you're very calm about my exam",
      "T One of us has to be.",
    ],
  ],
  [
    "2025-08-12 15:30",
    [
      "T The archive sent the invoice for the photocopies.",
      "W put it in the receipts folder with the date first in the name",
      "T Already done. You've trained me too well.",
      "W not possible. i still called the last mix FINAL_final and you let me live",
    ],
  ],
  [
    "2025-08-15 05:55",
    [
      "W boarding. two flights and a rental car to get somewhere that's basically one long coastline",
      "T Text me from each airport.",
      "+370 W airport one. bagel acquired",
      "+210 W airport two. bagel regretted",
      "+40 W rental car. it's tiny. it's red. i love it",
      "T Please drive like the car is not tiny.",
    ],
  ],
  [
    "2025-08-17 20:40",
    [
      "W the motel has a painting of a lighthouse over the bed and another lighthouse in the bathroom. it's a lot of lighthouse",
      "T How was today?",
      "W long. everyone's polite in the way that means please leave. ate chowder in the car",
      "T Call me if you want to talk it through. Or don't, and sleep.",
      "W sleep. call tomorrow",
    ],
  ],
  [
    "2025-08-19 14:10",
    [
      "W done. archive was good. the volunteer turned every page like it was surgery",
      "W flying home tonight. haircut at 9:30 tomorrow, which past me booked out of spite",
      "T Sleep on the plane. I'll bring breakfast Thursday.",
    ],
  ],
  [
    "2025-08-29 12:20",
    [
      "T I don't like the way that sponsor asks for approval.",
      "W then we don't take their money",
      "T We need the money.",
      "W we need to be able to say what we found more. we'll work it out",
      "W i can eat more lentils. i'm a lentil person now",
      "T You are not a lentil person.",
      "W i'm lentil-adjacent",
    ],
  ],
  [
    "2025-09-06 09:31",
    [
      "W do you think shoe repair guy remembers me. that's four visits this year",
      "+9 T He remembers everyone. He just doesn't let it show. That's professionalism.",
    ],
  ],
  [
    "2025-09-09 06:02",
    [
      "W it's live. ep 1 is live. i've refreshed the feed 11 times",
      "T Stop refreshing. It's beautiful. I'm proud of us.",
      "W proud of us. ok. making toast like a normal person",
      "+40 W 12 times",
    ],
  ],
  [
    "2025-09-15 18:44",
    [
      "T Are you actually at the grocery store?",
      "W physically yes. emotionally i'm staring at a wall of identical rice",
      "T Buy rice. Buy something green. Come home.",
      "W a plan with achievable milestones. you should manage projects",
      "T I do manage projects.",
      "W oh right",
    ],
  ],
  [
    "2025-09-18 21:02",
    [
      "T [Photo: a green armchair in somebody's garage]",
      "T Photographic proof, as promised. Zero mushrooms.",
      "W i'm just looking at it. it's looking back",
      "T It's vintage.",
      "W it's something",
    ],
  ],
  [
    "2025-09-20 12:35",
    [
      "W sam and i are downstairs with the straps. the chair does not want to go in the elevator",
      "T It wants the stairs. It's old-fashioned.",
      "+33 W chair is in. sam has pulled something in his soul. we're getting tacos",
    ],
  ],
  [
    "2025-09-23 07:15",
    [
      "T Ep 2 is up. Did you sleep?",
      "W define sleep",
      "T Lying down with the phone in another room.",
      "W then no, but i lay down near the concept",
    ],
  ],
  [
    "2025-10-02 17:20",
    [
      "T Your mother called me to check if you're eating.",
      "W a coordinated campaign. i respect her strategy",
      "T I said yes. Don't make me a liar.",
      "W i have soup. please tell the coalition i have soup",
      "T What kind of soup.",
      "W ...the idea of soup. i have the can. i'll open it. watch me",
      "+12 W [Photo: a small pan of tomato soup] proof",
    ],
  ],
  [
    "2025-10-07 21:30",
    [
      "W the ep 3 comments are already doing math about tides. i love them and i'm scared of them",
      "T Don't read the comments after nine.",
      "W what if i read them at 8:59",
      "T Then stop at nine.",
    ],
  ],
  [
    "2025-10-12 10:05",
    [
      "W farmers market? i want apples and to look at a dog",
      "T Yes to apples. Dogs are not guaranteed.",
      "W dogs are always guaranteed at the farmers market. it's in the charter",
    ],
  ],
  [
    "2025-10-19 19:48",
    [
      "T I need a day without talking about work.",
      "W done. no recording. no notes. what do you want to do?",
      "T Move the chair and watch something stupid.",
      "W i can be profoundly stupid. this is within my qualifications",
      "W the baking show or the one with the island",
      "T The island. People yelling about coconuts.",
    ],
  ],
  [
    "2025-10-21 08:40",
    [
      "T Pickups at 2. I need you for twenty minutes, not two hours.",
      "W twenty minutes. i'll set a timer. i'll set two timers",
    ],
  ],
  [
    "2025-10-29 23:14",
    [
      "W random 11pm thought: a mailbag episode. listeners ask us normal questions. like what's your favorite sandwich",
      "T Send me what you mean tomorrow. It's late.",
      "W it's 11:16, that's practically the afternoon",
      "T Goodnight, Wren.",
      "+2 W (it's a reuben)",
    ],
  ],
  [
    "2025-11-03 12:05",
    [
      "T Outside. With bowls.",
      "W you brought bowls. you brought BOWLS. i'm going to cry",
      "T Open the door first.",
    ],
  ],
  [
    "2025-11-04 22:58",
    [
      "W ep 5 is the one i'm most nervous about and the downloads are already weirdly high",
      "T People want to hear it. That's not a bad thing.",
      "W ok. ok. going to sleep. (going to lie down near the concept)",
    ],
  ],
  [
    "2025-11-14 16:30",
    [
      "W unrelated to work: do you want my winter boots. they're too small and i refuse to admit it in a store",
      "T What size?",
      "W 8 but emotionally a 9",
      "T I'm a 9. Bring them.",
    ],
  ],
  [
    "2025-11-22 14:12",
    [
      "T The newspaper scans came through. One page is upside down.",
      "W save it upside down. it's a mood",
      "T I did. There's a pie recipe on the back. Mostly wrong measurements.",
      "W good. somebody was hungry on deadline. archives are mostly lunch",
    ],
  ],
  [
    "2025-11-26 19:10",
    [
      "T Pie update: it is structurally a pie.",
      "W i'm so proud of it. does it have a top",
      "T It has a sort of lid.",
      "W a lidded pie. like a treasure chest",
      'T Sam says he\'s bringing "a bread situation". His words.',
    ],
  ],
  [
    "2025-11-27 22:40",
    [
      "W thank you for today. the lid pie was great actually",
      "T It was fine. You were great. Your mom loved the tour of your kitchen.",
      'W she said the radiator looks "tired". she\'s not wrong',
    ],
  ],
  [
    "2025-12-02 09:15",
    [
      "T Car's in the shop. Bus to the studio. I'll be late and cheerful.",
      "W late and cheerful is my brand, you can't have it",
      "T I'm borrowing it. Like the mug.",
    ],
  ],
  [
    "2025-12-09 22:26",
    [
      "W you can take tomorrow off. i mean it",
      "T I know. I just forget I'm allowed to be tired.",
      "W i can wait. the edit can wait",
      "T Thank you. Can we leave the edit until Thursday?",
      "W it's saved. session's closed. headphones are in the drawer",
    ],
  ],
  [
    "2025-12-16 06:58",
    [
      "W last one of the year. ep 8 is up",
      "T It's careful. That's the right way to do it.",
      "W i'm going to sleep for 4 days",
      "T You have the potluck tomorrow.",
      "W i'm going to sleep for 3 days and then eat lentils",
    ],
  ],
  [
    "2025-12-17 22:55",
    [
      "T You left your scarf at the potluck. The long one.",
      "W of course i did. it has to be returned to me like a lost pet",
    ],
  ],
  [
    "2025-12-24 15:20",
    [
      "W merry almost-christmas. i got you a thing. it's not a mug",
      "T I got you a thing. It's not a microphone.",
      "W we know each other so well it's upsetting",
    ],
  ],
  [
    "2025-12-30 18:05",
    [
      "T On my way. Noodles or the dumpling place?",
      "W dumplings. thank you. i mean it",
      "T I know. Twenty minutes.",
    ],
  ],
  [
    "2026-01-01 00:04",
    [
      "T Happy new year. Proud of you.",
      "W happy new year!! i'm on the couch in socks. honestly the best new year i've had and i mean that",
      "T Socks are underrated.",
    ],
  ],
  [
    "2026-01-09 10:40",
    [
      "T Trailer reads at 11. Two takes, then stop. I mean it.",
      "W two takes. three if the first one is haunted",
      "T Two. Only two.",
    ],
  ],
  [
    "2026-01-14 13:22",
    [
      "W i made a spreadsheet of every coffee i bought this month and i've learned nothing",
      "T What did you hope to learn?",
      "W that i was a different person",
      "T You're the same person. She likes coffee.",
    ],
  ],
  [
    "2026-01-19 08:03",
    [
      "T Two years. I'm so proud of you.",
      "W i'm proud of me too. that still feels strange to write",
      "T Write it again.",
      "W i'm proud of me. also i want the least dignified cake available",
      "T Sam is on it.",
    ],
  ],
  [
    "2026-01-19 21:40",
    [
      "W home. full of soup. the cat cake is in the fridge looking at me",
      "T Good night, two-year Wren.",
    ],
  ],
  [
    "2026-01-23 11:05",
    [
      "T Still free Tuesday for the outline?",
      "W tuesday yes. coffee first, as legally required",
    ],
  ],
  [
    "2026-01-27 09:12",
    [
      "W running 10 min late, the bus took a little tour of its own",
      "T Coffee's here. It's getting cold on your behalf.",
    ],
  ],
  [
    "2026-02-01 19:30",
    [
      "T Are you eating?",
      "W i'm eating. rice and an egg. the egg was a good decision",
      "T Proud of the egg.",
    ],
  ],
  [
    "2026-02-03 17:45",
    [
      "T Trailer checked on the cheap earbuds. It holds up.",
      "W thank you. truly",
    ],
  ],
  [
    "2026-02-05 12:10",
    [
      "W i bought the good oats. this is your official notice that we are a good oats household now",
      "T I'm proud and slightly concerned.",
    ],
  ],
  [
    "2026-02-06 18:20",
    [
      "T Leaving the studio. Did you eat?",
      "W eating. leftover soup. it remains undefeated",
      "T Sleep early. I'll call tomorrow.",
      "W tomorrow. night tess",
    ],
  ],
];

const devan: Burst[] = [
  [
    "2025-06-05 15:10",
    [
      "D there's a bowl of soup with your name on it at the restaurant",
      "W my legal name or the nickname i've asked you to stop using",
      "D the legal one. im capable of growth",
      "W leave it with the host, i'm twenty minutes away. thank you",
    ],
  ],
  [
    "2025-06-14 00:12",
    [
      "D off. feet destroyed. new guy put salt in the sugar bin",
      "W is the new guy alive",
      "D barely. chef made him taste it",
      "W a rite of passage",
      "D dont tell him that he'll get a big head",
    ],
  ],
  [
    "2025-06-22 19:30",
    [
      "D you left your scarf here",
      "W keep it till it gets cold. it's an argument with the concept of fabric",
      "D its a very long scarf",
      "W it contains all the confidence i don't have about winter",
    ],
  ],
  [
    "2025-07-01 23:52",
    [
      "D brought home the end of the brisket",
      "W you are the love of my life",
      "D you said that about the brisket last time",
      "W i'm consistent",
    ],
  ],
  [
    "2025-07-09 16:20",
    [
      "D did the kitchen photo come out",
      "W you look like you're fighting the grill and winning",
      "D thats the whole job description",
      "W can i put it in the photo album? no podcast reason. i just like it",
      "D ok cool",
    ],
  ],
  [
    "2025-07-12 22:15",
    [
      "D hows the heat",
      "W i'm a raisin. my mom asked if you're eating vegetables. i said you're a chef. she said that's not an answer",
      "D tell her i eat parsley professionally",
    ],
  ],
  [
    "2025-07-23 14:05",
    [
      "D cant come thursday. we're short two people",
      "W ok. tell me before i put shoes on next time?",
      "D you're right. should've said earlier",
      "W thank you. lunch another day. sleep first",
    ],
  ],
  [
    "2025-07-30 13:00",
    [
      "W did you really make accounts email me a receipt",
      "D you wrote your email on it. im a man of process",
      "W the bread was burnt",
      "D CHARRED. intentional. its on the menu like that",
    ],
  ],
  [
    "2025-08-12 23:58",
    [
      "D do you want the bread recipe",
      "W i want the bread without the intervening chemistry",
      "D flour water salt time",
      "W time is the ingredient i keep failing to purchase",
    ],
  ],
  [
    "2025-08-16 21:30",
    [
      "D you get there ok",
      "W yes. very foggy. everyone has a boat",
      "D bring me something from a fish place. not a fish",
      "W a souvenir from a fish place that is not a fish. challenge accepted",
    ],
  ],
  [
    "2025-08-25 10:20",
    [
      "D you were working at dinner again last night",
      "W i know. i'm sorry",
      "D im not asking you to stop caring. just to sit there with me",
      "W i can do that. thank you for saying it instead of letting it turn into a fight",
    ],
  ],
  [
    "2025-09-04 23:40",
    [
      "D i miss when you talked about things that weren't the show",
      "W so do i. i don't know when i got this narrow",
      "D maybe a little space would help",
      "W maybe it would. i want to say something kinder than maybe but i don't know what's true yet",
      "+19 D im not mad. im tired. can we talk sunday",
      "W sunday",
    ],
  ],
  [
    "2025-09-08 10:15",
    [
      "W thank you for yesterday. for being honest. sorry it ended up being a breakup on a bench by the river",
      "D it was a good bench",
      "W it was a really good bench",
    ],
  ],
  [
    "2025-09-10 15:45",
    [
      "D listened to the first episode. its good",
      "W thank you. you don't have to listen just to be nice",
      "D im not. its good",
      "W that means a lot. i don't know how to make this part less awkward",
    ],
  ],
  [
    "2025-09-20 16:40",
    [
      "D can i get the pan back sometime",
      "W yes. sam can leave it with the host if that's easier",
      "D thats easier. thanks",
      "W i washed it. i hope you're sleeping. i mean that normally, not as a question you have to answer",
    ],
  ],
  [
    "2025-09-23 23:10",
    [
      "D your mug's in the same bag as the pan",
      "W the green one? tess has legal custody of that now",
      "D the blue one with the chip",
      "W mine. thank you. please take care of your hand at work",
      "D its a burn. its fine. its a kitchen",
    ],
  ],
  [
    "2025-10-14 00:20",
    [
      "D a listener came into the restaurant and recognized my voice",
      "W i can take the old restaurant segment down if it bothers you",
      "D no. it was fine. just strange",
      "W tell me if it stops being fine. i can change it",
      "D she ordered the halibut. good taste at least",
    ],
  ],
  [
    "2025-10-25 13:30",
    [
      "D sam has the rest of your things",
      "W got them. thank you for packing them so carefully",
      "D i dont want us to be people who break things on purpose",
      "W me neither. i hope the next shift is a quieter one",
    ],
  ],
  [
    "2025-11-28 11:05",
    [
      "D hope your thanksgiving was ok",
      "W it was. there was a deeply suspicious pie. how was the kitchen",
      "D loud. lots of butter. normal",
      "W normal sounds good. i hope you get a day off after",
    ],
  ],
  [
    "2025-12-08 17:45",
    [
      "D my sister's in town next week and wants to play your show in the car. is that weird",
      "W not weird. tell her to start at episode 1. tell her i say hi",
      "D will do",
    ],
  ],
];

const mom: Burst[] = [
  [
    "2025-06-05 07:42",
    [
      "M Pam has given me fourteen lemons.",
      "W what is her long game. is she trying to control the neighborhood tea supply",
      "M She has a tree sweetheart.",
      "W a convenient cover story. make something nice with them",
      "+300 M Lemon bars. 2 dozen. I gave 6 back to Pam.",
      "W you're laundering her lemons",
    ],
  ],
  [
    "2025-06-20 07:15",
    [
      "W HAPPY BIRTHDAY MOM. check your porch around 2. it's not a scarf. (it's a scarf)",
      "+64 M You didn't!!",
      "M It's beautiful. I'm wearing it with my robe.",
      "W that's the correct way to wear it",
    ],
  ],
  [
    "2025-06-22 20:30",
    [
      "M The terrier is back in the garden.",
      "W are we sure it's a terrier this time",
      "M It has the look of a terrier.",
      "W last time it was a cat with ambition. please send evidence",
      "+7 M [Photo: a blurry brown shape behind a cactus]",
      "W mom that's a rock",
      "M It moved.",
    ],
  ],
  [
    "2025-07-02 08:10",
    [
      "M Are you still coming the 10th? I bought the good coffee and the sunscreen.",
      "+95 W still coming! landing at 11:40. don't come in, i'll get a cab",
      "M I will be at arrivals.",
      "W ok you'll be at arrivals",
    ],
  ],
  [
    "2025-07-15 08:30",
    [
      "M The house is very quiet. I found one of your socks in the dryer.",
      "W keep it. it's a hostage. now i have to come back",
      "M Good. Come back soon.",
    ],
  ],
  [
    "2025-07-26 18:00",
    [
      "M I found your old school photograph.",
      "W if it contains the fringe we don't speak of, destroy it",
      "M You were very pleased with that fringe.",
      "W i was a child. adults should have protected me from geometry",
    ],
  ],
  [
    "2025-08-11 09:40",
    [
      "M Are you taking a coat to Maine?",
      "W yes. a real coat. this is a very satisfying answer to be able to give you",
      "M And shoes you can walk in?",
      "W shoes and coat. i'm practically an outdoor professional",
      "M Text me when you get there. Not an email. A text.",
    ],
  ],
  [
    "2025-08-16 21:50",
    [
      "W here. it's foggy. there's a lighthouse painting over the bed",
      "M Eat something warm. Then sleep.",
      "W chowder. both. doing both",
    ],
  ],
  [
    "2025-09-07 20:20",
    [
      "W devan and i broke up. it's ok. it was kind. i'm ok",
      "M Oh sweetheart. Do you want to call?",
      "W tomorrow. tonight i'm going to eat toast and look at the ceiling",
      "M Toast and ceiling is allowed. I love you.",
    ],
  ],
  [
    "2025-09-12 19:15",
    [
      "M You sound tired on the show.",
      "W it's the edit. also possibly my entire face",
      "M You don't need to make a joke.",
      "W i'm tired. i'm eating dinner and going to bed after this",
      "M Thank you for telling me.",
    ],
  ],
  [
    "2025-09-17 11:52",
    [
      "M Are we still on for lunch call?",
      'W calling in 5. i have a sandwich, we can eat "together"',
    ],
  ],
  [
    "2025-09-27 08:22",
    [
      "M What did you have for dinner last night?",
      "W an arrangement of vegetables that mostly required a knife and optimism",
      "M That sounds like a salad.",
      "W yes. i've invented a salad. please alert the papers",
    ],
  ],
  [
    "2025-10-03 10:12",
    [
      "M Did Tess like the scarf I sent?",
      "W she's worn it three days running. you've defeated the local scarf economy",
      "M I'm glad. She's good to you.",
      "W she is. i do tell her. probably not enough",
    ],
  ],
  [
    "2025-10-08 19:30",
    [
      "M I emailed you a scan. Don't be sad.",
      "W i'm a little sad. it's a nice sad",
    ],
  ],
  [
    "2025-10-18 11:30",
    [
      "M The library has your podcast on a display.",
      "W mom. did you ask them to do that",
      "M I may have mentioned it once.",
      "W i love you. please do not start handing out QR codes at the supermarket",
      "+90 M What is a QR code",
    ],
  ],
  [
    "2025-10-30 09:00",
    [
      "M Can you send that picture of Professor again?",
      "W router professor or extremely disappointed professor",
      "M The one where he looks important.",
      "W that describes both but i know which one. sending",
      "W [Photo: a gray cat sitting on a router]",
      "M Head of network security.",
    ],
  ],
  [
    "2025-11-13 08:05",
    [
      'M Pam wants to know if you can "do a little episode" about her lemon tree.',
      "W tell pam the lemon tree is not ready to go public",
    ],
  ],
  [
    "2025-11-21 08:15",
    [
      "M I'm making the potatoes you like.",
      "W this is long-distance emotional warfare",
      "M There will be some in the freezer when you visit.",
      "W i'd like to visit for reasons beyond potatoes but potatoes help",
    ],
  ],
  [
    "2025-11-27 13:50",
    [
      "M Calling at 4 your time. Is your hair done.",
      'W my hair is "done" in the sense that it is finished',
      "M Put on the nice sweater.",
      "W the nice sweater is on. sam is wearing an apron that says KISS THE BAKER. nobody is",
    ],
  ],
  [
    "2025-12-12 09:30",
    [
      "M You don't have to come for Christmas.",
      "W i know. thank you for saying it. we'll put you on the screen",
      "M Please don't put me on the little screen in the kitchen again.",
      "W big screen. proper guest. no view of the sink",
    ],
  ],
  [
    "2025-12-25 10:05",
    [
      "M Merry Christmas sweetheart!! Open the small box first.",
      "W MERRY CHRISTMAS. opened the small box. mom. MOM. it's professor's spare tag. you kept it",
      "M You left it here years ago. I thought you'd want it on your keys.",
      "W it's on my keys. i'm crying in a good way",
    ],
  ],
  [
    "2025-12-31 21:00",
    [
      "M Happy New Year from Arizona. I'm going to bed at 10 like a sensible woman.",
      "W happy new year! very sensible. see you in 2026",
    ],
  ],
  [
    "2026-01-07 08:55",
    [
      "M Pam has gotten a dog. It's a real terrier.",
      "W finally. justice for the terrier community",
      "M It barks at my lemons.",
    ],
  ],
  [
    "2026-01-09 18:40",
    [
      "M Can we talk Sunday about something ordinary?",
      "W we can talk about anything. the lemon situation is developing",
      "M Excellent. I have questions prepared for the lemon inquiry.",
      "W you don't need to interview me mom. you can just call",
    ],
  ],
  [
    "2026-01-19 07:30",
    [
      "M I wrote the day on my calendar. Two years.",
      "W i got it on a little chip. mine is portable",
      "M I am proud of you.",
      "W i'm trying to be proud without making it a performance. today i'm managing it",
    ],
  ],
  [
    "2026-01-26 14:20",
    [
      "M The sea wall bench sounds lovely.",
      "W it has no stairs. nobody has to be brave about stairs",
      "M I can manage stairs.",
      "W i know. you can also manage sitting on a bench where someone already thought of you",
    ],
  ],
  [
    "2026-02-02 08:10",
    [
      "M It rained here! 20 minutes. Everyone went outside to look at it.",
      "W that's the most arizona sentence ever written",
    ],
  ],
  [
    "2026-02-05 19:05",
    [
      "M Call Sunday?",
      "W sunday. i'll tell you about the oats",
      "M What about the oats.",
      "W it's a whole thing. sunday",
    ],
  ],
];

const lena: Burst[] = [
  [
    "2025-06-05 18:52",
    [
      "W [Voice memo · 0:14] i'm at the door and i don't want to go in",
      "L [Voice memo · 0:31] You don't have to say anything when you get inside. A chair is enough.",
      "W [Voice memo · 0:09] i know. i'm going in. i wanted someone to know i got this far",
      "L [Voice memo · 0:22] Good. Call afterward if you want. No report required.",
      "+95 W went in. said nothing. drank terrible coffee. good",
    ],
  ],
  [
    "2025-06-22 21:10",
    [
      "W [Voice memo · 0:40] i had a good day and now i feel suspicious of the good day",
      "L [Voice memo · 0:35] You're allowed to have one without paying it back.",
      "W that sounds obvious when you say it",
      "L [Voice memo · 0:12] Many useful things do. Go eat dinner.",
    ],
  ],
  [
    "2025-07-07 23:52",
    [
      "W [Voice memo · 0:18] i stayed up finishing an edit again",
      "+463 L [Voice memo · 0:44] What would you tell Jules if he sent you that sentence?",
      "W i resent how effective that question is",
      "L [Voice memo · 0:16] Then use the answer. Rest is part of the work.",
    ],
  ],
  [
    "2025-07-26 22:30",
    [
      "W [Voice memo · 0:27] i miss professor. not an emergency. just wanted to say it",
      "L [Voice memo · 0:52] You can miss him on an ordinary Tuesday. You don't need an anniversary.",
      "W his bowl is still in the cupboard",
      "L [Voice memo · 0:19] It can stay until you want it somewhere else.",
    ],
  ],
  [
    "2025-08-12 17:40",
    [
      "W [Voice memo · 0:33] i said no to something i wanted because it didn't feel right",
      "L [Voice memo · 0:21] How does it feel now?",
      "W frustrating. and like i can breathe properly",
      "L [Voice memo · 0:38] Both can be true. You did the difficult part.",
    ],
  ],
  [
    "2025-08-18 22:05",
    [
      "W found a meeting out here. church basement, nine people, a man named gus who makes the coffee terrifyingly strong. felt like home",
      "L [Voice memo · 0:29] That's the good thing about rooms like that. They're everywhere. Proud of you for looking.",
    ],
  ],
  [
    "2025-08-29 20:00",
    [
      "W [Voice memo · 0:25] i keep turning every feeling into an investigation",
      "L [Voice memo · 0:40] What if you let the feeling be there before interviewing it?",
      "W it might need a consent form",
      "L [Voice memo · 0:27] You can make a joke and still answer the question.",
    ],
  ],
  [
    "2025-09-08 08:30",
    [
      "W devan and i ended things. kindly. i'm ok. telling you because you said tell people",
      "L [Voice memo · 1:02] Thank you for telling me. Kind endings still hurt. Get to a meeting this week, eat breakfast, and let it be sad without making it a project.",
      "W no project. got it",
    ],
  ],
  [
    "2025-09-15 22:44",
    [
      "W [Voice memo · 0:36] marjorie's dog is at the vet and she keeps saying she's fine. i don't know what to bring her",
      "L [Voice memo · 0:48] Ask what she needs from you. Don't decide for her.",
      "W company. i think she needs company in the waiting room",
      "L [Voice memo · 0:24] Then sitting with her is doing something. It isn't doing nothing.",
    ],
  ],
  [
    "2025-10-27 19:55",
    [
      "W chaired tonight. nobody came late, the urn worked, someone new stayed the whole hour",
      "L [Voice memo · 0:33] That's a good night. The urn working is a small miracle.",
    ],
  ],
  [
    "2025-11-27 09:10",
    [
      "L [Voice memo · 0:41] Happy Thanksgiving. Holidays can be loud. Have an exit plan, have a drink you like in your hand, and call me if you need to.",
      "W exit plan: sam's apron. drink: the fancy ginger thing. thank you lena",
    ],
  ],
  [
    "2025-12-22 21:30",
    [
      "W [Voice memo · 0:52] the season's done. all eight out. i thought i'd feel finished and mostly i feel like i carried a couch up the stairs and someone said you can put it down now",
      "L [Voice memo · 0:37] Put it down, then. Rest before you pick up the next one.",
    ],
  ],
  [
    "2026-01-19 06:58",
    [
      "W [Voice memo · 0:20] i got the two-year chip. i'm trying to let it matter",
      "L [Voice memo · 0:45] It matters because you kept showing up, not because the metal says so.",
      "W it's very good metal though",
      "L [Voice memo · 0:30] Then take a photograph. Call your mother. Let people be proud with you.",
    ],
  ],
  [
    "2026-01-28 18:15",
    [
      "L [Voice memo · 0:22] Checking in. No reason. How's the week?",
      "W busy but ok. tuesday and thursday meetings, both. eating. sleeping most of a night",
      "L [Voice memo · 0:14] Most of a night is a good start.",
    ],
  ],
];

const sam: Burst[] = [
  [
    "2025-06-07 11:20",
    [
      "S i have your mail. one important envelope, three unimportant envelopes",
      "W on what evidence have you ranked the envelopes",
      "S the important one says IMPORTANT",
      "W a robust methodology. leave them on the table. thank you",
    ],
  ],
  [
    "2025-06-22 16:45",
    [
      "S the plant is alive",
      "W i knew it could do it with the support of a qualified adult",
      "S i watered it once",
      "W don't minimize your role in this survival story",
    ],
  ],
  [
    "2025-06-27 17:05",
    [
      "S dinner's at 6:30 not 5:30. i told you the wrong time so you'd be early",
      "W that's manipulation",
      "S its hospitality",
      "W bringing bread",
    ],
  ],
  [
    "2025-07-09 13:10",
    [
      "S package downstairs. not heavy",
      "W can you take it up? still at the studio",
      "S already did. requesting a biscuit in payment",
      "W approved. the good ones are behind the oats where responsible people would never look",
    ],
  ],
  [
    "2025-07-17 19:40",
    [
      "S reminder that the clipboard says your name. 8pm",
      "W my opening argument is that i have work",
      "S my rebuttal is that you always have work and the clipboard doesnt care",
      "W devastating. i'll be there at 8",
      "+190 S you sang the whole thing. even the spoken part",
      "W the spoken part is the most important part",
    ],
  ],
  [
    "2025-07-28 10:00",
    [
      "W happy birthday sam!! card's in your mailbox. it's a dog in a hat",
      "S its the best dog in a hat i have ever received",
    ],
  ],
  [
    "2025-08-14 18:20",
    [
      "W leaving tomorrow at 5am. mail key's in the usual place. no plants need you, the plant is self-sufficient now",
      "S got it. safe flights. bring me a postcard with a lobster on it",
      "W a lobster wearing a hat, if possible",
    ],
  ],
  [
    "2025-08-18 12:35",
    [
      "W [Photo: a postcard of a lobster in a yellow rain hat] found him",
      "S this is the greatest day of my life",
    ],
  ],
  [
    "2025-08-27 21:05",
    [
      "S found a gray cat outside and thought of professor",
      "W was it glaring at you like you were late with a report",
      "S exactly",
      "W a professional colleague. please give it my respects",
    ],
  ],
  [
    "2025-09-10 08:35",
    [
      "S landlord's replacing the bulb in the hall",
      "W does this mean i can stop using my phone as a lighthouse",
      "S we are entering a golden age of not falling over",
      "W i'll try to use my new powers responsibly",
    ],
  ],
  [
    "2025-09-20 11:01",
    [
      'W still good for the chair at 12:30? tess says it "needs two people", which means three',
      "S bringing gloves. and my back brace (joke) (not a joke)",
    ],
  ],
  [
    "2025-09-28 21:30",
    [
      "S do you need company or do you need nobody to need you",
      "W company i think. quiet company",
      "S i can read on the other end of the couch",
      "W that would be really good. no need to entertain me",
    ],
  ],
  [
    "2025-10-12 00:10",
    [
      "S your smoke alarm is doing the tiny beep",
      "W i bought batteries. they're on the shelf next to the thing i keep forgetting to fix",
      "S that doesnt narrow it down",
      "W fair. kitchen. top left. thank you for saving me from my administrative systems",
    ],
  ],
  [
    "2025-10-20 17:25",
    [
      "S devan left a bag at the restaurant for you",
      "W i know. i'll get it tomorrow. is it awkward for you?",
      "S no. you're both allowed to be a little sad without appointing a side",
      "W thank you. that's a generous amount of normal",
    ],
  ],
  [
    "2025-10-31 18:50",
    [
      "S kids are trick or treating on our floor. do you have candy",
      "W i have three granola bars and a clementine",
      "S you're going to be THAT apartment",
      "W the clementine is festive. it's orange",
    ],
  ],
  [
    "2025-11-08 14:00",
    [
      "S brought bread. it's technically a loaf this time",
      "W a strong improvement on the previous geological sample",
      "S you said you liked that one",
      "W i liked your commitment. my jaw had separate feedback",
    ],
  ],
  [
    "2025-11-23 11:40",
    [
      "W soup lunch at mine, 12:30. bring the empty container back, it's been three soups",
      "S the container has been on a journey",
    ],
  ],
  [
    "2025-11-26 20:45",
    [
      "S what do i bring tomorrow. dont say yourself",
      "W yourself",
      "S wren. come on",
      "W bread. you knew it would be bread",
    ],
  ],
  [
    "2025-12-04 10:30",
    [
      "S i have a spare hour if you need groceries brought up",
      "W i have groceries. i might need someone to make me turn the laptop off",
      "S i can be irritating on command",
      "W a friend with a specialized skill set. come by after seven?",
    ],
  ],
  [
    "2025-12-10 07:55",
    [
      "S is your window leaking again?",
      "W no water. just a draft. the curtain is doing a small dance",
      "S i can bring weather strip when i come over",
      "W yes please. i'll provide tea and a deeply unhelpful running commentary",
    ],
  ],
  [
    "2025-12-21 13:30",
    [
      "W i made banana bread. it's good. it's very dense. you've been a bad influence",
      "S dense is a texture. coming over",
    ],
  ],
  [
    "2026-01-10 12:20",
    [
      "S lunch at mrs ortiz's in 4C. she says bring the big spoon",
      "W i have the big spoon. i've had it since october. it's hers",
      "S she knows. she's been waiting",
    ],
  ],
  [
    "2026-01-17 16:00",
    [
      "S we are putting you on a cake",
      "W please don't put a human face on a cake. it never goes well",
      "S cat face?",
      "W cat face. anatomical accuracy optional",
      "S it's going to look like a potato with ears",
      "W perfect. two years, zero dignity",
    ],
  ],
  [
    "2026-02-02 19:05",
    [
      "S hall light's out AGAIN",
      "W the golden age is over",
      "S it lasted five months. historians will study it",
    ],
  ],
  [
    "2026-02-05 08:40",
    [
      "S your mail is at mine. a catalog with a horrifying amount of cardigans again",
      "W they know my weaknesses. grabbing it tonight",
    ],
  ],
];

const crew: Burst[] = [
  [
    "2025-06-05 16:25",
    [
      "J is the file named final_mix2 the final mix",
      "W philosophically, no. practically, also no",
      "T Use the version with the date. We have a naming rule.",
      "W a rule invented to contain one specific person. me",
    ],
  ],
  [
    "2025-06-12 11:18",
    [
      "J the fridge is in the room tone again",
      "W it wants a production credit",
      "T Turn it off, then write TURN IT BACK ON on the door.",
      "W last time the milk became a learning experience. i remember",
    ],
  ],
  [
    "2025-07-02 15:37",
    [
      "J HEADPHONES ARRIVED. sorry for caps. they are so good",
      "W caps are allowed for headphones",
      "T Please invoice the hours you spent unboxing them.",
      "J is that real",
      "T No, Jules.",
    ],
  ],
  [
    "2025-07-24 13:06",
    [
      "T Press copy is due at five.",
      "W how many words",
      "J fifty. you've sent two hundred and eleven",
      "W some of those words were emotional support words",
      "T Cut to fifty. Keep one emotional support word.",
      'W "independent." that\'s my emotional support word now',
    ],
  ],
  [
    "2025-08-01 17:52",
    [
      "J made a version with less music under the interview",
      "W good. let the voice be the interesting part",
      "T Listen at a low volume too. Most people are on buses.",
      "J listening on terrible headphones in honor of the audience",
    ],
  ],
  [
    "2025-08-12 09:27",
    [
      "W somebody remind me to eat before the call",
      "T Eat before the call.",
      "J eat before the call",
      "W a community of skilled communicators. thank you",
      "+50 J did you eat",
      "W i ate a yogurt aggressively",
    ],
  ],
  [
    "2025-08-29 14:48",
    [
      "T No new sponsor without a script-independence clause.",
      "J is that a normal clause",
      "W it's normal if we insist on it",
      "T Correct. We don't sell the conclusion in advance.",
    ],
  ],
  [
    "2025-09-08 22:19",
    [
      "J ep 1 uploaded and scheduled for 6am. i checked it 4 times",
      "T Thank you, Jules.",
      "W everyone go to sleep. that's an order from your extremely awake boss",
    ],
  ],
  [
    "2025-09-15 10:33",
    [
      "J the archive captions give two different years for the same photo",
      "W mark both, don't guess. we'll check the back of the print",
      "T The scan of the back is in the shared folder.",
      "J found it. keeping the uncertainty note until we verify",
    ],
  ],
  [
    "2025-09-23 16:09",
    [
      "J ep 2 numbers are up from ep 1?? is that normal",
      "T It's normal when people tell their friends.",
      "W tell your friends, jules",
      "J i have three friends and they've all listened. one cried at the part with the band",
    ],
  ],
  [
    "2025-10-02 11:44",
    [
      "W i want the opening to sound less like a haunted-house advert",
      "J taking out the low drone",
      'T Taking out the adjective "haunting".',
      "W we're healing",
    ],
  ],
  [
    "2025-10-07 20:13",
    [
      "J someone in the comments says there's a dog in the background at 14:02",
      "W jules and i officially declared that a mystery noise",
      "T There's a dog. It's the neighbor's. It barked once.",
      "W i stand corrected by the dog",
    ],
  ],
  [
    "2025-10-19 15:57",
    [
      "J do we caption the long silence?",
      "T Only if there's a sound someone needs context for.",
      "W a pause is a pause. not every pause is ominous",
      "J noted. leaving the person room",
    ],
  ],
  [
    "2025-10-21 09:04",
    [
      "T Pickups at 2 in Room B.",
      "J i'll bring the pop filter that doesn't smell like garlic",
      "W why does one of them smell like garlic",
      "J i don't want to talk about it",
    ],
  ],
  [
    "2025-11-07 18:36",
    [
      "W nobody work on sunday",
      "T Including you.",
      "J especially you?",
      "W i regret creating a workplace where people hold me to my statements",
    ],
  ],
  [
    "2025-11-12 15:21",
    [
      "W mic shootout results: the expensive mic sounds expensive. the green mic sounds green",
      "J the green mic has a little hum around 120 hz",
      "W the green mic is shy",
      "T The green mic is being returned.",
      "W the green mic stays. it's family",
    ],
  ],
  [
    "2025-11-18 12:28",
    [
      "T Sponsor call done. They asked for approval. I said no, politely.",
      "J what did they say",
      'T "We\'ll be in touch." Which means no.',
      "W proud of us. poorer, but proud",
    ],
  ],
  [
    "2025-11-22 17:49",
    [
      "J invoice attached with the real hours this time",
      "T Approved. Thank you.",
      "W we're celebrating a successful invoice with actual dinner",
      "J a confusing but welcome management philosophy",
    ],
  ],
  [
    "2025-12-09 13:16",
    [
      "T This year's invoices are filed. All of them.",
      "J episode folders are dated and labeled",
      "W look at us being professionals. nobody mention the green microphone",
      "J i already put a little green square on the inventory sheet",
    ],
  ],
  [
    "2025-12-16 07:41",
    [
      "J ep 8 is live. last one of the year",
      "W thank you both. truly. i'm buying dinner and it's not a negotiation",
      "T The dumpling place.",
      "J dumplings!!!",
    ],
  ],
  [
    "2025-12-17 10:02",
    [
      "T Potluck at 6. Jules, you're bringing napkins.",
      "J i can cook??",
      "T Napkins.",
      "J ok napkins",
    ],
  ],
  [
    "2026-01-09 12:47",
    [
      "T Trailer reads went well. Two takes.",
      "J three takes",
      "T Two that counted.",
      "W the third one was haunted",
    ],
  ],
  [
    "2026-01-21 14:55",
    [
      "J tried the cheap earbuds like you said. the low end disappears completely",
      "W then that's what most people hear. we mix for the bus",
      "T We mix for the bus.",
      "J i'm putting this on a t-shirt",
    ],
  ],
  [
    "2026-02-03 16:26",
    [
      "T Trailer mix done on my end.",
      "J levels match the rest of the season within half a dB",
      "W you two are the best thing about this show. don't tell the listeners",
    ],
  ],
  [
    "2026-02-05 11:38",
    [
      "J am i still needed friday? no pressure, just planning my week",
      "T Friday's quiet. Take it.",
      "W take friday. go outside. look at a tree",
      "J what kind of tree",
      "W any tree. a jules's choice tree",
    ],
  ],
];

export const relayThreads: Record<string, Burst[]> = {
  Tess: tess,
  Devan: devan,
  Mom: mom,
  "Dr. Lena Okafor": lena,
  Sam: sam,
  "low tide crew": crew,
};
