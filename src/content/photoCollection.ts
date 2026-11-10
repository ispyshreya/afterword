import { retired } from "./retired";
/** Ordinary camera-roll captions. No evidence or progression lives here. */
export const photoCollection: {
  scene: string;
  captions: (string | null)[];
}[] = [
  {
    scene: "apartment",
    captions: [
      ...retired(8),
      "laundry day",
      ...retired(3),
      "ten minutes before i made a mess again",
      ...retired(1),
    ],
  },
  {
    scene: "rain",
    captions: [...retired(12)],
  },
  {
    scene: "beach",
    captions: [...retired(8), "cold hands, worth it", "the water today"],
  },
  {
    scene: "coffee",
    captions: [...retired(14)],
  },
  {
    scene: "karaoke",
    captions: [...retired(10)],
  },
  {
    scene: "mic",
    captions: [
      ...retired(2),
      "sound check",
      ...retired(6),
      "all the little lights are on",
      ...retired(2),
    ],
  },
  {
    scene: "food",
    captions: [...retired(3), "a real lunch", ...retired(10)],
  },
  {
    scene: "cat",
    captions: [
      ...retired(4),
      "the face of a cat who has already been fed",
      "professor had other plans",
      ...retired(8),
    ],
  },
  {
    scene: "group",
    captions: [...retired(7), "one for the camera roll", ...retired(2)],
  },
  {
    scene: "night",
    captions: [...retired(3), "last stop before home", ...retired(6)],
  },
  {
    scene: "sunset",
    captions: [...retired(8)],
  },
  {
    scene: "screenshot",
    captions: [...retired(9)],
  },
];

export const screenshotKinds = [
  "recipe",
  "bus",
  "weather",
  "timer",
  "library",
  "shopping",
  "map",
  "music",
  "layout",
];
