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

Standing from before and still in force: the visible text is frozen; nothing is invented (no generated people,
no generated activities); the device is the gate, not a report.

## The idea

**The ground is the sky.** Every chapter stands on the real sky colour of its own photograph, and the land
rises out of that sky in planes cut from the photograph itself. Read down the page, the sky moves through one
day — the frames carry their real hours: the valley at 15:35, the dusk vista at 20:13, the lane at first light,
06:30. The page ends on a morning, under "Your adventure starts here." (The two rooms keep to it in their own way:
the evening of the exchange, taken at 23:02, is a lit room in the night, and the morning at the cabin stands on its
own sky.)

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
| Youth Exchanges / Training Courses | choice | lateral: two rooms side by side on one pinned stage. The evening of the intercultural night (its file says 23:02) is a lit room in the dark the Earth leaves; one push turns the page across a hard wall to the morning outside the cabin, whose land rises in three planes out of its own sky | **built** (`/v2/`) |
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

## How the rooms are made

Down the page is time; sideways is the choice. The page's day goes on through them: the afternoon of the hero, the
night from orbit, the evening of the exchange (AboutImage1's own clock: 27 July 2025, 23:02), the next morning at
the cabin. `public/v2/rooms.js`, `public/v2/rooms/`, the stylesheet's rooms section; `design/rebuild/tools/rooms.py`
makes the pictures.

- **The photographs.** Nothing is retouched. The evening is one print, resized. The morning (1536 × 2048, a file in
  8 px blocks) is cut into three planes over a field of its own sky's colours: the near row of the circle with its
  chairs (each person found with Segment Anything from a point or two, depth finishing the heads it stops short of,
  the outline matted in the image and the colours either side of it parted), the cabin with the far side, and the
  trees behind the cabin (parted from it on the roof's own line). The sky is a 25 × 29 grid of control colours that
  a cubic B-spline runs through; the page draws the same spline as the morning room's ground, so behind the land
  stands exactly the field the land was cut against and at rest the picture is whole.
- **The stage.** One window high (100lvh), the two rooms on a track twice as wide. On a phone the words stand over
  the photograph; on a desktop beside it, at the height of the people in it, the two rooms mirrored so the
  photographs stand back to back at the wall. The wall is a hard vertical seam: night against morning.
- **Arriving.** As the stage comes up, the lit room grows from a small window to its place (from 50% of its size on a
  phone, 30% on a desktop). Its size keeps a clock of its own behind the scroll (time constant 0.14 s): a slow scroll
  it follows closely; after a hard flick it is at about 70% as the stage lands and at its place 0.4 s later, so the
  landing is not a dead stop. The words come on their clock (title 1.1 s, a line after a line; the paragraph after).
- **One push, one turn.** The turn is measured on the scroll, over 0.55 of a window on a phone and 0.70 on a desktop,
  and played by a spring that never crosses faster than 0.8 s wall to wall. A *push* is one deliberate act: a finger
  put down, a swipe on a trackpad with its momentum, a notch of a wheel, a key. A push made in a room turns the page,
  and left part way the turn finishes the way it was going (under 24 px it goes back). A push that only carried the
  page in from outside is caught by the room it reaches, under a finger too. What is left of a hard push after its
  work is done runs out unseen: behind the far wall of a turn there is a spare stretch of scroll (0.50 of a window
  on touch layouts, 0.40 on a desktop) from which the page is put back, and when the push is over the page is put
  where the room rests, 0.06 of a window from the edge on its own side, so the next push out of the room moves the
  stage at once. The page does not leave a room it is still turning to, and a finger put on the turning page takes
  it up from where it is seen to be. A hand that simply keeps scrolling (a wheel still pushing as hard 0.35 s after
  its work was done) is let through. A finger moved sideways turns the page one to one; so do the arrow keys.
- **What the reader goes through** is rest + turn + rest: 0.67 of a window on a phone, 0.82 on a desktop. The pinned
  stretch itself is longer by the spare (1.11 and 1.16 windows), which no reader travels.
- **Nothing takes the scroll.** Every listener is passive; the page is only ever moved while the stage is pinned,
  where moving it shows nothing. Pinched in, the page is followed and never moved.
- **The morning.** Once the turn is 28% across the land rises out of the sky in three planes, the nearest first
  (1.0 s; the cabin 1.15 s after 0.11; the trees 1.25 s after 0.3), each from below the window. A plane behind is
  never higher against the one in front than the photograph has it, so nothing has to be shown that the camera did
  not see. The words arrive from 60%, in ink: on a phone they stand on the sky's darkest blue.
- **The film is left as it was.** At the top of the page nothing of the rooms is a layer of its own (no sticky stage,
  no 3D transform, no will-change, no canvas) and none of their pictures is opened; that happens when the page is
  first scrolled on, and the layers are given up again whenever it is back at the top. The sky is drawn once to a canvas off the page and given to the room as a
  picture, so it is part of the room's own layer.
- **Where there is no turn:** without script, under reduced motion, and in a window too short for a room (a phone
  must leave 0.8 of its width in height under the words, so the evening's people stand whole: about 740 px of
  height at 390 px of width; a desktop 480 px), the two rooms stand one under the other. An iPhone SE (375 × 667)
  and a 768 × 1024 tablet in portrait are among these; 390 × 844, 393 × 852, 412 × 915, 430 × 932 and 820 × 1180
  turn.
- `?debug=rooms` shows what the device measures (the stage, how far across, the push in hand, frame times while the
  page turns, how often the page was moved unseen, and whether a push ever ran on past a room). `?rooms=0.5` holds the
  turn that far across; `__rooms.seek(p)` moves it.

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
- **The rooms (14 Dec), all in headless Chromium.** The planes over the sky field against the photograph, where
  there is land: mean difference 0.076 of 255, 99.9% under 12, 11,167 of 2,263,209 pixels over 8 (the sky's edge,
  where a colour clips); along the near row's edge, 60,669 pixels, 0.0. The tool, run from the two originals, writes
  the nine files byte for byte.
- A finger (real touch events and the browser's own fling, 393 × 852), 18 pushes: a flick up from the words is caught
  in the night room, as are a very hard one (600 px in 90 ms) and a slow drag that goes 150 px past the landing; a
  slow drag of 200 px in the room, let go, finishes the turn; hard flicks either way turn once and stay (in this
  browser a fling runs on after the page is put back: over two flicks it was put back 57 times, none of it seen);
  15 px goes back; a finger moved sideways
  turns it either way and does nothing where there is no room to turn to; a second flick inside the first's turn is
  taken up and stays in the room; a drag out of each room leaves at once. Each ends at the room's rest and the stage
  is never out of place once pinned.
- A wheel (a push then momentum falling 6% an event, on a 16 ms beat; 760 × 500 and 1440 × 900): the same for gentle
  flicks, hard ones of 3 and 4 windows, two swipes one inside the other, 52 px that finishes by itself and 16 px
  that goes back. A hand scrolling steadily at 625 px a second is caught for 0.35 s, turns the page, and is let out
  when the turn is played: 1.4 s in the rooms where plain scrolling would take 0.9. A mouse's wheel a notch at a
  time: a notch arrives, the next turns, the next leaves; eight notches 60 ms apart turn once and stay. Page Down and
  Page Up go room by room; the arrow keys turn it.
- Every frame the compositor presented (CDP screencast) while the script threw the page about inside the pinned
  stretch, 120 times, on 393 × 852 and 1000 × 700: the stage at the top in all 383 and 382 frames. The same detector
  saw the stage 300 px down in 29 and 28 frames when the page was thrown outside the stretch, as it should. From the
  top of the page straight into the rooms, six times: in place in all 131 and 135 frames inside the stretch.
- The turn's curve (the spring run at 60 Hz): 10% at 0.10 s, half way at 0.45, 90% at 0.80, 99% at 0.98; at most
  1.17 walls a second. After a flick on a phone the lit room is at 0.70 of its size as the stage lands, 0.95 after
  0.24 s, 0.98 after 0.35.
- Words against what is behind them (the worst pixel in each box, the words taken out; 1024 × 700 to 1920 × 1080,
  393 × 852, 390 × 664, 820 × 1180): **0 failures in 28**. Night: title 18.3 : 1, text 16.0 : 1. Morning: 8.0 to
  8.8 : 1 on a desktop; **4.94 : 1 on a phone**, title and text alike, on rgb(84–91, 141–149, 218–227), the top of the
  photograph's sky. The floor for text is 4.5 and the sky is the photograph's own.
- What could make a layer of anything in the rooms (sticky, a 3D transform, will-change, a drawn canvas, a running
  animation): nothing at the hero, nothing at the words, nine pieces in the night room, nothing again back at the
  top. The film's own checks (one scroll to the words, back, down and straight back up, keys, touch) pass with the
  rooms in the page.
- Instruments that lied here. Playwright's `page.screenshot` on an emulated phone showed the stage 258 px out of
  place in one frame of a turn; the screencast above, which has a gate, shows it never is: the screenshot call was
  disturbing the page. CDP wheel events arrive late and several as one when the machine is busy, which read as new
  pushes until pauses were measured on the events' own times and the rate over 32 ms. `Page.captureScreenshot` on an
  emulated phone returns css pixels whatever the device ratio asked for; boxes scaled by the ratio measured the wrong
  place (eight false contrast failures).
- The build's own guard for pictures (`verify:placements`) reads every exported page, `/v2/` too. The rooms' first
  push failed the build there: the guard understands only width conditions in `sizes`, and the pictures declared
  `(min-width: 720px) and (min-aspect-ratio: 9/10) 75vh`. They now declare `(min-width: 720px) 75vh, 100vw`, which
  never under-declares what they paint; at the guard's seven windows the four pictures ask for 0.95 to 0.99 of the
  rung they get on a phone at 3x, 0.95 and 1.00 at 768 × 1024 at 2x, 0.83 and 0.88 on the two desktops. Nothing new
  over 1.0. The guard was not run before that push; it is run on the page before a push now.
- **Not measured, the rooms:** anything on a device. Above all whether iOS stops a fling when the page is moved by
  script (UIKit's scroll view does; the browser here does not, and the page is put back until the fling dies). If it
  did not stop, a hard flick would carry the page past a room: `?debug=rooms` counts that ("pushes that ran on past a
  room"). Also not measured: the feel of the turn's pace, the sideways swipe under a real finger, frame times.
- **Not measured:** frame pacing, memory, WebKit's compositor. The owner felt the film lag on the iPhone 14 Pro
  (12 Dec); what was changed for it is above, and whether it worked is the iPhone's to say: `?debug=film` on the
  phone, flicked through, then a screenshot. The canvas is held to 2x, 5.2 MP on a fine pointer and 3.4 MP on
  touch, and drawn 20% smaller if moving frames fall under ~42 a second. On a phone both maps of Europe go up at
  2048 and the deck at 1024 (20 MB on the card for them and Cyprus, was 48), one strip of ~2 MB a frame. The owner
  saw the lag go after the first round (12 Dec: "no lag now"); the take-off is not yet seen on the phone.
- The lvh stage is untestable here: headless Chromium has no bar, so svh, lvh and vh are one height.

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
- The page ends after the rooms: the footer comes straight under the morning room, a hard line across the window.
  That line goes when "What you gain" is built between them.
- **The morning photograph is 1536 px wide** and shown up to 742 css px wide on a desktop: at two device pixels to
  the css pixel that is 0.97 of its own size at 1710 × 990 and more than its own size on larger windows. It is the
  offer panels' known debt: an activity, people at 0.40 of the height or more, 3:4, 2880 px.
- On a desktop the land's right edge is the photograph's edge: a straight vertical cut against the sky beside it.
- A two-finger sideways swipe on a trackpad does not turn the page (the browser may take it as "back").
- With the bar away from the first scroll on, the rooms have no way to the other pages but back to the top.
