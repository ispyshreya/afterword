export type EndingId = "E0" | "A" | "B" | "C" | "D";
export const endings: Record<
  EndingId,
  { title: string; hint: string; cards: string[] }
> = {
  E0: {
    title: "Closed",
    hint: "Trust the official channel.",
    cards: [
      "Thank you, 0419. Really. We’ll take it from here.",
      "Podcast Producer Arrested; Revealed to Be Missing Maine Teen",
      "Case EXEC-0419 closed. Device wiped.",
      "Callie’s recording was never found.",
    ],
  },
  A: {
    title: "Gentle Goodbye",
    hint: "Finish the assignment.",
    cards: [
      "You did right by her, kid.",
      "$500 diligence bonus added to your contractor account.",
      "Low Tide Episode 9 Will Not Air, Family Says",
      "Tess Albright leaves Portland",
      "Owen Brandt sworn in as Hancock County Sheriff.",
    ],
  },
  B: {
    title: "Dead Air",
    hint: "Make some noise.",
    cards: [
      "Late Podcaster’s Notes Accuse Tech CEO",
      "Afterword: ‘Baseless theories from a troubled woman’",
      "Kessler attorneys threaten suit",
      "Afterword announces leadership transition",
      "Former Afterword staffer Marcus Hale could not be reached.",
      "Some of it got out. Not enough. Callie stayed hidden.",
    ],
  },
  C: {
    title: "Low Tide",
    hint: "Listen. Then let someone else listen.",
    cards: [
      "Hancock County reopens 2009 drowning of union organizer Tomás Reyes",
      "Jail log in 2010 death of Eli Voss unsealed",
      "Former corrections officer arrested at Portland airport",
      "Afterword CEO Daniel Kessler resigns",
      "Woman missing since 2009 walks into Port Ellery sheriff’s office.",
    ],
  },
  D: {
    title: "Afterword",
    hint: "Finish what two people started.",
    cards: [
      "Hancock County reopens 2009 drowning of union organizer Tomás Reyes",
      "Jail log in 2010 death of Eli Voss unsealed",
      "Former corrections officer arrested at Portland airport",
      "Afterword CEO Daniel Kessler resigns",
      "Woman missing since 2009 walks into Port Ellery sheriff’s office.",
    ],
  },
};
/** Wren's voice when the message goes without the recording. */
export const sendRefusal = "he needs to hear her. attach the recording.";
export function chooseEnding(
  action: "timer" | "handover" | "press" | "owen",
  attached: boolean,
  priyaNotesFound: number,
  killedOwnAfterglow: boolean,
): EndingId | null {
  if (action === "timer" || action === "handover") return "A";
  if (action === "press") return "B";
  if (!attached) return null;
  return priyaNotesFound === 3 && killedOwnAfterglow ? "D" : "C";
}
