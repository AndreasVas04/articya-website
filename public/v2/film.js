/* ArtiCYa v2 — the film. The hero, "What we do" and the two postcards share one frame and one WebGL canvas; "What you gain"
 * and the road follow in the same frame on a canvas of their own (gain.js, start.js).
 *
 * One scroll is one stop: short of the last the page does not scroll, and a scroll of any kind plays the film on to the next
 * stop by itself, in a little over a second (PACE), nothing in it hurried: every movement starts from rest and takes all the
 * time there is. The next section's words are there to be read after half way or two thirds of it, while what is
 * round them still comes to rest: nobody waits for a scene to end. A scroll while it plays is taken at once, on or back: the
 * film only goes faster. And it waits for nothing: what a transition needs is on the card before it is asked for, in a small
 * version first if the line is slow, and is replaced by the full one where it stands.
 *
 *  1. The take-off (T). The title sets behind the mountains like the sun, the land falls away, and over a sea of cloud the
 *     sky goes from day to night from the top down; the horizon we stood at bends into the Earth's. The words of "What we
 *     do" come in the dark over it. Behind them, on its own clock: Cyprus turns gold, routes leave it low over the ground,
 *     and the gold spreads from each landing through Europe's own lights.
 *  2. The match cut (DV). The world goes dark round Cyprus and the view comes down onto it, gold from the first frame; it
 *     turns to copper and is the island printed on the flag on the evening's table. The photograph opens in the island's
 *     shape while the camera pulls back from it, and it is the photograph on a postcard, written on already.
 *  3. The turn (SL). The gold plane leaves its stamp, comes round and back across the postcard, and turns it over to the next.
 *  4. The paper plane, 5. the road: gain.js and start.js.
 *
 * What moves is pictures: the Earth, its lights and the postcards are maps and photographs on the card, and at rest nothing
 * is drawn at all (the words, the postcards and their photographs are the page's own there). The maps are NASA's
 * (tools/earth.py), the moment each country turns Natural Earth's shapes (tools/countries.py). The routes carry no names
 * and stand for no list: they say "across Europe", which is what the organisation can vouch for.
 *
 * ?film=S holds the film S seconds from the page's start, &after=3 how long the last stop's own clock has run (20 by
 * default); __film.seek(S, after) moves a held film without a reload, __film.state() says where all is. ?svh=694 lays it as
 * under a phone's bars that leave the window 694 px; ?dpr=3 draws at a phone's full density; ?gl lets a browser without a
 * graphics card play it (else the sections stand as stills); ?debug=film shows what the device itself measures.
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
  const course = film.querySelector('[data-course]');
  const gained = film.querySelector('[data-gain]');         // "What you gain"
  const started = film.querySelector('[data-start]');       // "Your adventure starts here."
  // the programmes' two postcards: the evening's (Youth Exchanges) and Training Courses'
  const eveCard = evening.querySelector('.card'), crsCard = course.querySelector('.card'), cards = [eveCard, crsCard];
  const sky = film.querySelector('.hero__sky');
  const titleEl = hero.querySelector('.hero__title');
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
      const x0 = (r.left - lr.left) * k, x1 = (r.right - lr.left) * k, y = (r.bottom - lr.top - .068 * r.height) * k, m = (x0 + x1) / 2;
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
    if (document.fonts && document.fonts.load) Promise.all(['500 30px Caveat', '500 30px "Caveat Lines"'].map((f) => document.fonts.load(f))).then(handAll, () => {});
    if (typeof ResizeObserver === 'function') { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(handAll, 120); }).observe(cards[0]); }
  };

  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10), (min-width: 560px) and (min-aspect-ratio: 9/10) and (max-height: 680px)');
  const mqLow = matchMedia('(max-height: 480px) and (min-width: 560px) and (min-aspect-ratio: 3/2)');   // a phone on its side
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const query = new URLSearchParams(location.search);
  let frozen = query.has('film') ? +query.get('film') : null;
  let frozenAfter = query.has('after') ? +query.get('after') : 20;
  const DPR = query.has('dpr') ? clampDpr(+query.get('dpr')) : 2;
  function clampDpr(x) { return x >= .25 && x <= 4 ? x : 2; }
  const soft = query.has('gl') || query.has('dpr') || frozen != null;   // tests run on machines with no card

  // Under reduced motion there is no film, nor where nothing could play it smoothly: the stylesheet lays the sections out as
  // stills.
  const still = () => { film.classList.add('is-still'); html.classList.remove('is-coming'); stillHand(); };
  if (reduce) { still(); return; }

  const DEG = Math.PI / 180;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const mix = (a, b, t) => a + (b - a) * t;
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const eio3 = (x) => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3.2);
  // The camera's own way between two places: from rest (as u^p), quickest a third to half way there, and a soft landing (as the
  // q-th power of what is left). The harder both are, the more of the way goes by in the middle of it, and the more hurried it looks
  const go_ = (x, a, b, p = 1.7, q = 3.4) => 1 - Math.pow(1 - Math.pow(span(x, a, b), p), q);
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

  // ── when, in the film's own seconds from the moment each transition starts (PACE: what one takes of ours) ───────
  const T = {
    title: [0, .46],          // the title sets
    land: [0, .51],           // the land swells and falls away under the camera
    dark: [.03, .48],         // the sky goes from day to night, from the top down
    rise: [0, .95],           // the climb: the horizon up from the photograph's to its place under the words, and bending
    thin: [.18, .58],         // the sea of cloud parts, its thinnest first, over the lights
    words: .42,               // the words come in
    routes: [.75, .92],       // the routes can show (on: before the first has left; back: they go out with the words)
    end: .95,
  };
  const DV = {
    routes: [0, .07],         // the routes still in the air go out, before the ring has closed over where they land
    dive: [0, .42],           // down onto Cyprus, the island where the flag's will be
    dark: [0, .24],           // the rest of the world goes out, in a ring closing in on the island
    copper: [.17, .33],       // the island's gold turns to the flag's copper
    swap: [.30, .36],         // and is the flag's
    open: [.35, .57],         // the photograph opens in the island's shape
    pull: [.40, .95],         // the camera pulls back from the flag, to the postcard
    ground: [.46, .74],       // the page's green comes in round it
    end: .95,
  };
  const SL = {
    turn: [.02, .80],         // the postcard turns over, in one sweep
    mid: .352,                // it is edge on, and the plane is over its middle (where the sweep is half way: go_ below)
    fly: .64,                 // the plane is out at the left
    end: .80,                 // the next lies at rest
  };
  const GN = { end: .98, day: .39 };                        // gain.js has the rest; day: the sky is up as far as the window's top
  const ST = { end: .95 };                                  // start.js has the rest
  // How many seconds a second of the film takes, transition by transition: all the times here are the film's own.
  // (?pace=1.3 plays all of it so much slower than it is meant, ?pace=.8 quicker: to compare on a device.)
  const PACE = [1.3, 1.32, 1.3, 1.48, 1.36].map((k) => k * clamp(+query.get('pace') || 1, .3, 5));
  const BACK = 1.15;                                        // a scroll up plays it back this many times as fast
  // at "What we do", on its own clock, in seconds from the words' arrival: the gold leaves Cyprus and fills Europe
  const GOLD = [.15, 4.4], DUSK = 1.6;
  const TITLE_SET = .52;                                    // how far the title sets, in window heights
  const TAKE_C = .28;                                       // the point the land swells from: in the sky over the middle, this far down the window

  // ── what the pictures are ─────────────────────────────────────────
  // The hero's photograph (IMG_4585) in five planes whose pixels are the photograph's own. solid: the row from which each is
  // opaque across its whole width, down to its last row: whatever it covers there is never drawn.
  const META = {
    W: 2880, H: 3840,
    planes: { far: [1299, 1760], ranges: [1376, 1760], valley: [1472, 2287], near: [1586, 3474], fern: [2998, 3840] },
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
  // The clouds (tools/clouds.py): their width to their height, and the row their horizon or their crests stand at.
  const CLOUD = { sea: { ar: 3.5229, top: .115 } };
  // Youth Exchanges' photograph (AboutImage1) and Training Courses' (AboutImage2), whole. crop: the first row a phone's
  // postcard shows of the second (the evening's is its lower part, as much as its place holds).
  const EVE = { W: 3024, H: 4032 }, MORN = { ar: 4 / 3, top: .25 };
  // the island on the Earth and on the flag (tools/island.py): how the ground (km east and south of `origin`) lies on the
  // photograph (its pixels): scale, the north-south squash, the turn, where `origin` is
  const ISLE = {
    origin: [35.10, 33.35], pxPerKm: 4.37748, squash: .90936, turn: -.005848, at: [1545.11, 3525.36],
    copper: [122 / 255, 64 / 255, 14 / 255],                // the flag's copper as the photograph has it
    // the flag's island (evening/isle.json: its coast to an eighth of a px), worked out in a worker into how far every px of
    // `field` (its box in the photograph's px) is from that coast, as far as `band` px either side; and its deepest point,
    // with `depth` px of island all round it: the cloth opens in the island's own shape, grown about it
    field: [1059, 3203, 1034, 613], band: 48, deep: [1492.5, 3555.5], depth: 140.2,
  };
  const GOLDEN = [.957, .690, .290];

  // ── the Earth ─────────────────────────────────────────────────────
  const HOME = [35.13, 33.43];                              // Cyprus
  const PLACES = [                                          // where the routes land: across Europe, unnamed
    [38.7223, -9.1393], [40.4168, -3.7038], [41.9028, 12.4964], [37.9838, 23.7275], [52.52, 13.405],
    [52.2297, 21.0122], [44.4268, 26.1025], [42.6977, 23.3219], [47.4979, 19.0402], [50.0755, 14.4378],
    [48.1486, 17.1077], [46.0569, 14.5058], [45.815, 15.9819], [48.2082, 16.3738], [52.3676, 4.9041],
    [50.8503, 4.3517], [48.8566, 2.3522], [54.6872, 25.2797], [56.9496, 24.1052], [59.437, 24.7536],
  ];
  const DUR = .30, SPREAD = .12;                            // the routes' timing, shared with tools/countries.py, which bakes the moment each country turns gold
  const REGION = [-30, 60, 20, 75];                         // the Europe tile: lon0, lon1, lat0, lat1
  const LANDS = [-60, 120, -30, 90];                        // the soft map of the land by night, the same way
  const FOCAL = 1 / Math.tan(20 * DEG);                     // a 40° lens, measured top to bottom
  const SUN_LAT = 8, SUN = [-24, -118, -128];               // the longitude the sun stands over: as we leave, as the words come, and once it is night

  const home = geo(HOME[0], HOME[1]);
  const places = PLACES.map(([la, lo]) => { const v = geo(la, lo); return { v, w: Math.acos(clamp(dot(v, home), -1, 1)) }; })
    .sort((a, b) => a.w - b.w);                             // the nearest lands first: the fan opens outward
  const N = places.length;
  const START = places.map((_, i) => (i / (N - 1)) * (1 - DUR - SPREAD));

  // ── geometry ──────────────────────────────────────────────────────
  let W = 0, Hh = 0, dpr = 1, desk = false, cfg = CFG.mob, scale = 1, ox = 0, oy = 0;
  let navBottom = 0, navInk = 0, settled = null, takeC = [0, 0], zEnd = 2, horizonY = 0;
  function layout() {
    W = stage.clientWidth;
    Hh = stage.clientHeight;
    desk = mqDesk.matches;
    cfg = desk ? CFG.desk : CFG.mob;
    const ridge = parseFloat(getComputedStyle(film).getPropertyValue('--ridge')) || .66;
    // the photograph at rest: its horizon on the ridge line, deep enough that the land reaches the window's foot
    const reach = ((1 - ridge) * Hh + 2) / (META.H - META.sky.horizon);
    scale = Math.max((W * cfg.zoom) / META.W, reach);       // css px per photograph px
    ox = -(META.W * scale - W) * cfg.focus;
    oy = ridge * Hh - META.sky.horizon * scale;
    horizonY = ridge * Hh;
    // the land swells about a point in the sky over the middle of the window, as a camera flying forward and up sees it, far
    // enough for the top of its highest plane to be under the window's foot as it ends
    takeC = [W / 2, TAKE_C * Hh];
    zEnd = Math.max(1.2, (Hh + 24 - takeC[1]) / Math.max(1, oy + META.planes.far[0] * scale - takeC[1]));

    // the sky shares the land's scale whenever that covers the frame, so sky and land register exactly
    const need = Math.max(W / META.W, (ridge * Hh * 1.02) / META.sky.horizon);
    const sScale = Math.max(scale, need);
    sky.style.width = META.W * sScale + 'px';
    sky.style.height = META.sky.h * sScale + 'px';
    sky.style.transform = `translate(${(sScale === scale ? ox : (W - META.W * sScale) / 2).toFixed(2)}px, ${(ridge * Hh - META.sky.horizon * sScale).toFixed(1)}px)`;

    // two device pixels to the css pixel at most, phones included, and no more of them in all than a tablet's card fills
    // several times over in a frame
    const cap = fine ? 5.2e6 : 3.4e6;
    dpr = Math.min(window.devicePixelRatio || 1, DPR, Math.sqrt(cap / Math.max(1, W * Hh)));
    if (query.has('dpr')) dpr = DPR;
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(Hh * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    navBottom = navEl ? navEl.offsetHeight : 0;
    // the foot of the logo, the lowest thing on the bar (the bar's own box runs on under it)
    const brandEl = navEl && navEl.querySelector('.nav__brand');
    navInk = brandEl ? brandEl.offsetTop + brandEl.offsetHeight : navBottom - 16;
    settle();
    if (handsIn || cardsLaid) layCards();
    layGain();
    drawn = '';
  }

  // ── the postcards' place on the window ────────────────────────────
  // Both postcards lie where the other does, at the same size. On a desktop the photograph whole at the left, as tall
  // as the window under the bar leaves room for (612 px at most), the title and the words at its right; on a phone as
  // wide as the window, the title and the stamp over the photograph and the words under it, all of it on one screen
  // (the window's foot is where a phone's bars leave it at their largest: 100svh; on iOS 26 the stage reaches under
  // them). The hand is as large as lets every word of both stand on their postcards.
  let cardBox = [0, 0, 300, 400], cardFrame = [0, 0, 300, 400], cardK = 1;       // on the window; the photograph's place on it; its size, 1 at 640 px tall
  let eveRect = [0, 0, 300, 400], eveK0 = [0, 0, 300, 400], eveReach = 1, match = null, stampAt = [0, 0, 44, 52];
  const svhProbe = document.createElement('div');
  svhProbe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  stage.appendChild(svhProbe);
  // how much of the stage a phone's bars leave at their largest
  const svhFoot = () => { const sv = query.has('svh') ? +query.get('svh') : svhProbe.offsetHeight; return sv > 0 ? Math.min(Hh, sv) : Hh; };
  const px = (el, x, y, w, h) => { el.style.left = x + 'px'; el.style.top = y + 'px'; if (w != null) el.style.width = w + 'px'; if (h != null) el.style.height = h + 'px'; };
  const eveStamp = eveCard.querySelector('.card__stamp');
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
  // each postcard's photograph, in its place on it: a picture of the page's own
  const prints = cards.map((c) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.className = 'card__photo'; return im; });
  let handsIn = false, cardsLaid = false;
  function layCards() {
    if (LAST < 2) return;
    cardsLaid = true;
    const foot = svhFoot(), nav = navBottom || (desk ? 104 : 76), gut = clamp(.039 * W, 20, 56);
    const titles = cards.map((c) => c.querySelector('.card__title')), notes = cards.map((c) => c.querySelector('.card__notes'));
    let C, Fr, stamp, k = 1;
    // `close`, on a desktop: the title on one line and the words' column all that the photograph leaves of the window. So in a
    // low window (a phone on its side), and in any where the words do not all stand on the postcard the other way.
    for (let close = desk && mqLow.matches; ; close = true) {
      film.classList.toggle('is-close', close);
      const two = desk && !close;                           // the title on two lines
      let at, sizes, most = 0;
      if (desk) {
        // the photograph 3:4, as tall as the window leaves, the postcard up to 780 px tall; all that is on it (its
        // border, its gaps, the words' column, the type, the stamp) in proportion, a postcard 640 px tall or less
        // being 1 (k). The words' column 0.32 of the window, 340..420 px at 1; a narrow window takes from the column
        // first, down to 300, then from the photograph.
        const H0 = Math.min(foot - nav - (close ? 16 : 34), 780), room = W - 2 * gut;
        k = close ? 1 : Math.max(1, H0 / 640);
        const m = close ? 10 : Math.round(14 * k), g = close ? 20 : Math.round(36 * k);
        let phW = Math.floor((H0 - 2 * m) * .75), tw = close ? clamp(room - m - phW - 2 * g, 340, 560) : Math.round(k * clamp(Math.round(W * .32), 340, 420));
        const across = () => m + phW + g + tw + g;
        if (across() > room && !close) tw = Math.max(300, tw - (across() - room));
        if (across() > room) phW = Math.max(close ? 150 : 240, phW - (across() - room));
        const phH = Math.round(phW * 4 / 3), cw = across(), ch = phH + 2 * m, sw = close ? 30 : Math.round(44 * k);
        C = [Math.round((W - cw) / 2), 0, cw, ch];
        Fr = [m, m, phW, phH];
        at = { x: m + phW + g, w: tw, top: close ? 13 : Math.round(34 * k), foot: ch - (close ? 9 : Math.round(30 * k)) };
        stamp = [cw - g - sw, at.top, sw, close ? 35.5 : Math.round(52 * k)];
        sizes = (close ? [[34, 27], [31, 25.5], [28, 24], [25, 22], [23.5, 20.5], [22, 19.5], [20.5, 18.5], [19.5, 17.5], [18.5, 16.5], [17, 16]] : [[34, 26], [32, 24.5], [30, 23], [28, 21.5], [26, 20]]).map(([a, b]) => [+(a * k).toFixed(2), +(b * k).toFixed(2)]);
        most = close ? H0 - 9 : 0;                          // (as tall as the window lets it be, if the words need more than its photograph)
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
      cards.forEach((c) => c.style.setProperty('--k', k.toFixed(4)));
      // the title, written by the same hand, as large as lets the longest line of either fit its place: on a desktop
      // two lines over the words (80 px at most, at 1), on a phone one beside the stamp (42)
      titles.forEach((t) => { t.style.fontSize = '100px'; t.style.width = ''; });
      const long = Math.max(...titles.map((t) => two ? Math.max(...[...t.children].map(inkW)) : inkW(t)));
      const TF = Math.min(two ? 80 * k : close ? clamp(.15 * C[3], 40, 64) : 42, (two ? at.w : close ? at.w - stamp[2] - 14 : at.row[2]) * 100 / long);
      let inkFoot = 0;
      const setTitles = (size) => {
        titles.forEach((t) => { t.style.fontSize = size.toFixed(2) + 'px'; });
        const lh = parseFloat(getComputedStyle(titles[0]).lineHeight) || size;
        // the letters of both titles together: of their first lines, and of their last
        const firsts = titles.map((t) => inkIn(two ? t.children[0] : t, lh)), lasts = titles.map((t) => inkIn(two ? t.children[t.children.length - 1] : t, lh));
        const inkTop = Math.min(...firsts.map((b) => b.top));
        inkFoot = Math.max(...lasts.map((b) => b.bottom)) + (two ? lh * (titles[0].children.length - 1) : 0);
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
      const top = () => two ? Math.round(at.top + Math.max(titles[0].offsetHeight, inkFoot) + 18 * k) : close ? Math.round(Math.max(at.top + inkFoot + 6, stamp[1] + stamp[3] + 9)) : at.top;
      notes.forEach((n) => px(n, at.x, 0, at.w));
      const hands = () => {
        for (const [L, T2] of sizes) {
          cards.forEach((c) => { c.style.setProperty('--lead', L + 'px'); c.style.setProperty('--term', T2 + 'px'); });
          for (const f of desk ? [1, .94, .88, .82] : [1]) {
            setTitles(TF * f);
            if (notes.every((n) => n.offsetHeight <= at.foot - top())) return true;
          }
        }
        return false;
      };
      let fits = hands();
      if (!fits && two) continue;
      if (!fits && most > at.foot) { at.foot = most; fits = hands(); C[3] = Math.max(C[3], Math.min(most, top() + Math.max(...notes.map((n) => n.offsetHeight))) + 9); }
      if (desk) C[1] = Math.round(nav + Math.max(0, (foot - nav - (close ? 12 : 34) - C[3]) / 2));
      // a phone too short even for the smallest hand: the photograph gives up what the words still need, and no more
      if (!fits && !desk) {
        const over = Math.max(...notes.map((n) => n.offsetHeight - (at.foot - top())));
        const phH = Math.max(Math.round(.7 * Fr[3]), Fr[3] - Math.ceil(over)), phW = Math.round(phH * 1.2);
        Fr = [Math.round((C[2] - phW) / 2), Fr[1], phW, phH];
        at.top = Fr[1] + phH + 12;
      }
      notes.forEach((n) => { n.style.top = top() + 'px'; });
      break;
    }
    cardBox = C; cardK = k;
    cards.forEach((c) => { px(c, C[0], C[1], C[2], C[3]); px(c.querySelector('.card__frame'), Fr[0], Fr[1], Fr[2], Fr[3]); hand(c.querySelector('.card__lead')); });
    px(eveStamp, stamp[0], stamp[1], stamp[2], stamp[3]);
    cardFrame = Fr; stampAt = stamp;
    // the photographs in their places: as wide as those. Of the evening's its rows down to its own foot, so the flag hanging
    // down the table is whole (on a phone what is over the heads goes); of the morning's, on a phone, the top of the sky goes.
    const [, , fw, fh] = Fr, ph = fw * MORN.ar, y0 = Math.max(0, 1 - fh / ph);
    px(prints[0], 0, -y0 * ph, fw, ph);
    px(prints[1], 0, desk ? fh - ph : -MORN.top * ph, fw, ph);
    eveRect = [C[0] + Fr[0], C[1] + Fr[1] - y0 * ph, fw, ph];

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
    match = { alt: D - 1, phi: nu - Math.atan(ya / FOCAL), ya, xs, head: ISLE.turn / DEG };
    layTurn();
    if (handsIn) bakeSoon();
  }

  // ── a postcard as a picture ───────────────────────────────────────
  // What moves is a picture of the postcard, painted from the page's own elements: its paper, its photograph, and every word
  // where the page has it, in the same hand, on the page's own baselines and in its own shaping, so the two change places
  // within a pixel. The stamp is empty: the plane in it is the film's own, for it leaves. gain.js folds the same pictures.
  let stampAs = null;
  function stampPic() {
    const url = /url\("(.+)"\)/.exec(getComputedStyle(eveStamp).backgroundImage);
    if (!url) return Promise.resolve();
    const im = new Image();
    // (a picture with no size of its own is not drawn by every browser)
    im.src = url[1].replace(/\\"/g, '"').replace(/viewBox='0 0 44 52'|viewBox=%270 0 44 52%27/, "$& width='176' height='208'");
    return im.decode().then(() => { stampAs = im; }, () => {});
  }
  function paint(card, photo, k) {
    const [, , w, h] = cardBox, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    g.scale(cv.width / w, cv.height / h);
    g.imageSmoothingQuality = 'high'; g.textRendering = 'optimizeLegibility'; g.textBaseline = 'alphabetic';
    g.fillStyle = getComputedStyle(card.querySelector('.card__paper')).backgroundColor; g.fillRect(0, 0, w, h);
    const o = card.getBoundingClientRect();
    if (photo) {
      const f = card.querySelector('.card__frame'), r = f.getBoundingClientRect(), im = photo, q = prints[card === crsCard ? 1 : 0].getBoundingClientRect();
      g.save(); g.beginPath();
      if (g.roundRect) g.roundRect(r.left - o.left, r.top - o.top, r.width, r.height, 2); else g.rect(r.left - o.left, r.top - o.top, r.width, r.height);
      g.clip(); g.drawImage(im, q.left - o.left, q.top - o.top, q.width, q.height);
      g.restore();
    }
    // Each block of words is measured held straight and drawn in its own lean, line by line as the page broke them and each
    // line whole: the hand has several shapes of a letter, and which one it takes hangs on what stands before it, over a
    // space too (a canvas minds that only when it is asked for legibility). The browser puts a line on a whole px, counted
    // from the block's corner where the block leans, and the corner itself on a whole px.
    for (const el of card.querySelectorAll('.card__title, .card__lead, .card__terms > span')) {
      const cs = getComputedStyle(el), m = /^matrix\((.+)\)$/.exec(cs.transform), [ox2, oy2] = cs.transformOrigin.split(' ').map(parseFloat), keep = el.style.transform;
      el.style.transform = 'none';
      const r = el.getBoundingClientRect(), left = m ? Math.round(r.left) : r.left, top = m ? Math.round(r.top) : r.top, x0 = left - o.left, y0 = top - o.top;
      g.save();
      if (m) { g.translate(x0 + ox2, y0 + oy2); g.transform(...m[1].split(',').map(Number)); g.translate(-x0 - ox2, -y0 - oy2); }
      g.fillStyle = cs.color; g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(), lines = [];
      for (let node = walk.nextNode(); node; node = walk.nextNode()) for (const word of node.data.matchAll(/[^\s-]+-?/g)) {
        const from = word.index, to = from + word[0].length, l = lines[lines.length - 1];
        range.setStart(node, from); range.setEnd(node, to);
        const b = range.getClientRects()[0];
        if (!b) continue;
        if (l && l.node === node && Math.abs(l.top - b.top) < 1) l.to = to; else lines.push({ node, from, to, left: b.left, top: b.top });
      }
      const up = lines.length ? footOf(lines[0].node, lines[0].top) : 0;
      for (const l of lines) g.fillText(l.node.data.slice(l.from, l.to).replace(/\s+/g, ' '), x0 + l.left - r.left, y0 + up + (m ? Math.round(l.top - r.top) : Math.round(l.top) - r.top));
      // the strokes under the figures, the dash of the pen before a term
      const line = el.querySelector('.card__hand path');
      if (line) { g.save(); g.translate(x0, y0); g.strokeStyle = line.getAttribute('stroke'); g.globalAlpha = +line.getAttribute('stroke-opacity'); g.lineWidth = +line.getAttribute('stroke-width'); g.lineCap = 'round'; g.stroke(new Path2D(line.getAttribute('d'))); g.restore(); }
      if (el.parentNode.classList.contains('card__terms')) {
        const ds = getComputedStyle(el, '::before'), dw = parseFloat(ds.width), dh = parseFloat(ds.height), q = Math.min(dw / 22, dh / 12);
        g.save(); g.translate(x0 + (dw - 22 * q) / 2, y0 + parseFloat(ds.top) + (dh - 12 * q) / 2); g.scale(q, q); g.strokeStyle = cs.color; g.lineWidth = 2.2; g.lineCap = 'round'; g.stroke(new Path2D('M1.5 7Q9 4.2 20.5 5.6')); g.restore();
      }
      g.restore();
      el.style.transform = keep;
    }
    if (card === eveCard && stampAs) { const q = cv.width / w; g.shadowColor = 'rgba(15, 33, 27, .22)'; g.shadowOffsetY = q; g.shadowBlur = 3 * q; g.drawImage(stampAs, ...stampAt); }
    return cv;
  }
  // How far under its top a line has its foot, asked of the browser: a mark of no size, put in the line for a moment,
  // stands on it.
  function footOf(node, top) {
    const i = document.createElement('i');
    i.style.cssText = 'display: inline-block; width: 0; height: 0;';
    node.parentNode.insertBefore(i, node);
    const y = i.getBoundingClientRect().bottom - top;
    i.remove();
    return y;
  }

  // ── the turn's plane, in this window ──────────────────────────────
  // Out of its stamp the way it points, round at the right and back near, across the postcard's middle and out at the left.
  // way(t): where it is t seconds in, and which way it heads (degrees).
  const PLANE = 'M12 0C12-.8 11.4-1.3 10.2-1.3L2.8-1.3-4.6-10.8-6.6-10.8-2.2-1.3-8-1.2-10.4-4.7-12.1-4.7-11-.9-13-.45-13 .45-11 .9-12.1 4.7-10.4 4.7-8 1.2-2.2 1.3-6.6 10.8-4.6 10.8 2.8 1.3 10.2 1.3C11.4 1.3 12 .8 12 0Z';   // nose at +x, 25 units long, 21.6 across (the stamp's, drawn for this page)
  let turnWay = null;
  function layTurn() {
    const k = desk ? cardK : 1, p0 = [cardBox[0] + stampAt[0] + stampAt[2] / 2, cardBox[1] + stampAt[1] + stampAt[3] / 2], yS = Hh * (desk ? .5 : .46), r = desk ? Math.min(300 * k, W - p0[0] + 60) : 150;
    const P = [], bez = (a, b, c, d, n) => { for (let i = P.length ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([0, 1].map((j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j])); } };
    const back = [p0[0] - .10 * W, yS];
    bez(p0, [p0[0] + .80 * r, p0[1] - .625 * r], [p0[0] + 1.05 * r, yS], back, 120);
    bez(back, [back[0] - .2 * W, yS], [.2 * W, yS - .01 * Hh], [-.45 * W, yS - .05 * Hh], 120);
    const S_ = [0]; let mid = 0;
    for (let i = 1; i < P.length; i++) { S_.push(S_[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); if (!mid && i > 121 && P[i][0] <= cardBox[0] + cardBox[2] / 2) mid = S_[i]; }
    const L = S_[S_.length - 1];
    let out = L; for (let i = P.length - 1; i > 120 && P[i][0] < -40 * k; i--) out = S_[i];
    const far = curve([[0, 0], [.10, mid * .16], [SL.mid, mid], [SL.fly, out], [SL.fly + .2, L]], mid * .7);
    turnWay = (t) => {
      const s = clamp(far(t), 0, L); let lo = 1, hi = P.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (S_[m] < s) lo = m + 1; else hi = m; }
      const u = (s - S_[lo - 1]) / Math.max(1e-6, S_[lo] - S_[lo - 1]), a = P[lo - 1], b = P[lo];
      return [mix(a[0], b[0], u), mix(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG];
    };
  }
  // a curve through points, never overshooting them, leaving the first at m0 and level at the last (monotone cubic)
  function curve(pts, m0 = 0) {
    const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    m[0] = m0;
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  // ── one scroll, one stop ──────────────────────────────────────────
  // The film has six stops: the hero, "What we do", the two postcards, "What you gain", the road. A scroll of any kind sets the
  // goal to the next, and the film (S, in seconds from the page's start) plays toward it on its own clock (PACE).
  // It answers in the frame it is asked. A scroll while it plays moves the goal on, or back: the film goes as much faster as
  // keeps it about a second from there, passing a stop without resting at it.
  const STOPS = [0]; for (const x of [T, DV, SL, GN, ST]) STOPS.push(+(STOPS[STOPS.length - 1] + x.end).toFixed(4));
  let LAST = 5, END = STOPS[5];
  let S = 0, Sv = 0, goal = 0, brisk = false, debt = 0;                     // debt: seconds the film is behind, for frames that took too long
  const goalAt = (s) => { let g = 0; for (let i = 1; i <= LAST; i++) if (s >= STOPS[i] - .02) g = i; return g; };   // the stop a held film stands at, or last passed
  let gone = false;                                         // he has gone on to Contact, which stands where this did
  const held = () => frozen == null && (goal < LAST || S < END);              // (with nothing to play, it holds nothing)
  const resting = () => S === STOPS[goal];
  let mxT = 0, myT = 0, mx = 0, my = 0;
  function go(to) {
    to = clamp(to, 0, LAST);
    if (frozen != null || goal === to) return;
    goal = to;
    const dir = Math.sign(STOPS[to] - S); brisk = STOPS.filter((x) => (x - S) * dir > 1e-6 && (STOPS[to] - x) * dir >= 0).length > 1;   // asked for more than the next stop
    if (!heroReady) rest();                                 // asked on without the hero's pictures: what comes next is fetched now
    arm();
    wake();
  }
  // one scroll: on a stop (1) or back one (-1), from the stop the film is at or on its way to; turned the other way, back to
  // the stop it has just left. Never more than two stops ahead of what is seen.
  function nudge(dir) {
    if (frozen != null) return;
    const way = Math.sign(STOPS[goal] - S);
    if (way && way !== dir) { let g = dir > 0 ? 0 : LAST; while (g !== (dir > 0 ? LAST : 0) && (STOPS[g] - S) * dir <= 1e-6) g += dir; go(g); return; }
    const next = goal + dir;
    if (next < 0 || next > LAST || Math.abs(STOPS[next] - S) > 2.2) return;
    go(next);
  }
  // The film waits for nothing it can do without. What it cannot: the folded sheet and the line, and the road (their scripts and
  // a first, small version of their pictures).
  function reach(x) {
    if (LAST > 3 && !(G && G.ready)) x = S < STOPS[3] + .02 ? Math.min(x, STOPS[3]) : x;
    if (LAST > 4 && !startReady) x = S < STOPS[4] + .02 ? Math.min(x, STOPS[4]) : END;
    return x;
  }
  function follow(dt) {
    if (frozen != null) { S = reach(frozen); Sv = 0; return; }
    const to = reach(STOPS[goal]), left = to - S;
    if (!left) { Sv = debt = 0; return; }
    let act = 0; while (act < 4 && (left > 0 ? S >= STOPS[act + 1] : S > STOPS[act + 1])) act++;
    const want = Math.sign(left) * (brisk ? clamp(Math.abs(left) / .9, 1 / PACE[act], 2.4) : 1 / PACE[act]) * (left < 0 ? BACK : 1), more = Math.min(debt, dt * Math.min(1, debt / .15));
    Sv += (want - Sv) * (1 - Math.exp(-dt / .03));
    debt -= more;                                           // (made good at twice the pace at most, so a long frame is neither a jump nor a delay)
    const s = S + Sv * (dt + more);
    if ((to - s) * left <= 0) { S = to; Sv = 0; } else S = s;
  }

  // ── the hero's planes ─────────────────────────────────────────────
  // The take-off: the land swells about takeC as the camera flies forward and up, quickest as it leaves the window. All five
  // planes as one piece: a plane moving apart from the one behind it would open a gap the photograph has nothing for.
  let enter = 0, enterAt = 0;
  const takeZ = (s) => 1 + (zEnd - 1) * Math.pow(span(s, T.land[0], T.land[1]), 1.9);
  const landEnter = () => (1 - easeOut(enter)) * .18 * Hh;
  function rect(k, s) {
    const [y0, y1] = META.planes[k];
    const par = cfg.par[k] * Math.min(1, W / 1440) * (1 - span(s, 0, .3));
    const z = takeZ(s), [cx, cy] = takeC;
    const x = ox + mx * par, y = oy + y0 * scale + landEnter() + my * par * .4;
    return [cx + (x - cx) * z, cy + (y - cy) * z, META.W * scale * z, (y1 - y0) * scale * z];
  }

  // ── the cameras ───────────────────────────────────────────────────
  // Where the climb comes to rest: Cyprus low in the frame, the horizon just under the words, Europe between.
  function settle() {
    let bottom = 0;
    for (const el of orbit.children) bottom = Math.max(bottom, el.offsetTop + el.offsetHeight);
    const near = desk ? .46 : .78, alt = near * 1.035, head = desk ? 317.6 : 322.6;
    // the limb, in half-heights from the centre: far enough under the words that the air's glow never reaches them
    const top = clamp(1 - 2 * (bottom + (desk ? .095 : .10) * Hh) / Hh, -.5, .55), yl = FOCAL * Math.tan(Math.asin(1 / (1 + alt)) - Math.asin(1 / (1 + near)) + Math.atan(top / FOCAL));
    const yc = 1 - 2 * (desk ? .865 : .875);                // Cyprus
    settled = { alt, head, yl, yc, ...stand(alt, yl, yc, head) };
  }
  // the camera so high, looking along `head`, that sees the horizon at yl and Cyprus at yc on its middle column
  function stand(alt, yl, yc, head) {
    const D = 1 + alt, phi = Math.asin(1 / D) - Math.atan(yl / FOCAL), nu = phi + Math.atan(yc / FOCAL);
    const theta = Math.asin(Math.min(1, D * Math.sin(nu))) - nu, [lat, lon] = travel(HOME[0], HOME[1], head + 180, theta);
    return { lat, lon, phi };
  }
  // the climb, s seconds in: from over the cloud, the horizon where the photograph's is, up to where it settles. The height
  // grows as its logarithm, so what is under us goes away at an even rate.
  function climb(s) {
    const e = go_(s, T.rise[0], T.rise[1], 2.0, 2.6), P = settled, y0 = 1 - 2 * (horizonY + .01 * Hh) / Hh;
    const alt = Math.exp(mix(Math.log(.035), Math.log(P.alt), e)), yl = mix(y0, P.yl, e), at = stand(alt, yl, P.yc, P.head);
    const lean = ss(span(s, T.words, T.end));
    return camera({ lat: at.lat - my * .8 * lean, lon: at.lon + mx * 1.2 * lean, alt, head: P.head, phi: at.phi });
  }
  function slerp(a, b, t) {
    const om = Math.acos(clamp(dot(a, b), -1, 1)), so = Math.sin(om);
    if (so < 1e-6) return a.slice();
    const ka = Math.sin((1 - t) * om) / so, kb = Math.sin(t * om) / so;
    return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
  }
  const isleAt = geo(ISLE.origin[0], ISLE.origin[1]);
  // the descent, x seconds in: from the settled view, Cyprus on the window's middle column all the way, turning from the
  // north-west to the north and tipping from the horizon to the angle the flag was photographed at, the island moving to
  // where the flag's will lie
  function dive(x) {
    const P = settled, M = match, e = (a, b) => go_(x, mix(DV.dive[0], DV.dive[1], a), mix(DV.dive[0], DV.dive[1], b), 2.2, 2.4);
    const tg = slerp(home, isleAt, e(0, .8));
    let dh = M.head - P.head; dh -= 360 * Math.round(dh / 360);
    const head = P.head + dh * e(0, 1), tip = e(0, 1), phi = mix(P.phi, M.phi, tip), ya = mix(P.yc, M.ya, tip);
    const alt = Math.exp(mix(Math.log(P.alt), Math.log(M.alt), e(0, 1)));
    const D = 1 + alt, nu = phi + Math.atan(ya / FOCAL), theta = Math.asin(clamp(D * Math.sin(nu), -1, 1)) - nu;
    const [lat, lon] = travel(Math.asin(clamp(tg[1], -1, 1)) / DEG, Math.atan2(tg[0], tg[2]) / DEG, head + 180, theta), lean = 1 - ss(span(x, 0, .15));
    return camera({ lat: lat - my * .8 * lean, lon: lon + mx * 1.2 * lean, alt, head, phi, shift: M.xs * tip });
  }
  // phi: radians from straight down. shift: the picture moved across the window by so many half-heights
  function camera(k) {
    const s = geo(k.lat, k.lon);
    const east = [Math.cos(k.lon * DEG), 0, -Math.sin(k.lon * DEG)];
    const north = cross(s, east);
    const ch = Math.cos(k.head * DEG), sh = Math.sin(k.head * DEG), cp = Math.cos(k.phi), sp = Math.sin(k.phi);
    const u0 = [north[0] * ch + east[0] * sh, north[1] * ch + east[1] * sh, north[2] * ch + east[2] * sh];
    const r = [east[0] * ch - north[0] * sh, east[1] * ch - north[1] * sh, east[2] * ch - north[2] * sh];
    const f = [-s[0] * cp + u0[0] * sp, -s[1] * cp + u0[1] * sp, -s[2] * cp + u0[2] * sp];
    const u = [u0[0] * cp + s[0] * sp, u0[1] * cp + s[1] * sp, u0[2] * cp + s[2] * sp];
    const d = 1 + k.alt;
    return { pos: [s[0] * d, s[1] * d, s[2] * d], r, u, f, alt: k.alt, lens: [FOCAL, k.shift || 0, 0] };
  }
  // where a point of the Earth lies on the window, in css px
  function project(cam, p) {
    const v = [p[0] - cam.pos[0], p[1] - cam.pos[1], p[2] - cam.pos[2]], z = dot(v, cam.f);
    return [W / 2 + (dot(v, cam.r) / z * cam.lens[0] + cam.lens[1]) * Hh / 2, Hh / 2 - (dot(v, cam.u) / z * cam.lens[0] + cam.lens[2]) * Hh / 2];
  }
  // where the horizon crosses the window's column x, css px from the top (NaN where it does not)
  function limb(cam, x) {
    const sx = (x - W / 2) * 2 / Hh - cam.lens[1], F = cam.lens[0], a = dot(cam.pos, cam.r), b = dot(cam.pos, cam.u), c = dot(cam.pos, cam.f), K = dot(cam.pos, cam.pos) - 1;
    const A = a * sx + c * F, p = b * b - K, q = b * A, r = A * A - K * (sx * sx + F * F), d = q * q - p * r;
    if (d < 0) return NaN;
    // of the two, those that look toward the Earth and not away from it; and of those the higher
    let y = -1e9; for (const v of [(-q + Math.sqrt(d)) / p, (-q - Math.sqrt(d)) / p]) if (A + b * v < 0 && v > y) y = v;
    return y < -1e8 ? NaN : Hh / 2 - y * Hh / 2;
  }
  // a rect on its way from one place to another as a camera moving straight toward or away from it sees it: scaled
  // about the one point that stays put
  function dolly(a, b, e) {
    const r = b[2] / a[2];
    if (Math.abs(r - 1) < 1e-6) return [mix(a[0], b[0], e), mix(a[1], b[1], e), a[2], a[3]];
    const k = Math.pow(r, e), fx = (b[0] - r * a[0]) / (1 - r), fy = (b[1] - r * a[1]) / (1 - r);
    return [fx + (a[0] - fx) * k, fy + (a[1] - fy) * k, a[2] * k, a[3] * k];
  }
  // Where the flag's island, laid on the ground, is seen by a camera: the photograph's px to the window's, [a, b, c, d, e, f] with
  // x = a u + c v + e and y = b u + d v + f. By the match (e = 1) it is the photograph where it lies there, exactly.
  function isleOn(cam, e) {
    const c = Math.cos(ISLE.turn), s = Math.sin(ISLE.turn), q = ISLE.squash, k = ISLE.pxPerKm, kx = 111.32 * Math.cos(ISLE.origin[0] * DEG) * k, ky = 110.57 * k * q, [u0, v0] = ISLE.at;
    const at = (du, dv) => project(cam, geo(ISLE.origin[0] + (s * du - c * dv) / ky, ISLE.origin[1] + (c * du + s * dv) / kx));
    const O = at(0, 0), U = at(200, 0), V = at(0, 200), m = [(U[0] - O[0]) / 200, (U[1] - O[1]) / 200, (V[0] - O[0]) / 200, (V[1] - O[1]) / 200], sc = eveK0[2] / EVE.W, M = [sc, 0, 0, sc];
    const r = m.map((x, i) => mix(x, M[i], e));
    const X = mix(O[0], eveK0[0] + u0 * sc, e), Y = mix(O[1], eveK0[1] + v0 * sc, e);
    return [...r, X - r[0] * u0 - r[2] * v0, Y - r[1] * u0 - r[3] * v0];
  }

  // ── the programs ──────────────────────────────────────────────────
  const HEAD = '#version 300 es\nprecision highp float;\n';
  // a flat thing laid by m on the window, `pad` of itself larger all round (its own edge is drawn in the shader); e: where on it,
  // v: where in its picture
  const VS_FLAT = `in vec2 a; uniform mat4 m; uniform vec4 at; uniform vec2 pad; out vec2 v, e; void main() { e = a * (1. + 2. * pad) - pad; v = at.xy + e * at.zw; gl_Position = m * vec4(e, 0., 1.); }`;
  // choke: how much of a soft edge is kept (the far ranges' edge carries the sky's own colour, which shows as a pale band once
  // they lie on the dark title)
  const FS_PIC = `in vec2 v; uniform sampler2D t; uniform vec4 tint; uniform float choke; out vec4 o;
void main() { vec4 c = texture(t, v); if (choke > 0.) { float a = max(c.a, 1e-4); c *= mix(a, smoothstep(.32, .86, a), choke) / a; } o = c * tint; }`;
  // The clouds, bent as the horizon is (bend: css px down at the window's side), parting by their own light: the darkest,
  // thinnest first.
  const VS_CLOUD = `in vec2 a; uniform vec4 r; uniform vec4 at; uniform vec3 win; out vec2 v;
void main() { v = at.xy + a * at.zw; vec2 p = r.xy + a * r.zw; float x = (p.x - win.x * .5) / (win.x * .5); p.y += win.z * x * x; gl_Position = vec4(p.x / win.x * 2. - 1., 1. - p.y / win.y * 2., 0., 1.); }`;
  // The farther, the more of the air's own colour is on it (air: that colour, and how much of it at the horizon).
  const FS_CLOUD = `in vec2 v; uniform sampler2D t; uniform vec3 tint; uniform vec4 air; uniform vec3 k; out vec4 o;
void main() {
  vec4 c = texture(t, v); float d = dot(c.rgb, vec3(.25, .5, .25)), e = k.x > 0. ? smoothstep(k.x * 1.16 - .30, k.x * 1.16 - .02, d) : 1.;
  vec3 p = c.rgb / max(c.a, 1e-3), g = min(p + (p - .74) * .28 + .035, 1.) * tint;
  o = vec4(mix(g, air.rgb, air.a * exp(-max(v.y - k.z, 0.) * 11.)), 1.) * c.a * e * k.y;
}`;

  // how far a place on the flag's cloth is from its island's coast, in the photograph's px (16 bits, high and low)
  const FIELD = `uniform sampler2D f; uniform vec4 fbox;
float coast(vec2 p, float soft) { vec2 q = (p - fbox.xy) / fbox.zw; if (q.x <= 0. || q.x >= 1. || q.y <= 0. || q.y >= 1.) return ${ISLE.band}.; vec4 t = texture(f, q); return (mix(t.r * 65280. + t.g * 255., t.b * 65280. + t.a * 255., soft) / 65535. * 2. - 1.) * ${ISLE.band}.; }`;
  // The island alone, v on the photograph: k: photograph px to a device px, how far it is copper, the light round it, how present
  const FS_ISLE = `in vec2 v; uniform vec4 k; uniform vec3 gold, copper; out vec4 o; ${FIELD}
void main() { float d = coast(v, 0.), a = 1. - smoothstep(-.7 * k.x, .7 * k.x, d); o = vec4(mix(gold, copper, k.y) * a + gold * k.z * exp(-max(d, 0.) / (3. * k.x)) * pow(clamp(1. - d / 46., 0., 1.), 2.) * (1. - a), a) * k.w; }`;
  // A postcard, or the photograph on it. box: its size and its corners' radius (css px), and a sharper reading of its picture.
  // open: seen through the island, grown open.x times about its deepest point (0: all of it); open.y the photograph's px to a
  // device px, open.z the light just inside the edge, open.w how far in from the coast it lies. map: where this lies on the
  // photograph, in its px.
  const FS_CARD = `in vec2 v, e; uniform sampler2D t; uniform vec4 box, open, map; uniform vec3 deep; uniform vec2 shade; out vec4 o; ${FIELD}
void main() {
  vec2 q = (e - .5) * box.xy, h = abs(q) - (box.xy * .5 - box.z); float d = length(max(h, 0.)) + min(max(h.x, h.y), 0.) - box.z, w = fwidth(d), a = deep.z * (1. - smoothstep(-.5 * w, .5 * w, d));
  vec3 c = texture(t, v, box.w).rgb * (1. - mix(shade.x, shade.y, clamp(e.x, 0., 1.)));
  if (open.x > 0.) {
    float b = -(coast(deep.xy + (map.xy + e * map.zw - deep.xy) / open.x, smoothstep(1., 1.25, open.x)) + open.w) * open.x / open.y;
    a *= smoothstep(-.8, .8, b); c += vec3(1., .82, .56) * open.z * exp(-max(b, 0.) / 4.) * smoothstep(-.5, 1.5, b);
  }
  o = vec4(c, 1.) * a;
}`;

  // The Earth by night, cast ray by ray on the sphere itself: its land hardly lit, its lights, and the air at its edge. The sky
  // over it goes from the photograph's to space as uS.x runs, from the top of the window down to the horizon (uQ.z).
  const VS_GLOBE = `in vec2 a; uniform vec3 uR, uU, uF, uLens; uniform float uWide; out vec3 d; out vec2 q;
void main() { q = a; d = uF * uLens.x + uR * (a.x * uWide - uLens.y) + uU * (a.y - uLens.z); gl_Position = vec4(a, 0., 1.); }`;
  const FS_GLOBE = `in vec3 d; in vec2 q;
uniform vec3 uCam, uSun, uIsle; uniform vec4 uReg, uLand;     // the Europe tile, and the land's map: lon0, lon1, lat0, lat1 (radians)
uniform vec4 uS;                                              // how far the sky is dark, the Earth there, the window's edges fallen away, its lights on
uniform vec4 uQ;                                              // the routes' progress, how far all but Cyprus has gone dark, the horizon (clip), a px as an angle
uniform sampler2D uNight, uFar, uDim, uArrive;
out vec4 o;
const vec3 SPACE = vec3(.0196, .0314, .0471);
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 airColour(float mu) { float lit = smoothstep(-.20, .10, mu), dusk = exp(-pow((mu + .02) / .075, 2.)); return mix(vec3(.17, .43, 1.), vec3(1., .45, .20), dusk * .7) * lit; }
void main() {
  vec3 rd = normalize(d);
  float b = dot(uCam, rd), cc = dot(uCam, uCam), tca = -b, dmin = sqrt(max(cc - b * b, 0.));    // how close the ray passes to the centre
  float hit = clamp((1. - dmin) / (sqrt(cc - 1.) * uQ.w) + .5, 0., 1.) * step(0., tca), off = 1.;
  // (looking up, what is nearest the ground is where we are)
  float alt = tca > 0. ? max(dmin - 1., 0.) : sqrt(cc) - 1. - tca * .35, muL = dot(normalize(uCam + rd * max(tca, 0.)), uSun);
  vec3 light = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
  if (hit > 0.) {
    vec3 n = normalize(uCam + rd * (tca - sqrt(max(b * b - (cc - 1.), 0.))));
    vec2 l = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.)));
    vec2 gu = vec2(l.x * .15915494 + .5, .5 - l.y * .31830989), eu = vec2((l.x - uReg.x) / (uReg.y - uReg.x), (uReg.w - l.y) / (uReg.w - uReg.z)), ed = min(eu, 1. - eu);
    float em = smoothstep(0., .035, ed.x) * smoothstep(0., .055, ed.y);
    eu = clamp(eu, 0., 1.);
    float lamp = mix(texture(uFar, gu).r, texture(uNight, eu).r, em), glow = mix(texture(uFar, gu, 2.5).r, texture(uNight, eu, 3.5).r, em);
    lamp = pow(max(lamp - .022, 0.) / .978, 1.5);             // as light, not as a picture of light: the map's near-black noise
    glow = pow(max(glow - .022, 0.) / .978, 1.5);             // falls away and only what is lit stays
    vec3 dim = lin(texture(uDim, vec2((l.x - uLand.x) / (uLand.y - uLand.x), (uLand.w - l.y) / (uLand.w - uLand.z))).rgb);
    float mu = dot(n, uSun), dusk = smoothstep(-.20, .02, mu);
    vec3 g = dim * vec3(.26, .42, .90) * (.055 + .30 * dusk * (1. - smoothstep(-.035, .17, mu)));
    // The lights. Europe's own, a cool white, until a route reaches a country: then that country's lights turn gold, in a wave
    // that leaves the city the route landed on. The moment each place turns is baked in uArrive.
    vec2 arr = texture(uArrive, eu).rg; float tA = arr.r * 1.2047 - .1, part = em * smoothstep(.30, .62, arr.g);
    float gold = part * smoothstep(tA, tA + .045, uQ.x), wave = part * exp(-pow((uQ.x - tA - .02) / .016, 2.));
    vec3 cool = vec3(.82, .88, 1.) * (lamp * .56 + lamp * lamp * .30) + vec3(.70, .80, 1.) * glow * .20;
    vec3 warm = vec3(1., .68, .30) * (lamp * 3.3 + lamp * lamp * 2.4) + vec3(1., .52, .18) * glow * 1.9;
    float night = (1. - smoothstep(-.17, .02, mu)) * uS.w;
    g += mix(cool, warm, gold) * night + (vec3(1., .66, .30) * lamp * 4.5 + vec3(1., .60, .22) * .025) * wave * night;
    float rim = pow(1. - max(dot(n, -rd), 0.), 2.4);
    g = g * (1. - .5 * rim * smoothstep(-.20, .10, mu)) + airColour(mu) * (.05 + 1.25 * rim);
    light = mix(light, g, hit);
    off = length(n - uIsle) * 6371.;
  }
  // everything but Cyprus goes down into the dark, in a ring that closes in on it, its pace even to the eye
  if (uQ.y > 0.) { float ring = 4000. * pow(1. / 4000., uQ.y); light *= 1. - smoothstep(0., .12, uQ.y) * smoothstep(ring * .2, ring * 3. + 3., hit > 0. ? off : 1e5); }
  float A = uS.x >= 1. ? 1. : max(smoothstep(0., 1., uS.x * 2.7 - max(1. - q.y, 0.) / (1. - uQ.z)), hit * uS.y);
  vec3 L = 1. - exp(-light * 1.15), s0 = mix(vec3(.010, .042, .19), lin(SPACE), smoothstep(.30, .96, A));
  vec3 c = pow(s0 + L * (1. - s0), vec3(1. / 2.2));
  // once the view has settled, the edges of the frame fall away a little, so Europe holds the eye and not a corner
  c *= 1. - .36 * uS.z * smoothstep(.70, 1.45, length(vec2(q.x * .92, (q.y + .22) * 1.05)));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;      // against banding in the dark
  // Over the photograph's own sky it is a light, and a light has to cover as much as it gives: where the canvas gave more (a colour over
  // its alpha), a Mac's screen, whose colours are not the page's, came back with white specks and a sky of two tones.
  vec3 P = c * A + L * (1. - A) * .6 * min(1., uS.x * 3.5); float m = max(P.r, max(P.g, P.b)), k = .6 * min(m, A);
  o = vec4(mix(P, vec3(m), .35 * (1. - A) * smoothstep(0., .3, m - A)), min(1., .5 * (m + A + sqrt((m - A) * (m - A) + k * k))));
}`;

  const VS_ARC = `in vec4 aArc;                              // route, place along it (0..1), side (-1/1), unused
uniform vec3 uHome, uTo[${N}], uFly[${N}];                    // uFly: how far the head has flown (0..1), how high the route stands, how strongly it shows
uniform vec4 uW;                                              // half-width in device px, strength, how fast the trail dims, dpr
uniform vec3 uCam, uR, uU, uF, uLens; uniform vec2 uRes;
out vec3 vP; out vec4 vK;
vec2 project(vec3 P) { vec3 v = P - uCam; float z = dot(v, uF); return vec2((dot(v, uR) / z * uLens.x + uLens.y) * uRes.y / uRes.x, dot(v, uU) / z * uLens.x + uLens.z); }
vec3 along(vec3 a, vec3 b, float h, float t) {
  float om = acos(clamp(dot(a, b), -1., 1.)), so = sin(om);
  vec3 d = (sin((1. - t) * om) * a + sin(t * om) * b) / so;
  return d * (1.0025 + h * pow(sin(3.14159265 * t), .82));
}
void main() {
  int i = int(aArc.x + .5); vec3 b = uTo[i]; float h = uFly[i].y, t = aArc.y;
  vec3 P = along(uHome, b, h, t); vec2 c = project(P);
  vec2 d = project(along(uHome, b, h, min(t + .006, 1.))) - project(along(uHome, b, h, max(t - .006, 0.)));
  d.x *= uRes.x / uRes.y; d = normalize(d + vec2(1e-6, 0.));
  vec2 off = vec2(-d.y, d.x) * aArc.z * uW.x * 2. / uRes.y; off.x *= uRes.y / uRes.x;
  gl_Position = vec4(c + off, 0., 1.); vP = P; vK = vec4(t, aArc.z, uFly[i].z, uFly[i].x);
}`;
  const FS_ARC = `in vec3 vP; in vec4 vK; uniform vec4 uW; uniform vec3 uCam; out vec4 o;
bool behind(vec3 P) { vec3 v = P - uCam; float d = length(v); vec3 rd = v / d; float b = dot(uCam, rd), disc = b * b - (dot(uCam, uCam) - 1.); if (disc <= 0.) return false; float t = -b - sqrt(disc); return t > 0. && t < d - .004; }
void main() {
  float t = vK.x, head = vK.w;
  if (head <= 0. || t > head) discard;
  if (behind(vP)) discard;
  float px = vK.y * uW.x / uW.w;                              // css px from the centre line
  float lit = exp(-(head - t) * uW.z), ends = smoothstep(0., .22, t), tip = exp(-pow((head - t) * 70., 2.)) * step(head, .995);   // the head leads; the trail keeps a share of it
  float a = (exp(-px * px / .9) + .30 * exp(-px * px / 10.)) * (.28 + .72 * lit) * ends * vK.z + tip * exp(-px * px / 4.) * 1.2;
  o = vec4(mix(vec3(1., .74, .33), vec3(1., .96, .85), lit * .7) * a * uW.y, 0.);
}`;

  // ── the card ──────────────────────────────────────────────────────
  let gl = null, prog = {}, buf = {}, tex = {}, glOK = false;
  function program(vs, fs, attrib) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.bindAttribLocation(p, 0, attrib);
    gl.linkProgram(p);
    return { p, sh, u: {} };
  }
  // asked only once all are on their way: asking of one waits for it
  function settleProgram(q) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error('film: ' + (q.sh.map((s) => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(q.p)));
    for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(q.p, i).name; q.u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(q.p, name); }
    q.sh.forEach((s) => gl.deleteShader(s));
  }
  // the film ends at stop n: the stops after it stand under it as stills, in their order
  function endAt(n) {
    const rest = [hero, orbit, evening, course, gained, started].slice(n + 1, LAST + 1);
    LAST = n; END = STOPS[n];
    if (n < 5) html.classList.remove('is-whole');
    if (goal > n) { goal = n; if (S > END) { S = END; Sv = 0; } }
    film.after(...rest);
  }
  const GLOPT = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  function initGL() {
    gl = canvas.getContext('webgl2', GLOPT);
    if (!gl) return false;
    // drawn by the processor, with no card, none of it would be smooth
    const named = gl.getExtension('WEBGL_debug_renderer_info');
    if (!soft && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) return false;
    prog = {
      pic: program(VS_FLAT, FS_PIC, 'a'), cloud: program(VS_CLOUD, FS_CLOUD, 'a'), globe: program(VS_GLOBE, FS_GLOBE, 'a'),
      isle: program(VS_FLAT, FS_ISLE, 'a'), card: program(VS_FLAT, FS_CARD, 'a'), arc: program(VS_ARC, FS_ARC, 'aArc'),
    };
    try { Object.values(prog).forEach(settleProgram); } catch (e) { console.error(e); return false; }
    const make = (name, data, n) => { buf[name] = gl.createVertexArray(); gl.bindVertexArray(buf[name]); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); };
    make('rect', [0, 0, 1, 0, 0, 1, 1, 1], 2);
    make('tri', [-1, -1, 3, -1, -1, 3], 2);
    const strip = []; for (let i = 0; i <= 24; i++) strip.push(i / 24, 0, i / 24, 1);
    make('strip', strip, 2); buf.stripN = strip.length / 2;
    const SEG = 72, arc = [];
    for (let i = 0; i < N; i++) for (let s = 0; s < SEG; s++) { const a = s / SEG, b = (s + 1) / SEG; arc.push(i, a, -1, 1, i, a, 1, 1, i, b, -1, 1, i, b, -1, 1, i, a, 1, 1, i, b, 1, 1); }
    make('arc', arc, 4); buf.arcN = N * SEG * 6;
    gl.disable(gl.DEPTH_TEST);
    return true;
  }

  // ── what is loaded, and how it goes to the card ───────────────────
  // Every picture is fetched, decoded and made into raw bytes in a worker, at most six at a time and in the order the film
  // needs them, and goes to the card in strips of about 1 MB: sending one is a copy, a part of a millisecond (as a bitmap a
  // whole picture took 25 ms of the page's own time on a tablet, the browser converting every pixel). While the film is at
  // rest as many go as a frame has room for; while it moves one a frame, and nothing heavier (a picture painted, a program
  // drawn for the first time) until it rests, nor while the hero's title and its land come in.
  const queue = [];
  let moving = false;
  let calmAt = 0;                                            // when the hero's title, and then its land, have come in
  const astir = () => moving || performance.now() < calmAt;
  function pump() {
    const t0 = performance.now(), room = astir() || heroReady ? 5 : 10; let n = 0;
    while (queue.length) {
      let i = 0;
      if (moving && n) break;
      if (astir()) { i = queue.findIndex((j) => !j.heavy); if (i < 0) break; }
      const [j] = queue.splice(i, 1), t = performance.now(); n++;
      j.run();
      if (diag) diag.job(j.name, performance.now() - t);
      if (performance.now() - t0 > room) break;
    }
    return n;
  }
  const job = (name, run, heavy = true) => new Promise((res, rej) => { queue.push({ name, heavy, run() { try { res(run()); } catch (e) { rej(e); } } }); wake(); });
  // a frame in which nothing moves, for work of gain.js's and start.js's own (or, if it never rests, any after 2 s)
  const calm = () => new Promise((res) => { const t = performance.now(), look = () => (astir() && performance.now() - t < 2000 ? requestAnimationFrame(look) : res()); requestAnimationFrame(look); });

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
  // how: 'alpha' for a picture with an edge (its colours times its alpha, as the card wants them), 'lum' for one channel,
  // 'field' for the island. blob: the file itself is wanted back too.
  const WORKER = `
const strips = (id, w, h, n, get) => { const rows = Math.max(16, Math.floor((1 << 20) / (w * n))); for (let y = 0; y < h; y += rows) { const r = Math.min(rows, h - y), px = get(y, r); postMessage({ id, y, w, h, rows: r, px: px.buffer, last: y + rows >= h }, [px.buffer]); } };
onmessage = ({ data: { id, src, how, low, blob } }) => {
  const get = () => fetch(src, low ? { priority: 'low' } : undefined).then((r) => { if (!r.ok) throw new Error(r.status); return how === 'field' ? r.json() : r.blob(); });
  get().catch(get).then((b) => {
    postMessage({ id, got: true, blob: blob ? b : undefined });
    if (how === 'field') { const px = islandField(b), w = b.box[2], h = b.box[3]; strips(id, w, h, 4, (y, r) => px.slice(y * w * 4, (y + r) * w * 4)); return; }
    return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then((bm) => {
      const w = bm.width, h = bm.height, x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
      x.drawImage(bm, 0, 0); bm.close();
      strips(id, w, h, 4, (y, r) => {
        const px = x.getImageData(0, y, w, r).data;
        if (how === 'lum') { const g = new Uint8Array(px.length >> 2); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = px[i]; return g; }
        if (how === 'alpha') for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; if (a < 255) { px[i] = (px[i] * a + 127) / 255 | 0; px[i + 1] = (px[i + 1] * a + 127) / 255 | 0; px[i + 2] = (px[i + 2] * a + 127) / 255 | 0; } }
        return px;
      });
    });
  }).catch(() => postMessage({ id, failed: true }));
};
${islandField.toString()}
${coastField.toString()}`;
  const crew = [], asked = new Map(), line = [];
  let askN = 0, busy = 0;
  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function') try {
    const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
    for (let i = 0; i < 2; i++) {
      const w = new Worker(url);
      w.onmessage = ({ data: m }) => { const a = asked.get(m.id); if (a) a.on(m); };
      // if it dies, the page does what it still owed
      w.onerror = () => { crew.length = 0; for (const [id, a] of [...asked]) a.on({ id, failed: true }); };
      crew.push(w);
    }
  } catch (e) { crew.length = 0; }
  const next = () => { while (busy < 6 && line.length) { busy++; line.shift()(); } };
  // A picture sent to a card (g: this canvas's, or gain.js's): resolves to { t, w, h, blob } once all of it is there.
  // o: how, low, blob, repeat, mips (true unless said), sharp (read well at a slant)
  function send(g, src, o = {}) {
    return new Promise((res, rej) => {
      const id = ++askN, name = src.replace(/^.*\//, ''), lum = o.how === 'lum';
      let t = null, blob = null, freed = false;
      const free = () => { if (!freed) { freed = true; busy--; next(); } };
      const begin = (w, h) => {
        t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
        g.texStorage2D(g.TEXTURE_2D, o.mips === false ? 1 : Math.floor(Math.log2(Math.max(w, h))) + 1, lum ? g.R8 : g.RGBA8, w, h);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, o.mips === false ? g.LINEAR : g.LINEAR_MIPMAP_LINEAR);
        for (const s of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, s, o.repeat ? g.REPEAT : g.CLAMP_TO_EDGE);
        const an = o.sharp && g.getExtension('EXT_texture_filter_anisotropic');
        if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      };
      const strip = (m) => () => {
        g.activeTexture(g.TEXTURE0);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        if (m.y === 0) begin(m.w, m.h); else g.bindTexture(g.TEXTURE_2D, t);
        if (lum) g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, m.y, m.w, m.rows, lum ? g.RED : g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(m.px));
        if (lum) g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
        if (m.last) { if (o.mips !== false) g.generateMipmap(g.TEXTURE_2D); res({ t, w: m.w, h: m.h, blob }); }
      };
      // without a worker, the page: a bitmap decoded off its thread, sent whole
      const plainly = () => {
        const get = o.how === 'field' ? fetch(src).then((r) => r.json()).then((f) => ({ px: islandField(f), w: f.box[2], h: f.box[3] })) : fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => { blob = b; const im = new Image(); im.src = URL.createObjectURL(b); return im.decode().then(() => im); });
        get.then((p) => job(name, () => {
          g.activeTexture(g.TEXTURE0);
          if (p.px) { begin(p.w, p.h); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, p.w, p.h, g.RGBA, g.UNSIGNED_BYTE, p.px); if (o.mips !== false) g.generateMipmap(g.TEXTURE_2D); return { t, w: p.w, h: p.h, blob }; }
          begin(p.naturalWidth, p.naturalHeight);
          g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, o.how === 'alpha'); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
          g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, lum ? g.RED : g.RGBA, g.UNSIGNED_BYTE, p); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          if (o.mips !== false) g.generateMipmap(g.TEXTURE_2D);
          return { t, w: p.naturalWidth, h: p.naturalHeight, blob };
        })).then(res, rej).then(free, free);
      };
      line.push(() => {
        if (!crew.length) { plainly(); return; }
        asked.set(id, { on(m) {
          if (m.got) { blob = m.blob || null; free(); return; }
          if (m.failed) { asked.delete(id); plainly(); return; }        // (some can decode in a worker but not draw there)
          queue.push({ name: name + (m.y ? '·' + m.y : ''), heavy: false, run: strip(m) }); if (m.last) asked.delete(id);
          wake();
        } });
        crew[id % crew.length].postMessage({ id, src: new URL(src, location.href).href, how: o.how, low: o.low, blob: o.blob });
      });
      next();
    });
  }
  // The same picture in two sizes: the small one first, so that nothing is ever without it, however slow the line; the full one,
  // asked for once all the small ones have been (`fuller`), takes its place where it stands. put(t, r): it is in.
  const fuller = [];
  function twice(g, little, full, o, put) {
    let best = 0, was = null;
    const take = (src, k) => send(g, src, o).then((r) => { if (k < best) { g.deleteTexture(r.t); return; } best = k; put(r.t, r); if (was) g.deleteTexture(was); was = r.t; drawn = ''; wake(); });
    fuller.push(() => later(take(full, 2)));
    return take(little, 1);
  }
  const later = (p) => p.catch((err) => console.error('film:', err));
  // a picture of the page's own making (a canvas, an image in the page) sent whole
  function lay2(g, img, was, o = {}) {
    const t = was || g.createTexture();
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    for (const s of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, s, g.CLAMP_TO_EDGE);
    const an = g.getExtension('EXT_texture_filter_anisotropic');
    if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }

  // The two photographs, a thumb's nail of each here so that no postcard is ever without one.
  const NAIL = ['data:image/webp;base64,UklGRt4BAABXRUJQVlA4INIBAAAQCgCdASokADAAPulmq1ApJSOiqqgBIB0JZAC4Y5PnYTg0Kbv/nLIrrkVlTtkBA4WcrUiSWKpPG85l2eOx1c6PEqAlvrbc6wppmO9e3r68+iBu7e+3/xLIAAD+yoDf4kD9P/7hSSP+itn4DGHYuHOthRLxPDst+jRdq4VWAWce2FoBd0HRNw4NjsUXM8b/xQ+UgAM5VY69Lm1NZt67Jy1Q6Q0y7GWLnTL3skd2jF2RhMCqQOjxASPVEBVHsOFgOKb5PMuZkXSor/9eCqGVN0gGnsTNkhTzAPGbNUYETB9QW4cvmXkNYFNZV27kxVQuc5kScBUPnxOfbMf7vjl4/bW1E4XXJZRMo4ky2ov+qTWiKb9duCkcIXywlr1hfjuoMPA1emQPAxwvaMFfqfriVY7nOTSVqD+79u3G25NYVlucRKzY2JetVpEshcxKIGNNnjLHGkCYeAhVzQu0mQfC1Iy6HGs1gPBqCXX1P57ue0vPz2dDoyYdhQ2DYfgBvw5CjYqozXODZa1S9q9G3f/lAYj0Xj9DvnBwyBX3XYVbG6gHWZL07rr4pxD7L4oGuw26EC04bkAZzbaS+cvpPP+RFnHJ276iktEsRm0vSSjplX5LygAA', 'data:image/webp;base64,UklGRvgBAABXRUJQVlA4IOwBAAAQCgCdASokADAAPulgp04pJSMiLigBIB0JbAC2/BhEraawu1mrAi8+o3+V7B8+/ygUmonrdYtmMiw6GMWia7+16/CDTePU6yAR6o0oUZNI9s2+DfOa0qKHAAD+WZxiIRoly+R0fuKYsrShUaOTJC35OGQP7v690Kulfnsx7quvz/+Sn+80HOaULB8ydB1vz/wHlaSUOXj1T9SwNwzQl+DZMMMu599wD446oOZ2hS76KWXQWLMYcX+JeVeLNzGX0sSBmhl2TkHWA3zQHz5tUH/vKUNbRwgUEpHHetnNYBP0WAuy8jSKAST1+kLZ0teP39jXr9Qudj/ZsfIUnOh5aTeq4BQx32d3OOcU1Ax/XxxKrrmWjtinjiEh+5m/Mo/UAwUdkTo73rQ7MAzk5ygrozefHRxpbB0T42CO/Z9gmMBKSsEJo9ucsJLbcf3aqkcBTKkkblCv2BBHmhaoiJo9KLMZ8xqx6K3QfT3KdBGd48VZXD2S5zKXYt2ZNPgiO7o/u+zb79KH/UYZaPTtSwpC6D6fDEVOb+3hhOKSSObdQ1wGacsgXSRD5Ho2CKs6FQ0U/NWAyf3JNR/1MYU9onnPVseoPuNWrtkEvF1JtH0NHAv4P82vN5mkfHupmYQjHellpxMy1HoQvHVt1Pg1wAA='];
  const nails = NAIL.map((s) => { const im = new Image(); im.src = s; return im; });
  const shown = (i) => prints[i].dataset.in === '1', seenAs = (i) => (shown(i) ? prints[i] : nails[i]);
  // the postcards as pictures: again whenever they are laid anew, or a photograph has come
  let baked = 0, bakeN = 0;
  function bake(i) { if (!cardsLaid) layCards(); tex['card' + i] = lay2(gl, paint(cards[i], null, clamp(dpr, 1.5, 2)), tex['card' + i]); drawn = ''; }
  function bakeSoon() {
    const n = ++bakeN;
    [0, 1].forEach((i) => job('card' + i, () => { if (n === bakeN) bake(i); }));
    job('shadow', () => { if (n === bakeN) { tex.shadow = lay2(gl, shadowPic(), tex.shadow); baked = n; } });
    paperSoon(0); paperSoon(1);
  }
  // the sheet the plane is folded of: 0 its face (Training Courses, its photograph with it), 1 its back
  const paperSoon = (i) => job('paper' + i, () => { if (G) G.papers(i); });
  // the postcards' two shadows, as the stylesheet has them, a quarter their size
  const SHADE_M = 120;
  function shadowPic() {
    const q = .25, [, , w, h] = cardBox, cv = document.createElement('canvas'), g = cv.getContext('2d'), far = 4000;
    cv.width = Math.round((w + 2 * SHADE_M) * q); cv.height = Math.round((h + 2 * SHADE_M) * q);
    for (const [dy, blur, grow, a] of [[36, 70, -22, .62], [8, 22, 0, .28]]) {
      g.shadowColor = `rgba(0, 0, 0, ${a})`; g.shadowBlur = blur * q; g.shadowOffsetX = far; g.shadowOffsetY = dy * q; g.fillStyle = '#000';
      g.beginPath(); if (g.roundRect) g.roundRect((SHADE_M - grow) * q - far, (SHADE_M - grow) * q, (w + 2 * grow) * q, (h + 2 * grow) * q, 6 * q); else g.rect((SHADE_M - grow) * q - far, (SHADE_M - grow) * q, (w + 2 * grow) * q, (h + 2 * grow) * q); g.fill();
    }
    return cv;
  }
  // the gold plane, white here and coloured as it is drawn, and its shadow
  function planePic(blur) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = 256;
    g.translate(128 + (blur ? -4000 : 0), 128); g.scale(PLANE_K, PLANE_K);
    if (blur) { g.shadowColor = '#000'; g.shadowBlur = 26; g.shadowOffsetX = 4000; }
    g.fillStyle = '#fff'; g.fill(new Path2D(PLANE)); return cv;
  }
  const PLANE_K = 7.4;                                       // px of its picture to a unit of its drawing

  // ── drawing ───────────────────────────────────────────────────────
  // What is drawn on: the canvas, or, on a card too slow for all its pixels, a smaller surface laid over it once it is done.
  // Only ever while the film moves: what stands is drawn at the canvas's own density on every card.
  let tw = 1, th = 1, td = 1, ease = 1, small = null;
  function surface(w, h) {
    if (small && small.w === w && small.h === h) return small;
    if (small) { gl.deleteTexture(small.t); gl.deleteFramebuffer(small.f); }
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return (small = { t, f, w, h });
  }
  function onto(q) {
    tw = q < 1 ? Math.round(canvas.width * q) : canvas.width; th = q < 1 ? Math.round(canvas.height * q) : canvas.height; td = dpr * th / canvas.height;
    gl.bindFramebuffer(gl.FRAMEBUFFER, q < 1 ? surface(tw, th).f : null);
    gl.viewport(0, 0, tw, th); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  function done(q) {
    if (q >= 1) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, small.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, tw, th, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // a rectangle of the window (css px) as a matrix for the unit square
  const M4 = new Float32Array(16);
  const at2 = (x, y, w, h) => { M4.fill(0); M4[0] = 2 * w / W; M4[5] = -2 * h / Hh; M4[12] = 2 * x / W - 1; M4[13] = 1 - 2 * y / Hh; M4[15] = 1; return M4; };
  // an affine one: the unit square's corner at (e, f), its sides (a, b) and (c, d)
  const atAff = (a, b, c, d, e, f) => { M4.fill(0); M4[0] = 2 * a / W; M4[1] = -2 * b / Hh; M4[4] = 2 * c / W; M4[5] = -2 * d / Hh; M4[12] = 2 * e / W - 1; M4[13] = 1 - 2 * f / Hh; M4[15] = 1; return M4; };
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t || null); };
  function over() { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  function pic(t, m, uv = [0, 0, 1, 1], tint = [1, 1, 1, 1], choke = 0) {
    const { p, u } = prog.pic; gl.useProgram(p); bind(0, t); gl.uniform1i(u.t, 0);
    gl.uniformMatrix4fv(u.m, false, m); gl.uniform4f(u.at, ...uv); gl.uniform2f(u.pad, 0, 0); gl.uniform4f(u.tint, ...tint); gl.uniform1f(u.choke, choke);
    gl.bindVertexArray(buf.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // Every layer is drawn only over the rows where it can be seen: nothing where the planes in front of it are solid.
  // hidden: the highest row c such that rows c..y are all covered by the solid part of the planes in front of `k`
  // (with k null, of all of them: what lies behind them can skip).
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
  function drawLand(s, light = [1, 1, 1]) {
    over();
    for (const k of ORDER) {
      const r = rect(k, s), y0 = Math.max(0, r[1]), y1 = Math.min(Hh, r[1] + r[3], hidden(k, s, r[1] + r[3]) + 1);
      if (y1 - y0 < .5) continue;
      pic(tex[k], at2(r[0], y0, r[2], y1 - y0), [0, (y0 - r[1]) / r[3], 1, (y1 - y0) / r[3]], [...light, 1], k === 'far' || k === 'ranges' ? ss(span(s, 0, .10)) : 0);
    }
  }

  // The Earth, from `cam`. sky: how far the sky over it is dark; there: the Earth itself; edges: the window's fallen away;
  // sun: the longitude it stands over; q: the routes' progress, and how strongly they show; ring: how far all but Cyprus has
  // gone dark; foot: the row (css px) from which nothing of it is seen.
  function drawGlobe(cam, { sky: dark = 1, there = 1, edges = 1, sun = SUN[2], q = 1, routes = 1, ring = 0, foot = Hh }) {
    const { p, u } = prog.globe; gl.useProgram(p);
    if (dark >= 1) gl.disable(gl.BLEND); else over();
    gl.uniform3fv(u.uCam, cam.pos); gl.uniform3fv(u.uR, cam.r); gl.uniform3fv(u.uU, cam.u); gl.uniform3fv(u.uF, cam.f); gl.uniform3fv(u.uLens, cam.lens);
    gl.uniform1f(u.uWide, W / Hh); gl.uniform3fv(u.uSun, geo(SUN_LAT, sun)); gl.uniform3fv(u.uIsle, isleAt);
    gl.uniform4f(u.uReg, ...REGION.map((x) => x * DEG)); gl.uniform4f(u.uLand, ...LANDS.map((x) => x * DEG));
    gl.uniform4f(u.uS, dark, there, edges, lit());
    gl.uniform4f(u.uQ, q, ring, 1 - 2 * (limb(cam, W / 2) || Hh / 2) / Hh, 2 / (th * cam.lens[0]));
    [['uNight', tex.night], ['uFar', tex.far2], ['uDim', tex.dim], ['uArrive', tex.arrive]].forEach(([n, t], i) => { bind(i, t || tex.none); gl.uniform1i(u[n], i); });
    if (foot < Hh) { gl.enable(gl.SCISSOR_TEST); const y = Math.max(0, Math.floor((Hh - foot) * td)); gl.scissor(0, y, tw, th - y); }
    gl.bindVertexArray(buf.tri); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (foot < Hh) gl.disable(gl.SCISSOR_TEST);
    if (q > 0 && q < 1 && routes > 0) drawRoutes(cam, q, routes);
  }
  // its maps come in softly if they come late
  const lit = () => (!lampsAt ? 0 : frozen != null ? 1 : ss((performance.now() - lampsAt) / 400));
  // and so does a picture that comes while it is on
  const cameAt = {}, soft_ = (name) => (frozen != null || !cameAt[name] ? 1 : ss((performance.now() - cameAt[name]) / 250));
  let landIn = false;                                        // the hero's land was in when the take-off began
  const fly = new Float32Array(N * 3), toV = new Float32Array(N * 3);
  places.forEach((pl, i) => { toV.set(pl.v, i * 3); fly[i * 3 + 1] = .0016 + .0065 * pl.w; });   // low: a path of light over the ground, not a flight
  function drawRoutes(cam, q, k) {
    const { p, u } = prog.arc, thin = desk ? 1 : .8; gl.useProgram(p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);       // light adds to what is under it
    gl.uniform3fv(u.uCam, cam.pos); gl.uniform3fv(u.uR, cam.r); gl.uniform3fv(u.uU, cam.u); gl.uniform3fv(u.uF, cam.f); gl.uniform3fv(u.uLens, cam.lens); gl.uniform2f(u.uRes, tw, th);
    for (let i = 0; i < N; i++) {
      const x = clamp((q - START[i]) / DUR, 0, 1);
      fly[i * 3] = x * x * x * (x * (x * 6 - 15) + 10);
      fly[i * 3 + 2] = 1 - ss((q - START[i] - DUR) / .10);  // once landed, the light has gone into the land
    }
    gl.uniform3fv(u.uHome, home); gl.uniform3fv(u.uTo, toV); gl.uniform3fv(u.uFly, fly); gl.uniform4f(u.uW, 5 * td * thin, k, 7, dpr * thin);
    gl.bindVertexArray(buf.arc); gl.drawArrays(gl.TRIANGLES, 0, buf.arcN);
  }

  // A plate of cloud: its horizon on row y at the window's middle, w css px wide about column x, bent by `bend` at the window's
  // sides. deep: how deep it lies under us, of all it will. thin: how far it has parted.
  function drawCloud(name, x, y, w, bend, tint, air, deep, thin, alpha) {
    if (!tex[name] || alpha <= 0) return;
    const { p, u } = prog.cloud, h = w / CLOUD[name].ar * deep; gl.useProgram(p); over();
    bind(0, tex[name]); gl.uniform1i(u.t, 0);
    gl.uniform4f(u.r, x - w / 2, y - CLOUD[name].top * h, w, h); gl.uniform4f(u.at, 0, 0, 1, 1); gl.uniform3f(u.win, W, Hh, bend); gl.uniform3f(u.tint, ...tint); gl.uniform4f(u.air, ...air); gl.uniform3f(u.k, thin, alpha, CLOUD[name].top);
    gl.bindVertexArray(buf.strip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, buf.stripN);
  }

  // The take-off, s seconds in.
  function drawTakeoff(s) {
    const cam = climb(s), dark = span(s, T.dark[0], T.dark[1]), night = ss(span(s, .08, .50)), yh = limb(cam, W / 2), side = limb(cam, 0), bend = (isNaN(side) ? Hh * 1.2 : side) - yh;
    const land = landIn && s < T.land[1], behind = land ? hidden(null, s, Hh) + 1 : Hh, sun = mix(SUN[0], SUN[1], ss(span(s, .04, .58)));
    // (Going back, the routes still in the air go out with the words. They are light added to what is under them: left on, they
    // stood white on the day's sky over the mountains.)
    drawGlobe(cam, { sky: dark, there: ss(span(s, .16, .26)), edges: ss(span(s, .6, T.end)), sun: s < T.end ? sun : mix(SUN[1], SUN[2], ss(duskC / DUSK)), q: mix(-.1, 1, span(goldC, GOLD[0], GOLD[1])), routes: ss(span(s, T.routes[0], T.routes[1])), foot: behind });
    if (s >= T.end) return;
    const day = [1, 1, 1], three = (a, b, c) => a.map((v, i) => (night < .5 ? mix(v, b[i], night * 2) : mix(b[i], c[i], night * 2 - 1)));
    // One sea of cloud, up from behind the land, its horizon the Earth's own. We climb: what lies under us goes down and away from
    // that horizon, the nearer the faster, and that is what says how high we are. It parts as we leave it. (There were two of them, a
    // near bank before the sea, each with a light of its own: white cloud stuck on grey, 23 Dec.)
    const thin = span(s, T.thin[0], T.thin[1]), wide = Math.max(W, (Hh * (1 + settled.yl) / 2 + 8) / (1 - CLOUD.sea.top) * CLOUD.sea.ar), e = go_(s, 0, T.end, 2.0, 2.6), sw = wide * mix(1.6, 1.0, e), deep = mix(.66, 1, ss(span(s, 0, .44)));
    if (thin < 1 && tex.sea) drawCloud('sea', W / 2, yh + 2 + .10 * sw / CLOUD.sea.ar * (1 - ss(span(s, 0, .20))), sw, bend, three([1, 1, 1], [.60, .655, .765], [.17, .215, .315]), [...three([.82, .88, .95], [.52, .60, .78], [.12, .16, .26]), .5 * (1 - .5 * night)], deep, thin, soft_('sea'));
    // the land goes with the light
    if (land) drawLand(s, day.map((v, i) => mix(v, [.10, .15, .26][i], ss(span(s, .06, .40)))));
  }

  // The match cut, x seconds in.
  const space = [.0196, .0314, .0471], forest = [15 / 255, 33 / 255, 27 / 255];
  function ground(k) { const c = space.map((v, i) => mix(v, forest[i], k)); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  function cardAt(t, m, { size = [cardBox[2], cardBox[3]], r = 6, at = [0, 0, 1, 1], sharp = -.4, open = null, map = [0, 0, 1, 1], shade = 0, alpha = 1 }) {
    const { p, u } = prog.card; gl.useProgram(p); over(); bind(0, t); gl.uniform1i(u.t, 0); bind(1, tex.isle || tex.none); gl.uniform1i(u.f, 1);
    gl.uniformMatrix4fv(u.m, false, m); gl.uniform4f(u.at, ...at); gl.uniform2f(u.pad, 1.5 / size[0], 1.5 / size[1]); gl.uniform4f(u.box, size[0], size[1], r, sharp); gl.uniform2f(u.shade, .38 * shade, .08 * shade);
    gl.uniform4f(u.fbox, ...ISLE.field); gl.uniform4f(u.open, ...(open || [0, 1, 0, 0])); gl.uniform4f(u.map, ...map); gl.uniform3f(u.deep, ISLE.deep[0], ISLE.deep[1], alpha);
    gl.bindVertexArray(buf.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function drawMatch(x) {
    if (!tex.card0) bake(0);                                // (asked for before the page had a moment to spare for it)
    const e = go_(x, DV.dive[0], DV.dive[1], 2.2, 2.4), ring = span(x, DV.dark[0], DV.dark[1]), g = ss(span(x, DV.ground[0], DV.ground[1]));
    ground(g);
    const cam = dive(x), A = isleOn(cam, ss(span(e, .55, 1)));     // the photograph's px to the window's, as the island lies
    // the pull-back: where the photograph is by now, of where it was at the match
    const G = dolly(eveK0, eveRect, go_(x, DV.pull[0], DV.pull[1], 1.9, 3.1)), k = G[2] / eveK0[2], ax = G[0] - eveK0[0] * k, ay = G[1] - eveK0[1] * k;
    const [a, b, c, d, tx, ty] = [A[0] * k, A[1] * k, A[2] * k, A[3] * k, A[4] * k + ax, A[5] * k + ay], sc = Math.hypot(a, b);
    if (ring < 1) drawGlobe(cam, { ring: Math.max(1e-4, ring), edges: 1 - ss(ring), sun: SUN[2], q: mix(-.1, 1, span(goldC, GOLD[0], GOLD[1])), routes: 1 - ss(span(x, DV.routes[0], DV.routes[1])) });
    const w = span(x, DV.open[0], DV.open[1]);
    if (w < .5) {
      const { p, u } = prog.isle, [fx, fy, fw, fh] = ISLE.field, m = 60; gl.useProgram(p); over(); bind(0, tex.isle || tex.none); gl.uniform1i(u.f, 0);
      gl.uniformMatrix4fv(u.m, false, atAff(a * (fw + 2 * m), b * (fw + 2 * m), c * (fh + 2 * m), d * (fh + 2 * m), a * (fx - m) + c * (fy - m) + tx, b * (fx - m) + d * (fy - m) + ty));
      gl.uniform4f(u.at, fx - m, fy - m, fw + 2 * m, fh + 2 * m); gl.uniform2f(u.pad, 0, 0); gl.uniform4f(u.fbox, ...ISLE.field); gl.uniform3f(u.gold, ...GOLDEN); gl.uniform3f(u.copper, ...ISLE.copper);
      gl.uniform4f(u.k, 1 / (sc * td), ss(span(x, DV.copper[0], DV.copper[1])), .55 * (1 - ss(span(x, .10, DV.copper[1]))), tex.isle ? ss(span(x, 0, .06)) * soft_('isle') : 0);
      gl.bindVertexArray(buf.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (x < DV.swap[0]) return;
    // As a power (even to the eye), slow to leave the island and fastest as it leaves the window. Over the copper it shows only
    // the flag's, never its cloth's edge; then it grows outward as well as larger, so it always holds the whole island.
    const open = w >= 1 ? null : [Math.pow(eveReach * eveK0[2] / G[2], w * w), 1 / (sc * td), .5 * (1 - ss(w)) * ss(w * 8), 1.6 * (1 - ss(span(x, DV.swap[1] - .02, DV.open[0] + .02))) - 10 * ss(span(w, 0, .25))];
    const [cx, cy, cw, ch] = cardBox, [fx, fy, fw, fh] = cardFrame, q = EVE.W / eveRect[2], alpha = ss(span(x, DV.swap[0], DV.swap[1])), s2 = G[2] / eveRect[2], ox2 = G[0] - (eveRect[0] - cx) * s2, oy2 = G[1] - (eveRect[1] - cy) * s2;
    if (w > 0) {
      if (w >= 1 && tex.shadow) pic(tex.shadow, at2(ox2 - SHADE_M * s2, oy2 - SHADE_M * s2, (cw + 2 * SHADE_M) * s2, (ch + 2 * SHADE_M) * s2), [0, 0, 1, 1], [1, 1, 1, ss(span(x, DV.open[1], DV.open[1] + .12))]);
      cardAt(tex.card0, at2(ox2, oy2, cw * s2, ch * s2), { size: [cw * s2, ch * s2], r: 6 * s2, open, map: [(cx - eveRect[0]) * q, (cy - eveRect[1]) * q, cw * q, ch * q] });
    }
    // the photograph itself, in its frame on the postcard
    const u0 = (cx + fx - eveRect[0]) * q, v0 = (cy + fy - eveRect[1]) * q, uw = fw * q, vh = fh * q;
    cardAt(tex.shot0 || tex.nail0, atAff(a * uw, b * uw, c * vh, d * vh, a * u0 + c * v0 + tx, b * u0 + d * v0 + ty), { size: [uw * sc, vh * sc], r: 2 * s2, at: [u0 / EVE.W, v0 / EVE.H, uw / EVE.W, vh / EVE.H], sharp: tex.shot0 ? -.6 : 0, open, map: [u0, v0, uw, vh], alpha });
    if (w > 0) drawPlane(...stampOn(ox2, oy2, s2));
  }
  // the plane in its stamp, on a postcard laid at (x, y) and k as large; and the plane anywhere: where, how it heads, how large,
  // its colour, how far off the page (its shadow)
  const stampOn = (x, y, k) => [x + (stampAt[0] + stampAt[2] / 2) * k, y + (stampAt[1] + stampAt[3] / 2) * k, -38, .92 * stampAt[3] / 52 * k, [217, 174, 58], 0];
  function drawPlane(x, y, turn, k, rgb, high) {
    const r = 128 / PLANE_K * k, c = Math.cos(turn * DEG) * 2 * r, s = Math.sin(turn * DEG) * 2 * r, put = (X, Y) => atAff(c, s, -s, c, X - (c - s) / 2, Y - (s + c) / 2);
    over();
    if (high > .01) pic(tex.planeS, put(x, y + (3 + 4 * k) * high), [0, 0, 1, 1], [1, 1, 1, .42 * high]);
    pic(tex.plane, put(x, y), [0, 0, 1, 1], [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 1]);
  }

  // The turn, x seconds in: Youth Exchanges away to edge on, quickening, and Training Courses from edge on to rest, slowing,
  // from the speed the other left it at, about the postcard's upright middle, seen from 2000 px.
  const M3 = new Float32Array(16);
  function turned(ry, z, sc, x, y, w, h) {
    // the unit square to (x, y, w, h) on the postcard, that turned about its middle; what is nearer is larger
    const c = Math.cos(ry * DEG) * sc, s = Math.sin(ry * DEG) * sc, X0 = cardBox[0] + cardBox[2] / 2, Y0 = cardBox[1] + cardBox[3] / 2, u0 = cardBox[0] + x - X0, v0 = cardBox[1] + y - Y0;
    // on the window: (X0 + (u c) / q, Y0 + v sc / q), q = 1 - (z - u s) / 2000, u = u0 + a w, v = v0 + b h
    const q0 = 1 - (z - u0 * s) / 2000, qa = w * s / 2000;
    const kx = 2 / W, ky = -2 / Hh, X = X0 * kx - 1, Y = Y0 * ky + 1;
    M3.fill(0);
    M3[0] = kx * c * w + X * qa; M3[1] = Y * qa; M3[3] = qa;
    M3[4] = 0; M3[5] = ky * sc * h; M3[7] = 0;
    M3[12] = kx * c * u0 + X * q0; M3[13] = ky * sc * v0 + Y * q0; M3[15] = q0;
    return M3;
  }
  function drawTurn(x) {
    if (!tex.card1) bake(1);
    ground(1);
    // one turn of half a circle, quickest where it is edge on and only as quick there as it has to be
    const th = 180 * go_(x, SL.turn[0], SL.turn[1], 1.7, 2.6), away = th < 90, ry = away ? -th : 180 - th, shade = Math.abs(Math.sin(ry * DEG)), z = 30 * shade, sc = 1 - .05 * shade, i = away ? 0 : 1, [, , cw, ch] = cardBox, [fx, fy, fw, fh] = cardFrame;
    if (Math.abs(ry) < 89.9) {
      const M = SHADE_M; if (tex.shadow) pic(tex.shadow, turned(ry, z, sc, -M, -M, cw + 2 * M, ch + 2 * M));
      cardAt(tex['card' + i], turned(ry, z, sc, 0, 0, cw, ch), { shade });
      const im = prints[i], ph = fw * MORN.ar, top = -parseFloat(im.style.top) || 0;
      cardAt(tex['shot' + i] || tex['nail' + i], turned(ry, z, sc, fx, fy, fw, fh), { size: [fw, fh], r: 2, at: [0, top / ph, 1, fh / ph], sharp: tex['shot' + i] ? -.6 : 0, shade });
    }
    // the plane: off its stamp at once, gold to the sun's, round and back near, across, and out
    if (turnWay && x < SL.fly) {
      const [X, Y, turn] = turnWay(x), up = ss(span(x, 0, .22)), k = desk ? cardK : 1, c = ss(span(x, .02, .20)), s0 = .92 * stampAt[3] / 52;
      drawPlane(X, Y, turn, mix(s0, desk ? 2.4 * k : 2, up), [mix(217, 244, c), mix(174, 211, c), mix(58, 94, c)], up);
    }
  }

  // ── "What you gain", and the road ─────────────────────────────────
  // gain.js makes the first: its canvas over the title, its pictures, the plane, the line and their motion; start.js the second,
  // on the same canvas. Here: when they are fetched, what they are told of the window, and their clock.
  let G = null, gainT = 0, startReady = false, landing = false;
  const gainWin = () => ({ W, H: Hh, foot: svhFoot(), desk, dpr, ease, card: cardBox, frame: cardFrame });
  const scripts = Promise.all([import('./gain.js'), import('./start.js')].map((p) => p.then((m) => ({ m }), (err) => ({ err }))));
  // its canvas and its programs, while the hero's own pictures are on their way
  async function openGain() {
    const [gain, start] = await scripts;
    if (gain.err) throw gain.err;
    if (LAST < 4) return null;                              // the film has been given up meanwhile
    G = gain.m.default({ section: gained, send, twice, paint: (i, photo, k) => paint(cards[i], photo ? seenAs(i) : null, k), calm, glopt: GLOPT, end: GN.end, pace: PACE[3] });
    G.stage(gainWin(), laid);
    return start;
  }
  // and its pictures, in their turn
  function loadGain(opened) {
    return opened.then((start) => {
      const line = G.load(gainWin()), road = start.err ? Promise.reject(start.err) : G.follow(start.m.default, started, ST.end);
      road.catch(() => {});
      return line.then(() => {
        // arriving straight at it (a reload lower down the page) it comes in softly
        if (S > STOPS[3] + .05 && !landing) film.classList.add('is-late');
        wake();
        return road.then(() => { startReady = true; landed(true); wake(); }, (err) => { console.error('film:', err); landed(false); if (LAST > 4) endAt(4); wake(); });
      });
    }).catch(noGain);
  }
  function noGain(err) {
    console.error('film:', err); landed(false); if (G) G.undo(); G = null; if (LAST > 3) endAt(3);
    flag(html, 'is-day', false); flag(html, 'is-road', false);        // (arriving at the end, these were set for it)
    wake();
  }
  // Arriving straight at the last stop, its still stands there until it can be drawn, and gives way to it.
  const layStill = (r) => { if (r && r.W === W && r.H === Hh) for (const k of ['at', 'size']) started.style.setProperty('--still-' + k, r[k]); };
  function land() {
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
    if (!G) return;
    clearTimeout(gainLay);
    if (!G.ready) { G.lay(gainWin()); return; }
    gainLay = setTimeout(() => { if (G) { G.lay(gainWin()); wake(); } }, 120);
  }

  // ── state the page reads ──────────────────────────────────────────
  const flags = {};
  const flag = (el, name, on) => { if (flags[name] === on) return; flags[name] = on; el.classList.toggle(name, on); };
  const css = {}, set1 = (el, key, name, v) => { if (css[key] === v) return; css[key] = v; el.style[name] = v; };
  let heroReady = false, lampsAt = 0, goldC = 0, duskC = 0, drawn = '';
  // asked on while the hero's reading matter is still coming in, it goes from where it is
  function stepOut() {
    for (const el of hero.querySelectorAll('.hero__eyebrow, .hero__deck, .hero__cta')) for (const a of el.getAnimations ? el.getAnimations() : []) {
      if (a.animationName !== 'rise') continue;
      const { opacity, transform } = getComputedStyle(el); a.cancel();
      el.style.opacity = opacity; el.style.transform = transform; void getComputedStyle(el).opacity; el.style.opacity = el.style.transform = '';
    }
  }

  function step(now, dt) {
    follow(dt);
    const kp = 1 - Math.exp(-dt / .27);                     // the pointer's drift, at the same rate at any refresh rate
    mx += (mxT - mx) * kp; my += (myT - my) * kp;
    if (Math.abs(mxT - mx) + Math.abs(myT - my) < .002) { mx = mxT; my = myT; }
    if (enterAt && enter < 1) enter = clamp((now - enterAt) / 1350, 0, 1);

    // The hero's reading matter steps out as the take-off starts and comes back as it lands, once the title, rising from behind
    // the land, has passed the place where it stands. The title sets, from rest, quickening, until the cloud's horizon has it.
    // The photograph's sky stands still, night coming down over it: nothing as large as the window moves in the page, and
    // nothing of the hero is given a layer of its own.
    const deep = S > .10 || (S > .004 && (goal > 0 || frozen != null));
    if (deep && !flags['is-deep']) stepOut();
    flag(hero, 'is-deep', deep);
    set1(titleEl, 'title', 'transform', S > 0 ? `translate(0, ${(TITLE_SET * Hh * Math.pow(span(S, T.title[0], T.title[1]), 1.55)).toFixed(1)}px)` : '');
    // once the sky over us is dark, the photograph's and the title are not seen again until it comes back
    flag(film, 'is-earth', S > T.dark[1] + .02);
    // "What we do": from where its sky is dark, until the film is asked on or back
    flag(orbit, 'is-words', (goal === 1 || frozen != null) && S >= T.words && S < STOPS[1] + .12);
    // Its own clock runs from the words' arrival, and starts again from the hero.
    if (S < .02) goldC = duskC = 0;
    else if (S >= T.words && S <= STOPS[1] + .1) { goldC = frozen != null ? frozenAfter : Math.min(GOLD[1] + .01, goldC + (lampsAt ? dt : 0)); duskC = frozen != null ? frozenAfter : Math.min(DUSK, duskC + dt); }

    // At rest a postcard is the page's own, its words text like any other; while the film moves, the canvas's picture of it.
    const own2 = S === STOPS[2] && LAST >= 2 && shown(0), own3 = S === STOPS[3] && LAST >= 3 && shown(1), gx = S - STOPS[3], past = LAST > 3 && gx > 0 && !!G && G.ready;
    flag(evening, 'is-own', own2);
    flag(course, 'is-own-3', own3 || (past && gx < .010));
    set1(canvas, 'canvas', 'visibility', own2 || own3 || past ? 'hidden' : '');
    // the page's ground is the forest's green once it is most of what is round the photograph (Safari's bars too)
    flag(html, 'is-forest', S > STOPS[1] + (DV.ground[0] + DV.ground[1]) / 2);
    if (LAST > 3) {
      gainT = frozen != null ? gx + (gx > GN.end - 1e-3 ? frozenAfter : 0) : gx > 0 ? gainT + dt : 0;
      flag(html, 'is-day', gx > GN.day && (landing || past));
      flag(html, 'is-road', landing || (LAST > 4 && startReady && S > STOPS[4] + G.open));
    }
    // the bar: ink on the hero's sky and the road's, light on all between
    flag(html, 'is-orbit-dark', S > .135 && !flags['is-road']);
    // The footer is the last thing the last stop says. Until it is there its links are not to be reached, nor what lies
    // under a film that holds the page.
    flag(html, 'is-foot', landing || (LAST > 4 && startReady && S > END - .30));
    // the next stop's sky, and the last one's, painted while he reads here
    flag(gained, 'is-near', LAST > 3 && !!G && G.ready && S === STOPS[3]); flag(started, 'is-next', LAST > 4 && startReady && S === STOPS[4]);
    // Contact: its files while he is at the stop before, itself once he has come to the last: laid under the film any sooner, with its
    // photographs, it took its tenths of a second out of the way there.
    if (LAST > 4 && !under && !thrift && startReady && S >= STOPS[4]) { near(); if (S === END) ready(); }
    const shut = LAST > 4 ? !flags['is-foot'] : held(); if (footEl && footEl.inert !== shut) footEl.inert = shut;
    flag(html, 'is-held', held());
  }

  // ── a frame ───────────────────────────────────────────────────────
  // true while there is something more to draw of its own accord
  function draw() {
    const gx = S - STOPS[3];
    if (LAST > 3 && G) { if (gx > 0 && G.ready && !(LAST > 4 && !startReady && S > STOPS[4] + .05)) return G.draw(gx, gainT, mx, my); G.hide(); if (gx > 0) return false; }
    if (S <= 0 || S >= T.land[1] || frozen != null) landIn = heroReady;
    if (css.canvas === 'hidden') { drawn = ''; return false; }
    if (S <= 0 && !heroReady) { if (drawn !== 'bare') onto(1); drawn = 'bare'; return false; }   // (nothing but its sky)
    const inFirst = S <= STOPS[1] + 1e-6, playing = S >= T.words && S <= STOPS[1] + .1 && (goldC < GOLD[1] || duskC < DUSK || (lampsAt && lit() < 1));
    const key = [S, inFirst ? mx : 0, inFirst ? my : 0, enter, goldC, duskC, lampsAt ? lit() : 0, tick0].join();
    if (key === drawn) return playing;
    drawn = key;
    const q = moving ? ease : 1;
    onto(q);
    if (S <= 0) drawLand(0);
    else if (S <= STOPS[1]) drawTakeoff(S);
    else if (S <= STOPS[2]) drawMatch(S - STOPS[1]);
    else drawTurn(S - STOPS[2]);
    done(q);
    if (q < 1) drawn = '';                                  // (at rest, again, with every pixel)
    return playing;
  }
  let tick0 = 0;                                             // counts what has come to the card since

  // Each program is drawn once, into one pixel, before there is anything to see, so that the driver has it built before it is
  // needed and not under the reader's hand. (What it is drawn with does not matter: only the program and how it is blended.)
  function warm() {
    gl.viewport(0, 0, 1, 1);
    for (const [name, vao, n, blend] of [['globe', 'tri', 3, over], ['globe', 'tri', 3, null], ['cloud', 'strip', 4, over], ['pic', 'rect', 4, over], ['isle', 'rect', 4, over], ['card', 'rect', 4, over], ['arc', 'arc', 3, () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }]]) job('warm ' + name, () => {
      if (blend) blend(); else gl.disable(gl.BLEND);
      gl.useProgram(prog[name].p); for (let i = 0; i < 4; i++) bind(i, tex.none);
      gl.bindVertexArray(buf[vao]); gl.drawArrays(n === 4 ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, n); drawn = '';
    });
  }
  // Then its heaviest frame is drawn whole, out of sight, and timed. A card that would need more than half of a sixtieth of a
  // second for it draws what moves with fewer pixels, as many as it has the time for.
  async function trial() {
    if (frozen != null) return;
    let best = 1e3;
    for (let i = 0, looks = 0; i < 4 && best > 8 && looks < 40; looks++) {
      await calm();
      if (moving || !heroReady) continue;
      i++;
      const t0 = performance.now(), { f, w, h } = surface(canvas.width, canvas.height);
      tw = w; th = h; td = dpr; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); drawTakeoff(.31); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      while (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < 200) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      gl.deleteSync(mark); best = Math.min(best, performance.now() - t0);
    }
    if (best > 999) return;
    gl.deleteTexture(small.t); gl.deleteFramebuffer(small.f); small = null; drawn = '';
    ease = best > 8 ? clamp(Math.sqrt(7 / best), .5, 1) : 1; cardMs = best;
    if (ease < 1 && G) G.lay(gainWin());
  }
  let cardMs = 0;

  // ── ?debug=film: what the device itself measures, for a screenshot from the phone ──
  // Frame times are only those while the film moves; a long frame is one that missed at least one refresh at 60 Hz.
  const diag = query.get('debug') === 'film' ? (() => {
    const el = document.createElement('pre');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99;margin:0;padding:6px 8px;font:11px/1.4 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.66);pointer-events:none;white-space:pre-wrap;max-width:calc(100vw - 12px);border-radius:4px';
    const names = ['', 'take-off', 'match', 'turn', 'plane', 'road'], acts = names.map(() => []), jobs = [], longs = [];
    const pct = (a, q) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
    let asked1 = 0, words = [];
    const act = () => { let i = 1; while (i < 5 && S > STOPS[i]) i++; return i; };
    const paint1 = () => {
      if (!el.isConnected) document.body.appendChild(el);
      const x = gl.getExtension('WEBGL_debug_renderer_info');
      el.textContent = [`${x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)} · canvas ${canvas.width}×${canvas.height} · dpr ${dpr.toFixed(2)} of ${(window.devicePixelRatio || 1).toFixed(1)} · the heaviest frame ${cardMs.toFixed(1)} ms${ease < 1 ? ', so ' + ease.toFixed(2) + ' while it moves' : ''}`,
        names.slice(1).map((n, i) => { const a = acts[i + 1]; return a.length ? `${n}: ${a.length} frames · p50 ${pct(a, .5).toFixed(0)} · p95 ${pct(a, .95).toFixed(0)} · worst ${Math.max(...a).toFixed(0)} ms · ${a.filter((v) => v > 25).length} late` : ''; }).filter(Boolean).join('\n'),
        `S ${S.toFixed(2)} · goal ${goal} · waiting ${queue.length + line.length + asked.size} · gain ${G && G.ready ? 'in' : '–'} · road ${startReady ? 'in' : '–'}`,
        words.length ? 'from scroll to words: ' + words.slice(-6).join(' · ') + ' ms' : '', longs.length ? 'late: ' + longs.join(' | ') : '', jobs.length ? 'heavy: ' + jobs.slice(-8).join(' · ') : ''].filter(Boolean).join('\n');
    };
    setInterval(() => { if (!moving) paint1(); }, 300);
    return {
      job(name, ms) { if (ms > 4) jobs.push(`${name} ${ms.toFixed(0)}`); },
      asked() { asked1 = performance.now(); },
      frame(dt) { if (moving) { acts[act()].push(dt); if (dt > 25) { longs.unshift(`${dt.toFixed(0)}@${S.toFixed(2)}`); longs.length = Math.min(longs.length, 5); } } if (asked1 && resting()) { words.push(Math.round(performance.now() - asked1)); asked1 = 0; } },
    };
  })() : null;

  // ── the loop ──────────────────────────────────────────────────────
  // It runs only while something moves or is on its way: at rest the page costs nothing.
  let raf = 0, visible = true, lastNow = 0, away = 0, usual = 1 / 60;        // away: how much of the time since the last step of a wheel went on frames that took too long
  function tick(now) {
    raf = 0;
    const gap = lastNow ? now - lastNow : 0, real = gap > 0 && gap < 400 ? gap / 1000 : 1 / 60, dt = Math.min(.05, real, Math.max(.024, usual * 1.7)), was = S;
    // A frame that comes late once is a little time lost: made good, it was a leap and then a hurry. Where they are all late, it is made good.
    if (moving) { debt = Math.min(.4, debt + Math.max(0, Math.min(real, usual * 1.15) - dt)); usual += (Math.min(real, .1) - usual) * .12; }
    lastNow = now;
    if (gap > 50) away += gap;
    step(now, dt);
    moving = was !== S;
    if (diag && gap) diag.frame(gap);
    const n = pump();
    if (n) tick0++;
    const more = draw();
    const on = more || moving || S !== reach(STOPS[goal]) || (enterAt && enter < 1) || mx !== mxT || my !== myT || queue.length || (frozen != null && (asked.size || line.length || n));
    if (visible && on && !raf) raf = requestAnimationFrame(tick);
    if (!raf) lastNow = 0;
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(tick); }

  // ── wiring ────────────────────────────────────────────────────────
  // The words never wait on the photograph: they arrive as soon as their own two typefaces have. The hand that writes on the
  // postcards is a third.
  const face = (...fonts) => (document.fonts && document.fonts.load ? Promise.all(fonts.map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve());
  const type = face('740 60px Archivo', '460 17px "Atkinson Hyperlegible Next"'), hands = Promise.all([type, face('500 30px Caveat', '500 30px "Caveat Lines"')]);
  const live = () => { hero.classList.add('is-live'); if (!glOK) return; if (S <= 0) calmAt = Math.max(calmAt, performance.now() + 1150); layout(); wake(); };
  Promise.race([type, new Promise((r) => setTimeout(r, 900))]).then(live);
  if (!initGL()) { still(); hands.then(handAll); return; }   // no WebGL 2, or nothing to run it on: the stylesheet's stills stand
  glOK = true;
  film.classList.add('is-act');
  html.classList.add('is-whole');                           // all of the page is in the film: its footer lies on the last stop
  html.classList.remove('is-coming');
  requestAnimationFrame(() => requestAnimationFrame(() => film.classList.add('is-set')));
  cards.forEach((c, i) => { const f = c.querySelector('.card__frame'); f.style.backgroundImage = `url(${NAIL[i]})`; f.appendChild(prints[i]); });
  if (frozen != null) html.classList.add('is-film-frozen');
  layout();
  // Arriving lower down the page (a reload, the back button), or back from where its last button leads, the film is already
  // at its end.
  const came = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  window.addEventListener('pagehide', () => { if (frozen == null && !gone) try { history.replaceState({ ...history.state, atEnd: !held(), road: G && G.still }, ''); } catch (e) {} });
  if (frozen != null) { S = frozen; goal = goalAt(frozen); }
  else if (window.scrollY > 4 || (came && history.state && (came.type === 'back_forward' ? history.state.atEnd : history.state.back))) { goal = LAST; S = END; goldC = GOLD[1] + .01; duskC = DUSK; land(); }

  // ── what is fetched, in the order it is needed ────────────────────
  tex.none = lay2(gl, Object.assign(document.createElement('canvas'), { width: 1, height: 1 }));
  tex.plane = lay2(gl, planePic(false)); tex.planeS = lay2(gl, planePic(true));
  nails.forEach((im, i) => im.decode().then(() => { tex['nail' + i] = lay2(gl, im); }, () => {}));
  // What needs no picture of the hero's does not wait for them: every program drawn once, the postcards laid and painted, the
  // line's canvas made.
  warm();
  const laid = Promise.all([hands, stampPic()]).then(() => { handsIn = true; layCards(); layGain(); }), opened = openGain();
  opened.catch(() => {});
  const set = W * cfg.zoom * dpr > 1950 ? 'd' : 'm', wide = W * dpr > 1600, plate = wide ? '' : '-m';
  const skyReady = new Promise((res) => { const i = new Image(); i.onload = () => { sky.src = i.src; (sky.decode ? sky.decode() : Promise.resolve()).then(res, res); }; i.onerror = res; i.src = `planes/${set}/sky.jpg`; });
  const as = (name) => (r) => { const was = tex[name]; tex[name] = r.t; if (was) gl.deleteTexture(was); else cameAt[name] = performance.now(); drawn = ''; wake(); return r; };
  // First the hero's own. The rest, in the order the film needs it, once those are in, or as soon as the film is asked on without
  // them. Arriving at the end, the road first of all.
  const first = landing ? opened.catch(() => {}) : Promise.resolve();
  const heroIn = first.then(() => Promise.all(ORDER.map((k) => send(gl, `planes/${set}/${k}.webp`, { how: 'alpha' }).then(as(k))).concat(skyReady))).then(() => {
    heroReady = true;
    if (S > .02) enter = 1; else { enterAt = performance.now(); calmAt = Math.max(calmAt, enterAt + 1350); }   // arriving further on: no entrance to sit through
    window.__film = { state: () => ({ S, Sv, goal, STOPS, END, T, DV, SL, W, Hh, dpr, scale, horizonY, w: canvas.width, h: canvas.height, held: held(), heroReady, ease, cardMs, clouds: !!tex.sea, lamps: !!lampsAt, isle: !!tex.isle, shots: [!!tex.shot0, !!tex.shot1], own: [shown(0), shown(1)], baked: baked === bakeN && baked > 0, goldC, duskC, settled, match, eveRect, eveK0, eveReach, cardBox, cardFrame, queue: queue.length, waiting: line.length + asked.size, busy: !!raf, flags: { ...flags }, gain: G ? { ready: G.ready, x: S - STOPS[3], clock: gainT } : null, start: { ready: startReady, open: G ? G.open : 0 } }), gain: () => G, limb: (s) => limb(climb(s), W / 2), tex };
    // a held film (?film=) can be moved to another point without a reload
    if (frozen != null) window.__film.seek = (x, a) => { frozen = +x; if (a != null) frozenAfter = +a; goal = goalAt(frozen); drawn = ''; wake(); };
    rest();
    wake();
  });
  heroIn.catch((err) => { console.error('film:', err); if (goal < 1) giveUp(); });      // (the reader is further on: the hero stays without its land)
  let restAsked = false;
  function rest() {
    if (restAsked) return;
    restAsked = true;
    const line = landing ? loadGain(opened) : null;
    first.then(() => {
      // the clouds and the Earth
      later(send(gl, `clouds/sea${plate}.webp`, { how: 'alpha' }).then(as('sea')));
      const lamps = { how: 'lum', sharp: true };
      const sky2 = Promise.all([send(gl, 'earth/eu-night-m.webp', lamps).then(as('night')), send(gl, 'earth/g-night.webp', lamps).then(as('far2')), send(gl, 'earth/land.webp', { sharp: true }).then(as('dim')), send(gl, 'earth/arrive.webp', { mips: false }).then(as('arrive'))]).then(() => { lampsAt = performance.now(); drawn = ''; wake(); }); later(sky2);
      // the island, and the two photographs, for the canvas and for the page's own postcards
      later(send(gl, 'evening/isle.json', { how: 'field' }).then(as('isle')));
      [['evening/photo-s.webp', wide ? 'evening/photo-l.webp' : 'evening/photo-m.webp'], ['rooms/course-s.webp', 'rooms/course.webp']].forEach(([little, full], i) => later(twice(gl, little, full, { blob: true, sharp: true }, (t, r) => {
        tex['shot' + i] = t;
        const im = new Image(); im.src = r.blob ? URL.createObjectURL(r.blob) : full;
        later(im.decode().then(() => { prints[i].src = im.src; return prints[i].decode(); }).then(() => { prints[i].dataset.in = '1'; if (i) paperSoon(0); wake(); }));
      })));
      later(Promise.all([sky2, heroIn]).then(trial));
      // the plane, the line and the road; and then everything that has come small, whole
      (line || loadGain(opened)).then(() => { fuller.forEach((f) => f()); if (wide) later(send(gl, 'earth/eu-night.webp', { ...lamps, low: true }).then(as('night'))); });
    }).catch((err) => console.error('film:', err));
  }
  if (landing) rest();
  // ── on to Contact ─────────────────────────────────────────────────
  // Contact is where the last stop sends him, and from there it is no other page but the same one going on: while he reads there, or at
  // the stop before, Contact is laid under the film and made ready (contact/contact.js), and when he presses its button nothing is waited for. Until then, and
  // from any other place, its link is a link; whoever comes near one has its page asked for beforehand.
  const last = started.querySelector('.start__cta'), toContact = [...document.querySelectorAll('a[href$="/contact/"]')], there = () => /\/contact\/$/.test(location.pathname);
  const abs = (u) => new URL(u, last.href).href, thrift = !!(navigator.connection && navigator.connection.saveData);
  let asked2 = null, under = null, lane = null;             // its page as it came; its being made ready; and ready
  const contactPage = () => (asked2 = asked2 || fetch(last.href, { priority: 'low' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('contact: ' + r.status)))).then((t) => {
    const doc = new DOMParser().parseFromString(t, 'text/html');
    for (const e of doc.querySelectorAll('[srcset]')) e.setAttribute('srcset', e.getAttribute('srcset').replace(/[^\s,]+(?=\s+\d+w)/g, abs));
    for (const e of doc.querySelectorAll('.scene [src]')) e.setAttribute('src', abs(e.getAttribute('src')));
    return doc;
  }));
  function near() {
    if (thrift || asked2) return;
    contactPage().then((doc) => {
      for (const e of doc.querySelectorAll('link[rel="stylesheet"], link[rel="preload"], script[src], .letter img')) { const u = abs(e.getAttribute('href') || e.getAttribute('src')); if (!performance.getEntriesByName(u).length) fetch(u, { priority: 'low' }).catch(() => {}); }
      near.pic = document.importNode(doc.querySelector('picture'), true);
    }).catch(() => { asked2 = null; });
  }
  toContact.forEach((a) => ['pointerenter', 'touchstart', 'focus'].forEach((n) => a.addEventListener(n, near, { once: true, passive: true })));
  // It is made ready piece by piece while nothing at all moves, not even what swings or glides on its own clock at the stop: some of the
  // pieces take a tenth of a second, and the plane would stand still in the air for it. Pressed meanwhile (hurry), nothing is waited for.
  let hurry = false;
  const rested = (n = 2) => new Promise((res) => { let q = 0; const t = performance.now(), look = () => { q = raf || astir() ? 0 : q + 1; if (hurry || q > n || performance.now() - t > 9000) res(); else requestAnimationFrame(look); }; requestAnimationFrame(look); });
  function ready() {
    return (under = under || (async () => {
      const doc = await contactPage(), css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: abs('contact.css') }), box = document.createElement('div');
      await Promise.all([new Promise((res, rej) => { css.onload = res; css.onerror = rej; document.head.appendChild(css); }), document.fonts.load('500 30px Caveat')]);
      await rested(14);
      box.className = 'contact is-under'; box.inert = true; box.append(document.importNode(doc.querySelector('.scene'), true)); document.body.append(box);
      const m = await import(abs('contact.js')); await rested();
      const l = await m.beside(box, rested); await rested(); if (G && G.ready) l.prime(homeward); lane = Object.assign(l, { title: doc.title, box });
      return lane;
    })().catch((e) => { console.info('contact:', e && e.message); return null; }));
  }
  const homeward = { get perch() { return G.perch; }, draw: (t, way, flies) => { G.away(t, way, flies); startWords(t); } };
  const startTitle = [...started.querySelectorAll('.start__title .ln > span')], startRest = [...started.querySelectorAll('.start__lead, .start__cta')];
  // its own words: the title sets behind the mountains it came up from, the rest is gone at once
  function startWords(t) {
    const fall = G.rise * clamp(t / .36) ** 2.2, dim = 1 - clamp(t / .13);
    startTitle.forEach((el) => { el.style.transform = t > 0 ? `translateY(${fall.toFixed(1)}px)` : ''; });
    startRest.forEach((el) => { el.style.opacity = t > 0 ? dim.toFixed(3) : ''; });
  }
  const mark = (on) => {
    html.classList.toggle('is-contact', on);
    for (const a of document.querySelectorAll('.nav ul a')) if (/\/contact\/$/.test(a.pathname) === on && (on || a.pathname === '/v2/')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  };
  let homeTitle = document.title;
  async function onward(push) {
    gone = true; arm(); html.classList.add('is-gone'); if (footEl) footEl.inert = true; film.inert = true;
    if (push) { history.replaceState({ ...history.state, atEnd: true, road: G.still }, ''); history.pushState({ contact: true }, '', last.href); }
    document.title = lane.title; setTimeout(() => { if (gone) mark(true); }, 190);
    await lane.come(homeward);
    if (!gone) return;
    film.style.visibility = 'hidden';
    const h = lane.box.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  async function homewards(quick) {
    film.style.visibility = ''; document.title = homeTitle; gone = false; const mine = ++trip;
    setTimeout(() => { if (mine === trip) mark(false); }, quick ? 0 : 420);
    if (quick) lane.stand(false); else await lane.leave(homeward);
    if (mine !== trip) return;
    startWords(0); G.stay(); html.classList.remove('is-gone'); film.inert = false; if (footEl) footEl.inert = !flags['is-foot']; arm(); wake();
  }
  let trip = 0;
  toContact.forEach((a) => a.addEventListener('click', async (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || gone || !(LAST > 4 && startReady && S === END && G && G.ready)) return;
    e.preventDefault();
    // (not ready yet, it is waited for with everything still at rest: nothing sets off that cannot go on)
    if (!lane) { hurry = true; const t = performance.now(); last.classList.add('is-asked'); await Promise.race([ready(), new Promise((res) => setTimeout(res, 2600))]); last.classList.remove('is-asked'); if (!lane) { location.href = a.href; return; } if (diag) diag.job('contact', performance.now() - t); }
    if (S === END && !gone) { trip++; onward(true); }
  }));
  window.addEventListener('popstate', (e) => {
    if (there() === gone) return;
    if (gone) homewards(e.hasUAVisualTransition); else if (lane && S === END) { trip++; onward(false); } else location.reload();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted && G && !gone) { G.stay(); wake(); } });
  // Without the hero's own pictures there is no film: all it has done to the page is undone, and the sections stand as stills.
  function giveUp() {
    LAST = goal = 0; END = S = 0; heroReady = false; arm();
    if (G) { G.undo(); G = null; }
    prints.forEach((im) => im.remove());
    [canvas, sky, titleEl, ...cards, ...cards.flatMap((c) => [...c.querySelectorAll('[style]')])].forEach((el) => el.removeAttribute('style'));
    film.classList.remove('is-act', 'is-set', 'is-earth', 'is-close'); html.className = 'js'; for (const el of [hero, orbit, evening, course]) el.classList.remove('is-deep', 'is-words', 'is-own', 'is-own-3');
    if (footEl) footEl.inert = false;
    still();
  }

  // ── the one scroll's listeners ───────────────────────────────────
  // While the film holds the page (at every stop but the last, and all through what plays between them) a scroll of any kind is
  // caught and is one step, at once: on to the next stop, or back one; one turned the other way turns the film round where it is.
  // A step is taken once, and the rest of the same scroll is not another: on a wheel a new scroll is one that starts after a
  // pause, or a push inside the momentum of the last (its steps grow again after they had died down), or a wheel still being
  // turned as hard over half a second later; on a finger it is the finger put down again; on a key each press. At the last stop
  // a scroll up at the page's top plays the film back. The catching listeners are armed only while they can matter, so the
  // page's own scrolling never waits on them.
  const zoomed = () => window.visualViewport && window.visualViewport.scale > 1.01;   // pinched in: a scroll pans
  let wAt = -1e9, wLast = -1e9, wPeak = 0, wLow = 0, wRise = 0, wDir = 0, wSum = 0, wDone = false, wTop = false, touchY = null, touchTop = false, touchDir = 0, armed = false;
  function push(dir) { if (diag) diag.asked(); nudge(dir); }
  function onWheel(ev) {
    if (ev.ctrlKey || zoomed() || gone) return;                     // ctrl and a wheel is the browser's zoom
    // (by when each step was made, not when the page got to it: a busy page must not take one scroll for two)
    const now = ev.timeStamp, dy = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * Hh : ev.deltaY, a = Math.abs(dy), dir = Math.sign(dy);
    if (!a || Math.abs(ev.deltaX) > a) return;
    const holds = held(), back = !holds && window.scrollY <= 0 && dy < 0, gap = now - wAt;
    wAt = now;
    if (!holds && !back) return;
    if (ev.cancelable) ev.preventDefault();
    const notch = ev.deltaMode === 1 || (a >= 40 && Math.abs(ev.wheelDeltaY || 0) >= 120 && ev.wheelDeltaY % 120 === 0), turned = dir !== wDir;
    // How hard it is turned, in px a sixtieth of a second: a page that was busy is handed several of a trackpad's steps as one.
    // And of a pause only so much counts as the page was there for.
    const since = raf && lastNow ? performance.now() - lastNow : 0, hard = notch || gap < 24 ? a : a * 16 / Math.min(gap, 900), paused = gap - away - (since > 50 ? since : 0) > 170;
    away = 0;
    if (paused || turned) { wSum = wPeak = wLow = wRise = 0; wDone = false; wTop = paused; }   // a new turn of the wheel
    wDir = dir;
    // A step at once at rest, or turned the other way. On from a stop it has not reached yet, not for a mouse's notches that
    // are one turn of its wheel, however slowly made.
    const free = turned || resting() || now - wLast > (notch ? 600 : 300);
    const take = () => { wLast = now; wDone = true; wPeak = hard; wLow = wRise = 0; push(dir); };
    if (!wDone) {
      wSum += a; wPeak = Math.max(wPeak, hard);
      // (at the last stop, one that carried the page up from further down has to push on for some way more)
      if (wSum > (back && !wTop ? .3 * Hh : 3) && free) take();
      return;
    }
    if (!wLow) { wPeak = Math.max(wPeak, hard); if (hard < .6 * wPeak) wLow = hard; }        // it grows, then it dies away
    else { wLow = Math.min(wLow, hard); wRise = hard > Math.max(12, 2.2 * wLow) ? wRise + 1 : 0; }
    if ((wRise > 1 && free) || (!wLow && hard >= .8 * wPeak && now - wLast > 620)) take();
  }
  function onTouchStart(ev) {
    touchY = ev.touches.length === 1 ? ev.touches[0].clientY : null;
    touchTop = window.scrollY <= 0;
    touchDir = 0;
  }
  function onTouchMove(ev) {
    if (touchY == null || ev.touches.length !== 1 || zoomed() || gone || (window.isPicking && window.isPicking())) return;      // (isPicking: pages.js)
    const y = ev.touches[0].clientY, dy = touchY - y, holds = held();   // up the screen: the page would scroll down
    if (!holds && !(touchTop && window.scrollY <= 0 && dy < 0)) return;
    if (ev.cancelable) ev.preventDefault();                 // (no rubber band and no pull to refresh)
    // one finger down is one step; brought back the other way it is a step back
    const dir = dy > 9 ? 1 : dy < -9 ? -1 : 0;
    if (dir && dir !== touchDir && (holds || dir < 0)) { push(dir); touchDir = dir; touchY = y; }
    else if (dir && dir === touchDir) touchY = y;
  }
  function onKey(ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || gone) return;
    const el = ev.target;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (ev.shiftKey && ev.key.startsWith('Arrow')) return;   // a selection being stretched, not a scroll
    const down = ['ArrowDown', 'PageDown', 'End'].includes(ev.key) || (ev.key === ' ' && !ev.shiftKey && !(el && /^(A|BUTTON)$/.test(el.tagName)));
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(ev.key) || (ev.key === ' ' && ev.shiftKey);
    if (held()) { if (down || up) { ev.preventDefault(); if (!ev.repeat || resting()) push(down ? 1 : -1); } }
    else if (up && window.scrollY <= 0) { ev.preventDefault(); push(-1); }
  }
  function arm() {
    const want = frozen == null && !gone && (held() || window.scrollY <= 0);
    if (want === armed) return;
    armed = want;
    // a gesture already under way when the listeners arm (momentum arriving at the top) is not one of theirs
    touchY = null; touchTop = false; wTop = false; wAt = performance.now(); wDone = false; wSum = 0;
    const f = want ? 'addEventListener' : 'removeEventListener';
    window[f]('wheel', onWheel, { passive: false });
    window[f]('touchstart', onTouchStart, { passive: true });
    window[f]('touchmove', onTouchMove, { passive: false });
  }
  window.addEventListener('keydown', onKey);
  // the page cannot be scrolled while the film holds it, but a scrollbar can still be dragged: that is a scroll down too
  window.addEventListener('scroll', () => {
    if (held() && window.scrollY > 0) { window.scrollTo(0, 0); push(1); }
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
  for (const q of [mqDesk, mqLow]) q.addEventListener('change', () => { layout(); wake(); });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { drawn = ''; wake(); });
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); heroReady = false; tex = {}; queue.length = 0; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
})();
