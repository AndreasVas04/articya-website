/* ArtiCYa v2 — "Your adventure starts here.", the film's last stop.
 *
 * A scroll at "What you gain", and the page goes into the last of its photographs, "All expenses covered". The print
 * straightens and comes near; its paper opens round us like a window and goes by; and the road, the walkers, the lake and
 * the mountains are no longer a picture on a line but where we are, a few steps behind the group, catching up with them.
 * The paper plane passes us and goes on ahead. At the hero the title sets behind the mountains; here it rises from behind
 * them. A scroll up plays it all back, out through the paper to the line over the lake.
 *
 * The photograph (hero-1) moves as what it is, one flat picture: it grows as a whole, and at rest nothing moves it. Only its
 * sky is cut from it (design/rebuild/tools/start), for the title to come up from behind the mountains, and goes on over its
 * top. (It had depth at first. With the walkers cut out, the owner saw the cuts; in one piece, that it stretched.)
 *
 * gain.js makes this once its own line hangs, and draws it inside its frame, on its canvas:
 *   const N = start({ gl, link, settle, texture, bind, section, load, end });
 *   await N.load(win, spot, calm)   its pictures and program; spot: where the photograph lies on the print
 *   N.lay(win, spot)                the window has changed
 *   N.at(t)                         the camera t seconds in: { Z, from, to } the print's (how much nearer, and its middle from
 *                                   where to where), open [x0, y0, x1, y1] its picture's place in the window, all: it is all of it
 *   N.draw(t)                       the photograph, inside `open`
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
const FS = `in vec2 uv; uniform sampler2D t; uniform float own; out vec4 o;
void main() {
  o = texture(t, uv, -.5);
  if (own < 1.) { vec3 c = pow(o.rgb / max(o.a, 1e-3), vec3(2.2)) * .87; c = mix(c, .78 + .22 * tanh((c - .78) / .22), step(.78, c)); o.rgb = mix(pow(c, vec3(1. / 2.2)) * o.a, o.rgb, own); }
}`;

export default function start({ gl, link, settle, texture, bind, section, load, end: END }) {
  const title = section.querySelector('.start__title'), lines = [...title.querySelectorAll('.ln > span')], rest = [...section.querySelectorAll('.start__lead, .start__cta')];
  const sky = document.createElement('img');
  Object.assign(sky, { className: 'start__sky', alt: '', decoding: 'async', draggable: false });
  let ready = false, prog = null, quad = null, tx = {}, tops = null;
  let W = 0, H = 0, desk = false, spot = null, R = null, out = null, open0 = 0, rise = 0, shown = null;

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
    open0 = END; for (let t = .5; t <= END; t += .01) if (at(t).all) { open0 = t; break; }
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
  // Quick through the paper, then a glide. The paper is a little nearer than what is seen in it, so it grows a little faster.
  function at(t) {
    const c = look(.905 * s5(span(t, 0, 1.04)) + .095 * ss(eOut(span(t, .20, END), 1.35))), { g, s, x, y } = c, p = spot, uw = p.w / p.s, uh = p.h / p.s;
    const q = ss(span(g, .30, out.g)) + Math.max(0, g - out.g) * 2, r = mix(1, out.r, q), xl = mix(p.u, out.x, q), yt = mix(p.v, out.y, q);
    const X = (u) => W / 2 + (u - x) * s, Y = (v) => H / 2 + (v - y) * s, open = [X(xl), Y(yt), X(xl + uw * r), Y(yt + uh * r)];
    const all = open[0] <= 0 && open[1] <= 0 && open[2] >= W && open[3] >= H;
    return { ...c, open, all, Z: s * r / p.s, from: [p.x + p.w / 2, p.y + p.h / 2], to: [(open[0] + open[2]) / 2, (open[1] + open[3]) / 2] };
  }

  /* ── drawing ───────────────────────────────────────────────────── */
  function draw(t) {
    const c = at(t), { u, p } = prog, cv = gl.canvas, x0 = Math.max(0, c.open[0]), y0 = Math.max(0, c.open[1]), x1 = Math.min(W, c.open[2]), y1 = Math.min(H, c.open[3]);
    if (x1 <= x0 || y1 <= y0) return;
    if (!c.all) { const a = Math.round(x0 * cv.width / W), b = Math.round(x1 * cv.width / W), e = Math.round((H - y1) * cv.height / H), f = Math.round((H - y0) * cv.height / H); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, e, b - a, f - e); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(p); gl.uniform1i(u.t, 0); gl.uniform2f(u.win, W, H); gl.uniform1f(u.own, ss(span(t, .22, .62))); gl.uniform3f(u.map, c.s, W / 2 - c.x * c.s, H / 2 - c.y * c.s);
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
    const c = at(t); sky.style.transform = `translate(${(W / 2 - c.x * c.s).toFixed(2)}px, ${(H / 2 - (c.y + UP) * c.s).toFixed(2)}px) scale(${(c.s / R.s).toFixed(5)})`;
    section.classList.toggle('is-on', t > 0); section.classList.toggle('is-open', t >= open0); section.classList.toggle('is-in', t >= END - .25);
    lines.forEach((el, i) => { const k = eOut(span(t, open0 + i * .07, open0 + .92 + i * .07), 2.7); el.style.transform = k >= 1 ? '' : `translateY(${(rise * (1 - k)).toFixed(1)}px)`; });
    rest.forEach((el, i) => { const k = eOut(span(t, open0 + .62 + i * .10, open0 + 1.08 + i * .10), 2.4); el.style.opacity = k >= 1 ? '' : k.toFixed(3); el.style.transform = k >= 1 ? '' : `translateY(${(18 * (1 - k)).toFixed(1)}px)`; });
  }

  /* ── getting ready ─────────────────────────────────────────────── */
  const take = (w, sp) => { W = w.W; H = w.H; desk = w.desk; spot = sp; };
  return {
    end: END,
    get ready() { return ready; },
    async load(w, sp, calm) {
      prog = link(VS, FS);
      const set = (w.desk ? w.W * w.dpr > 1850 : w.H * w.dpr > 1900) ? 'd' : 'm', url = (n) => `start/${n}.webp`;
      sky.src = url('sky'); section.prepend(sky);
      const [land, air] = await Promise.all([load(url('land-' + set), true, true), load(url('sky'), false, true), sky.decode().catch(() => {})]);
      // the skyline: the land's highest px in each of 378 columns, in the photograph's units
      { const cv = document.createElement('canvas'), n = 378, m = 279, g = cv.getContext('2d', { willReadFrequently: true }); cv.width = n; cv.height = m; g.drawImage(land, 0, 0, n, m); const a = g.getImageData(0, 0, n, m).data; tops = new Float32Array(n).fill(H0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (a[(j * n + i) * 4 + 3] > 128) { tops[i] = j / m * H0; break; } }
      const built = gl.getExtension('KHR_parallel_shader_compile');
      if (built) while (!gl.getProgramParameter(prog.p, built.COMPLETION_STATUS_KHR)) await calm();
      for (const job of [() => settle(prog), () => { quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); },
        ...Object.entries({ land, sky: air }).map(([n, img]) => () => { tx[n] = texture(img); if (img.close) img.close(); }),
        () => { take(w, sp); place(); }]) { await calm(); job(); }
      ready = true;
    },
    lay(w, sp) { if (!tops) return; take(w, sp); place(); },
    at, draw, words,
    hide() { shown = null; section.classList.remove('is-on', 'is-open', 'is-in'); },
    undo() { sky.remove(); section.classList.remove('is-on', 'is-open', 'is-in'); [title, ...lines, ...rest].forEach((el) => el.removeAttribute('style')); },
    get open() { return open0; },
    // the still under the same photograph (v2.css), as a background's place and size; none where it does not reach
    get still() {
      const [x, y, w, h] = W < 720 ? [552, -190, 698, 1298] : [82, -196, 1420, 1311], X = W / 2 - (R.x - x) * R.s, Y = H / 2 - (R.y - y) * R.s;
      return X < 1 && Y < 1 && X + w * R.s > W - 1 && Y + h * R.s > H - 1 ? { W, H, at: `${X.toFixed(2)}px ${Y.toFixed(2)}px`, size: `${(w * R.s).toFixed(2)}px ${(h * R.s).toFixed(2)}px` } : null;
    },
    state: () => ({ R, spot, out, open0, rise, at }),
  };
}
