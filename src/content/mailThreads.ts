/**
 * Postbox correspondence. Each thread has a subject, the other party, the
 * folder its received mail lives in (Wren's own replies go to Sent), and its
 * messages as [sent, sender, body]. Sender "W" is Wren; "O" is the other
 * party. Times are wall-clock "YYYY-MM-DD HH:MM".
 *
 * Ordinary life only. Evidence mail lives in evidence.ts and is unchanged.
 */
export type Mail = [sent: string, sender: "W" | "O", body: string];
export type MailThread = {
  subject: string;
  with: string;
  folder?: "Inbox" | "Archive" | "Junk";
  mail: Mail[];
};

const family: MailThread[] = [
  {
    subject: "The scarf",
    with: "Diane Castellano",
    mail: [
      [
        "2025-06-12 07:18",
        "O",
        "Sweetheart, no birthday presents this year. I have everything I need. The desert-print scarf in that shop on Fourth Avenue was very pretty but please do not spend money.",
      ],
      [
        "2025-06-12 12:40",
        "W",
        "Mom, you've included the exact item AND the location of the present you don't want. This is a sophisticated operation. I'm impressed and a little scared.\n\nHow's the lemon tree dispute?",
      ],
      [
        "2025-06-13 08:02",
        "O",
        "Pam says the branches on my side belong to me. I think she is trying to make me take the lemons so she does not have to pick them.",
      ],
      [
        "2025-06-13 21:15",
        "W",
        "Take the lemons. Then send me a picture of yourself wearing absolutely no new scarf next to your legally acquired fruit.",
      ],
      [
        "2025-06-14 07:55",
        "O",
        "You sound tired. Are you sleeping? You do not need to answer that like I am interviewing you. I am asking because I am your mother.",
      ],
      [
        "2025-06-14 18:31",
        "W",
        "Some. Not enough. But I ate an actual lunch today (with a fork! sitting down!) and I'm going to a meeting tonight.\n\nLove you. Please send a picture of the dog you keep calling a terrier.\n\nW",
      ],
    ],
  },
  {
    subject: "potatoes (the recipe, finally)",
    with: "Diane Castellano",
    mail: [
      [
        "2025-07-17 06:44",
        "O",
        "You asked for the recipe while you were here so here it is. Yukon golds, not the red ones. Boil in salted water until a fork goes in easy. Drain and let them sit in the pot with the lid off for five minutes so they dry. Butter, warm milk, salt. A little of the cooking water if they look stiff. Do not use the electric mixer, it makes them gluey. Your grandmother used a fork and so do I.\n\nLove, Mom",
      ],
      [
        "2025-07-17 22:09",
        "W",
        'Mom. This is beautiful. "Do not use the electric mixer, it makes them gluey" is going on a pillow.\n\nI\'ve saved it in my notes next to the chickpea recipe I\'ve been "about to make" since March. The potatoes have a better chance. They have family behind them.\n\nThank you for this week. The sock is safe with you.\n\nW',
      ],
    ],
  },
  {
    subject: "FW: FW: FW: Read this before you plug in your phone tonight!!",
    with: "Diane Castellano",
    mail: [
      [
        "2025-08-28 05:52",
        "O",
        "Pam sent me this, is it true? I unplugged everything just in case.\n\n> > > Experts say charging your phone overnight can cause it to LEARN YOUR HABITS. Share with everyone you love!!!",
      ],
      [
        "2025-08-28 09:26",
        "W",
        "Hi Mom! It's not true. Your phone isn't learning anything at night except how low its battery can go before you panic.\n\nYou can plug everything back in. Including the toaster. I know you unplugged the toaster.\n\nPlease tell Pam I said hi and that she's banned from forwarding until further notice. With love.\n\nW",
      ],
      ["2025-08-28 11:03", "O", "I did unplug the toaster. How did you know."],
    ],
  },
  {
    subject: "Professor’s page",
    with: "Diane Castellano",
    mail: [
      [
        "2025-10-08 07:40",
        "O",
        "I looked at the page you made for Professor again. The photo where he is on the router is my favorite. He looks very important.",
      ],
      [
        "2025-10-08 10:12",
        "W",
        "He was head of network security. Mostly he secured the network by sitting on it until it got too hot. The page is staying up. I paid for the domain for another year without even blinking, which is more than I can say for my phone bill.",
      ],
      [
        "2025-10-08 13:25",
        "O",
        "I still have the picture you sent when you first brought him home. He was all ears. Do you want me to scan it properly instead of photographing the photograph?",
      ],
      [
        "2025-10-08 13:58",
        "W",
        "Yes please. No rush. I keep finding little versions of him in different people's phones. It makes him feel more gone and less gone at the same time. Strange trick.",
      ],
      [
        "2025-10-08 18:49",
        "O",
        "The scan is attached. You do not have to make a joke about it. I know you miss him. You are allowed to tell me that without making me laugh first.",
      ],
      [
        "2025-10-08 22:17",
        "W",
        "I miss him. There. No punchline.\n\nThank you for keeping the picture, Mom. I'll call Sunday. We can talk about him, or lemons, or absolutely nothing.",
      ],
    ],
  },
  {
    subject: "Thanksgiving plans",
    with: "Diane Castellano",
    mail: [
      [
        "2025-11-12 08:20",
        "O",
        "No pressure about Thanksgiving. I know travel is expensive. Pam and I are doing a small dinner, and we can put you on the screen if you stay home.",
      ],
      [
        "2025-11-12 19:47",
        "W",
        "I'm staying in Portland, but I absolutely want the screen invitation. Tess is making something she claims is a pie. Sam is bringing something he refuses to identify. It's going to be a beautiful disaster and you're going to see all of it.",
      ],
      [
        "2025-11-13 07:31",
        "O",
        "That sounds like a dinner. Make sure you have something to drink that you like. Not just water because someone forgot to think of it.",
      ],
      [
        "2025-11-13 12:06",
        "W",
        "I've got the fancy ginger thing. Tess remembered before I did. Nobody's making it a Special Event, which is the nice version of people remembering.",
      ],
      [
        "2025-11-14 08:44",
        "O",
        "Good. I will call at four your time. I will not ask you to explain your whole season to Pam, though she keeps saying she has theories.",
      ],
      [
        "2025-11-14 16:12",
        "W",
        "Let Pam have theories. Everyone else does. Tell her the real mystery of the day is whether Sam has attempted bread again. Those are the stakes. Those are the only stakes.",
      ],
    ],
  },
  {
    subject: "how do I make the video bigger",
    with: "Diane Castellano",
    mail: [
      [
        "2025-12-23 09:15",
        "O",
        "For Christmas. When you call on the computer your face is in a little box in the corner and Pam's sweater is the big one. How do I make you the big one.",
      ],
      [
        "2025-12-23 10:02",
        "W",
        "Double-click my little box! Then I'll be the big one and Pam's sweater will go back where it belongs.\n\nIf that doesn't work: press the button with four squares on it. If THAT doesn't work, just turn the laptop toward the tree and talk to me like I'm a radio. I'll be fine. I've worked in radio-adjacent industries.",
      ],
      ["2025-12-23 10:30", "O", "I will practice with Pam tonight."],
      [
        "2025-12-26 08:58",
        "O",
        "You were the big one the whole time. Pam says thank you for the tour of your tree. She says it leans.",
      ],
      [
        "2025-12-26 11:21",
        "W",
        "It does lean. It leans with confidence. Tell Pam I said it's a design choice.\n\nBest Christmas call in years. Love you. Still crying a little about the tag.",
      ],
    ],
  },
  {
    subject: "Two years",
    with: "Diane Castellano",
    mail: [
      [
        "2026-01-19 07:22",
        "O",
        "Two years. I know it is your day and not mine, but I am proud of you. I am proud on ordinary days too. This is just a day I know how to mark.",
      ],
      [
        "2026-01-19 12:48",
        "W",
        "Thank you, Mom. I got the chip. I took about forty pictures of a little circle on a table because I couldn't figure out how to photograph what it means.",
      ],
      [
        "2026-01-19 13:10",
        "O",
        "Send me all forty. I am your mother. Repetition is one of the services I provide. Did you go out for dinner afterward?",
      ],
      [
        "2026-01-20 09:34",
        "W",
        "Tess brought soup. Sam brought a cake with a cat on it that looked legally distinct from every cat I've ever seen. It was perfect.",
      ],
      [
        "2026-01-20 10:15",
        "O",
        "That is a very good dinner. Keep one photograph for me at full size. Do not compress it because you think my old computer will complain.",
      ],
      [
        "2026-01-20 19:52",
        "W",
        "Full size attached. Caption: two years of showing up.\n\nAlso attached: the cake cat, because I believe the world needs witnesses.\n\nI love you.",
      ],
    ],
  },
];

const work: MailThread[] = [
  {
    subject: "The blue envelope",
    with: "Tess Albright",
    mail: [
      [
        "2025-06-03 09:14",
        "O",
        "Your receipts are in the blue envelope. The envelope is not recycling. I have written RECEIPTS on both sides. Please acknowledge its existence.",
      ],
      [
        "2025-06-03 09:41",
        "W",
        "I acknowledge the blue envelope. I respect the blue envelope. I would never put a sacred production artifact next to a pile of takeout menus.\n\nAgain.",
      ],
      [
        "2025-06-03 11:20",
        "O",
        "Thank you. Jules needs his last invoice paid before Friday. His headphones broke and he is mixing on the speakers in his kitchen.",
      ],
      [
        "2025-06-03 11:58",
        "W",
        "Paid. I added the extra hour he was too polite to invoice. Can the budget survive buying him headphones? I can survive fewer delivery noodles. Probably. Don't hold me to probably.",
      ],
      [
        "2025-06-04 08:37",
        "O",
        "Yes. We can buy headphones. We cannot buy another decorative microphone that you claim sounds different because it is green.",
      ],
      [
        "2025-06-04 08:52",
        "W",
        'It does sound different. It sounds green.\n\nI accept your budget decision under protest. Please tell Jules the headphones are coming. Tell him I said "good ones" in a serious voice.',
      ],
      ["2025-06-04 09:05", "O", "I will not do the voice. I will tell him."],
    ],
  },
  {
    subject: "A porch update",
    with: "Marion Vale",
    folder: "Archive",
    mail: [
      [
        "2025-06-08 15:26",
        "O",
        "Dear Wren, the new boards are in. You asked us to tell you when the porch was done. I sat outside for the first time yesterday.",
      ],
      [
        "2025-06-08 20:03",
        "W",
        "Mrs. Vale, this is the best email I've had all week. Maybe all year, and it's June. Would you mind if we shared that the repairs are finished in our Season 1 update?",
      ],
      [
        "2025-06-09 10:44",
        "O",
        "Of course. Please say the neighbors helped. It was not only the fund. People brought soup and nails and a radio. The radio was important.",
      ],
      [
        "2025-06-09 13:30",
        "W",
        "I'll say that. Soup, nails, radio, in that order of importance? We spent six episodes asking what happened, and you keep reminding me to ask what happened afterward. Thank you for that.",
      ],
      [
        "2025-06-11 09:12",
        "O",
        "My grandson says the files you sent are too large for his phone. Would there be a smaller version? I am sorry to be a nuisance.",
      ],
      [
        "2025-06-11 17:48",
        "W",
        "You're never a nuisance. I'm the person who sent a zip file the size of a small moon. A smaller copy is attached, and a link that opens on phones like a normal thing.\n\nEnjoy the porch. Sit on it a lot. That's an order, kindly given.",
      ],
    ],
  },
  {
    subject: "Hosting renewal",
    with: "Low Tide Hosting",
    mail: [
      [
        "2025-06-17 04:12",
        "O",
        "Your annual plan renews next month. Your current archive contains Season 1 and the Season 2 trailer. Check your billing details before renewal.",
      ],
      [
        "2025-06-17 10:35",
        "W",
        "Hi! Does the independent producer discount still apply? We're still independent and even more producer-shaped than last year.\n\nThanks,\nWren",
      ],
      [
        "2025-06-18 14:22",
        "O",
        "The discount remains active. Independent shows also receive a free month of the premium statistics package, which you can switch off at any time.",
      ],
      [
        "2025-06-18 15:01",
        "W",
        "Free statistics sounds dangerous for my blood pressure, but fine. Can the back catalog stay up if we move the new season to the monthly plan?",
      ],
      [
        "2025-06-19 09:47",
        "O",
        "Yes. Existing episodes will remain available as long as the account is active. Your custom domain and RSS feed do not change.",
      ],
      [
        "2025-06-19 10:06",
        "W",
        "Great, keep us annual. I've decided a predictable invoice is less frightening than a monthly surprise. Could you send the receipt to Tess as well? She's the one who actually opens receipts.",
      ],
    ],
  },
  {
    subject: "Kitchen window",
    with: "Building Manager",
    mail: [
      [
        "2025-06-24 09:03",
        "O",
        "We received your maintenance request concerning the kitchen window. Can you describe the noise and confirm whether water is entering the apartment?",
      ],
      [
        "2025-06-24 09:50",
        "W",
        "The noise is like a tiny unhappy flute. No water yet. I could send an audio recording, but I suspect that would make this email stranger than it needs to be.",
      ],
      [
        "2025-06-24 13:17",
        "O",
        "An audio recording is not necessary. The contractor can attend Wednesday between ten and noon. Please let us know if you will be home.",
      ],
      [
        "2025-06-24 13:29",
        "W",
        "I'll be home! I'll put a sign on the microphone so nobody thinks it's part of the fault.",
      ],
      [
        "2025-06-25 14:40",
        "O",
        "The contractor replaced the lower seal. Please monitor it during the next rain. We have closed the ticket provisionally.",
      ],
      [
        "2025-06-30 08:22",
        "W",
        "The unhappy flute has retired. It rained all last night and everything stayed dry. Please pass my thanks along. What a wonderfully boring email to get to send.",
      ],
    ],
  },
  {
    subject: "Headphones",
    with: "Jules Chen",
    mail: [
      [
        "2025-07-02 16:05",
        "O",
        "The new headphones arrived. I don't know how to say thank you without making it awkward. They are much better than my old ones.",
      ],
      [
        "2025-07-02 16:40",
        "W",
        "You can say thank you by invoicing your real hours. Also please don't send a photo of the broken ones. I'm not ready for that grief.",
      ],
      [
        "2025-07-04 11:13",
        "O",
        "I heard a chair squeak under the long pause in the last episode. Should I remove it? I can probably repair the room tone around it.",
      ],
      [
        "2025-07-04 12:57",
        "W",
        "Leave the chair. Remove the fridge.\n\nThe chair tells you a person is sitting there. The fridge tells you I forgot to switch off the fridge.",
      ],
      [
        "2025-07-04 13:20",
        "O",
        "That is a surprisingly useful distinction. I am adding it to my notes. Could you listen to the first forty seconds of the new opening?",
      ],
      [
        "2025-07-05 10:08",
        "W",
        "Listened. It's good. Really good.\n\nAlso: you don't need to preface every mix with an apology. Let the listener hear it before you tell them what's wrong with it. They might not find anything. (They won't.)",
      ],
    ],
  },
  {
    subject: "Your library holds",
    with: "Multnomah County Library",
    mail: [
      [
        "2025-07-09 06:30",
        "O",
        "Oral History and the Public Record is ready for pickup. Your hold will remain at the desk for seven days. Bring your library card.",
      ],
      [
        "2025-07-09 08:14",
        "W",
        "Hello! I'm out of town until Monday. Could you hold it one extra day? I promise it's for a real project and not another imaginary balcony garden.",
      ],
      [
        "2025-07-09 11:52",
        "O",
        "We can extend the hold until Monday evening. The gardening book on your account is due before then and cannot be renewed again.",
      ],
      [
        "2025-07-09 12:10",
        "W",
        "The gardening book has become part of the room, which I'm told is not a legally recognized reason to keep a library book. Returning it Monday. Thank you!",
      ],
    ],
  },
  {
    subject: "Moon Rabbit Thursday",
    with: "Sam",
    mail: [
      [
        "2025-07-15 22:48",
        "O",
        "Thursday. Eight o’clock. I've already put your name down, so any argument will need to be addressed to the karaoke clipboard, not me.",
      ],
      [
        "2025-07-16 07:30",
        "W",
        "The clipboard and I have a long and complicated history. Is the kitchen still doing the terrible fries? Asking for nutritional reasons.",
      ],
      [
        "2025-07-16 09:12",
        "O",
        "The fries are terrible and available. Tess is coming after work. You are under no obligation to sing anything that requires range.",
      ],
      [
        "2025-07-16 12:44",
        "W",
        'Good, because I have no range. I have commitment. Mom says if I call her during the chorus again she needs advance warning to find her glasses and "get comfortable."',
      ],
      [
        "2025-07-16 13:01",
        "O",
        "Your mother is invited by phone. Please charge your phone. Last time it died right before the key change and it felt rude.",
      ],
      [
        "2025-07-16 18:25",
        "W",
        "Phone charged. Water ordered in advance. I'm leaving the meeting at eight on the dot.\n\nIf you see me online after seven-thirty, you have permission to say something irritating.",
      ],
    ],
  },
  {
    subject: "Press photographs",
    with: "Tess Albright",
    mail: [
      [
        "2025-07-23 10:05",
        "O",
        "The local festival needs two photographs and a fifty-word description. Please send photographs where we both look employed. The bar photo is not one.",
      ],
      [
        "2025-07-23 10:31",
        "W",
        "What about the farmers market photo? You're holding that cabbage like you won it in a fight. It accurately represents our process.",
      ],
      [
        "2025-07-23 10:58",
        "O",
        "I am not sending that photo to a festival. I look like a prize vegetable judge with a grudge. Use the one outside the library.",
      ],
      [
        "2025-07-23 14:16",
        "W",
        "Nobody's mentioning the cabbage. The library one is attached. Description below. I got it to fifty words by cutting all my little editorial anxieties, which were most of the words.",
      ],
      [
        "2025-07-24 09:20",
        "O",
        "Received. You left the phrase “a devastating examination” in the copy. We talked about this. It is a show, not a weather event.",
      ],
      [
        "2025-07-24 09:44",
        "W",
        "Changed to “independent reporting.” Less dramatic, much more defensible.\n\nIf anyone asks, the devastating examination is what happens when I open our budget.",
      ],
    ],
  },
  {
    subject: "Travel receipts",
    with: "Ember & Salt Accounts",
    folder: "Archive",
    mail: [
      [
        "2025-07-30 11:02",
        "O",
        "We found a receipt in the till with your email written on the back. Devan asked us to send a copy. Please find the itemized dinner receipt below.",
      ],
      [
        "2025-07-30 12:47",
        "W",
        "Thank you! Nothing sinister, I promise. I thought the dinner might count as a production meeting. It mostly consisted of me talking about a microphone.",
      ],
      [
        "2025-07-31 15:33",
        "O",
        "Devan says that accurately describes the dinner. He has also asked us to clarify that the burnt edge on the bread was intentional.",
      ],
      [
        "2025-07-31 16:02",
        "W",
        "Please tell him his artistic bread has my full support. The receipt's perfect. The accountant can decide whether my inability to stop working is deductible.",
      ],
    ],
  },
  {
    subject: "Archive appointment",
    with: "Port Ellery Historical Society",
    mail: [
      [
        "2025-08-05 13:40",
        "O",
        "We can make the newspaper bound volumes and town photographs available on Tuesday the 19th. The payroll ledgers are incomplete. Please bring identification and a pencil.",
      ],
      [
        "2025-08-05 14:12",
        "W",
        "Thank you so much. May I photograph the ledgers for reference? I'm especially interested in ordinary details: wages, shift lengths, who brought cake to the retirement party.",
      ],
      [
        "2025-08-06 10:08",
        "O",
        "Reference photographs are permitted without flash. Publication requires separate permission. Some pages include private addresses, so please crop those if reproducing.",
      ],
      [
        "2025-08-06 11:35",
        "W",
        "Understood. I'll keep the full reference scans private and send any proposed publication images for clearance first. Thank you for keeping this material safe. It's obvious people have cared for it.",
      ],
      [
        "2025-08-12 16:50",
        "O",
        "The 1950s ledger is particularly fragile at the spine. Please ask our volunteer to turn the pages. She has been with us for twenty years and knows every shelf.",
      ],
      [
        "2025-08-12 17:22",
        "W",
        "I will. I'm very good at keeping my hands in my lap when told. If your volunteer would like to chat about the collection while we work, I'd love that, with nothing recording.",
      ],
      [
        "2025-08-20 15:09",
        "O",
        "Thank you for your visit and for returning the pencils. Our volunteer asked me to tell you she enjoyed your company.",
      ],
      [
        "2025-08-20 18:44",
        "W",
        "Please tell her the feeling's mutual, and that I'm still thinking about her blueberry cake. Thank you for the afternoon.",
      ],
    ],
  },
  {
    subject: "Microphone stand return",
    with: "Sound Barn",
    folder: "Archive",
    mail: [
      [
        "2025-08-12 07:05",
        "O",
        "Your return request has been approved. Please include all components and the order slip. The stand must be packed securely to avoid damage in transit.",
      ],
      [
        "2025-08-12 09:31",
        "W",
        "All components are present except my dignity, which rolled under the couch when the stand slowly folded during an interview. Is dignity required for a refund?",
      ],
      [
        "2025-08-12 14:46",
        "O",
        "Dignity is not listed among the original components. Please include the tightening knob. That part is required and often omitted from returns.",
      ],
      [
        "2025-08-12 15:02",
        "W",
        "Tightening knob packed. I admire the precision of your answer. The interviewee admired it too, though mostly she admired watching me lose an argument with gravity.",
      ],
      [
        "2025-08-22 10:19",
        "O",
        "The return has arrived and your refund has been processed. Allow three to five business days for your bank to show the credit.",
      ],
    ],
  },
  {
    subject: "The house key",
    with: "Sam",
    mail: [
      [
        "2025-08-19 19:37",
        "O",
        "Checked the mail while you were away. One electricity bill, a flyer, and a catalog with an implausible number of cardigans. All on the kitchen table.",
      ],
      [
        "2025-08-20 12:10",
        "W",
        'Thank you. I keep almost writing "feed Professor" at the end of these requests. Habits are weird. I\'m grateful you never make it a thing.',
      ],
      [
        "2025-08-20 12:55",
        "O",
        "He would have wanted the cardigans investigated. Also the kitchen plant is alive. This feels like information you'll be pleasantly surprised by.",
      ],
      [
        "2025-08-20 13:30",
        "W",
        "My plant has a better support network than most institutions. Please keep the mail key. The cardigan catalog can go straight to recycling.",
      ],
      [
        "2025-08-20 17:02",
        "O",
        "Key stays with me. Do you want company now you're back? No plan required. I can sit on the couch and complain about the news.",
      ],
      [
        "2025-08-20 17:40",
        "W",
        "Yes, actually. Tuesday after the meeting? I'll buy the biscuits you like and pretend that counts as hosting.",
      ],
    ],
  },
  {
    subject: "Season 2 trailer captions",
    with: "Jules Chen",
    mail: [
      [
        "2025-08-26 11:24",
        "O",
        "Captions are attached. I have marked two unclear words in the harbor tape. I didn't want to guess at someone’s name. Can you check against your notes?",
      ],
      [
        "2025-08-26 13:03",
        "W",
        "Correct decision. It's a sandwich, not a person: lobster roll, said with a very strong accent. I've added a spelling note in the margin.",
      ],
      [
        "2025-08-26 15:47",
        "O",
        "Thank you. Should the captions include the gulls? They are quiet but they matter to how the scene feels. I can mark them as background.",
      ],
      [
        "2025-08-26 16:15",
        "W",
        "Include them. Include the foghorn too. People imagine a harbor as peaceful and it isn't. It's loud. That matters.",
      ],
      [
        "2025-08-27 10:40",
        "O",
        "Updated. The transcript is readable on mobile now. Tess asked for more space between speakers and she was right. I've left the revision history intact.",
      ],
      [
        "2025-08-27 11:02",
        "W",
        "Looks great. Keeping the revision history is a good habit.\n\nI'm emailing this sentence to myself as well, because I'm very good at giving advice I need.",
      ],
    ],
  },
  {
    subject: "Your donation receipt",
    with: "Community Room Fund",
    folder: "Archive",
    mail: [
      [
        "2025-09-02 08:00",
        "O",
        "Thank you for supporting the community room. Your contribution helps cover rent, tea, coffee, and the accessible entrance. This email is your receipt.",
      ],
      [
        "2025-09-02 09:16",
        "W",
        "Could my contribution go toward the coffee? I know that's less noble than the accessible entrance, but the old pot has experienced enough.",
      ],
      [
        "2025-09-03 12:27",
        "O",
        "We don't allocate individual donations, but the new coffee pot is already on order. The accessible entrance has also been repaired. Both matter.",
      ],
      [
        "2025-09-03 13:45",
        "W",
        "Both matter. You're right. Let me know if you need help setting up on Thursday. I can come early and bring the decaf nobody will admit they want.",
      ],
      [
        "2025-09-03 17:10",
        "O",
        "Thursday setup would be helpful. The key is with the Tuesday chair. Please remember not to lock the south entrance during the meeting.",
      ],
      [
        "2025-09-03 17:33",
        "W",
        "Noted. South entrance stays open, coffee stays on, nobody needs to earn the chair. Written down in the notebook that's less chaotic than my other notebook.",
      ],
    ],
  },
  {
    subject: "The green chair",
    with: "Tess Albright",
    mail: [
      [
        "2025-09-17 18:12",
        "O",
        "I found a chair for the studio. Before you say anything, it is vintage. It is not moldy. I have checked. It needs two people to move it.",
      ],
      [
        "2025-09-17 18:40",
        "W",
        'You\'ve introduced the word "moldy" before I asked a single question. This feels like a defense prepared in advance. What color is the alleged chair?',
      ],
      [
        "2025-09-17 19:03",
        "O",
        "Green. A good green. Not the green of your microphone, which is an insult to furniture. Sam can help on Saturday if you are still in town.",
      ],
      [
        "2025-09-17 19:26",
        "W",
        "In town. Available for chair crimes. I'll bring the straps. If there's even one mushroom we're taking it to the curb and calling it rewilding.",
      ],
      [
        "2025-09-17 20:51",
        "O",
        "No mushrooms. I will send photographs as proof. The seller also has a lamp, but I know better than to ask permission for two objects at once.",
      ],
      [
        "2025-09-17 21:14",
        "W",
        "The chair is approved by the furniture tribunal. Lamp pending further evidence.\n\nI hate that I'm looking forward to this more than I'm looking forward to editing.",
      ],
    ],
  },
  {
    subject: "Guest consent form",
    with: "Nora Bell",
    mail: [
      [
        "2025-09-24 20:55",
        "O",
        "I have read the consent form. Can I ask you not to use the part where I talk about my father? I said more than I meant to. I am sorry.",
      ],
      [
        "2025-09-24 21:20",
        "W",
        "Please don't be sorry. That section's out. I'll send you the edited excerpt before it goes anywhere. Nothing personal is worth making you feel unsafe.",
      ],
      [
        "2025-09-25 08:47",
        "O",
        "Thank you. The bit about the ferry schedule is fine. I want that part heard. He ran the morning ferry for thirty years and people forget what the hours were.",
      ],
      [
        "2025-09-25 10:05",
        "W",
        "We'll keep the ferry material and remove the family section. I've marked the change in both the transcript and the audio notes so nobody restores it by accident.",
      ],
      [
        "2025-09-30 19:12",
        "O",
        "I listened to the excerpt. Yes, that is what I meant. You made me sound less nervous than I felt. I appreciate the chance to hear it first.",
      ],
      [
        "2025-09-30 21:38",
        "W",
        "You sounded like a person remembering something difficult. There's nothing wrong with that sound.\n\nThank you for trusting us. I'll let you know when the episode is ready.",
      ],
      [
        "2025-10-21 07:02",
        "O",
        "It's out. I listened in the car outside the grocery store. My sister called afterward and we talked about Dad's lunch tin for an hour.",
      ],
      [
        "2025-10-21 09:15",
        "W",
        "An hour about a lunch tin is the best review we've ever had. Thank you for telling me. I hope it was the good kind of hour.",
      ],
    ],
  },
  {
    subject: "Coffee subscription paused",
    with: "Roost Coffee",
    mail: [
      [
        "2025-10-01 05:14",
        "O",
        "Your coffee subscription is paused until next month. The next delivery will not be charged. You can restart or change the quantity from your account.",
      ],
      [
        "2025-10-01 09:22",
        "W",
        "Thank you! I've accidentally accumulated enough beans to finance a small breakfast economy. Can I change the quantity without starting a whole new subscription?",
      ],
      [
        "2025-10-01 14:38",
        "O",
        "Yes. Choose one bag rather than three in your account settings. We recommend checking the next ship date before you confirm the change.",
      ],
      [
        "2025-10-01 15:05",
        "W",
        "One bag selected. I've learned an important lesson about shopping while tired, though I suspect the lesson won't survive your next sale.",
      ],
    ],
  },
  {
    subject: "Invoice revision",
    with: "Jules Chen",
    mail: [
      [
        "2025-10-15 22:31",
        "O",
        "Revised invoice attached with all the hours included. This is more money than the last version. I am saying that before you open it so it isn't a surprise.",
      ],
      [
        "2025-10-16 08:50",
        "W",
        "Opened. Approved. Work costs money, Jules. You don't need to apologize for having done it. The surprise would be you paying your rent with exposure.",
      ],
      [
        "2025-10-16 10:13",
        "O",
        "Thank you. I am still figuring out what is normal. Other places told me the first version of a mix counted as practice and only the final version was billable.",
      ],
      [
        "2025-10-16 10:42",
        "W",
        "That's not practice. That's work they don't want to pay for. Keep copies of those emails. You're allowed to get paid while learning things. Everyone is always learning things. That's just called working.",
      ],
      [
        "2025-10-17 18:06",
        "O",
        "Tess said you would say that. Payment arrived. I am buying groceries that are not instant noodles. It feels like an administrative milestone.",
      ],
      [
        "2025-10-17 18:29",
        "W",
        "A good one! Eat something green. I should follow this advice too, so consider us accountability partners. Report back with a vegetable.",
      ],
      ["2025-10-17 20:01", "O", "Spinach. Photographic evidence attached."],
    ],
  },
  {
    subject: "Gym membership",
    with: "CorePDX",
    folder: "Archive",
    mail: [
      [
        "2025-10-22 06:00",
        "O",
        "We noticed you haven't visited recently. Your membership remains active. If your circumstances have changed, we can help with a pause or cancellation.",
      ],
      [
        "2025-10-22 12:18",
        "W",
        "Hi, my circumstances are that I walk everywhere and haven't touched the exercise bike since March. Could I switch to a day-pass arrangement?",
      ],
      [
        "2025-10-23 09:40",
        "O",
        "We can cancel the monthly renewal and keep your account open for day passes. There is no cancellation fee. Would you like that from the next billing date?",
      ],
      [
        "2025-10-23 10:11",
        "W",
        "Yes please. Thank you for a cancellation process that doesn't involve fighting three people and a fax machine. I may come in when it rains too hard to walk, which is most of Portland.",
      ],
    ],
  },
  {
    subject: "Lunch after the recording",
    with: "Tess Albright",
    mail: [
      [
        "2025-11-03 08:12",
        "O",
        "You cannot record three interviews on coffee and the idea of a banana. I am bringing lunch. Do not tell me you are fine. Tell me whether you want soup.",
      ],
      [
        "2025-11-03 08:35",
        "W",
        "Soup. I'm fine in the general philosophical sense, which does not mean I've remembered that bodies require materials. Thank you. There are clean bowls somewhere.",
      ],
      [
        "2025-11-03 08:49",
        "O",
        "I am bringing bowls. The fact that you said somewhere is why. Is the new tape difficult, or just difficult to clean up? Those are different kinds of lunch.",
      ],
      [
        "2025-11-03 09:27",
        "W",
        "Both. Mostly it's hard to know what to ask next. I don't want to turn someone's worst memory into a clever opening. Sometimes I worry that's the whole job.",
      ],
      [
        "2025-11-03 09:40",
        "O",
        "It is not the whole job if you keep worrying about it. We can cut the opening. We can eat soup. One of those is more urgent right now.",
      ],
      [
        "2025-11-03 10:02",
        "W",
        "You're right. The opening can wait. Headphones are off, table's clear. Please ignore the postcards arranged like a geographical accusation.",
      ],
    ],
  },
  {
    subject: "Storage almost full",
    with: "Cloudnest Storage",
    mail: [
      [
        "2025-11-19 03:26",
        "O",
        "Your storage is 92% full. Photos and videos use the most space. Upgrade your plan or review large items to keep your account syncing smoothly.",
      ],
      [
        "2025-11-19 09:58",
        "W",
        "Hi, I think most of that is forty-one photos of the same sunset. Is there a way to find near-identical pictures without scrolling until my thumb gives up?",
      ],
      [
        "2025-11-19 16:12",
        "O",
        "Yes. Open Photos, then Suggestions, then Similar Items. You can review each group and keep your favorite. Nothing is removed until you confirm.",
      ],
      [
        "2025-11-19 16:40",
        "W",
        "Found them. It was fifty-three sunsets. Also, can I share one album with my mom without her seeing the whole account? She would comment on every screenshot.",
      ],
      [
        "2025-11-20 10:05",
        "O",
        "Shared albums can be viewed only by the people you invite. They cannot see your other folders. Invited viewers can add comments unless you switch comments off.",
      ],
      [
        "2025-11-20 22:47",
        "W",
        "Thank you. Comments stay on, because she would find a way to comment regardless. The album is called PROFESSOR and it's mostly him sitting on the router. We're all happier.",
      ],
    ],
  },
  {
    subject: "December room booking",
    with: "Community Room Coordinator",
    mail: [
      [
        "2025-12-03 10:30",
        "O",
        "The community room schedule is unchanged for December. Tuesday and Thursday meetings remain at seven. Please tell us if a chair cannot attend over the holidays.",
      ],
      [
        "2025-12-03 11:08",
        "W",
        "I can cover the Thursday slot if needed. I'm staying in town. Please don't count on my baking, but I can reliably acquire a packet of biscuits.",
      ],
      [
        "2025-12-03 15:44",
        "O",
        "Biscuits are welcome. We need someone to check the south entrance before people arrive. The new ramp lighting occasionally trips its timer.",
      ],
      [
        "2025-12-03 16:20",
        "W",
        "I can check it. Nobody should have to wait outside because the building forgot they exist. I'll bring a flashlight and let you know if the timer's being strange.",
      ],
      [
        "2025-12-04 09:02",
        "O",
        "Thank you. A volunteer will meet you with the spare key. There is no requirement to stay afterward if you have other commitments.",
      ],
      [
        "2025-12-04 12:36",
        "W",
        "I'll stay to stack chairs. It's one of the few tasks in my week where the finished version is visibly better than the unfinished version. Deeply satisfying.",
      ],
    ],
  },
  {
    subject: "New Year's Eve",
    with: "Dr. Lena Okafor · memo delivery",
    mail: [
      [
        "2025-12-30 09:42",
        "O",
        "[Voice memo transcript] Wren, the community room is open tomorrow night until twelve-thirty. Coffee, cards, no countdown unless someone insists. You'd be welcome.",
      ],
      [
        "2025-12-30 10:15",
        "W",
        "[Voice memo transcript] I'd like that. I keep picturing a party where everyone's holding a glass and I'm holding my phone like it's a tiny shield. Cards sound better.",
      ],
      [
        "2025-12-30 11:03",
        "O",
        "[Voice memo transcript] Then plan the evening exactly. Where you'll be, who you'll text, when you'll go home. You do not have to make it a brave night. An ordinary one is fine.",
      ],
      [
        "2025-12-30 13:20",
        "W",
        "[Voice memo transcript] Done. Meeting at seven, cards after, home by eleven to watch the fireworks from the couch. Tess says she'll text at midnight even if I'm asleep.",
      ],
      [
        "2025-12-30 14:07",
        "O",
        "[Voice memo transcript] That sounds sensible. Bring something you like to drink. I will be the one losing at rummy by the urn. We will speak again on the second.",
      ],
      [
        "2025-12-30 17:51",
        "W",
        "[Voice memo transcript] Thank you. Tess is coming over with food tonight. I'm trying to let that be enough for one evening. Bringing ginger beer for tomorrow. Practice your rummy face.",
      ],
    ],
  },
  {
    subject: "Your room is ready",
    with: "North Coast Guesthouse",
    mail: [
      [
        "2026-01-26 08:30",
        "O",
        "We have received your inquiry about a spring booking for two. Both ground-floor rooms have step-free access. The quieter room faces the garden.",
      ],
      [
        "2026-01-26 09:12",
        "W",
        "Thank you! This would be for my mother and me. She claims stairs are fine, which means I'd prefer the ground floor. Is there a place to see the sea without a long walk?",
      ],
      [
        "2026-01-26 11:40",
        "O",
        "The sea wall is five minutes away on level pavement. We can recommend a bench out of the wind. No deposit is required until you confirm dates.",
      ],
      [
        "2026-01-26 12:05",
        "W",
        "A bench out of the wind is a more persuasive amenity than most hotels have managed. I'm waiting on production dates. Can I get back to you next month?",
      ],
      [
        "2026-01-26 13:02",
        "O",
        "Of course. We cannot hold a particular room indefinitely, but spring weekdays are usually available. We hope your production goes well.",
      ],
      [
        "2026-01-26 13:30",
        "W",
        "I hope so too. I've promised myself a week without a microphone when it's done. Thanks for the information. I've sent the bench details to Mom. She's already planning her coat.",
      ],
    ],
  },
  {
    subject: "Episode 9 logistics",
    with: "Tess Albright",
    mail: [
      [
        "2026-02-04 09:47",
        "O",
        "The announcement says February 10. Are you certain you want that date on the feed already? We have not agreed on the final cut.",
      ],
      [
        "2026-02-04 10:20",
        "W",
        "I'm certain about the date. I'm less certain about the artwork, which currently looks like a postage stamp having a bad day. We can still change the cut.",
      ],
      [
        "2026-02-04 11:02",
        "O",
        "The artwork is fine. Jules will fix the stamp. I just need one afternoon where we talk about anything other than the feed. We are allowed to have conversations that are not production.",
      ],
      [
        "2026-02-04 11:30",
        "W",
        "Yes. Tonight, dinner, no shop talk. I'm sorry I let the production schedule become the loudest thing in the room. You're my friend first.",
      ],
      [
        "2026-02-04 14:15",
        "O",
        "Soup again? It is the one reliable food in this partnership. I can come after the studio. Please do not stay awake fixing the website.",
      ],
      [
        "2026-02-04 15:58",
        "W",
        "Soup again. Website left unfixed. I'm fixing one typo in the show notes, then the laptop closes. You can hold me to that. Thank you for putting up with me.",
      ],
    ],
  },
  {
    subject: "Transcription: county planning tapes, batch 3",
    with: "Hollis Archive Services",
    mail: [
      [
        "2025-06-26 10:12",
        "O",
        "Hi Wren, batch 3 is up on the shared drive: eleven cassettes from the 1987 planning commission, digitized. Same rates as before. Two of them have a lot of hiss. Deadline flexible, ideally end of July.",
      ],
      [
        "2025-06-26 13:44",
        "W",
        "Hi Hollis! Got them. I love these tapes in a way I can't fully defend. Someone in batch 2 spent nine minutes on the correct height of a hedge and I think about him often.\n\nEnd of July is fine. I'll mark anything inaudible with timestamps rather than guessing.",
      ],
      [
        "2025-07-29 17:20",
        "W",
        'Batch 3 attached. Two tapes had a councilwoman who said "with respect" before every insult, which I\'ve transcribed faithfully. Invoice attached as well.',
      ],
      [
        "2025-07-30 09:05",
        "O",
        "Perfect as always. Paying this week. The hedge man is in batch 4, by the way. He's back.",
      ],
      [
        "2025-07-30 09:31",
        "W",
        "Delighted. Send batch 4 whenever. I'll make tea in his honor.",
      ],
    ],
  },
  {
    subject: "Panel invitation: Northwest Audio Gathering",
    with: "Priscilla Mendez",
    mail: [
      [
        "2025-07-31 11:55",
        "O",
        'Dear Wren, we would love to have you on our October panel, "Small Shows, Big Archives," about independent research podcasting. Forty-five minutes, two other panelists, moderated. A modest honorarium and lunch are included.',
      ],
      [
        "2025-07-31 20:18",
        "W",
        "Hi Priscilla, thank you, this is lovely! I'd be honored. Could my producer, Tess Albright, be credited in the description even if she's not on stage? Nothing I say about archives is true without her.\n\nAlso, is \"lunch\" a sandwich or a sit-down? Asking because I will plan my whole day around this.",
      ],
      [
        "2025-08-01 09:02",
        "O",
        "Absolutely, we'll credit Tess. Lunch is sandwiches, but they are good sandwiches. I'll send the schedule in September.",
      ],
      [
        "2025-09-29 14:40",
        "O",
        "Hi Wren, the schedule is attached. You're on Saturday the 11th at 2:15 PM, Room C. Please send a 60-word bio and a photo by Friday.",
      ],
      [
        "2025-09-29 22:51",
        "W",
        "Bio attached. I got it to 60 words by removing the sentence about the green microphone, which was a sacrifice. Photo attached too (outside the library, approved by my producer).",
      ],
      [
        "2025-10-12 10:23",
        "O",
        "Thank you so much for yesterday. Several people asked for the reading list you mentioned. Would you mind sharing it?",
      ],
      [
        "2025-10-12 12:09",
        "W",
        "Of course! Here it is, in no order:\n\nOral History and the Public Record\nThe Sea Around Us (not about archives, just perfect)\nAny local library's vertical file. Ask a librarian. They know where everything is and they have been waiting for you to ask.\n\nThank you for having me. The sandwiches were, as promised, good.",
      ],
    ],
  },
  {
    subject: "guest lecture? (JOUR 340)",
    with: "Prof. Alan Ruiz",
    mail: [
      [
        "2025-10-02 15:30",
        "O",
        "Hi Wren, my audio journalism students have been listening to Harrow Street all term. Would you be willing to visit the class for an hour in November and talk about interviewing people after a disaster? Zoom is fine.",
      ],
      [
        "2025-10-02 18:04",
        "W",
        "Hi Alan! Yes, happily. In person if you'll have me. I'm better with a room than with a grid of small squares.\n\nThings I'll probably say: ask what name people want used, let silences be silences, and don't treat anyone's worst day as material. Things I'll definitely say: label your files.",
      ],
      [
        "2025-10-03 08:47",
        "O",
        "In person is wonderful. Thursday, November 20, 10 AM? Room 214, the one with the bad projector.",
      ],
      [
        "2025-10-03 09:15",
        "W",
        "Perfect. I'll bring my own HDMI adapter and a healthy fear of the projector.",
      ],
      [
        "2025-11-20 16:22",
        "O",
        "Thank you, the students haven't stopped talking about it. One of them has already renamed every file on her laptop. You've created a monster.",
      ],
      [
        "2025-11-20 18:10",
        "W",
        "This is the proudest I've ever been. Tell her I said dates first. Thank you for having me, it was a joy.",
      ],
    ],
  },
  {
    subject: "ep 3 mix notes (round 2)",
    with: "Jules Chen",
    mail: [
      [
        "2025-09-30 18:22",
        "O",
        "Round 2 of the ep 3 mix is up in the shared folder. I brought the music down 3 dB under the archive tape and evened out the two phone interviews. Loudness is -16 LUFS integrated. Sorry it took longer than I said.",
      ],
      [
        "2025-09-30 20:05",
        "W",
        "No sorry! Listening now with tea. Notes as I go, in order of me noticing them, not importance.",
      ],
      [
        "2025-09-30 20:31",
        "W",
        '06:40: the music swell comes in a breath too early. Let her finish the word "Saturday" first. It\'s a good word, she leans on it.\n\n11:15: I say "anyway" twice in a row. Please cut one. I don\'t need to be documented that thoroughly.',
      ],
      [
        "2025-09-30 21:02",
        "O",
        'Fixed both. For 11:15 I kept the second "anyway" because the first one has a lip smack. Is that ok?',
      ],
      [
        "2025-09-30 21:09",
        "W",
        "Perfect. Lip smacks are the enemy. You're a hero of the republic.",
      ],
      [
        "2025-09-30 21:47",
        "W",
        "19:30: the phone interview sounds like it's coming from inside a cereal box. Is that fixable or is that just his phone?",
      ],
      [
        "2025-09-30 22:10",
        "O",
        "It's his phone. I can take some of the boxiness out around 400 Hz but if I push it more he starts to sound like a robot.",
      ],
      [
        "2025-09-30 22:14",
        "W",
        "Cereal box over robot, always. Take what you can and leave him human.",
      ],
      [
        "2025-10-01 09:38",
        "O",
        "Done. Also there's a sound at 14:02 that might be a dog. Do you want it gone?",
      ],
      [
        "2025-10-01 10:12",
        "W",
        "Is it a dog? I don't remember a dog. Leave it unless it's distracting. If people ask, we'll find out whose dog it is.",
      ],
      [
        "2025-10-01 16:55",
        "O",
        "Final is up. Tess listened on her phone speaker on the bus and approved it. I've labeled it with the date, like the rule.",
      ],
      [
        "2025-10-01 17:20",
        "W",
        "Labeled with the date. Approved on a bus. I'm so proud I could put it on a pillow next to my mom's potato recipe. Thank you, Jules. Go home.",
      ],
    ],
  },
  {
    subject: "Studio B booking change",
    with: "Hawthorne Shared Studios",
    mail: [
      [
        "2025-09-11 12:00",
        "O",
        "Hi Low Tide, a heads-up: Studio B's air handler is being serviced on Tuesday the 16th from 8 AM to noon. Your 1 PM block is unaffected but the room may be warm.",
      ],
      [
        "2025-09-11 12:41",
        "W",
        "Thanks for the warning! Warm is fine. Loud is not. Will the air handler be off by 1? If it's on we'll have to cut it out of every take, and it sings in B flat.",
      ],
      [
        "2025-09-11 13:15",
        "O",
        "It'll be off by noon. The technician has been told about the B flat.",
      ],
    ],
  },
  {
    subject: "Your episode is processing",
    with: "Low Tide Hosting",
    mail: [
      [
        "2025-09-08 21:58",
        "O",
        'Episode "Lights on the Water" uploaded successfully and is processing. It is scheduled to publish on Sep 9, 2025 at 6:00 AM Pacific. You\'ll receive a confirmation when it is live.',
      ],
    ],
  },
  {
    subject: "Download milestone: 10,000",
    with: "Low Tide Hosting",
    mail: [
      [
        "2025-09-26 07:13",
        "O",
        "Congratulations! Season 2 of Low Tide has passed 10,000 downloads. Your most-played day was Tuesday. Top listening apps: Pod Harbor, Basin, browser.",
      ],
      [
        "2025-09-26 08:49",
        "W",
        "Forwarding to Tess with no comment except: !!!!!!!!!\n\n(Sorry, wrong reply button. Hosting team, congratulations to you too, I guess. You hosted it beautifully.)",
      ],
    ],
  },
  {
    subject: "RSS feed warning: missing artwork size",
    with: "Low Tide Hosting",
    mail: [
      [
        "2025-10-13 02:41",
        "O",
        'We detected an issue with your feed: episode artwork for "Nobody Saw Anything" is 1200×1200. Some apps require at least 1400×1400. Your episode is still available.',
      ],
      [
        "2025-10-13 10:26",
        "W",
        "Fixed! Uploaded the bigger one. I apologize to the apps.",
      ],
    ],
  },
  {
    subject: "Episode published",
    with: "Low Tide Hosting",
    folder: "Archive",
    mail: [
      [
        "2025-12-16 06:00",
        "O",
        'Your episode "The Other Body" is now live on all connected apps. Season 2 now has 8 published episodes. Share link included below.',
      ],
    ],
  },
  {
    subject: "Year-end statement",
    with: "Low Tide Hosting",
    folder: "Archive",
    mail: [
      [
        "2026-01-02 05:30",
        "O",
        "Your 2025 summary: 8 episodes published, 41 countries, average listening time 31 minutes. Thank you for making Low Tide with us. Your annual statement is attached.",
      ],
      [
        "2026-01-02 11:17",
        "W",
        "Forty-one countries. Forty-one! Somewhere a person in a country I've never visited listened to me say \"anyway\" eleven times an episode. Thank you, statement. I'll treasure you.",
      ],
    ],
  },
];

const listeners: MailThread[] = [
  {
    subject: "A correction",
    with: "Low Tide listener",
    mail: [
      [
        "2025-09-10 19:40",
        "O",
        "In Episode 1 you call the hardware store on Front Street Dunn's. It was Dunne's, with an e, and before that it was a shoe shop. My father worked the counter there for eleven years.",
      ],
      [
        "2025-09-10 21:03",
        "W",
        "Thank you! The old phone directory agrees with your father. We'll correct the transcript and add a note to the next episode. Would he be willing to tell me about the shop?",
      ],
      [
        "2025-09-11 08:15",
        "O",
        "He would, but not on tape. He gets shy when there's a microphone. He will talk for an hour about nails, though, if you let him.",
      ],
      [
        "2025-09-11 09:32",
        "W",
        "An hour about nails sounds wonderful. We can talk about the counter and the customers. Ordinary memories are evidence too. I can call whenever suits him.",
      ],
      [
        "2025-09-12 16:20",
        "O",
        "He says Sunday afternoon. He has drawn you a map. I am warning you now that the map includes where he bought his favorite boots.",
      ],
      [
        "2025-09-12 17:01",
        "W",
        "The boot shop is welcome. A real town has boot shops. We don't have to erase everything ordinary to explain something terrible. Thank you both.",
      ],
    ],
  },
  {
    subject: "thank you (Harrow Street)",
    with: "Benita Okonjo",
    folder: "Archive",
    mail: [
      [
        "2025-06-29 22:14",
        "O",
        "I just finished Harrow Street. My grandmother's building burned in 1994 and nobody ever made anything about it, so I didn't know other people had that same feeling, the one where you keep smelling smoke years later. Anyway. Thank you. That's all.",
      ],
      [
        "2025-06-30 09:48",
        "W",
        "Benita, thank you for writing this. I've read it three times.\n\nThe smoke feeling is real. Several people from Harrow Street told me the same thing, almost word for word, and we cut most of it because it felt too private. I'm glad it still came through.\n\nI hope your grandmother's building gets its own story one day, told by someone who loves it. It could be you.\n\nWren",
      ],
    ],
  },
  {
    subject: "a statistical question",
    with: "Mitchell Byrne",
    mail: [
      [
        "2025-10-09 23:58",
        "O",
        'Hello. I have been keeping a spreadsheet of how many times you say "okay" per episode. Ep 1: 31. Ep 2: 44. Ep 3: 52. I am not complaining. I just think you should know the trend.',
      ],
      [
        "2025-10-10 10:30",
        "W",
        "Mitchell. Okay.\n\n(53.)\n\nThank you, genuinely, for listening this closely. I'll try to bring it down for episode 4. No promises. If it goes up, please don't tell me the number.",
      ],
      ["2025-10-22 00:16", "O", "Ep 4: 38. Well done."],
    ],
  },
  {
    subject: "is the green microphone for sale",
    with: "pip.audio.collector",
    mail: [
      [
        "2025-09-30 03:12",
        "O",
        "hi i saw the green microphone in your instagram story. what model is it. would you sell it. i collect green audio equipment. i have 14 pieces. i can send photos",
      ],
      [
        "2025-09-30 11:40",
        "W",
        "Hi Pip! I'm sorry to report the green microphone is not for sale. It's family. My producer would sell it in a heartbeat, but she's not on this email.\n\nIt's an old dynamic mic someone painted, I think by hand. Fourteen pieces is extraordinary. You don't need to send photos, but I'm honored you offered.",
      ],
      ["2025-09-30 11:52", "O", "[14 photos attached]"],
    ],
  },
  {
    subject: "a poem about the tide",
    with: "Glenda F.",
    mail: [
      [
        "2025-11-06 14:25",
        "O",
        "Dear Wren, I wrote this after episode 5. You don't have to read it.\n\nThe tide goes out and takes the shouting with it,\nthe tide comes in and brings the quiet back.\nAnd somewhere a woman with a microphone\nwaits for the water to say what it saw.\n\nThat's all. Glenda",
      ],
      [
        "2025-11-07 09:08",
        "W",
        'Glenda, I did read it, and then I read it out loud to my producer, who nodded in the way she reserves for things she actually likes.\n\n"Waits for the water to say what it saw" is going to live in my head for a while. Thank you for this.',
      ],
    ],
  },
  {
    subject: "I saw you at the grocery store",
    with: "anonymous listener",
    mail: [
      [
        "2025-11-29 21:33",
        "O",
        'I think I saw you at the store on Burnside. You were holding two kinds of rice and looking at them for a long time. I recognized your voice when you said "oh come ON" to the rice. I didn\'t say hi because you looked busy. Big fan.',
      ],
      [
        "2025-11-30 10:44",
        "W",
        "Ha! Yes, that was me, and the rice did deserve it.\n\nThank you for listening. In future, it's okay to say hi, I promise I'll be normal about it. Or it's okay not to. Either way, I hope you got the rice you wanted.",
      ],
    ],
  },
  {
    subject: "my cat's opinion",
    with: "Ingrid Solberg",
    mail: [
      [
        "2025-10-26 16:02",
        "O",
        "My cat Biscotti sits on the speaker every time Low Tide is on and only when Low Tide is on. I have tested this with other podcasts. I think he likes your voice. I would like to send you some of his fur as a thank you.",
      ],
      [
        "2025-10-26 19:35",
        "W",
        "Ingrid, please tell Biscotti I'm deeply honored. Please do NOT send me his fur, as much as I appreciate the thought. A photo of him on the speaker would mean just as much and be easier to store.\n\nMy cat used to sit on the router. I think they know where the important machines are.",
      ],
      ["2025-10-26 19:58", "O", "[Photo attached] He is on the speaker now."],
      [
        "2025-10-26 20:20",
        "W",
        "He looks like he's producing the episode. Thank you, this made my week.",
      ],
    ],
  },
  {
    subject: "chowder",
    with: "Ray Delahunt",
    mail: [
      [
        "2025-09-24 18:17",
        "O",
        "In episode 2 you call it \"chowder from a paper cup\" like that's the authentic Maine experience. It's not. A real chowder is served in a bowl, with oyster crackers, at a counter, by somebody who doesn't like you. Respectfully.",
      ],
      [
        "2025-09-24 20:46",
        "W",
        "Ray, I accept your correction. I ate my chowder in a rental car, which I now understand is a crime. I will seek out a counter and a person who doesn't like me next time.",
      ],
      ["2025-09-25 07:30", "O", "Good. Respectfully."],
    ],
  },
  {
    subject: "you got my grandad's name wrong",
    with: "Corey Lindqvist",
    mail: [
      [
        "2025-10-08 12:56",
        "O",
        "Hey, in ep 3 you say the bandleader was Al Lindquist. It's Lindqvist with a v. My grandad. He'd have been annoyed but also thrilled to be on a podcast.",
      ],
      [
        "2025-10-08 13:42",
        "W",
        "Corey, I'm so sorry, and thank you. Fixed in the transcript and the show notes, and we'll say it right in the next episode, with a v, clearly, maybe twice.\n\nIf you have any photos of him with the band and you'd ever want to share, I'd love to see them. No pressure at all.",
      ],
      [
        "2025-10-09 19:20",
        "O",
        "Found one. He's the one with the trombone and the terrible hat.",
      ],
      ["2025-10-09 21:05", "W", "It's a magnificent hat. Thank you, Corey."],
    ],
  },
  {
    subject: "do you ever answer these",
    with: "Teddy Marsh",
    mail: [
      [
        "2025-12-19 00:26",
        "O",
        "Do you ever answer these or is it an intern. If it's an intern hi intern. I listen to your show at night when I can't sleep and your voice is like a lamp left on. Is that weird. Probably",
      ],
      [
        "2025-12-19 11:20",
        "W",
        "It's me! No intern. (We have one, Jules, but he's too busy fixing my mistakes to answer mail.)\n\nNot weird. \"A lamp left on\" is one of the nicest things anyone's said about the show. I hope the nights get easier. If they don't, I hope you've got people. If you're ever in a place where you need someone to talk to, there are lines you can call any time, and they're good at it.\n\nWren",
      ],
    ],
  },
  {
    subject: "Low Tide fan art",
    with: "Juniper Achebe",
    mail: [
      [
        "2026-01-13 17:44",
        "O",
        "Hi! I drew the Low Tide logo as a little harbor with tiny crabs holding microphones. You can use it if you want. No pressure. The crabs are named after kinds of soup.",
      ],
      [
        "2026-01-13 22:30",
        "W",
        "JUNIPER. The crabs. I've printed it and it's on my fridge. Tess (my producer) says the crab with the headphones looks like Jules (our intern), and Jules says that's offensive to the crab.\n\nThank you so much. Can we share it on our page, credited to you?",
      ],
      ["2026-01-14 08:15", "O", "YES!!!"],
    ],
  },
];

const ordinary: MailThread[] = [
  {
    subject: "Your order has shipped",
    with: "Sound Barn",
    folder: "Archive",
    mail: [
      [
        "2025-07-01 13:52",
        "O",
        "Order #SB-20417 has shipped.\n1 × Closed-back studio headphones\n1 × 3 m headphone extension cable\nEstimated delivery: Wednesday. Tracking available in your account.",
      ],
    ],
  },
  {
    subject: "Your trip to Tucson",
    with: "Cascade Air",
    folder: "Archive",
    mail: [
      [
        "2025-06-21 18:03",
        "O",
        "Itinerary for CASTELLANO/WREN\nThu Jul 10 · PDX 7:55 AM → TUS 11:40 AM (local)\nMon Jul 14 · TUS 4:10 PM → PDX 6:15 PM\nSeat 14F / 9C. One personal item included.",
      ],
    ],
  },
  {
    subject: "Your trip to Bangor",
    with: "Cascade Air",
    folder: "Archive",
    mail: [
      [
        "2025-07-27 20:11",
        "O",
        "Itinerary for CASTELLANO/WREN\nFri Aug 15 · PDX 6:40 AM → BOS 3:05 PM · BOS 5:20 PM → BGR 6:35 PM\nTue Aug 19 · BGR 6:50 PM → BOS → PDX 11:58 PM\nSeat 22A / 7D / 18C / 4F.",
      ],
    ],
  },
  {
    subject: "Your reservation at the Gull Point Motor Inn",
    with: "Gull Point Motor Inn",
    folder: "Archive",
    mail: [
      [
        "2025-07-28 09:40",
        "O",
        "Thank you for booking with us! Four nights, Aug 15 to Aug 19. Check-in after 3. Late arrival is fine, the key will be in an envelope taped to the office door. We have free coffee and a very old dog named Admiral who is friendly.",
      ],
      [
        "2025-07-28 12:22",
        "W",
        "Thank you! I'll be arriving late, so the envelope is perfect. Please tell Admiral I'm looking forward to meeting him.",
      ],
      [
        "2025-07-28 14:05",
        "O",
        "Admiral has been informed. He did not react, which is normal for him.",
      ],
    ],
  },
  {
    subject: "Rental receipt",
    with: "Coastline Car Rental",
    folder: "Archive",
    mail: [
      [
        "2025-08-19 17:44",
        "O",
        "Thanks for renting with Coastline. Vehicle: compact (red). 4 days. Fuel returned: full. Mileage: 212. A receipt is attached. Please note a small charge for interior cleaning (sand).",
      ],
      [
        "2025-08-19 18:02",
        "W",
        "Fair. There was a lot of sand. I'm sorry about the sand.",
      ],
    ],
  },
  {
    subject: "Hop card reloaded",
    with: "Hop Fastpass",
    folder: "Archive",
    mail: [
      [
        "2025-10-04 08:17",
        "O",
        "Your Hop card ending 4471 was loaded with $40.00. New balance: $41.25. Thanks for riding.",
      ],
    ],
  },
  {
    subject: "Your order from Powell Street Books",
    with: "Powell Street Books",
    folder: "Archive",
    mail: [
      [
        "2025-11-15 14:29",
        "O",
        "Thanks for your order!\n1 × The Peregrine (used, very good)\n1 × A Field Guide to Getting Lost\n1 × Cat-themed bookmark (gift wrap)\nReady for pickup at the counter.",
      ],
    ],
  },
  {
    subject: "Your Roost order",
    with: "Roost Coffee",
    folder: "Archive",
    mail: [
      [
        "2025-11-03 04:58",
        "O",
        "Your subscription order is on its way: 1 × House Blend, whole bean, 12 oz. Next shipment: Dec 1. Brewing tip of the month: rinse your filter, it really does help.",
      ],
    ],
  },
  {
    subject: "Roost Notes · November",
    with: "Roost Coffee",
    mail: [
      [
        "2025-11-10 07:04",
        "O",
        'ROOST NOTES · NOVEMBER\nThis month: a washed Ethiopian that tastes like peach tea, a dark roast for people who say "just coffee," and our guide to keeping beans fresh (no, not in the freezer). Café hours change for Thanksgiving week.',
      ],
    ],
  },
  {
    subject: "Roost Notes · January",
    with: "Roost Coffee",
    mail: [
      [
        "2026-01-08 07:11",
        "O",
        "ROOST NOTES · JANUARY\nNew year, same beans? Not quite. Our winter decaf is back by popular demand, and our Hawthorne café now opens at 6:30. Thanks for another year of mornings.",
      ],
    ],
  },
  {
    subject: "This week at the library",
    with: "Multnomah County Library",
    mail: [
      [
        "2025-09-19 06:45",
        "O",
        "THIS WEEK AT YOUR LIBRARY\nOral history workshop (Sat 10 AM), seed library swap, and the return of Teen Zine Night. Did you know you can borrow a sewing machine? Now you do.",
      ],
      [
        "2025-09-19 20:12",
        "W",
        "Hello, I'd like to borrow a sewing machine, emotionally. I won't be doing this. Thank you for telling me it's possible.",
      ],
    ],
  },
  {
    subject: "Almost Dinner: 5 soups for people who are tired",
    with: "Almost Dinner",
    mail: [
      [
        "2025-10-16 16:00",
        "O",
        "ALMOST DINNER · WEEKLY\nFive soups for people who are tired: one-pot lentil, tomato and white bean, a miso noodle you can make in ten minutes, the green one, and a chicken soup that forgives you for not having chicken stock.",
      ],
    ],
  },
  {
    subject: "Almost Dinner: the chickpeas everyone's been asking about",
    with: "Almost Dinner",
    mail: [
      [
        "2025-12-11 16:00",
        "O",
        "ALMOST DINNER · WEEKLY\nOur crispy lemon chickpeas have been the most-commented recipe of the year (one reader asked whether eating them cold over the sink affects the nutritional profile; we're choosing to believe this is a joke). Here's a step-by-step with photos.",
      ],
    ],
  },
  {
    subject: "Moon Rabbit: Halloween karaoke",
    with: "Moon Rabbit PDX",
    mail: [
      [
        "2025-10-23 12:30",
        "O",
        "MOON RABBIT · SPOOKY THURSDAY\nCostume karaoke, Oct 30. Best costume wins a pitcher of soda and the right to choose the next song for a stranger. Fries are still terrible. Sign-up from 8.",
      ],
    ],
  },
  {
    subject: "Pearl District Neighbors · December",
    with: "Pearl District Neighbors",
    mail: [
      [
        "2025-12-01 09:00",
        "O",
        "PEARL NEIGHBORS · DECEMBER\nStreet sweeping resumes on the 8th. The holiday food drive box is in the lobby of the community center. Reminder: the hallway lights on our older buildings are the landlord's responsibility, not yours. Report outages.",
      ],
    ],
  },
  {
    subject: "The Room Tone · issue 42: why your interviews sound tired",
    with: "The Room Tone",
    mail: [
      [
        "2025-08-07 10:20",
        "O",
        "THE ROOM TONE · a newsletter for people who record people\nThis week: why your afternoon interviews sound tired (it's the people, not the mic), a quick EQ trick for fridge hum, and reader mail from someone who recorded an entire season inside a wardrobe.",
      ],
    ],
  },
  {
    subject: "The Room Tone · issue 51: in praise of the pause",
    with: "The Room Tone",
    mail: [
      [
        "2025-10-30 10:20",
        "O",
        "THE ROOM TONE\nIn praise of the pause: a short essay on why the silence after a question is often the best part of the tape, plus a reader-submitted list of the strangest background noises ever caught on a recording (number 3: a goose).",
      ],
      [
        "2025-10-30 13:55",
        "W",
        "Hello Room Tone. Submitting for your next list: a neighbor's dog that barked once, at 14:02, and was immediately identified by a commenter. I've never felt so seen by a stranger. Thank you for the newsletter.",
      ],
    ],
  },
  {
    subject: "Your statement is ready",
    with: "Portland Community Credit Union",
    folder: "Archive",
    mail: [
      [
        "2025-11-29 03:00",
        "O",
        "Your November statement for account ending 0921 is ready to view. Paperless statements help us reduce waste. Thank you for banking with us.",
      ],
    ],
  },
  {
    subject: "Electric bill: December",
    with: "Portland General Electric",
    folder: "Archive",
    mail: [
      [
        "2025-12-08 06:12",
        "O",
        "Your December bill is $84.17 and will be paid automatically on Dec 22. Tip: a draft around one window can raise your heating costs by up to 10%.",
      ],
      [
        "2025-12-08 08:40",
        "W",
        "I know about the window. The window knows I know. We're working on it.\n\n(Sorry, I know this is a no-reply address. I just needed to say it to somebody.)",
      ],
    ],
  },
  {
    subject: "Dentist reminder",
    with: "Brightside Dental",
    folder: "Archive",
    mail: [
      [
        "2025-06-16 09:30",
        "O",
        "Reminder: your cleaning is Wednesday, June 18 at 9:20 AM with Dr. Patel. Reply C to confirm. Please arrive 10 minutes early.",
      ],
      [
        "2025-06-16 10:02",
        "W",
        "C! (Is that how this works? Confirming. I'll be there. I've been flossing for nearly four days, I'm practically a professional.)",
      ],
    ],
  },
  {
    subject: "Your coat is ready",
    with: "Alder Street Tailoring",
    mail: [
      [
        "2026-01-28 15:05",
        "O",
        "Hello, your winter coat is ready for pickup. We repaired the pocket seam and replaced two buttons free of charge (they were cracked). Please bring your ticket.",
      ],
      [
        "2026-01-28 16:30",
        "W",
        "Thank you so much, and thank you for the buttons! I'll come by tomorrow afternoon with my ticket, assuming I can find my ticket. I'll find my ticket.",
      ],
    ],
  },
  {
    subject: "Thursday group: snacks this week",
    with: "Marjorie Fenn",
    mail: [
      [
        "2025-10-14 11:25",
        "O",
        'Hello all, I have been told by several people that the shortbread was "a little dry." I accept this feedback with grace. This week I\'m bringing clementines. Nobody can complain about a clementine. Marjorie',
      ],
      [
        "2025-10-14 12:50",
        "W",
        "Marjorie, the shortbread was perfect and anyone who says otherwise can bring the snacks themselves. Clementines are also perfect. You're undefeated.",
      ],
      ["2025-10-14 13:03", "O", "Thank you Wren. Also my dog says hi."],
    ],
  },
  {
    subject: "lost: one blue umbrella",
    with: "Marjorie Fenn",
    mail: [
      [
        "2025-12-12 09:10",
        "O",
        "Hello all, did anyone take home a blue umbrella with a duck handle on Thursday by mistake? No judgment. It was my late husband's and the duck has sentimental value.",
      ],
      [
        "2025-12-12 10:22",
        "W",
        "Marjorie, I'm so sorry, it's me. It was by the door, it was raining, and I didn't look at the handle. I've got it and the duck is safe. I'll bring it Tuesday, dry and with an apology biscuit.",
      ],
      [
        "2025-12-12 10:40",
        "O",
        "Oh thank goodness. You can keep using it until Tuesday. The duck likes an outing.",
      ],
    ],
  },
  {
    subject: "Jules's birthday (secret)",
    with: "Tess Albright",
    mail: [
      [
        "2025-11-25 10:33",
        "O",
        "Jules turns 24 on December 1. I want to get him something for the studio. Not a mug. Not a microphone. Ideas?",
      ],
      [
        "2025-11-25 11:16",
        "W",
        "A label maker. It's practical, it's slightly insulting, and he'll use it every single day. We can pre-label something. \"JULES'S CHAIR.\" \"DO NOT TOUCH (JULES).\" The possibilities are endless.",
      ],
      [
        "2025-11-25 11:40",
        "O",
        "That's perfect. I'll order it. You're in charge of the card.",
      ],
      [
        "2025-11-25 11:41",
        "W",
        "The card will be a masterpiece. Expect a crab.",
      ],
    ],
  },
];

const junk: MailThread[] = [
  {
    subject: "Your account will be suspended in 24 hours",
    with: "Secure Mail Team",
    folder: "Junk",
    mail: [
      [
        "2025-07-19 02:06",
        "O",
        "Dear user, we noticed unusual activity on your mailbox. To avoid suspension, verify your password within 24 hours by clicking the secure link below. Mail Administration Department.",
      ],
    ],
  },
  {
    subject: "Congratulations! You've been selected",
    with: "Rewards Center",
    folder: "Junk",
    mail: [
      [
        "2025-08-30 13:38",
        "O",
        "You have been selected to receive a FREE premium blender. Simply complete our short survey and pay shipping. Offer ends today. Only 3 blenders remaining!!",
      ],
    ],
  },
  {
    subject: "Grow your podcast to 1M listeners FAST",
    with: "PodBoost Agency",
    folder: "Junk",
    mail: [
      [
        "2025-09-14 10:05",
        "O",
        "Hi Low Tide Team, we listened to your show and LOVED it. Our proven system can grow your audience to 1,000,000 listeners in 30 days. Book a free strategy call now. Limited slots.",
      ],
    ],
  },
  {
    subject: "Invoice #88213 overdue",
    with: "Accounts Department",
    folder: "Junk",
    mail: [
      [
        "2025-10-10 04:47",
        "O",
        "Please find attached the overdue invoice. Payment must be made immediately to avoid legal action. Open the attached file to view details. Regards.",
      ],
    ],
  },
  {
    subject: "Exclusive guest opportunity for your show",
    with: "Brand Voices PR",
    folder: "Junk",
    mail: [
      [
        "2025-10-28 09:11",
        "O",
        "Hi there! Our client, a leading voice in artisanal mattress innovation, would be a PERFECT fit for your true crime audience. They have a fascinating story about sleep. Let us know when to schedule!",
      ],
    ],
  },
  {
    subject: "Re: your car's extended warranty",
    with: "Vehicle Service Dept",
    folder: "Junk",
    mail: [
      [
        "2025-11-11 15:52",
        "O",
        "Final notice regarding your vehicle's extended warranty. Our records show your coverage may have lapsed. Reply now to protect your vehicle.",
      ],
    ],
  },
  {
    subject: "Unclaimed package: delivery attempt failed",
    with: "Parcel Notification",
    folder: "Junk",
    mail: [
      [
        "2025-11-24 06:31",
        "O",
        "We attempted to deliver your package but no one was available. A redelivery fee of $1.99 is required. Update your payment information within 48 hours or your package will be returned.",
      ],
    ],
  },
  {
    subject: "Hot new crypto opportunity!!",
    with: "Investor Alerts",
    folder: "Junk",
    mail: [
      [
        "2025-12-05 22:09",
        "O",
        "This coin is about to EXPLODE. Early investors are seeing 400% returns. Don't miss your chance. Not financial advice.",
      ],
    ],
  },
  {
    subject: "Your Microphone Is Out Of Date",
    with: "AudioPro Deals",
    folder: "Junk",
    mail: [
      [
        "2026-01-04 11:48",
        "O",
        "Is your microphone holding you back? Upgrade today and save 70% on studio-grade equipment. Professionals are switching. Are you?",
      ],
    ],
  },
  {
    subject: "Single podcasters in your area",
    with: "MatchCast",
    folder: "Junk",
    mail: [
      [
        "2026-01-22 20:20",
        "O",
        "Meet singles who love podcasts as much as you do! 4 people in Portland viewed your profile this week. Create a free account to see who.",
      ],
    ],
  },
  {
    subject: "Low Tide - collaboration???",
    with: "true.crime.daily.clips",
    folder: "Junk",
    mail: [
      [
        "2025-12-27 13:15",
        "O",
        "yo we run a clips page 2.1M followers. we want to cut ur show into 30 sec videos with dramatic music. we keep the revenue but u get EXPOSURE. dm us",
      ],
    ],
  },
];

export const mailThreads: MailThread[] = [
  ...family,
  ...work,
  ...listeners,
  ...ordinary,
  ...junk,
];
