/* ArtiCYa v2 — "Your adventure starts here.", the film's last stop.
 *
 * A scroll at "What you gain", and the page goes into the last of its photographs, "All expenses covered". The print
 * straightens and comes near; its paper opens round us like a window and is gone by two thirds of the way; and the road, the walkers,
 * the lake and the mountains are no longer a picture on a line but where we are, a few steps behind the group. The paper plane
 * passes us and goes on ahead. At the hero the title sets behind the mountains; here it rises from behind them, there to be
 * read before the photograph has quite come to rest. A scroll up plays it all back, out through the paper to the line.
 *
 * The photograph (hero-1) moves as what it is, one flat picture: it grows as a whole, and at rest nothing moves it. Only its
 * sky is cut from it (design/rebuild/tools/start), for the title to come up from behind the mountains, and goes on over its
 * top. (It had depth at first. With the walkers cut out, the owner saw the cuts; in one piece, that it stretched.)
 *
 * gain.js makes this once its own line hangs, and draws it inside its frame, on its canvas:
 *   const N = start({ gl, link, settle, send, twice, bind, calm, section, end });
 *   const come = N.fetch(win)       its pictures are asked for
 *   await N.load(win, spot, come)   and are in, and its program; spot: where the photograph lies on the print
 *   N.lay(win, spot)                the window has changed
 *   N.at(t)                         the camera t seconds in: { Z, from, to } the print's (how much nearer, and its middle from
 *                                   where to where), open [x0, y0, x1, y1] its picture's place in the window, all: it is all of it
 *   N.draw(t, on, eve)              the photograph, inside `open`; eve: how much of the evening has come over it, 0 to 1
 *   N.words(t)                      the page's words and sky
 * Lengths of the photograph are in halves of its px: it is 1512 x 1115 of them.
 */

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const span = (x, a, b) => clamp((x - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (x) => x * x * (3 - 2 * x);
const s5 = (x) => x * x * x * (x * (6 * x - 15) + 10);
const eOut = (x, p) => 1 - (1 - x) ** p;

const W0 = 1512, H0 = 1115, UP = 300, SKY = 940;          // the photograph; how far its sky goes on over it, and all its sky's height

/* ── the shaders ──────────────────────────────────────────────────── */
// rows of the photograph (the first, and how many), all its width, laid in the window: map is how large, and where its corner lies
const VS = `layout(location = 0) in vec2 p; uniform vec3 map; uniform vec2 win, rows; out vec2 uv;
void main() { uv = p; gl_Position = vec4(((vec2(p.x * ${W0}., rows.x + p.y * rows.y) * map.x + map.yz) / win * 2. - 1.) * vec2(1, -1), 0, 1); }`;
// On the print the photograph is seen in the light over the lake (gain.js); as the window opens it takes its own.
const FS = `in vec2 uv; uniform sampler2D t; uniform float own, eve; out vec4 o;
void main() {
  o = texture(t, uv, -.5);
  if (own < 1.) { vec3 c = pow(o.rgb / max(o.a, 1e-3), vec3(2.2)) * .87; c = mix(c, .78 + .22 * tanh((c - .78) / .22), step(.78, c)); o.rgb = mix(pow(c, vec3(1. / 2.2)) * o.a, o.rgb, own); }
  o.rgb *= mix(vec3(1), vec3(.23, .28, .47), eve);
}`;

// the land's highest px in each of 378 columns, in those halves (design/rebuild/tools/film/pack.py)
const TOPS = '000000000000000000000004040c0c0c0g0g0k0k0k0o0o0s0s0w181k1k1g1g1g1g1k1k1o1o1s1s1w20242k2k2k2o2s2s2w30302o2s2w2s28282c282c2c2c2c2g2g2g2g2k2k2g2k2s2w2w2s383c3g3c3g3k3o3s3w4c4c48484g5o5k5k5s5o5s60606g6w787s7s7w7w7w7w7w808488888c888c8k8w8w8s8w8w909094989c9g9g9k9k9k9s9wa0a0a4a09w9w9w9wa0a0a0a4acagagasb8bcbcbcbcbcbgbgbkbkbsbwbwc0c4c8ccd4d8d8d8dcd8d8d8d4d4d0cwcwcscockcgcgcgccccccc8c8c4c4c4c4c0c0c0c0c0c4c4c4c4c4c4c4c0c0c0c0c0bwbwbsbsbsbsbsbobobobobobobobkbkbkbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbgbkbkbkbkbkbkbgbcb8b4b0awawasaoaoaoaoaoaoaoakakagagagacacacacaca8a8a8a8a8a4a4a0a09w9w9s9s9o9o9k9k9k9k9k9g9c9c9898989494908w8w8s8s8s8s8s8o8o8o8o8o8o8o8o8o8k8o8o8o8o8k8k8k8g8g8g8g8888888884848488888888888484848080807w7w7w7w7s7s7s7o7o7o7o7o7o7k7k7k7k7k7g7g7g7g7c7c7g7g';

export default function start({ gl, link, settle, send, twice, bind, calm, section, end: END }) {
  const title = section.querySelector('.start__title'), lines = [...title.querySelectorAll('.ln > span')], rest = [...section.querySelectorAll('.start__lead, .start__cta')];
  const sky = document.createElement('img'), pane = document.createElement('div');   // (moved by its box, as gain.js's)
  Object.assign(sky, { alt: '', decoding: 'async', draggable: false }); pane.className = 'start__sky'; pane.append(sky);
  let ready = false, prog = null, quad = null, tx = {}, tops = null;
  let W = 0, H = 0, desk = false, spot = null, R = null, out = null, open0 = 0, rise = 0, shown = null, nearer = 1;

  /* ── where the photograph comes to rest ────────────────────────── */
  // R: s css px to a unit, x y the photograph's point at the window's middle. The words stand in its sky: on a desktop at
  // the right of the hill, on a phone over the walkers. A stranger's head at its foot on the right (from 1375, under 770)
  // stays out of the window, and on a phone nobody is cut by its left edge (the nearest walkers end at 548).
  function place() {
    if (desk) {
      let x0 = 132, x1 = 1502, s = W / (x1 - x0), y1 = 768;
      if (H / s > 768 + 150) { x1 = 1372; x0 = 82; s = W / (x1 - x0); y1 = Math.min(1108, H / s - 70); }
      R = { s, x: x0 + W / 2 / s, y: y1 - H / 2 / s };
    } else {
      const s = Math.max(H / 1108, W / 780), x0 = clamp(862 - W / 2 / s, 552, 1372 - W / s);
      R = { s, x: x0 + W / 2 / s, y: 1108 - H / 2 / s };
    }
    // the skyline over what an element stands on, in the window, as c has the photograph: its highest and its lowest
    const line = (el, c) => {
      const a = el.offsetLeft - 4, b = a + el.offsetWidth + 8; let hi = 1e9, lo = -1e9;
      for (let i = 0; i < tops.length; i++) { const x = W / 2 + ((i + .5) / tops.length * W0 - c.x) * c.s; if (x > a && x < b) { const y = H / 2 + (tops[i] - c.y) * c.s; hi = Math.min(hi, y); lo = Math.max(lo, y); } }
      return [hi, lo];
    };
    // the title and the sentence have nothing but sky behind them: in a low window there is that much more of it
    const over = Math.max(...[title, rest[0]].map((el) => el.offsetTop + el.offsetHeight + 8 - line(el, R)[0]));
    if (over > 0) R.y = Math.max(R.y - over / R.s, H / 2 / R.s - 196);
    // The paper is to be out of the window by the time the window is a little less wide than the photograph, or holds a little
    // more of it than at rest: out.g of the way. By then its opening, out.r times the print's from out.x y, holds all the
    // window, and it never opens past the photograph's sides or its foot; over its top there is sky.
    {
      const p = spot, uw = p.w / p.s, uh = p.h / p.s, z = Math.min(W0 * R.s / W * .985, 1.12); out = { bx: 0, by: 0 };
      // (and by then the window lies within them itself: the way there bends that much)
      { const [x, y] = way(z), w = W / 2 / R.s * z + 2, h = H / 2 / R.s * z + 2, b = bend(z); out = { bx: (Math.max(0, w - x) - Math.max(0, x + w - W0)) / b, by: -Math.max(0, y + h - H0) / b }; }
      const c = look(1 - Math.log(z) / Math.log(R.s / p.s)), w = W / 2 / c.s + 1, h = H / 2 / c.s + 1, r = Math.max(2 * w / uw, 2 * h / uh, 1.02) * 1.001;
      out = { ...out, g: c.g, r, x: clamp(p.u - (r - 1) * uw / 2, Math.max(0, c.x + w - uw * r), Math.min(W0 - uw * r, c.x - w)), y: clamp(p.v + uh - uh * r, c.y + h - uh * r, Math.min(H0 - uh * r, c.y - h)) };
    }
    // when it is
    open0 = END; for (let t = .2; t <= END; t += .005) if (at(t).all) { open0 = t; break; }
    // the title comes up from behind the land: from under the lowest of the skyline it then stands over
    rise = Math.max(60, line(title, at(open0))[1] - title.offsetTop + 6);
    sky.style.width = W0 * R.s + 'px'; shown = null;
  }

  /* ── the camera ────────────────────────────────────────────────── */
  // Straight in, all but for a bend that keeps the window on the photograph (out.bx by). z: how much more of the photograph
  // the window holds than at rest; g: how much of the way is done (0 on the print, 1 at rest). s, x, y as in R.
  const bend = (z) => { const v = (z - 1) / .5; return v * Math.exp(1 - v) * (1 - (z - 1) / (R.s / spot.s - 1)); };
  const way = (z) => { const p = spot, k = (z - 1) / (R.s / p.s - 1), b = bend(z); return [mix(R.x, p.u + (W / 2 - p.x) / p.s, k) + out.bx * b, mix(R.y, p.v + (H / 2 - p.y) / p.s, k) + out.by * b]; };
  function look(g) { const z = (R.s / spot.s) ** (1 - g), [x, y] = way(z); return { g, s: R.s / z, x, y }; }
  // Off at once, quick through the paper, then a long glide. The paper is a little nearer than what is seen in it, so it grows a little faster.
  function at(t) {
    const c = look(1 - (1 - span(t, 0, END) ** 1.8) ** 5), { g, s, x, y } = c, p = spot, uw = p.w / p.s, uh = p.h / p.s;
    const q = ss(span(g, .30, out.g)) + Math.max(0, g - out.g) * 2, r = mix(1, out.r, q), xl = mix(p.u, out.x, q), yt = mix(p.v, out.y, q);
    const X = (u) => W / 2 + (u - x) * s, Y = (v) => H / 2 + (v - y) * s, open = [X(xl), Y(yt), X(xl + uw * r), Y(yt + uh * r)];
    const all = open[0] <= 0 && open[1] <= 0 && open[2] >= W && open[3] >= H;
    return { ...c, open, all, Z: s * r / p.s, from: [p.x + p.w / 2, p.y + p.h / 2], to: [(open[0] + open[2]) / 2, (open[1] + open[3]) / 2] };
  }

  /* ── drawing ───────────────────────────────────────────────────── */
  function draw(t, cv, eve = 0) {                           // cv: { w, h }, what is drawn on
    const c = at(t), { u, p } = prog, x0 = Math.max(0, c.open[0]), y0 = Math.max(0, c.open[1]), x1 = Math.min(W, c.open[2]), y1 = Math.min(H, c.open[3]);
    if (x1 <= x0 || y1 <= y0) return;
    if (!c.all) { const a = Math.round(x0 * cv.w / W), b = Math.round(x1 * cv.w / W), e = Math.round((H - y1) * cv.h / H), f = Math.round((H - y0) * cv.h / H); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, e, b - a, f - e); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(p); gl.uniform1i(u.t, 0); gl.uniform2f(u.win, W, H); gl.uniform1f(u.own, ss(span(t, .10, .32))); gl.uniform1f(u.eve, eve);
    const z = 1 + .11 * eve, X = (v, m) => m + (v - m) * z; gl.uniform3f(u.map, c.s * z, X(W / 2 - c.x * c.s, W / 2), X(H / 2 - c.y * c.s, H * .44) - Math.min(3.5, 60 * eve));   // (and a step or two nearer to it, its sky with it; the land over the ridge's own edge, which is in the sky's picture and stays light)
    if (z !== nearer) { nearer = z; pane.style.transform = `translate(${X(W / 2 - c.x * c.s, W / 2).toFixed(2)}px, ${X(H / 2 - (c.y + UP) * c.s, H * .44).toFixed(2)}px) scale(${(c.s / R.s * z).toFixed(5)})`; }
    gl.bindVertexArray(quad);
    const lay = (tex, y, h) => { bind(0, tex); gl.uniform2f(u.rows, y, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (t < open0) lay(tx.sky, -UP, SKY);                 // once the paper is out of the window the sky is the page's own, under the title
    lay(tx.land, 0, H0);
    gl.bindVertexArray(null);
    if (!c.all) gl.disable(gl.SCISSOR_TEST);
  }

  /* ── the words ─────────────────────────────────────────────────── */
  function words(t) {
    if (t === shown) return;
    shown = t;
    const c = at(t); pane.style.transform = `translate(${(W / 2 - c.x * c.s).toFixed(2)}px, ${(H / 2 - (c.y + UP) * c.s).toFixed(2)}px) scale(${(c.s / R.s).toFixed(5)})`;
    section.classList.toggle('is-on', t > 0); section.classList.toggle('is-open', t >= open0); section.classList.toggle('is-in', t >= END - .15);
    // (all of it within what is left of the film once the paper is out of the window)
    const late = (q) => mix(open0, END, q);
    lines.forEach((el, i) => { const k = eOut(span(t, late(i * .07), late(.86 + i * .07)), 2.7); el.style.transform = k >= 1 ? '' : `translateY(${(rise * (1 - k)).toFixed(1)}px)`; });
    // (the sentence once the title has passed the place where it stands)
    rest.forEach((el, i) => { const k = eOut(span(t, late(.60 + i * .06), late(.94 + i * .06)), 2); el.style.opacity = k >= 1 ? '' : k.toFixed(3); el.style.transform = k >= 1 ? '' : `translateY(${(18 * (1 - k)).toFixed(1)}px)`; });
  }

  /* ── getting ready ─────────────────────────────────────────────── */
  const take = (w, sp) => { W = w.W; H = w.H; desk = w.desk; spot = sp; };
  return {
    end: END,
    get ready() { return ready; },
    fetch(w) {
      const set = (w.desk ? w.W * w.dpr > 1850 : w.H * w.dpr > 1900) ? 'd' : 'm', url = (n) => `start/${n}.webp`;
      prog = link(VS, FS);
      sky.src = url('sky'); section.prepend(pane);
      return Promise.all([twice(gl, url('land-s'), url('land-' + set), { how: 'alpha', sharp: true }, (t) => { tx.land = t; }), send(gl, url('sky')).then((r) => { tx.sky = r.t; }), sky.decode().catch(() => {})]);
    },
    async load(w, sp, come) {
      tops = new Float32Array(TOPS.length / 2).map((_, i) => parseInt(TOPS.slice(2 * i, 2 * i + 2), 36));
      await come;
      const built = gl.getExtension('KHR_parallel_shader_compile');
      if (built) while (!gl.getProgramParameter(prog.p, built.COMPLETION_STATUS_KHR)) await calm();
      for (const job of [() => settle(prog), () => { quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }, () => { take(w, sp); place(); }]) { await calm(); job(); }
      ready = true;
    },
    lay(w, sp) { if (!tops) return; take(w, sp); place(); },
    at, draw, words,
    hide() { shown = null; section.classList.remove('is-on', 'is-open', 'is-in'); },
    undo() { pane.remove(); section.classList.remove('is-on', 'is-open', 'is-in'); [title, ...lines, ...rest].forEach((el) => el.removeAttribute('style')); },
    get open() { return open0; },
    // the still under the same photograph (v2.css), as a background's place and size; none where it does not reach
    get still() {
      const [x, y, w, h] = W < 720 ? [552, -190, 698, 1298] : [82, -196, 1420, 1311], X = W / 2 - (R.x - x) * R.s, Y = H / 2 - (R.y - y) * R.s;
      return X < 1 && Y < 1 && X + w * R.s > W - 1 && Y + h * R.s > H - 1 ? { W, H, at: `${X.toFixed(2)}px ${Y.toFixed(2)}px`, size: `${(w * R.s).toFixed(2)}px ${(h * R.s).toFixed(2)}px` } : null;
    },
    state: () => ({ R, spot, out, open0, rise, at }),
  };
}
