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
The logo is the organisation's file as it is, with no ground behind it, 44px high on phones and 56px on desktop,
and the wordmark "ArtiCYa" beside it as the live site sets it (the word steps out on phones under 480px).

## Home, scored

One device per beat, never the same twice running. Only the first two exist yet.

| beat | feeling | device | state |
|---|---|---|---|
| Arrival — "We are ArtiCYa" | lift | pinned depth stage: five planes of one photograph; the land rises, takes the title, and the view drops to the people on the path | **built** (`/v2/`) |
| the cloud | passage | photographic cloud rises between the planes, far to near, until it covers the window; from above a cloud off Cyprus the view climbs and turns to Europe | **built** (`/v2/`) |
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
- **One canvas.** All planes, the mist between them and the cloud bank are drawn into a single WebGL surface.
  The sky is a plain image; the title is real text between the sky and the canvas, so the land hides it for real.
- The walkers stay whole: the fern plane's edge is held below the lowest thing in each column that is not fern.

## How the film is made

The hero and "What we do" are one pinned frame and one WebGL canvas (`public/v2/film.js`). There is no moment
between them where the page waits or shows an empty screen, and the compositor sees one surface throughout.
The score is in screens of scroll from the top of the film (`T` in film.js): the hero's act to 0.62 (the title
goes under the mountains from 0.30 and is gone at 0.50 on a phone, 0.60 on a desktop: one flick); the cloud from
0.40, covering the window at 0.72; the nearest bank breaking apart 0.72–0.88 from the moment it covers the window,
while the view flies through it; the ascent 0.72–1.72, the longest act; the words at 1.67; night 1.66–2.44; the
routes 1.74–2.40; the release at 2.57. The film is 3.57 screens tall (the two acts before were 7.45).

- **The film follows the scroll on a spring.** Scroll writes a target; the film walks toward it on a critically
  damped spring (0.14 s for a finger, 0.18 s for a wheel), so uneven scroll steps still move the scene evenly.
  The spring's top speed is the act's pace (screens a second: hero 2.4, cloud 1.6, through it 1.2, the ascent 1.15
  easing to 0.85 a third of the way in, where the whole of Cyprus comes into the frame, the night 0.9): a flick
  hurries the film without jumping it. It is a pace and never a hold: the page always scrolls, and a film more
  than 0.45 screens behind the scroll speeds up to catch it. The island is held in view by the camera (the crane,
  below), not by the scroll.
- **The stage is 100lvh and the film 357lvh**, the window with the browser's bars put away: an svh stage stopped
  short of the bottom of a phone's screen once its bar shrank, and the page's pale ground showed under it. The words
  sit from the top of the stage, so none goes under the bar when it is out.

- **The cloud is photographic atmosphere on its own layers**: four Nano Banana 3 images made with a transparent
  background (a near cumulus bank, a sea of cloud for the valley, a field of cumulus from above at sunset,
  veils of mist). `tools/clouds.py` crops and encodes them. Nothing in the photograph is generated or changed.
  The plates are graded to the photograph (less contrast, a little warmth), and from just before they cover the
  window their lit parts warm toward the sunset they open onto, while their shadows stay cool.
- **Three banks rise between the planes**: behind the village (the sea of cloud fills the valley and takes the far
  ranges), over the village, and over everything. Each rises from under the window, out of sight behind the
  planes in front of it. There is no bank between the near plane and the ferns: they are one field cut in two,
  and cloud between them showed inside the bush. As the cloud comes the far planes take on the air (up to 46%),
  and the far ranges lose the pale soft edge that showed over the dark title once they rose over it.
- **No fade.** Once the nearest bank covers the window the Earth is drawn beneath it, and the bank breaks apart at
  once by its own density (the plate's alpha and light, broken by noise), thinnest cloud first, quickest at first
  (eased out, power 1.8), while it grows 1.8x about the middle of the window. A nearer sheet of the same cloud, a
  third of a plate across and with breaks of its own, grows 1.12x to 3.02x and breaks 1.7 times as fast: the view
  flies through cloud, not past it, out onto sunset cumulus seen from above. If the Earth's maps are not on the
  card yet the cloud holds, still moving, and opens on its own 0.45 s clock when they are.
- **Pictures go to the card in strips.** Each is decoded off the main thread (createImageBitmap) and cut there into
  strips of about 2 MB; one strip goes to the card a frame, whatever the film is doing, in the order the film needs
  them: the hero's at once, then the cloud's, then the deck, the day maps, Cyprus and the weather, then the night's
  (the lights and the gold), which come in over 0.5 s once they are on the card. A whole map in one frame was a
  stall on a phone (32 MB for Europe by day). Every program is drawn once into one pixel as the hero arrives, so
  the driver builds it then and not under the reader's hand.
- **The ascent is a crane.** It starts 30 km above the deck of cumulus (the plate, laid on a shell 7.6 km over a
  150 km patch of sea off Cyprus, lit as the sun is, its shadow on the sea), leaves it already climbing, turns onto
  the island by 0.21 of the act, slows where the whole island is in the frame and stays over it, looking straight
  down, for about a quarter of the act's scroll, then climbs and tilts round to Europe and slows as it arrives. The
  climb is a table of the scroll it spends per unit of climb: 0.5 leaving the cloud, rising to 2.15 where the island
  fits the frame (0.45 of the climb on a desktop, 0.60 on a phone), 1.6 past it. The deck breaks up
  by its own density by 0.24 of the act, thinnest cloud first, before the whole island is in the frame (it sat
  over the west of the island, and its square read as a shape).
- **The settled view is solved, not set**: the horizon a margin under the words whatever the window, Cyprus at
  86–88% of its height. Desktop looks 316° from 0.46 Earth radii up, phones 321° from 0.78. The sun stands over
  57°W→68°W during the climb (golden hour over Cyprus, sunset on the eastern Mediterranean as it settles, so the lit
  Sahara no longer takes a third of the frame) and 68°W→128°W through the night, at 8°N.
- **The words** are real text over the canvas, in the dark above the horizon. Title, description and numbers
  arrive together on their own clock (1.1–1.5 s) as the view settles. Nothing more has to be scrolled to see them.
- **The sea is water.** NASA's topo-bathy map shades the seabed; `tools/seas.py` replaces the ocean with a smooth
  field of its own colours (~25 km) under Natural Earth's coast, so no ridge or streak shows from orbit.
- **Cyprus has a map of its own** where the ascent comes down over it: 2048 × 1024 over 30.5–36.5°E, 33.5–37.5°N
  (`tools/cyprus.py`, the same NASA picture, its sea made water the same way), laid over the Europe tile in the
  shader and blended in over its outer 8–10%. It needs a ninth texture unit; where a card has eight, the island
  comes from the Europe tile. With the island carried by it, a phone takes both maps of Europe at 2048 and the deck
  at 1024.
- **The gold fills Europe.** Twenty routes leave Cyprus nearest first, low over the ground, a bright head and a
  short trail, nothing left behind once landed. Europe (the EU, EFTA, the UK, the western Balkans and the small
  states inside) turns gold as one region, through its own city lights only: the light spreads from each landing
  at one speed (450 km per twelfth of the beat), so places no route lands in light from the nearest landings, and
  no country is singled out or left dark. One lossless grey map holds the moment each place turns
  (`tools/countries.py`). Europe's lights are a quiet cool white until then; a wave makes them flare as it passes.
- **The bar** steps away while the land or the cloud would be under it, returns light on dark with the words,
  steps away again while the film lets go (so the words leaving under it never meet its links), and only takes a
  ground of its own once the canvas has gone from under it: an opaque bar is never laid over the canvas.
- Without WebGL, and under reduced motion, both sections stand as stills: the photograph under the hero's words,
  the last frame of the film (Europe in gold) under "What we do".
- `?film=2.4` holds the film that many screens in, pinned to the window; `&t=12` holds its clock. `?debug=film`
  shows what the device measures (canvas, GPU, frame times while the film moves, missed refreshes and what the
  frame was doing, how long each picture took to send), for a screenshot from the phone. `?dpr=3` overrides the
  canvas's pixel ratio.
- **Drawing.** At most two device pixels to the css pixel, phones included. Each mist is drawn over its own band,
  each cloud bank from its first row down, and nothing where the planes in front of it are solid. Below the cloud
  shell the weather is not worked out at all (it was, and multiplied by zero): that is where the view is closest
  over Cyprus.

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
  1440×900 (was 1.10 and 1.25).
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
  from their arrival to the release, 1440×900, 1920×1080, 390×664, 375×553): **0 failures in 176**, again at the
  second round's moments. Worst: small labels 7.42:1 (floor 4.5), description 11.06:1, numbers 14.29:1 (floor
  3.0), the bar 18.42:1. The probe was trusted because it first failed nine boxes when the words came in before the
  view had settled.
- Real scroll through the film on 1440×900 and 390×664: states correct at every stop, no horizontal overflow, no
  errors. With the page at rest the cloud and the Earth were on the card 1.1–2.2 s after the hero, in strips.
- WebGL 1 draws the film, the break-up of the cloud included. Without WebGL and under reduced motion the stills stand.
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

- **Cyprus is still soft.** The owner's iPhone screenshot (12 Dec) shows the island blurred. Its inset is built from
  the 21600 world map (1.5 × 1.8 km a pixel at the island; framed whole on a phone that is ~5 canvas pixels a
  texel). NASA's 500 m tile of the same picture makes it about four times sharper at the same size on the card: put
  it in `<sources>` and run `tools/cyprus.py`; nothing else changes. NASA now serves it from
  `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x21600.C1.jpg`
  (July is record 73751 on Visible Earth; the address tried before, on eoimages under 73776, is August's record,
  and every try there was cut off at the network; the Mac was offline).
- At the very bottom of the page the bar stays away (the canvas is still under it); it returns once more sections
  follow the film.
- 1920@2x asks for 3916px of land and gets 2880 (ratio 1.36). A 3840 set is a file-size decision.
- The cloud map is NASA's 2048 JPEG; NASA publishes an 8192 version.
- The page ends after "What we do" (footer on space). The remaining beats go between them.
