import { item } from "./library";
import { mailThreads } from "./mailThreads";
import { ContentItem } from "./types";

const WREN = "Wren Castellano";

/**
 * Every message in every thread, as Postbox items. Wren's own messages are
 * filed in Sent; everything she received sits in the thread's folder. A
 * reply quotes the message it answers, the way a mail client does.
 */
export const emails: ContentItem[] = mailThreads.flatMap(
  ({ subject, with: other, folder = "Inbox", mail, index: thread }) =>
    mail.map(([sent, sender, body], i) => {
      const fromWren = sender === "W";
      const previous = mail[i - 1]?.[2];
      return item(
        `mail_${thread}_${i}`,
        `${i ? "Re: " : ""}${subject}`,
        "Postbox",
        `From: ${fromWren ? WREN : other}\nTo: ${fromWren ? other : WREN}\nSubject: ${i ? "Re: " : ""}${subject}\n\n${body}${previous ? "\n\n—— Previous message ——\n" + previous : ""}`,
        fromWren ? "Sent" : folder,
        sent.replace(" ", "T") + ":00",
        0,
        { meta: { Device: "Bramble OS Mail", Account: "wren.castellano@" } },
      );
    }),
);
