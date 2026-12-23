/* ArtiCYa v2, FAQ: the strip of paper is a real concertina.
 *
 * It comes folded up under its first panel and falls open. Under every question there is a fold with its answer in it: under the pointer
 * the fold gapes a little; pressed it opens flat, its upper side turned to the ground and its lower side to the sky until they are one,
 * and all that hangs under it goes down with it and gives a little at every other fold, as paper does that has been pulled. Pressed
 * again it is folded back.
 *
 * All of it is one small sum of springs, worked out to its end in the few ms after something is asked for and handed to the browser as
 * keyframes: what moves is moved by the compositor, at the screen's own rate, whatever the page is doing. Asked again on the way it goes
 * on from where it is, as fast as it was going. At rest there is nothing of it: the page is as faq.css lays it, each question a <details>,
 * so it is found, copied, printed and read out as text.
 *
 * ?slow=5
 */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const html = document.documentElement, glade = $('.glade'), strip = $('.strip'), foot = $('.foot'), rows = [...strip.children];
const SLOW = +new URLSearchParams(location.search).get('slow') || 1, HALF = Math.PI / 2, FAR = 1100;       // FAR: how far the eye is from the paper, px
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// u: how far open its fold is (0 folded away behind, 1 flat); p: how far it gapes, px; L: how long its paper is
const asks = $$('.ask', strip).map((el) => ({ el, row: rows.indexOf(el), sum: $('summary', el), ans: $('.ask__a', el), u: 0, v: 0, to: 0, p: 0, pv: 0, pto: 0, L: 0, fold: null }));
let give = 0, giveV = 0;                                    // how much every fold under what moves gives, px
let run = null, falling = null;
// what goes by under the window: the page, or on an iPhone the pane the page is in (index.html)
const pane = $('.pane'), own = () => !!pane && getComputedStyle(pane).overflowY === 'auto', upTo = () => Math.round(own() ? pane.scrollTop + pane.clientHeight : window.scrollY + window.innerHeight);      // upTo: how far down it is seen

// the fold at u: its angle from flat, and how long it is seen to be
const angle = (u) => (1 - u) * HALF;
const length = (u, L) => { const a = angle(u); return L * Math.cos(a) * FAR / (FAR + L / 2 * Math.sin(a)); };
function unlength(px, L) { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (length(m, L) < px) a = m; else b = m; } return (a + b) / 2; }

/* ── what is asked for, worked out to its end ─────────────────────── */
const STEP = 1 / 480, EACH = 8;                             // the sum's step, s, and how many of them to a keyframe
const OPEN = { w: 11.8, z: .80 }, SHUT = { w: 13.5, z: .96 }, GAPE = { w: 26, z: .9 }, GIVE = { w: 19, z: .22, k: .0040 };
function reckon() {
  const first = Math.min(...asks.filter((q) => Math.abs(q.u - q.to) > 1e-4 || Math.abs(q.v) > 1e-3).map((q) => q.row), 1e9), out = [];
  const s = asks.map((q) => ({ q, u: q.u, v: q.v, p: q.p, pv: q.pv })), all = () => s.reduce((n, a) => n + (a.q.el.open ? length(a.u, a.q.L) : a.p), 0);
  let g = give, gv = giveV, end = all(), endV = null, was = 0;
  const keep = () => out.push({ s: s.map((a) => ({ u: a.u, v: a.v, p: a.p, pv: a.pv })), g, gv });
  keep();
  for (let i = 1; i <= 1.6 / STEP; i++) {
    let still = Math.abs(g) < .03 && Math.abs(gv) < 1;
    for (const a of s) {
      if (a.q.el.open) { const k = a.q.to ? OPEN : SHUT; a.v += (k.w * k.w * (a.q.to - a.u) - 2 * k.z * k.w * a.v) * STEP; a.u += a.v * STEP; if (a.u < 0) { a.u = 0; a.v = 0; } if (Math.abs(a.u - a.q.to) > .0012 || Math.abs(a.v) > .02) still = false; }
      a.pv += (GAPE.w * GAPE.w * (a.q.pto - a.p) - 2 * GAPE.z * GAPE.w * a.pv) * STEP; a.p += a.pv * STEP; if (Math.abs(a.p - a.q.pto) > .04 || Math.abs(a.pv) > 1) still = false;
    }
    // what hangs there is pulled when the paper over it stops, or is taken up: its folds give, and can go no further together than shut
    const now = all(), vel = (now - end) / STEP, acc = endV == null ? 0 : clamp((vel - endV) / STEP, -26000, 26000); end = now; endV = vel; was += (acc - was) * .08;
    if (first < 1e9) { gv += (-GIVE.w * GIVE.w * g - 2 * GIVE.z * GIVE.w * gv - GIVE.k * was * GIVE.w) * STEP; } else gv += (-GIVE.w * GIVE.w * g - 2 * GIVE.z * GIVE.w * gv) * STEP;
    g += gv * STEP; if (g < 0) { g = 0; gv *= -.25; }
    if (i % EACH === 0 || still) keep();
    if (still) break;
  }
  const z = out[out.length - 1]; z.s.forEach((a, i) => { const q = asks[i]; if (q.el.open) a.u = q.to; a.v = 0; a.p = q.pto; a.pv = 0; }); z.g = 0; z.gv = 0;
  return { out, first: first < 1e9 ? first : 0 };
}
// bring what is known of the folds up to this moment
function now() {
  if (!run) return;
  const f = clamp((performance.now() - run.t0) / 1000 / SLOW / (STEP * EACH), 0, run.out.length - 1), i = Math.floor(f), a = run.out[i], b = run.out[Math.min(i + 1, run.out.length - 1)], m = (x, y) => x + (y - x) * (f - i);
  asks.forEach((q, j) => { for (const k of ['u', 'v', 'p', 'pv']) q[k] = m(a.s[j][k], b.s[j][k]); }); give = m(a.g, b.g); giveV = m(a.gv, b.gv);
}
function play() {
  const { out, first } = reckon(), n = out.length; if (run) run.anims.forEach((a) => a.cancel());
  const time = { duration: (n - 1) * STEP * EACH * 1000 * SLOW, easing: 'linear', fill: 'both' }, anims = [], put = (el, list) => anims.push(el.animate(list, time));
  // how far each thing is from where it is laid: what the folds over it are short of, or give
  const laid = asks.map((q) => (q.el.open ? q.L : 0)), at = out.map((o) => { let y = 0, k = 0, folds = 0; return rows.map((el, r) => { while (k < asks.length && asks[k].row < r) { const q = asks[k]; y += (q.el.open ? length(o.s[k].u, q.L) : o.s[k].p) - laid[k]; if (!q.el.open && q.row > first) folds++; k++; } return y + (first ? folds * o.g : 0); }); });
  rows.forEach((el, r) => { if (at.some((a) => Math.abs(a[r]) > .02)) put(el, at.map((a) => ({ transform: `translateY(${a[r].toFixed(2)}px)` }))); else el.style.transform = ''; });
  const under = out.map((o) => asks.reduce((y, q, j) => y + (q.el.open ? length(o.s[j].u, q.L) - q.L : 0), 0) * carry); if (under.some((y) => Math.abs(y) > .02)) put(foot, under.map((y) => ({ transform: `translateY(${y.toFixed(2)}px)` })));
  asks.forEach((q, j) => {
    if (!q.el.open || out.every((o) => Math.abs(o.s[j].u - 1) < 1e-4)) { drop(q); return; }
    const f = q.fold || (q.fold = pleat(q)), A = out.map((o) => angle(o.s[j].u)), deg = (a) => (a * 180 / Math.PI).toFixed(2);
    put(f.up, A.map((a) => ({ transform: `perspective(${FAR}px) rotateX(${deg(-a)}deg)` }))); put(f.dn, A.map((a, i) => ({ transform: `translateY(${(length(out[i].s[j].u, q.L) - q.L).toFixed(2)}px) perspective(${FAR}px) rotateX(${deg(a)}deg)` })));
    put(f.dark, A.map((a) => ({ opacity: (.66 * Math.max(0, Math.sin(a))).toFixed(3) }))); put(f.dusk, A.map((a) => ({ opacity: (.40 * Math.max(0, Math.sin(a)) ** 2).toFixed(3) })));
  });
  run = { t0: performance.now(), out, anims };
  const me = run; (anims[0] || strip.animate([], time)).finished.then(() => { if (run === me) rest(); }, () => {});
}
// it has come to rest: the page's own layout takes over, in one go
function rest() {
  const z = run.out[run.out.length - 1], anims = run.anims; run = null; give = giveV = 0;
  asks.forEach((q, j) => { q.u = z.s[j].u; q.v = 0; q.p = q.pto; q.pv = 0; drop(q); q.el.classList.remove('is-shut'); if (q.el.open && !q.to) { hold(); q.el.open = false; } });
  let y = 0, k = 0; rows.forEach((el, r) => { while (k < asks.length && asks[k].row < r) { if (!asks[k].el.open) y += asks[k].p; k++; } el.style.transform = y ? `translateY(${y}px)` : ''; });
  anims.forEach((a) => a.cancel());
}

/* ── a fold on its way: the answer, once for each of its two sides ──── */
function pleat(q) {
  const el = document.createElement('div'); el.className = 'fold'; el.setAttribute('aria-hidden', 'true'); el.style.height = q.L + 'px';
  el.innerHTML = '<div class="fold__up"><i></i></div><div class="fold__dn"><i></i></div>'; const [up, dn] = el.children;
  for (const [side, y] of [[up, 0], [dn, -q.L / 2]]) { const c = q.ans.cloneNode(true); c.style.cssText = `position:absolute;left:0;top:${y}px;width:100%;height:${q.L}px;visibility:visible`; side.prepend(c); }
  q.ans.style.visibility = 'hidden'; q.el.append(el); return { el, up, dn, dark: $('i', up), dusk: $('i', dn) };
}
function drop(q) { if (q.fold) { q.fold.el.remove(); q.fold = null; q.ans.style.visibility = ''; } }

/* ── the page's foot ──────────────────────────────────────────────── */
// carry: how much of the strip's growth the page's foot goes down by (none while there is room under the strip)
let carry = 0;
function grow(change) { const y = foot.offsetTop, h = strip.offsetHeight; change(); const d = strip.offsetHeight - h; if (d) carry = clamp((foot.offsetTop - y) / d); }
// A page that gets shorter under the window would jump: it keeps what is in the window until the window has gone up from it.
let held = 0;
function hold() { const need = upTo(); if (glade.offsetHeight - 1 <= need || held) { held = Math.max(held, need); glade.style.minHeight = held + 'px'; } }
for (const el of pane ? [window, pane] : [window]) el.addEventListener('scroll', () => { if (!held || run) return; const need = upTo(); if (need >= held) return; held = need; glade.style.minHeight = held + 'px'; if (glade.offsetHeight > held + 1) { held = 0; glade.style.minHeight = ''; } }, { passive: true });

/* ── pressed ──────────────────────────────────────────────────────── */
function press(q) {
  if (falling) land(); now();
  if (!q.to) { if (!q.el.open) { grow(() => { q.el.open = true; }); q.L = q.ans.offsetHeight; q.u = unlength(q.p, q.L); q.v = 0; } q.to = 1; q.p = q.pv = q.pto = 0; } else { const h = glade.offsetHeight; carry = clamp((h - Math.max(upTo(), h - q.L)) / q.L); q.to = 0; }
  q.el.classList.toggle('is-shut', !q.to); play();
  // an answer that would open under the window's foot is brought up into it, as far as its question stays in the window
  if (q.to) { const top = q.sum.getBoundingClientRect(), under = top.bottom + q.L + 18 - window.innerHeight; if (under > 0) (own() ? pane : window).scrollBy({ top: Math.min(under, top.top - 14), behavior: 'smooth' }); }
}
asks.forEach((q) => {
  q.sum.addEventListener('click', (ev) => {
    if (reduce.matches) return;                             // the browser opens it, at once
    ev.preventDefault();
    const s = getSelection(); if (ev.detail && s && !s.isCollapsed && s.containsNode(q.sum, true)) return;      // it was being copied, not pressed
    press(q);
  });
  // opened by the browser: something in it was looked for and found
  q.el.addEventListener('toggle', () => { if (run || q.el.open === !!q.to) return; q.to = q.u = q.el.open ? 1 : 0; q.p = q.pto = 0; if (q.el.open) q.L = q.ans.offsetHeight; q.el.classList.remove('is-shut'); });
  const gape = (px) => { if (reduce.matches || falling) return; if (q.el.open && !(!q.to && run)) { q.pto = 0; return; } if (q.pto === px) return; now(); q.pto = q.el.open ? 0 : px; play(); };
  q.sum.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') gape(7); }); q.sum.addEventListener('pointerleave', () => gape(0));
  q.sum.addEventListener('focus', () => { if (q.sum.matches(':focus-visible')) gape(7); }); q.sum.addEventListener('blur', () => gape(0));
});
new ResizeObserver(() => { if (run || falling) return; for (const q of asks) if (q.el.open) q.L = q.ans.offsetHeight; }).observe(strip);

/* ── it falls open ────────────────────────────────────────────────── */
// Folded up as a map is, one panel down and the next one back, under the first, which is pegged. Each pair of them opens a moment after the one over it.
function fall() {
  const y = rows.map((el) => el.offsetTop), h = rows.map((el) => el.offsetHeight), N = rows.length, W = 7.4, Z = .60, wd = W * Math.sqrt(1 - Z * Z), T = 1.4, n = Math.round(T * 60);
  const th = (t) => (t <= 0 ? 1 : Math.exp(-Z * W * t) * (Math.cos(wd * t) + Z * W / wd * Math.sin(wd * t))) * 86 / 90 * HALF;     // how far a pair is folded, t after its time
  const keys = rows.map(() => []), dark = rows.map(() => []);
  for (let i = 0; i <= n; i++) {
    let Y = y[0] + h[0]; const left = 1 - clamp((i / n - .82) / .18);                       // (what is left of the springs goes out at the end)
    for (let r = 1; r < N; r++) {
      const k = (r - 1) >> 1, down = r % 2 === 1, a = th(i / 60 - .034 * k) * left, s = FAR / (FAR + h[r] * Math.sin(a)), len = h[r] * Math.cos(a) * s;
      keys[r].push({ transform: `translateY(${(down ? Y - y[r] : Y + len - y[r] - h[r]).toFixed(2)}px) perspective(${FAR}px) rotateX(${((down ? -a : a) * 180 / Math.PI).toFixed(2)}deg)` });
      dark[r].push({ opacity: (Math.max(0, Math.sin(a)) * (down ? .60 : .26)).toFixed(3) }); Y += len;
    }
  }
  const time = { duration: T * 1000 * SLOW, easing: 'linear', fill: 'both' }, anims = [], veils = [];
  rows.forEach((el, r) => {
    if (!r) return; el.style.transformOrigin = r % 2 ? '50% 0' : '50% 100%'; const i = document.createElement('i'); i.className = 'veil'; el.append(i); veils.push(i);
    anims.push(el.animate(keys[r], time), i.animate(dark[r], time));
  });
  falling = { anims, veils }; anims[0].finished.then(land, () => {});
}
function land() { if (!falling) return; const { anims, veils } = falling; falling = null; anims.forEach((a) => a.cancel()); veils.forEach((i) => i.remove()); rows.forEach((el) => { el.style.transformOrigin = ''; }); }

(async () => {
  const pic = $('.glade__view img'), late = (ms) => new Promise((r) => setTimeout(r, ms));
  if (reduce.matches || document.visibilityState === 'hidden') { html.classList.remove('is-due'); return; }
  // (the hand it is written in, and the place it hangs in: neither is waited for long)
  await Promise.all([Promise.race([document.fonts.load('500 30px Caveat'), late(1200)]), Promise.race([pic.decode(), late(900)])].map((p) => p.catch(() => {})));
  if (!html.classList.contains('is-due')) return;           // it was waited for long enough: it hangs there already
  fall(); html.classList.remove('is-due');
})();

window.__faq = { asks, press, state: () => ({ run: !!run, falling: !!falling, open: asks.map((q) => +q.el.open).join('') }) };
