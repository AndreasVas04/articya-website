/* ArtiCYa v2: the two rooms.

   "Youth Exchanges" and "Training Courses" stand side by side on one stage, a window high, and the page turns
   sideways from the one to the other. Down the page is time; sideways is the choice.

    1. The night room. The photograph of the intercultural evening (taken at 23:02) stands as a lit room in the dark
       the Earth leaves behind. As the stage comes up into the window it grows from a small lit window to its place:
       one of the lights of the continent, from close. However hard the scroll that brings it, the last of that
       growing is seen: it keeps a clock of its own behind the scroll.
    2. The turn. Pinned, the stage follows the scroll sideways across the wall between the rooms, and a finger moved
       sideways turns it too, one to one. One push turns the page once: left part way it finishes by itself, and what
       is left of a hard push runs out unseen in a stretch of scroll kept spare behind the far wall, from which the
       page is put, unseen, where the room it reached rests. A scroll that only carried the page here is caught the
       same way by the room it reaches: the page turns for a push made in the room.
    3. The morning room. The ground is the photograph's own sky, drawn here from the same field of colours the
       photograph's land was cut against (design/rebuild/tools/rooms.py), so at rest the picture is whole. Its land
       rises out of that sky in three planes, the nearest first, on a clock.

   Nothing takes the scroll from the browser: every listener here is passive, and the page is only ever moved while
   the stage is pinned, where moving it shows nothing. Without script, under reduced motion and in a window too short
   to hold a room, the two rooms stand one under the other (the stylesheet's own layout).

   ?rooms=0.5 holds the turn that far across with the stage in the window; __rooms.seek(p) moves it; ?debug=rooms
   shows what the device measures while the page turns. */
(() => {
  'use strict';
  const root = document.querySelector('[data-rooms]');
  if (!root) return;
  const stage = root.querySelector('.rooms__stage');
  const track = root.querySelector('.rooms__track');
  const [evening, morning] = root.querySelectorAll('.room');
  const print0 = evening.querySelector('.room__print');
  const print1 = morning.querySelector('.room__print');
  const words0 = evening.querySelector('.room__words');
  const words1 = morning.querySelector('.room__words');
  const sky = document.createElement('canvas');           // the morning's sky is drawn here and handed to the room as a picture
  const planes = [...morning.querySelectorAll('.plane')];
  const html = document.documentElement;
  const query = new URLSearchParams(location.search);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
  const ss = (t) => t * t * (3 - 2 * t);
  let frozen = query.has('rooms') ? clamp(+query.get('rooms') || 0, 0, 1) : null;
  const debug = query.get('debug') === 'rooms';
  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10)');
  const mqStill = matchMedia('(prefers-reduced-motion: reduce)');

  // ── the score ─────────────────────────────────────────────────────
  // As shares of the stage's height. The page turns over TURN of scroll. A room rests REST from the pinned stretch's
  // edge on its own side (what a scroll out of the room costs before the stage moves), and behind the far wall of a
  // turn there is SPARE of scroll that shows nothing (more where a finger's fling is to be run out). The reader's way
  // through is REST + TURN + REST, 0.67 of a window on a phone and 0.82 on a desktop; the stretch itself is
  // REST + TURN + SPARE, 1.11 and 1.16.
  const REST = .06;
  const TURN = { desk: .70, mob: .55 };
  const SPARE = { desk: .40, mob: .50 };
  const OVER = .04;            // a push that has done its work is brought back once it has run this far on
  const SURE = 24;             // px: a push that moved the page less than this is not a turn: it goes back
  const PACE = .80;            // the turn is never played faster than this many seconds from wall to wall
  const TAU = .12;             // how closely it keeps to the scroll, seconds
  const IDLE = 110;            // a scroll is over when nothing has moved for this long, ms
  const KEPT = 350;            // a wheel still pushing as hard this long after its work was done is a hand, not momentum, ms
  const LAG = .10;             // the words hang back by this share of the window as their room leaves: they are in the sky, further off
  const RISE_AT = .28;         // the morning's land starts to rise once the turn is this far across
  const WORDS_AT = .60;        // and its words arrive from here
  // the lit room as the stage comes up: its size at first, from how far up the stage has come, and how long its
  // growing takes to catch up with the scroll (seconds)
  const GROW = { desk: { from: .30, at: .05, origin: '50% 12%' }, mob: { from: .50, at: .45, origin: '50% 0%' }, tau: .14 };

  // the window with the browser's bars put away, measured: the stage is that high
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);

  let turning = false, desk = false, W = 0, H = 0, top = 0, d0 = 0, R = 1, G = 0, T = 1, dpr = 1, laid = '';
  // side: which room's rest the scroll is measured from. From the night room's (0) the turn lies just ahead and the
  // spare stretch behind its far wall; from the morning's (1) it is the other way round.
  let side = 0;
  let p = 0, pv = 0, y = window.scrollY, dir = 1, lastScrollAt = -1e9, touching = false, touchEndAt = -1e9, selfY = null;
  // One push of the reader's: a finger put down, a notch of a wheel, a key, a swipe on a trackpad. What a swipe goes on
  // to do by itself (its momentum) belongs to it. own: it began in the pinned room, so the page turns for it; if not,
  // room is the one that catches it. doneAt: when its work was done (the room reached, or the far wall).
  let stroke = { from: y, own: true, kind: 'none', room: 0, doneAt: 0, doneA: 0 };
  let wheelAt = -1e9, wheelStamp = -1e9, wheelDy = 0, wAcc = 0, wFrom = 0, wRate = 0, wPeak = 0, wFalling = false, keyAt = -1e9;
  let swipe = null, near = false, reachAt = -1e9;
  let raf = 0, lastT = 0, lastX = null, lastS = null, lagX = [null, null], grown = null, growTo = 1;
  const done = { in0: false, in1: false, risen: false };
  let skyData = null, skyDrawn = 0, skyUrl = '';

  // A room needs its words and enough of its photograph in one window: 480 px of height beside the words, and under
  // them at least 0.8 of the window's width of picture (the evening's people from the head down).
  function roomFits() {
    const h = probe.offsetHeight || window.innerHeight;
    if (mqStill.matches) return false;
    if (mqDesk.matches) return h >= 480;
    return h - Math.max(words0.offsetHeight, words1.offsetHeight) - 18 >= .8 * stage.clientWidth;
  }

  // Pinched in, the reader is moving about a magnified page: it is followed, never moved, and a finger's sideways
  // travel is the browser's again.
  const vv = window.visualViewport;
  const zoomed = () => !!(vv && vv.scale > 1.01);
  const restY = (room) => (room ? top + T - d0 : top + d0);            // where a room rests
  const wallY = () => (side ? top + G : top + d0 + R);                 // the far wall of a turn from this side
  const turnAt = (yy) => clamp((yy - top - (side ? G : d0)) / R, 0, 1);
  const pinnedAt = (yy) => turning && yy - top >= 0 && yy - top <= T;

  function layout() {
    desk = mqDesk.matches;
    dpr = window.devicePixelRatio || 1;
    const was = turning;
    root.classList.add('is-turn');                       // measured as it would stand
    const want = frozen != null || roomFits();
    if (!want) {
      root.classList.remove('is-turn');
      turning = false; laid = '';
      track.style.transform = print0.style.transform = words0.style.transform = words1.style.transform = '';
      morning.style.backgroundImage = '';
      lastX = lastS = grown = null; lagX = [null, null];
      return;
    }
    turning = true;
    W = stage.clientWidth; H = stage.clientHeight;
    d0 = Math.round(REST * H); R = Math.max(1, Math.round((desk ? TURN.desk : TURN.mob) * H)); G = Math.round((desk ? SPARE.desk : SPARE.mob) * H);
    T = d0 + R + G;
    root.style.setProperty('--turn', T + 'px');
    top = root.getBoundingClientRect().top + window.scrollY;
    const key = [W, H, top, desk, dpr].join();
    if (key === laid) return;                            // the browser's bars coming and going change nothing here
    laid = key;
    print0.style.transformOrigin = (desk ? GROW.desk : GROW.mob).origin;
    drawSky();
    y = window.scrollY;
    if (frozen == null) {
      if (pinnedAt(y)) {
        // in a room: the one it shows (or, as the page opens, the nearer), and at its rest if no hand is on the page
        const room = was ? (p >= .5 ? 1 : 0) : (y - top > T / 2 ? 1 : 0);
        side = room;
        if (!was) p = room;
        if (!touching && (!was || stroke.kind === 'rest')) put(room);
      } else {
        side = y < top ? 0 : 1;
        if (!was) p = side;
      }
      pv = 0;
    }
    lastX = lastS = null; lagX = [null, null];
    apply();
  }

  // ── the morning's sky ─────────────────────────────────────────────
  // A uniform cubic B-spline over a coarse grid of the photograph's own sky colours, the same the land was cut
  // against: across the photograph's width and down its upper part, held at its edge values everywhere else (above
  // the photograph on a phone, beside it on a desktop). Drawn at half the window's size, each value dithered by half
  // a level, so no step of the ramp shows, and given to the room as its ground (a picture in the room's own layer: a
  // canvas left on the page would be one more layer for the device to carry).
  function axis(n, count, at) {
    const idx = new Int32Array(count * 4), w = new Float32Array(count * 4);
    for (let k = 0; k < count; k++) {
      const s = clamp(at(k), 0, 1) * (n - 1), i = Math.min(Math.floor(s), n - 2), x = s - i, o = k * 4;
      w[o] = (1 - x) ** 3 / 6; w[o + 1] = (3 * x ** 3 - 6 * x * x + 4) / 6; w[o + 2] = (-3 * x ** 3 + 3 * x * x + 3 * x + 1) / 6; w[o + 3] = x ** 3 / 6;
      for (let a = 0; a < 4; a++) idx[o + a] = clamp(i - 1 + a, 0, n - 1);
    }
    return { idx, w };
  }
  function drawSky() {
    if (!skyData || !turning || !W || !H || !near) return;   // not before the rooms are near
    const { gu, gv, hold, q, rgb } = skyData;
    const cw = Math.max(2, Math.round(W / 2)), ch = Math.max(2, Math.round(H / 2));
    // the photograph's box in its room, as laid out (a plane's own box: the planes all share it)
    const pl = planes[0], bx = print1.offsetLeft + pl.offsetLeft, by = print1.offsetTop + pl.offsetTop, bw = pl.offsetWidth || 1, bh = pl.offsetHeight || 1;
    const U = axis(gu, cw, (k) => ((k + .5) * W / cw - bx) / bw);
    const V = axis(gv, ch, (k) => clamp(((k + .5) * H / ch - by) / bh, 0, hold) / hold);
    const rows = new Float32Array(gv * cw * 3);          // each of the grid's rows, splined across
    for (let j = 0; j < gv; j++) for (let x = 0; x < cw; x++) {
      const o = x * 4; let r = 0, g = 0, b = 0;
      for (let a = 0; a < 4; a++) { const s = (j * gu + U.idx[o + a]) * 3, wt = U.w[o + a]; r += rgb[s] * wt; g += rgb[s + 1] * wt; b += rgb[s + 2] * wt; }
      const d = (j * cw + x) * 3; rows[d] = r / q; rows[d + 1] = g / q; rows[d + 2] = b / q;
    }
    sky.width = cw; sky.height = ch;
    const ctx = sky.getContext('2d'), img = ctx.createImageData(cw, ch), px = img.data;
    let seed = 0x9e3779b9;
    for (let yy = 0; yy < ch; yy++) {
      const o = yy * 4, r0 = V.idx[o] * cw * 3, r1 = V.idx[o + 1] * cw * 3, r2 = V.idx[o + 2] * cw * 3, r3 = V.idx[o + 3] * cw * 3;
      const w0 = V.w[o], w1 = V.w[o + 1], w2 = V.w[o + 2], w3 = V.w[o + 3];
      for (let x = 0; x < cw; x++) {
        const s = x * 3, d = (yy * cw + x) * 4;
        seed = (seed * 1664525 + 1013904223) | 0;
        const n = ((seed >>> 8) & 0xffff) / 65536;        // one dither value a pixel, the same for its three channels
        px[d] = rows[r0 + s] * w0 + rows[r1 + s] * w1 + rows[r2 + s] * w2 + rows[r3 + s] * w3 + n;
        px[d + 1] = rows[r0 + s + 1] * w0 + rows[r1 + s + 1] * w1 + rows[r2 + s + 1] * w2 + rows[r3 + s + 1] * w3 + n;
        px[d + 2] = rows[r0 + s + 2] * w0 + rows[r1 + s + 2] * w1 + rows[r2 + s + 2] * w2 + rows[r3 + s + 2] * w3 + n;
        px[d + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const mine = ++skyDrawn;
    sky.toBlob((blob) => {
      if (!blob || mine !== skyDrawn || !turning) return;
      const url = URL.createObjectURL(blob);
      morning.style.backgroundImage = `url(${url})`;
      if (skyUrl) URL.revokeObjectURL(skyUrl);
      skyUrl = url;
    }, 'image/png');
  }
  fetch('rooms/sky.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { skyData = d; drawSky(); })
    .catch(() => {});                                    // without it the room keeps the stylesheet's plain blue

  // ── the turn ──────────────────────────────────────────────────────
  // p, how far across the page is (0 the night room, 1 the morning), follows the scroll on a critically damped spring
  // whose top speed is one wall to wall in PACE seconds: however hard the scroll, the turn is not thrown across.
  function follow(to, dt) {
    if (!dt) return;
    const vmax = 1 / PACE, omega = 2 / TAU, x = omega * dt;
    const e = 1 / (1 + x + .48 * x * x + .235 * x * x * x);
    const change = clamp(p - to, -vmax * TAU, vmax * TAU);
    const aim = p - change;
    const temp = (pv + omega * change) * dt;
    pv = (pv - omega * temp) * e;
    let o = aim + (change + temp) * e;
    if ((to - p > 0) === (o > to)) { o = to; pv = 0; }
    p = Math.abs(to - o) < 2e-4 && Math.abs(pv) < 2e-3 ? to : o;
    if (p === to) pv = 0;
  }
  // (to a hundredth of a pixel: a slow end is not stepped a pixel at a time; at rest the places are whole)
  function setX(el, i, x) {
    x = Math.round(x * 100) / 100;
    if (lagX[i] !== x) { lagX[i] = x; el.style.transform = x ? `translate3d(${x}px,0,0)` : ''; }
  }
  function apply(dt) {
    const x = Math.round(p * W * 100) / 100;
    if (x !== lastX) { lastX = x; track.style.transform = x ? `translate3d(${-x}px,0,0)` : ''; }
    setX(words0, 0, p * LAG * W);
    setX(words1, 1, (1 - p) * LAG * W);
    // how far the stage has come up into the window: 0 as its top meets the window's foot, 1 as it reaches the top
    const e = frozen != null ? 1 : clamp(1 - (top - y) / (window.innerHeight || H), 0, 1);
    const g = desk ? GROW.desk : GROW.mob;
    growTo = g.from + (1 - g.from) * ss(span(e, g.at, 1));
    // the lit room's size keeps a clock of its own behind the scroll: a slow scroll it follows closely, and after a
    // hard one it is still coming to its place when the stage has landed
    if (grown == null || frozen != null || e <= 0) grown = growTo;
    else if (dt) grown += (growTo - grown) * (1 - Math.exp(-dt / GROW.tau));
    if (Math.abs(growTo - grown) < 2e-4) grown = growTo;
    const s = Math.round(grown * 1e4) / 1e4;
    if (s !== lastS) { lastS = s; print0.style.transform = s < .9999 ? `scale(${s})` : ''; }
    // the clocks: each starts once
    if (!done.in0 && (e >= (desk ? .30 : .36) || p > 0)) { done.in0 = true; evening.classList.add('is-in'); }
    if (!done.risen && p >= RISE_AT) { done.risen = true; morning.classList.add('is-risen'); }
    if (!done.in1 && p >= WORDS_AT) { done.in1 = true; morning.classList.add('is-in'); }
  }

  // The page is only ever moved while the stage is pinned, so nothing is seen to move. park: to a place, the push
  // still running. put: to where a room rests, the push over.
  function park(yy) {
    if (Math.abs(window.scrollY - yy) >= 1) { if (diag) { diag.moved(); diag.ev('park', Math.round(window.scrollY - top), Math.round(yy - top)); } selfY = yy; window.scrollTo(0, yy); }
    y = yy;
  }
  function put(room) {
    side = room;
    park(restY(room));
    stroke = { from: y, own: true, kind: 'rest', room, doneAt: 0, doneA: 0 };
  }
  function begin(kind) {
    // A new push starts from the room the last one left the page in, not from wherever its momentum had run on to.
    // While the turn is still being played it starts from where the page is seen to be (a finger put on the turning
    // page takes it up from there), with the rest of the turn and the whole spare stretch ahead of it: what it adds
    // runs out with the rest, and the page does not leave a room it is still turning to.
    if (frozen == null && pinnedAt(window.scrollY) && !zoomed()) {
      if (!stroke.own) { if (p === stroke.room) { side = stroke.room; park(restY(side)); } }
      else {
        const q = turnAt(window.scrollY), far = 1 - side;
        if (side ? q <= 0 : q >= 1) { if (Math.abs(p - far) < .02) { side = far; park(restY(far)); } else park(top + (side ? G : d0) + p * R); }
      }
    }
    const at = window.scrollY;
    // a scrollbar or a link is followed as it goes: it has no momentum to be caught
    stroke = { from: at, own: kind === 'other' || pinnedAt(at), kind, room: at < top ? 0 : 1, doneAt: 0, doneA: 0 };
    if (diag) diag.ev('begin', kind, Math.round(at - top), stroke.own ? 'own' : 'carried', p.toFixed(2));
  }
  // momentum dies away; a hand does not
  const kept = (now) => stroke.kind === 'wheel' && stroke.doneAt && now - stroke.doneAt > KEPT && now - wheelAt < 60 && wRate > .75 * (stroke.doneA || wPeak) && wRate > .05;

  // where the page is to turn to, the stage pinned
  function pinned(now) {
    // over: nothing has moved for a while (longer for a scrollbar, which may only be held still)
    const still = Math.min(now - lastScrollAt, now - wheelAt);
    const idle = !touching && still > (stroke.kind === 'other' ? 600 : IDLE) && now - touchEndAt > 80;
    if (!stroke.own) {
      // A scroll that began outside the room and only carried the page in: the room it reaches catches it.
      // (Under a finger too: the drag that brings a room in does not turn the page. The page is never moved under a
      // finger, though: it is put right once the finger has gone.)
      const room = stroke.room;
      if (!stroke.doneAt) { stroke.doneAt = now; stroke.doneA = wRate; }
      if (!touching && kept(now)) { park(restY(room)); stroke.own = true; if (diag) diag.note('let go: the scroll was kept up'); }
      else {
        if (idle) { if (diag && Math.abs(y - restY(room)) >= 1) diag.note(`caught in the ${room ? 'morning' : 'night'} room`); put(room); }
        else if (!touching && Math.abs(y - restY(room)) > OVER * H) park(restY(room));
        return room;
      }
    }
    // A push made in the room: the page turns with it.
    let q = turnAt(y);
    const far = 1 - side;
    if (idle && q > 0 && q < 1) {
      // Left part way across, the turn finishes by itself, the way it was going (a push too small to be a turn goes
      // back): the page is put at the wall it was heading for.
      const sure = stroke.kind === 'key' ? 0 : SURE / R;
      const room = dir > 0 ? (q > sure ? 1 : 0) : (q < 1 - sure ? 0 : 1);
      if (diag) diag.note(`finished in the ${room ? 'morning' : 'night'} room`);
      if (room === far) { park(wallY()); q = far; } else { put(room); return room; }
    }
    if (side ? q <= 0 : q >= 1) {
      // Across: what is left of the push runs out behind the wall. The room becomes the page's own (the scroll
      // measured from its rest, a push away from it leaving) only once the turn has been played to its end.
      if (!stroke.doneAt) { stroke.doneAt = now; stroke.doneA = wRate; }
      if (!touching) {
        const there = Math.abs(p - far) < .02;
        if (there && idle) put(far);
        else if (there && kept(now)) { put(far); if (diag) diag.note('let go: the scroll was kept up'); }
        else if (stroke.kind !== 'other' && Math.abs(y - wallY()) > OVER * H) park(wallY());   // a scrollbar is not fought
      }
      return far;
    }
    stroke.doneAt = 0;
    return q;
  }

  function tick(now) {
    raf = 0;
    const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0;
    lastT = now;
    const was = p, pin = frozen == null && pinnedAt(y);
    let to;
    if (frozen != null) to = frozen;
    else if (swipe && swipe.on) to = swipe.q;
    else if (pin) to = zoomed() ? turnAt(y) : pinned(now);
    else to = y < top ? 0 : 1;
    if (swipe && swipe.on) { p = to; pv = swipe.v; }     // under a finger: one to one
    else follow(to, dt);
    if (p < 0 || p > 1) { p = clamp(p, 0, 1); pv = 0; }  // a wall is a wall
    apply(dt);
    if (diag) diag.frame(dt, was !== p, turnAt(y));
    const busy = p !== to || grown !== growTo || (swipe && swipe.on) || (pin && !zoomed() && (!stroke.own || stroke.kind !== 'rest' && (stroke.doneAt || (p > 0 && p < 1))));
    if (busy) raf = requestAnimationFrame(tick); else lastT = 0;
  }
  const wake = () => { if (!raf && turning) raf = requestAnimationFrame(tick); };

  window.addEventListener('scroll', () => {
    const ny = window.scrollY, now = performance.now();
    if (selfY != null && Math.abs(ny - selfY) <= 1) { selfY = null; y = ny; wake(); return; }   // the page as this script put it
    selfY = null;
    // a scroll out of nowhere (a scrollbar, a link) is a push of its own; a gap in a finger's momentum is not
    if (now - lastScrollAt > 400 && now - wheelAt > 400 && now - keyAt > 600 && !touching && now - touchEndAt > 1200) begin('other');
    if (ny !== y) dir = ny > y ? 1 : -1;
    y = ny; lastScrollAt = now;
    if (turning) { if (y < top) side = 0; else if (y > top + T) side = 1; }
    if (!near || y <= 4 || now - reachAt > 500) { reachAt = now; reach(); }
    wake();
  }, { passive: true });
  window.addEventListener('touchstart', () => { touching = true; begin('touch'); wake(); }, { passive: true });
  const untouch = (ev) => {
    if (ev.touches && ev.touches.length) return;
    touching = false; touchEndAt = performance.now();
    // What the lifted finger's momentum goes on to add runs out from the wall (or the room's rest), not from wherever
    // the finger left the page: the whole spare stretch is ahead of it.
    const yy = window.scrollY;
    if (frozen == null && pinnedAt(yy) && !(swipe && swipe.on) && !zoomed()) {
      if (!stroke.own) park(restY(stroke.room));
      else if (stroke.kind !== 'other') { const q = turnAt(yy); if (side ? q <= 0 : q >= 1) park(wallY()); }
    }
    wake();
  };
  window.addEventListener('touchend', untouch, { passive: true });
  window.addEventListener('touchcancel', untouch, { passive: true });
  // A wheel's events say where one push ends and the next begins: after a pause, on a turn the other way, and where
  // the rate of a push that was dying away rises again (a new swipe inside the momentum of the last). The pause is
  // measured on the events' own times and the rate over 32 ms at least, so a busy moment that delivers the events
  // late, or several as one, does not make a new push.
  window.addEventListener('wheel', (ev) => {
    if (ev.ctrlKey || !turning) return;
    const dy = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * H : ev.deltaY;
    if (!dy) return;
    const a = Math.abs(dy), t = ev.timeStamp;
    let fresh = t - wheelStamp > 120 || dy * wheelDy < 0;
    if (fresh) { wAcc = a; wFrom = t - 16; wRate = wPeak = 0; wFalling = false; }
    else {
      wAcc += a;
      if (t - wFrom >= 32) {
        const r = wAcc / (t - wFrom);                    // px a millisecond
        wAcc = 0; wFrom = t;
        if (wFalling && r > 1.6 * wRate + .3) { fresh = true; wPeak = 0; wFalling = false; }
        wPeak = Math.max(wPeak, r);
        if (r < .8 * wPeak) wFalling = true;
        wRate = r;
      }
    }
    if (fresh) begin('wheel');
    wheelAt = performance.now(); wheelStamp = t; wheelDy = dy;
    wake();
  }, { passive: true });
  window.addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || !turning || frozen != null) return;
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(ev.key)) { keyAt = performance.now(); begin('key'); wake(); return; }
    // sideways: the arrows turn the page while a room is in the window
    const el = ev.target;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && !ev.shiftKey && pinnedAt(window.scrollY)) {
      const room = ev.key === 'ArrowRight' ? 1 : 0;
      if (Math.round(p) !== room || (p > 0 && p < 1)) { put(room); wake(); }
    }
  }, { passive: true });

  // A finger moved sideways turns the page with it, one to one (the stylesheet leaves the browser only the up and down
  // of a touch on the stage). Let go, it finishes the way it was going, or to the nearer room if it was held still.
  const swipeEnd = (ev) => {
    if (!swipe || ev.pointerId !== swipe.id) return;
    const sw = swipe; swipe = null;
    if (!sw.on) return;
    const room = Math.abs(sw.v) > .3 ? (sw.v > 0 ? 1 : 0) : (sw.q >= .5 ? 1 : 0);
    p = sw.q; pv = (sw.q <= 0 && sw.v < 0) || (sw.q >= 1 && sw.v > 0) ? 0 : clamp(sw.v, -1 / PACE, 1 / PACE);
    if (diag) diag.note(`swiped to the ${room ? 'morning' : 'night'} room`);
    put(room);
    wake();
  };
  if (window.PointerEvent) {
    stage.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType !== 'touch' || !ev.isPrimary || !turning || frozen != null || zoomed()) return;
      swipe = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false, base: 0, q: 0, v: 0, x: ev.clientX, t: performance.now() };
    }, { passive: true });
    window.addEventListener('pointermove', (ev) => {
      if (!swipe || ev.pointerId !== swipe.id) return;
      const now = performance.now();
      if (!swipe.on) {
        const dx = ev.clientX - swipe.x0, dy = ev.clientY - swipe.y0;
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { swipe = null; return; }   // up or down: the page's own scroll
        if (Math.abs(dx) < 10 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
        if (!pinnedAt(window.scrollY)) { swipe = null; return; }
        swipe.on = true; swipe.x0 = swipe.x = ev.clientX; swipe.t = now; swipe.base = swipe.q = p;
        stroke = { from: window.scrollY, own: true, kind: 'swipe', room: side, doneAt: 0, doneA: 0 };
      }
      swipe.q = clamp(swipe.base - (ev.clientX - swipe.x0) / W, 0, 1);
      if (now > swipe.t) swipe.v = .6 * swipe.v + .4 * ((swipe.x - ev.clientX) / W) / ((now - swipe.t) / 1000);
      swipe.x = ev.clientX; swipe.t = now;
      wake();
    }, { passive: true });
    window.addEventListener('pointerup', swipeEnd, { passive: true });
    window.addEventListener('pointercancel', swipeEnd, { passive: true });
  }

  // Nothing of the rooms is asked of the device while the page is at its top, where the film plays: their pictures
  // are opened once the page has been scrolled on from there, and their moving pieces are layers of their own only
  // while it is off the top and the rooms are within a window and a half of the window.
  const pics = [...root.querySelectorAll('img')];
  let opened = false;
  function reach() {
    const yy = window.scrollY, vh = window.innerHeight || H || 1, from = root.getBoundingClientRect().top + yy;
    const on = frozen != null || (yy > 4 && yy + 2.5 * vh > from && yy < from + root.offsetHeight + 1.5 * vh);
    if (on === near) return;
    near = on;
    root.classList.toggle('is-near', on);
    if (on && !opened) { opened = true; pics.forEach((im) => { if (im.decode) im.decode().catch(() => {}); }); }
    if (on) drawSky();
  }

  // ── ?debug=rooms: what the device measures ───────────────────────
  let diag = null;
  if (debug) {
    const el = document.createElement('pre');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9;margin:0;padding:8px 10px;font:11px/1.45 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.72);white-space:pre-wrap;pointer-events:none';
    document.body.appendChild(el);
    const iv = [], notes = [];
    const pct = (a, f) => { if (!a.length) return 0; const s = a.slice().sort((x, z) => x - z); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
    let shown = 0, moves = 0, past = 0, wasPinned = false;
    const log = [];
    diag = {
      log,
      ev(...a) { log.push([Math.round(performance.now()), ...a]); if (log.length > 4000) log.splice(0, 2000); },
      note(s) { notes.push(s); if (notes.length > 3) notes.shift(); this.ev('note', s); },
      moved() { moves++; },
      frame(dt, moved, q) {
        if (moved && dt) iv.push(dt * 1000);
        // a push whose work was done (a room reached, a turn made) and that still carried the page out of the stage
        const pin = pinnedAt(y);
        if (wasPinned && !pin && (!stroke.own || stroke.doneAt)) { past++; this.note('a push ran on past the room'); }
        wasPinned = pin;
        const now = performance.now();
        if (now - shown < 200) return;
        shown = now;
        el.textContent = [
          `rooms ${turning ? 'turn' : 'stacked'} · ${desk ? 'desk' : 'phone'} · stage ${W}×${H} · dpr ${dpr} · pinned for ${T} px (${d0}+${R}+${G})`,
          `across ${p.toFixed(3)} · scroll says ${q.toFixed(3)} from the ${side ? 'morning' : 'night'} side · at ${Math.round(y - top)} · push: ${stroke.kind}${stroke.own ? '' : ', carried in'}${stroke.doneAt ? ', done' : ''}`,
          `sky ${sky.width}×${sky.height}${skyData ? '' : ' (no field)'} · pictures ${pics.filter((i) => i.complete && i.naturalWidth).length}/${pics.length} (${pics.map((i) => (i.currentSrc || '').split('/').pop().replace('.webp', '')).join(' ')})`,
          `turning frames ${iv.length} · p50 ${pct(iv, .5).toFixed(0)} · p95 ${pct(iv, .95).toFixed(0)} · worst ${(iv.length ? Math.max(...iv) : 0).toFixed(0)} ms · over 34 ms: ${iv.filter((v) => v > 34).length}`,
          `page moved unseen ${moves} times · pushes that ran on past a room: ${past}`,
          notes.length ? notes.join(' · ') : '',
        ].filter(Boolean).join('\n');
      },
    };
  }

  // ── wiring ────────────────────────────────────────────────────────
  if (frozen != null) html.classList.add('is-rooms-frozen');
  let again = 0;
  const relayout = () => { cancelAnimationFrame(again); again = requestAnimationFrame(() => { layout(); wake(); }); };
  window.addEventListener('resize', relayout);
  mqDesk.addEventListener('change', relayout);
  mqStill.addEventListener('change', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);   // the words' height is the typeface's
  window.addEventListener('load', relayout);
  if (vv) vv.addEventListener('resize', () => { stage.style.touchAction = zoomed() ? 'auto' : ''; });
  layout();
  if (frozen != null) { p = frozen; apply(); }
  reach();
  wake();

  window.__rooms = {
    state: () => ({ turning, desk, W, H, top, T, d0, R, G, y0: restY(0), y1: restY(1), side, p, q: turnAt(y), y, dir, frozen, own: stroke.own, kind: stroke.kind, doneAt: stroke.doneAt, grown, done: { ...done }, sky: [sky.width, sky.height], busy: !!raf }),
    seek: (x) => { frozen = clamp(+x, 0, 1); p = frozen; pv = 0; html.classList.add('is-rooms-frozen'); reach(); apply(); },
    log: () => (diag ? diag.log : []),
  };
})();
