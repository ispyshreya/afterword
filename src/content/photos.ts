import { item } from "./library";
import { ContentItem } from "./types";
import { canon } from "./canon";
const captions = [
  ["coffee", "a coffee I finished while it was still warm. personal growth."],
  [
    "cat",
    "Professor, from the old camera roll. not a thought behind those eyes. except crimes.",
  ],
  ["mic", "the studio. “studio” is doing a lot of work here."],
  [
    "food",
    "dinner from the person who owns three cookbooks and no matching forks.",
  ],
  ["beach", "low tide. everything looks different when the water goes out."],
  ["rain", "Portland doing its one trick."],
  [
    "group",
    "we all look like we’re in a band that only plays songs about rent.",
  ],
  ["chip", "a little circle that weighs more than you’d think."],
  ["sunset", "put the phone away after this. promise."],
  ["doodle", "Tess’s notes are much prettier than mine. deeply unfair."],
];
export const photos: ContentItem[] = Array.from({ length: 137 }, (_, i) => {
  const [scene, caption] = captions[i % captions.length];
  const date =
    scene === "cat"
      ? `2023-${String(1 + (i % 9)).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`
      : `2025-${String(6 + (Math.floor(i / 20) % 7)).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`;
  return item(
    "photo_" + i,
    `IMG_${2300 + i}.png`,
    "Snapshots",
    caption,
    [
      "All",
      "Professor",
      "Low Tide",
      "Favorites",
      "Low Tide",
      "All",
      "Favorites",
      "Favorites",
      "All",
      "Low Tide",
    ][i % 10],
    date,
    0,
    {
      kind: "image",
      scene,
      meta: {
        Camera: "BramblePhone 8",
        Date: date,
        GPS: scene === "beach" ? canon.gps : "45.52310, -122.67650",
        Exposure: "1/125 s · f/2.8",
      },
    },
  );
});
photos.push(
  item(
    "photo_jetty",
    "IMG_0917.png",
    "Snapshots",
    "the jetty, 2025. water looks still in a photo. it wasn’t.",
    "Port Ellery Research",
    "2025-08-19",
    2,
    {
      kind: "image",
      scene: "jetty",
      meta: { Camera: "BramblePhone 8", GPS: canon.gps, Date: "2025-08-19" },
    },
  ),
  item(
    "photo_professor",
    "IMG_2231.png",
    "Snapshots",
    "Professor. the best boy.",
    "Professor",
    "2023-04-11",
    0,
    {
      kind: "image",
      scene: "cat",
      meta: { Camera: "BramblePhone 6", Date: "2023-04-11" },
    },
  ),
  item(
    "photo_lantern",
    "Wharf Row at dusk.png",
    "Snapshots",
    "Lantern Night archive print. somebody held this camera so still.",
    "Port Ellery Research",
    canon.dates.lanternNight,
    2,
    {
      kind: "image",
      scene: "jetty",
      meta: { Camera: "Archive scan", GPS: canon.gps },
    },
  ),
);
