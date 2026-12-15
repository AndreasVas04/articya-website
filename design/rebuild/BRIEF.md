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
| The next beat (13–14 Dec) | After the take-off, the words and the iPad ("all fine now"): go on with Youth Exchanges / Training Courses. No new photographs were brought, so the two the live site shows for them are used, only cut. |
| The two rooms (14 Dec, on seeing them) | Rejected whole: "What we do" is wow and then the next section is "boring"; better **one scroll** from "What we do" to Youth Exchanges; the way across was "tragic, no wow factor"; the design "nonexistent: you just put the text and an image beside it, zero creativity"; the same for Training Courses. |
| The direction after that (14 Dec) | Offered a descent from orbit into the evening and a dawn into the morning, he left the choice to us ("whatever is most impressive … that makes people ask how was this done"). The evening was taken **in the Gerês, Portugal**. Built: the descent and the evening, alone, for his eye; the dawn waits for it. |

Standing from before and still in force: the visible text is frozen; nothing is invented (no generated people,
no generated activities); the device is the gate, not a report.

## The idea

**The ground is the sky.** Every chapter stands on the real sky colour of its own photograph, and the land
rises out of that sky in planes cut from the photograph itself. Read down the page, the sky moves through one
day — the frames carry their real hours: the valley at 15:35, the dusk vista at 20:13, the lane at first light,
06:30. The page ends on a morning, under "Your adventure starts here." (The programmes keep to it in their own way:
the evening of the exchange, taken at 23:02, is a lit room in the night the Earth leaves, and the morning at the
cabin is to come up out of it.)

Once, the page leaves the ground altogether, on one scroll: the title sets like the sun, the view takes off over a
sea of cloud and out over Cyprus, and "What we do" is said from orbit, where all of it shows at once.

The tell-someone sentence: *it's the site where you scroll once and the title sets behind the mountains, you take
off over the clouds to Cyprus, and Europe lights up while the routes leave Cyprus.*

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
the organisation's own subject. One paragraph size for a window: 17px up to 1439px wide; on a desktop it grows with
the window as the display type does, 1.35vw, no more than 2.4svh, between 19px (20 from 1920) and 26px (23px on a
1710 x 990 laptop, where 19 read small under a 120px title). Line-height 1.5, 44ch.
The logo is the organisation's file as it is, with no ground behind it, 44px high on phones and 56px on desktop,
and the wordmark "ArtiCYa" beside it as the live site sets it (the word steps out on phones under 480px).

## Home, scored

One device per beat, never the same twice running. Only the first two exist yet.

| beat | feeling | device | state |
|---|---|---|---|
| Arrival — "We are ArtiCYa" | arrival | depth stage: five planes of one photograph; the page holds still | **built** (`/v2/`) |
| the take-off | flight | one scroll, then it plays by itself (the words at 3.4 s): the title sets, the land swells and falls away as one piece, a film made for the page tips down over a sea of cloud that clears onto Cyprus; on its last frame our own Earth takes over and climbs to Europe. Everything moves one way | **built** (`/v2/`) |
| What we do | scale | Europe from orbit at dusk, the words and numbers in the dark above the horizon from the moment the view settles; night falls across Europe, routes leave Cyprus, each country they reach turns gold through its own lights | **built** (`/v2/`) |
| Youth Exchanges | arrival somewhere | a second scroll at "What we do": the view follows one route down from orbit to the Gerês, Europe's lights drawn out into lines under it, and falls into the one light at its end; it opens into the evening, the group lit, the room behind them turned down, the title on the wall behind their heads | **built** (`/v2/`, not yet seen on a device) |
| Training Courses | the next day | a third scroll: dawn. The evening's group sinks, the dark opens from the horizon to the morning's own blue, the cabin's land rises in three planes (already cut), the title behind the trees | planned, after his word on the descent |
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

The hero and "What we do" are one frame and one WebGL canvas (`public/v2/film.js`). There is no moment between them
where the page waits or shows an empty screen, and the compositor sees one surface throughout. The take-off is timed
in seconds from the moment it starts (`T` in film.js): the title sets 0–0.70; the land falls away 0.06–1.00; the
flight's horizon rises 0.05–1.40 and its own sky comes in 0.75–1.25; the flight plays 0–2.05; the seam at 2.05; the
climb 2.05–3.02; the words at 2.96; it ends at 3.02. The playhead's last 0.30 s glide in, so in wall time the words
come at 3.4 s and the view is still by 3.9 s. The night (0–4.0 s, eased in and out) and the routes and the gold
(0.5–6.0 s) then run on their own clock from the words' arrival, once.

- **One scroll.** At the hero the page holds still: a scroll of any kind (a flick, a turn of the wheel, a key, a
  dragged scrollbar) sets the goal to "What we do", and the film plays toward it on a critically damped spring
  (0.14 s for a finger, 0.18 s for a wheel) whose top speed is one second a second, so however hard the scroll the
  film neither hurries nor skips. From 0.30 s before the end its top speed is the time left over 0.30 s, so the
  climb glides into the words, its speed falling by e every 0.30 s (it used to run in at full speed and stop within
  a twentieth of a second). A scroll the other way while it plays turns it round where it is. At the words the
  page scrolls on as usual; a scroll up at its very top plays it back at 1.6 times the speed, 2.1 s: a turn of the
  wheel that starts there at once; one that carried the page up from the footer only if it pushes on for 0.3 of a
  window more (a fling, which on any page would carry on to the top; a gentle scroll stops at the words), a second
  turn inside its momentum adding to it; a finger pulled down there; Home, Page Up, the up arrow. A turn the other
  way, even inside the momentum of the last, turns the take-off round. (The owner found that from the footer it took
  him several tries: the momentum of a scroll from below did not count at all, and a second turn inside it was taken
  for more of the same.) The catching listeners are armed only while they can matter (held, or at the top), so the page's own
  scrolling never waits on them; pinched in, a scroll pans. No pull to refresh: a pull at the top plays the take-off
  back. It was asked for in these words: "with one good scroll from We are ArtiCYa to What we do, not too fast, and
  not more than one scroll"; before, the land rose over the title and fell away again, "not wow and not smooth".
- **The stage is 100lvh**, the window with the browser's bars put away: an svh stage stopped short of the bottom of
  a phone's screen once its bar shrank, and the page's pale ground showed under it. The words sit from the top of
  the stage, so none goes under the bar when it is out. Below it the footer; as the page scrolls on to it, the
  film's lower edge gives way to space.
- **The title sets.** It moves 0.30 of the window down, from rest and quickening (power 1.7), until the cloud's
  horizon, rising over the mountains, has it: like the sun going below the horizon. The far ranges' soft edge is
  choked as it starts, so no pale band shows over the dark letters. The hero's reading matter steps out, down, as the
  take-off starts.
- **The land swells and falls away**, all five planes as one piece, about a point in the sky over the middle of the
  window 0.28 of its height down, as a camera flying forward and up sees it: slowly while the title sets (power 2),
  quickest as it leaves, far enough that its highest plane ends under the window's foot (2.1x on a phone). Planes
  moving apart would open gaps the photograph has nothing for.
- **The flight is a film made for the page** (`design/rebuild/flight/`): Kling First & Last Frame (Weave), 5 s, 122
  frames, its first frame a sea of cloud under the hero's own sky (Nano Banana Pro), its last our own render of the
  seam. Nothing of the photograph is generated; the film starts where the photograph's sky is. It lies behind the
  land, its first frame's horizon on the photograph's horizon at rest, and its frame tips up into the window as the
  view tips down over the cloud. While the title sets it is drawn only from its own horizon down, soft over 3% of
  the window, and the photograph's sky above tips up with it, so the two horizons stay one (both pale there); then
  its own sky comes in over half a second, the deeper blue of height. Phones get 720 x 1280 (4.0 MB), desktops
  1600 x 900 (5.9 MB), WebP.
- **An even scroll plays an even film.** The camera in the film does not move evenly: it drifts, hurries, then eases
  into its last frame. The frames are spaced along the scroll by how much each changes (`tools/flight.py`: half its
  motion, the median optical flow, half the change in its broad look, the frames blurred, so cloud drifting past
  counts as motion and cloud clearing counts as change). Two frames are blended at a time.
- **The frames stream.** A worker fetches six at a time; it and a second one decode them, every other frame each,
  into raw bytes; at most 28 are held, and one picture goes to the card per change of frame, into two slots. Raw
  bytes because sending a bitmap made the browser convert every pixel on the page's thread: on the owner's iPad a
  1600×900 frame took 25 ms that way (23 premultiplied), under 4 as raw bytes, against a frame's 16.7. The take-off waits 0.12 s in until 12 are
  in and the first four decoded, and at the last frame it has while the rest arrive: they come in while the hero is
  read, so on any ordinary connection this never shows. If the film cannot be had, the Earth is drawn behind the
  falling land instead.
- **The seam.** The film's last frame is our own render of where the ray cast starts, cut to the window as the film
  is (the lens), so over its last 0.025 s the film gives way to the Earth with nothing moving: the two differ
  by 1.5/255 on 393 x 852, 1.3 on 390 x 664 and 1.4 on 1440 x 900 on average.
- **Pictures go to the card in strips.** Each map is fetched and decoded in a worker of its own and cut there into
  strips of raw bytes of about 2 MB (as bitmaps each strip took 9–27 ms on the iPad, a copy now); one strip goes to the card a frame, whatever the film is doing, in the order the film needs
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
  arrive together on their own clock (1.1–1.5 s) as the view settles, and the night, the routes and the gold follow
  on theirs; going back, these run back in about half a second. Nothing has to be scrolled for any of it.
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
- **The bar** steps away all through the take-off, returns light on dark with the words, and steps away again while
  the page scrolls on to the footer, so the words leaving under it never meet its links. An opaque bar is never laid
  over the canvas.
- Without WebGL, and under reduced motion, both sections stand as stills: the photograph under the hero's words,
  the last frame of the film (Europe in gold) under "What we do".
- `?film=2.4` holds the take-off that many seconds in; `&t=12` holds the clouds' clock and `&after=3` how long the
  words have been there (20 by default, the night over); `__film.seek(s)` moves a held film without a reload. `?debug=film`
  shows what the device measures (canvas, GPU, frame times while the film moves, missed refreshes and what the
  frame was doing, how long each picture took to send), for a screenshot from the phone. `?dpr=3` overrides the
  canvas's pixel ratio.
- **Drawing.** At most two device pixels to the css pixel, phones included. Nothing is drawn where the planes in
  front of it are solid; the flight only over the rows the falling land has left.
  Below the cloud shell the weather is not worked out at all (it was, and multiplied by zero): that is where the
  view is closest over Cyprus.
- `?film=0.7` and its neighbours hold the flight too; `__film.seek(s)` moves a held film without a reload, for a
  test stepping through it.

## How the descent and the evening are made

`public/v2/film.js` (the third stop, `DV`, `EVE`, `divePose`, `drawDescent`, `drawScene`, `layEvening`), the
stylesheet's evening section; `design/rebuild/tools/evening.py` and `tools/iberia.py` make the pictures.

- **The photograph.** AboutImage1 is cut once, along the outline of what stands in front of the wall (the five
  people, the table and what is on it, the flag across it): Segment Anything object by object from a point or two
  each, the table's top a four-cornered shape of its own, three places where the wall shows through named as wall,
  the outline matted in the image (closed form, in tiles) and the colours either side of it parted exactly. Laid
  back on each other the two pieces are the photograph; the page only turns the room's light down (to 0.15, falling
  to nothing at the photograph's edges, so it has no frame). Nothing is retouched; behind the group, where the wall
  was never photographed, the colours around are let spread in, only ever seen out of focus.
- **The title behind the heads.** The room is drawn as light that adds to what is under the canvas, with no alpha;
  the group is drawn over it with its own. The title is real text under the canvas, so it shows on the wall and
  is hidden by the people. The photograph is laid to the words: the top of the tallest head 0.62 (phone) or 0.75
  (desktop) of an x-height up into the title's last line.
- **The descent.** One route lights again from Cyprus to the Gerês (41.73 N, 8.16 W). The view holds a point of the
  ground on the window's middle column, as the settled view holds Cyprus; the point slides along the route, the view
  tips from the horizon to straight down and turns 20° into the way it is going, and comes down along a curve of
  the logarithm of its height (from orbit to 7 km in 2.1 s, to the room's own size by 3.0 s). Over Iberia's west
  the lights are the 500 m map. The lights are drawn as a shutter sees them, smeared along the way each pixel moved
  in the last 0.024–0.055 s of the film, at the speed the film is in fact playing. The ground goes to the page's
  dark between 48 and 7 km; the light at the route's end stays, opens out of focus (the whole lit room, warm), and
  comes into focus on the group as the room's own light goes down.
- **One scroll, one stop.** The film has three stops; short of the last the page does not scroll and a scroll is a
  step. More of the same scroll while the film is on its way is nothing; the other way turns it round. On a
  trackpad, what is still arriving of its momentum after the film has arrived is not a new scroll (momentum only
  dies away; a hand pushing again makes the steps grow, 2.5 times the smallest since it arrived).
- **Where the card cannot.** If the two new programs do not build, the film ends at "What we do" as it did and the
  evening stands under it as a still (`evening/still.webp`), as it does without WebGL, without script and under
  reduced motion.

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
- The take-off (fourth round of 12 Dec), held frames 0.05 s apart on 393×852 (mean change of the screen per step, 0–255): 9–21 while
  the title sets and the land goes, 8–9 through the flight, 10–15 through the climb, nothing that jumps. The title is
  under the cloud's horizon by 0.7 s on 393×852, 375×553, 1440×900 and 1920×1080, the land out of the window by
  1.0 s. The film's own sky, bluer than the photograph's at its horizon (161–183, 182–198, 223 against 209, 219,
  227), showed as a stripe along the film's top edge until the film was drawn from its own horizon down.
- The landing, rendered along the wall clock (the playhead's spring run at 60 Hz, the night's clock beside it,
  393×852): per tenth of a second after the words the screen changes 19, 16, 13, 10, 8, 7, 6, 5, 4 and the Earth's
  edge moves 30, 24, 17, 13, 9, 6, 5, 3 px. Before the glide it moved 35 px in the last twentieth and then stood;
  the 62 a step the held frames showed at the words was the held night jumping to its end, not the film.
- The playhead in wall time: words at 3.37 s (a finger) and 3.3 s (a wheel), 99% of the way at 3.85 s; back to the
  hero 2.1 s. Headless Chromium plays it slower (6.2 s on 1440×900): it draws in software.
- Trackpad-like turns replayed at 60 Hz (a push, then momentum falling by 6–10% an event; 800×500, so the events
  arrive on time, widest gap 66–168 ms): from the footer a gentle 120 px stops at the words and a fresh 34 px there
  plays it back; one flick of 633 px plays it back; a small flick stops at the words and a second inside its momentum
  plays it back; a flick down at the hero and one up inside its momentum turn it round. Before the change the flick,
  the second flick and the turn round did nothing.
- Real wheel, keys and touch (CDP) on 1440×900 and 393×852: one scroll plays it to the words with the page at the
  top; the night and the gold finish on their own; a scroll at the words reaches the footer (85 px) and back; a
  fresh scroll up from the top plays it back; down and straight back up turns it round; Page Down and Home; no
  errors. WebGL 1, no WebGL and reduced motion load clean.
- Each of the seven commits of the first round of 12 Dec was loaded on its own, at the hero and at the Earth, and
  each of the six of the second round at 0.3, 1.0 and 2.2 screens, the night's maps included: no errors.
- An independent reviewer that had not seen the work judged the first version of the film from its frames. It found
  the cloud's opacity swap (a plain fade), cloud inside the ferns, the seabed relief, the gold as a polygon map with
  a hole in the Balkans, routes like missile tracks, the title passing under the bar on the way out, and the words
  coming in before the view had settled. Each is answered above.
- Words of "What we do" against what is behind them (brightest pixel in each box, words taken out, seven moments
  from their arrival to the night's end, 1440×900, 1920×1080, 390×664, 375×553 and more): **0 failures in 252**.
  Worst: small labels 5.88:1 (floor 4.5), description 8.79:1, numbers 12.2:1 (floor 3.0), the bar 18.22:1. The
  words come at the climb's 91% (2.96 s): at 90.6% the small labels failed over the limb's glow on 390×664 and
  375×553 (3.33:1), at 91.2% the worst was 7.21.
- With the page at rest (third round) the flight's frames and the Earth were on the card 1.7 s (390×664) and 2.4 s
  (1440×900) after the hero.
- WebGL 1 draws the film, the flight included. Without WebGL and under reduced motion the stills stand.
- Seen in headless Chromium only: an opaque fixed bar over the canvas leaves a black band the bar's height along the
  canvas's lower edge. The bar is never opaque over the canvas, so the state does not occur.
- **On the owner's iPad Air (5th generation, M1, iPadOS 27.2.1), 12 Dec,** `?debug=film` after one flick: 185 moving
  frames, p50 17 ms, p95 89, 52 over 34 ms. Each of the flight's pictures (1600×900) took 25–48 ms to send, three
  times a frame's budget, so the film skipped frames where the cloud appears ("minimal, at the point where the clouds
  appear"); the governor counted those frames as drawing and took a fifth of the canvas away (1834×1186 where
  2295×1484 was due), the canvas changing size during the landing (long frames of 74, 192 and 453 ms at S 3.01). The
  governor now leaves those frames out and changes the canvas only when the film is still. Then the three ways of
  sending, one flick each (`?debug=film`, the canvas now 2293×1483 at full quality): as bitmaps 25 ms a frame, the
  land's and the cloud's frames 30 and 28 ms (p50), 20 of 210 over 34 ms; premultiplied 23 ms; as raw bytes under
  4 ms for the frames the first worker decoded (the second, never told the way, sent bitmaps), and even so 17 ms
  (p50) through the land and the cloud, 6 of 250 over 34 ms. The climb and the words: 17 ms (p50 and p95) in all
  three, the landing's long frames gone. Raw bytes are now the default, from both workers, the maps' strips too:
  then, flicked as a visitor would, the film's pictures went in 1.0 ms (p50, max 2), the maps' strips in 0–2 ms, and
  all 270 moving frames took 17 ms (p95 17, worst 19), none over 34, the canvas at full size (thrift 1.00). The
  owner asks for it to run as smoothly as it can on every device, "without the quality dropping"; every way sends
  the same pixels.
- **The descent and the evening (15 Dec), all in headless Chromium.** The evening's outline was checked by eye at 2–5×
  against the photograph, head by head (evening.py prints how far the files laid back differ from it). Contrast at the
  glyphs' visible ink, at rest: the title 11.6:1 on a desktop and 13.0:1 on a phone at worst, the paragraph 15.8 and
  15.5. How much of the canvas changes from one held 0.05 s to the next through the descent: never more than 40 of
  255 on average, rising and falling smoothly; while the light opens (2.1–3.0 s) between 1.6 and 11 — no jump. Input, at real timing from inside the page (wheel) and with a finger: a hard trackpad fling with 1.8 s of
  momentum goes one stop; a fling at the words goes one more; a fling up plays it back a stop; two scrolls in quick
  succession go one stop; a scroll the other way in the middle of the descent turns it round; keys step stop by
  stop. WebGL 1, no WebGL, reduced motion and no script all show the evening (the first in the film, the others as
  the still), with no errors.
- **Instruments that lied (15 Dec).** Synthetic wheel events sent through Playwright arrive as slowly as the
  software renderer draws (700–2000 ms apart in the descent), so each reads as a new scroll: the input was tested by
  events sent from inside the page in a small window instead.
- **Not measured, the descent:** anything on a device. Whether the fall reads as falling, whether the light opening
  reads as arriving, how the smear looks at the device's own frame rate, and whether an iPhone fling at "What we do"
  ever counts as two.

## Open

- **Cyprus from the 500 m tile** is in (third round); whether it reads sharp is the iPhone's to say. The tile is at
  `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x21600.C1.jpg`
  (July is record 73751 on Visible Earth).
- **The flight's weight**: 4.0 MB on a phone, 5.9 MB on a desktop. On a slow connection the take-off waits 0.12 s in
  for its first twelve frames.
- The cloud passage's plates (`public/v2/clouds/`, 2 MB) are no longer loaded; they are kept so a revert brings the
  passage back whole.
- At the very bottom of the page the bar stays away (the canvas is still under it); it returns once more sections
  follow the film.
- 1920@2x asks for 3916px of land and gets 2880 (ratio 1.36). A 3840 set is a file-size decision.
- The cloud map is NASA's 2048 JPEG; NASA publishes an 8192 version.
- The page ends after the evening for now: Training Courses (the dawn) is not on the page until he has seen the
  descent. `rooms.js` and `rooms/` stay in the tree unused; the planes and the sky field are for the dawn.
- **The morning photograph is 1536 px wide**: on a desktop it cannot fill the window without going soft. It is the
  offer panels' known debt: an activity, people at 0.40 of the height or more, 3:4, 2880 px. He was asked for the
  original.
- The evening's still (`still.webp`) starts at its top edge with the room already lit a little.
