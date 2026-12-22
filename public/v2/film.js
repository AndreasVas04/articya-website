/* ArtiCYa v2 — the film. The hero, "What we do" and the evening of Youth Exchanges share one frame and one WebGL
 * canvas, so nothing between them is ever an empty screen and the compositor sees a single surface the whole way.
 *
 * One scroll is one stop: short of the last the page does not scroll, and a scroll of any kind plays the film on to
 * the next stop by itself (the take-off, the descent, the turn, the paper plane, the road). At the last, "Your adventure
 * starts here.", the page scrolls on as usual, and a scroll up at its top plays the film back a stop. Everything in it
 * moves one way: nothing rises to fall again.
 *
 *  1. The hero. One photograph (IMG_4585) cut into five planes whose pixels are the photograph's own; at rest the
 *     composite is the photograph.
 *  2. The take-off. The title sets behind the mountains like the sun, and the camera flies forward and up: the land,
 *     all five planes as one piece, swells and falls away under it. Behind the land plays a film made for the page
 *     (design/rebuild/flight): a sea of cloud under the hero's own sky, its horizon rising as the view tips down over
 *     it, the cloud clearing, Cyprus. Nothing in the photograph is generated or changed; the film's last frame is our
 *     own render of the Earth, which takes over from it with nothing moving (the seam).
 *  3. The ascent. From the seam over Cyprus the view climbs, turns north-west and settles high over the eastern
 *     Mediterranean, Europe out to the horizon at sunset. It does not stop: it glides in, slower and slower, and the
 *     words come in as it does.
 *  4. The night, on its own clock from the words' arrival: the sun goes down across Europe and the lights come on.
 *     Cyprus turns gold, routes leave it low over the ground, and from each landing the gold spreads through Europe's
 *     own lights until all of it is lit. Nothing has to be scrolled for it.
 *  5. The descent (a second scroll), a match cut. The view comes down onto Cyprus, the rest of the world going dark,
 *     and turns to look at it as the camera that took the evening's photograph looked at the flag on the table; the
 *     island fills with gold and turns to the flag's copper, and is the island printed on the flag (tools/island.py).
 *     The photograph opens in the island's shape, growing out to the whole window, and the camera pulls back from the
 *     flag: the group goes to its place under the title while the room behind it hardly moves (a dolly zoom), going
 *     out of focus, and the photograph settles in its place on a postcard while the room round it goes (AboutImage1,
 *     cut by tools/evening.py). The postcard's paper comes out from the photograph's edges with what is printed and
 *     written on it: the title, a stamp with the gold plane in it, the words in a hand of sepia ink.
 *  6. The turn (a third scroll): the plane leaves its stamp and comes back in from the right, near, to cross the
 *     window right to left, and as it passes the postcard's middle the postcard turns over to the next, Training
 *     Courses (AboutImage2, in the three planes of tools/rooms.py), already written, its stamp gone with the plane.
 *  7. The paper plane (a fourth scroll): that postcard folds itself into a plane and flies out of the page's green, which
 *     is a wood, into the day over a lake; it comes back towing a twine with four photographs pegged to it, "What you
 *     gain". A canvas and a script of its own (gain.js), fetched on the way to the evening and made ready while the
 *     postcards are being read; until it is, the film waits at Training Courses. It needs WebGL 2: without it the film
 *     ends at Training Courses and the photographs stand under it as a still.
 *  8. The road (a fifth scroll): the page goes into the last of those photographs, through its paper, and comes out on the
 *     road a few steps behind the walkers in it; the paper plane passes and goes on ahead, and "Your adventure starts
 *     here." rises from behind the mountains, as the hero's title set. A script of its own again (start.js), on the same
 *     canvas, fetched once the line can be drawn; until it is ready the film waits at the line, and if it cannot be made
 *     the film ends there.
 *
 * The maps are NASA's (tools/earth.py, the sea smoothed by tools/seas.py), the land Natural Earth's
 * (tools/countries.py). The routes carry no names and stand for no list: they say "across Europe", which is what the
 * organisation can vouch for.
 *
 * ?film=2.4 holds the take-off that many seconds in; &t=12 holds the clouds' clock and &after=3 how long the words
 * have been there (20 by default: the night over); __film.seek(s, after) moves a held film without a reload. The
 * descent is S = 3.02 + x; the evening rests at 6.52, the turn is S = 6.52 + x, Training Courses rests at 7.72, the
 * paper plane is S = 7.72 + x and "What you gain" rests at 10.52, the road is S = 10.52 + x and rests at 12.72.
 * ?svh=694 lays the evening and what follows it as under a phone's bars that leave the window 694 px; ?dpr=3 draws at a
 * phone's full density.
 */
(() => {
  'use strict';

  const film = document.querySelector('[data-film]');
  if (!film) return;
  const stage = film.querySelector('.film__stage');
  const canvas = film.querySelector('.film__canvas');
  const hero = film.querySelector('[data-hero]');
  const orbit = film.querySelector('[data-orbit]');
  const evening = film.querySelector('[data-evening]');
  const course = evening && film.querySelector('[data-course]');
  const gained = course && film.querySelector('[data-gain]');   // "What you gain"
  const started = gained && film.querySelector('[data-start]');   // "Your adventure starts here."
  // the programmes' two postcards: the evening's (Youth Exchanges) and Training Courses'
  const eveCard = evening && evening.querySelector('.card');
  const crsCard = course && course.querySelector('.card');
  const cards = [eveCard, crsCard].filter(Boolean);
  const sky = film.querySelector('.hero__sky');
  const cta = hero.querySelector('.hero__cta');
  const navEl = document.querySelector('.nav'), footEl = document.querySelector('.foot');
  const html = document.documentElement;

  // The two figures of a postcard's sentence underlined by the hand that wrote it: one stroke, and a shorter one back
  // under it, drawn about the letters as they lie (the sentence measured held straight; it leans as it is written).
  // Without this the type's own underline stands. The stills want it as much as the film.
  function hand(l) {
    if (!l) return;
    const old = l.querySelector('.card__hand');
    if (old) old.remove();
    const keep = l.style.transform;
    l.style.transform = 'none';
    const lr = l.getBoundingClientRect(), k = l.offsetWidth / Math.max(1, lr.width);   // in the sentence's own px, whatever scales it
    const sw = Math.max(1.5, parseFloat(getComputedStyle(l).fontSize) * .06);
    let d = '';
    for (const em of l.querySelectorAll('em')) for (const r of em.getClientRects()) {
      const x0 = (r.left - lr.left) * k, x1 = (r.right - lr.left) * k, y = (r.bottom - lr.top - .1 * r.height) * k, m = (x0 + x1) / 2;
      d += `M${(x0 - 2).toFixed(1)} ${(y + 1).toFixed(1)}Q${m.toFixed(1)} ${(y + 3.6).toFixed(1)} ${(x1 + 5).toFixed(1)} ${(y - .6).toFixed(1)}`
        + `M${(x0 + 7).toFixed(1)} ${(y + 5.2).toFixed(1)}Q${(m + 4).toFixed(1)} ${(y + 6.4).toFixed(1)} ${(x1 - 3).toFixed(1)} ${(y + 3.6).toFixed(1)}`;
    }
    l.style.transform = keep;
    if (!d) return;
    l.insertAdjacentHTML('beforeend', `<svg class="card__hand" aria-hidden="true" focusable="false" width="${l.offsetWidth}" height="${l.offsetHeight}"><path d="${d}" fill="none" stroke="#6F4E12" stroke-opacity=".82" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/></svg>`);
    l.classList.add('is-hand');
  }
  const handAll = () => cards.forEach((c) => hand(c.querySelector('.card__lead')));
  // a still's postcards are laid by the stylesheet: the strokes follow them when the window changes
  const stillHand = () => {
    if (!cards.length) return;
    if (document.fonts && document.fonts.load) document.fonts.load('500 30px Caveat').then(handAll, () => {});
    if (typeof ResizeObserver === 'function') { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(handAll, 120); }).observe(cards[0]); }
  };

  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const query = new URLSearchParams(location.search);
  let frozen = query.has('film') ? +query.get('film') : null;
  const frozenT = query.has('t') ? +query.get('t') : null;
  let frozenAfter = query.has('after') ? +query.get('after') : 20;
  const DPR = query.has('dpr') ? clampDpr(+query.get('dpr')) : 2;   // ?dpr=3 to compare on a phone
  function clampDpr(x) { return x >= .5 && x <= 4 ? x : 2; }
  // How the film's pictures go to the card. pixels (the default): as raw bytes, decoded and converted in a worker, so
  // sending one is a copy. On the owner's iPad (12 Dec) a 1600x900 frame sent as a bitmap took 25 ms, the browser
  // converting every pixel on the page's thread, against a frame's 16.7; as raw bytes it took under 4. ?up=bitmap and
  // ?up=premul (bitmaps decoded premultiplied: 23 ms) are kept to compare, with ?debug=film. The pictures are the same,
  // pixel for pixel, whichever way they go.
  const UP = ['premul', 'bitmap'].includes(query.get('up')) ? query.get('up') : 'pixels';
  const PREMUL = UP === 'premul' ? 'premultiply' : 'none';

  // Under reduced motion there is no film: the stylesheet lays the sections out as stills.
  const still = () => { film.classList.add('is-still'); html.classList.remove('is-coming'); stillHand(); };
  if (reduce) { still(); return; }

  const DEG = Math.PI / 180;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const mix = (a, b, t) => a + (b - a) * t;
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3.2);
  const geo = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // where you arrive from (lat, lon) going `dist` radians along bearing `brg` degrees
  function travel(lat, lon, brg, dist) {
    const p1 = lat * DEG, l1 = lon * DEG, b = brg * DEG;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(dist) + Math.cos(p1) * Math.sin(dist) * Math.cos(b));
    const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dist) * Math.cos(p1), Math.cos(dist) - Math.sin(p1) * Math.sin(p2));
    return [p2 / DEG, l2 / DEG];
  }
  // a direction along the ground at (lat, lon), `brg` degrees from north
  function bearing(lat, lon, brg) {
    const s = geo(lat, lon), east = [Math.cos(lon * DEG), 0, -Math.sin(lon * DEG)], north = cross(s, east);
    const c = Math.cos(brg * DEG), d = Math.sin(brg * DEG);
    return [north[0] * c + east[0] * d, north[1] * c + east[1] * d, north[2] * c + east[2] * d];
  }

  // ── the take-off, in seconds from the moment it starts (S) ─────────
  const T = {
    title: [0, .70],          // the title sets behind the mountains
    take: [.06, 1.0],         // the land swells and falls away under the camera (by TAKE at the end)
    tilt: [.05, 1.4],         // the flight's horizon rises from the photograph's to near the top of the frame
    deepen: [.75, 1.25],      // once the title has set, the sky deepens to the flight's own, the blue of height
    flight: [0, 2.05],        // the flight, behind the land and then alone: its first frame to its last
    ascent: [2.05, 3.02],     // from the seam over Cyprus, up and round to Europe
    words: 2.96,              // the words come in: by now the limb's glow is well under the stats' labels
    end: 3.02,                // where it stops: the climb's end, which the last of the playhead glides into (LAND)
  };
  const BACK = 1.6;           // a scroll up plays it back this many times as fast: 2.1 s
  const LAND = .30;           // going on, the last of it glides in: from 0.30 s before the end its speed falls by e every 0.30 s
  const FOOT = .10;           // scrolling on from the words, the Earth's foot has gone to space within this share of a window
  const HOLD = .12;           // if the flight's first frames are not in yet, it waits here: the title just setting
  // the night keeps its own clock, in seconds from the words' arrival, and runs once
  const NIGHT = [0, 4.0];     // the sun goes down across Europe
  const GOLD = [.5, 6.0];     // Cyprus, then the routes, then the gold through Europe (q -0.1 .. 1)
  const TITLE_SET = .30;      // how far the title sets, in window heights
  const TAKE_C = .28;         // the point the land swells from: in the sky over the middle, this far down the window

  // ── the descent, in seconds from the moment it starts (S - T.end) ──
  // A second scroll, at "What we do": a match cut. The view comes down onto Cyprus and turns to look at it as the
  // camera that took the evening's photograph looked at the flag on the table, from 24.6° off straight down, the rest
  // of the world going down into the dark; the flag's island comes onto the map's as a line of gold round its coast,
  // fills in to its deepest point and turns to the flag's copper. It is the island printed on the flag from the first
  // (the two coasts overlap 97%: tools/island.py; the map is laid on it), and at the match it is the cloth, and
  // the photograph opens in the island's own shape, growing out from it, a line of light at its edge, until it is the
  // whole window. Then the camera pulls back: the group goes to its place under
  // the title and the room behind them hardly moves (a dolly zoom), going out of focus and its light down, so the room
  // fills the window behind them and nothing is black. Then the words, on their own clock.
  const DV = {
    land: 1.55,               // the view arrives over Cyprus, the island where the flag's will be
    dark: [.40, 1.02],        // the rest of the world goes out, in a ring closing in on the island
    flood: [.58, 1.04],       // the gold: a line round the coast as the dark comes near, then in to the deepest point
    copper: [1.10, 1.50],     // and turns to the flag's copper
    swap: [1.48, 1.66],       // the flag's island over the Earth's (then the Earth's is gone, by the wipe's start)
    wipe: [1.70, 2.30],       // the photograph opens in the island's shape, from the island to the whole window
    pull: [2.06, 3.36],       // the pull-back, from before the opening has quite reached the window's corners
    focus: [2.00, 2.42],      // the room out of focus (before the group has gone far from it: what was behind the group is only seen soft)
    dim: [2.22, 3.26],        // the room's light down
    words: 3.18,              // the words come in
    end: 3.50,                // where it stops
  };
  // ── the turn, in seconds from the moment it starts (S - STOPS[2]) ──
  // A third scroll, at the evening: the postcard turns over to the next, and the plane is what turns it. It leaves its
  // stamp and goes out over the right edge, comes straight back in near and crosses the window right to left; as it
  // passes the postcard's middle the postcard turns, Youth Exchanges away to edge-on and Training Courses round to rest
  // (layTurn): one turn, as fast leaving the edge as it came to it, and past nothing. It was 1.62 s, the turn not
  // begun till 0.77 s, with a jolt at the edge (12.7 to 10 degrees a frame) and 4.8 degrees past and back at the end.
  const SL = {
    lift: [0, .36],           // the plane off its stamp, quickening, and out at the right
    cross: [.40, .98],        // back in near (2.4x, 2x on a phone) and across the window right to left
    away: .24,                // Youth Exchanges to edge-on, quickening (x^2), as the plane comes to the middle
    round: .50,               // Training Courses from edge-on to rest, slowing, from the speed the other left it at
    end: 1.20,                // where it stops: Training Courses at rest
  };
  // ── the paper plane, in seconds from the moment it starts (S - STOPS[3]): the rest of its times are gain.js's ──
  const GN = {
    under: .05,               // the postcard itself goes once the sheet that folds has been over it for a few frames
    day: 1.05,                // the sky is up as far as the window's top (Safari's own bar goes to its blue)
    end: 2.80,                // where it stops: the photographs at rest
  };
  // ── into the last photograph, in seconds from the moment it starts (S - STOPS[4]): start.js has the rest, and says when
  // the photograph is all of the window (G.open): the bar, gone since the print came near, is back in ink on its sky ──
  const ST = {
    end: 2.20,                // where it stops: on the road, the words said
  };
  // the island on the Earth and on the flag (tools/island.py): the map of its coast, and how the ground (km east and
  // south of `origin`) lies on the photograph (its pixels): scale, the north-south squash, the turn, where `origin` is
  const ISLE = {
    box: [32.05, 34.80, 34.40, 35.85], perTexel: 2, kmTexel: .265,
    mapDeep: 114.7,                                       // how deep the map's island is at its deepest, in its texels (its green's 255)
    origin: [35.10, 33.35], pxPerKm: 4.37748, squash: .90936, turn: -.005848, at: [1545.11, 3525.36],
    copper: [122 / 255, 64 / 255, 14 / 255],              // the flag's copper as the photograph has it
    // the flag's island (evening/isle.json: its coast to an eighth of a px), worked out here into how far every px of
    // `field` (its box in the photograph's px) is from that coast, exactly, as far as `band` px either side; and its
    // deepest point, with `depth` px of island all round it: the cloth opens in the island's own shape, grown about it
    field: [1059, 3203, 1034, 613], band: 48, deep: [1492.5, 3555.5], depth: 140.2,
  };

  // ── the hero's photograph ─────────────────────────────────────────
  const META = {
    W: 2880, H: 3840,
    planes: { far: [1299, 1760], ranges: [1376, 1760], valley: [1472, 2287], near: [1586, 3474], fern: [2998, 3840] },
    // the row from which each plane is opaque across its whole width, down to its last row: whatever it covers there is
    // never drawn
    solid: { far: 1466, ranges: 1661, valley: 1705, near: 2229, fern: 3428 },
    sky: { h: 1804, horizon: 1398.5 },
  };
  const ORDER = ['far', 'ranges', 'valley', 'near', 'fern'];
  // zoom, focus: how the photograph is laid on the window at rest. par: pointer drift in px at the edge of the window
  // (fine pointers only).
  const CFG = {
    desk: { zoom: 1.02, focus: .5,  par: { far: 2, ranges: 3.5, valley: 5.5, near: 8, fern: 10 } },
    mob:  { zoom: 1.50, focus: .06, par: { far: 0, ranges: 0, valley: 0, near: 0, fern: 0 } },
  };
  const HAZE = [228 / 255, 236 / 255, 245 / 255];

  // ── the evening's photograph ──────────────────────────────────────
  // AboutImage1, parted once along the outline of what stands in front of the wall (tools/evening.py): the group (five
  // people, the table, the flag across it) and the room behind them. Laid back on each other they are the photograph;
  // the page only turns the room's light down, so the group stands lit in the dark and the photograph has no frame.
  // front: the piece of the photograph the group is kept in (shares of it). heads, crown: the top of the tallest head
  // and of the others. left, right: the group's reach, elbow to elbow. anchor: the point the light opens from.
  const EVE = {
    W: 3024, H: 4032,
    front: [.110, .392, .9235, 1.0],
    heads: .4053, crown: .44063, left: .1263, right: .90774,
    anchor: [.5165, .60],
    // At rest the photograph is whole in its frame: the rows of it the frame shows (shares of its height), down to the
    // photograph's own foot, so the flag hanging down the table is whole, its olive branches too (they end at 0.99).
    // From over the ceiling's edge on a desktop; on a phone at least from 0.375, 0.03 over the tallest head, and at most
    // from 0.20 (measured in layEvening).
    crop: { desk: [.135, 1], foot: 1, least: .625, most: .80 },
    par: { front: 5, room: 2 },                           // pointer drift in px at the edge of the window (fine pointers only)
  };

  // ── the flight ────────────────────────────────────────────────────
  // A film made for this page: its first frame a sea of cloud under the hero's own sky, its last our own frame of
  // Cyprus (the seam, below). n frames of w x h, the horizon of the first at hf of its height. m for a window taller
  // than wide, d for the rest. Played by the scroll, two frames blended at a time (drawFlight). c: how the frames are
  // spaced along the scroll, the share of the film's change reached at frames k (n - 1) / 32 (tools/flight.py), so an
  // even scroll plays an even film though the camera in it is not even.
  const FLIGHT = {
    m: { n: 122, w: 720, h: 1280, hf: .062, c: [0, .0279, .0556, .0839, .1132, .1442, .1773, .2127, .2504, .2907, .3343, .3828, .4366, .495, .5568, .6201, .6825, .741, .7925, .8354, .8694, .8956, .916, .9327, .9465, .9573, .9654, .9719, .9777, .9831, .9882, .9935, 1] },
    d: { n: 122, w: 1600, h: 900, hf: .114, c: [0, .0254, .0482, .0701, .0925, .1162, .1414, .1687, .199, .2329, .2708, .3133, .3608, .412, .4653, .52, .5764, .6333, .688, .7381, .7819, .8188, .8498, .8768, .9005, .9203, .9365, .9499, .9618, .9724, .9818, .9907, 1] },
  };

  // ── the Earth ─────────────────────────────────────────────────────
  const HOME = [35.13, 33.43];                            // Cyprus
  const PLACES = [                                        // where the routes land: across Europe, unnamed
    [38.7223, -9.1393], [40.4168, -3.7038], [41.9028, 12.4964], [37.9838, 23.7275], [52.52, 13.405],
    [52.2297, 21.0122], [44.4268, 26.1025], [42.6977, 23.3219], [47.4979, 19.0402], [50.0755, 14.4378],
    [48.1486, 17.1077], [46.0569, 14.5058], [45.815, 15.9819], [48.2082, 16.3738], [52.3676, 4.9041],
    [50.8503, 4.3517], [48.8566, 2.3522], [54.6872, 25.2797], [56.9496, 24.1052], [59.437, 24.7536],
  ];
  // the routes' timing, shared with tools/countries.py, which bakes the moment each country turns gold
  const DUR = .30, SPREAD = .12;
  const REGION = [-30, 60, 20, 75];                       // the Europe tile: lon0, lon1, lat0, lat1
  const FOCAL = 1 / Math.tan(20 * DEG);                   // a 40° lens, measured top to bottom
  const SUN_LAT = 8;                                      // late summer: the north gets a night too
  const SUN = { ascent: [-15, -68], night: [-68, -128] }; // the longitude the sun stands over: afternoon over Cyprus at the seam, and
                                                          // the day going as the view climbs, sunset on the eastern Mediterranean as it settles
  // The seam: where the flight ends and the ray cast takes over. High over the eastern Mediterranean by day, looking
  // north-west toward Europe as the settled view does: Cyprus whole in the lower part of the frame, the curve of the
  // Earth near the top (desk, phone: alt in Earth radii, phi in degrees from straight down, ya where Cyprus sits in
  // half-heights from the centre). design/rebuild/flight/last-*.jpg is this frame, for the film's last.
  // x: the screens over which the film's last frames give way to it. ?seam=alt,phi,ya tries another (frozen only).
  const SEAM = { alt: [.08, .11], phi: [52, 50], ya: [-.28, -.42], x: .025 };
  if (query.has('seam')) { const v = query.get('seam').split(',').map(Number); SEAM.alt = [v[0], v[0]]; SEAM.phi = [v[1], v[1]]; SEAM.ya = [v[2], v[2]]; }
  const DECK = { at: HOME, half: .0118, h: .0012, up: 340 };   // the deck of cumulus is the film's now: the ray cast's is off
  const CY = [27.5, 38.5, 31.5, 40.5];                    // the sharper map of Cyprus and around it (tools/cyprus.py): lon0, lon1, lat0, lat1

  const home = geo(HOME[0], HOME[1]);
  const places = PLACES.map(([la, lo]) => { const v = geo(la, lo); return { v, w: Math.acos(clamp(dot(v, home), -1, 1)) }; })
    .sort((a, b) => a.w - b.w);                           // the nearest lands first: the fan opens outward
  const N = places.length;
  const START = places.map((_, i) => (i / (N - 1)) * (1 - DUR - SPREAD));

  // ── geometry ──────────────────────────────────────────────────────
  let W = 0, Hh = 0, dpr = 1, thrift = 1, desk = false, cfg = CFG.mob, scale = 1, ox = 0, oy = 0;
  let navBottom = 0, navInk = 0, settled = null, set = 'm';

  let takeC = [0, 0], zEnd = 2, skyXY = [0, 0], skyDy = null;
  function layout() {
    W = stage.clientWidth;
    Hh = stage.clientHeight;
    desk = mqDesk.matches;
    cfg = desk ? CFG.desk : CFG.mob;
    buildRise();
    const ridge = parseFloat(getComputedStyle(film).getPropertyValue('--ridge')) || .66;
    // the photograph at rest: its horizon on the ridge line, deep enough that the land reaches the window's foot
    const reach = ((1 - ridge) * Hh + 2) / (META.H - META.sky.horizon);
    scale = Math.max((W * cfg.zoom) / META.W, reach);      // css px per photograph px
    ox = -(META.W * scale - W) * cfg.focus;
    oy = ridge * Hh - META.sky.horizon * scale;
    // The take-off: the land swells about a point in the sky over the middle of the window, as a camera flying forward
    // and up sees it, far enough for the top of its highest plane to be under the window's foot as it ends.
    takeC = [W / 2, TAKE_C * Hh];
    zEnd = Math.max(1.2, (Hh + 24 - takeC[1]) / Math.max(1, oy + META.planes.far[0] * scale - takeC[1]));

    // the sky shares the land's scale whenever that covers the frame, so sky and land register exactly
    const need = Math.max(W / META.W, (ridge * Hh * 1.02) / META.sky.horizon);
    const sScale = Math.max(scale, need);
    const sx = sScale === scale ? ox : (W - META.W * sScale) / 2;
    const sy = ridge * Hh - META.sky.horizon * sScale;
    sky.style.width = META.W * sScale + 'px';
    sky.style.height = META.sky.h * sScale + 'px';
    skyXY = [sx, sy]; skyDy = null;

    // One canvas for both acts, so one budget: the ray cast runs per pixel. Two device pixels to the css pixel at most,
    // phones included: on a 3x phone that is 2.25 times fewer pixels to shade, for a photograph that shows no difference.
    const cap = fine ? 5.2e6 : 3.4e6;
    dpr = Math.min(window.devicePixelRatio || 1, DPR, Math.sqrt(cap / Math.max(1, W * Hh))) * thrift;
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(Hh * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    navBottom = navEl ? navEl.offsetHeight : 0;
    // the foot of the logo, the lowest thing on the bar (the bar's own box runs on under it)
    const brandEl = navEl && navEl.querySelector('.nav__brand');
    navInk = brandEl ? brandEl.offsetTop + brandEl.offsetHeight : navBottom - 16;
    restDrawn = false;
    settle();
    place();
    layEvening();
    layGain();
  }

  // ── the postcards' place on the window ────────────────────────────
  // Both postcards lie where the other does, at the same size. On a desktop the photograph whole at the left, as tall
  // as the window under the bar leaves room for (612 px at most), the title and the words at its right; on a phone as
  // wide as the window, the title and the stamp over the photograph and the words under it, all of it on one screen
  // (the window's foot is where a phone's bars leave it at their largest: 100svh; on iOS 26 the stage reaches under
  // them). The hand is as large as lets every word of both stand on their postcards. The evening's photograph is the
  // canvas's: its frame is where the descent puts it down, and the evening's paper has that place cut out of it.
  let eveRect = [0, 0, 300, 400], eveRoom = [0, 0, 300, 400], eveK0 = [0, 0, 300, 400], eveMatch = null, eveReach = 1, eveSet = 'm';
  let eveCrop = [0, 1], eveFrame = [0, 0, 300, 400], eveDim = -1, cardBox = null, cardDesk = false, cardK = 1;
  const svhProbe = document.createElement('div');
  svhProbe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  stage.appendChild(svhProbe);
  // how much of the stage a phone's bars leave at their largest
  const svhFoot = () => { const sv = query.has('svh') ? +query.get('svh') : svhProbe.offsetHeight; return sv > 0 ? Math.min(Hh, sv) : Hh; };
  const px = (el, x, y, w, h) => { el.style.left = x + 'px'; el.style.top = y + 'px'; if (w != null) el.style.width = w + 'px'; if (h != null) el.style.height = h + 'px'; };
  const eveStamp = eveCard && eveCard.querySelector('.card__stamp');
  const eveStampPlane = eveStamp && eveStamp.querySelector('.card__plane');
  const inkW = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
  // Where a title's handwritten letters lie in its line box (px from the box's top): from the tallest of them to the
  // foot of the g's tail. The hand's own ascent makes room for accents the titles do not have, so the box is no guide.
  const inkCtx = document.createElement('canvas').getContext('2d');
  function inkIn(el, lh) {
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize);
    inkCtx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const m = inkCtx.measureText(el.textContent.trim());
    const fa = m.fontBoundingBoxAscent || .96 * size, fd = m.fontBoundingBoxDescent || .30 * size;
    const base = (lh - fa - fd) / 2 + fa;
    return { top: base - (m.actualBoundingBoxAscent || .69 * size), bottom: base + (m.actualBoundingBoxDescent || .20 * size) };
  }
  const PLANE = 'M12 0C12-.8 11.4-1.3 10.2-1.3L2.8-1.3-4.6-10.8-6.6-10.8-2.2-1.3-8-1.2-10.4-4.7-12.1-4.7-11-.9-13-.45-13 .45-11 .9-12.1 4.7-10.4 4.7-8 1.2-2.2 1.3-6.6 10.8-4.6 10.8 2.8 1.3 10.2 1.3C11.4 1.3 12 .8 12 0Z';   // nose at +x, 25 units long, 21.6 across (the stamp's, drawn for this page)
  function layEvening() {
    if (LAST < 2 || !eveCard) return;
    clearTurn();                                            // laid out and measured as at rest
    const foot = svhFoot();
    const nav = navBottom || (desk ? 104 : 76), gut = clamp(.039 * W, 20, 56);
    let C, Fr, at, stamp, sizes, k = 1;
    if (desk) {
      // the photograph 3:4, as tall as the window leaves, the postcard up to 780 px tall; all that is on it (its
      // border, its gaps, the words' column, the type, the stamp) in proportion, a postcard 640 px tall or less
      // being 1 (k). The words' column 0.32 of the window, 340..420 px at 1; a narrow window takes from the column
      // first, down to 300, then from the photograph.
      const H0 = Math.min(foot - nav - 34, 780);
      k = Math.max(1, H0 / 640);
      const m = Math.round(14 * k), g = Math.round(36 * k);
      let phH = H0 - 2 * m, phW = Math.floor(phH * .75), tw = Math.round(k * clamp(Math.round(W * .32), 340, 420));
      const room = W - 2 * gut, across = () => m + phW + g + tw + g;
      if (across() > room) tw = Math.max(300, tw - (across() - room));
      if (across() > room) phW = Math.max(240, phW - (across() - room));
      phH = Math.round(phW * 4 / 3);
      const cw = across(), ch = phH + 2 * m;
      C = [Math.round((W - cw) / 2), Math.round(nav + Math.max(0, (foot - nav - 34 - ch) / 2)), cw, ch];
      Fr = [m, m, phW, phH];
      at = { x: m + phW + g, w: tw, top: Math.round(34 * k), foot: ch - Math.round(30 * k) };
      const sw = Math.round(44 * k);
      stamp = [cw - g - sw, at.top, sw, Math.round(52 * k)];
      sizes = [[34, 26], [32, 24.5], [30, 23], [28, 21.5], [26, 20]].map(([a, b]) => [+(a * k).toFixed(2), +(b * k).toFixed(2)]);
    } else {
      // the photograph 1.2:1 (on the evening's, 0.03 of it over the tallest head), as wide as the postcard less 10 px
      // a side; the postcard 14 px under the logo's foot (at the bar's foot less 16 it touched the logo)
      const top = Math.round((navInk || nav - 16) + 14), cw = W - 24, ch = Math.round(foot - top - 10), sw = 30, sh = 35.5;
      const phW = cw - 20, phH = Math.round(phW / 1.2);
      C = [12, top, cw, ch];
      Fr = [10, 14 + sh + 8, phW, phH];
      at = { x: 14, w: cw - 28, top: Fr[1] + phH + 12, foot: ch - 10, row: [14, 14, cw - 28 - sw - 12, sh] };
      stamp = [cw - 14 - sw, 14, sw, sh];
      sizes = [[23, 22], [22, 21], [21, 20], [20, 19], [19, 18]];
    }
    cardBox = C; cardDesk = desk; cardK = k;
    cards.forEach((c) => c.style.setProperty('--k', k.toFixed(4)));
    const titles = cards.map((c) => c.querySelector('.card__title')), notes = cards.map((c) => c.querySelector('.card__notes'));
    cards.forEach((c) => px(c, C[0], C[1], C[2], C[3]));
    // the title, written by the same hand, as large as lets the longest line of either fit its place: on a desktop
    // two lines over the words (80 px at most, at 1), on a phone one beside the stamp (42)
    titles.forEach((t) => { t.style.fontSize = '100px'; t.style.width = ''; });
    const long = Math.max(...titles.map((t) => desk ? Math.max(...[...t.children].map(inkW)) : inkW(t)));
    const TF = Math.min(desk ? 80 * k : 42, (desk ? at.w : at.row[2]) * 100 / long);
    let inkFoot = 0;
    const setTitles = (size) => {
      titles.forEach((t) => { t.style.fontSize = size.toFixed(2) + 'px'; });
      const lh = parseFloat(getComputedStyle(titles[0]).lineHeight) || size;
      // the letters of both titles together: of their first lines, and of their last
      const firsts = titles.map((t) => inkIn(desk ? t.children[0] : t, lh)), lasts = titles.map((t) => inkIn(desk ? t.children[t.children.length - 1] : t, lh));
      const inkTop = Math.min(...firsts.map((b) => b.top));
      inkFoot = Math.max(...lasts.map((b) => b.bottom)) + (desk ? lh * (titles[0].children.length - 1) : 0);
      let titleY;
      if (desk) {
        // the stamp's top on the tallest letters' top
        titleY = at.top;
        stamp[1] = Math.round(at.top + inkTop);
      } else {
        // the letters (the g's tail with them) and the stamp on one row, sharing its middle; the photograph under it
        const ih = inkFoot - inkTop, rowH = Math.max(at.row[3], ih);
        titleY = Math.round(at.row[1] + (rowH - ih) / 2 - inkTop);
        stamp[1] = Math.round(at.row[1] + (rowH - at.row[3]) / 2);
        Fr[1] = Math.round(at.row[1] + rowH + 8);
        at.top = Fr[1] + Fr[3] + 12;
      }
      titles.forEach((t) => { if (desk) px(t, at.x, titleY, at.w); else px(t, at.row[0], titleY); });
    };
    // the hand: the largest size at which every word of both stands on the postcard, the words 18 px (at 1) under
    // the title's last letters; on a desktop the title gives up to 18% of its size before the hand gives any
    const top = () => desk ? Math.round(at.top + Math.max(titles[0].offsetHeight, inkFoot) + 18 * k) : at.top;
    notes.forEach((n) => px(n, at.x, 0, at.w));
    let fits = false;
    const shares = desk ? [1, .94, .88, .82] : [1];
    find: for (const [L, T2] of sizes) {
      cards.forEach((c) => { c.style.setProperty('--lead', L + 'px'); c.style.setProperty('--term', T2 + 'px'); });
      for (const f of shares) {
        setTitles(TF * f);
        if (notes.every((n) => n.offsetHeight <= at.foot - top())) { fits = true; break find; }
      }
    }
    // a phone too short even for the smallest hand: the photograph gives up what the words still need, and no more
    if (!fits && !desk) {
      const over = Math.max(...notes.map((n) => n.offsetHeight - (at.foot - top())));
      const phH = Math.max(Math.round(.7 * Fr[3]), Fr[3] - Math.ceil(over)), phW = Math.round(phH * 1.2);
      Fr = [Math.round((C[2] - phW) / 2), Fr[1], phW, phH];
      at.top = Fr[1] + phH + 12;
    }
    notes.forEach((n) => { n.style.top = top() + 'px'; });
    cards.forEach((c) => { px(c.querySelector('.card__frame'), Fr[0], Fr[1], Fr[2], Fr[3]); hand(c.querySelector('.card__lead')); });
    if (eveStamp) px(eveStamp, stamp[0], stamp[1], stamp[2], stamp[3]);
    // The evening's paper with the photograph's place cut out of it, 1 px less each side: the paper lies over the
    // photograph's edge, which the canvas softens. It comes out from 2 px inside that place, so none of it is seen
    // before it does.
    const [cw, ch] = [C[2], C[3]], [fx, fy, fw, fh] = Fr, a = fx + 1, b = fy + 1, hw = fw - 2, hh = fh - 2, r = 1.5;
    const hole = `M0 0H${cw}V${ch}H0Z M${a + r} ${b}H${a + hw - r}A${r} ${r} 0 0 1 ${a + hw} ${b + r}V${b + hh - r}A${r} ${r} 0 0 1 ${a + hw - r} ${b + hh}H${a + r}A${r} ${r} 0 0 1 ${a} ${b + hh - r}V${b + r}A${r} ${r} 0 0 1 ${a + r} ${b}Z`;
    eveCard.style.setProperty('--hole', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}"><path fill-rule="evenodd" d="${hole}"/></svg>`)}")`);
    eveCard.style.setProperty('--from', `${fy + 2}px ${cw - fx - fw + 2}px ${ch - fy - fh + 2}px ${fx + 2}px`);
    // the photograph on the window: as wide as its place, its rows y0..1 in it (on a phone what is over the heads goes)
    eveFrame = [C[0] + fx, C[1] + fy, fw, fh];
    const y0 = Math.max(0, 1 - .75 * fh / fw), ph = fw / (EVE.W / EVE.H);
    eveCrop = [y0, 1];
    eveRect = [eveFrame[0], eveFrame[1] - y0 * ph, fw, ph];
    layCourse(C, Fr);
    layTurn();

    // The room on the way in: the group's photograph enlarged about the group's middle until it covers the window, 3%
    // over every edge, and never less than 1.25 times (on a phone covering alone would hardly move it).
    const [qx, qy, pw, phh] = eveRect;
    const ax = qx + EVE.anchor[0] * pw, ay = qy + EVE.anchor[1] * phh, o = .03;
    const ceil = (ay - qy) - .16 * phh;
    const m = Math.max(1.25, (ax + o * W) / (ax - qx), ((1 + o) * W - ax) / (qx + pw - ax), (ay + o * Hh) / (ay - qy), ((1 + o) * Hh - ay) / (qy + phh - ay),
      ceil > 0 ? ay / ceil : 1);
    eveRoom = [ax - (ax - qx) * m, ay - (ay - qy) * m, pw * m, phh * m];

    // The match: the photograph as large as covers the window's width, or as makes the island 0.30 (desktop) or 0.80
    // (phone) of it, whichever is larger; the island's middle on the window's middle column if the photograph still
    // covers it there, and as low as keeps the photograph's foot under the window's.
    const sc = Math.max(1.02 * W / EVE.W, (desk ? .30 : .80) * W / 926);
    const [ix, iy] = ISLE.at;
    const Xc = clamp(W / 2, W - (EVE.W - ix) * sc + 2, ix * sc - 2);
    const Yc = Math.max(.62 * Hh, Hh - (EVE.H - iy) * sc + 2);
    eveK0 = [Xc - ix * sc, Yc - iy * sc, EVE.W * sc, EVE.H * sc];
    // how many times the island must grow about its deepest point to hold the whole window: the circle of island
    // about that point reaching the farthest corner
    eveReach = 1.08 * Math.max(...[[0, 0], [W, 0], [0, Hh], [W, Hh]].map(([x, y]) => Math.hypot((x - eveK0[0]) / sc - ISLE.deep[0], (y - eveK0[1]) / sc - ISLE.deep[1]))) / ISLE.depth;
    // The camera that sees the island so: `origin` at (Xc, Yc), from the angle whose cosine is the squash, so many css
    // px to a km. Its distance along the line of sight from the scale; its height from that and the angle (law of
    // cosines on the sphere, by halving).
    const ya = 1 - 2 * Yc / Hh, xs = (Xc - W / 2) * 2 / Hh, alpha = Math.acos(ISLE.squash);
    const perKm = sc * ISLE.pxPerKm;
    const L = FOCAL * Hh / (2 * perKm) / Math.cos(Math.atan(ya / FOCAL)) / 6371;
    let lo = 1.00001, hi = 3;
    for (let i = 0; i < 60; i++) {
      const D = (lo + hi) / 2, nu = Math.asin(Math.sin(alpha) / D);
      if (L * L + D * D - 2 * L * D * Math.cos(nu) - 1 > 0) hi = D; else lo = D;
    }
    const D = (lo + hi) / 2, nu = Math.asin(Math.sin(alpha) / D);
    eveMatch = { alt: D - 1, phi: nu - Math.atan(ya / FOCAL), ya, xs, head: ISLE.turn / DEG, sc };
  }

  // ── Training Courses' photograph on its postcard ──────────────────
  // The morning's three planes (rooms/*.webp, tools/rooms.py) on its own sky (rooms/sky.json): at rest they are the
  // photograph. On a desktop all of it; on a phone from 0.25 of its height down (the top of the sky goes, the cabin's
  // roof stays).
  const MORN = { W: 1536, H: 2048, top: .25 };
  const crsFrameEl = course && course.querySelector('.course__frame');
  const crsLand = [];
  let crsFrame = [0, 0, 300, 400], crsPhoto = [0, 0, 300, 400], crsSky = null, skyData = null, skyKey = '';
  let flyer = null, flyerPath = null, courseReady = false, courseAsked = false;
  function layCourse(C, Fr) {
    if (LAST < 3 || !crsSky) return;
    const [, , fw, fh] = Fr, bh = fw * MORN.H / MORN.W, by = cardDesk ? fh - bh : -MORN.top * bh;
    crsFrame = [C[0] + Fr[0], C[1] + Fr[1], fw, fh];
    crsPhoto = [0, by, fw, bh];
    crsLand.forEach((im) => px(im, 0, Math.round(by * 10) / 10, fw, Math.round(bh * 10) / 10));
    drawMorningSky();
  }

  // A path by its length: where it is s px along, and which way it heads (degrees).
  function pathOf(P) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = S[S.length - 1];
    const at = (s) => {
      s = clamp(s, 0, L);
      let lo = 1, hi = P.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; }
      const u = (s - S[lo - 1]) / Math.max(1e-6, S[lo] - S[lo - 1]);
      return [mix(P[lo - 1][0], P[lo][0], u), mix(P[lo - 1][1], P[lo][1], u), Math.atan2(P[lo][1] - P[lo - 1][1], P[lo][0] - P[lo - 1][0]) / DEG];
    };
    return { L, at };
  }
  const cubicPath = (p0, p1, p2, p3) => {
    const P = [];
    for (let i = 0; i <= 240; i++) { const t = i / 240, u = 1 - t; P.push([0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])); }
    return pathOf(P);
  };
  // a curve through (time, value) points that never runs back (monotone cubic): how far the plane is along at a time
  function mono(pts) {
    const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  // The morning's sky: a uniform cubic B-spline over a coarse grid of the photograph's own sky colours, the same the
  // land was cut against (rooms.js drew it so), held at its edge values above the photograph. At half the device's
  // pixels, each value dithered by half a level, so no step of the ramp shows.
  function skyAxis(n, count, at) {
    const idx = new Int32Array(count * 4), w = new Float32Array(count * 4);
    for (let k = 0; k < count; k++) {
      const s = clamp(at(k), 0, 1) * (n - 1), i = Math.min(Math.floor(s), n - 2), x = s - i, o = k * 4;
      w[o] = (1 - x) ** 3 / 6; w[o + 1] = (3 * x ** 3 - 6 * x * x + 4) / 6; w[o + 2] = (-3 * x ** 3 + 3 * x * x + 3 * x + 1) / 6; w[o + 3] = x ** 3 / 6;
      for (let a = 0; a < 4; a++) idx[o + a] = clamp(i - 1 + a, 0, n - 1);
    }
    return { idx, w };
  }
  function drawMorningSky() {
    if (!skyData || !crsSky) return;
    const [, , fw, fh] = crsFrame, [, by, bw, bh] = crsPhoto;
    px(crsSky, 0, 0, fw, fh);
    const k = Math.min(window.devicePixelRatio || 1, 3) / 2;
    const cw = Math.max(2, Math.round(fw * k)), ch = Math.max(2, Math.round(fh * k));
    const key = `${cw}x${ch}:${by.toFixed(1)}`;
    if (key === skyKey) return;
    skyKey = key;
    const { gu, gv, hold, q, rgb } = skyData;
    const U = skyAxis(gu, cw, (i) => ((i + .5) * fw / cw) / bw);
    const V = skyAxis(gv, ch, (j) => clamp(((j + .5) * fh / ch - by) / bh, 0, hold) / hold);
    const rows = new Float32Array(gv * cw * 3);          // each of the grid's rows, splined across
    for (let j = 0; j < gv; j++) for (let x = 0; x < cw; x++) {
      const o = x * 4; let r = 0, g = 0, b = 0;
      for (let a = 0; a < 4; a++) { const s = (j * gu + U.idx[o + a]) * 3, wt = U.w[o + a]; r += rgb[s] * wt; g += rgb[s + 1] * wt; b += rgb[s + 2] * wt; }
      const d = (j * cw + x) * 3; rows[d] = r / q; rows[d + 1] = g / q; rows[d + 2] = b / q;
    }
    crsSky.width = cw; crsSky.height = ch;
    const ctx = crsSky.getContext('2d'), img = ctx.createImageData(cw, ch), pd = img.data;
    let seed = 0x9e3779b9;
    for (let yy = 0; yy < ch; yy++) {
      const o = yy * 4, r0 = V.idx[o] * cw * 3, r1 = V.idx[o + 1] * cw * 3, r2 = V.idx[o + 2] * cw * 3, r3 = V.idx[o + 3] * cw * 3;
      const w0 = V.w[o], w1 = V.w[o + 1], w2 = V.w[o + 2], w3 = V.w[o + 3];
      for (let x = 0; x < cw; x++) {
        const s = x * 3, d = (yy * cw + x) * 4;
        seed = (seed * 1664525 + 1013904223) | 0;
        const n = ((seed >>> 8) & 0xffff) / 65536;        // one dither value a pixel, the same for its three channels
        pd[d] = rows[r0 + s] * w0 + rows[r1 + s] * w1 + rows[r2 + s] * w2 + rows[r3 + s] * w3 + n;
        pd[d + 1] = rows[r0 + s + 1] * w0 + rows[r1 + s + 1] * w1 + rows[r2 + s + 1] * w2 + rows[r3 + s + 1] * w3 + n;
        pd[d + 2] = rows[r0 + s + 2] * w0 + rows[r1 + s + 2] * w1 + rows[r2 + s + 2] * w2 + rows[r3 + s + 2] * w3 + n;
        pd[d + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // Training Courses' own pieces, made once the film is an act (a still has none of them): the sky and the three
  // planes in its frame, and the plane that turns the postcard over.
  function buildCourse() {
    if (LAST < 3 || !course) return;
    crsSky = document.createElement('canvas');
    crsSky.className = 'course__sky';
    crsFrameEl.appendChild(crsSky);
    for (let i = 0; i < 3; i++) {
      const im = new Image();
      im.className = 'course__land'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
      crsLand.push(im);
      crsFrameEl.appendChild(im);
    }
    flyer = document.createElement('div');
    flyer.className = 'film__flyer'; flyer.setAttribute('aria-hidden', 'true');
    flyer.innerHTML = `<svg width="1" height="1"><path d="${PLANE}" fill="#D9AE3A"/></svg>`;
    flyerPath = flyer.querySelector('path');
    course.after(flyer);
  }
  // its pictures: after the evening's (or at once, arriving at it); the turn waits for them at the evening
  function loadCourse() {
    if (LAST < 3 || !crsSky || courseAsked) return;
    courseAsked = true;
    const set = crsFrame[2] * Math.min(window.devicePixelRatio || 1, 3) > 1300 ? 'd' : 'm';   // 1536 or 1180 px across
    const field = fetch('rooms/sky.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { skyData = d; skyKey = ''; drawMorningSky(); });
    const land = crsLand.map((im, i) => { im.src = `rooms/${['far', 'mid', 'near'][i]}-${set}.webp`; return im.decode ? im.decode() : Promise.resolve(); });
    const done = () => { courseReady = true; wake(); };
    Promise.all([field].concat(land)).then(done, (err) => { console.error('film:', err); done(); });
  }

  // ── the turn's geometry, for this window ───────────────────────────
  // The plane: from its stamp along a curve that rises and leaves over the right edge; then back in near, from past
  // the right edge at the crossing's height (half the window's; 0.46 of it on a phone), straight across, quickening
  // into it and easing off. The postcards turn about their upright middle line as it passes there: the evening's away
  // to edge-on in 0.32 s, gathering pace; Training Courses' from edge-on to rest in 0.56 s, a little past and back.
  let TG = null, turnX = null, restDrawn = false;
  function layTurn() {
    TG = null; turnX = null;
    if (LAST < 3 || !eveStamp || !flyer || !cardBox) return;
    const so = stage.getBoundingClientRect(), sr = eveStamp.getBoundingClientRect();
    const p0 = [sr.left - so.left + sr.width / 2, sr.top - so.top + sr.height / 2], s0 = .92 * sr.height / 52;
    const yS = Math.round(Hh * (desk ? .5 : .46)), xIn = W + 30, xEnd = -60;
    const OUT = cubicPath(p0, [p0[0] + 70, p0[1] - 110], [W - 90, yS - 230], [W + 90, yS - 90]);
    const across = (x) => { const u = span(x, SL.cross[0], SL.cross[1]); return mix(xIn, xEnd, .5 * eio3(u) + .5 * u); };
    const [cx, cy, cw, ch] = cardBox, mid = cx + cw / 2;
    let tMid = SL.cross[1];
    for (let x = SL.cross[0]; x <= SL.cross[1]; x += .002) if (across(x) <= mid) { tMid = x; break; }
    // the halves of the turn about the plane's passing; Training Courses' ease (1 - (1 - v)^q) leaves the edge at the
    // speed Youth Exchanges' (u^2) reaches it with: q = 2 x round / away
    const f2 = Math.min(SL.end, tMid + SL.round);
    TG = { p0, s0, yS, big: desk ? 2.4 * cardK : 2, OUT, across, FL: [tMid - SL.away, tMid, f2], q: 2 * (f2 - tMid) / SL.away, origin: `${(cx + cw / 2).toFixed(1)}px ${(cy + ch / 2).toFixed(1)}px` };
  }

  // ── the turn ──────────────────────────────────────────────────────
  // A function of x alone (S - STOPS[2]), so going back is the same played backwards. At 0 the evening stands as it
  // was; at the end Training Courses is at rest and the evening is neither seen nor drawn. The evening's postcard is
  // the canvas (its photograph) and the section over it (its paper and words): both turn as one.
  const eio3 = (x) => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eOut3 = (x) => 1 - (1 - clamp(x, 0, 1)) ** 3;
  const crsCls = {};
  const cflag = (name, on) => { if (crsCls[name] === on) return; crsCls[name] = on; course.classList.toggle(name, on); };
  const turnTf = (ry, z, sc) => `perspective(2000px) translateZ(${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
  // a postcard turning away from the light darkens toward its near edge
  const shadeOf = (card, ry) => {
    const el = card && card.querySelector('.card__shade');
    if (!el) return;
    const k = Math.abs(Math.sin(ry * DEG));
    el.style.opacity = k > .02 ? '1' : '0';
    if (k > .02) el.style.background = `linear-gradient(90deg, rgba(0, 0, 0, ${(.38 * k).toFixed(3)}), rgba(0, 0, 0, ${(.08 * k).toFixed(3)}))`;
  };
  function clearTurn() {
    if (!course) return;
    canvas.style.transform = evening.style.transform = course.style.transform = '';
    turnX = null;
  }
  function turn(x) {
    if (!TG) return;
    x = clamp(x, 0, SL.end);
    if (x === turnX) return;
    const was = turnX;
    turnX = x;
    const g = TG, on = x > 1e-4, [f0, f1, f2] = g.FL;
    // at rest from 0.05 s short of the end: what is left of the turn there is under a hundredth of a degree, and the
    // playhead's own last glide into its stop would hold the words back from being selected for a second more
    const done = x >= f2 - .05;
    // the plane: off its stamp and out at the right, gold to the sun's; back in near, across
    let pose = null;
    if (on && x < SL.lift[1]) {
      const L1 = SL.lift[1], q = span(x, 0, L1), [ax, ay, aa] = g.OUT.at((.8 * q * q * q + .2 * q) * g.OUT.L), c = span(x, .11 * L1, .64 * L1);
      pose = [ax, ay, mix(-38, aa, eOut3(span(x, 0, .39 * L1))), mix(g.s0, desk ? 1.3 * cardK : 1.1, eio3(q)), `rgb(${Math.round(mix(217, 244, c))}, ${Math.round(mix(174, 211, c))}, ${Math.round(mix(58, 94, c))})`];
    } else if (x >= SL.cross[0] && x < SL.cross[1]) pose = [g.across(x), g.yS, 180, g.big, '#F4D35E'];
    if (eveStampPlane) eveStampPlane.style.opacity = on ? '0' : '';
    flyer.style.visibility = pose ? 'visible' : 'hidden';
    if (pose) {
      flyer.style.transform = `translate(${pose[0].toFixed(2)}px, ${pose[1].toFixed(2)}px)`;
      flyerPath.setAttribute('transform', `rotate(${pose[2].toFixed(2)}) scale(${pose[3].toFixed(4)})`);
      flyerPath.setAttribute('fill', pose[4]);
      flyer.style.filter = pose[3] > 1.15 ? `drop-shadow(0 ${(3 + 4 * pose[3]).toFixed(1)}px ${(3 + 4 * pose[3]).toFixed(1)}px rgba(0, 0, 0, .4))` : '';
    }
    // the postcards turn as the plane passes their middle
    const eveOn = x < f1, u = span(x, f0, f1) ** 2, v = 1 - (1 - span(x, f1, f2)) ** g.q;
    const ryE = -90 * u, ryC = 90 - 90 * v;
    const tfE = on && eveOn && u > 0 ? turnTf(ryE, 30 * u, 1 - .05 * u) : '';
    const tfC = !eveOn && !done ? turnTf(ryC, 30 * (1 - v), .95 + .05 * v) : '';
    canvas.style.transformOrigin = evening.style.transformOrigin = course.style.transformOrigin = g.origin;
    canvas.style.transform = evening.style.transform = tfE;
    course.style.transform = tfC;
    shadeOf(eveCard, tfE ? ryE : 0);
    shadeOf(crsCard, tfC ? ryC : 0);
    evening.style.visibility = canvas.style.visibility = eveOn ? '' : 'hidden';
    cflag('is-on', !eveOn);
    cflag('is-in', done);
    flag(film, 'is-slide', on && !done);
    if (eveOn && was != null && was >= f1) restDrawn = false;   // the canvas is seen again: drawn again
  }

  // ── "What you gain" ───────────────────────────────────────────────
  // gain.js makes it: its canvas over the title, its pictures, the plane, the line and their motion. Here: when it is
  // fetched (once the descent to the evening is under way), what it is told of the window, and its clock.
  let G = null, gainAsked = false, gainT = 0, gainFoot = 0, moving = false, startReady = false, landing = false;
  const gainWin = () => ({ W, H: Hh, foot: svhFoot(), desk: cardDesk, dpr, card: cardBox, frame: [crsFrame[0] - cardBox[0], crsFrame[1] - cardBox[1], crsFrame[2], crsFrame[3]] });
  // each piece of its work waits for a frame in which the film is not moving
  const calm = () => new Promise((res) => { const look = () => (moving ? requestAnimationFrame(look) : res()); requestAnimationFrame(look); });
  function loadGain() {
    if (LAST < 4 || gainAsked || !cardBox) return;
    gainAsked = true;
    import('./gain.js').then((m) => {
      G = m.default({ stage, section: gained, course, evening, load, end: GN.end });
      return G.load(gainWin(), calm);
    }).then(() => {
      // arriving straight at it (a reload lower down the page) it comes in softly
      if (S > STOPS[3] + .05 && !landing) film.classList.add('is-late');
      tail = 3;
      wake();
      loadStart();
    }, (err) => {
      console.error('film:', err); landed(false); if (G) G.undo(); G = null; if (LAST > 3) endAt(3);
      cflag('is-under', false); flag(html, 'is-day', false); flag(html, 'is-road', false);      // (arriving at the end, these were set for it)
      wake();
    });
  }
  // and what the last of its photographs opens on (start.js, drawn on the same canvas), as soon as the line can be drawn
  function loadStart() {
    if (LAST < 5) return;
    import('./start.js').then((m) => G.follow(m.default, started, calm, ST.end)).then(() => { startReady = true; landed(true); tail = 3; wake(); },
      (err) => { console.error('film:', err); landed(false); if (LAST > 4) endAt(4); wake(); });
  }
  // Arriving straight at the last stop, its still stands there until it can be drawn, and gives way to it.
  const layStill = (r) => { if (r && r.W === W && r.H === Hh) for (const k of ['at', 'size']) started.style.setProperty('--still-' + k, r[k]); };
  function land() {
    if (LAST < 5) return;
    landing = true; started.classList.add('is-landing');
    // where the photograph lay when the page was left, in the same window: the still lies there too
    layStill(history.state && history.state.road);
  }
  function landed(well) {
    if (!landing) return;
    landing = false;
    started.classList.remove('is-landing');
    if (well) { layStill(G.still); started.classList.add('is-landed'); setTimeout(() => started.classList.remove('is-landed'), 800); }
  }
  // a window being dragged is laid out once it has stopped
  let gainLay = 0;
  function layGain() {
    if (LAST < 4 || !G || !cardBox) return;
    clearTimeout(gainLay);
    if (!G.ready) { G.lay(gainWin()); return; }
    gainLay = setTimeout(() => { if (LAST > 3 && G) { layCourseFlat(() => G.lay(gainWin())); tail = 3; wake(); } }, 120);
  }
  // measured as at rest: a postcard half way through its turn is laid flat for it
  function layCourseFlat(f) { const x = turnX; clearTurn(); f(); if (x != null) turn(x); }
  function drawGain(now) {
    const x = S - STOPS[3];
    // (arriving straight at the last stop, nothing until it is all there)
    if (x <= 1e-4 || !G || !G.ready || (LAST > 4 && !startReady && S > STOPS[4] + .05)) { if (G) G.hide(); return false; }
    G.draw(x, gainT, mx, my);
    return true;
  }

  const titleEl = hero.querySelector('.hero__title');

  // Where the flight's frames lie on the screen. At the end: covering the window about its centre, so on the window the
  // film was made for it is the whole frame, and on any other the frame cut to the window; the ray cast at the seam is
  // cut the same way (seamLens), so the film's last frame and the Earth that follows lie on each other. At the start:
  // moved so the first frame's horizon lies on the photograph's at rest; it comes to the end's place as the view tips
  // down over the cloud (T.tilt), its horizon rising up the window while the land falls away under it.
  let quad = [0, 0, 1, 1], quadStart = [0, 0, 1, 1], quadEnd = [0, 0, 1, 1], seamLens = [0, 0, 0], horizonY = 0;
  function place() {
    if (FL.F && FL.set !== (desk ? 'd' : 'm') && heroReady) fetchFlight();
    const F = FLIGHT[desk ? 'd' : 'm'], ar = F.w / F.h;
    const yh = oy + META.sky.horizon * scale;
    horizonY = yh;
    const qh = Math.max(Hh, W / ar), qw = qh * ar, qx = (W - qw) / 2, qy = (Hh - qh) / 2;
    quadEnd = [qx, qy, qw, qh];
    const sh = F.hf ? Math.max(qh, (Hh - yh) / (1 - F.hf)) : qh, sw = sh * ar;
    quadStart = [(W - sw) / 2, F.hf ? yh - F.hf * sh : (Hh - sh) / 2, sw, sh];
    quad = quadEnd;
    const k = Hh / qh;
    const c = [ar * ((W - 2 * qx) / qw - 1), (qh - Hh + 2 * qy) / qh];
    seamLens = [FOCAL / k, -c[0] / k, -c[1] / k];
  }

  const quadAt = (s) => { const m = ease(span(s, T.tilt[0], T.tilt[1])); return quadStart.map((v, j) => mix(v, quadEnd[j], m)); };
  const horizonAt = (s) => { const q = quadAt(s); return q[1] + FLIGHT[desk ? 'd' : 'm'].hf * q[3]; };

  // Where the ascent comes to rest: Cyprus low in the frame, the horizon just under the words, Europe between.
  function settle() {
    let bottom = 0;
    for (const el of orbit.children) bottom = Math.max(bottom, el.offsetTop + el.offsetHeight);
    const alt = desk ? .46 : .78;
    const head = desk ? 316 : 321;
    // the limb, in half-heights from the centre: far enough under the words that the air's glow never reaches them
    const yl = clamp(1 - 2 * (bottom + (desk ? .095 : .10) * Hh) / Hh, -.5, .55);
    const yc = 1 - 2 * (desk ? .865 : .875);                                          // Cyprus
    const D = 1 + alt;
    const phi = Math.asin(1 / D) - Math.atan(yl / FOCAL);
    const nu = phi + Math.atan(yc / FOCAL);
    const theta = Math.asin(Math.min(1, D * Math.sin(nu))) - nu;
    const [lat, lon] = travel(HOME[0], HOME[1], head + 180, theta);
    settled = { lat, lon, alt, head, pitch: phi / DEG, phi, yc };
  }

  // ── one scroll, one stop ──────────────────────────────────────────
  // The film has six stops: the hero, "What we do", the evening, Training Courses, "What you gain", the road. Short of the
  // last the page does not scroll: a scroll of any kind (a flick, a turn of the wheel, a key) only sets the goal to the next
  // stop, and the film (S, in seconds) plays toward it on its own clock, a critically damped spring whose top speed is one
  // second a second, so however hard the scroll the film neither hurries nor skips. One scroll is one stop: more of it while
  // the film is on its way is not counted. At the last stop the page scrolls on as usual; a scroll up from its very top sets
  // the goal back a stop, played at BACK times the speed. A scroll the other way while it plays turns it round where it is.
  const STOPS = [0, T.end].concat(evening ? [T.end + DV.end] : [], course ? [T.end + DV.end + SL.end] : [], gained ? [T.end + DV.end + SL.end + GN.end] : [], started ? [T.end + DV.end + SL.end + GN.end + ST.end] : []);
  let LAST = STOPS.length - 1, END = STOPS[LAST];
  let St = 0, S = 0, Sv = 0, goal = 0;
  const StRaw = () => St;
  const goalAt = (s) => { let g = 0; for (let i = 1; i <= LAST; i++) if (s >= STOPS[i] - .07) g = i; return g; };   // the stop a held film stands at, or last passed
  let mxT = 0, myT = 0, mx = 0, my = 0;
  const held = () => frozen == null && (goal < LAST || S < END - 1e-3);
  const there = () => Math.abs(S - STOPS[goal]) < .09;      // as good as arrived: the next scroll is a new one
  function go(to) {
    to = clamp(to, 0, LAST);
    if (frozen != null || goal === to) return;
    goal = to;
    St = STOPS[to];
    arm();
    wake();
  }
  // one scroll: on a stop (1) or back one (-1)
  function nudge(dir) {
    if (frozen != null) return;
    if (!there() && dir === Math.sign(STOPS[goal] - S)) return;   // it is on its way there already
    go(goal + dir);
  }
  // The frame the flight shows at a share u of its scroll, and the share at which it shows frame f.
  function frameOf(u, F) {
    u = clamp(u, 0, 1);
    const c = F.c;
    if (!c) return u * (F.n - 1);
    const K = c.length - 1;
    let lo = 0, hi = K;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (c[mid] <= u) lo = mid; else hi = mid; }
    return (lo + (c[hi] > c[lo] ? (u - c[lo]) / (c[hi] - c[lo]) : 0)) / K * (F.n - 1);
  }
  function shareOf(f, F) {
    const x = clamp(f / (F.n - 1), 0, 1), c = F.c;
    if (!c) return x;
    const K = c.length - 1, k = Math.min(K - 1, Math.floor(x * K));
    return mix(c[k], c[k + 1], x * K - k);
  }
  // Until the flight's first frames are in, the take-off waits just after it starts; while the rest are arriving, at
  // the last frame it has. On any ordinary line this never shows: the frames come in while the hero is being read.
  // And at the film's end it waits for the Earth's maps, on frames that already look like the Earth. (A page restored
  // lower down stands at the last stop from the start: past a thing's place there is no going back to wait for it.)
  function flightHold(x) {
    const before = S < T.flight[1];
    if (!flightFailed && before) {
      if (!flightReady) return Math.min(x, HOLD);
      if (FL.fetching && FL.got < FL.F.n) x = Math.min(x, T.flight[0] + shareOf(Math.max(0, FL.got - 1), FL.F) * (T.flight[1] - T.flight[0]));
    }
    if (!earthReady && heroReady && before) x = Math.min(x, flightFailed ? HOLD : T.flight[1] - SEAM.x);
    // and the descent does not leave the words until its pictures are on the card
    if (!diveReady && S < T.end + .05) x = Math.min(x, T.end);
    // and the evening does not change for Training Courses until its pictures are in
    if (LAST > 2 && !courseReady && S < STOPS[2] + .05) x = Math.min(x, STOPS[2]);
    // nor does Training Courses fold until what it folds into is
    if (LAST > 3 && !(G && G.ready) && S < STOPS[3] + .05) x = Math.min(x, STOPS[3]);
    // nor does the last photograph open until there is something behind it
    if (LAST > 4 && !startReady) x = S < STOPS[4] + .05 ? Math.min(x, STOPS[4]) : END;
    return x;
  }
  // a critically damped spring with a top speed (after Unity's SmoothDamp)
  function follow(dt) {
    const St = flightHold(frozen != null ? frozen : StRaw());
    if (frozen != null || dt <= 0) { S = St; Sv = 0; return; }
    const tau = fine ? .18 : .14;
    // Going on, the last of each stretch glides in. Going back to the hero it runs in as it always has; going back to
    // a stop that is not the hero it glides in too, from as far out as its speed needs.
    const stop = frozen != null ? St : STOPS[goal];
    const vmax = St >= S ? clamp((stop - S) / LAND, .02, 1) : goal ? BACK * clamp((S - stop) / (LAND * BACK), .02, 1) : BACK;
    const omega = 2 / tau, x = omega * dt;
    const e = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
    const change = clamp(S - St, -vmax * tau, vmax * tau);
    const to = S - change;
    const temp = (Sv + omega * change) * dt;
    Sv = (Sv - omega * temp) * e;
    let out = to + (change + temp) * e;
    if ((St - S > 0) === (out > St)) { out = St; Sv = 0; }
    S = Math.abs(St - out) < 1e-4 && Math.abs(Sv) < 1e-3 ? St : out;
  }

  // ── the hero's planes ─────────────────────────────────────────────
  // The take-off: the land swells about takeC as the camera flies forward and up, slowly at first while the title sets,
  // quickest as it leaves the window. All five planes as one piece: a plane moving apart from the one behind it would
  // open a gap the photograph has nothing for.
  let enter = 0, enterAt = 0;
  const takeZ = (s) => 1 + (zEnd - 1) * Math.pow(span(s, T.take[0], T.take[1]), 2);
  const landEnter = () => (1 - easeOut(enter)) * .18 * Hh;
  function rect(k, s) {
    const [y0, y1] = META.planes[k];
    const par = cfg.par[k] * Math.min(1, W / 1440) * (1 - span(s, 0, .3));
    const z = takeZ(s), [cx, cy] = takeC;
    const x = ox + mx * par, y = oy + y0 * scale + landEnter() + my * par * .4;
    return [cx + (x - cx) * z, cy + (y - cy) * z, META.W * scale * z, (y1 - y0) * scale * z];
  }

  // ── the camera ────────────────────────────────────────────────────
  const deckC = geo(DECK.at[0], DECK.at[1]);
  // the plate's axes on the ground: its top-left corner, where its light comes from, toward the west-north-west
  const deckU = bearing(DECK.at[0], DECK.at[1], DECK.up);
  const deckR = bearing(DECK.at[0], DECK.at[1], DECK.up + 90);

  // How far up the crane is (in log altitude, 0 at the seam, 1 settled) against the act's progress. It starts at half
  // the speed it climbs at in the middle: the film has just come down onto Cyprus and eased as it arrived, so the
  // climb takes over from rest without a stop between them; then it climbs, and eases into the settle.
  let rise = null;
  function buildRise() {
    const n = 256;
    const g = (f) => .6 + .6 * Math.exp(-((f / .08) ** 2)) + 1.0 * ss((f - .55) / .45);
    const cum = new Float32Array(n + 1);
    for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + g((i - .5) / n) / n;
    rise = { cum, n };
  }
  function climbAt(u) {
    const { cum, n } = rise, t = clamp(u, 0, 1) * cum[n];
    let lo = 0, hi = n;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < t) lo = mid; else hi = mid; }
    return (lo + (cum[hi] > cum[lo] ? (t - cum[lo]) / (cum[hi] - cum[lo]) : 0)) / n;
  }

  // The ascent is a crane. It starts where the flight ends, cut as the film's last frame was (the lens), holds the
  // island, then climbs and pulls back until Europe is out to the horizon, so the frame is never somewhere nobody chose.
  function poseAt(s) {
    const u = span(s, T.ascent[0], T.ascent[1]);
    const n = nightP;
    const P = settled, j = desk ? 0 : 1;
    const alt = Math.exp(mix(Math.log(SEAM.alt[j]), Math.log(P.alt), climbAt(u))) * (1 + .035 * n);
    const D = 1 + alt;
    const g = ease(span(u, .031, .969));
    const phi = mix(SEAM.phi[j] * DEG, P.phi, g);           // radians from straight down
    const ya = mix(SEAM.ya[j], P.yc, g);                     // where the island sits in the frame
    const nu = phi + Math.atan(ya / FOCAL);
    const theta = Math.asin(clamp(D * Math.sin(nu), -1, 1)) - nu;
    const head = P.head + 1.6 * n;                           // toward the north-west, as the settled view
    const [lat, lon] = travel(HOME[0], HOME[1], head + 180, theta);
    const k = { lat, lon, alt, head, pitch: phi / DEG, lens: ease(span(u, 0, .31)) };
    const lean = ss(span(s, T.words, T.end));
    k.lon += mx * 1.2 * lean;
    k.lat -= my * .8 * lean;
    return k;
  }

  // ── the descent's camera ──────────────────────────────────────────
  // a curve through points, never overshooting them and level at both ends (monotone cubic, after Fritsch and Carlson)
  function curve(pts) {
    const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  function slerp(a, b, t) {
    const om = Math.acos(clamp(dot(a, b), -1, 1)), so = Math.sin(om);
    if (so < 1e-6) return a.slice();
    const ka = Math.sin((1 - t) * om) / so, kb = Math.sin(t * om) / so;
    return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
  }
  const isleAt = geo(ISLE.origin[0], ISLE.origin[1]);
  // east and north on the ground at the island's middle, for the dive's shader
  const ISLE_EN = [[Math.cos(ISLE.origin[1] * DEG), 0, -Math.sin(ISLE.origin[1] * DEG)],
    [-Math.sin(ISLE.origin[0] * DEG) * Math.sin(ISLE.origin[1] * DEG), Math.cos(ISLE.origin[0] * DEG), -Math.sin(ISLE.origin[0] * DEG) * Math.cos(ISLE.origin[1] * DEG)]]
    .map((v) => v.map((x) => x.toFixed(6)).join(', '));
  // the fit backwards: a place on the photograph (its px less `at`) to the ground's longitude and latitude (radians),
  // the ground's km a degree as tools/island.py has them
  const FIT = (() => {
    const c = Math.cos(ISLE.turn), s = Math.sin(ISLE.turn), q = ISLE.squash, k = ISLE.pxPerKm;
    const kx = 111.32 * Math.cos(ISLE.origin[0] * DEG) * k, ky = 110.57 * k * q;
    return { a: [c / kx * DEG, s / kx * DEG, s / ky * DEG, -c / ky * DEG], b: [ISLE.at[0], ISLE.at[1], ISLE.origin[1] * DEG, ISLE.origin[0] * DEG] };
  })();
  // Where the camera is x seconds into the descent. From the settled view it keeps Cyprus on the window's middle
  // column and comes down onto it, turning from the north-west to the north and tipping from the horizon to the
  // flag's angle, the island moving to where the flag's will lie: everything on one curve, slow to leave, fastest in
  // the middle, slow to land (DV.land). The height falls as its logarithm, so the ground grows at an even rate.
  function divePose(x) {
    const P = settled, M = eveMatch, n = nightP;
    const e = (a, b) => { const t = span(x, a * DV.land, b * DV.land); return t * t * t * (t * (t * 6 - 15) + 10); };
    const tg = slerp(home, isleAt, e(0, .8));
    const h0 = P.head + 1.6 * n;
    let dh = M.head - h0; dh -= 360 * Math.round(dh / 360);
    const head = h0 + dh * e(.05, 1);
    const tip = e(.1, 1);
    const phi = mix(P.phi, M.phi, tip), ya = mix(P.yc, M.ya, tip);
    const alt = Math.exp(mix(Math.log(P.alt * (1 + .035 * n)), Math.log(M.alt), e(0, 1)));
    const D = 1 + alt, nu = phi + Math.atan(ya / FOCAL);
    const theta = Math.asin(clamp(D * Math.sin(nu), -1, 1)) - nu;
    const [lat, lon] = travel(Math.asin(clamp(tg[1], -1, 1)) / DEG, Math.atan2(tg[0], tg[2]) / DEG, head + 180, theta);
    const k = { lat, lon, alt, head, pitch: phi / DEG, lens: 1, shift: M.xs * tip };
    const lean = 1 - ss(span(x, 0, .5));
    k.lon += mx * 1.2 * lean;
    k.lat -= my * .8 * lean;
    return k;
  }
  // the camera as it is at the match, worked out once a layout
  let eveCamK = null, eveCamFor = null;
  function eveCam() {
    if (eveCamFor !== eveMatch) { eveCamK = camera(divePose(DV.land)); eveCamFor = eveMatch; }
    return eveCamK;
  }
  // a rect on its way from one place to another as a camera moving straight toward or away from it sees it: scaled
  // about the one point that stays put
  function dolly(a, b, e) {
    const r = b[2] / a[2];
    if (Math.abs(r - 1) < 1e-6) return [mix(a[0], b[0], e), mix(a[1], b[1], e), a[2], a[3]];
    const k = Math.pow(r, e), fx = (b[0] - r * a[0]) / (1 - r), fy = (b[1] - r * a[1]) / (1 - r);
    return [fx + (a[0] - fx) * k, fy + (a[1] - fy) * k, a[2] * k, a[3] * k];
  }
  // where a point of the Earth lies on the window, in css px
  function project(cam, p) {
    const v = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]], z = dot(v, cam.f);
    return [W / 2 + (dot(v, cam.r) / z * cam.lens[0] + cam.lens[1]) * Hh / 2, Hh / 2 - (dot(v, cam.u) / z * cam.lens[0] + cam.lens[2]) * Hh / 2];
  }
  function camera(k) {
    const s = geo(k.lat, k.lon);
    const east = [Math.cos(k.lon * DEG), 0, -Math.sin(k.lon * DEG)];
    const north = cross(s, east);
    const ch = Math.cos(k.head * DEG), sh = Math.sin(k.head * DEG), cp = Math.cos(k.pitch * DEG), sp = Math.sin(k.pitch * DEG);
    const u0 = [north[0] * ch + east[0] * sh, north[1] * ch + east[1] * sh, north[2] * ch + east[2] * sh];
    const r = [east[0] * ch - north[0] * sh, east[1] * ch - north[1] * sh, east[2] * ch - north[2] * sh];
    const f = [-s[0] * cp + u0[0] * sp, -s[1] * cp + u0[1] * sp, -s[2] * cp + u0[2] * sp];
    const u = [u0[0] * cp + s[0] * sp, u0[1] * cp + s[1] * sp, u0[2] * cp + s[2] * sp];
    const d = 1 + k.alt;
    const l = k.lens == null ? 1 : k.lens;               // 0: cut as the film's last frame, 1: the lens as it is
    // shift: the picture moved across the window by so many half-heights, with nothing in it changing
    return { pos: [s[0] * d, s[1] * d, s[2] * d], r, u, f, alt: k.alt, lens: [mix(seamLens[0], FOCAL, l), mix(seamLens[1], 0, l) + (k.shift || 0), mix(seamLens[2], 0, l)] };
  }

  // ── GL ────────────────────────────────────────────────────────────
  // r: where the quad lies, in clip space. uvr: what it shows, so a quad can be cut down to the rows that are seen.
  const VS_RECT = 'attribute vec2 a;uniform vec4 r,uvr;varying vec2 v;void main(){v=uvr.xy+a*uvr.zw;gl_Position=vec4(r.xy+a*r.zw,0.,1.);}';
  // fog: how far a plane has sunk into the air. choke: how much of the soft edge it keeps (the far ranges' edge carries
  // the sky's own colour, which shows as a pale band once they rise over the dark title).
  const FS_PLANE = [
    'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec3 haze;uniform float fog,choke;',
    'void main(){vec4 c=texture2D(t,v);',
    ' if(choke>0.){float a=max(c.a,1e-4);c*=mix(a,smoothstep(.32,.86,a),choke)/a;}',
    ' c.rgb=mix(c.rgb,haze*c.a,fog);gl_FragColor=c;}',
  ].join('\n');
  // The flight: two of its frames, blended. alpha below 1 only as it gives way to the ray cast at the seam. edge: the
  // row (device px from the bottom) above which it is not drawn, soft over `soft` px, while the photograph's sky is
  // still on show above its horizon; sky: how far its own sky has come in over the photograph's all the same.
  const FS_FLIGHT = [
    'precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float w,alpha,edge,soft,sky;',
    'void main(){vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,w);',
    ' float k=max(1.-smoothstep(edge-soft,edge,gl_FragCoord.y),sky);gl_FragColor=vec4(c,1.)*alpha*k;}',
  ].join('\n');

  // The evening: the group over the room, premultiplied. v is a place in the photograph (0..1 across and down). Away
  // from the group the room is light added to whatever is under the canvas (it carries no alpha), so the title, which
  // is real text under the canvas, stands in front of the wall; where the wall is whole it covers it. Out of focus is
  // three levels of the room (sharp, blurred, a wide-open lens's blur) mixed as light (squared) and not as paint.
  const FS_SCENE = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'uniform sampler2D uFront,uRoom,uRoomB,uDist,uRoomH;',
    'uniform vec4 uG;',       // the group's photograph on the window: left, top, width, height (device px, from the top)
    'uniform vec4 uR;',       // the room's
    'uniform vec4 uBox;',     // the front piece in the photograph: left, top, 1 / width, 1 / height
    'uniform vec4 uSee;',     // how far the room is out of focus (0..1), its light at rest away from the group, -, exposure
    'uniform vec4 uGeo;',     // the window's height (device px), the field's band (px), how present it all is, how far in from the coast the window lies (px; out, below 0)
    'uniform vec4 uWipe;',    // how many times the island has grown, a device px in the photograph's px, the light at its edge, how far the flag's island is in
    'uniform vec4 uIsleP;',   // the flag island's field (islandField): its box in the photograph's px
    'uniform vec4 uDeep;',    // the island's deepest point, in the photograph's px; how far the window's coast is the smoothed one
    'uniform vec4 uSlip;',    // how far the group, and the room, have drifted (shares of their photographs)
    'uniform vec4 uPool;',    // -, -, how far the room round the photograph has gone (0: not at all), the frame's corners' radius (device px)
    'uniform vec4 uClip;',    // the frame: left, top, width, height (device px, from the top); it goes with the photograph
    'const vec3 SPACE=vec3(.0196,.0314,.0471),FOREST=vec3(.0588,.1294,.1059);',
    'vec4 front(vec2 q){vec2 b=(q-uBox.xy)*uBox.zw;vec2 e=step(vec2(0.),b)*step(b,vec2(1.));return texture2D(uFront,b)*e.x*e.y;}',
    // on the way in the photograph's edges go soft into the far room behind it
    'float frame(vec2 q){return smoothstep(0.,.06,q.x)*smoothstep(0.,.06,1.-q.x)*smoothstep(0.,.04,q.y)*step(q.y,1.);}',
    // inside the frame, its corners rounded, to a device pixel
    'float inFrame(vec2 p){vec2 h=uClip.zw*.5,c=uClip.xy+h,q=abs(p-c)-h+uPool.w;return 1.-smoothstep(-.5,.5,length(max(q,0.))+min(max(q.x,q.y),0.)-uPool.w);}',
    'vec3 roomAt(vec2 u,float b){vec3 a=texture2D(uRoom,u).rgb,c=texture2D(uRoomB,u).rgb,h=texture2D(uRoomH,u).rgb;',
    ' return sqrt(mix(mix(a*a,c*c,clamp(b*2.,0.,1.)),h*h,clamp(b*2.-1.,0.,1.)));}',
    'void main(){vec2 p=vec2(gl_FragCoord.x,uGeo.x-gl_FragCoord.y);',
    ' vec2 vg=(p-uG.xy)/uG.zw, vr=(p-uR.xy)/uR.zw;',
    ' vec4 f=front(vg+uSlip.xy);',
    // the opening: the island grown uWipe.x times about its deepest point; how far inside its edge, in device px
    ' vec2 pp=vg*vec2(3024.,4032.);vec2 q=uDeep.xy+(pp-uDeep.xy)/uWipe.x;vec2 tq=(q-uIsleP.xy)/uIsleP.zw;',
    // how far outside the coast, in the photograph's px (16 bits, red high and green low)
    ' float sd=uGeo.y;if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){vec4 t=texture2D(uDist,tq);',
    '  sd=(mix(t.r*65280.+t.g*255.,t.b*65280.+t.a*255.,uDeep.z)/65535.*2.-1.)*uGeo.y;}',
    ' float bk=-(sd+uGeo.w)*uWipe.x/uWipe.y;',
    ' float show=smoothstep(-.8,.8,bk)*uWipe.w;',
    ' vec2 vn=vg+uSlip.xy;',
    ' vec3 Sh=texture2D(uRoom,vn).rgb;',
    // On the way in the photograph's edges are soft, and past them there is no room at all: the page's green. (An
    // enlarged room round it once filled the window there: its edge, a green chair, a band of wood, drawn four times
    // its size, stood beside the photograph as stripes.) Only the photograph's own pixels are ever read: none past its
    // edge, where the picture would only repeat its last column.
    ' float ip=step(0.,vn.x)*step(vn.x,1.)*step(0.,vn.y)*step(vn.y,1.)*mix(frame(vn),1.,uPool.z);',
    // at rest: the photograph exactly (the group on its own room), inside its frame; round the frame the room's light
    // goes down and the page's ground under the canvas is what shows: the space of the descent, the forest's green
    // coming in over it as the room goes (--eve-dim, the same curve). Past the photograph the green stays the green.
    ' float A=mix(1.,inFrame(p),uPool.z);',
    ' f*=A;',
    ' vec3 G0=mix(SPACE,FOREST,uPool.z);',
    ' vec3 Rm=mix(FOREST-(1.-A)*G0,max(Sh*A-(1.-A)*G0,0.),ip);',
    ' vec3 c=(f.rgb+(1.-f.a)*Rm)*uSee.w;',
    // a line of warm light just inside the edge, as on cloth that catches it, gone once the opening is the window
    ' c+=vec3(1.,.82,.56)*uWipe.z*exp(-max(bk,0.)/4.)*smoothstep(-.5,1.5,bk);',
    ' float al=f.a+(1.-f.a)*A;',
    ' c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*(1.-f.a)*A;',
    ' gl_FragColor=vec4(c,al)*show*uGeo.z;}',
  ].join('\n');

  const VS_QUAD = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP, 0., 1.); }`;

  const FS_EARTH = `#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform vec3 uCam, uR, uU, uF, uSun;
uniform vec3 uLens;     // focal length, shift x, shift y: all in half-heights
uniform vec4 uReg;      // the Europe tile: lon0, lon1, lat0, lat1 (radians)
uniform vec4 uAir;      // clock (s), how far the weather has turned (rad), the routes' progress q, how present the weather is
uniform vec4 uTone;     // exposure, how far the foot has gone to space, how far the edges fall away, the lights (0 until their maps are in)
uniform vec3 uDeckC, uDeckR, uDeckU;   // the cloud the ascent starts on: its centre and its axes on the ground
uniform vec4 uDeck;     // half-size (rad), height above the sea (radii), whether it is there, how far it has broken up (0..1)
uniform sampler2D uGDay, uEDay, uGNight, uENight, uCloud, uNoise, uArrive;
#ifdef DIVE
uniform sampler2D uIsleT;                     // Cyprus's coast as a signed distance, and how deep in it a place is (tools/island.py)
uniform vec4 uIsleBox;                        // its lon0, lon1, lat0, lat1 (radians)
uniform vec4 uIsle;                           // how far in from its coast the gold has come (texels), how far it is copper, the coast's softness (texels), how far the rest has gone dark
uniform vec3 uCopper;                         // the flag's copper
uniform vec4 uIsleC;                          // the island's middle, on the unit sphere; how far it has gone over to the photograph's
const float DEEP = ${ISLE.mapDeep.toFixed(1)};                      // the island's deepest point, texels in from its coast
vec2 isleUV(vec2 l) { return vec2((l.x - uIsleBox.x) / (uIsleBox.y - uIsleBox.x), (uIsleBox.w - l.y) / (uIsleBox.w - uIsleBox.z)); }
bool inIsle(vec2 u) { return u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.; }
// How far from the island, beyond the 17 km its map reaches: from two capsules laid along it (its body and the Karpas,
// fitted to its coast to 4 km), km east and north on the ground about its middle. So the dark closes in on the
// island's own shape, and not on a circle about it.
const vec3 ISLE_E = vec3(${ISLE_EN[0]}), ISLE_N = vec3(${ISLE_EN[1]});
float capsule(vec2 p, vec2 a, vec2 b, float r) { vec2 ab = b - a; return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.)) - r; }
float farFrom(vec3 n) {
  vec2 v = vec2(dot(n, ISLE_E), dot(n, ISLE_N));
  vec2 p = v * (acos(clamp(dot(n, uIsleC.xyz), -1., 1.)) * 6371. / max(length(v), 1e-6));
  return min(capsule(p, vec2(-58.6, -21.1), vec2(25.2, 2.6), 32.7), capsule(p, vec2(0., -1.2), vec2(106.4, 61.), 5.2));
}
#ifdef MORPH
// The flag's coast laid on the ground as the camera at the match sees it: a place on the ground is where the match's
// camera would put it on the window, and that is a place on the photograph as it lies there (uMK0). The island is
// that coast from the first: the gold fills it, the copper is laid in it, and at the match the flag's own island
// comes in over the very same pixels; its shape never changes, only what it is made of. And the map is laid on it.
uniform sampler2D uField;                     // the flag island's field (islandField)
uniform vec4 uFieldBox;                       // its box in the photograph's px
uniform vec4 uFieldK;                         // its band (px), 1 where the flag's coast is there to be had, the map's texels a px of the photograph, -
uniform vec3 uMCam, uMR, uMU, uMF, uMLens;    // the camera at the match
uniform vec4 uMK0;                            // the photograph on the window at the match (css px)
uniform vec2 uMView;                          // the window (css px)
uniform vec4 uFitA, uFitB;                    // the fit backwards: a place on the photograph less uFitB.xy, to longitude and latitude less uFitB.zw
#endif
#else
uniform sampler2D uDeckT;
#endif
#ifdef INSET
uniform sampler2D uCyDay;
uniform vec4 uCy;       // the inset over Cyprus: lon0, lon1, lat0, lat1 (radians)
#endif
out vec4 o;

const float PI = 3.141592653589793;
const float RC = 1.006;                       // the cloud shell: high enough to slide over the land as the view moves
const vec3 SPACE = vec3(.0196, .0314, .0471); // --space

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

float cloudMap(vec3 p, float soft) {
  vec2 l = vec2(atan(p.x, p.z) + uAir.y, asin(clamp(p.y, -1., 1.)));
  return texture(uCloud, vec2(l.x / (2. * PI) + .5, .5 - l.y / PI), soft).r;
}
float cloudAt(vec3 p) {
  vec2 l = vec2(atan(p.x, p.z) + uAir.y, asin(clamp(p.y, -1., 1.)));
  float c = texture(uCloud, vec2(l.x / (2. * PI) + .5, .5 - l.y / PI), .9).r;
  vec2 d = vec2(l.x * cos(l.y), l.y) * 11.;
  float n = texture(uNoise, d).r * .5 + texture(uNoise, d * 3.3 + .37).g * .3 + texture(uNoise, d * 9.1 + .11).r * .2;
  return clamp(c + (n - .5) * .62 * smoothstep(.03, .30, c) * (1. - smoothstep(.78, 1., c)), 0., 1.);
}
vec3 sunThrough(float mu) { return exp(-vec3(.012, .032, .075) / max(mu + .045, .012)); }
vec3 airColour(float mu) {
  float lit = smoothstep(-.20, .10, mu);
  float dusk = exp(-pow((mu + .02) / .075, 2.));
  return mix(vec3(.17, .43, 1.), vec3(1., .45, .20), dusk * .7) * lit;
}
#ifndef DIVE
// the deck, premultiplied, at a point on its shell
vec4 deckAt(vec3 p) {
  vec2 uv = vec2(.5 + dot(p, uDeckR) / uDeck.x * .5, .5 - dot(p, uDeckU) / uDeck.x * .5);
  vec2 e = min(uv, 1. - uv);
  // its border is cloud, not a square: the falloff is pushed in and out by noise
  float edge = smoothstep(0., .22, min(e.x, e.y) + (texture(uNoise, uv * 2.3).r - .5) * .16) * step(0., dot(p, uDeckC));
  if (edge <= 0.) return vec4(0.);
  vec4 c = texture(uDeckT, uv) * edge;
  // it breaks up by its own density as the view climbs away from it, the thinnest cloud first: never a fade
  float dens = c.a * (.78 + .44 * texture(uNoise, uv * 3.7).g);
  return c * smoothstep(uDeck.w * 1.36 - .14, uDeck.w * 1.36 + .02, dens);
}
#endif

void main() {
  vec2 q = gl_FragCoord.xy / uRes * 2. - 1.;
  vec2 sp = vec2(q.x * uRes.x / uRes.y, q.y);

  vec3 ro = uCam;
  vec3 rd = normalize(uF * uLens.x + uR * (sp.x - uLens.y) + uU * (sp.y - uLens.z));
  float b = dot(ro, rd), cc = dot(ro, ro);
  float tca = -b;
  float disc = b * b - (cc - 1.);
  float dmin = sqrt(max(cc - b * b, 0.));      // how close the ray passes to the centre
  float px = 2. / (uRes.y * uLens.x);          // one pixel, as an angle
  float hit = clamp((1. - dmin) / (sqrt(cc - 1.) * px) + .5, 0., 1.) * step(0., tca);

  vec3 light = vec3(0.);
  vec4 deck = vec4(0.);
  float isd = 1e3;                              // how far outside Cyprus's coast, in the island map's texels
  float cov = 0.;                               // how much of the island is here: its coast a device pixel soft (uIsle.z), whichever coast it is
  float dep = 0.;                               // how deep in the island, in texels: 0 at its coast, DEEP at its deepest
  float off = 1e5;                              // how far from the island's coast, in km (its map's near it, the great circle's from its middle further off)
  float out0 = 64.;                             // how far out of the map's own coast, where it is (texels, 64 at most)
  if (dmin < 1.04 && tca > 0.) {
    vec3 n = normalize(ro + rd * (tca - sqrt(max(disc, 0.))));
    vec2 l = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.)));
#ifdef DIVE
    vec2 iu = isleUV(l);
    if (inIsle(iu)) out0 = (texture(uIsleT, iu).r * 255. - 128.) / 2.;
#ifdef MORPH
    // Cyprus on the map and Cyprus on the flag are one shape to 0.4 km under the fit (tools/island.py); but the flag's
    // is laid on the ground through the camera at the match, and a camera's perspective is not the fit: the map's coast
    // would lie up to 11 km off it. So near the island the map is read where the fit puts this place: the place on the
    // window at the match, that on the photograph, the photograph back on the ground by the fit. The map's coast, its
    // towns' lights and their glow then lie on the flag's island; the shift falls away 3 to 15 km out, in the dark sea,
    // and nothing further off moves.
    vec2 pq = vec2(-1e4);                       // this place on the photograph, as the camera at the match has it
    vec3 mv = n - uMCam;
    float mz = dot(mv, uMF);
    if (mz > 1e-4) {
      vec2 ms = vec2(dot(mv, uMR), dot(mv, uMU)) / mz * uMLens.x + uMLens.yz;
      pq = (vec2(uMView.x * .5 + ms.x * uMView.y * .5, uMView.y * .5 - ms.y * uMView.y * .5) - uMK0.xy) / uMK0.zw * vec2(3024., 4032.);
      float lay = 1. - smoothstep(3., 15., out0 * .265);
      if (lay > 0.) {
        vec2 d = pq - uFitB.xy;
        l = mix(l, vec2(dot(uFitA.xy, d), dot(uFitA.zw, d)) + uFitB.zw, lay);
        iu = isleUV(l);
      }
    }
#endif
#endif
    vec2 gu = vec2(l.x / (2. * PI) + .5, .5 - l.y / PI);
    vec2 eu = vec2((l.x - uReg.x) / (uReg.y - uReg.x), (uReg.w - l.y) / (uReg.w - uReg.z));
    vec2 ed = min(eu, 1. - eu);
    float em = smoothstep(0., .035, ed.x) * smoothstep(0., .055, ed.y);
    eu = clamp(eu, 0., 1.);
    vec3 day = mix(texture(uGDay, gu).rgb, texture(uEDay, eu).rgb, em);
#ifdef INSET
    // over Cyprus the map is the sharper inset, blended in across its outer edge
    vec2 cu = vec2((l.x - uCy.x) / (uCy.y - uCy.x), (uCy.w - l.y) / (uCy.w - uCy.z));
    vec2 ce = min(cu, 1. - cu);
    float cm = smoothstep(0., .08, ce.x) * smoothstep(0., .10, ce.y);
    if (cm > 0.) day = mix(day, texture(uCyDay, clamp(cu, 0., 1.)).rgb, cm);
#endif
    float lamp = mix(texture(uGNight, gu).r, texture(uENight, eu).r, em);
    float glow = mix(texture(uGNight, gu, 2.5).r, texture(uENight, eu, 3.5).r, em);
#ifdef DIVE
    float sdm = 64.;                            // how far out of the map's coast, where the map is read
    if (inIsle(iu)) { vec2 gd = texture(uIsleT, iu).rg; sdm = (gd.r * 255. - 128.) / 2.; dep = gd.g * DEEP; }
    isd = sdm;
#ifdef MORPH
    if (uFieldK.y > 0.) {
      float fsd = uFieldK.x;
      vec2 fu = (pq - uFieldBox.xy) / uFieldBox.zw;
      if (fu.x > 0. && fu.x < 1. && fu.y > 0. && fu.y < 1.) { vec4 t = texture(uField, fu); fsd = ((t.r * 65280. + t.g * 255.) / 65535. * 2. - 1.) * uFieldK.x; }
      isd = fsd * uFieldK.z;
    }
#endif
    cov = 1. - smoothstep(-uIsle.z, uIsle.z, isd);
    // how deep: near the coast the coast's own distance, exact (the field's reaches 43 texels in), further in the map's
    dep = mix(-isd, dep, smoothstep(26., 40., -isd));
    float near_ = mix(isd, sdm, smoothstep(28., 40., isd)) * .265;
    off = mix(near_, max(farFrom(n), near_), smoothstep(10., 15.5, near_));
#endif
    lamp = pow(max(lamp - .022, 0.) / .978, 1.5);   // as light, not as a picture of light: the map's near-black noise
    glow = pow(max(glow - .022, 0.) / .978, 1.5);   // falls away and only what is lit stays
#ifdef DIVE
    // the island's own lights go out as the gold comes: their glow in the sea round it as the gold's line is drawn (on
    // a phone the night map is 4-6 km a texel: they would be blots on its coast), the towns inside as it comes in, so
    // the last of the island it fills is dark and not a lit hole
    float fed = uIsle.x / DEEP;
    float dim_ = 1. - (1. - smoothstep(6., 16., out0 * .265)) * mix(smoothstep(0., .3, fed), smoothstep(.15, .6, fed), cov);
    lamp *= dim_; glow *= dim_;
#endif
    vec3 dim = lin(mix(texture(uGDay, gu, 2.2).rgb, texture(uEDay, eu, 3.2).rgb, em));

    float mu = dot(n, uSun);
    // the weather. Below the shell there is none between the eye and the ground; it comes in as the view climbs past it
    float above = smoothstep(RC * RC * 1.0004, RC * RC * 1.009, cc) * uAir.w;
    vec3 nC = normalize(ro + rd * (tca - sqrt(max(b * b - (cc - RC * RC), 0.))));
    float sh = cloudMap(normalize(n + (uSun - n * mu) * (.006 / max(mu, .14))), .9) * uAir.w;
    float sunC2 = smoothstep(-.075, .15, mu);
    float cl = 0.;
    if (above > 0.) cl = mix(cloudMap(nC, 3.4), cloudAt(nC), sunC2);   // below the shell it is never drawn: none of its cost
    float clA = smoothstep(.20, .62, cl) * .94 * above;

    float sunUp = smoothstep(-.035, .17, mu);
    vec3 sunC = sunThrough(mu);
    vec3 alb = lin(day);
    float sea = smoothstep(0., .05, min(day.b - day.g - .01, day.b - day.r - .04));
    alb = mix(alb, alb * vec3(.74, .88, 1.10), sea * .6);

    // the deck's shadow on the sea, long in the low sun
    float dsh = 0.;
#ifndef DIVE
    if (uDeck.z > 0.) dsh = deckAt(normalize(n + (uSun - n * mu) * (uDeck.y / max(mu, .06)))).a * uDeck.z;
#endif

    vec3 g = alb * sunC * sunUp * 2.5 * (1. - .58 * smoothstep(.20, .62, sh) * sunUp) * (1. - .62 * dsh);
    vec3 hv = normalize(uSun - rd);
    float nh = max(dot(n, hv), 0.);
    g += sunC * vec3(1., .86, .66) * sea * sunUp * (pow(nh, 520.) * .30 + pow(nh, 50.) * .025) * (1. - clA) * (1. - dsh);

    float night = 1. - smoothstep(-.17, .02, mu);
    g += dim * vec3(.26, .42, .90) * (.055 + .30 * smoothstep(-.20, .02, mu) * (1. - sunUp));
    // The lights. Europe's own, a cool white, until a route reaches a country: then that country's lights turn gold,
    // in a wave that leaves the city the route landed on. The moment each place turns is baked in uArrive.
    float arr = texture(uArrive, eu).r;
    float tA = arr * 1.2047 - .1;
    float reach = em * (1. - smoothstep(.97, .995, arr));
    float gold = reach * smoothstep(tA, tA + .045, uAir.z);
    float wave = reach * exp(-pow((uAir.z - tA - .02) / .016, 2.));
#ifdef DIVE
    wave *= 1. - smoothstep(0., .15, uIsle.w);   // the routes are long in: what is left of their wave is a line along the arrival map's blocky coasts, gone as the world goes dark
#endif
    float live = .90 + .20 * texture(uNoise, gu * 310. + uAir.x * .013).r;   // towns are not steady: a slow shimmer
    vec3 cool = vec3(.82, .88, 1.) * (lamp * .56 + lamp * lamp * .30) + vec3(.70, .80, 1.) * glow * .20;
    vec3 warm = vec3(1., .68, .30) * (lamp * 3.3 + lamp * lamp * 2.4) + vec3(1., .52, .18) * glow * 1.9;
    g += mix(cool, warm, gold) * night * live * (1. - .45 * clA) * uTone.w;
    g += (vec3(1., .66, .30) * lamp * 4.5 * wave * night + vec3(1., .60, .22) * .025 * wave * night) * uTone.w;   // the wave: the lights flare as it passes

    vec3 cloudC = sunThrough(mu + .035) * sunC2 * 2.35 * (.70 + .30 * cl) + vec3(.20, .30, .56) * (.035 + .16 * smoothstep(-.20, .02, mu) * (1. - sunC2));
    g = mix(g, cloudC, clA * (.17 + .83 * sunC2));

    float rim = pow(1. - max(dot(n, -rd), 0.), 2.4);
    vec3 air = airColour(mu);
    g = g * (1. - .5 * rim * smoothstep(-.20, .10, mu)) + air * (.05 + 1.25 * rim);

    vec3 nL = normalize(ro + rd * tca);
    float alt = max(dmin - 1., 0.);
    float muL = dot(nL, uSun);
    vec3 halo = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
    light = mix(halo, g, hit);

#ifndef DIVE
    // the deck, between the eye and the sea
    if (uDeck.z > 0.) {
      float rD = 1. + uDeck.y;
      float dD = b * b - (cc - rD * rD);
      if (dD > 0.) deck = deckAt(normalize(ro + rd * (-b - sqrt(dD)))) * uDeck.z * hit;
    }
#endif
  } else if (tca > 0.) {
    vec3 nL = normalize(ro + rd * tca);
    float alt = dmin - 1.;
    float muL = dot(nL, uSun);
    light = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
  }

#ifdef DIVE
  // Everything but Cyprus goes down into the page's dark, in a ring that closes in on it from 4000 km away to its coast,
  // its pace even to the eye (the ring's distance falls as its logarithm, as the height does): the towns furthest off
  // go out first, the glow of the island's own in the sea last, and nothing of the rest is left
  float ring = 4000. * pow(1. / 4000., uIsle.w) - 3.;          // at its end 3 km inside the coast: nothing outside it is left lit
  light *= 1. - max(smoothstep(0., .08, uIsle.w) * smoothstep(ring * .2 - 3., ring * 3. + 3., off), uIsleC.w * cov);
#endif
  vec3 c = 1. - exp(-light * uTone.x);
  vec3 s0 = lin(SPACE);
  c = pow(s0 + c * (1. - s0), vec3(1. / 2.2));
  c = c * (1. - deck.a) + deck.rgb;             // the deck is a photograph's light: it goes over after the tone
  // once the view has settled, the edges of the frame fall away a little, so Europe holds the eye and not a corner
  c *= 1. - .36 * uTone.z * smoothstep(.70, 1.45, length(vec2(q.x * .92, (q.y + .22) * 1.05)));
  c = mix(c, SPACE, uTone.y * (1. - smoothstep(-.98, -.30, q.y)));
#ifdef DIVE
  // The gold, after the tone so it stays gold and does not burn to white: first the island's coast, the flag's, all
  // round it on the map's, then in from it, even, to its deepest point, its front a little brighter as it goes. Then
  // the flag's copper, flat, as the cloth has it.
  float fill = smoothstep(-uIsle.z, uIsle.z, uIsle.x - dep) * cov;   // its coast as soft as the island's own: one edge
  float lead = exp(-pow((uIsle.x - dep) / 5., 2.)) * (1. - smoothstep(.75, 1., uIsle.x / DEEP));
  c = mix(c, mix(vec3(.96, .66, .26) * (1. + .45 * lead), uCopper, uIsle.y), fill * (1. - uIsleC.w));   // one colour, laid once: no gold rim in the copper's coast
#endif
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;   // against banding in the dark
  o = vec4(c, 1.);
}`;

  const GLSL_VIEW = `
uniform vec3 uCam, uR, uU, uF;
uniform vec3 uLens;
uniform vec2 uRes;
vec2 project(vec3 P) {
  vec3 v = P - uCam;
  float z = dot(v, uF);
  return vec2((dot(v, uR) / z * uLens.x + uLens.y) * uRes.y / uRes.x, dot(v, uU) / z * uLens.x + uLens.z);
}`;
  const GLSL_HIDE = `
uniform vec3 uCam;
bool behind(vec3 P) {
  vec3 v = P - uCam;
  float d = length(v);
  vec3 rd = v / d;
  float b = dot(uCam, rd);
  float disc = b * b - (dot(uCam, uCam) - 1.);
  if (disc <= 0.) return false;
  float t = -b - sqrt(disc);
  return t > 0. && t < d - .004;
}`;

  const VS_ARC = `#version 300 es
precision highp float;
in vec4 aArc;                                  // route, place along it (0..1), side (-1/1), unused
uniform vec3 uHome;
uniform vec3 uTo[${N}];
uniform vec3 uFly[${N}];                       // how far the head has flown (0..1), how high the route stands, how strongly it shows
uniform vec4 uW;                               // half-width in device px, strength, how fast the trail dims, dpr
${GLSL_VIEW}
out vec3 vP;
out vec4 vK;
vec3 along(vec3 a, vec3 b, float h, float t) {
  float om = acos(clamp(dot(a, b), -1., 1.)), so = sin(om);
  vec3 d = (sin((1. - t) * om) * a + sin(t * om) * b) / so;
  return d * (1.0025 + h * pow(sin(3.14159265 * t), .82));
}
void main() {
  int i = int(aArc.x + .5);
  vec3 b = uTo[i];
  float h = uFly[i].y;
  float t = aArc.y;
  vec3 P = along(uHome, b, h, t);
  vec2 c = project(P);
  vec2 d = project(along(uHome, b, h, min(t + .006, 1.))) - project(along(uHome, b, h, max(t - .006, 0.)));
  d.x *= uRes.x / uRes.y;
  d = normalize(d + vec2(1e-6, 0.));
  vec2 off = vec2(-d.y, d.x) * aArc.z * uW.x * 2. / uRes.y;
  off.x *= uRes.y / uRes.x;
  gl_Position = vec4(c + off, 0., 1.);
  vP = P;
  vK = vec4(t, aArc.z, uFly[i].z, uFly[i].x);
}`;
  const FS_ARC = `#version 300 es
precision highp float;
in vec3 vP;
in vec4 vK;
uniform vec4 uW;
${GLSL_HIDE}
out vec4 o;
void main() {
  float t = vK.x, head = vK.w;
  if (head <= 0. || t > head) discard;
  if (behind(vP)) discard;
  float px = vK.y * uW.x / uW.w;               // css px from the centre line
  float lit = exp(-(head - t) * uW.z);         // the head leads; the trail keeps a share of it
  float ends = smoothstep(0., .22, t);
  float tip = exp(-pow((head - t) * 70., 2.)) * step(head, .995);
  float a = (exp(-px * px / .9) + .30 * exp(-px * px / 10.)) * (.28 + .72 * lit) * ends * vK.z + tip * exp(-px * px / 4.) * 1.2;
  vec3 c = mix(vec3(1., .74, .33), vec3(1., .96, .85), lit * .7);
  o = vec4(c * a * uW.y, 1.);
}`;

  let gl = null, isGL2 = false, prog = {}, buf = {}, tex = {}, glOK = false, inset = false;

  // The same source runs on WebGL 1: its older words are swapped in.
  const down = (src, frag) => src.replace('#version 300 es\n', '')
    .replace(/^in /gm, frag ? 'varying ' : 'attribute ')
    .replace(/^out vec4 o;\n/m, '')
    .replace(/^out /gm, 'varying ')
    .replace(/\bo = /g, 'gl_FragColor = ')
    .replace(/\btexture\(/g, 'texture2D(');

  function program(vs, fs, attribs) {
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, isGL2 || !src.startsWith('#version') ? src : down(src, type === gl.FRAGMENT_SHADER));
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram();
    const a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(pr, a); gl.attachShader(pr, b);
    attribs.forEach((name, i) => gl.bindAttribLocation(pr, i, name));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      console.error('film:', gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(pr));
      return null;
    }
    const u = {};
    const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(pr, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(pr, name); }
    return { pr, u };
  }

  // the film ends at stop n: the stops after it stand under it as stills, in their order
  function endAt(n) {
    const rest = [hero, orbit, evening, course, gained, started].slice(n + 1, LAST + 1);
    STOPS.length = n + 1; LAST = n; END = STOPS[n];
    if (n < 5) html.classList.remove('is-whole');
    if (goal > n) { goal = n; St = END; if (S > END) { S = END; Sv = 0; } }
    film.after(...rest);
  }

  function initGL() {
    const opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts);
    isGL2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', opts);
    if (!gl) return false;
    prog.plane = program(VS_RECT, FS_PLANE, ['a']);
    prog.flight = program(VS_RECT, FS_FLIGHT, ['a']);
    inset = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) >= 9;       // a ninth map, where the card has the room
    const earthAs = (defs) => FS_EARTH.replace('#version 300 es\n', '#version 300 es\n' + defs.map((d) => `#define ${d} 1\n`).join(''));
    prog.earth = program(VS_QUAD, earthAs(inset ? ['INSET'] : []), ['aP']);
    prog.arc = program(VS_ARC, FS_ARC, ['aArc']);
    if (Object.values(prog).some((p) => !p)) return false;
    // The descent and the evening have programs of their own (the Earth's with the fall's lights in it; the deck's
    // map gives its place to theirs). If a card will not build them the film ends at "What we do", as it did, and the
    // evening stands under it as a still.
    if (evening) {
      // the flag's coast on the ground takes one more map, where the card has the room for it
      const units = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), defs = ['DIVE'].concat(inset ? ['INSET'] : []);
      if (units >= defs.length + 8) defs.push('MORPH');
      prog.dive = program(VS_QUAD, earthAs(defs), ['aP']);
      prog.scene = program(VS_RECT, FS_SCENE, ['a']);
      if (!prog.dive || !prog.scene) {
        delete prog.dive; delete prog.scene;
        endAt(1);
      }
    }
    if (!isGL2 && LAST > 3) endAt(3);

    buf.rect = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.rect);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    buf.tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const SEG = 72, arc = [];
    for (let i = 0; i < N; i++) for (let s = 0; s < SEG; s++) {
      const a = s / SEG, b = (s + 1) / SEG;
      arc.push(i, a, -1, 1, i, a, 1, 1, i, b, -1, 1, i, b, -1, 1, i, a, 1, 1, i, b, 1, 1);
    }
    buf.arc = gl.createBuffer();
    buf.arcN = N * SEG * 6;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.arc);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arc), gl.STATIC_DRAW);

    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    return true;
  }

  // kind: 'plane' (alpha, clamped), 'plate' (alpha, clamped, no mips on WebGL 1), 'map' (opaque, repeat across),
  // 'tile' (opaque, clamped), 'exact' (no filtering between texels' meaning: linear, no mips), 'noise' (repeat),
  // 'lum' (a tile of one channel, a quarter of the memory: only ever sent as raw bytes).
  // RGBA throughout: the card keeps RGB as RGBA anyway, and asking for RGB makes the browser repack every pixel first.
  function upload(img, kind) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    const alpha = kind === 'plane' || kind === 'plate';
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha);   // ignored for a bitmap, which was decoded premultiplied
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    setParams(kind, img.width, img.height);
    if (img.close) img.close();
    return t;
  }
  function setParams(kind, w, h) {
    if (kind === 'lum') kind = 'tile';
    const pot = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
    const mips = kind !== 'exact' && kind !== 'field' && (isGL2 || pot);
    const wrapS = (kind === 'map' || kind === 'noise') && (isGL2 || pot) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    const wrapT = kind === 'noise' && (isGL2 || pot) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (kind === 'map' || kind === 'tile') {
      const ext = gl.getExtension('EXT_texture_filter_anisotropic');
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
  }

  // ── what is loaded, and when it is sent to the card ───────────────
  // Pictures are decoded away from the page's own thread where the browser can (createImageBitmap), and cut there into
  // strips of about 2 MB; one strip goes to the card a frame, whatever the film is doing. A whole map in one frame was
  // a visible stall on a phone (32 MB for Europe by day). The hero's own pictures go up at once, before it arrives.
  // The flight's frames are fetched next and go to the card one at a time as the playhead reaches them (drawFlight).
  // Then what the view needs at the seam (the day maps, Cyprus, the weather); then the night's (the lights and the
  // gold), which come in softly over half a second when they are on the card.
  const queue = [];
  let heroReady = false, earthReady = false, nightReady = false, nightAt = 0, diveReady = false, diveAt = 0, seq = 0;
  const left = { earth: 0, night: 0, dive: 0 }, building = {};
  const PRI = { earth: 1, night: 2, dive: 3 };
  function pump(now) {
    if (!queue.length) return '';
    const job = queue.shift();
    const t = performance.now();
    let done = true;
    if (job.img) tex[job.name] = upload(job.img, job.kind);
    else {
      gl.activeTexture(gl.TEXTURE0);
      // one channel where the bytes came as one (a 'lum' map sent as a bitmap is a tile like any other)
      const one = job.kind === 'lum' && job.px && job.px.length === job.w * job.rows;
      const fmt = one ? (isGL2 ? gl.RED : gl.LUMINANCE) : gl.RGBA;
      if (one) gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (job.y === 0) {
        building[job.name] = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, building[job.name]);
        gl.texImage2D(gl.TEXTURE_2D, 0, one ? (isGL2 ? gl.R8 : gl.LUMINANCE) : gl.RGBA, job.w, job.h, 0, fmt, gl.UNSIGNED_BYTE, null);
      } else gl.bindTexture(gl.TEXTURE_2D, building[job.name]);
      if (job.px) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, job.y, job.w, job.rows, fmt, gl.UNSIGNED_BYTE, job.px);
      else { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, job.y, gl.RGBA, gl.UNSIGNED_BYTE, job.b); job.b.close(); }
      if (one) gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      done = job.y + (job.px ? job.rows : job.b.height) >= job.h || job.last;
      if (done) { setParams(job.kind, job.w, job.h); tex[job.name] = building[job.name]; delete building[job.name]; }
    }
    if (diag) diag.job(job.name + (job.img ? '' : '·' + job.y), performance.now() - t);
    if (done && --left[job.group] === 0) {
      if (job.group === 'earth') { tex.uNoise = tex.uDeckT = tex.noise; earthReady = true; }
      if (job.group === 'night') { nightReady = true; nightAt = now; }
      if (job.group === 'dive') { diveReady = true; diveAt = now; }
    }
    return job.name;
  }
  // a picture's jobs, in strips where it is a bitmap, put in the queue by group and arrival
  function enqueue(name, img, kind, group) {
    const jobs = [];
    if (!img.close) jobs.push({ name, img, kind, group });
    else {
      const rows = Math.max(16, Math.floor((2 << 20) / (img.width * 4)));
      const n = Math.ceil(img.height / rows);
      const alpha = false;
      const opts = { premultiplyAlpha: alpha ? 'premultiply' : PREMUL, colorSpaceConversion: 'none' };
      return Promise.all(Array.from({ length: n }, (_, i) => createImageBitmap(img, 0, i * rows, img.width, Math.min(rows, img.height - i * rows), opts)))
        .then((bs) => {
          bs.forEach((b, i) => jobs.push({ name, kind, group, b, y: i * rows, w: img.width, h: img.height, last: i === n - 1 }));
          img.close();
          add(jobs);
        }, () => add([{ name, img, kind, group }]));   // no strips to be had: the whole picture, in one frame
    }
    add(jobs);
    return Promise.resolve();
  }
  function add(jobs) {
    for (const j of jobs) { j.pri = PRI[j.group]; j.seq = seq++; queue.push(j); }
    queue.sort((a, b) => a.pri - b.pri || a.seq - b.seq);
    wake();
  }

  const image = (src, low) => new Promise((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    if (low) i.fetchPriority = 'low';
    i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i));
    i.onerror = rej;
    i.src = src;
  });
  const bitmaps = typeof createImageBitmap === 'function' && typeof fetch === 'function';
  const load = (src, alpha, low) => !bitmaps ? image(src, low) :
    fetch(src, low ? { priority: 'low' } : undefined)
      .then((r) => { if (!r.ok) throw new Error(src); return r.blob(); })
      .then((b) => createImageBitmap(b, { premultiplyAlpha: alpha ? 'premultiply' : PREMUL, colorSpaceConversion: 'none' }))
      .catch(() => image(src, low));

  // ── the flight's frames ───────────────────────────────────────────
  // Fetched and decoded in a worker of their own, so neither ever runs on the page's thread while the film plays: six
  // fetched at a time, in order, as soon as the hero is up; each decoded when the playhead is near it (need), at most
  // 28 held at once here; sent to the card only when the playhead reaches it (slotFor). Where a worker cannot decode,
  // the page does, off its thread where the browser can.
  // The flag island's coast (evening/isle.json: every px of it, in eighths of a px from the corner of its box) made into
  // how far each px of that box is from it, exactly, as far as `band` px either side (more than that is `band`),
  // positive outside: the distance to the nearest piece of the coast, and inside or out from where the coast crosses
  // each row. Written as 16 bits, high in red and low in green (the print's own coast, `pts`), and again in blue and
  // alpha (the same smoothed, `soft`), so the card blends it as it blends any picture (blending is the same sum
  // either way) and it never goes through a decoder: no byte of it can come back changed.
  function islandField(o) {
    const out = new Uint8Array(o.box[2] * o.box[3] * 4);
    coastField(o, o.pts, out, 0);
    coastField(o, o.soft || o.pts, out, 2);
    return out;
  }
  function coastField(o, P, out, ch) {
    const w = o.box[2], h = o.box[3], B = o.band, n = P.length >> 1;
    const d2 = new Float32Array(w * h).fill(B * B);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = P[2 * i] / 8, ay = P[2 * i + 1] / 8, ex = P[2 * j] / 8 - ax, ey = P[2 * j + 1] / 8 - ay;
      const ll = ex * ex + ey * ey || 1e-9;
      const x0 = Math.max(0, Math.floor(Math.min(ax, ax + ex) - B)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, ax + ex) + B));
      const y0 = Math.max(0, Math.floor(Math.min(ay, ay + ey) - B)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, ay + ey) + B));
      for (let y = y0; y <= y1; y++) {
        const py = y + .5 - ay;
        for (let x = x0, k = y * w + x0; x <= x1; x++, k++) {
          const px = x + .5 - ax;
          let t = (px * ex + py * ey) / ll;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = px - t * ex, dy = py - t * ey, dd = dx * dx + dy * dy;
          if (dd < d2[k]) d2[k] = dd;
        }
      }
    }
    const xs = [];
    for (let y = 0; y < h; y++) {
      const cy = y + .5;
      xs.length = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ay = P[2 * i + 1] / 8, by = P[2 * j + 1] / 8;
        if ((ay <= cy) !== (by <= cy)) xs.push(P[2 * i] / 8 + (cy - ay) / (by - ay) * (P[2 * j] / 8 - P[2 * i] / 8));
      }
      xs.sort((a, b) => a - b);
      for (let x = 0, c = 0, inside = false, k = y * w; x < w; x++, k++) {
        while (c < xs.length && xs[c] < x + .5) { inside = !inside; c++; }
        const v = Math.round(((inside ? -1 : 1) * Math.sqrt(d2[k]) / B * .5 + .5) * 65535);
        const q = v < 0 ? 0 : v > 65535 ? 65535 : v;
        out[4 * k + ch] = q >> 8; out[4 * k + ch + 1] = q & 255;
      }
    }
  }
  const FL = { F: null, set: '', got: 0, fetching: false, bm: new Map(), pending: new Set(), slot: [], at: [-1, -1], head: 0, dir: 1, w: null };
  let flightReady = false, flightFailed = false;
  const WORKER = `
let blobs = [], set = '', base = '', mode = 'bitmap';
const pad = (i) => String(i).padStart(3, '0');
onmessage = (e) => {
  const m = e.data;
  if (m.go) {
    set = m.set; base = m.base; mode = m.mode || 'bitmap'; blobs = [];
    let next = 0;
    const one = () => {
      if (next >= m.n || set !== m.set) return Promise.resolve();
      const i = next++;
      const get = () => fetch(base + pad(i) + '.webp').then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); });
      return get().catch(get).then((b) => { if (set === m.set) { blobs[i] = b; postMessage({ got: i, blob: mode === 'pixels' ? b : undefined }); } }, () => {}).then(one);
    };
    Promise.all([0, 1, 2, 3, 4, 5].map(one)).then(() => { if (set === m.set) postMessage({ done: true }); });
  } else if (m.map) {
    // a map, cut into strips of raw bytes of about 2 MB
    fetch(m.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then((bm) => {
        const w = bm.width, h = bm.height, rows = Math.max(16, Math.floor((2 << 20) / (w * 4)));
        const x = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }) : null;
        if (!x) { bm.close(); postMessage({ map: m.map, failed: true }); return; }
        x.drawImage(bm, 0, 0);
        bm.close();
        for (let y = 0; y < h; y += rows) {
          const d = x.getImageData(0, y, w, Math.min(rows, h - y));
          let px = d.data;
          if (m.how === 'premul') {
            // colour times alpha, as the card wants a picture with an edge
            for (let i = 0; i < px.length; i += 4) {
              const a = px[i + 3];
              if (a < 255) { px[i] = (px[i] * a + 127) / 255 | 0; px[i + 1] = (px[i + 1] * a + 127) / 255 | 0; px[i + 2] = (px[i + 2] * a + 127) / 255 | 0; }
            }
          } else if (m.how === 'lum') {
            const g = new Uint8Array(px.length >> 2);
            for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = px[i];
            px = g;
          }
          postMessage({ map: m.map, y, w, h, rows: d.height, px: px.buffer, last: y + rows >= h }, [px.buffer]);
        }
      }).catch(() => postMessage({ map: m.map, failed: true }));
  } else if (m.field) {
    fetch(m.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((o) => {
      const px = islandField(o), w = o.box[2], h = o.box[3], rows = Math.max(16, Math.floor((2 << 20) / (w * 4)));
      for (let y = 0; y < h; y += rows) {
        const part = px.slice(y * w * 4, Math.min(h, y + rows) * w * 4);
        postMessage({ map: m.field, y, w, h, rows: Math.min(rows, h - y), px: part.buffer, last: y + rows >= h }, [part.buffer]);
      }
    }).catch(() => postMessage({ map: m.field, failed: true }));
  } else if (m.need != null) {
    const b = m.blob || blobs[m.need], how = m.mode || mode;
    if (!b) { postMessage({ miss: m.need }); return; }
    if (typeof createImageBitmap !== 'function') { postMessage({ miss: m.need, set: m.set, blob: b }); return; }
    const t0 = performance.now();
    createImageBitmap(b, { premultiplyAlpha: how === 'premul' ? 'premultiply' : 'none', colorSpaceConversion: 'none' })
      .then((bm) => {
        const x = how === 'pixels' && typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bm.width, bm.height).getContext('2d', { willReadFrequently: true }) : null;
        if (x) {
          x.drawImage(bm, 0, 0);
          const w = bm.width, h = bm.height, d = x.getImageData(0, 0, w, h);
          bm.close();
          postMessage({ frame: m.need, set: m.set, px: d.data.buffer, w, h, ms: performance.now() - t0 }, [d.data.buffer]);
        } else postMessage({ frame: m.need, set: m.set, bm, ms: performance.now() - t0 }, [bm]);
      }, () => postMessage({ miss: m.need, set: m.set, blob: b }));
  }
};
${islandField.toString()}
${coastField.toString()}`;
  function fetchFlight() {
    const set = desk ? 'd' : 'm', F = FLIGHT[set];
    Object.assign(FL, { F, set, got: 0, fetching: true, head: 0, dir: 1, have: [], blobs: [] });
    FL.bm.forEach((b) => b.close()); FL.bm.clear(); FL.pending.clear(); FL.at = [-1, -1];
    flightReady = false; flightFailed = false;
    if (!F.n || !bitmaps || typeof Worker !== 'function') { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); return; }
    if (!FL.w) {
      const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
      try { FL.w = new Worker(url); } catch (e) { FL.w = null; }
      if (!FL.w) { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); return; }
      // raw pixels cost their worker more than a bitmap does: a second one decodes every other frame
      if (UP === 'pixels') { try { FL.w2 = new Worker(url); } catch (e) { FL.w2 = null; } }
      FL.w.onmessage = (e) => {
        const m = e.data;
        if (m.got != null) {
          if (m.blob) FL.blobs[m.got] = m.blob;
          FL.have[m.got] = true;
          while (FL.got < FL.F.n && FL.have[FL.got]) FL.got++;
          if (m.got < 16) need(m.got);                       // the first second is decoded before it is needed
          if (!flightReady && FL.got >= Math.min(FL.F.n, 12) && [0, 1, 2, 3].every((j) => FL.bm.has(j) || j >= FL.F.n)) { flightReady = true; wake(); }
        } else if (m.done) {
          FL.fetching = false;
          if (FL.got < 4) flightFailed = true;
          if (FL.done) FL.done();
          wake();
        } else if (m.frame != null) {
          FL.pending.delete(m.frame);
          const fr = m.px ? { px: new Uint8Array(m.px), w: m.w, h: m.h, close() {} } : m.bm;
          if (m.set !== FL.set) { fr.close(); return; }
          if (diag && m.ms != null) diag.dec(m.ms, !!m.px);
          FL.bm.set(m.frame, fr);
          if (FL.bm.size > 28) {
            const c = FL.head;
            [...FL.bm.keys()].sort((x, y) => Math.abs(y - c) - Math.abs(x - c)).slice(0, FL.bm.size - 28)
              .forEach((j) => { FL.bm.get(j).close(); FL.bm.delete(j); });
          }
          if (!flightReady && FL.got >= Math.min(FL.F.n, 12) && [0, 1, 2, 3].every((j) => FL.bm.has(j) || j >= FL.F.n)) flightReady = true;
          wake();
        } else if (m.miss != null) {
          // the worker could not decode it: the page does
          if (!m.blob || m.set !== FL.set) { FL.pending.delete(m.miss); return; }
          createImageBitmap(m.blob, { premultiplyAlpha: PREMUL, colorSpaceConversion: 'none' })
            .then((bm) => FL.w.onmessage({ data: { frame: m.miss, set: m.set, bm } }), () => FL.pending.delete(m.miss));
        }
      };
      FL.w.onerror = () => { if (!flightReady) { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); wake(); } };
      if (FL.w2) { FL.w2.onmessage = FL.w.onmessage; FL.w2.onerror = () => { FL.w2 = null; }; }
    }
    FL.w.postMessage({ go: true, set, mode: UP, n: F.n, base: new URL(`flight/${set}/`, location.href).href });
  }
  // ask for frame i to be decoded, if it is fetched and not here or on its way
  function need(i) {
    if (!FL.F || i < 0 || i >= FL.F.n || !FL.have[i] || FL.bm.has(i) || FL.pending.has(i)) return;
    FL.pending.add(i);
    const w = FL.w2 && i % 2 && FL.blobs[i] ? FL.w2 : FL.w;
    w.postMessage({ need: i, set: FL.set, mode: UP, blob: w === FL.w2 ? FL.blobs[i] : undefined });
  }
  // the nearest frame to i that is decoded or already on the card
  function nearest(i) {
    for (let d = 0; d < FL.F.n; d++) for (const j of [i - d, i + d]) {
      if (j >= 0 && j < FL.F.n && (FL.at[0] === j || FL.at[1] === j || FL.bm.has(j))) return j;
    }
    return -1;
  }
  // which of the two textures holds frame i, sending it to the card if neither does (never into the one holding `keep`)
  function slotFor(i, keep) {
    if (FL.at[0] === i) return 0;
    if (FL.at[1] === i) return 1;
    const k = FL.at[0] === keep ? 1 : 0;
    const t = performance.now();
    gl.activeTexture(gl.TEXTURE0);
    if (!FL.slot[k]) {
      FL.slot[k] = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, FL.slot[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FL.F.w, FL.F.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      setParams('exact', FL.F.w, FL.F.h);
    } else gl.bindTexture(gl.TEXTURE_2D, FL.slot[k]);
    const fr = FL.bm.get(i);
    if (fr.px) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fr.w, fr.h, gl.RGBA, gl.UNSIGNED_BYTE, fr.px);
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, fr);
    FL.at[k] = i;
    FL.sent = (FL.sent || 0) + 1;
    filmSent = 'frame ' + i;
    if (diag) diag.film(i, performance.now() - t);
    return k;
  }

  // Each program is drawn once, into one pixel, before it is first needed, so the driver builds it while the page is
  // still arriving and not under the reader's hand: the planes, the flight, the ray cast at the seam and the routes.
  function warm() {
    const t = performance.now();
    gl.viewport(0, 0, 1, 1);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 1, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tex.noise);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.noise);
    for (const pr of [prog.plane, prog.flight]) {
      useRect(pr);
      gl.uniform4f(pr.u.r, -1, 1, 2, -2);
      gl.uniform4f(pr.u.uvr, 0, 0, 1, 1);
      if (pr === prog.flight) { gl.uniform1i(pr.u.a, 0); gl.uniform1i(pr.u.b, 0); gl.uniform1f(pr.u.alpha, 0); gl.uniform1f(pr.u.edge, 1e5); gl.uniform1f(pr.u.soft, 1); gl.uniform1f(pr.u.sky, 1); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    drawEarth(T.end, 0, 0, .3, 0);                         // the ray cast, and the routes over it
    if (LAST > 1) {                                        // the descent's Earth, and the evening
      const cam = camera(divePose(1.0));
      drawEarth(T.end, 0, 1, 1, 0, { x: 1, cam, soft: 1, flood: .5, copper: .5, dark: .5 });
      drawScene([0, 0, W, Hh], [0, 0, W, Hh], { blur: .5, pool: .5, grow: 2, ring: 1, island: .5, present: 1, drift: 0 });
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (diag) diag.job('warm', performance.now() - t);
  }

  // ── state the page reads ──────────────────────────────────────────
  const flags = {};
  const flag = (el, name, on) => { if (flags[name] === on) return; flags[name] = on; el.classList.toggle(name, on); };
  let lastNow = 0, arrivedAt = null, nightP = 0, goldP = 0, footP = 0;

  function step(now) {
    const dt = lastNow ? Math.min(.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    follow(dt);
    const kp = 1 - Math.exp(-dt / .27);                    // the pointer's drift, at the same rate at any refresh rate
    mx += (mxT - mx) * kp;
    my += (myT - my) * kp;
    if (enterAt && enter < 1) enter = clamp((now - enterAt) / 1350, 0, 1);

    // The hero's reading matter steps out as the take-off starts and comes back as it lands. The title sets: 0.30 of the
    // window down, from rest, quickening, until the cloud's horizon rising over the mountains has it (drawFlight).
    flag(hero, 'is-deep', S > .02);
    const tp = span(S, T.title[0], T.title[1]);
    const ty = TITLE_SET * Hh * Math.pow(tp, 1.7);
    if (titleEl && ty !== titleY) { titleY = ty; titleEl.style.transform = ty > .05 ? `translate(0, ${ty.toFixed(1)}px)` : ''; }

    // the photograph's sky tips up with the flight's horizon as the view tips down over the cloud
    const dy = S > 0 ? Math.round((horizonAt(S) - horizonY) * 10) / 10 : 0;
    if (dy !== skyDy) { skyDy = dy; sky.style.transform = `translate(${skyXY[0]}px, ${skyXY[1] + dy}px)`; }
    // once the flight covers the window, the photograph's sky and the title are never seen again until it comes back
    flag(film, 'is-earth', S > T.deepen[1] + .02 && (flightReady || (flightFailed && earthReady) || S > T.end + .05));
    // the words of "What we do" are there from the view's settling until the descent starts; the evening's from the
    // moment its light is in focus
    const dx = S - T.end;                                   // seconds into the descent
    flag(orbit, 'is-words', S > T.words - (flags['is-words'] ? .03 : 0) && dx < .06);
    if (LAST > 1) {
      // the postcard's paper comes out once the photograph has settled in its place, and goes back in as soon as the
      // film is asked back, before the photograph moves
      flag(evening, 'is-in', dx > DV.pull[1] + .01 - (flags['is-in'] ? .03 : 0) && goal >= 2);
      const dim = dx > 0 ? Math.round(ease(span(dx, DV.dim[0], DV.dim[1])) * 500) / 500 : 0;
      if (dim !== eveDim) { eveDim = dim; evening.style.setProperty('--eve-dim', dim); }
      // the page's ground is the forest's green once it is most of what is round the photograph (Safari's bars too)
      flag(html, 'is-forest', dx > (DV.dim[0] + DV.dim[1]) / 2);
    }
    if (LAST > 2) {
      if (S > T.end) loadCourse();
      turn(S - STOPS[2]);
    }
    if (LAST > 3) {
      const gx = S - STOPS[3];
      if (courseReady && dx > .5) loadGain();
      gainT = frozen != null ? (frozenT != null ? frozenT : gx + (gx > GN.end - 1e-3 ? frozenAfter : 0)) : gx > 0 ? gainT + dt : 0;
      // the postcard goes from under the sheet that folds; arriving straight here, there is none until that is ready
      cflag('is-under', gx > GN.under);
      flag(html, 'is-day', gx > GN.day && (landing || (!!G && G.ready)));
      flag(html, 'is-road', landing || (LAST > 4 && startReady && S > STOPS[4] + G.open - (flags['is-road'] ? .5 : .04)));      // (its colours change while the bar is away)
    }

    // the night's clock: from the words' arrival, once, easing in and out; if the view leaves, it runs back in about half a second
    if (goal && S >= T.words && arrivedAt == null) arrivedAt = now;
    if (!goal) arrivedAt = null;
    // going down before the night has fallen, it falls on the way, and has fallen for good
    if (dx > .9 && arrivedAt != null) arrivedAt = Math.min(arrivedAt, now - 2e4);
    const after = arrivedAt == null ? -1 : frozen != null ? frozenAfter : (now - arrivedAt) / 1000;
    let nT = after < 0 ? 0 : ss(span(after, NIGHT[0], NIGHT[1])), gT = after < 0 ? 0 : span(after, GOLD[0], GOLD[1]);
    if (dx > 0) { nT = Math.max(nT, ss(dx / .9)); gT = Math.max(gT, span(dx, 0, .9)); }
    nightP = frozen != null || nT >= nightP ? nT : Math.max(nT, nightP - dt * 2);
    goldP = frozen != null || gT >= goldP ? gT : Math.max(gT, goldP - dt * 2);
    // as the page scrolls on, the film's lower edge gives way to space, within the first tenth of a window: what
    // follows it stands on that dark
    const y = frozen != null ? 0 : window.scrollY;
    footP = !held() ? ss(clamp(y / (FOOT * Hh), 0, 1)) : 0;
    if (LAST === 4 && footP !== gainFoot) { gainFoot = footP; gained.style.setProperty('--foot', footP.toFixed(3)); }

    // The bar: away all through the take-off; back, light on dark, with the words; away through the descent and back
    // with the evening's; away again while the page scrolls on, so the words leaving under it never meet its links.
    const px = LAST > 4 && startReady ? S - STOPS[4] : 0;
    flag(html, 'is-nav-away', (S > .02 && S < T.words) || (dx > .06 && dx < DV.words - .1) || (px > .04 && px < G.open) || (S >= T.words && y > 4 && !flags['is-road']));
    flag(html, 'is-orbit-dark', S >= T.words - .05 && !flags['is-road']);
    // The footer is the last thing the last stop says. Until it is there its links are not to be reached, nor what lies
    // under a film that holds the page.
    flag(html, 'is-foot', landing || (LAST > 4 && startReady && S > END - .30));
    const shut = LAST > 4 ? !flags['is-foot'] : held(); if (footEl && footEl.inert !== shut) footEl.inert = shut;
    flag(html, 'is-held', held());
  }
  let titleY = 0;

  // ── draw ──────────────────────────────────────────────────────────
  const t0 = performance.now();
  const fly = new Float32Array(N * 3), toV = new Float32Array(N * 3);
  places.forEach((pl, i) => { toV.set(pl.v, i * 3); fly[i * 3 + 1] = .0016 + .0065 * pl.w; });   // low: a path of light over the ground, not a flight
  const clipRect = (x, y, w, h) => [x / W * 2 - 1, 1 - y / Hh * 2, w / W * 2, -h / Hh * 2];

  function useRect(pr) {
    gl.useProgram(pr.pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.rect);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  // Every layer is drawn only over the rows where it can be seen: a mist is a band, not the window, and nothing is
  // drawn where the planes in front of it are solid. Each pixel a phone does not shade is a pixel it has time for.
  // hidden: the highest row c such that rows c..y are all covered by the solid part of the planes in front of `k`
  // (with k null, of all of them: what the flight behind them can skip).
  function hidden(k, s, y) {
    const iv = [];
    for (let j = k ? ORDER.indexOf(k) + 1 : 0; j < ORDER.length; j++) {
      const n = ORDER[j], r = rect(n, s), ry = r[3] / (META.planes[n][1] - META.planes[n][0]);
      iv.push([r[1] + (META.solid[n] - META.planes[n][0]) * ry, r[1] + r[3]]);
    }
    let c = y, moved = true;
    while (moved) { moved = false; for (const [a, b] of iv) if (a < c - .5 && b >= c - .5) { c = a; moved = true; } }
    return c;
  }
  // the quad for rows y0..y1 of the window, showing the same rows of a picture laid over the whole window
  function rows(pr, y0, y1) {
    y0 = Math.max(0, y0); y1 = Math.min(Hh, y1);
    if (y1 - y0 < .5) return false;
    const c = clipRect(0, y0, W, y1 - y0);
    gl.uniform4f(pr.u.r, c[0], c[1], c[2], c[3]);
    gl.uniform4f(pr.u.uvr, 0, y0 / Hh, 1, (y1 - y0) / Hh);
    return true;
  }

  function drawPlane(k, s) {
    const r = rect(k, s);
    const y0 = Math.max(0, r[1]), y1 = Math.min(Hh, r[1] + r[3], hidden(k, s, r[1] + r[3]) + 1);
    if (y1 - y0 < .5) return;
    const pr = prog.plane;
    useRect(pr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex[k]);
    const c = clipRect(r[0], y0, r[2], y1 - y0);
    gl.uniform4f(pr.u.r, c[0], c[1], c[2], c[3]);
    gl.uniform4f(pr.u.uvr, 0, (y0 - r[1]) / r[3], 1, (y1 - y0) / r[3]);
    gl.uniform3f(pr.u.haze, HAZE[0], HAZE[1], HAZE[2]);
    gl.uniform1f(pr.u.fog, 0);
    // the far ranges' soft edge carries the sky's own colour, which shows as a pale band over the dark title as it sets
    gl.uniform1f(pr.u.choke, k === 'far' || k === 'ranges' ? ss(span(s, 0, .12)) : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // dv: the descent's own (drawDescent). Without it this is the ascent and the settled view, as they always were.
  function drawEarth(s, clock, n, g, f, dv) {
    const cam = dv ? dv.cam : camera(poseAt(s));
    const u = span(s, T.ascent[0], T.ascent[1]);
    // the night's sun goes on from wherever the climb's has got to, so the evening's edge never jumps as the words come
    const sunLon = mix(SUN.ascent[0], SUN.ascent[1], u) + (SUN.night[1] - SUN.night[0]) * n;
    const sun = geo(SUN_LAT, sunLon);
    const q = mix(-.1, 1, g);

    let pr = dv ? prog.dive : prog.earth;
    gl.useProgram(pr.pr);
    gl.disable(gl.BLEND);
    view(pr, cam);
    gl.uniform3fv(pr.u.uSun, sun);
    gl.uniform4f(pr.u.uReg, REGION[0] * DEG, REGION[1] * DEG, REGION[2] * DEG, REGION[3] * DEG);
    gl.uniform4f(pr.u.uAir, clock, (-.42 + clock * .0011) % (2 * Math.PI), q, 1);
    const lights = !nightReady ? 0 : frozen != null ? 1 : ss((performance.now() - nightAt) / 500);
    // the settled view's falling-away edges go as the descent starts: its last frames are the page's own dark
    gl.uniform4f(pr.u.uTone, 1.15, f, ss(span(u, .7, 1)) * (dv ? 1 - ss(span(dv.x, .1, 1.2)) : 1), lights);
    const maps = ['uGDay', 'uEDay', 'uGNight', 'uENight', 'uCloud', 'uNoise', 'uArrive'];
    if (dv) {
      gl.uniform4f(pr.u.uIsleBox, ISLE.box[0] * DEG, ISLE.box[1] * DEG, ISLE.box[2] * DEG, ISLE.box[3] * DEG);
      gl.uniform4f(pr.u.uIsle, dv.flood, dv.copper, dv.soft, dv.dark);
      gl.uniform3fv(pr.u.uCopper, ISLE.copper);
      gl.uniform4f(pr.u.uIsleC, isleAt[0], isleAt[1], isleAt[2], dv.gone);
      maps.push('uIsleT');
      if (pr.u.uFieldK) {
        const mc = eveCam();
        gl.uniform3fv(pr.u.uMCam, mc.pos); gl.uniform3fv(pr.u.uMR, mc.r); gl.uniform3fv(pr.u.uMU, mc.u); gl.uniform3fv(pr.u.uMF, mc.f);
        gl.uniform3fv(pr.u.uMLens, mc.lens);
        gl.uniform4f(pr.u.uMK0, eveK0[0], eveK0[1], eveK0[2], eveK0[3]);
        gl.uniform2f(pr.u.uMView, W, Hh);
        gl.uniform4f(pr.u.uFieldBox, ISLE.field[0], ISLE.field[1], ISLE.field[2], ISLE.field[3]);
        gl.uniform4f(pr.u.uFieldK, ISLE.band, tex.eveDist ? 1 : 0, 1 / (ISLE.pxPerKm * ISLE.kmTexel * Math.sqrt(ISLE.squash)), 0);
        gl.uniform4f(pr.u.uFitA, FIT.a[0], FIT.a[1], FIT.a[2], FIT.a[3]);
        gl.uniform4f(pr.u.uFitB, FIT.b[0], FIT.b[1], FIT.b[2], FIT.b[3]);
      }
    } else {
      gl.uniform3fv(pr.u.uDeckC, deckC);
      gl.uniform3fv(pr.u.uDeckR, deckR);
      gl.uniform3fv(pr.u.uDeckU, deckU);
      gl.uniform4f(pr.u.uDeck, DECK.half, DECK.h, 0, 1);  // the cloud is the film's now: the ray cast draws none of its own
      maps.push('uDeckT');
    }
    if (inset) { gl.uniform4f(pr.u.uCy, CY[0] * DEG, CY[1] * DEG, CY[2] * DEG, CY[3] * DEG); maps.push('uCyDay'); }
    maps.forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[name] || null);
      gl.uniform1i(pr.u[name], i);
    });
    if (dv && pr.u.uField) {
      gl.activeTexture(gl.TEXTURE0 + maps.length);
      gl.bindTexture(gl.TEXTURE_2D, tex.eveDist || null);
      gl.uniform1i(pr.u.uField, maps.length);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.tri);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);

    const routes = q > 0 && g < 1 + 1e-6 && !(dv && g >= 1);   // once all have landed there is none to draw
    if (!routes) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);                          // light adds to what is under it
    pr = prog.arc;
    gl.useProgram(pr.pr);
    view(pr, cam);
    gl.uniform3fv(pr.u.uHome, home);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.arc);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const thin = desk ? 1 : .8;
    if (routes) {
      for (let i = 0; i < N; i++) {
        const x = (q - START[i]) / DUR;
        fly[i * 3] = ease(x);
        fly[i * 3 + 2] = 1 - ss((q - START[i] - DUR) / .10);     // once landed, the light has gone into the land
      }
      gl.uniform3fv(pr.u.uTo, toV);
      gl.uniform3fv(pr.u.uFly, fly);
      gl.uniform4f(pr.u.uW, 5 * dpr * thin, 1, 7, dpr * thin);
      gl.drawArrays(gl.TRIANGLES, 0, buf.arcN);
    }
  }

  // The descent, x seconds in: the Earth under the camera coming down onto Cyprus, until the cloth has covered the
  // window; over it, from the moment the island is the flag's, the evening's photograph.
  function drawDescent(x, clock) {
    const M = eveMatch;
    if (x < DV.wipe[1] + .02) {
      const cam = camera(divePose(x));
      // how soft the coast is drawn: a device pixel's width, in the island map's texels, where the island is
      const v = [isleAt[0] - cam.pos[0], isleAt[1] - cam.pos[1], isleAt[2] - cam.pos[2]];
      const kmPx = dot(v, cam.f) * 6371 / (cam.lens[0] * Hh / 2 * dpr);
      const soft = Math.max(.35, .75 * kmPx / ISLE.kmTexel);
      drawEarth(T.end, clock, nightP, goldP, 0, {
        x, cam, soft,
        // the gold's front, texels in from the coast: from a few pixels out of it, so its first is a line all round
        flood: mix(-3 * soft, ISLE.mapDeep + 3 * soft, ease(span(x, DV.flood[0], DV.flood[1]))),
        copper: ease(span(x, DV.copper[0], DV.copper[1])),
        dark: ease(span(x, DV.dark[0], DV.dark[1])),
        gone: ss(span(x, DV.swap[1], DV.wipe[0])),
      });
    }
    if (x >= DV.swap[0] && diveReady) {
      const e = ease(span(x, DV.pull[0], DV.pull[1])), d = ease(span(x, DV.dim[0], DV.dim[1]));
      const w = span(x, DV.wipe[0], DV.wipe[1]);
      const light = frozen != null ? 1 : ss((performance.now() - diveAt) / 500);   // arriving straight here (a reload): its pictures come in softly
      drawScene(dolly(eveK0, eveRect, e), dolly(eveK0, eveRoom, e), {
        blur: ease(span(x, DV.focus[0], DV.focus[1])),
        pool: d,
        // as a power (even to the eye), slow to leave the island and fastest as it leaves the window; once it holds the
        // window, for good
        grow: w >= 1 ? 1e4 : Math.pow(eveReach, w * w),
        // over the Earth's copper the window shows only the flag's, never its cloth's edge, till the Earth's is gone;
        // then it grows outward as well as larger, so it always holds the whole island, its capes included (grown
        // about one point alone, the island's capes that bend away from it would stand outside it for a moment)
        inset: 1.6 * (1 - ss(span(x, DV.swap[1], DV.wipe[0]))) - 10 * ss(span(w, 0, .25)),
        ring: .55 * (1 - ss(w)) * ss(span(x, DV.wipe[0], DV.wipe[0] + .1)),
        island: ss(span(x, DV.swap[0], DV.swap[1])),
        present: light,
        drift: 0,
      });
    }
  }

  // The evening at `G` (the group's photograph) and `R` (the room's), css px, as `see` has it.
  function drawScene(G, R, see) {
    if (see.present <= 0) return;
    const pr = prog.scene;
    useRect(pr);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const c = clipRect(0, 0, W, Hh);
    gl.uniform4f(pr.u.r, c[0], c[1], c[2], c[3]);
    gl.uniform4f(pr.u.uvr, 0, 0, 1, 1);
    gl.uniform4f(pr.u.uG, G[0] * dpr, G[1] * dpr, G[2] * dpr, G[3] * dpr);
    gl.uniform4f(pr.u.uR, R[0] * dpr, R[1] * dpr, R[2] * dpr, R[3] * dpr);
    const F = EVE.front;
    gl.uniform4f(pr.u.uBox, F[0], F[1], 1 / (F[2] - F[0]), 1 / (F[3] - F[1]));
    gl.uniform4f(pr.u.uSee, see.blur, 0, 0, 1);
    gl.uniform4f(pr.u.uGeo, canvas.height, ISLE.band, see.present, see.inset || 0);
    const sc = G[2] / EVE.W;                              // css px to a pixel of the photograph
    gl.uniform4f(pr.u.uWipe, see.grow, 1 / (sc * dpr), see.ring, see.island);
    gl.uniform4f(pr.u.uIsleP, ISLE.field[0], ISLE.field[1], ISLE.field[2], ISLE.field[3]);
    gl.uniform4f(pr.u.uDeep, ISLE.deep[0], ISLE.deep[1], ss(span(see.grow, 1, 1.25)), 0);
    gl.uniform4f(pr.u.uPool, 0, 0, see.pool || 0, 2 * dpr * G[2] / eveRect[2]);
    gl.uniform4f(pr.u.uClip, G[0] * dpr, (G[1] + eveCrop[0] * G[3]) * dpr, G[2] * dpr, (eveCrop[1] - eveCrop[0]) * G[3] * dpr);
    // (the group and the room once drifted apart under the pointer; in the frame the photograph stays exactly itself)
    const k = see.drift * Math.min(1, W / 1440);
    gl.uniform4f(pr.u.uSlip, -mx * EVE.par.front * k / G[2], -my * EVE.par.front * k * .4 / G[3], -mx * EVE.par.room * k / R[2], -my * EVE.par.room * k * .4 / R[3]);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, tex.eveRoomH || null);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, tex.eveRoomB || null);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, tex.eveDist || null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tex.eveRoom || null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.eveFront || null);
    gl.uniform1i(pr.u.uFront, 0);
    gl.uniform1i(pr.u.uRoom, 1);
    gl.uniform1i(pr.u.uDist, 2);
    gl.uniform1i(pr.u.uRoomB, 3);
    gl.uniform1i(pr.u.uRoomH, 4);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function view(pr, cam) {
    gl.uniform3fv(pr.u.uCam, cam.pos);
    if (pr.u.uR) { gl.uniform3fv(pr.u.uR, cam.r); gl.uniform3fv(pr.u.uU, cam.u); gl.uniform3fv(pr.u.uF, cam.f); gl.uniform3fv(pr.u.uLens, cam.lens); }
    if (pr.u.uRes) gl.uniform2f(pr.u.uRes, canvas.width, canvas.height);
  }

  // The flight: the frames either side of the playhead, blended. Frames are decoded a little ahead in the direction of
  // travel (need) and go to the card only when the playhead reaches them, into one of two textures, so moving on by a
  // frame sends one picture. If a frame is not decoded yet the nearest one that is stands in; nothing waits.
  function drawFlight(s, alpha) {
    const F = FL.F;
    if (!F) return;
    const f = frameOf(span(s, T.flight[0], T.flight[1]), F);
    let i0 = Math.min(Math.floor(f), F.n - 2), w = clamp(f - i0, 0, 1);
    const dir = i0 > FL.head ? 1 : i0 < FL.head ? -1 : FL.dir;
    FL.dir = dir; FL.head = i0;
    for (let j = -3; j <= 12; j++) need(i0 + j * dir);
    let a = i0, b = i0 + 1;
    const has = (i) => FL.at[0] === i || FL.at[1] === i || FL.bm.has(i);
    if (!has(a) || !has(b)) {
      const c = nearest(w < .5 ? a : b);
      if (c < 0) return;
      a = b = c; w = 0;
    }
    const ta = slotFor(a, -1), tb = a === b ? ta : slotFor(b, a);
    const pr = prog.flight;
    useRect(pr);
    const [qx, qy, qw, qh] = quadAt(s);
    const y1 = s < T.take[1] ? hidden(null, s, Hh) + 1 : Hh;
    if (y1 < .5) return;
    // While the title is setting the flight is drawn only from its own horizon down, its top edge soft over 3% of the
    // window (both are pale there): above it the photograph's sky, which tips up with it (step), so the two horizons
    // stay one, and the title sets below it. Then the flight's own sky comes in over the photograph's (T.deepen).
    const hy = qy + F.hf * qh;
    const edge = (Hh - hy) * dpr, soft = .03 * Hh * dpr, deep = ss(span(s, T.deepen[0], T.deepen[1]));
    const c = clipRect(0, 0, W, Math.min(Hh, y1));
    gl.uniform4f(pr.u.r, c[0], c[1], c[2], c[3]);
    gl.uniform4f(pr.u.uvr, -qx / qw, -qy / qh, W / qw, Math.min(Hh, y1) / qh);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, FL.slot[ta]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, FL.slot[tb]);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(pr.u.a, 0);
    gl.uniform1i(pr.u.b, 1);
    gl.uniform1f(pr.u.w, w);
    gl.uniform1f(pr.u.alpha, alpha);
    gl.uniform1f(pr.u.edge, edge);
    gl.uniform1f(pr.u.soft, soft);
    gl.uniform1f(pr.u.sky, deep);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function draw(now) {
    if (LAST > 3 && drawGain(now)) return;                // its canvas covers all of this one
    // Through the turn the canvas keeps the evening at rest as it was last drawn (the turn carries the canvas, not
    // what is on it), and at Training Courses it is not seen: nothing to draw.
    if (LAST > 2 && S > STOPS[2] + 1e-4 && (restDrawn || turnX >= SL.end - 1e-4)) return;
    const clock = frozenT != null ? frozenT : (now - t0) / 1000;
    const s = Math.min(S, T.end);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // From the moment the take-off starts the flight is behind the land, and the land falls away over it. At the film's
    // last frame the ray cast takes over, cut as the frame was, the frame giving way to it over the last SEAM.x of a
    // second. Without the film (it could not be fetched) the Earth itself is behind the land.
    if (S > T.end && LAST > 1 && earthReady) {
      drawDescent(S - T.end, clock);
      restDrawn = LAST > 2 && S >= STOPS[2] - 1e-4 && diveReady && (frozen != null || performance.now() - diveAt > 560);
      return;
    }
    const flying = flightReady && s > 0 && s < T.flight[1];
    const earthOn = earthReady && (s >= T.flight[1] - SEAM.x || (flightFailed && s > 0));
    if (earthOn) drawEarth(s, clock, nightP, goldP, footP);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (flying) drawFlight(s, earthOn ? 1 - ss(span(s, T.flight[1] - SEAM.x, T.flight[1])) : 1);
    if (heroReady && s < T.take[1]) for (const k of ORDER) drawPlane(k, s);
  }

  // ── ?debug=film: what the device itself measures, for a screenshot from the phone ──
  // Frame times are only those while the film moves; a long frame is one that missed at least one refresh at 60 Hz.
  const diag = query.get('debug') === 'film' ? (() => {
    const el = document.createElement('pre');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;margin:0;padding:6px 8px;font:11px/1.4 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.66);pointer-events:none;white-space:pre-wrap;max-width:calc(100vw - 12px);border-radius:4px';
    const iv = [], jobs = [], longs = [], sends = [], decs = [], events = [];
    const acts = { land: [], cloud: [], climb: [], words: [], fall: [], evening: [], turn: [], course: [], plane: [], rest: [], road: [], end: [] };
    let info = '', n34 = 0, n50 = 0, worst = 0, moving = 0, px = false;
    const act = () => S < T.take[1] ? 'land' : S < T.flight[1] ? 'cloud' : S < T.end - 1e-3 ? 'climb' : S < T.end + .02 ? 'words' : S < (STOPS[2] || END) - 1e-3 ? 'fall' : LAST < 3 || S < STOPS[2] + 1e-3 ? 'evening' : S < STOPS[3] - 1e-3 ? 'turn' : LAST < 4 || S < STOPS[3] + 1e-3 ? 'course' : S < STOPS[4] - 1e-3 ? 'plane' : LAST < 5 || S < STOPS[4] + 1e-3 ? 'rest' : S < END - 1e-3 ? 'road' : 'end';
    const stat = (a) => a.length ? `${a.length} · p50 ${pct(a, .5).toFixed(0)} · p95 ${pct(a, .95).toFixed(0)} · ${a.filter((x) => x > 34).length} long` : '–';
    const pct = (a, q) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
    const paint = () => {
      if (!el.isConnected) document.body.appendChild(el);
      let gpu = '';
      if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
      el.textContent = [
        `film ${isGL2 ? 'gl2' : 'gl1'} · ${gpu}`,
        `canvas ${canvas.width}×${canvas.height} · dpr ${dpr.toFixed(2)} of ${(window.devicePixelRatio || 1).toFixed(1)} · thrift ${thrift.toFixed(2)}`,
        info + (FL.F ? ` · flight ${FL.set} ${FL.F.w}×${FL.F.h}` : ''),
        `up ${UP}${UP === 'pixels' && !px && decs.length ? ' (worker could not: bitmaps)' : ''} · film pictures sent ${sends.length}: p50 ${pct(sends, .5).toFixed(1)} · max ${(sends.length ? Math.max(...sends) : 0).toFixed(0)} ms · decoded in the worker: p50 ${pct(decs, .5).toFixed(0)} · max ${(decs.length ? Math.max(...decs) : 0).toFixed(0)} ms`,
        `frames (ms) · land ${stat(acts.land)} | cloud ${stat(acts.cloud)} | climb ${stat(acts.climb)} | words ${stat(acts.words)}`,
        LAST > 1 ? `frames (ms) · fall ${stat(acts.fall)} | evening ${stat(acts.evening)} · its pictures ${diveReady ? 'in' : 'not in'} (${eveSet})` : '',
        LAST > 2 ? `frames (ms) · turn ${stat(acts.turn)}${LAST > 3 ? ` | plane ${stat(acts.plane)} | rest ${stat(acts.rest)} · gain ${G && G.ready ? 'in' : 'not in'}` : ''}${LAST > 4 ? ` | road ${stat(acts.road)} · start ${startReady ? 'in' : 'not in'}` : ''}` : '',
        events.length ? 'events: ' + events.join(' · ') : '',
        `S ${S.toFixed(3)} s · goal ${['hero', 'words', 'evening', 'course', 'gain', 'start'][goal]} · speed ${Sv.toFixed(2)} · night ${nightP.toFixed(2)} · gold ${goldP.toFixed(2)}`,
        `moving ${moving} frames · p50 ${pct(iv, .5).toFixed(1)} · p95 ${pct(iv, .95).toFixed(1)} · worst ${worst.toFixed(0)} ms`,
        `long frames: ${n34} over 34 ms · ${n50} over 50 ms`,
        longs.length ? 'last long: ' + longs.join(' | ') : '',
        jobs.length ? 'sent (ms): ' + jobs.slice(-60).join(' · ') : '',
      ].filter(Boolean).join('\n');
    };
    setInterval(paint, 300);
    return {
      info(s) { info = s; },
      job(name, ms) { jobs.push(`${name} ${ms.toFixed(1)}`); },
      film(i, ms) { sends.push(ms); if (ms > 4) jobs.push(`frame ${i} ${ms.toFixed(1)}`); },
      dec(ms, isPx) { decs.push(ms); px = px || isPx; },
      event(s) { events.push(s); if (events.length > 4) events.shift(); },
      frame(dt, isMoving, job) {
        if (act() === 'rest' && !isMoving) { acts.rest.push(dt); if (acts.rest.length > 600) acts.rest.shift(); return; }   // the photographs swinging to rest
        if (!isMoving) return;
        moving++;
        iv.push(dt); if (iv.length > 240) iv.shift();
        acts[act()].push(dt);
        worst = Math.max(worst, dt);
        if (dt > 34) { n34++; longs.unshift(`${dt.toFixed(0)}@S${S.toFixed(2)}${job ? ' ' + job : ''}`); longs.length = Math.min(longs.length, 4); }
        if (dt > 50) n50++;
      },
    };
  })() : null;

  // ── the loop ──────────────────────────────────────────────────────
  let raf = 0, visible = true, last = 0, tail = 3, lastJob = '', filmSent = '', lastFilm = '', fewer = false;
  const pace = [];
  function tick(now) {
    raf = 0;
    const was = S;
    step(now);
    const job = pump(now);
    const moved = was !== S || S !== St;
    moving = was !== S;
    // the governor: under ~42 frames a second while the film moves, fewer pixels. A frame that sent a picture to the
    // card, a map's strip or one of the flight's frames, says nothing about the drawing, so it is not counted (the
    // flight's were, and on a tablet whose browser is slow to send a picture they took a fifth of the pixels away).
    // A new size of canvas waits for the film to be still: changing it costs the device a long frame.
    if (moved && heroReady && last && !job && !lastJob && !lastFilm) {
      pace.push(now - last);
      if (pace.length === 24) {
        const mid = pace.slice().sort((a, b) => a - b)[12];
        pace.length = 0;
        if (mid > 24 && thrift > .55) { thrift *= .8; fewer = true; if (diag) diag.event(`fewer pixels: ${mid.toFixed(0)} ms @S${S.toFixed(2)}`); }
      }
    } else if (!moved) pace.length = 0;
    if (fewer && !moved) { fewer = false; layout(); }
    if (diag && last) diag.frame(now - last, moved, lastJob || lastFilm);
    lastJob = job;
    last = now;
    filmSent = '';
    if (heroReady) draw(now);
    lastFilm = filmSent;
    if (frozen != null && (queue.length || !earthReady || !nightReady || (LAST > 1 && !diveReady) || (LAST > 3 && S > STOPS[3] && !(G && G.ready)) || (LAST > 4 && S > STOPS[4] && !startReady) || FL.pending.size || (!flightReady && !flightFailed))) tail = 3;   // a held frame runs on a few frames past its last upload
    if (visible && (frozen == null || tail-- > 0)) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };

  // ── wiring ────────────────────────────────────────────────────────
  // the words never wait on the photograph: they arrive as soon as their typeface has
  const fontsIn = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsIn, new Promise((r) => setTimeout(r, 900))]).then(() => { hero.classList.add('is-live'); if (glOK) layout(); });
  // the postcards are laid once their two typefaces are in
  if (cards.length && document.fonts && document.fonts.load) Promise.all([document.fonts.load('780 60px Archivo'), document.fonts.load('500 30px Caveat')]).then(() => { if (glOK && LAST > 1) { layEvening(); wake(); } else handAll(); }, () => {});
  if (!initGL()) { still(); return; }                     // no WebGL: the stylesheet's stills stand
  glOK = true;
  film.classList.add('is-act');
  if (LAST > 4) html.classList.add('is-whole');           // all of the page is in the film: its footer lies on the last stop
  html.classList.remove('is-coming');
  requestAnimationFrame(() => requestAnimationFrame(() => film.classList.add('is-set')));
  if (LAST < 2) stillHand();                              // the card would not build the descent: the postcards stand as stills
  if (LAST > 3) { const b = document.createElement('div'); b.className = 'bar-sky'; b.setAttribute('aria-hidden', 'true'); document.body.appendChild(b); }
  buildCourse();
  if (frozen != null) html.classList.add('is-film-frozen');
  layout();
  // Arriving lower down the page (a reload, the back button), or back from where its last button leads, the film is already
  // at its end, the night fallen.
  const came = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  window.addEventListener('pagehide', () => { if (frozen == null) try { history.replaceState({ ...history.state, atEnd: !held(), road: G && G.still }, ''); } catch (e) {} });
  if (frozen != null) { St = S = frozen; goal = goalAt(frozen); }
  else if (window.scrollY > 4 || (came && came.type === 'back_forward' && history.state && history.state.atEnd)) { goal = LAST; St = S = END; arrivedAt = performance.now() - 2e4; land(); }
  set = W * cfg.zoom * dpr > 1950 ? 'd' : 'm';
  eveSet = eveRect[2] * (EVE.front[2] - EVE.front[0]) * dpr > 1150 ? 'd' : 'm';   // the group's piece is 2048 or 1024 px across
  const skyReady = image(`planes/${set}/sky.jpg`).then(() => { sky.src = `planes/${set}/sky.jpg`; }, () => {});

  // The maps of Europe go up whole only where the frame is wide enough to show them: on a phone the half-size maps
  // already give each pixel of Europe a texel of its own, at a quarter of the memory and of the time to send. Over
  // Cyprus, at the seam, the inset carries the detail.
  const t4k = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
  const big = W * dpr > 1600 && t4k;
  const m = big ? '' : '-m', md = m;
  Promise.all(ORDER.map((k) => load(`planes/${set}/${k}.webp`, true)).concat([load('noise.png', false), skyReady])).then((list) => {
    ORDER.forEach((k, i) => { tex[k] = upload(list[i], 'plane'); });
    tex.noise = upload(list[ORDER.length], 'noise');
    warm();
    heroReady = true;
    if (S > .02) enter = 1; else enterAt = performance.now();   // arriving at the words: no entrance to sit through
    window.__film = { state: () => ({ T, scale, horizonY, Hh, W, quadStart, quadEnd, takeC, zEnd, S, St, goal, held: held(), arrived: arrivedAt != null, nightP, goldP, footP, dpr, thrift, w: canvas.width, h: canvas.height, gl2: isGL2, heroReady, flightReady, flightFailed, frames: FL.got, sent: FL.sent || 0, earthReady, nightReady, diveReady, settled, quad, seamLens, pending: FL.pending.size, busy: !!raf, DV, STOPS, END, eveRect, eveRoom, eveK0, eveMatch, eveReach, eveSet, queue: queue.length, course: LAST > 2 ? { ready: courseReady, words: TG && +TG.FL[1].toFixed(3), frame: crsFrame, slide: turnX, card: cardBox } : null, gain: LAST > 3 ? { ready: !!(G && G.ready), x: S - STOPS[3], clock: gainT } : null, start: LAST > 4 ? { ready: startReady, x: S - STOPS[4] } : null }), gain: () => G };
    // a held film (?film=) can be moved to another point without a reload
    if (frozen != null) window.__film.seek = (x, a) => { frozen = +x; if (a != null) frozenAfter = +a; goal = goalAt(frozen); tail = 3; wake(); };
    if (diag) diag.info(`maps ${big ? 'full' : 'half'} · Cyprus ${inset ? 'inset' : 'none'} · decoded ${bitmaps ? 'off the page\'s thread' : 'as images'}`);
    wake();
    // then the flight's frames, and once they are in, the Earth's maps (needed only at the flight's end), sent to the
    // card as the page allows
    const framesIn = new Promise((res) => { FL.done = res; setTimeout(res, 12000); });
    fetchFlight();
    // as raw strips from a worker where it can (sending one is a copy), else as bitmaps cut here
    // (a picture with an edge comes whole, decoded with its colour already times its alpha)
    const viaBitmaps = (name, src, kind, g) => kind === 'plane' ? load(src, true, true).then((img) => add([{ name, img, kind, group: g }]))
      : kind === 'field' ? fetch(src).then((r) => r.json()).then((o) => add([{ name, kind, group: g, px: islandField(o), y: 0, w: o.box[2], h: o.box[3], rows: o.box[3], last: true }]))
      : load(src, false, true).then((img) => enqueue(name, img, kind, g));
    let mapW = null;
    if (UP === 'pixels' && typeof Worker === 'function') {
      try { mapW = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))); } catch (e) { mapW = null; }
    }
    const asked = {};
    if (mapW) {
      mapW.onmessage = (e) => {
        const m = e.data, a = asked[m.map];
        if (!a) return;
        if (m.failed) { delete asked[m.map]; viaBitmaps(m.map, a.src, a.kind, a.g).then(a.done, a.done); return; }
        add([{ name: m.map, kind: a.kind, group: a.g, px: new Uint8Array(m.px), y: m.y, w: m.w, h: m.h, rows: m.rows, last: m.last }]);
        if (m.last) { delete asked[m.map]; a.done(); }
        wake();
      };
      // if the worker dies, what it still owed comes as bitmaps
      mapW.onerror = () => { mapW = null; for (const [n, a] of Object.entries(asked)) { delete asked[n]; viaBitmaps(n, a.src, a.kind, a.g).then(a.done, a.done); } };
    }
    // how: 'premul' for a picture with an edge, 'lum' for a map of one channel (see the worker)
    const group = (name, src, kind, g, how) => {
      left[g]++;
      if (!mapW) return viaBitmaps(name, src, kind, g);
      return new Promise((done) => {
        asked[name] = { src, kind, g, done };
        const url = new URL(src, location.href).href;
        mapW.postMessage(kind === 'field' ? { field: name, src: url } : { map: name, src: url, how });
      });
    };
    return framesIn.then(() => Promise.all([
      group('uGDay', 'earth/g-day.webp', 'map', 'earth'),
      group('uEDay', `earth/eu-day${md}.webp`, 'tile', 'earth'),
      inset ? group('uCyDay', 'earth/cy-day.webp', 'tile', 'earth') : null,
      group('uCloud', 'earth/g-cloud.webp', 'map', 'earth'),
      group('uGNight', 'earth/g-night.webp', 'map', 'night'),
      group('uENight', `earth/eu-night${m}.webp`, 'tile', 'night'),
      group('uArrive', 'earth/arrive.webp', 'exact', 'night'),
      // last, what the descent needs: the lights of Iberia's west, and the evening's two pieces
      prog.dive ? group('uIsleT', 'evening/isle-geo.webp', 'tile', 'dive') : null,
      prog.dive ? group('eveDist', 'evening/isle.json', 'field', 'dive') : null,
      prog.dive ? group('eveRoom', 'evening/room.webp', 'tile', 'dive') : null,
      prog.dive ? group('eveRoomB', 'evening/room-blur.webp', 'tile', 'dive') : null,
      prog.dive ? group('eveRoomH', 'evening/room-bokeh.webp', 'tile', 'dive') : null,
      prog.dive ? group('eveFront', `evening/front-${eveSet}.webp`, 'plane', 'dive', 'premul') : null,
    ])).then(() => { loadCourse(); wake(); });
  }).catch((err) => { console.error('film:', err); film.classList.remove('is-act'); html.classList.remove('is-whole'); film.classList.add('is-still'); });

  // ── the one scroll's listeners ───────────────────────────────────
  // While the film holds the page (at every stop but the last, and all through what plays between them) a scroll of
  // any kind is caught and is one step: on to the next stop, or back one. One turned the other way, even inside the
  // momentum of the last, turns the film round where it is. A step is taken once: the rest of the same scroll, and
  // whatever of its momentum is still arriving when the film gets there, is not another. On a wheel a new scroll is
  // one that starts after a pause, or one notch of a mouse's wheel (a single large step), or a hand that keeps
  // pushing well after the film has arrived (40 px more); on a finger it is the finger put down again. At the last
  // stop the page scrolls as usual, and at its very top a scroll up is caught: a turn of the wheel that starts there
  // plays the film back at once; one that carried the page up from further down only if it pushes on for 0.3 of a
  // window more (a fling, which on any page would carry on to the top; a gentle scroll stops at the top), and a second
  // turn inside its momentum adds to it. A finger pulled down there, or a key, plays it back too. The catching
  // listeners are armed only while they can matter, so the page's own scrolling never waits on them.
  const zoomed = () => window.visualViewport && window.visualViewport.scale > 1.01;   // pinched in: a scroll pans
  let wheelSum = 0, wheelAt = 0, wheelTop = false, wheelFresh = true, wheelLow = 1e9, touchY = null, touchTop = false, touchDir = 0, armed = false;
  function onWheel(ev) {
    if (ev.ctrlKey || zoomed()) return;                    // ctrl and a wheel is the browser's zoom
    const now = performance.now();
    if (now - wheelAt > 180) { wheelSum = 0; wheelTop = window.scrollY <= 0; wheelFresh = there(); wheelLow = 1e9; }   // a new turn of the wheel
    wheelAt = now;
    const dy = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * Hh : ev.deltaY;
    if (dy * wheelSum < 0) { wheelSum = 0; wheelFresh = true; }   // turned the other way: that is the intent now
    if (held()) {
      if (ev.cancelable) ev.preventDefault();
      const dir = dy > 0 ? 1 : -1;
      if (!there()) {
        // on its way: more of the same is nothing, the other way turns it round
        if (dir !== Math.sign(STOPS[goal] - S)) { wheelSum += dy; if (Math.abs(wheelSum) > 6) { nudge(dir); wheelSum = 0; wheelFresh = false; } }
        else { wheelSum = 0; wheelLow = Math.min(wheelLow, Math.abs(dy)); }
        return;
      }
      // Arrived. A trackpad's momentum only ever dies away, so what is still arriving of the last scroll is not a new
      // one; a hand that pushes again makes the steps grow (2.5 times the smallest since it arrived). A scroll begun
      // here, or a notch of a wheel, is one at once.
      const a = Math.abs(dy);
      if (!wheelFresh && a >= Math.max(6, 2.5 * wheelLow)) wheelFresh = true;
      wheelLow = Math.min(wheelLow, a);
      wheelSum += dy;
      if (wheelFresh || a >= 48 ? Math.abs(wheelSum) > 6 : false) { nudge(dir); wheelSum = 0; wheelFresh = false; wheelLow = 1e9; }
    } else if (window.scrollY <= 0 && dy < 0) {
      if (ev.cancelable) ev.preventDefault();
      wheelSum += dy;
      if (wheelSum < (wheelTop ? -24 : -.3 * Hh)) { nudge(-1); wheelSum = 0; wheelFresh = false; }
    }
  }
  function onTouchStart(ev) {
    touchY = ev.touches.length === 1 ? ev.touches[0].clientY : null;
    touchTop = window.scrollY <= 0;
    touchDir = 0;
  }
  function onTouchMove(ev) {
    if (touchY == null || ev.touches.length !== 1 || zoomed()) return;
    const y = ev.touches[0].clientY, dy = touchY - y;     // up the screen: the page would scroll down
    if (held()) {
      if (ev.cancelable) ev.preventDefault();
      // one finger down is one step; brought back the other way it is a step back
      const dir = dy > 14 ? 1 : dy < -14 ? -1 : 0;
      if (dir && dir !== touchDir) { nudge(dir); touchDir = dir; touchY = y; }
    } else if (touchTop && window.scrollY <= 0 && dy < 0) {
      if (ev.cancelable) ev.preventDefault();             // no rubber band and no pull to refresh: the film goes back
      if (dy < -14 && touchDir !== -1) { nudge(-1); touchDir = -1; touchY = y; }
    }
  }
  function onKey(ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const el = ev.target;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (ev.shiftKey && ev.key.startsWith('Arrow')) return;   // a selection being stretched, not a scroll
    const down = ['ArrowDown', 'PageDown', 'End'].includes(ev.key) || (ev.key === ' ' && !ev.shiftKey);
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(ev.key) || (ev.key === ' ' && ev.shiftKey);
    if (held()) { if (down || up) { ev.preventDefault(); if (!ev.repeat || there()) nudge(down ? 1 : -1); } }
    else if (up && window.scrollY <= 0) { ev.preventDefault(); nudge(-1); }
  }
  function arm() {
    const want = frozen == null && (held() || window.scrollY <= 0);
    if (want === armed) return;
    armed = want;
    // a gesture already under way when the listeners arm (momentum arriving at the top) is not one of theirs
    touchY = null; touchTop = false; wheelTop = false; wheelAt = performance.now(); wheelSum = 0; wheelFresh = false;
    const f = want ? 'addEventListener' : 'removeEventListener';
    window[f]('wheel', onWheel, { passive: false });
    window[f]('touchstart', onTouchStart, { passive: true });
    window[f]('touchmove', onTouchMove, { passive: false });
  }
  window.addEventListener('keydown', onKey);
  // the page cannot be scrolled while the film holds it, but a scrollbar can still be dragged: that is a scroll down too
  window.addEventListener('scroll', () => {
    if (held() && window.scrollY > 0) { window.scrollTo(0, 0); nudge(1); }
    arm();
    wake();
  }, { passive: true });
  arm();
  if (fine) window.addEventListener('pointermove', (ev) => {
    mxT = clamp(ev.clientX / window.innerWidth * 2 - 1, -1, 1);
    myT = clamp(ev.clientY / window.innerHeight * 2 - 1, -1, 1);
    wake();
  }, { passive: true });
  new ResizeObserver(() => { layout(); wake(); }).observe(stage);
  mqDesk.addEventListener('change', () => { layout(); wake(); });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); heroReady = earthReady = nightReady = flightReady = false; tex = {}; queue.length = 0; FL.slot = []; FL.at = [-1, -1]; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
})();
