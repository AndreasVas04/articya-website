/* ArtiCYa v2 — the film. The hero and "What we do" share one pinned frame and one WebGL canvas, so nothing between
 * them is ever an empty screen and the compositor sees a single surface the whole way down.
 *
 *  1. The hero. One photograph (IMG_4585) cut into five planes whose pixels are the photograph's own. Planes only
 *     rise relative to the plane behind them; at rest the composite is the photograph.
 *  2. The lift-off and the flight. Once the title is under the mountains the land falls away under the view, as one
 *     piece, and behind it plays a film made for the page (design/rebuild/flight): from a sea of cloud under the
 *     hero's own sky, over the cloud as it clears, to Cyprus. Nothing in the photograph is generated or changed; the
 *     film's last frame is our own render of the Earth, which takes over from it with nothing moving (the seam).
 *  3. The ascent. From the seam over Cyprus the view climbs, turns north-west and settles high over the eastern
 *     Mediterranean, Europe out to the horizon at sunset. The words are there from the moment it settles; nothing
 *     more has to be scrolled to see them.
 *  4. The night. The sun goes down across Europe and the lights come on. Cyprus turns gold, routes leave it low over
 *     the ground, and from each landing the gold spreads through Europe's own lights until all of it is lit.
 *
 * The maps are NASA's (tools/earth.py, the sea smoothed by tools/seas.py), the land Natural Earth's
 * (tools/countries.py). The routes carry no names and stand for no list: they say "across Europe", which is what the
 * organisation can vouch for.
 *
 * ?film=2.6 holds the film that many screens in, pinned to the window; &t=12 holds its clock; __film.seek(s) moves a
 * held film without a reload.
 */
(() => {
  'use strict';

  const film = document.querySelector('[data-film]');
  if (!film) return;
  const stage = film.querySelector('.film__stage');
  const canvas = film.querySelector('.film__canvas');
  const hero = film.querySelector('[data-hero]');
  const orbit = film.querySelector('[data-orbit]');
  const sky = film.querySelector('.hero__sky');
  const cta = hero.querySelector('.hero__cta');
  const navEl = document.querySelector('.nav');
  const html = document.documentElement;

  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const query = new URLSearchParams(location.search);
  let frozen = query.has('film') ? +query.get('film') : null;
  const frozenT = query.has('t') ? +query.get('t') : null;
  const DPR = query.has('dpr') ? clampDpr(+query.get('dpr')) : 2;   // ?dpr=3 to compare on a phone
  function clampDpr(x) { return x >= .5 && x <= 4 ? x : 2; }

  // Under reduced motion there is no film: the stylesheet lays both sections out as stills.
  if (reduce) return;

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

  // ── the score, in screens of scroll from the top of the film (the film is end + 1 screens tall: layout()) ──
  // A desktop's title goes under the mountains at 0.60 and a phone's at 0.50; the lift-off waits for it, so everything
  // after the hero starts a tenth of a screen later on a desktop.
  const score = (d) => ({
    hero: .62,                                                // the hero's own act: the planes part and the land climbs over the title
    lift: [.50 + d, .68 + d],                                 // the lift-off: the land falls away under the view, as one piece
    flight: [.50 + d, .84 + d],                               // the flight, behind it: up over the cloud and down onto Cyprus
    ascent: [.84 + d, 1.18 + d],                              // from the seam over Cyprus, up and round to Europe
    words: 1.15 + d,                                          // the words come in as the view settles: by now the limb's
                                                              // glow is well under the stats' labels (7.2:1 at 553 tall)
    night: [1.12 + d, 1.90 + d],                              // the sun goes down across Europe
    gold: [1.20 + d, 1.86 + d],                               // Cyprus, then the routes (q -0.1 .. 1)
    foot: [1.88 + d, 2.03 + d],                               // the lower edge gives way to space as the film lets go
    end: 2.03 + d,
  });
  let T = score(0);
  // The playhead's top speed through each act, in screens a second: a flick hurries the film without jumping it. Just
  // after the seam the crane starts from rest (buildRise), and the pace eases a little with it. It is a pace, not a
  // hold: the page is never stopped, and a film that falls behind the scroll catches up.
  const paceAt = (s) => {
    if (s < T.lift[0]) return 2.4;
    if (s < T.lift[1]) return .6;                            // the land falls at 5 to 10 times the scroll: slower here
    if (s < T.flight[1]) return .95;
    if (s < T.ascent[1]) { const u = span(s, T.ascent[0], T.ascent[1]); return 1.05 - .25 * Math.exp(-(((u - .06) / .10) ** 2)); }
    if (s < T.gold[1]) return .9;
    return 3;
  };
  // The land's common climb answers the first touch: it is quickest as the scroll starts and eases as it reaches the
  // title, so the title goes under the mountains over a third of the act and not in a blink.
  const climb = (p) => 1 - Math.pow(1 - clamp(p, 0, 1), 1.7);

  // ── the hero's photograph ─────────────────────────────────────────
  const META = {
    W: 2880, H: 3840,
    planes: { far: [1299, 1760], ranges: [1376, 1760], valley: [1472, 2287], near: [1586, 3474], fern: [2998, 3840] },
    // the row from which each plane is opaque across its whole width, down to its last row: whatever it covers there is
    // never drawn
    solid: { far: 1466, ranges: 1661, valley: 1705, near: 2229, fern: 3428 },
    sky: { h: 1804, horizon: 1398.5 },
    // the skyline of the far mountains and of the ranges: for each of 96 bands across, the lowest row at which the plane
    // is opaque (design/rebuild/tools/back.py's cut), to tell when the title is wholly under them (hideAt)
    skyline: {
      far: [1315,1323,1328,1337,1341,1347,1347,1352,1357,1359,1358,1360,1364,1363,1369,1371,1368,1370,1372,1381,1385,1391,1394,1393,1392,1388,1389,1395,1395,1395,1392,1391,1392,1389,1392,1393,1391,1388,1387,1388,1392,1393,1400,1401,1405,1402,1400,1406,1408,1408,1405,1410,1414,1414,1422,1424,1428,1430,1433,1431,1422,1417,1411,1408,1408,1400,1408,1409,1417,1420,1423,1425,1433,1434,1444,1451,1458,1463,1462,1460,1455,1454,1458,1458,1451,1451,1447,1442,1433,1429,1417,1412,1409,1400,1397,1391],
      ranges: [1422,1426,1426,1417,1425,1429,1430,1433,1425,1425,1425,1417,1425,1433,1434,1434,1435,1432,1429,1422,1422,1425,1431,1436,1433,1436,1445,1458,1472,1477,1475,1485,1477,1478,1488,1501,1512,1520,1512,1497,1498,1501,1513,1519,1531,1532,1537,1540,1540,1543,1561,1566,1575,1589,1591,1607,1636,1659,1655,1654,1625,1594,1581,1570,1562,1551,1542,1537,1527,1518,1507,1498,1486,1484,1490,1489,1477,1463,1462,1460,1455,1454,1458,1458,1451,1451,1447,1442,1433,1429,1417,1412,1409,1400,1397,1391],
    },
  };
  const ORDER = ['far', 'ranges', 'valley', 'near', 'fern'];
  // rise: how far each plane climbs over the hero's act, as a share of the stage height. tilt: in the second half the
  // whole land comes up together. par: pointer drift in px at the edge of the window (fine pointers only).
  // cloud, ragged: where the old bank stood when the pin ended; kept, because they set the photograph's scale.
  const CFG = {
    desk: { zoom: 1.02, focus: .5,  tilt: .31, cloud: .93, ragged: .12, rise: { far: .210, ranges: .245, valley: .310, near: .395, fern: .440 }, par: { far: 2, ranges: 3.5, valley: 5.5, near: 8, fern: 10 } },
    mob:  { zoom: 1.50, focus: .06, tilt: .35, cloud: .74, ragged: .09, rise: { far: .250, ranges: .285, valley: .345, near: .415, fern: .450 }, par: { far: 0, ranges: 0, valley: 0, near: 0, fern: 0 } },
  };
  const MIST = [
    { after: 'ranges', row: .428, width: .011, strength: .20, between: ['ranges', 'valley'] },
    { after: 'valley', row: .505, width: .030, strength: .13, between: ['valley', 'near'] },
  ];
  const HAZE = [228 / 255, 236 / 255, 245 / 255];

  // how far the land falls as the view lifts off, in stage heights: all of it out of the window by the end. As one
  // piece: a plane falling faster than the one behind it would open a gap the photograph has nothing for.
  const SINK = { far: 1.30, ranges: 1.30, valley: 1.30, near: 1.30, fern: 1.30 };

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
  let filmTop = 0, deckBottom = 0, navBottom = 0, settled = null, set = 'm';

  function layout() {
    W = stage.clientWidth;
    Hh = stage.clientHeight;
    desk = mqDesk.matches;
    const base = desk ? CFG.desk : CFG.mob;
    cfg = base;
    buildRise();
    const ridge = parseFloat(getComputedStyle(film).getPropertyValue('--ridge')) || .66;

    // The title must be wholly under the mountains when the lift-off starts (0.50 on a phone, 0.60 on a desktop). On a
    // window taller or wider than the hero was drawn for the skyline has further to climb, so the land climbs a little
    // more there (tilt, found by halving). And the photograph is set deep enough that the land's lowest edge never
    // comes into the window as it climbs, since nothing covers it there now (reach).
    T = score(desk ? .10 : 0);
    const tb = titleBox();
    const fit = (tilt) => {
      cfg = Object.assign({}, base, { tilt });
      let top = 0;
      for (let x = 0; x <= T.lift[1] + 1e-6; x += .005) top = Math.max(top, lift('fern', x));
      const reach = ((1 - ridge) * Hh + top + 2) / (META.H - META.sky.horizon);
      scale = Math.max((W * cfg.zoom) / META.W, reach);    // css px per photograph px
      ox = -(META.W * scale - W) * cfg.focus;
      oy = ridge * Hh - META.sky.horizon * scale;
      return hideAt(tb) <= T.lift[0] - .005;
    };
    if (!fit(base.tilt)) {
      let lo = base.tilt, hi = base.tilt + .45;
      if (fit(hi)) { for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (fit(m)) hi = m; else lo = m; } }
      fit(hi);
    }
    film.style.height = Math.round((T.end + 1) * 100) + 'lvh';

    // the sky shares the land's scale whenever that covers the frame, so sky and land register exactly
    const need = Math.max(W / META.W, (ridge * Hh * 1.02) / META.sky.horizon);
    const sScale = Math.max(scale, need);
    const sx = sScale === scale ? ox : (W - META.W * sScale) / 2;
    const sy = ridge * Hh - META.sky.horizon * sScale;
    sky.style.width = META.W * sScale + 'px';
    sky.style.height = META.sky.h * sScale + 'px';
    sky.style.transform = `translate(${sx}px, ${sy}px)`;

    // One canvas for both acts, so one budget: the ray cast runs per pixel. Two device pixels to the css pixel at most,
    // phones included: on a 3x phone that is 2.25 times fewer pixels to shade, for a photograph that shows no difference.
    const cap = fine ? 5.2e6 : 3.4e6;
    dpr = Math.min(window.devicePixelRatio || 1, DPR, Math.sqrt(cap / Math.max(1, W * Hh))) * thrift;
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(Hh * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    deckBottom = cta ? cta.offsetTop + cta.offsetHeight : 0;
    navBottom = navEl ? navEl.offsetHeight : 0;
    filmTop = film.getBoundingClientRect().top + window.scrollY;
    settle();
    place();
  }

  // The title's box in the stage, and the first point of the scroll at which every band of the skyline across it (the
  // far mountains or the ranges in front of them, whichever is higher) has climbed over its top.
  const titleEl = hero.querySelector('.hero__title');
  function titleBox() {
    if (!titleEl) return null;
    const a = titleEl.getBoundingClientRect(), b = stage.getBoundingClientRect();
    return { l: a.left - b.left, r: a.right - b.left, t: a.top - b.top };
  }
  function hideAt(tb) {
    if (!tb) return .5;
    const bw = META.W * scale / 96;
    const i0 = clamp(Math.floor((tb.l - ox) / bw), 0, 95), i1 = clamp(Math.ceil((tb.r - ox) / bw), 0, 95);
    const under = (s) => {
      for (let i = i0; i <= i1; i++) {
        const y = Math.min(oy + META.skyline.far[i] * scale - lift('far', s, true), oy + META.skyline.ranges[i] * scale - lift('ranges', s, true));
        if (y > tb.t - 2) return false;
      }
      return true;
    };
    let lo = 0, hi = T.hero + .4;
    if (!under(hi)) return hi;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (under(m)) hi = m; else lo = m; }
    return hi;
  }

  // Where the flight's frames lie on the screen. At the end: covering the window about its centre, so on the window the
  // film was made for it is the whole frame, and on any other the frame cut to the window; the ray cast at the seam is
  // cut the same way (seamLens), so the film's last frame and the Earth that follows lie on each other. At the start:
  // moved so the first frame's horizon lies on the photograph's, any gap above it filled by the frame's own top row
  // (sky); it comes to the end's place while the land falls away, under the film's own climb.
  let quad = [0, 0, 1, 1], quadStart = [0, 0, 1, 1], quadEnd = [0, 0, 1, 1], seamLens = [0, 0, 0], horizonY = 0;
  function place() {
    if (FL.F && FL.set !== (desk ? 'd' : 'm') && heroReady) fetchFlight();
    const F = FLIGHT[desk ? 'd' : 'm'], ar = F.w / F.h;
    const yh = oy + META.sky.horizon * scale - lift('far', T.lift[0]);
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

  // ── scroll ────────────────────────────────────────────────────────
  // Scroll only ever writes a target (St). The film (S) walks toward it on a critically damped spring, so a finger or a
  // wheel whose steps arrive unevenly still moves the scene evenly, and the spring's top speed is the act's pace, so a
  // fast flick plays the film at the film's speed instead of jumping through it. Inside the pin nothing else on the
  // screen moves, so the spring's lag is never seen as lag.
  let St = 0, S = 0, Sv = 0;
  const StRaw = () => St;
  let mxT = 0, myT = 0, mx = 0, my = 0;
  let lastMove = 0;
  function readScroll() {
    if (frozen != null) { St = frozen; return; }
    const was = St;
    St = clamp((window.scrollY - filmTop) / Math.max(1, Hh), 0, T.end + 1);
    if (St !== was) lastMove = performance.now();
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
  // Until the flight's first frames are in, the film waits at the lift-off; while the rest are arriving, at the last
  // frame it has. On any ordinary line this never shows: the frames come in while the hero is being read.
  // And at the film's end it waits for the Earth's maps, on frames that already look like the Earth.
  function flightHold(x) {
    if (!flightFailed) {
      if (!flightReady) return Math.min(x, T.lift[0]);
      if (FL.fetching && FL.got < FL.F.n) x = Math.min(x, T.flight[0] + shareOf(Math.max(0, FL.got - 1), FL.F) * (T.flight[1] - T.flight[0]));
    }
    if (!earthReady && heroReady) x = Math.min(x, flightFailed ? T.lift[0] : T.flight[1] - SEAM.x);
    return x;
  }
  // a critically damped spring with a top speed (after Unity's SmoothDamp)
  function follow(dt) {
    const St = flightHold(StRaw());
    if (frozen != null || dt <= 0) { S = St; Sv = 0; return; }
    const tau = fine ? .18 : .14;
    // never much more than a screen behind the scroll: past 0.8 the film speeds up to catch it (inside the pin nothing
    // else moves, so a film running behind a hard flick reads as the film playing). And once the page is past the film,
    // the stage is leaving the window: the film has to be at its end before it goes.
    const vmax = paceAt(S) + 1.5 * Math.max(0, Math.abs(St - S) - .8) + 12 * span(St, T.end, T.end + .5);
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
  let enter = 0, enterAt = 0;
  const heroP = (s) => span(s, 0, T.hero);
  const heroE = (s) => span(s, T.hero, T.hero + .5);
  // The lift-off: once the title is under the mountains the view rises and the land falls away beneath it. It starts
  // from rest, while the land is still climbing, so the turn at the bottom of the swoop is soft, and it is quickest as
  // the last of the land leaves the window.
  const sinkP = (s) => Math.pow(span(s, T.lift[0], T.lift[1]), 2.1);
  function lift(k, s, noSink) {
    const p = heroP(s), e = heroE(s);
    return Hh * (cfg.rise[k] * (.5 * p + .5 * ss(p) + .10 * e) + cfg.tilt * climb(p) - (noSink ? 0 : SINK[k] * sinkP(s)));
  }
  const landEnter = () => (1 - easeOut(enter)) * .18 * Hh;
  function rect(k, s) {
    const [y0, y1] = META.planes[k];
    const par = cfg.par[k] * Math.min(1, W / 1440);
    return [ox + mx * par, oy + y0 * scale - lift(k, s) + landEnter() + my * par * .4, META.W * scale, (y1 - y0) * scale];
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
    const { cum, n } = rise, t = clamp(u / .97, 0, 1) * cum[n];
    let lo = 0, hi = n;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < t) lo = mid; else hi = mid; }
    return (lo + (cum[hi] > cum[lo] ? (t - cum[lo]) / (cum[hi] - cum[lo]) : 0)) / n;
  }

  // The ascent is a crane. It starts where the flight ends, cut as the film's last frame was (the lens), holds the
  // island, then climbs and pulls back until Europe is out to the horizon, so the frame is never somewhere nobody chose.
  function poseAt(s) {
    const u = span(s, T.ascent[0], T.ascent[1]);
    const n = span(s, T.night[0], T.night[1]);
    const P = settled, j = desk ? 0 : 1;
    const alt = Math.exp(mix(Math.log(SEAM.alt[j]), Math.log(P.alt), climbAt(u))) * (1 + .035 * n);
    const D = 1 + alt;
    const g = ease(span(u, .03, .94));
    const phi = mix(SEAM.phi[j] * DEG, P.phi, g);           // radians from straight down
    const ya = mix(SEAM.ya[j], P.yc, g);                     // where the island sits in the frame
    const nu = phi + Math.atan(ya / FOCAL);
    const theta = Math.asin(clamp(D * Math.sin(nu), -1, 1)) - nu;
    const head = P.head + 1.6 * n;                           // toward the north-west, as the settled view
    const [lat, lon] = travel(HOME[0], HOME[1], head + 180, theta);
    const k = { lat, lon, alt, head, pitch: phi / DEG, lens: ease(span(u, 0, .30)) };
    const lean = ss(span(s, T.words, T.words + .1));
    k.lon += mx * 1.2 * lean;
    k.lat -= my * .8 * lean;
    return k;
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
    return { pos: [s[0] * d, s[1] * d, s[2] * d], r, u, f, alt: k.alt, lens: [mix(seamLens[0], FOCAL, l), mix(seamLens[1], 0, l), mix(seamLens[2], 0, l)] };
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
  const FS_MIST = [
    'precision highp float;varying vec2 v;uniform sampler2D n;uniform vec2 res;uniform vec3 col;',
    'uniform float time,band,bandw,strength;',
    'void main(){',
    ' vec2 px=v*res;vec2 q=vec2(v.x*res.x/res.y,v.y);',
    ' float n1=texture2D(n,q*vec2(.55,.9)+vec2(time*.006,-time*.002)).g;',
    ' float n2=texture2D(n,q*vec2(1.7,2.3)+vec2(-time*.011,time*.003)).b;',
    ' float f=n1*.68+n2*.32;float d=(px.y-band)/bandw;float a=strength*exp(-d*d)*smoothstep(.34,.78,f);',
    ' gl_FragColor=vec4(col*a,a);}',
  ].join('\n');
  // The flight: two of its frames, blended. alpha below 1 only as it gives way to the ray cast at the seam.
  const FS_FLIGHT = [
    'precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float w,alpha;',
    'void main(){vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,w);gl_FragColor=vec4(c,1.)*alpha;}',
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
uniform sampler2D uGDay, uEDay, uGNight, uENight, uCloud, uNoise, uArrive, uDeckT;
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
  if (dmin < 1.04 && tca > 0.) {
    vec3 n = normalize(ro + rd * (tca - sqrt(max(disc, 0.))));
    vec2 l = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.)));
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
    lamp = pow(max(lamp - .022, 0.) / .978, 1.5);   // as light, not as a picture of light: the map's near-black noise
    glow = pow(max(glow - .022, 0.) / .978, 1.5);   // falls away and only what is lit stays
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
    if (uDeck.z > 0.) dsh = deckAt(normalize(n + (uSun - n * mu) * (uDeck.y / max(mu, .06)))).a * uDeck.z;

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

    // the deck, between the eye and the sea
    if (uDeck.z > 0.) {
      float rD = 1. + uDeck.y;
      float dD = b * b - (cc - rD * rD);
      if (dD > 0.) deck = deckAt(normalize(ro + rd * (-b - sqrt(dD)))) * uDeck.z * hit;
    }
  } else if (tca > 0.) {
    vec3 nL = normalize(ro + rd * tca);
    float alt = dmin - 1.;
    float muL = dot(nL, uSun);
    light = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
  }

  vec3 c = 1. - exp(-light * uTone.x);
  vec3 s0 = lin(SPACE);
  c = pow(s0 + c * (1. - s0), vec3(1. / 2.2));
  c = c * (1. - deck.a) + deck.rgb;             // the deck is a photograph's light: it goes over after the tone
  // once the view has settled, the edges of the frame fall away a little, so Europe holds the eye and not a corner
  c *= 1. - .36 * uTone.z * smoothstep(.70, 1.45, length(vec2(q.x * .92, (q.y + .22) * 1.05)));
  c = mix(c, SPACE, uTone.y * (1. - smoothstep(-.98, -.30, q.y)));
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

  function initGL() {
    const opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts);
    isGL2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', opts);
    if (!gl) return false;
    prog.plane = program(VS_RECT, FS_PLANE, ['a']);
    prog.mist = program(VS_RECT, FS_MIST, ['a']);
    prog.flight = program(VS_RECT, FS_FLIGHT, ['a']);
    inset = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) >= 9;       // a ninth map, where the card has the room
    prog.earth = program(VS_QUAD, inset ? FS_EARTH.replace('#version 300 es\n', '#version 300 es\n#define INSET 1\n') : FS_EARTH, ['aP']);
    prog.arc = program(VS_ARC, FS_ARC, ['aArc']);
    if (Object.values(prog).some((p) => !p)) return false;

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
  // 'tile' (opaque, clamped), 'exact' (no filtering between texels' meaning: linear, no mips), 'noise' (repeat).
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
    const pot = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
    const mips = kind !== 'exact' && (isGL2 || pot);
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
  let heroReady = false, earthReady = false, nightReady = false, nightAt = 0, seq = 0;
  const left = { earth: 0, night: 0 }, building = {};
  const PRI = { earth: 1, night: 2 };
  function pump(now) {
    if (!queue.length) return '';
    const job = queue.shift();
    const t = performance.now();
    let done = true;
    if (job.img) tex[job.name] = upload(job.img, job.kind);
    else {
      gl.activeTexture(gl.TEXTURE0);
      if (job.y === 0) {
        building[job.name] = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, building[job.name]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, job.w, job.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      } else gl.bindTexture(gl.TEXTURE_2D, building[job.name]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, job.y, gl.RGBA, gl.UNSIGNED_BYTE, job.b);
      job.b.close();
      done = job.y + job.b.height >= job.h || job.last;
      if (done) { setParams(job.kind, job.w, job.h); tex[job.name] = building[job.name]; delete building[job.name]; }
    }
    if (diag) diag.job(job.name + (job.img ? '' : '·' + job.y), performance.now() - t);
    if (done && --left[job.group] === 0) {
      if (job.group === 'earth') { tex.uNoise = tex.uDeckT = tex.noise; earthReady = true; }
      if (job.group === 'night') { nightReady = true; nightAt = now; }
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
      const opts = { premultiplyAlpha: alpha ? 'premultiply' : 'none', colorSpaceConversion: 'none' };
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
      .then((b) => createImageBitmap(b, { premultiplyAlpha: alpha ? 'premultiply' : 'none', colorSpaceConversion: 'none' }))
      .catch(() => image(src, low));

  // ── the flight's frames ───────────────────────────────────────────
  // Fetched and decoded in a worker of their own, so neither ever runs on the page's thread while the film plays: six
  // fetched at a time, in order, as soon as the hero is up; each decoded when the playhead is near it (need), at most
  // 28 held at once here; sent to the card only when the playhead reaches it (slotFor). Where a worker cannot decode,
  // the page does, off its thread where the browser can.
  const FL = { F: null, set: '', got: 0, fetching: false, bm: new Map(), pending: new Set(), slot: [], at: [-1, -1], head: 0, dir: 1, w: null };
  let flightReady = false, flightFailed = false;
  const WORKER = `
let blobs = [], set = '', base = '';
const pad = (i) => String(i).padStart(3, '0');
onmessage = (e) => {
  const m = e.data;
  if (m.go) {
    set = m.set; base = m.base; blobs = [];
    let next = 0;
    const one = () => {
      if (next >= m.n || set !== m.set) return Promise.resolve();
      const i = next++;
      const get = () => fetch(base + pad(i) + '.webp').then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); });
      return get().catch(get).then((b) => { if (set === m.set) { blobs[i] = b; postMessage({ got: i }); } }, () => {}).then(one);
    };
    Promise.all([0, 1, 2, 3, 4, 5].map(one)).then(() => { if (set === m.set) postMessage({ done: true }); });
  } else if (m.need != null) {
    const b = blobs[m.need];
    if (!b) { postMessage({ miss: m.need }); return; }
    if (typeof createImageBitmap !== 'function') { postMessage({ miss: m.need, set: m.set, blob: b }); return; }
    createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      .then((bm) => postMessage({ frame: m.need, set: m.set, bm }, [bm]), () => postMessage({ miss: m.need, set: m.set, blob: b }));
  }
};`;
  function fetchFlight() {
    const set = desk ? 'd' : 'm', F = FLIGHT[set];
    Object.assign(FL, { F, set, got: 0, fetching: true, head: 0, dir: 1, have: [] });
    FL.bm.forEach((b) => b.close()); FL.bm.clear(); FL.pending.clear(); FL.at = [-1, -1];
    flightReady = false; flightFailed = false;
    if (!F.n || !bitmaps || typeof Worker !== 'function') { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); return; }
    if (!FL.w) {
      try { FL.w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))); } catch (e) { FL.w = null; }
      if (!FL.w) { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); return; }
      FL.w.onmessage = (e) => {
        const m = e.data;
        if (m.got != null) {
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
          if (m.set !== FL.set) { m.bm.close(); return; }
          FL.bm.set(m.frame, m.bm);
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
          createImageBitmap(m.blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
            .then((bm) => FL.w.onmessage({ data: { frame: m.miss, set: m.set, bm } }), () => FL.pending.delete(m.miss));
        }
      };
      FL.w.onerror = () => { if (!flightReady) { flightFailed = true; FL.fetching = false; if (FL.done) FL.done(); wake(); } };
    }
    FL.w.postMessage({ go: true, set, n: F.n, base: new URL(`flight/${set}/`, location.href).href });
  }
  // ask for frame i to be decoded, if it is fetched and not here or on its way
  function need(i) {
    if (!FL.F || i < 0 || i >= FL.F.n || !FL.have[i] || FL.bm.has(i) || FL.pending.has(i)) return;
    FL.pending.add(i);
    FL.w.postMessage({ need: i, set: FL.set });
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
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, FL.bm.get(i));
    FL.at[k] = i;
    FL.sent = (FL.sent || 0) + 1;
    if (diag && performance.now() - t > 4) diag.job('frame ' + i, performance.now() - t);
    return k;
  }

  // Each program is drawn once, into one pixel, before it is first needed, so the driver builds it while the page is
  // still arriving and not under the reader's hand: the mist as the scroll starts, the flight, the ray cast at the seam.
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
    for (const pr of [prog.plane, prog.mist, prog.flight]) {
      useRect(pr);
      gl.uniform4f(pr.u.r, -1, 1, 2, -2);
      gl.uniform4f(pr.u.uvr, 0, 0, 1, 1);
      if (pr === prog.flight) { gl.uniform1i(pr.u.a, 0); gl.uniform1i(pr.u.b, 0); gl.uniform1f(pr.u.alpha, 0); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    drawEarth(T.gold[0] + .3, 0);                          // the ray cast, and the routes over it
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (diag) diag.job('warm', performance.now() - t);
  }

  // ── state the page reads ──────────────────────────────────────────
  const flags = {};
  const flag = (el, name, on) => { if (flags[name] === on) return; flags[name] = on; el.classList.toggle(name, on); };
  let deep = false, under = false, lastNow = 0;

  function step(now) {
    const dt = lastNow ? Math.min(.05, (now - lastNow) / 1000) : 0;
    lastNow = now;
    follow(dt);
    const kp = 1 - Math.exp(-dt / .27);                    // the pointer's drift, at the same rate at any refresh rate
    mx += (mxT - mx) * kp;
    my += (myT - my) * kp;
    if (enterAt && enter < 1) enter = clamp((now - enterAt) / 1350, 0, 1);

    // The hero's reading matter steps out just before the valley's dark trees would pass behind it; the bar, before
    // the mountains reach it. Both are read off the planes, so they hold at any window shape.
    const valleyTop = oy + (META.planes.valley[0] + 16) * scale - lift('valley', S);
    const rangesTop = oy + (META.planes.ranges[0] + 8) * scale - lift('ranges', S);
    deep = valleyTop < deckBottom + (deep ? 34 : 12);
    under = rangesTop < navBottom + (under ? 30 : 8);
    flag(hero, 'is-deep', deep || S > Math.min(T.hero, T.lift[0]));

    // the scene behind the land is the flight (or, if it could not be had, the Earth): from then the photograph's sky
    // and the title under the mountains are never seen again until the view comes back down
    flag(film, 'is-earth', S > T.lift[0] + .005 && (flightReady || (flightFailed && earthReady)));
    flag(orbit, 'is-words', S > T.words - (flags['is-words'] ? .03 : 0));
    // The bar: away while the land would be under it and all through the flight; back, light on dark, with the words;
    // away again while the film lets go, so the words leaving under it never meet its links; and on a ground of its
    // own only once the canvas has gone from under it (an opaque bar is never laid over the canvas).
    const out = T.end + 1 - navBottom / Math.max(1, Hh);
    flag(html, 'is-nav-away', (S < T.lift[0] && under) || (S >= T.lift[0] && S < T.words) || (S >= T.foot[0] && S < out));
    flag(html, 'is-orbit-dark', S >= T.words - .05);
    flag(html, 'is-nav-ground', S >= out);
  }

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
      const n = ORDER[j], r = rect(n, s);
      iv.push([r[1] + (META.solid[n] - META.planes[n][0]) * scale, r[1] + r[3]]);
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

  // how far each plane sinks into the air as the view lifts off: the distance goes first
  const FOG = { far: .46, ranges: .40, valley: .26, near: 0, fern: 0 };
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
    gl.uniform1f(pr.u.fog, FOG[k] * ss(span(s, T.lift[0], T.lift[1])));
    gl.uniform1f(pr.u.choke, k === 'far' || k === 'ranges' ? ss(heroP(s) / .3) : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawMist(m, s, time) {
    const parted = ss(heroP(s) / .35);
    if (parted <= .01) return;
    const pr = prog.mist;
    useRect(pr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.noise);
    const liftMid = (lift(m.between[0], s) + lift(m.between[1], s)) / 2;
    const band = oy + m.row * META.H * scale - liftMid + landEnter(), bw = m.width * META.H * scale;
    // exp(-9) of the strength is all that is left three widths out
    if (!rows(pr, band - 3 * bw, Math.min(band + 3 * bw, hidden(m.after, s, band + 3 * bw) + 1))) return;
    gl.uniform2f(pr.u.res, W, Hh);
    gl.uniform3f(pr.u.col, HAZE[0], HAZE[1], HAZE[2]);
    gl.uniform1f(pr.u.time, time);
    gl.uniform1f(pr.u.band, band);
    gl.uniform1f(pr.u.bandw, bw);
    gl.uniform1f(pr.u.strength, m.strength * parted);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }


  function drawEarth(s, clock) {
    const cam = camera(poseAt(s));
    const u = span(s, T.ascent[0], T.ascent[1]);
    const n = span(s, T.night[0], T.night[1]);
    const sunLon = s < T.night[0] ? mix(SUN.ascent[0], SUN.ascent[1], u) : mix(SUN.night[0], SUN.night[1], n);
    const sun = geo(SUN_LAT, sunLon);
    const q = mix(-.1, 1, span(s, T.gold[0], T.gold[1]));

    let pr = prog.earth;
    gl.useProgram(pr.pr);
    gl.disable(gl.BLEND);
    view(pr, cam);
    gl.uniform3fv(pr.u.uSun, sun);
    gl.uniform4f(pr.u.uReg, REGION[0] * DEG, REGION[1] * DEG, REGION[2] * DEG, REGION[3] * DEG);
    gl.uniform4f(pr.u.uAir, clock, (-.42 + clock * .0011) % (2 * Math.PI), q, 1);
    const lights = !nightReady ? 0 : frozen != null ? 1 : ss((performance.now() - nightAt) / 500);
    gl.uniform4f(pr.u.uTone, 1.15, ss(span(s, T.foot[0], T.foot[1])), ss(span(u, .7, 1)), lights);
    gl.uniform3fv(pr.u.uDeckC, deckC);
    gl.uniform3fv(pr.u.uDeckR, deckR);
    gl.uniform3fv(pr.u.uDeckU, deckU);
    gl.uniform4f(pr.u.uDeck, DECK.half, DECK.h, 0, 1);    // the cloud is the film's now: the ray cast draws none of its own
    if (inset) gl.uniform4f(pr.u.uCy, CY[0] * DEG, CY[1] * DEG, CY[2] * DEG, CY[3] * DEG);
    ['uGDay', 'uEDay', 'uGNight', 'uENight', 'uCloud', 'uNoise', 'uArrive', 'uDeckT'].concat(inset ? ['uCyDay'] : []).forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[name]);
      gl.uniform1i(pr.u[name], i);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.tri);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);

    if (q <= 0) return;
    for (let i = 0; i < N; i++) {
      const x = (q - START[i]) / DUR;
      fly[i * 3] = ease(x);
      fly[i * 3 + 2] = 1 - ss((q - START[i] - DUR) / .10);       // once landed, the light has gone into the land
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);                          // light adds to what is under it
    pr = prog.arc;
    gl.useProgram(pr.pr);
    view(pr, cam);
    gl.uniform3fv(pr.u.uHome, home);
    gl.uniform3fv(pr.u.uTo, toV);
    gl.uniform3fv(pr.u.uFly, fly);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.arc);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const thin = desk ? 1 : .8;
    gl.uniform4f(pr.u.uW, 5 * dpr * thin, 1, 7, dpr * thin);
    gl.drawArrays(gl.TRIANGLES, 0, buf.arcN);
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
    const m = ease(span(s, T.lift[0], T.lift[1]));
    const [qx, qy, qw, qh] = quadStart.map((v, j) => mix(v, quadEnd[j], m));
    const y1 = s < T.lift[1] ? hidden(null, s, Hh) + 1 : Hh;
    if (y1 < .5) return;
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
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function draw(now) {
    const clock = frozenT != null ? frozenT : (now - t0) / 1000;
    const s = Math.min(S, T.end);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // From the moment the title is under the mountains the flight is behind the land, and the land falls away over it.
    // At the film's last frame the ray cast takes over, cut as the frame was, the frame giving way to it over the last
    // SEAM.x of a screen. Without the film (it could not be fetched) the Earth itself is behind the land.
    const flying = flightReady && s > T.lift[0] && s < T.flight[1];
    const earthOn = earthReady && (s >= T.flight[1] - SEAM.x || (flightFailed && s > T.lift[0]));
    if (earthOn) drawEarth(s, clock);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (flying) drawFlight(s, earthOn ? 1 - ss(span(s, T.flight[1] - SEAM.x, T.flight[1])) : 1);
    if (heroReady && s < T.lift[1]) {
      for (const k of ORDER) {
        drawPlane(k, s);
        for (const m of MIST) if (m.after === k) drawMist(m, s, clock);
      }
    }
  }

  // ── ?debug=film: what the device itself measures, for a screenshot from the phone ──
  // Frame times are only those while the film moves; a long frame is one that missed at least one refresh at 60 Hz.
  const diag = query.get('debug') === 'film' ? (() => {
    const el = document.createElement('pre');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;margin:0;padding:6px 8px;font:11px/1.4 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.66);pointer-events:none;white-space:pre-wrap;max-width:calc(100vw - 12px);border-radius:4px';
    const iv = [], jobs = [], longs = [];
    let info = '', n34 = 0, n50 = 0, worst = 0, moving = 0;
    const pct = (a, q) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
    const paint = () => {
      if (!el.isConnected) document.body.appendChild(el);
      let gpu = '';
      if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
      el.textContent = [
        `film ${isGL2 ? 'gl2' : 'gl1'} · ${gpu}`,
        `canvas ${canvas.width}×${canvas.height} · dpr ${dpr.toFixed(2)} of ${(window.devicePixelRatio || 1).toFixed(1)} · thrift ${thrift.toFixed(2)}`,
        info,
        `S ${S.toFixed(3)} · target ${St.toFixed(3)} · speed ${Sv.toFixed(2)}/s · pace ${paceAt(S).toFixed(2)}`,
        `moving ${moving} frames · p50 ${pct(iv, .5).toFixed(1)} · p95 ${pct(iv, .95).toFixed(1)} · worst ${worst.toFixed(0)} ms`,
        `long frames: ${n34} over 34 ms · ${n50} over 50 ms`,
        longs.length ? 'last long: ' + longs.join(' | ') : '',
        jobs.length ? 'sent (ms): ' + jobs.join(' · ') : '',
      ].filter(Boolean).join('\n');
    };
    setInterval(paint, 300);
    return {
      info(s) { info = s; },
      job(name, ms) { jobs.push(`${name} ${ms.toFixed(1)}`); },
      frame(dt, isMoving, job) {
        if (!isMoving) return;
        moving++;
        iv.push(dt); if (iv.length > 240) iv.shift();
        worst = Math.max(worst, dt);
        if (dt > 34) { n34++; longs.unshift(`${dt.toFixed(0)}@S${S.toFixed(2)}${job ? ' ' + job : ''}`); longs.length = Math.min(longs.length, 4); }
        if (dt > 50) n50++;
      },
    };
  })() : null;

  // ── the loop ──────────────────────────────────────────────────────
  let raf = 0, visible = true, last = 0, tail = 3, lastJob = '';
  const pace = [];
  function tick(now) {
    raf = 0;
    const was = S;
    step(now);
    const job = pump(now);
    const moved = was !== S || S !== St;
    // the governor: under ~42 frames a second while the film moves, fewer pixels. A frame that sent a picture to the
    // card says nothing about the drawing, so it is not counted.
    if (moved && heroReady && last && !job && !lastJob) {
      pace.push(now - last);
      if (pace.length === 24) {
        const mid = pace.slice().sort((a, b) => a - b)[12];
        pace.length = 0;
        if (mid > 24 && thrift > .55) { thrift *= .8; layout(); }
      }
    } else if (!moved) pace.length = 0;
    if (diag && last) diag.frame(now - last, moved, lastJob);
    lastJob = job;
    last = now;
    if (heroReady) draw(now);
    if (frozen != null && (queue.length || !earthReady || !nightReady || FL.pending.size || (!flightReady && !flightFailed))) tail = 3;   // a held frame runs on a few frames past its last upload
    if (visible && (frozen == null || tail-- > 0)) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };

  // ── wiring ────────────────────────────────────────────────────────
  // the words never wait on the photograph: they arrive as soon as their typeface has
  const fontsIn = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsIn, new Promise((r) => setTimeout(r, 900))]).then(() => { hero.classList.add('is-live'); if (glOK) layout(); });
  if (!initGL()) return;                                  // no WebGL: the stylesheet's stills stand
  glOK = true;
  film.classList.add('is-act');
  if (frozen != null) html.classList.add('is-film-frozen');
  layout();
  readScroll();
  S = St;
  set = W * cfg.zoom * dpr > 1950 ? 'd' : 'm';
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
    if (S > .02) enter = 1; else enterAt = performance.now();   // arriving mid-page: no entrance to sit through
    window.__film = { state: () => ({ T, tilt: cfg.tilt, scale, horizonY, Hh, W, quadStart, S, St, dpr, thrift, w: canvas.width, h: canvas.height, gl2: isGL2, heroReady, flightReady, flightFailed, frames: FL.got, sent: FL.sent || 0, earthReady, nightReady, settled, quad, seamLens, pending: FL.pending.size, busy: !!raf }) };
    // a held film (?film=) can be moved to another point without a reload
    if (frozen != null) window.__film.seek = (x) => { frozen = +x; readScroll(); tail = 3; wake(); };
    if (diag) diag.info(`maps ${big ? 'full' : 'half'} · Cyprus ${inset ? 'inset' : 'none'} · flight ${FL.F ? FL.set + ' ' + FL.F.w + '×' + FL.F.h + ' ×' + FL.F.n : 'none'} · ${bitmaps ? 'bitmaps' : 'images'}`);
    wake();
    // then the flight's frames, and once they are in, the Earth's maps (needed only at the flight's end), sent to the
    // card as the page allows
    const framesIn = new Promise((res) => { FL.done = res; setTimeout(res, 12000); });
    fetchFlight();
    const group = (name, src, kind, g) => { left[g]++; return load(src, false, true).then((img) => enqueue(name, img, kind, g)); };
    return framesIn.then(() => Promise.all([
      group('uGDay', 'earth/g-day.webp', 'map', 'earth'),
      group('uEDay', `earth/eu-day${md}.webp`, 'tile', 'earth'),
      inset ? group('uCyDay', 'earth/cy-day.webp', 'tile', 'earth') : null,
      group('uCloud', 'earth/g-cloud.webp', 'map', 'earth'),
      group('uGNight', 'earth/g-night.webp', 'map', 'night'),
      group('uENight', `earth/eu-night${m}.webp`, 'tile', 'night'),
      group('uArrive', 'earth/arrive.webp', 'exact', 'night'),
    ])).then(wake);
  }).catch((err) => { console.error('film:', err); film.classList.remove('is-act'); });

  window.addEventListener('scroll', () => { readScroll(); wake(); }, { passive: true });
  if (fine) window.addEventListener('pointermove', (ev) => {
    mxT = clamp(ev.clientX / window.innerWidth * 2 - 1, -1, 1);
    myT = clamp(ev.clientY / window.innerHeight * 2 - 1, -1, 1);
    wake();
  }, { passive: true });
  new ResizeObserver(() => { layout(); readScroll(); wake(); }).observe(stage);
  mqDesk.addEventListener('change', () => { layout(); readScroll(); wake(); });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); heroReady = earthReady = nightReady = flightReady = false; tex = {}; queue.length = 0; FL.slot = []; FL.at = [-1, -1]; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
})();
