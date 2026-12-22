/* ArtiCYa v2 — "Your adventure starts here.", the film's last stop.
 *
 * A scroll at "What you gain", and the page goes into the last of its photographs, "All expenses covered". The print
 * straightens and comes near; its paper opens round us like a window and goes by; and the road, the walkers, the lake and
 * the mountains are no longer a picture on a line but where we are, a few steps behind the group, catching up with them.
 * The paper plane passes us and goes on ahead. At the hero the title sets behind the mountains; here it rises from behind
 * them. A scroll up plays it all back, out through the paper to the line over the lake.
 *
 * The photograph (hero-1) stays in one piece, the people in it too; only its sky is cut from it, for the title to come up
 * from behind the mountains. Its depth is a relief: while the camera is still behind, what is near is smaller than it was
 * taken, by how near it is, and goes over smoothly into what is further off, so nothing comes loose and nothing has to be
 * laid in behind anyone. At rest it is the photograph as it was taken, and nothing moves it. (At first the walkers were cut
 * out, each group on its own. The owner saw the cuts.) Its sky goes on over its top.
 *
 * gain.js makes this once its own line hangs, and draws it inside its frame, on its canvas:
 *   const N = start({ gl, link, settle, texture, bind, section, load, end });
 *   await N.load(win, spot, calm)   its pictures and programs; spot: where the photograph lies on the print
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
const most = (a, b, k) => Math.max(a, b) + Math.max(0, k - Math.abs(a - b)) ** 2 / 4 / k;      // the larger of two, without a corner

const W0 = 1512, H0 = 1115, UP = 300, SKY = 940;          // the photograph; how far its sky goes on over it, and all its sky's height
const AHEAD = [745, 560];                                 // where the road goes: what the camera moves towards
const NET = [96, 72];                                     // the land's net, each corner with how near it is (depth.bin, in 32nds)
const BACK = .049;                                        // how far back the camera starts: the nearest walker .84 of his size
const FOOT = 4;                                           // how near the photograph's foot is, at its nearest
const SIDE = 200, LAKE = 440;                             // from its sides to where all of it is drawn in; the lake at its right

/* ── the shaders ──────────────────────────────────────────────────── */
// The photograph laid where the camera has it. q: how near each corner of its net is; the camera further back by `back`
// draws it in towards AHEAD by that, all but its two sides. Past the right one the window looks for a moment (edge, how
// far): the lake there is drawn out as far as that.
const VS = `layout(location = 0) in vec2 p; layout(location = 1) in float q;
uniform vec4 box, at; uniform vec3 map; uniform vec2 win; uniform float back, edge; out vec2 uv;
void main() {
  vec2 P = box.xy + p * box.zw, w = P + (vec2(${AHEAD.join('., ')}.) - P) * (1. - 1. / (1. + back * q)) * vec2(smoothstep(0., ${SIDE}., P.x) * smoothstep(${W0}., ${W0 - SIDE}., P.x), 1.);
  float e = clamp((P.x - ${W0 - LAKE}.) / ${LAKE}., 0., 1.); w.x += edge * e * e * (1.5 - .5 * e);
  uv = at.xy + p * at.zw; gl_Position = vec4(((w * map.x + map.yz) / win * 2. - 1.) * vec2(1, -1), 0, 1);
}`;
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
  let ready = false, prog = null, net = null, few = null, tx = {}, tops = null, near = null;
  let W = 0, H = 0, desk = false, spot = null, R = null, open0 = 0, rise = 0, shown = null;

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
    // the skyline over what an element stands on, in the window t seconds in: its highest and its lowest
    const line = (el, t) => {
      const a = el.offsetLeft - 4, b = a + el.offsetWidth + 8, c = scene(t); let hi = 1e9, lo = -1e9;
      for (let i = 0; i < tops.length; i++) {
        const u = (i + .5) / tops.length * W0, k = 1 - 1 / (1 + c.back * near[Math.round(tops[i] / H0 * NET[1]) * (NET[0] + 1) + Math.round(u / W0 * NET[0])] / 32);
        const x = W / 2 + (mix(u, AHEAD[0], k * ss(span(u, 0, SIDE)) * ss(span(u, W0, W0 - SIDE))) - c.x) * c.s, y = H / 2 + (mix(tops[i], AHEAD[1], k) - c.y) * c.s; if (x > a && x < b) { hi = Math.min(hi, y); lo = Math.max(lo, y); }
      }
      return [hi, lo];
    };
    // the title and the sentence have nothing but sky behind them: in a low window there is that much more of it
    const over = Math.max(...[title, rest[0]].map((el) => el.offsetTop + el.offsetHeight + 8 - line(el, END)[0]));
    if (over > 0) R.y = Math.max(R.y - over / R.s, H / 2 / R.s - 196);
    // when the print's paper is out of the window on every side
    open0 = END; for (let t = .5; t <= END; t += .01) if (at(t).all) { open0 = t; break; }
    // the title comes up from behind the land: from under the lowest of the skyline it stands over, there and at rest
    rise = Math.max(60, line(title, open0)[1] - title.offsetTop + 6, line(title, END)[1] - title.offsetTop + 6);
    sky.style.width = W0 * R.s + 'px'; shown = null;
  }

  /* ── the camera ────────────────────────────────────────────────── */
  // Straight in: quick through the paper, then a glide. s, x, y as in R. The print's picture is a window nearer than what
  // is seen in it, so it grows faster; it opens to the right and up, where there is more to see.
  function at(t) {
    const g = .905 * s5(span(t, 0, 1.10)) + .095 * ss(eOut(span(t, .20, END), 1.35)), p = spot, a = [p.u + (W / 2 - p.x) / p.s, p.v + (H / 2 - p.y) / p.s];
    const s = Math.exp(mix(Math.log(p.s), Math.log(R.s), g)), k = (1 / s - 1 / R.s) / (1 / p.s - 1 / R.s), x = mix(R.x, a[0], k), y = mix(R.y, a[1], k);
    const uw = p.w / p.s, uh = p.h / p.s, r = 1 + (desk ? .62 : .55) * ss(span(g, .30, 1)), xl = p.u - uw * (r - 1) * .30, yt = p.v - uh * (r - 1) * .72;
    const X = (u) => W / 2 + (u - x) * s, Y = (v) => H / 2 + (v - y) * s, open = [X(xl), Y(yt), X(xl + uw * r), Y(yt + uh * r)];
    const all = open[0] <= 0 && open[1] <= 0 && open[2] >= W && open[3] >= H;
    return { g, s, x, y, open, all, Z: s * r / p.s, from: [p.x + p.w / 2, p.y + p.h / 2], to: [(open[0] + open[2]) / 2, (open[1] + open[3]) / 2] };
  }

  // What is seen in the paper: how much further back the camera still is than where the photograph was taken from (back);
  // turned to the right as much as keeps the window off the photograph's left side; and tilted up, sky and all, as much as
  // keeps the photograph's foot under the window's (tilt, in px), or those nearest would be seen to end there.
  function scene(t) {
    const c = at(t), back = BACK * ss(span(t, .20, .58)) * (1 - ss(span(t, .52, END))), left = (W / 2 - Math.max(0, c.open[0])) / c.s, foot = c.y + (Math.min(H, c.open[3]) - H / 2) / c.s;
    const spare = clamp(H0 - R.y - H / 2 / R.s, 0, 24) * ss(span(t, .1, .5)), tilt = Math.max(0, foot - mix(H0, AHEAD[1], 1 - 1 / (1 + back * FOOT)) + spare);
    return { ...c, back, x: most(c.x, left, .01 + 60 * ss(span(t, .2, .6))), y: c.y - tilt, tilt: tilt * c.s };
  }

  /* ── drawing ───────────────────────────────────────────────────── */
  function draw(t) {
    const c = at(t), e = scene(t), { u, p } = prog, map = (s, x, y) => gl.uniform3f(u.map, s, W / 2 - x * s, H / 2 - y * s), cv = gl.canvas;
    const x0 = Math.max(0, c.open[0]), y0 = Math.max(0, c.open[1]), x1 = Math.min(W, c.open[2]), y1 = Math.min(H, c.open[3]);
    if (x1 <= x0 || y1 <= y0) return;
    if (!c.all) { const a = Math.round(x0 * cv.width / W), b = Math.round(x1 * cv.width / W), e = Math.round((H - y1) * cv.height / H), f = Math.round((H - y0) * cv.height / H); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, e, b - a, f - e); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(p); gl.uniform1i(u.t, 0); gl.uniform2f(u.win, W, H); gl.uniform1f(u.own, ss(span(t, .22, .62)));
    // The sky, as far off as anything is, comes to rest sooner than the land: by the time the paper is out of the window it
    // lies where the page's own does (the picture under the title), which is seen from then on.
    if (t < open0) {
      const k = ss(span(t, .25, open0 - .02)), s = Math.exp(mix(Math.log(c.s), Math.log(R.s), k));
      map(s, mix(c.x, R.x, k), mix(c.y, R.y, k) - e.tilt / s); gl.uniform1f(u.back, 0); gl.uniform1f(u.edge, 0);
      gl.uniform4f(u.box, -W0, -UP - SKY, W0 * 3, SKY * 3); gl.uniform4f(u.at, -1, -1, 3, 3); bind(0, tx.sky); gl.bindVertexArray(few.vao); gl.drawElements(gl.TRIANGLES, few.n, gl.UNSIGNED_SHORT, 0);
    }
    map(e.s, e.x, e.y); gl.uniform1f(u.back, e.back); gl.uniform4f(u.at, 0, 0, 1, 1); bind(0, tx.land); gl.bindVertexArray(net.vao);
    gl.uniform1f(u.edge, Math.max(0, e.x + (x1 - W / 2) / e.s + 2 - W0)); gl.uniform4f(u.box, 0, 0, W0, H0); gl.drawElements(gl.TRIANGLES, net.n, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
    if (!c.all) gl.disable(gl.SCISSOR_TEST);
  }

  /* ── the words ─────────────────────────────────────────────────── */
  function words(t) {
    if (t === shown) return;
    shown = t;
    sky.style.transform = `translate(${(W / 2 - R.x * R.s).toFixed(2)}px, ${(H / 2 - (R.y + UP) * R.s + scene(t).tilt).toFixed(2)}px)`;
    section.classList.toggle('is-on', t > 0); section.classList.toggle('is-open', t >= open0); section.classList.toggle('is-in', t >= END - .25);
    lines.forEach((el, i) => { const k = eOut(span(t, open0 + i * .07, open0 + .92 + i * .07), 2.7); el.style.transform = k >= 1 ? '' : `translateY(${(rise * (1 - k)).toFixed(1)}px)`; });
    rest.forEach((el, i) => { const k = eOut(span(t, open0 + .62 + i * .10, open0 + 1.08 + i * .10), 2.4); el.style.opacity = k >= 1 ? '' : k.toFixed(3); el.style.transform = k >= 1 ? '' : `translateY(${(18 * (1 - k)).toFixed(1)}px)`; });
  }

  /* ── getting ready ─────────────────────────────────────────────── */
  function mesh(nx, ny, q) {
    const v = [], ix = [], vao = gl.createVertexArray();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny, q ? q[j * (nx + 1) + i] / 32 : 0);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 12, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: ix.length };
  }
  const take = (w, sp) => { W = w.W; H = w.H; desk = w.desk; spot = sp; };
  return {
    end: END,
    get ready() { return ready; },
    async load(w, sp, calm) {
      prog = link(VS, FS);
      const set = (w.desk ? w.W * w.dpr > 1850 : w.H * w.dpr > 1900) ? 'd' : 'm', url = (n) => `start/${n}.webp`;
      sky.src = url('sky'); section.prepend(sky);
      const [land, air, deep] = await Promise.all([load(url('land-' + set), true, true), load(url('sky'), false, true),
        fetch('start/depth.bin', { priority: 'low' }).then((r) => { if (!r.ok) throw new Error('start: depth'); return r.arrayBuffer(); }), sky.decode().catch(() => {})]);
      near = new Uint8Array(deep);
      // the skyline: the land's highest px in each of 378 columns, in the photograph's units
      { const cv = document.createElement('canvas'), n = 378, m = 279, g = cv.getContext('2d', { willReadFrequently: true }); cv.width = n; cv.height = m; g.drawImage(land, 0, 0, n, m); const a = g.getImageData(0, 0, n, m).data; tops = new Float32Array(n).fill(H0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (a[(j * n + i) * 4 + 3] > 128) { tops[i] = j / m * H0; break; } }
      const built = gl.getExtension('KHR_parallel_shader_compile');
      if (built) while (!gl.getProgramParameter(prog.p, built.COMPLETION_STATUS_KHR)) await calm();
      for (const job of [() => settle(prog), () => { net = mesh(...NET, near); few = mesh(1, 1); },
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
    state: () => ({ R, spot, open0, rise, at, scene }),
  };
}
