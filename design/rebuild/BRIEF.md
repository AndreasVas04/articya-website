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
| "What we do" (same day, on seeing a white section with text) | Rejected: "a white piece with plain text". Asked for the Earth, layers, an animation that shows the countries the organisation went to. |
| Which countries | There is no exact list. "ArtiCYa goes all over Europe through European programmes, put as many as you want in Europe." So the routes carry no names and claim no list. |

Standing from before and still in force: the visible text is frozen; nothing is invented (no generated people,
no generated activities); the device is the gate, not a report.

## The idea

**The ground is the sky.** Every chapter stands on the real sky colour of its own photograph, and the land
rises out of that sky in planes cut from the photograph itself. Read down the page, the sky moves through one
day — the frames carry their real hours: the valley at 15:35, the dusk vista at 20:13, the lane at first light,
06:30. The page ends on a morning, under "Your adventure starts here."

Once, the page leaves the sky altogether: the cloud that closes the hero is climbed through, and "What we do"
is said from orbit, where all of it shows at once.

The tell-someone sentence: *it's the site where the mountains rise up over the title, and then you come out
of the cloud above the Earth and watch Europe light up while the routes leave Cyprus.*

## Identity

| role | value | where it comes from |
|---|---|---|
| canvas (hero) | `#A9BEE3` | the top of IMG_4585's own sky |
| surface | `#F1F5FA` | cloud: the ground of the reading sections, and what the hero dissolves into |
| ink | `#0F211B` | forest, off-black |
| ink-soft | `#3C5249` | ink, tinted |
| accent | `#F4D35E` | the ring of the logo. A mark only: the dot in the button, a selection colour, the routes and the `+` of the numbers |
| space | `#05080C` | above the cloud. Words on it are set in the surface colour; small labels in the canvas blue |

Display: **Archivo**, width 112–116, weight 700–740, tracking −0.035 to −0.055em, mixed case always
("ArtiCYa" is never upper-cased). Text: **Atkinson Hyperlegible Next** — drawn for legibility first, which is
the organisation's own subject. One paragraph size: 17 / 19 / 20px, line-height 1.5, 44ch.
The logo is set in one colour (ink) through a mask of its own artwork.

## Home, scored

One device per beat, never the same twice running. Only the first two exist yet.

| beat | feeling | device | state |
|---|---|---|---|
| Arrival — "We are ArtiCYa" | lift | pinned depth stage: five planes of one photograph; the land rises, takes the title, and the view drops to the people on the path; a cloud bank carries the frame into the next ground | **built** (`/v2/`) |
| What we do | scale | the orbit act: one ray-cast canvas, a camera on the scroll. Out of the cloud over the Atlantic looking east, back until the planet is whole (title, description), dusk crosses Europe, back down over it, twenty routes leave Cyprus, three numbers | **built** (`/v2/`) |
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

## How the orbit is made

- **Nothing on the planet is drawn.** Day: NASA Blue Marble Next Generation, July, with topography and
  bathymetry. Night: NASA Black Marble 2016, greyscale, 3 km. Weather: NASA Blue Marble cloud cover. All public
  domain. `tools/earth.py` cuts them into a whole-Earth rung at 2048 and a Europe tile (30°W–60°E, 20–75°N) at
  4096×2048 (2048×1024 on a phone); the sources stay in `photo-src/incoming/blue-marble/`, git-excluded.
- **One canvas, three programs.** A full-frame ray cast for the planet: ground, a cloud shell 0.6% above it (so
  the weather slides over the land as the view moves and throws shadows toward the night), air on the limb, the
  terminator, city lights. Ribbons for the routes, each with a faint track on the ground under it so its height
  reads. Discs lying on the sphere for the marks. The grade is in the shader, so it follows the light.
- **The sun moves with the scroll**: from 72°W to 118°W at 20°N, which is late afternoon over Portugal at the
  start and night over all of Europe at the end. The cities come on because the terminator passes them.
- **Words are text and keep their own clock.** Title, description and numbers arrive when their moment in the
  scroll has come and then run by time. The numbers always finish at 20, 500, 15: tied to the scroll they would
  read "13+ projects" to anyone who stopped there.
- **The routes are unnamed**: Cyprus to twenty capitals across Europe, nearest first. They say "across Europe",
  which is what the organisation vouches for; there is no list to draw.
- **The bar is never an opaque bar over the canvas.** It leaves with the hero, returns light-on-dark when the
  cloud has parted, steps aside while the planet fills the frame, and is back when the act lets go.
- `?orbit=0.72` freezes the act at that share of its scroll and pins it to the window; `&t=12` freezes its clock.
- Without WebGL the section is a still of the whole planet under the words. With reduced motion it is two
  still frames (the whole planet with the words; Europe by night with the routes and numbers) and a cut.

## Measured, and how far to trust it

Headless Chromium, software GL — good for geometry and colour, worthless for frame times.

- Worst background the eyebrow and description ever stand on while shown: **6.84:1** (1440×900),
  **6.95:1** (390×664, 375×553), against a 4.5 floor. They step out before the valley's dark trees pass behind them.
- No horizontal overflow at 375×553, 390×664, 1440×900, 1920×1080.
- Reduced motion: no pinned act (hero is one screen), one still frame, no cloud.
- Orbit, words against what is behind them (brightest pixel in each text box, words taken out, ten moments,
  six frames from 375×553 to 1920×1080): worst **4.12:1** for the large numbers (floor 3.0), where the limb's
  glow comes near "500+" at 1440×900; everything else **9.99:1** or better (floor 4.5). The probe was trusted
  because it first failed two states that were wrong: the bar over daylit cloud (1.04:1) and the phone's numbers
  on the limb (1.18:1). Both were then changed.
- Orbit, no horizontal overflow on the same six frames. WebGL 1 draws the same frame as WebGL 2.
- **Not measured:** frame pacing, compositor layers on WebKit, memory under pinch-zoom. Those are the iPhone's
  and native Brave's to answer. The orbit's ray cast is the heaviest thing on the page: its canvas is held to
  5.2 MP on a fine pointer and 3.4 MP on touch, and if scrolling falls under about 42 frames a second it is
  drawn 20% smaller, at most three times, and never grown back. Whether that is ever needed is not known here.

## Open

- Edges of the tree crown are a colour matte, not a true matte: a few roof fragments ride with the crown at its
  right edge. A segmentation model would do this better than thresholds.
- 1920@2x asks for 3916px of land and gets 2880 (ratio 1.36). A 3840 set is a file-size decision.
- No-JS fallback shows sky and words without the land.
- Seen once in headless Chromium (software GL) and never on a device: with an opaque fixed bar over an
  `alpha: false` WebGL canvas, the canvas showed a black band the bar's height along its lower edge. The state
  no longer exists on this page. If a later section puts an opaque bar over a canvas, look for it.
- The cloud map is NASA's 2048 JPEG: the shader gives it a finer edge than it has. NASA publishes an 8192
  version; it would make the weather crisper in the opening view.
- The page ends after the orbit (footer on space). The remaining beats go between them.
