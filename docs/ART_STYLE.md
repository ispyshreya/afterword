# AFTERWORD art-next style guide

Standalone, code-drawn replacement artwork. This guide contains no cast names,
identity mappings, plot events or solutions. The asset code preserves the current
IDs. Portrait comparisons and model references belong only in
`audit/screenshots/SPOILERS/art-next/`.

## Grids and scaling

| Context | Native grid | Display rule |
|---|---|---|
| Desktop / utility icon | 32 x 32 | 1x or an integer multiple |
| Title bar / tray / file row | 16 x 16 | Use the separately finished 16px master |
| Small mascot | 24 x 24 | Usually 2x; no fractional resampling |
| Large mascot | 64 x 64 | Separate native geometry, not a scaled 24px bitmap |
| Character portrait | 48 x 48 | 1x, 2x or 3x; legacy painter uses a centered 40 x 48 field |
| Cursor | 32 x 32 | Actual CSS cursor pixels; explicit hotspot per sprite |
| Beach layer | 320 x 180 | All four layers share the grid; integer upscale and offsets |
| Toast avatar surround | 40 x 40 | Transparent 28 x 28 aperture; do not shrink a portrait into it |
| New-item dot | 8 x 8 / 16 x 16 | Separate native masters; no font glyph |

Snap geometry before rasterizing. Never move a pixel outline by half a logical
pixel. `image-rendering: pixelated` and `shape-rendering: crispEdges` are required
but do not replace integer scaling. Keep the entire layer stack at one scale.
Intermediate icon box sizes use centered padding: a 23px box holds a 16px glyph,
a 36px box holds a 32px glyph. Portrait placement remains x=4 in the 48px canvas.

## Outlines and lighting

Use one logical pixel of ink around a 16px icon, usually two around its 32px
version. Retain a one-pixel opening between separate forms. Avoid four-way
diagonal tangles, isolated corner noise and outlines that thicken at a joint.
Use stepped corners rather than blurred rounded rectangles. Contours should
explain the object even if every interior is one flat colour.

Light comes from the top left. Put the brightest patch on a top/left plane,
the base on the front and the plum-mixed shadow on the right/bottom. Metallic
edges may have one short specular segment. Paper has a broad light face and a
single folded corner; cloth gets a collar and at most two folds. Avoid a bright
ring on every edge, which makes the object look inflated.

Portrait outlines are quieter around skin than around hair and clothing.
Preserve skin tone bases; form comes from warm skin shadows and small cream
highlights. Eye whites/highlights are deliberate, not full white ovals. Hair
gets grouped locks, a clear part and two or three broad tonal masses, not noise.

## Palette and ramps

Use `src/styles/tokens.css` as the current source of truth. In particular the
implemented plum is `#5c3f6b`; the older prose specification lists another value.
No existing token file is changed by this branch.

For each base B, `core.ramp(B)` returns these four exact sRGB channel blends,
rounded once to integers:

1. Shadow: mix B toward plum by 30%.
2. Base: B, unchanged.
3. Light: mix B toward cream by 45%.
4. Specular: mix B toward white by 72%.

Use three steps on a 16px object and four only where a material needs the extra
highlight. A light token can omit the specular; a dark token can omit the shadow.
Do not add a fifth shade to hide an unclear contour.

| Token | Base | Normal material / purpose |
|---|---|---|
| cream | #fff6ec | Paper, mascot body, white enamel |
| blush | #f7c6d0 | Cheeks, warm folds, quiet accents |
| lilac | #cdb8f0 | Cool plastic, shadow tint, shell |
| mint | #bde8d4 | Painted metal, containers, positive status |
| sky | #b9ddf5 | Glass, information, water highlights |
| butter | #ffe7a3 | Folder stock, lantern light, small brass details |
| peach | #ffc9a8 | Shell, warm planes, sand |
| ink | #3b2e4a | Silhouettes, facial structure, mechanical divisions |
| plum | #5c3f6b | Form shadow, distant land, secondary contours |
| hotpink | #ff6fa3 | Heart seals and small interface accents |
| blood | #c8243b | Explicit red status dot and controlled late corruption |
| bruise | #2a1b33 | Deep night, hollow shapes, restrained corruption |
| static | #7cffb2 | Reserved terminal/glitch accent; never a decorative halo |

Skin, hair and clothing bases come from the authored portrait specs rather than
being recoloured into a single pastel skin palette. Skin shadows blend toward
warm rose-brown; clothing and hair shadows blend toward ink. These material
ramps keep the authored base visible. The fixed recognition-mark colour is
preserved exactly by the renderer, including in muted print treatments.

## Dithering and texture

No dithering on 16px icons, faces, reading areas or cursor tips. At 32px, one
short bevel or two highlight pixels beats a checkerboard fill. Use sparse,
ordered two-colour dithering only across large wallpaper band transitions and
beam fringes. Keep the pattern stationary relative to the surface; never swap
every other pixel each frame. Sand flecks and rock highlights must form clusters
with quiet space between them. Rain is sparse and belongs to its own layer.

## Corruption

Keep every silhouette, hotspot and important face contour stable. Corruption
changes palette and expression, not object identity or clue importance.

| Level | Art treatment |
|---|---|
| 0 | Clean morning pastels and warm lantern |
| 1 | Same clean masters; no permanent damage glyph |
| 2 | Wallpaper cools gently; stable app silhouettes |
| 3 | Rain and lower waterline; quiet body shading |
| 4 | Dusk option, hollow mascot eyes and small cursor drip |
| 5 | Night option, restrained red light and red lantern variant |

No automatic glitch trigger lives in these assets. Existing accessibility and
story scheduling stays with the game. Hollow-eye frames and red-lantern frames
are separate banks, so integration can follow the existing schedule exactly.
Never put a special halo, glint, badge or richer palette only on evidence.
Reduce Motion holds the first frame and removes bob/travel. Reduce Flashing uses
still or gently changing colours, never alternate bright/dark sprite frames.
The requested red status dot communicates unread state; it is not a plot signal.

## Icon readability at 16 and 32

At 16px, design for one silhouette plus one identifying detail: a folder tab,
heart seal, sail, waveform, calendar rings or keyhole. Keep at least one empty
pixel around the meaningful shape where the silhouette permits. At 32px, keep
that hierarchy and add folds, ribs, bevels or material highlights. The smaller
icon is not a downsample of the larger one.

Review each on cream and ink, at native size and integer magnification. Check
that related icons differ in their large form, not just colour. File-kind
variants keep a paper silhouette; app icons retain their distinct object shape.
The hidden folder uses a dotted inset at full opacity, never faded outlines.
The health icon keeps a high-contrast ECG inside its heart. A red dot has a cream
outer rim so it remains visible on both dark and pastel surfaces.

## Character model sheets

`src/art-next/portraits.ts` provides the fifteen visual models, full existing
seed aliases and the `MODEL_SHEETS` records. Each record specifies face shape,
skin base, hair silhouette/base, brows, eyes, clothing/base and signature details.
The Node preview emits the complete model-reference JSON and comparison pages
only to the private capture directory. Neutral model codes P01-P15 are used on
the sheets; cast labels and correspondence tables are intentionally absent here.

Construction rules for every model:

- Preserve the authored face-width sequence and chin shape. Keep eyes, nose and
  mouth on the existing grid so face comparisons remain reliable.
- Separate hair silhouettes: long hair, bob, bangs/ponytail, receding hair,
  short hair, slick hair and curls must read without colour.
- Keep collars, glasses, earrings, facial hair and small uniform/polo details
  consistent across appearances. Use shading to describe them, not random pixels.
- For authored age variants, retain the specified facial landmarks and permanent
  recognition marks. Change only the authored hair, age lines, presentation and
  clothing. Do not invent new relationships or infer age links from names.
- Muted print portraits keep their intended paper treatment. Recognition marks
  remain at their exact authored coordinates and colour. Do not add marks to a
  model whose spec does not contain them.
- Distinguish expression variants through eye highlights and mouth shape while
  keeping the underlying face unchanged. Keep expression swaps out of normal
  portrait selection until the existing reveal rules request them.

The source keeps named mappings for integration; do not copy that mapping into
README, commit messages or a public sheet. A human artist can refine likeness,
subtle emotion and anatomy after a spoiler-aware review of the private sheets.

## Recurring places and objects

The coast is a calm, continuous horizon with a small distant tower, quiet sea,
wet diagonal shoreline, rounded stones, reflective pools and a little foreground
grass. Top-left highlights tie the stones to icon materials. Keep the desktop
icon field quiet; do not hide important shapes in high-contrast texture.

Four shared-size layers are ordered sky, sea, sand, foreground. The sky contains
the horizon landmark; foreground holds stones, grass, rain and the transparent
light beam. Suggested relative parallax offsets are 0/1/2/4 logical pixels.
The default wrapper composites them without adding a new mouse-follow behavior.
An adapter may apply those offsets later, with edge overscan and integer rounding.

The mascot lantern, shell motif, paper fold, envelope heart, container ribs and
rounded keyhole recur with the same shape language. Lantern light remains a small
bright core with a shaded housing; do not replace it with an unbounded glow.
The toast surround is asset art only. Window chrome, Notebook UI and photos are
outside this branch's scope.

## Animation timing

These are asset/integration timings, not newly wired game behavior. The UI motion
rows follow the existing design. Sprites hold discrete frames; UI transforms can
render at display refresh rate. Preserve the current accessibility variants.

| Element | Timing / fps | Anticipation, easing and overshoot | Reduced Motion |
|---|---|---|---|
| Mascot body | 2px bob / 2400ms | Smooth sine, no rotation | Hold still |
| Lantern idle | Two frames, 180ms each / 5.56fps | No positional flicker | Hold idle0 |
| Blink | 100ms hold, every 3-6s | One closed-eye frame; no opacity flash | Hold idle0 |
| Wave | 110ms/frame / 9.09fps; five-frame sequence | wave0/1/2/1/0; small raised-hand anticipation | Hold wave0 or idle0 |
| Worried / look | State frame | Instant selection; no repeated flashing | Same still state |
| Busy shell | 110ms/frame / 9.09fps | Four quarter-turn frames | Hold first frame |
| Cursor drip | 260ms/frame / 3.85fps | One falling pixel; cursor tip stays fixed | Clean arrow |
| Wallpaper | 6fps pixel redraw | 8s foam/beam cycle; clouds 1px/2s | t=0 and motion=false |
| Window open | 220ms; opacity first 120ms | Scale .85 to1; spring420/26, slight overshoot | <=80ms, no travel/bounce |
| Window close | 140ms | Scale1 to.9, ease-in | <=80ms still fade |
| Minimize | 260ms | Curved flight to taskbar | <=80ms, no flight |
| Maximize/restore | 180ms | Ease-out | <=80ms immediate bounds |
| Window focus | 100ms | Gradient crossfade | <=80ms |
| Drag settle | 2px displacement | Follow1:1, settle after release only | No bounce |
| Icon hover | 90ms | Lift2px; no anticipation delay | Colour change only |
| Icon activate | 180ms | Squash.9 / stretch1.05 / settle1 | <=80ms, no squash |
| Buttons | Direct press | Lift1px hover / down1px press | No travel |
| Menu | 20ms item stagger | Ease-out slide | No slide/stagger |
| Toast | 250ms entry, 5s hold | Ease-out, one small wobble | <=80ms still entry |
| Chat bubble | Spring pop | .6 to1, soft overshoot | <=80ms fade |
| Typing dots | 120ms phase offset | Staggered vertical bob | Static dots |

The artwork ships as frame banks, not self-starting timers. Cursor CSS is an
explicit string export and never injects itself. Wallpaper frame/span caches are
bounded or weakly held; integration must still measure actual game performance.

## Review and handoff

Run only `npx tsx scripts/art-preview.ts` from this clone. It uses pngjs, pure
painters and current source data; it does not start a browser or Electron.
Comparison sheets are in `.scratch/art-next/`, with private portraits under the
specified spoiler root. The manifest records PNG hashes, validated dimensions,
palette keys, ID coverage and cursor hotspots. Existing cursor SVGs are sampled
by the Node preview rasterizer, not browser antialiasing; judge the new artwork's
native grids rather than treating that approximation as a game screenshot.

After changing connected assets, run the project's normal build, tests, routes,
accessibility and performance checks. The standalone preview remains separate
from game validation.

## Camera-roll photographs

Photos use a 160 x 120 logical canvas with integer pixel runs. Keep outlines and
material highlights crisp; use quiet clustered texture, contact shadows and
small top-left highlights instead of noise. Food gets a glazed rim and utensil
glints; recording equipment gets grilles, cables, meters and rack lights.

`photoTreatment` passes the existing camera hour and a caption detail to the
painter. Never change a caption, timestamp or file record to fit the picture.
Morning window light stretches across the floor; afternoon light is shorter;
evening windows use plum/bruise glass and the room cools. Night streets use
small local lamp pools. Screenshots keep their authored variants and no light
tint. Ordinary pictures and important pictures obey the same material rules.

The recurring apartment has its window at (16,12), sofa at (65,56), reading
lamp at (36,45), low table at (49,92) and plant on the right. Camera seeds may
vary leaves and surface details, never move the furniture. The cat keeps the
gray coat, darker forehead/body stripes, cream bib, pink ears/nose and quiet
mint eyes in every pose. Poses can change to match the caption.

Coastal pictures share a horizon at y=46 and the small tower on the left
headland. Keep diagonal wet sand, reflective pools and sparse foreground grass.
The jetty uses the same coast, with timber planks and reflected post shadows;
dusk lanterns are warm points with short reflections. Do not imply corruption
merely because a picture shows a jetty. Its light follows the photograph.

## Shell materials

Chrome uses one cream top-left inset highlight and a quiet plum lower edge.
Console cards use the same bevel with shallow shadows; locked cards have a
recessed face. Use the existing utility icons for card state, with a lock for
unavailable tools. Keep text and focus rings clear of the bevel.

Notebook paper has stationary 28px ruling, a blush left margin, quiet binding
shadow and a small page fold. Keep Caveat handwriting unobscured and preserve
its reading contrast. Never apply grain or random rotation to reading areas.

System toasts place the 24px mascot inside the supplied native 40px frame.
Chat portraits use their native 48px grid with a separate thin surround.
New-item corner markers use the native 16px dot; dense rows use the native 8px
dot. An ancestor's hollow marker remains hollow. Counts stay text, and the
existing accessible descriptions continue to explain every mark.

## Feedback integration

Use the animation timing table above. Window geometry keeps its existing spring
and taskbar flight. Focus crossfades a separate title-bar gradient in 100ms,
including the existing late-level colour ramps and temporary grey state.

Menus ease in over 140ms, with 20ms spacing for their first few items; dialogs
settle over 220ms. A new dot has one small arrival, never a repeating pulse.
Toast text changes restart its 250ms entrance. Tool cards anticipate before
turning and retain readable labels throughout; mint is a solid material tint,
not the terminal's static-green glow. Solves compress and settle once; retries
keep a rose border as well as a diminishing shake.

Boot shell motion anticipates its hinge and settles at its existing final
angle; the progress bar follows existing progress updates. Illustration
entrances have one small overshoot. Do not extend holds, change triggers or
advance story stages for the sake of an animation. Reduce Motion uses still
fades or the existing final pose with no travel/stagger; Reduce Flashing also
holds the boot caret and keeps tool feedback free of brightness cycling.
