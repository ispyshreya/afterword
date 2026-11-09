import { useMemo } from "react";
export const AFTIE = {
  palette: {
    ".": null,
    k: "#3B2E4A",
    w: "#fffaf6",
    p: "#F7C6D0",
    y: "#FFE7A3",
    o: "#d79a62",
  },
  rows: [
    "........kkkkkk..........",
    "......kkwwwwwwkk........",
    ".....kwwwwwwwwwwk.......",
    "....kwwwwwwwwwwwwk......",
    "...kwwwwwwwwwwwwwwk.....",
    "...kwwwwwwwwwwwwwwk.....",
    "..kwwwwwwwwwwwwwwwwk....",
    "..kwwwwwwwwwwwwwwwwk....",
    "..kwwwwwkkwwwwkkwwwk....",
    "..kwwwwwkkwwwwkkwwwk....",
    "..kwwwwwwwwwwwwwwwwk....",
    "..kwwwppwwwwwwppwwwk....",
    "..kwwwppwwwkkwppwwwk....",
    "..kwwwwwwwwwwwwwwwwk....",
    "..kwwwwwwwwwwwwwwwwk....",
    "..kwwwwwwwwwwwwwwwk.kk..",
    "..kwwwwwwwwwwwwwwk.k..k.",
    "..kwwwwwwwwwwwwwwk.kkkk.",
    "..kwwwwwwwwwwwwwwwkoyok.",
    "..kwwwkwwwkwwwkwwwkoyok.",
    "...kwk.kwk.kwk.kwk.oyok.",
    "....k...k...k...k..kkkk.",
    "........................",
    "........................",
  ],
};
/** Aftie with his eyes turned to his left (towards the desktop). */
export const AFTIE_LOOK = {
  ...AFTIE,
  rows: AFTIE.rows.map((row, y) =>
    y === 8 || y === 9 ? "..kwwwwkkwwwwkkwwwwk...." : row,
  ),
};
const cache = new Map<string, string>();
export function PixelSprite({
  sprite = AFTIE,
  size = 48,
  corrupt = false,
}: {
  sprite?: { palette: Record<string, string | null>; rows: string[] };
  size?: number;
  corrupt?: boolean;
}) {
  const src = useMemo(() => {
    const key = JSON.stringify(sprite) + corrupt;
    if (cache.has(key)) return cache.get(key)!;
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 24;
    const ctx = c.getContext("2d")!;
    sprite.rows.forEach((row, y) =>
      [...row].forEach((p, x) => {
        const color = sprite.palette[p];
        if (color) {
          ctx.fillStyle = corrupt && p === "y" ? "#C8243B" : color;
          ctx.fillRect(x, y, 1, 1);
        }
      }),
    );
    if (corrupt) {
      ctx.fillStyle = "#3B2E4A";
      ctx.fillRect(7, 8, 4, 4);
      ctx.fillRect(13, 8, 4, 4);
      ctx.fillStyle = "#fffaf6";
      ctx.fillRect(8, 9, 2, 2);
      ctx.fillRect(14, 9, 2, 2);
      ctx.fillStyle = "#3B2E4A";
      ctx.fillRect(8, 14, 9, 1);
    }
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  }, [sprite, corrupt]);
  return (
    <img
      className="pixel"
      alt="Aftie, the Afterword ghost"
      src={src}
      width={size}
      height={size}
    />
  );
}
export const appNames = [
  "My Files",
  "Recycle Bin",
  "Postbox",
  "Relay",
  "Snapshots",
  "Waveline",
  "Notes",
  "Driftwood",
  "Hearth Home",
  "Pulse",
  "Corkboard",
  "Calendar",
  "MedDrop",
  "Lockbox",
  "Tally",
  "Reel",
  "Notebook",
  "Settings",
  "TIDEPOOL",
];
const shapes: Record<string, string[]> = {
  "Folder Open": [
    "..kkkkkk........",
    "..kyyyykkkkkk...",
    "..kyyyyyyyyyyk..",
    "kkkkkkkkkkkkkkkk",
    ".kyyyyyyyyyyyyk.",
    ".kyyyyyyyyyyyyk.",
    "..kyyyyyyyyyyk..",
    "..kkkkkkkkkkkk..",
  ],
  Drive: [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kllllllllllllk.",
    ".kllllllllllllk.",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwmmk.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
  ],
  "Text File": [
    "...kkkkkkkk.....",
    "...kwwwwwwkk....",
    "...kwkkkkwwkk...",
    "...kwwwwwwwwk...",
    "...kwkkkkkkwk...",
    "...kwwwwwwwwk...",
    "...kwkkkkkkwk...",
    "...kkkkkkkkkk...",
  ],
  "Audio File": [
    "...kkkkkkkk.....",
    "...kwwwwwwkk....",
    "...kwwwkkkwwk...",
    "...kwwwkwwkwk...",
    "...kwwwkwwwwk...",
    "...kwkkkwwwwk...",
    "...kwkkkwwwwk...",
    "...kkkkkkkkkk...",
  ],
  "Image File": [
    "...kkkkkkkkkk...",
    "...kllllllyyk...",
    "...kllllllyyk...",
    "...klllmllllk...",
    "...kllmmmlllk...",
    "...kmmmmmmmlk...",
    "...kmmmmmmmmk...",
    "...kkkkkkkkkk...",
  ],
  PDF: [
    "...kkkkkkkk.....",
    "...kwwwwwwkk....",
    "...kppppppwwk...",
    "...kpwpwppwwk...",
    "...kppppppwwk...",
    "...kwkkkkkkwk...",
    "...kwwwwwwwwk...",
    "...kkkkkkkkkk...",
  ],
  Sheet: [
    "...kkkkkkkkkk...",
    "...kmmmmmmmmk...",
    "...kkkkkkkkkk...",
    "...kwkwwkwwwk...",
    "...kkkkkkkkkk...",
    "...kwkwwkwwwk...",
    "...kkkkkkkkkk...",
    "................",
  ],
  Program: [
    ".kkkkkkkkkkkkk..",
    ".kppppppppppkk..",
    ".kkkkkkkkkkkkk..",
    ".kwwwwwwwwwwwk..",
    ".kwkkwwwwwwwwk..",
    ".kwwwwwkkkkwwk..",
    ".kwwwwwwwwwwwk..",
    ".kkkkkkkkkkkkk..",
  ],
  Wifi: [
    "................",
    "....kkkkkkkk....",
    "..kk........kk..",
    ".k...kkkkkk...k.",
    "....k......k....",
    "......kkkk......",
    ".......kk.......",
    "................",
  ],
  Volume: [
    "................",
    "......k.........",
    ".....kk...k.....",
    "..kkkwk....k....",
    "..kwwwk..k.k....",
    "..kkkwk....k....",
    ".....kk...k.....",
    "......k.........",
  ],
  Battery: [
    "................",
    ".kkkkkkkkkkkk...",
    ".kmmmmmmmmwwkk..",
    ".kmmmmmmmmwwkk..",
    ".kmmmmmmmmwwkk..",
    ".kkkkkkkkkkkk...",
    "................",
    "................",
  ],
  "Hearth Home": [
    ".......kk.......",
    ".....kkyykk.....",
    "...kkyyyyyykk...",
    ".kkyyyyyyyyyykk.",
    "...kyyyyyyyyk...",
    "...kyykkkkyyk...",
    "...kyykllkyyk...",
    "...kkkkkkkkkk...",
  ],
  Pulse: [
    "..kkk....kkk....",
    ".kpppk..kpppk...",
    "kpppppkkpppppk..",
    "kpppppkppppppk..",
    ".kppkwwkppppk...",
    "..kwwppwkwpk....",
    "...kppppppk.....",
    "....kkkkkk......",
  ],
  Driftwood: [
    ".......k........",
    "......kwk.......",
    ".....kwwk.......",
    "....kwwwk.......",
    "...kkkkkk.......",
    "..klllllllllk...",
    "...klllllllk....",
    "....kkkkkkk.....",
  ],
  Calendar: [
    "..k........k....",
    ".kkkkkkkkkkkkk..",
    ".kpppppppppppk..",
    ".kkkkkkkkkkkkk..",
    ".kwwkwwkwwkwwk..",
    ".kwwkwwkwwkwwk..",
    ".kwwkwwkwwkwwk..",
    ".kkkkkkkkkkkkk..",
  ],
  Corkboard: [
    ".kkkkkkkkkkkkk..",
    ".kyyyyyyyyyyyk..",
    ".kywwwwkwwwwyk..",
    ".kywwwwkwwwwyk..",
    ".kyyppppppyyyk..",
    ".kywwwwkwwwwyk..",
    ".kywwwwkwwwwyk..",
    ".kkkkkkkkkkkkk..",
  ],
  MedDrop: [
    ".....kkkkkk.....",
    ".....kllllk.....",
    "....kkkkkkkk....",
    "....kwwwwwwk....",
    "..wwkwwppwwkww..",
    ".wwwkwwppwwkwww.",
    "..wwkwwwwwwkww..",
    "....kkkkkkkk....",
  ],
  Tally: [
    ".kkkkkkkkkkkkk..",
    ".kmmmmmmmmmmmk..",
    ".kkkkkkkkkkkkk..",
    ".kwkwwkwwkwwwk..",
    ".kkkkkkkkkkkkk..",
    ".kwkwwkwwkwwwk..",
    ".kwkwwkwwkwwwk..",
    ".kkkkkkkkkkkkk..",
  ],
  Reel: [
    ".kkkkkkkkkkkkk..",
    ".kwwkkkkkkkwwk..",
    ".kkkkkllkkkkkk..",
    ".klllkwlkllllk..",
    ".klllkwwkllllk..",
    ".klllkwlkllllk..",
    ".kwwkkkkkkkwwk..",
    ".kkkkkkkkkkkkk..",
  ],
  TIDEPOOL: [
    "....kkkkkkkk....",
    "..kkllllllllkk..",
    ".kllklklklklllk.",
    "kllllklklklllllk",
    ".kllllllllllllk.",
    "..kkllllllllkk..",
    "....kkkyyykk....",
    "......kkkk......",
  ],
  "My Files": [
    "..kkkkkk........",
    "..kyyyykk.......",
    "kkkkkkkkkkkkkk..",
    "kyyyyyyyyyyyyk..",
    "kyyyyyyyyyyyyk..",
    "kyyyyyyyyyyyyk..",
    "kyyyyyyyyyyyyk..",
    "kkkkkkkkkkkkkk..",
  ],
  Postbox: [
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwkwwwwwwwwkwk.",
    ".kwwwkwwwwkwwwk.",
    ".kwwwwwppwwwwwk.",
    ".kwwwwppppwwwwk.",
    ".kkkkkkkkkkkkkk.",
  ],
  // The taskbar's pin spot: a pink thumbtack.
  Pin: [
    ".....kkkkkk.....",
    "....kppppppk....",
    "....kppwpppk....",
    ".....kppppk.....",
    "...kkkkkkkkkk...",
    "...kppppppppk...",
    "....kkkkkkkk....",
    ".......kk.......",
  ],
  // The supervisor chat: a lilac bubble with a small heart, tail to the left.
  Chat: [
    "..kkkkkkkkkkkk..",
    ".klllpplppllllk.",
    ".klllpppppllllk.",
    ".kllllppplllllk.",
    ".klllllpllllllk.",
    ".kkkkkkkkkkkkkk.",
    "..kkk...........",
    "..k.............",
  ],
  Relay: [
    ".kkkkkkkkkkkkk..",
    ".kmmmmmmmmmmmk..",
    ".kmmkkmkkmkkmk..",
    ".kmmmmmmmmmmmk..",
    ".kkkkkkmmmmmmk..",
    "......kmmkkkkk..",
    "......kmk.......",
    "......kk........",
  ],
  Snapshots: [
    ".kkkkkkkkkkkkk..",
    ".kwwwwwwwwwwwk..",
    ".kwlllllllllwk..",
    ".kwllllyllllwk..",
    ".kwllmmmllllwk..",
    ".kwmmmmmmmmmwk..",
    ".kwwwwwwwwwwwk..",
    ".kkkkkkkkkkkkk..",
  ],
  Notes: [
    "..kkkkkkkkkkk...",
    "..kyyyyyyyyyk...",
    "..kykkkkkkyyk...",
    "..kyyyyyyyyyk...",
    "..kykkkkkkyyk...",
    "..kyyyyyyyyyk...",
    "..kykkkkkkyyk...",
    "..kkkkkkkkkkk...",
  ],
  Lockbox: [
    ".....kkkkkk.....",
    "....kllllllk....",
    "....klkkkklk....",
    "...kkkkkkkkkk...",
    "...kyyyyyyyyk...",
    "...kyyykkyyyk...",
    "...kyyykkyyyk...",
    "...kkkkkkkkkk...",
  ],
  Waveline: [
    "....kkkkkkkk....",
    "...kllllllllk...",
    "..klkkkkkkkklk..",
    "..klk......klk..",
    ".kllk..k...kllk.",
    ".kllk.kkk..kllk.",
    ".kllk..k...kllk.",
    "..kk........kk..",
  ],
  "Recycle Bin": [
    "....kkkkkkkk....",
    "...kmmmmmmmmk...",
    "..kkkkkkkkkkkk..",
    "...kmkmmmmkmk...",
    "...kmkmmmmkmk...",
    "...kmkmmmmkmk...",
    "...kmmmmmmmmk...",
    "....kkkkkkkk....",
  ],
};
/** Icon for a file of the given kind in the file explorer. */
export function fileIconName(kind: string | undefined): string {
  return (
    (
      {
        folder: "My Files",
        audio: "Audio File",
        image: "Image File",
        video: "Reel",
        pdf: "PDF",
        sheet: "Sheet",
        encrypted: "TIDEPOOL",
        app: "Program",
        drive: "Drive",
      } as Record<string, string>
    )[kind ?? ""] ?? "Text File"
  );
}
export function Icon({ name, size = 32 }: { name: string; size?: number }) {
  const base =
    shapes[name] ||
    shapes[
      name === "Notebook"
        ? "Notes"
        : name === "TIDEPOOL"
          ? "Lockbox"
          : name === "Driftwood"
            ? "Snapshots"
            : name === "Document"
              ? "Text File"
              : "My Files"
    ];
  const rows = [
    ...Array(4).fill("................"),
    ...base,
    ...Array(4).fill("................"),
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rows.flatMap((r, y) =>
        [...r].map((p, x) =>
          p === "." ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              fill={
                (
                  {
                    k: "#3B2E4A",
                    y: "#FFE7A3",
                    w: "#FFF6EC",
                    l: "#CDB8F0",
                    m: "#BDE8D4",
                    p: "#FF6FA3",
                  } as Record<string, string>
                )[p]
              }
            />
          ),
        ),
      )}
    </svg>
  );
}
