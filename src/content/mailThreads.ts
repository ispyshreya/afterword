import { retired } from "./retired";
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

const family: (MailThread | null)[] = [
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
    ],
  },
  ...retired(2),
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
    ],
  },
  ...retired(3),
];

const work: (MailThread | null)[] = [
  ...retired(16),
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
    ],
  },
  ...retired(7),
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
    ],
  },
  ...retired(8),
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
  ...retired(1),
];

const listeners: (MailThread | null)[] = [
  ...retired(8),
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
  ...retired(1),
];

const ordinary: (MailThread | null)[] = [
  ...retired(5),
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
  ...retired(6),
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
  ...retired(9),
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
  ...retired(1),
];

const junk: (MailThread | null)[] = [
  ...retired(7),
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
  ...retired(2),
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

/**
 * Every thread still on the device, with its place in the mailbox. Mail ids
 * use that place, so a retired thread (retired.ts) keeps it.
 */
export const mailThreads: (MailThread & { index: number })[] = [
  ...family,
  ...work,
  ...listeners,
  ...ordinary,
  ...junk,
].flatMap((thread, index) => (thread ? [{ ...thread, index }] : []));
