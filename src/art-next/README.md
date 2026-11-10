# art-next: standalone replacement artwork

All assets are code-drawn and use `{ palette: Record<string, string | null>,
rows: string[] }`. A dot is transparent. Game modules now import these assets;
the original procedural sources remain available for comparison previews.
This library supplies the replacement masters. Photo and shell finishing live
in the game painters and styles, documented in `docs/ART_STYLE.md`. No external
images or downloaded artwork are used.

Read `docs/ART_STYLE.md` for grid, lighting, palette and motion rules. Keep
portrait code/visual comparisons private: they can disclose visual connections.
Named seed IDs remain in source for compatibility; they are not listed here.

## Replacement map

| New file | Replaces / exports |
|---|---|
| `core.ts` | Shared Sprite type, token ramps, integer raster helpers and SVG serialization; no existing game dependency |
| `icons.ts` | 58 exact/compatible app, file, tray, folder and tool IDs at native16 and32; ICONS_16, ICONS_32, ICON_IDS, icon, appNames, fileIconName |
| `Icon.tsx` | Existing Icon name/size API; integer-scaled SVG with centered padding for intermediate box sizes |
| `aftie.ts` | AFTIE/AFTIE_LOOK and AFTIE_24/AFTIE_64; eight poses at each size in clean, hollow and red-lantern banks; explicit timing metadata |
| `PixelSprite.tsx` | Existing PixelSprite props and icon/mascot exports, with integer-fit rendering; no animation scheduling |
| `portraits.ts` | Existing drawPortrait/faceRows/shade/hashedSpec/types/recognition-mark exports; PORTRAITS aliases, portraitSprite and private model-reference metadata |
| `cursors.ts` | Six cursor states, busy/drip frame arrays, hotspots and opt-in CSS generator; no event listeners or timers |
| `beach.ts` | paintBeach/mixColor/BeachPhase compatibility, four 320x180 Sprite layers, six levels and four times of day |
| `Wallpaper.tsx` | Existing default Wallpaper and named DawnWallpaper props/exports; six-fps compositing, paused/motion support |
| `notifications.ts` | TOAST_AVATAR_FRAME, NEW_ITEM_DOT_8, NEW_ITEM_DOT_16 and NEW_ITEM_DOT artwork only |

## Integration map (applied on master)

These steps are applied on master. Keep game scheduling, accessibility state
and reveal rules with their existing owners when changing an asset.

**Icons and mascot renderer:** for an importing module directly inside `src/`,
replace its import source `./engine/sprites/PixelSprite` with
`./art-next/PixelSprite`, keeping the imported symbols. For nested callers use
the equivalent relative path. Icon and PixelSprite keep their existing props.
To adopt just one sprite, import `AFTIE` or `AFTIE_LOOK` from `art-next/aftie`
and pass it to the existing sprite prop. The old renderer is fixed to24x24, so
64px assets require the new renderer. The new renderer does not start timers.
For idle/blink/wave scheduling choose the exported bank and use the existing
game animation/accessibility state. `corrupt` maps known24/64 clean or hollow
frames to the red-lantern bank; use a hollow bank explicitly for that appearance.
Sub24 default rendering uses the16px mascot icon. Custom sprite requests cannot
shrink below their native grid; intermediate sizes receive centered padding.

**Portrait painter:** in `src/engine/procedural/Scene.tsx`, change only
`import { drawPortrait } from "./portrait"` to
`import { drawPortrait } from "../../art-next/portraits"`. Keep the existing
content-driven `portraitSpec` lookup, x=4 offset, visibility/reveal rules and
Portrait component. The new function retains the40x48 coordinate contract.
Other direct painter consumers can change that import source in the same way.
For a standalone48x48 sprite use `portraitSprite(existingSeed)` or
`PORTRAITS[existingSeed]`. `PORTRAIT_ENTRIES` indexes fifteen distinct authored
model states; `PORTRAITS` retains all existing aliases. No identity mapping or
reveal schedule should be added to the UI as part of an art swap.

**Wallpaper:** in a module directly under `src/`, change
`./engine/procedural/Wallpaper` to `./art-next/Wallpaper`, retaining default
Wallpaper and named DawnWallpaper imports. In `Scene.tsx`, the painter import
can instead change from `./Wallpaper` to `../../art-next/beach`. The signature
`paintBeach(ctx, level, t, phase?)` is unchanged; t is seconds. The public wrapper
re-exports that painter, mixColor, BeachPhase and layer helpers. The pure module
is deliberately named `beach.ts` so Windows cannot confuse it with
`Wallpaper.tsx` during extension resolution.

For independent layer adoption, call
`createBeachLayers(level, t, phase?, timeOfDay?)`, then draw sky, sea, sand and
foreground in `BEACH_LAYER_ORDER` using `paintBeachLayer`. All are transparent
320x180 grids; sky is opaque where it covers the backdrop. `BEACH_TIMES` is
dawn/day/dusk/night. Omit the time argument to follow the level's default.
An explicit phase overrides time-of-day daylight; tide retains the old phase
input. `BEACH_PARALLAX` provides0/1/2/4 relative offsets, but no pointer listener
or camera behavior is installed. Use edge overscan before enabling parallax.

**Cursors:** the current artwork is embedded in CSS, so a painter import alone
cannot replace it. Keep `src/engine/os/cursors.ts` and its state/timers. Import
`cursorCss` from `art-next/cursors` in the integration stylesheet loader and
append its returned CSS after the current cursor rules, or copy the returned
rules into the integration stylesheet. Nothing is injected on import.
`cursorValue(asset)` returns the complete URL/hotspot/fallback value. Busy and
drip frames match the current data-busy/data-drip0-3 attributes. The stylesheet
also supports data-dragging and the reduced-motion override. Native hotspots
are arrow/drip3,2; hand14,3; I-beam14,16; busy/drag16,16. Existing resize cursors
are outside this replacement set and stay with the OS layer.

**Notification art:** there is no existing standalone avatar-frame/dot export to
swap. Import these Sprite values into the future toast renderer and draw them
using its normal sprite adapter. The frame is40x40 with a transparent28x28
opening at6,6; use it around an existing28px avatar or separately outside a
native portrait, rather than shrinking a48px portrait nonintegrally. The status
dot has8/16px masters. This adds no unread-state logic, toast text or layout.

## Node preview

From this clone:

```powershell
npx tsx scripts/art-preview.ts
```

The script uses pngjs already in the lockfile. It renders all asset families,
all24 wallpaper level/time combinations, mascot/cursor frame strips and current
comparisons. It validates native dimensions, palette entries, all existing
icon/portrait aliases, added-source syntax/types and cursor hotspots. It never starts the
game, Electron, a browser, build, route scripts or the test suite.

- Safe comparison sheets and neutral manifest: `.scratch/art-next/`.
- Private portraits and complete model references:
  `audit/screenshots/SPOILERS/art-next/`.
- Both capture locations stay out of commits; private output gets a local git
  exclude entry without editing the shared `.gitignore`.

Current icons are read from their actual row arrays. Current portrait/beach
comparisons use the pure existing painters. Current cursor CSS SVG is rasterized
by a small deterministic Node path sampler, so its stroke edges approximate the
browser output. Existing fallback icons are identified on the sheets. Families
without a current standalone asset are labeled accordingly.

The contact sheets were visually reviewed and refined. These checks establish
art-data integrity, not game integration correctness or performance. Run normal
game validation after connecting the assets in a later checkout. A human artist
would add value for subtle portrait expression, likeness and longer character
acting; none is required to render the supplied complete asset set.
