# Rebuild — brief

Self-authored under explicit creative delegation (Andreas, 2026-12-11). The live site and `main` are not
touched by any of this: the rebuild lives on `rebuild/v2` and is judged on its preview URL, on the iPhone,
before anything moves.

## What was decided, in the owner's words

| question | answer |
|---|---|
| How scroll-driven | "All three combined, I don't want to set limits. Be creative wherever possible, make every part different." |
| Identity | New identity. New palette, new typefaces, new manner. The dark pine world goes. |
| What may be done to the photographs | Cut into planes, motion on landscapes, atmosphere as separate layers. **No retouching.** |
| Where it is built | In the cloud, on a separate branch, one preview URL per step. |
| Hero order (same day, on seeing the first proof) | The title first, at the top — it is the organisation's name — then the description. |

Standing from before and still in force: the visible text is frozen; nothing is invented (no generated people,
no generated activities); the device is the gate, not a report.

## The idea

**The ground is the sky.** Every chapter stands on the real sky colour of its own photograph, and the land
rises out of that sky in planes cut from the photograph itself. Read down the page, the sky moves through one
day — the frames carry their real hours: the valley at 15:35, the dusk vista at 20:13, the lane at first light,
06:30. The page ends on a morning, under "Your adventure starts here."

The tell-someone sentence: *it's the site where the mountains rise up over the title and you end up on the path
with them.*

## Identity

| role | value | where it comes from |
|---|---|---|
| canvas (hero) | `#A9BEE3` | the top of IMG_4585's own sky |
| surface | `#F1F5FA` | cloud: the ground of the reading sections, and what the hero dissolves into |
| ink | `#0F211B` | forest, off-black |
| ink-soft | `#3C5249` | ink, tinted |
| accent | `#F4D35E` | the ring of the logo. A mark only: the dot in the button, a selection colour |

Display: **Archivo**, width 112–116, weight 700–740, tracking −0.035 to −0.055em, mixed case always
("ArtiCYa" is never upper-cased). Text: **Atkinson Hyperlegible Next** — drawn for legibility first, which is
the organisation's own subject. One paragraph size: 17 / 19 / 20px, line-height 1.5, 44ch.
The logo is set in one colour (ink) through a mask of its own artwork.

## Home, scored

One device per beat, never the same twice running. Only the first two exist yet.

| beat | feeling | device | state |
|---|---|---|---|
| Arrival — "We are ArtiCYa" | lift | pinned depth stage: five planes of one photograph; the land rises, takes the title, and the view drops to the people on the path; a cloud bank carries the frame into the next ground | **built** (`/v2/`) |
| What we do | clarity | still ground, one entrance, three real numbers that count once | **built** as a first pass |
| Youth Exchanges / Training Courses | choice | lateral: the page turns sideways between two rooms, each photograph a standing print | planned |
| What you gain | appetite | typographic: four lines at title scale on a golden-hour ground | planned |
| "Your adventure starts here." — **the peak** | a beginning | second depth stage: dusk to first light under the hand | planned |

## How the depth is made

- **One photograph, five planes** (far range, front ranges, valley, the near ridge with the tree and the
  walkers, the ferns), plus its sky. `tools/seams.py` finds the silhouettes; `tools/planes.py` writes the planes.
- **Every colour pixel is the photograph's own.** Only alpha is computed. Recomposited at rest, sky and land at
  one scale (the desktop arrangement), the result differs from the original in 513 of 11,059,200 pixels (max
  15.7 levels, all in the sky's feather above the far range). On a phone the sky is the same sky, set larger
  than the land so it fills the frame above the title.
- **Planes only ever rise relative to the plane behind.** A nearer plane moving up can only cover more, so
  nothing behind it ever has to be painted in. That is how "no retouching" and "depth" are both true.
- **One canvas.** All planes, the mist between them and the cloud bank are drawn into a single WebGL surface.
  The sky is a plain image; the title is real text between the sky and the canvas, so the land hides it for real.
- The walkers stay whole: the fern plane's edge is held below the lowest thing in each column that is not fern.

## Measured, and how far to trust it

Headless Chromium, software GL — good for geometry and colour, worthless for frame times.

- Worst background the eyebrow and description ever stand on while shown: **6.84:1** (1440×900),
  **6.95:1** (390×664, 375×553), against a 4.5 floor. They step out before the valley's dark trees pass behind them.
- No horizontal overflow at 375×553, 390×664, 1440×900, 1920×1080.
- Reduced motion: no pinned act (hero is one screen), one still frame, no cloud.
- **Not measured:** frame pacing, compositor layers on WebKit, memory under pinch-zoom. Those are the iPhone's
  and native Brave's to answer.

## Open

- Edges of the tree crown are a colour matte, not a true matte: a few roof fragments ride with the crown at its
  right edge. A segmentation model would do this better than thresholds.
- 1920@2x asks for 3916px of land and gets 2880 (ratio 1.36). A 3840 set is a file-size decision.
- No-JS fallback shows sky and words without the land.
