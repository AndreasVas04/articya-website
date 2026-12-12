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
| On seeing the orbit act (12 Dec) | Four things. The logo must be the official one, as it was. The hero's cuts must be perfect (the tree carried part of a house). After the hero the transition took too long: "an all-white screen, not smooth at all". "What we do" beside the Earth "looks very plain", and scrolling again only for three numbers to appear "is pointless"; "mediocre work, continue with better thinking, more creativity". |
| The logo's ground (12 Dec) | Shown it on a pine disc, on a white disc and bare on the sky, he chose **bare**: the file exactly as it is, with the wordmark beside it as on the live site. |
| Tools (12 Dec) | "Use as much usage and as many agents as needed … Figma, Figma Weave." Each Weave run is still quoted and approved before it runs. |

Standing from before and still in force: the visible text is frozen; nothing is invented (no generated people,
no generated activities); the device is the gate, not a report.

## The idea

**The ground is the sky.** Every chapter stands on the real sky colour of its own photograph, and the land
rises out of that sky in planes cut from the photograph itself. Read down the page, the sky moves through one
day — the frames carry their real hours: the valley at 15:35, the dusk vista at 20:13, the lane at first light,
06:30. The page ends on a morning, under "Your adventure starts here."

Once, the page leaves the ground altogether: the land falls away under the view, the view rises over a sea of
cloud and out over Cyprus, and "What we do" is said from orbit, where all of it shows at once.

The tell-someone sentence: *it's the site where the mountains rise up over the title, then the ground drops away,
you fly up over the clouds to Cyprus and watch Europe light up while the routes leave Cyprus.*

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
The logo is the organisation's file as it is, with no ground behind it, 44px high on phones and 56px on desktop,
and the wordmark "ArtiCYa" beside it as the live site sets it (the word steps out on phones under 480px).

## Home, scored

One device per beat, never the same twice running. Only the first two exist yet.

| beat | feeling | device | state |
|---|---|---|---|
| Arrival — "We are ArtiCYa" | lift | pinned depth stage: five planes of one photograph; the land rises, takes the title, and the view drops to the people on the path | **built** (`/v2/`) |
| the lift-off | flight | the land falls away under the view as one piece; behind it a film made for the page rises over a sea of cloud, the cloud breaks and Cyprus is under it; on the film's last frame our own Earth takes over and climbs to Europe | **built** (`/v2/`) |
| What we do | scale | Europe from orbit at dusk, the words and numbers in the dark above the horizon from the moment the view settles; night falls across Europe, routes leave Cyprus, each country they reach turns gold through its own lights | **built** (`/v2/`) |
| Youth Exchanges / Training Courses | choice | lateral: the page turns sideways between two rooms, each photograph a standing print | planned |
| What you gain | appetite | typographic: four lines at title scale on a golden-hour ground | planned |
| "Your adventure starts here." — **the peak** | a beginning | second depth stage: dusk to first light under the hand | planned |

## How the depth is made

- **One photograph, five planes** (the far mountains, the nearer hills, the valley, the near ridge with the tree
  and the walkers, the ferns), plus its sky. `tools/back.py` finds where the sky ends (a model of the sky's own
  colour per column, to the half pixel; the palest ridges stay with the sky) and where the nearer hills stand in
  front of the hazy mountains (snapped to the step from haze to land; under the valley where no hill stands above
  it). `tools/layers.py` cuts the near ridge and the ferns from a depth estimate; `tools/seams.py` the valley.
  `tools/planes.py` writes the planes.
- **Every colour pixel is the photograph's own except at the edges.** Every edge is matted (closed-form), and its
  colours separated: the layer in front keeps only its own colour, the layer behind is given what was behind it,
  so no colour of one layer travels with another (the far plane used to carry a band of sky over the title).
  Recomposited at rest the result differs from the original by more than 8 levels in 10,424 of 11,059,200 pixels,
  all at the rim of the near layer. On a phone the sky is the same sky, set larger than the land.
- **Planes only ever rise relative to the plane behind.** A nearer plane moving up can only cover more, so
  nothing behind it ever has to be painted in. That is how "no retouching" and "depth" are both true.
- **One canvas.** All planes, the mist between them, the flight's frames and the Earth are drawn into a single WebGL
  surface.
  The sky is a plain image; the title is real text between the sky and the canvas, so the land hides it for real.
- The walkers stay whole: the fern plane's edge is held below the lowest thing in each column that is not fern.

## How the film is made

The hero and "What we do" are one pinned frame and one WebGL canvas (`public/v2/film.js`). There is no moment
between them where the page waits or shows an empty screen, and the compositor sees one surface throughout.
The score is in screens of scroll from the top of the film (`T` in film.js), a phone's; a desktop's title goes under
at 0.60, so everything after the hero is a tenth of a screen later there. The hero's act to 0.62 (the title goes
under the mountains from 0.30 and is gone at 0.50: one flick); the lift-off 0.50–0.68, the land falling away; the
flight 0.50–0.84 behind it; the seam at 0.84; the ascent 0.84–1.18; the words at 1.15; night 1.12–1.90; the routes
1.20–1.86; the release at 2.03. The film is 3.03 screens tall on a phone and 3.13 on a desktop (it was 3.57, with the
words at 1.67, after a cloud passage; the two acts before that were 7.45).

- **The film follows the scroll on a spring.** Scroll writes a target; the film walks toward it on a critically
  damped spring (0.14 s for a finger, 0.18 s for a wheel), so uneven scroll steps still move the scene evenly.
  The spring's top speed is the act's pace (screens a second: hero 2.4, the lift-off 0.6, since the land falls at 5
  to 10 times the scroll there, the flight 0.95, the ascent 1.05 easing to 0.80 just after the seam, the night
  0.9): a flick hurries the film without jumping it. It is a pace and never a hold: the page always scrolls, and a
  film more than 0.8 screens behind the scroll speeds up to catch it (1.5 screens a second more for each screen
  further). Inside the pin nothing else moves, so a film running behind a hard flick reads as the film playing.
- **The stage is 100lvh and the film its score's length plus one screen, in lvh** (303lvh on a phone, set by
  film.js), the window with the browser's bars put away: an svh stage stopped short of the bottom of a phone's
  screen once its bar shrank, and the page's pale ground showed under it. The words sit from the top of the stage,
  so none goes under the bar when it is out.

- **The title fits every window.** How far the land climbs (the tilt) is found for each window by halving, against
  the skylines of the far mountains and the ranges (96 bands each, from `tools/back.py`'s cut), so the title is
  wholly under them when the lift-off starts. And the photograph is set deep enough (the reach) that the ferns'
  lower edge never comes into the window as the land climbs, since nothing covers it now: phones are drawn 18–21%
  larger than before, desktops as they were.
- **The lift-off.** Once the title is under the mountains the land falls away under the view, all five planes as one
  piece (1.30 stage heights, eased in at power 2.1, starting from rest while the land is still climbing, so the turn
  is soft and quickest as the last of the land leaves the window). Planes falling at different speeds opened gaps the
  photograph has nothing for. The hero's reading matter stays away while the land falls.
- **The flight is a film made for the page** (`design/rebuild/flight/`): Kling First & Last Frame (Weave), 5 s, 122
  frames, its first frame a sea of cloud under the hero's own sky (Nano Banana Pro), its last our own render of the
  seam. Nothing of the photograph is generated; the film starts where the photograph's sky is. It lies behind the
  land: its first frame's horizon on the photograph's horizon, the gap above filled by its own top row (sky), and it
  comes to cover the window about its middle while the land falls. Phones get 720 x 1280 (4.0 MB), desktops
  1600 x 900 (5.9 MB), WebP.
- **An even scroll plays an even film.** The camera in the film does not move evenly: it drifts, hurries, then eases
  into its last frame. The frames are spaced along the scroll by how much each changes (`tools/flight.py`: half its
  motion, the median optical flow, half the change in its broad look, the frames blurred, so cloud drifting past
  counts as motion and cloud clearing counts as change). Two frames are blended at a time.
- **The frames stream.** A worker fetches six at a time and decodes them off the main thread; at most 28 are held,
  and one picture goes to the card per change of frame, into two slots. The film waits at the lift-off until 12 are
  in and the first four decoded, and at the last frame it has while the rest arrive: they come in while the hero is
  read, so on any ordinary connection this never shows. If the film cannot be had, the Earth is drawn behind the
  falling land instead.
- **The seam.** The film's last frame is our own render of where the ray cast starts, cut to the window as the film
  is (the lens), so over its last 0.025 screens the film gives way to the Earth with nothing moving: the two differ
  by 1.5/255 on 393 x 852, 1.3 on 390 x 664 and 1.4 on 1440 x 900 on average.
- **Pictures go to the card in strips.** Each is decoded off the main thread (createImageBitmap) and cut there into
  strips of about 2 MB; one strip goes to the card a frame, whatever the film is doing, in the order the film needs
  them: the hero's at once, then the flight's frames, then the day maps, Cyprus and the weather, then the night's
  (the lights and the gold), which come in over 0.5 s once they are on the card. A whole map in one frame was a
  stall on a phone (32 MB for Europe by day). Every program is drawn once into one pixel as the hero arrives, so
  the driver builds it then and not under the reader's hand.
- **The ascent is a crane.** It starts at the seam, cut as the film's last frame was, and eases that lens to its own
  over the first 30% of the act. It climbs from rest at half the speed it climbs at in the middle (the film has just
  come down onto Cyprus and eased as it arrived, so the two meet without a stop), keeps the island in the lower part
  of the frame as it rises, tilts round to Europe from 3% of the act and slows as it arrives. The ray cast's own deck
  of cumulus is off: the film is the cloud now.
- **The settled view is solved, not set**: the horizon a margin under the words whatever the window, Cyprus at
  86–88% of its height. Desktop looks 316° from 0.46 Earth radii up, phones 321° from 0.78. The sun stands over
  57°W→68°W during the climb (golden hour over Cyprus, sunset on the eastern Mediterranean as it settles, so the lit
  Sahara no longer takes a third of the frame) and 68°W→128°W through the night, at 8°N.
- **The words** are real text over the canvas, in the dark above the horizon. Title, description and numbers
  arrive together on their own clock (1.1–1.5 s) as the view settles. Nothing more has to be scrolled to see them.
- **The sea is water.** NASA's topo-bathy map shades the seabed; `tools/seas.py` replaces the ocean with a smooth
  field of its own colours (~25 km) under Natural Earth's coast, so no ridge or streak shows from orbit.
- **Cyprus has a map of its own** at the seam: 2048 × 2048 over 27.5–38.5°E, 31.5–40.5°N, the island and all the
  seam's frame holds around it (`tools/cyprus.py`, from NASA's 500 m tile of the same picture, 0.48 km a texel at
  the island, three times sharper than the world map's 1.5 × 1.8 km; its sea made water the same way, the dark
  seabed included), laid over the Europe tile in the shader and blended in over its outer 8–10%. It needs a ninth
  texture unit; where a card has eight, the island comes from the Europe tile. 16 MB on the card.
- **The gold fills Europe.** Twenty routes leave Cyprus nearest first, low over the ground, a bright head and a
  short trail, nothing left behind once landed. Europe (the EU, EFTA, the UK, the western Balkans and the small
  states inside) turns gold as one region, through its own city lights only: the light spreads from each landing
  at one speed (450 km per twelfth of the beat), so places no route lands in light from the nearest landings, and
  no country is singled out or left dark. One lossless grey map holds the moment each place turns
  (`tools/countries.py`). Europe's lights are a quiet cool white until then; a wave makes them flare as it passes.
- **The bar** steps away while the land or the flight would be under it, returns light on dark with the words,
  steps away again while the film lets go (so the words leaving under it never meet its links), and only takes a
  ground of its own once the canvas has gone from under it: an opaque bar is never laid over the canvas.
- Without WebGL, and under reduced motion, both sections stand as stills: the photograph under the hero's words,
  the last frame of the film (Europe in gold) under "What we do".
- `?film=2.4` holds the film that many screens in, pinned to the window; `&t=12` holds its clock. `?debug=film`
  shows what the device measures (canvas, GPU, frame times while the film moves, missed refreshes and what the
  frame was doing, how long each picture took to send), for a screenshot from the phone. `?dpr=3` overrides the
  canvas's pixel ratio.
- **Drawing.** At most two device pixels to the css pixel, phones included. Each mist is drawn over its own band,
  and nothing where the planes in front of it are solid; the flight only over the rows the falling land has left.
  Below the cloud shell the weather is not worked out at all (it was, and multiplied by zero): that is where the
  view is closest over Cyprus.
- `?film=0.7` and its neighbours hold the flight too; `__film.seek(s)` moves a held film without a reload, for a
  test stepping through it.

## Measured, and how far to trust it

Headless Chromium, software GL — good for geometry and colour, worthless for frame times.

- The hero's re-cut (12 Dec): the tree, the wall and the vines separated from the village by a depth estimate
  (Depth Anything V2 small, Apache-2.0) seeding closed-form matting in a 9 px band, edge colours decontaminated;
  the fern plane follows the fronds. Lifted to the hero's end offsets, the crown rises with no house fragment.
- The back's re-cut (12 Dec, after the owner's screenshot of the title cut by a straight line and a pale strip):
  the old far plane carried 30–70 px of sky above the mountains and its line was flat where the ridge was not;
  the old ranges line ran along the far ridge for 400 px. Composited at the hero's mid offsets over dark bars
  standing in for the title, the old cut shows the flat pale shape, the white halo and the step; the new one cuts
  the bars on the ridges themselves. The new skyline was checked against the photograph at 4x along its length.
- The title, measured by rendering its box with and without it: gone at 0.50 on 390×664 and 375×553, at 0.60 on
  1440×900 (was 1.10 and 1.25). With the tilt found per window (third round of 12 Dec) it is under the land when
  the lift-off starts on 1080×1920, 393×852, 390×664 and 1920×1080 as well.
- The flight, third round of 12 Dec, stepped through held frames a hundredth of a screen apart: how much the screen
  changes per step (mean, 0–255) is 7.8–11.2 through the flight on 393×852 and 8.1–9.3 on 1440×900, 3.0 and 2.6 at
  the seam, 7.6–11.9 through the climb. With the first spacing (motion and the plain frame difference) it went to
  12–14 a step where the cloud cleared; with the crane's old start the view stood nearly still for a tenth of a
  screen after the seam. Now the island stays put there while the view pivots up from it, and the change per step
  stays even.
- The playhead, the third round: a moderate flick (1.2 screens) from the title's going under takes the land out of
  the window in 0.32 s, reaches the seam at 0.57 s and the words at 0.88 s; a hard throw (2.5 screens) 0.30, 0.47
  and 0.58 s, the film at most 1.17 screens behind the scroll.
- The playhead, simulated at 60 Hz against an iPhone flick (decay 0.998 a millisecond), with the second round of
  12 Dec (the cloud half a screen, the crane over the island, the milder pace): one moderate flick from the top
  takes the title under in 0.40 s, the cloud breaks at 0.58 s and the whole island is in the frame for 0.83 s;
  flicked again from the opened cloud 0.28 s, two flicks 0.30 s, three quick flicks 0.20 s, a hard throw 0.13 s.
  The film is at most 0.75 screens behind the scroll. (The first round: 0.28–0.47 s, about one screen behind.)
- Each of the seven commits of the first round of 12 Dec was loaded on its own, at the hero and at the Earth, and
  each of the six of the second round at 0.3, 1.0 and 2.2 screens, the night's maps included: no errors.
- An independent reviewer that had not seen the work judged the first version of the film from its frames. It found
  the cloud's opacity swap (a plain fade), cloud inside the ferns, the seabed relief, the gold as a polygon map with
  a hole in the Balkans, routes like missile tracks, the title passing under the bar on the way out, and the words
  coming in before the view had settled. Each is answered above.
- Words of "What we do" against what is behind them (brightest pixel in each box, words taken out, five moments
  from their arrival to the release, 1440×900, 1920×1080, 390×664, 375×553): **0 failures in 176** at the third
  round's moments. Worst: small labels 5.96:1 (floor 4.5; 7.2:1 and more on phones), description 8.9:1, numbers
  12.2:1 (floor 3.0), the bar 18.33:1. The probe failed three boxes with the words at 1.13 (the small labels over
  the limb's glow on 390×664 and 375×553, 3.33:1); at 1.14 the worst was 4.88, at 1.15 7.21, so they come at 1.15.
- Real scroll through the film on 1440×900 and 390×664 (third round): states correct at every stop, no horizontal
  overflow, no errors. With the page at rest the flight's frames and the Earth were on the card 1.7 s (390×664) and
  2.4 s (1440×900) after the hero.
- WebGL 1 draws the film, the flight included. Without WebGL and under reduced motion the stills stand.
- Seen in headless Chromium only: an opaque fixed bar over the canvas leaves a black band the bar's height along the
  canvas's lower edge. The bar is never opaque over the canvas, so the state does not occur.
- **Not measured:** frame pacing, memory, WebKit's compositor. The owner felt the film lag on the iPhone 14 Pro
  (12 Dec); what was changed for it is above, and whether it worked is the iPhone's to say: `?debug=film` on the
  phone, flicked through, then a screenshot. The canvas is held to 2x, 5.2 MP on a fine pointer and 3.4 MP on
  touch, and drawn 20% smaller if moving frames fall under ~42 a second. On a phone both maps of Europe go up at
  2048 and the deck at 1024 (20 MB on the card for them and Cyprus, was 48), one strip of ~2 MB a frame. The owner
  saw the lag go after the first round (12 Dec: "no lag now"); the second round is not yet seen on the phone.
- The lvh stage is untestable here: headless Chromium has no bar, so svh, lvh and vh are one height.

## Open

- **Cyprus from the 500 m tile** is in (third round); whether it reads sharp is the iPhone's to say. The tile is at
  `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x21600.C1.jpg`
  (July is record 73751 on Visible Earth).
- **The flight's weight**: 4.0 MB on a phone, 5.9 MB on a desktop. On a slow connection the film waits at the
  lift-off for its first twelve frames.
- The cloud passage's plates (`public/v2/clouds/`, 2 MB) are no longer loaded; they are kept so a revert brings the
  passage back whole.
- At the very bottom of the page the bar stays away (the canvas is still under it); it returns once more sections
  follow the film.
- 1920@2x asks for 3916px of land and gets 2880 (ratio 1.36). A 3840 set is a file-size decision.
- The cloud map is NASA's 2048 JPEG; NASA publishes an 8192 version.
- The page ends after "What we do" (footer on space). The remaining beats go between them.
