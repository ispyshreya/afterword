import { item } from "./library";
import { ContentItem } from "./types";
import { canon } from "./canon";
import { addDays } from "./dates";
import { photoCollection, screenshotKinds } from "./photoCollection";

const entries = photoCollection.flatMap(({ scene, captions }) =>
  captions.map((caption, variant) => ({ scene, caption, variant })),
);
const outdoor = new Set(["rain", "beach", "night", "sunset", "group"]);
const locations: Record<string, string[]> = {
  rain: [
    "45.52231, -122.67742",
    "45.51622, -122.65971",
    "45.52911, -122.67503",
  ],
  night: ["45.52003, -122.68122", "45.51786, -122.65384"],
  beach: ["45.89112, -123.96281", "45.99103, -123.92961"],
  sunset: ["45.89203, -123.96115", "45.53302, -122.67410"],
  group: ["45.51421, -122.65471", "45.54101, -122.66638"],
};
// A retired photograph (photoCollection.ts) keeps its number, so every later
// photograph keeps its id, date and metadata.
export const photos: ContentItem[] = entries.flatMap(
  ({ scene, caption, variant }, i) => {
    if (caption === null) return [];
    const screenshot = scene === "screenshot";
    let date =
      scene === "cat"
        ? addDays("2023-01-10", variant * 18 + (variant % 4))
        : scene === "sunset" || scene === "beach"
          ? addDays("2025-06-08", variant * 8 + (scene === "sunset" ? 2 : 0))
          : scene === "rain"
            ? addDays("2025-10-02", variant * 6)
            : addDays("2025-06-04", (i * 31 + variant * 7) % 235);
    if (scene === "apartment" && variant === 0) date = "2025-06-08";
    const hour =
      scene === "night"
        ? 22
        : scene === "karaoke"
          ? 20
          : scene === "sunset"
            ? 20
            : scene === "mic" || scene === "group"
              ? 14
              : scene === "food"
                ? variant === 2
                  ? 19
                  : 12
                : 9 + (variant % 8);
    const time = `${String(hour).padStart(2, "0")}:${String((variant * 13 + i * 7) % 60).padStart(2, "0")}:${String((i * 19) % 60).padStart(2, "0")}`;
    const folder = screenshot
      ? "Screenshots"
      : scene === "cat"
        ? "Professor"
        : scene === "mic"
          ? "Low Tide"
          : i % 4 === 0
            ? "Favorites"
            : "All";
    const dimensions = screenshot
      ? "1280 × 960"
      : i % 5 === 0
        ? "4032 × 2268"
        : "4032 × 3024";
    const sizeKB = screenshot ? 184 + variant * 83 : 1480 + ((i * 173) % 3800);
    const meta: Record<string, string> = {
      Camera: screenshot
        ? "Screen capture"
        : scene === "cat"
          ? "BramblePhone 6"
          : i % 7 === 0
            ? "PocketCam C2"
            : "BramblePhone 8",
      Date: date,
      Time: time,
      Dimensions: dimensions,
      "File size": `${sizeKB} KB`,
      Album: folder,
    };
    if (!screenshot)
      meta.Exposure =
        scene === "night" || scene === "karaoke"
          ? "1/30 s · f/1.8 · ISO 800"
          : outdoor.has(scene)
            ? "1/500 s · f/4 · ISO 100"
            : "1/125 s · f/2.8 · ISO 320";
    if (outdoor.has(scene) && variant % 3 !== 1)
      meta.GPS = locations[scene][variant % locations[scene].length];
    return [
      item(
        "photo_" + i,
        `IMG_${2300 + i}.png`,
        "Snapshots",
        caption,
        folder,
        date,
        0,
        {
          kind: "image",
          sizeBytes: sizeKB * 1024,
          scene,
          meta,
          ...(screenshot ? { sceneVariant: screenshotKinds[variant] } : {}),
        },
      ),
    ];
  },
);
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
