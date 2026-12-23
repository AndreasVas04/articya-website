/* ArtiCYa v2, Contact: the letter comes, and is posted.
 *
 * The page stands as contact.css lays it, words and all. Here, in a little over a second: the lane's lamps come on, the street's and then
 * the house's as the paper plane goes by it, in over the roofs; it comes down towards us, opens fold by fold, and is the letter
 * with the addresses. Pressed, the address folds it up again: round, down the lane, and into the slot of the stone letterbox that
 * stands on the wall in the photograph, as the mail opens. Then another one comes.
 *
 * The plane is the sheet itself, folded along the lines paper.webp has on it (design/rebuild/tools/contact/paper.py), drawn with
 * the page's own letter on it on a canvas over the window. It folds as the postcard of home does (../gain.js), under the lane's
 * light: a lamp's, by how far it is, over what is left of the day's. Where it lies open it is the page's own letter to the pixel, the two
 * change places, and the canvas is gone: at rest nothing is drawn and nothing moves.
 *
 * Without WebGL 2 or where it is late the letter comes in by itself (contact.css, is-plain), and the address is a link like any other;
 * under reduced motion it stands there. ?t=.6 one moment of the way in, ?post=.5 of the way out (seconds), ?slow=4, ?still.
 */

const RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const span = (x, a, b) => clamp((x - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (x) => x * x * (3 - 2 * x);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const m = Math.hypot(...a) || 1; return a.map((x) => x / m); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });

const html = document.documentElement, $ = (s, el = host) => el.querySelector(s);
let host = null, scene, view, frameEl, photo, letter, darks;
// the page it is: the document's own, or one laid under home's last stop
function take(el) { host = el; scene = $('.scene'); view = $('.view'); frameEl = $('.view__frame'); photo = $('.view__photo'); letter = $('.letter'); darks = [...el.querySelectorAll('.view__dark')]; }
const query = new URLSearchParams(location.search), num = (k) => (query.has(k) ? +query.get(k) : null);
const SLOW = num('slow') || 1, SOFT = query.has('gl') || query.has('t') || query.has('post') || query.has('dpr');   // (tests run on machines with no card, as slow as they are)

/* ── when, in seconds ─────────────────────────────────────────────── */
// a: the corners. b: the edges. g: the body and the wings. In COME and in FLY they open, in GO they shut.
const COME = { g: [.50, .82], b: [.68, .96], a: [.80, 1.07], shade: .97, lamps: [.02, .20], end: 1.16 };
const GO = { a: [0, .13], b: [.09, .23], g: [.16, .33], fly: .16, slot: .96, end: 1.10, mail: 840 };
// The way here from home's last stop. hand: the plane is drawn here over the one there, and then only here. The rest is the page's: its evening over
// that day, the village up to its place (near), and the photograph itself there for its two parts (whole), the words, the footer.
const FLY = { hand: [.03, .17], g: [.81, 1.13], b: [.99, 1.27], a: [1.11, 1.38], shade: 1.28, lamps: [1.00, 1.14], end: 1.47, dusk: [0, .50], near: [.06, .98], whole: [.98, 1.18], title: [.42, .86], lead: [.52, .96], foot: [1.10, 1.45] };

/* ── the photograph's own places, as shares of its frame ──────────── */
const PLACE = { house: [4730 / 6048, 4210 / 8064], street: [1841 / 6048, 3237 / 8064], slot: [4360 / 6048, 6157 / 8064], slotW: 52 / 6048 };

/* ── the letter on whole px ───────────────────────────────────────── */
// Where something leans, a browser first puts its corner on a whole px, and the words in it, each its own way; so that the drawn letter
// and the page's lie in the same place, each piece of it is put there beforehand (by less than a px).
function whole() {
  const keep = letter.style.transform; letter.style.transform = 'none';
  let o = scene.getBoundingClientRect();
  for (const el of [letter, ...letter.querySelectorAll('.letter__title, .letter__line')]) {
    el.style.left = el.style.top = '0px'; el.style.lineHeight = ''; const was = el.style.transform; el.style.transform = 'none';
    if (el !== letter) { const g = document.createRange(); g.selectNodeContents(el.firstElementChild || el); const t = g.getBoundingClientRect().height, l = parseFloat(getComputedStyle(el).lineHeight); el.style.lineHeight = t + 2 * Math.round((l - t) / 2) + 'px'; }
    const r = el.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top;
    el.style.left = (Math.round(x) - x).toFixed(4) + 'px'; el.style.top = (Math.round(y) - y).toFixed(4) + 'px'; el.style.transform = was;
    if (el === letter) o = letter.getBoundingClientRect();
  }
  const st = $('.letter__stamp', letter); st.style.width = st.style.margin = '';
  st.style.width = Math.round(st.getBoundingClientRect().width) + 'px';
  const r = st.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top; st.style.margin = `${(Math.round(y) - y).toFixed(4)}px ${(x - Math.round(x)).toFixed(4)}px 0 0`;
  letter.style.transform = keep;
}

/* ── the hand's strokes under what can be pressed ─────────────────── */
// Two strokes of the pen, as under the postcards' figures; without this the type's own underline stands.
function hand() {
  const keep = letter.style.transform; letter.style.transform = 'none';
  for (const a of letter.querySelectorAll('.letter__line a')) {
    const line = a.parentNode; line.style.transform = 'none';
    const old = $('.letter__ink', a); if (old) old.remove();
    const range = document.createRange(); range.selectNodeContents(a);
    const o = a.getBoundingClientRect(), r = range.getBoundingClientRect(), q = parseFloat(getComputedStyle(a).fontSize) / 28;
    const x0 = r.left - o.left, x1 = r.right - o.left, y = r.bottom - o.top - .105 * r.height, m = (x0 + x1) / 2, n = (v) => v.toFixed(1);
    const d = `M${n(x0 - 2 * q)} ${n(y + q)}Q${n(m)} ${n(y + 3.8 * q)} ${n(x1 + 3 * q)} ${n(y - .4 * q)}M${n(x0 + 9 * q)} ${n(y + 5.2 * q)}Q${n(m + 6 * q)} ${n(y + 6.8 * q)} ${n(x1 - 8 * q)} ${n(y + 3.9 * q)}`;
    a.insertAdjacentHTML('beforeend', `<svg class="letter__ink" aria-hidden="true" focusable="false" width="${Math.ceil(o.width)}" height="${Math.ceil(o.height)}"><path d="${d}" pathLength="1" fill="none" stroke="#352509" stroke-opacity=".8" stroke-width="${(1.7 * q).toFixed(2)}" stroke-linecap="round"/></svg>`);
    a.classList.add('is-hand'); line.style.transform = '';
  }
  letter.style.transform = keep;
}

/* ── turning about ────────────────────────────────────────────────── */
// x right, y down, z to us, css px. A plane heading f, its top towards n.
const frame = (f, n) => { f = unit(f); const d = dot(f, n); n = unit(n.map((x, i) => x - d * f[i])); return [f, cross(n, f), n]; };
function quat([a, b, c]) {
  const tr = a[0] + b[1] + c[2];
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(b[2] - c[1]) / s, (c[0] - a[2]) / s, (a[1] - b[0]) / s, s / 4]; }
  if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; return [s / 4, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s]; }
  if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; return [(b[0] + a[1]) / s, s / 4, (c[1] + b[2]) / s, (c[0] - a[2]) / s]; }
  const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; return [(c[0] + a[2]) / s, (c[1] + b[2]) / s, s / 4, (a[1] - b[0]) / s];
}
const mat = ([x, y, z, w], p) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, p[0], p[1], p[2], 1];
// the part of a polygon where a x + b y >= c
function clip(poly, a, b, c) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp >= -1e-6) out.push(p);
    if ((dp > 1e-6 && dq < -1e-6) || (dp < -1e-6 && dq > 1e-6)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

/* ── the shaders ──────────────────────────────────────────────────── */
const VS_PAPER = `layout(location = 0) in vec3 P; layout(location = 1) in vec3 N; layout(location = 2) in vec2 U; layout(location = 3) in vec2 Q;
uniform mat4 M, V, S; uniform vec3 eye; uniform float nose; out vec3 n, e, wp, at; out vec2 uv, fq; out vec4 sp; out float ax;
void main() { vec4 w = M * vec4(P, 1); n = mat3(M) * N; uv = U; fq = Q; sp = S * w; wp = w.xyz; e = eye - w.xyz; ax = nose - P.x; gl_Position = V * w; at = gl_Position.xyw; }`;
// The light on it, against the light it has where it lies open: there it is 1.0 of its own colours, which have that light in them.
const FS_PAPER = `in vec3 n, e, wp, at; in vec2 uv, fq; in vec4 sp; in float ax;
uniform sampler2D A, B, layers; uniform sampler2DShadow Z;
uniform vec3 l, gate, lampC, dayC; uniform vec2 size; uniform float texel, sh, ga, fA, fB, body, side_, len, kl, air, in_; out vec4 o;
const vec3 UP = vec3(-.30, -.80, .52);
vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toScreen(vec3 c) { c = mix(c, .80 + .20 * tanh((c - .80) / .20), step(.80, c)); return pow(max(c, 0.), vec3(1. / 2.2)); }
void main() {
  float past = .5 * (gate.z - dot(at.xy / at.z, gate.xy));  // px before the slot; past it, it is in the box
  if (past < 0.) discard;
  vec3 N = normalize(n); bool front = dot(N, e) > 0.; if (!front) N = -N;
  vec2 q = (uv - .5) * size, h = abs(q) - (size * .5 - 2.);
  float d = length(max(h, 0.)) + min(max(h.x, h.y), 0.) - 2., al = 1. - smoothstep(-.6, .6, d);
  if (al < .02) discard;
  float gz = mix(0., mix(1.6, -.4, smoothstep(.10, .42, abs(dot(N, normalize(e))))), ga);
  vec3 c = front ? texture(A, uv, gz).rgb : texture(B, uv, gz).rgb * vec3(.975, .970, .965);
  float s = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(Z, vec3(sp.xy * .5 + .5 + vec2(i, j) * texel * 2., sp.z * .5 + .5 - .0022));
  s /= 9.;
  // its folds: rounded over, the paper's skin broken along them
  vec2 m = vec2(uv.x * size.x, (.5 - uv.y) * size.y);
  vec3 dx = dFdx(wp), dy = dFdy(wp), r1 = cross(dy, N), r2 = cross(N, dx); vec2 ux = dFdx(m), uy = dFdy(m);
  vec3 T = r1 * ux.x + r2 * uy.x, Bt = r1 * ux.y + r2 * uy.y; float inv = inversesqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-12)); T *= inv; Bt *= inv;
  float px = max(length(ux), length(uy)), u = m.x, v = abs(m.y), side = sign(m.y), w = max(2., px * 1.1), w2 = w * w;
  float g1 = v, g2 = (u - v) * .70711, g3 = v * .92388 - u * .38268, g4 = (fq.x - 1.) * body;
  float e1 = exp(-g1 * g1 / w2) * ga, e2 = exp(-g2 * g2 / w2) * fA, e3 = exp(-g3 * g3 / w2) * fB, e4 = exp(-g4 * g4 / w2) * ga;
  c = mix(c, vec3(.96, .945, .90), .34 * max(max(e1, e2), max(e3, e4)));
  s = mix(s, .6, .92 * max(e2, e3));
  vec2 sl = vec2(-.3827, .9239 * side) * sign(g3) * e3 * .34 + vec2(.7071, -.7071 * side) * sign(g2) * e2 * .22;
  N = normalize(N + T * sl.x + Bt * sl.y);
  // the lamp on it, and through it by how many sheets lie there; the evening's sky over it, the road under it; down between the wings, less
  float nl = dot(N, l), np = .5 * (nl + sqrt(nl * nl + .012)), nm = np - nl, s0 = mix(1., s, sh * smoothstep(0., .14, nl));
  bool ins = (fq.y > .5) == front;
  float deep = max(0., 1. - fq.x), op = 2. * cos(ga * (88.6 - 9.4 * pow(clamp(ax / len, 0., 1.), 1.25)) * .0174533), vis = op / sqrt(op * op + deep * deep); vis = vis / (1. - .78 * (1. - vis)); vis = ins ? mix(1., vis, ga) : 1.;
  float ly = max(1., texture(layers, vec2(ax / len, fq.x * body / side_)).r * 255. / 40.);
  vec3 E = lampC * kl * (np / .5257 * s0 * mix(1., vis, .5) + nm * vec3(1., .74, .42) * 1.5 * pow(.55, ly) * air) + dayC * (.40 + .60 * max(dot(N, UP), 0.) / .52) * vis + vec3(.085, .060, .045) * max(N.y, 0.) * air * kl;
  vec3 L = toLin(c) * E / vec3(1.022, .964, .884);
  o = vec4(mix(c, toScreen(L), air) * mix(1., mix(.34, 1., smoothstep(0., in_, past)), step(.01, in_)), 1.) * al;
}`;
const VS_BARE = `layout(location = 0) in vec3 P; uniform mat4 M, V; void main() { gl_Position = V * M * vec4(P, 1); }`;
const FS_NONE = `void main() {}`;
const VS_RECT = `layout(location = 0) in vec2 p; uniform vec4 r; uniform vec2 win; out vec2 uv; void main() { uv = p; gl_Position = vec4((mix(r.xy, r.zw, p) / win * 2. - 1.) * vec2(1, -1), 0, 1); }`;
// the layer it is drawn on, laid on the window: as it is (n 1), or smeared along its way. f: the part of the layer it is on.
const FS_LAYER = `in vec2 uv; uniform sampler2D t; uniform vec2 d, f; uniform float n; out vec4 o;
void main() {
  vec4 s = vec4(0); vec2 q = vec2(uv.x, 1. - uv.y) * f;
  for (int i = 0; i < 28; i++) { if (float(i) >= n) break; vec2 k = q + d * ((float(i) + .5) / n - .5), a = step(vec2(0), k) * step(k, f); s += textureLod(t, k, 0.) * a.x * a.y; }
  o = s / n;
}`;

/* ── the plane ────────────────────────────────────────────────────── */
function engine() {
  const PERSP = 2000, SM = 1024;                          // the eye, css px from the page; the light's view of the plane, texels a side
  const canvas = document.createElement('canvas');
  canvas.className = 'plane'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !SOFT });
  if (!gl) throw new Error('contact: no WebGL 2');
  scene.appendChild(canvas);
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });

  const link = (vs, fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n' + src); gl.compileShader(s); gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    return { p, sh, u: {} };
  };
  // asked only once it has had time to be built: asking sooner waits for it
  function settle(q) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(`contact: ${q.sh.map((s) => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(q.p)}`);
    for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(q.p, i).name; q.u[n] = gl.getUniformLocation(q.p, n); }
    q.sh.forEach((s) => gl.deleteShader(s));
  }
  const pr = { paper: link(VS_PAPER, FS_PAPER), depth: link(VS_BARE, FS_NONE), layer: link(VS_RECT, FS_LAYER) }, vao = {}, buf = {}, tx = {};
  const make = (name, list, stride, data) => {
    vao[name] = gl.createVertexArray(); buf[name] = gl.createBuffer(); gl.bindVertexArray(vao[name]); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    list.forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); });
  };
  make('rect', [[0, 2, 0]], 0, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  make('sheet', [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 2, 32]], 40);
  gl.bindVertexArray(null);

  function texture(img, was) {
    const t = was || gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  function plain(format, w, h) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    return t;
  }
  // what the plane is drawn on, with several samples to a pixel and its depth, before it is laid on the window
  let on = null;
  function layer(w, h) {
    if (on && on.w === w && on.h === h) return;
    if (on) { gl.deleteTexture(on.t); gl.deleteFramebuffer(on.r); gl.deleteFramebuffer(on.f); on.rb.forEach((b) => gl.deleteRenderbuffer(b)); }
    on = { w, h, t: plain(gl.RGBA8, w, h), r: gl.createFramebuffer(), f: gl.createFramebuffer(), rb: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, on.r); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, on.t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, on.f);
    for (const [format, at] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      const b = gl.createRenderbuffer(); on.rb.push(b); gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // the light's view: how far from it the plane's nearest paper is
  const sun = { t: plain(gl.DEPTH_COMPONENT24, SM, SM), f: gl.createFramebuffer() };
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sun.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sun.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ── where everything is, in this window ───────────────────────── */
  let W = 0, H = 0, foot = 0, dpr = 1, sx = 1, sy = 1, V = null, CL = 0, SH = 0, BODY = 0, turn = 0, C = [0, 0], lamp = [0, 0], street = [0, 0], slot = [0, 0], slotW = 0, wide = false, key = '';
  let perch = null, pieces = [], sheet = null, hull = null, count = 0, hulls = 0, made = '', sent = false, box = [0, 0, 0, 0];

  function measure() {
    const s = scene.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(letter).transform), keep = letter.style.transform;
    letter.style.transform = 'none';
    const r = letter.getBoundingClientRect(); letter.style.transform = keep;
    const f = frameEl.getBoundingClientRect(), at = ([x, y]) => [f.left - s.left + x * f.width, f.top - s.top + y * f.height];
    return { W: s.width, H: s.height, foot: $('.scene__in').offsetHeight, l: [r.left - s.left, r.top - s.top, r.width, r.height], turn: Math.atan2(m.b, m.a), lamp: at(PLACE.house), street: at(PLACE.street), slot: at(PLACE.slot), slotW: PLACE.slotW * f.width, dpr: num('dpr') || Math.min(window.innerWidth < 720 ? 3 : 2, window.devicePixelRatio || 1) };
  }
  function lay() {
    const g = measure(), now = JSON.stringify(g);
    if (now === key) return false;
    key = now; ({ W, H, foot, turn, lamp, street, slot, slotW, dpr } = g);
    C = [g.l[0] + g.l[2] / 2, g.l[1] + g.l[3] / 2]; CL = g.l[2]; SH = g.l[3] / 2; BODY = SH * .25; wide = W > foot * .9;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); sx = canvas.width / W; sy = canvas.height / H;
    const near = 200, far = 60000, k = (far + near) / (far - near);
    V = [2 * PERSP / W, 0, 0, 0, 0, -2 * PERSP / H, 0, 0, 0, 0, -k, -1, 0, 0, PERSP * k - 2 * far * near / (far - near), PERSP];
    cut(); ways();
    let bw = 0, bh = 0;
    for (const way of [COME, GO, ...(FLY.K ? [FLY] : [])]) for (let t = 0; t <= way.end + .001; t += .03) { pose(t, way, true); bw = Math.max(bw, Math.min(box[2], W) - Math.max(box[0], 0)); bh = Math.max(bh, Math.min(box[3], H) - Math.max(box[1], 0)); }
    layer(Math.min(canvas.width + 64, Math.ceil((bw * 1.04 + 2 * reach() + 10) * sx)), Math.min(canvas.height + 64, Math.ceil((bh * 1.04 + 2 * reach() + 10) * sy)));
    tx.A = texture(paint(Math.min(3, Math.max(1.5, dpr))), tx.A);
    return true;
  }

  // The letter's face, painted from the page's own: its paper, its words line by line where the page has them and in their own lean, the
  // strokes under them, the stamp.
  function paint(k) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), w = CL, h = 2 * SH;
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); g.scale(cv.width / w, cv.height / h);
    g.imageSmoothingQuality = 'high'; g.textRendering = 'optimizeLegibility'; g.textBaseline = 'alphabetic';
    g.drawImage(tx.paper, 0, 0, w, h);
    const keep = letter.style.transform; letter.style.transform = 'none';
    const o = letter.getBoundingClientRect(), st = $('.letter__stamp'), sr = st.getBoundingClientRect();
    for (const el of letter.querySelectorAll('.letter__title, .letter__line')) {
      const cs = getComputedStyle(el), m = new DOMMatrix(cs.transform), [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat), was = el.style.transform;
      el.style.transform = 'none';
      const r = el.getBoundingClientRect(), x0 = Math.round(r.left - o.left), y0 = Math.round(r.top - o.top), dx = x0 - r.left, dy = y0 - r.top;
      g.save(); g.translate(x0 + ox, y0 + oy); g.transform(m.a, m.b, m.c, m.d, 0, 0); g.translate(-x0 - ox, -y0 - oy);
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.data.trim()) continue;
        range.selectNodeContents(node);
        const b = range.getBoundingClientRect(), c = getComputedStyle(node.parentNode), i = document.createElement('i');
        i.style.cssText = 'display: inline-block; width: 0; height: 0;'; node.parentNode.insertBefore(i, node); const base = i.getBoundingClientRect().bottom; i.remove();
        g.fillStyle = c.color; g.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; g.fillText(node.data.trim(), b.left + dx, base + dy);
      }
      for (const ink of el.querySelectorAll('.letter__ink')) {
        const b = ink.getBoundingClientRect(), p = ink.firstChild;
        g.save(); g.translate(b.left + dx, b.top + dy); g.strokeStyle = p.getAttribute('stroke'); g.globalAlpha = +p.getAttribute('stroke-opacity'); g.lineWidth = +p.getAttribute('stroke-width'); g.lineCap = 'round'; g.stroke(new Path2D(p.getAttribute('d'))); g.restore();
      }
      g.restore(); el.style.transform = was;
    }
    if (st.naturalWidth) g.drawImage(st, sr.left - o.left, sr.top - o.top, sr.width, sr.height);
    letter.style.transform = keep;
    return cv;
  }

  /* ── the sheet ─────────────────────────────────────────────────── */
  // Half of it (the other is its mirror): u back from the nose, which is the middle of its left edge, v out from the middle. Each piece
  // of it: its corner of the sheet, the folds it goes through (f: 0 none, 1 the edge, 2 the corner and then the edge, 3 the corner alone)
  // and on which side of the body's crease it is. Cut into small triangles, so the wings can bend.
  function cut() {
    const lap = .9, t = Math.tan(Math.PI / 8), R = Math.SQRT1_2, all = [[0, 0], [CL, 0], [CL, SH], [0, SH]];
    const M0 = clip(all, t, -1, -lap), S0 = clip(clip(all, -t, 1, 0), 1, -1, -lap), C0 = clip(all, -1, 1, 0), C1 = clip(C0, 1, -t, 0), C2 = clip(C0, -1, t, -lap * .5);
    pieces = [];
    for (const [poly, f, cr] of [[M0, 0, [0, 1]], [S0, 1, [R, -R]], [C1, 2, [-R, R]], [C2, 3, [1, 0]]]) {
      const inner = clip(poly, -cr[0], -cr[1], -BODY), outer = clip(poly, cr[0], cr[1], BODY);
      if (inner.length > 2) pieces.push({ poly: inner, f, wing: false });
      if (outer.length > 2) pieces.push({ poly: outer, f, wing: true });
    }
    let n = 0;
    for (const pc of pieces) {
      const seen = new Map(), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      pc.v = []; pc.tri = [];
      const at = (p) => { const k = p[0].toFixed(3) + ' ' + p[1].toFixed(3); if (!seen.has(k)) { seen.set(k, pc.v.length); pc.v.push(p); } return seen.get(k); };
      for (let i = 1; i < pc.poly.length - 1; i++) {
        let ts = [[pc.poly[0], pc.poly[i], pc.poly[i + 1]]];
        for (let k = 0; k < (wide ? 3 : 2); k++) ts = ts.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
        for (const q of ts) pc.tri.push(q.map(at));
      }
      pc.ends = pc.poly.map(at);
      const [a, b, c] = pc.tri[0].map((i) => pc.v[i]);
      pc.sign = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1;
      pc.at = new Float64Array(pc.v.length * 4); pc.n = new Float64Array(pc.v.length * 3); pc.tri = new Uint16Array(pc.tri.flat());
      n += pc.tri.length / 3;
    }
    sheet = new Float32Array(n * 3 * 2 * 10); hull = new Float32Array(pieces.reduce((a, pc) => a + pc.v.length, 0) * 6); made = '';
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, buf.sheet); gl.bufferData(gl.ARRAY_BUFFER, sheet.byteLength, gl.DYNAMIC_DRAW);
    // how many sheets lie over each other where: what the light comes through
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = 512; cv.height = 256; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(40, 40, 40)';
    for (const [poly, f] of [[M0, 0], [S0, 1], [C1, 2], [C2, 3]]) {
      g.beginPath();
      poly.forEach(([u, v]) => { const [x, y] = f === 0 ? [u, v] : f === 1 ? [(u + v) * R, (u - v) * R] : f === 2 ? [(u + v) * R, (v - u) * R] : [v, u]; g.lineTo(x / CL * 512, y / SH * 256); });
      g.closePath(); g.fill();
    }
    tx.layers = texture(cv, tx.layers);
  }
  // The sheet folded: al the corners, be the edges, ga the body and the wings (0..1), its wings bent by flex and raised by dih; and where
  // it is in the window as M places it (box, css px). ends: only the corners of its pieces, for its box.
  function shape(al, be, ga, flex, dih, M, ends) {
    flex = Math.round(flex / .006) * .006;
    const now = [al, be, ga, flex, dih, ends].join();
    if (now !== made) { made = now; sent = false; crease(al, be, ga, flex, dih, ends); }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < hulls; i += 3) {
      const a = hull[i], b = hull[i + 1], c = hull[i + 2], f = PERSP / (PERSP - (M[2] * a + M[6] * b + M[10] * c + M[14])), X = W / 2 + (M[0] * a + M[4] * b + M[8] * c + M[12]) * f, Y = H / 2 + (M[1] * a + M[5] * b + M[9] * c + M[13]) * f;
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    box = [x0, y0, x1, y1];
  }
  function crease(al, be, ga, flex, dih, ends) {
    const A = al * mix(178.6, 180, be) * RAD, E = be * mix(178.2, 179.6, ga) * RAD, cd = Math.cos(dih), sd = Math.sin(dih), R = Math.SQRT1_2;
    const cA = Math.cos(A), sA = Math.sin(A), cE = Math.cos(E), sE = Math.sin(E), c8 = Math.cos(Math.PI / 8), s8 = Math.sin(Math.PI / 8), kb = Math.min(.6, be * 1.8), ka = Math.min(.6, al * 1.8), O = CL / 2;
    let j = 0; count = 0; hulls = 0;
    for (const s of [1, -1]) for (const pc of pieces) {
      if (pc.f === 2 && be > .985) continue;              // shut between two layers: nothing of it shows
      const { v, tri, at, n, sign, f } = pc, left = s > 0;
      for (let j2 = 0, all = ends ? pc.ends.length : v.length; j2 < all; j2++) {
        const i = ends ? pc.ends[j2] : j2, k = i * 4;
        let u = v[i][0], w0 = v[i][1], x, y, z;
        const fq = f === 0 ? w0 : f === 1 ? (u - w0) * R : f === 2 ? (w0 - u) * R : u;   // out from the middle once it is folded flat
        // the hair's overlap at a fold is drawn in as the fold shuts, or it would show past the folded edge; not all of it, or the fold would let light through
        if (f === 0) { const o = w0 * c8 - u * s8; if (o > 1e-6) { u += s8 * o * kb; w0 -= c8 * o * kb; } } else if (f === 1) { const o = (w0 - u) * R; if (o > 1e-6) { u += R * o * ka; w0 -= R * o * ka; } }
        x = u; y = w0; z = 0;
        // each fold: turned about its line in the sheet's own plane through the nose, the outer side up
        if (f >= 2) { const a = (x + y) * R, q = (y - x) * R, o = q * cA; z = q * sA; x = (a - o) * R; y = (a + o) * R; }
        if (f === 1 || f === 2) { const a = x * c8 + y * s8, q = y * c8 - x * s8, o = q * cE - z * sE; z = q * sE + z * cE; x = a * c8 - o * s8; y = a * s8 + o * c8; }
        z += f === 1 ? 2.4 * be : f === 2 ? .8 * al * (1 - be) + 1.6 * be : f === 3 ? .8 * al : 0;
        // the body is shut at the nose and has sprung open a little towards the tail; at a crease its sheets are pressed together
        const r2 = clamp(x / CL), g = ga * (88.6 - 9.4 * r2 ** 1.25) * RAD, cg = Math.cos(g), sg = Math.sin(g), w = z * (1 - .72 * ga * Math.exp(-Math.max(0, y - BODY) / (BODY * .9)));
        if (Math.abs(fq - BODY) < 1e-3) {
          // on the crease itself both sides stand off along the line between their two normals, so no layer opens there
          const h = (g + dih) / 2, m = w / Math.max(.4, Math.cos((g - dih) / 2)), r = y - fq; y = (BODY + r) * cg - m * Math.sin(h); z = r * sg + m * Math.cos(h);
        } else if (!pc.wing) { const q = y; y = q * cg - w * sg; z = -BODY * sg + q * sg + w * cg; } else {
          // no two wings of a folded sheet are the same: each has its own bow, twist and lift at the back edge
          const o = y - BODY, r1 = o / SH, e = Math.max(0, r2 - .72), bend = SH * ((flex + ga * (left ? .030 : -.012)) * r1 * r1 * 1.6 + ga * r1 * ((left ? .050 : .085) * Math.sin(r2 * 2.9 + (left ? .3 : .9)) * .55 + (left ? .10 : .06) * e * e * 6));
          y = BODY * cg + o * cd - (w + bend) * sd; z = o * sd + (w + bend) * cd;
        }
        at[k] = x; at[k + 1] = y; at[k + 2] = z; at[k + 3] = fq;
        hull[hulls++] = O - x; hull[hulls++] = s * y; hull[hulls++] = z;
      }
      if (ends) continue;
      n.fill(0);
      for (let t = 0; t < tri.length; t += 3) {
        const a = tri[t], b = tri[t + 1], c = tri[t + 2], p = a * 4, q = b * 4, r = c * 4, ax = at[q] - at[p], ay = at[q + 1] - at[p + 1], az = at[q + 2] - at[p + 2], bx = at[r] - at[p], by = at[r + 1] - at[p + 1], bz = at[r + 2] - at[p + 2];
        const nx = (ay * bz - az * by) * sign, ny = (az * bx - ax * bz) * sign, nz = (ax * by - ay * bx) * sign;
        n[a * 3] += nx; n[a * 3 + 1] += ny; n[a * 3 + 2] += nz; n[b * 3] += nx; n[b * 3 + 1] += ny; n[b * 3 + 2] += nz; n[c * 3] += nx; n[c * 3 + 1] += ny; n[c * 3 + 2] += nz;
      }
      const flat = f === 0 ? 1 : 0;
      for (let t = 0; t < tri.length; t++) {
        const i = tri[t], q = i * 4, m = i * 3, u = v[i][0], vv = v[i][1], a = n[m], b = n[m + 1], c = n[m + 2], l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1);
        sheet[j++] = O - at[q]; sheet[j++] = s * at[q + 1]; sheet[j++] = at[q + 2];        // forward, out, up
        sheet[j++] = -a * l; sheet[j++] = s * b * l; sheet[j++] = c * l;
        sheet[j++] = u / CL; sheet[j++] = .5 - s * vv / (2 * SH);
        sheet[j++] = at[q + 3] / BODY; sheet[j++] = flat;
      }
      count += tri.length;
    }
  }

  /* ── its way ───────────────────────────────────────────────────── */
  // Keys of place (px of the window where it shows, and how large), heading and top, joined by one smooth curve.
  function ways() {
    const [cx, cy] = C, Y = foot, th = turn, home = { x: cx, y: cy, s: 1, f: [-Math.cos(th), -Math.sin(th), 0], n: [0, 0, 1] }, [lx, ly] = lamp, [bx, by] = slot;
    COME.K = wide ? [
      { t: 0, x: W * 1.03, y: ly - Y * .20, s: .085, f: [-.78, .20, .60], n: [-.10, -.84, .54] },
      { t: .24, x: mix(lx, W * 1.03, .06), y: ly - Y * .055, s: .150, f: [-.86, .24, .46], n: [-.02, -.80, .60] },
      { t: .46, x: mix(cx, lx, .56), y: mix(cy, ly, .52), s: .30, f: [-.92, .28, .28], n: [.10, -.66, .74] },
      { t: .66, x: mix(cx, lx, .17), y: mix(cy, ly, .10), s: .62, f: [-.985, .08, .15], n: [.06, -.34, .94] },
      { t: .84, x: mix(cx, lx, .018), y: cy + SH * .02, s: .94, f: [-1, -.03, .03], n: [.02, -.08, 1] },
      { ...home, t: COME.end },
    ] : [
      { t: 0, x: W * 1.10, y: ly - Y * .10, s: .11, f: [-.72, .10, .68], n: [-.12, -.84, .52] },
      { t: .22, x: lx + W * .04, y: ly - Y * .025, s: .175, f: [-.80, .22, .56], n: [-.02, -.80, .60] },
      { t: .44, x: W * .50, y: mix(ly, cy, .36), s: .34, f: [-.90, .32, .30], n: [.12, -.66, .74] },
      { t: .64, x: W * .445, y: mix(ly, cy, .82), s: .64, f: [-.98, .10, .17], n: [.06, -.36, .93] },
      { t: .84, x: cx - W * .008, y: cy + SH * .03, s: .93, f: [-1, -.02, .03], n: [.02, -.08, 1] },
      { ...home, t: COME.end },
    ];
    // away: up off the page as it folds, round into the picture, and down the lane to the slot, level as it goes in
    const sIn = 3.8 * slotW / CL, into = unit([1, -.10, 0]);   // (a sheet of 21 cm beside a box of 45)
    const slotted = [
      { t: GO.slot - .07, x: bx - CL * sIn * 1.30, y: by + CL * sIn * .02, s: sIn * 1.08, f: [.94, .06, -.34], n: [-.03, -.84, .54] },
      { t: GO.slot, x: bx - into[0] * CL * sIn * .47, y: by - into[1] * CL * sIn * .47, s: sIn, f: [.95, -.02, -.32], n: [-.02, -.86, .50] },
      { t: GO.end, x: bx + CL * sIn * .60, y: by - CL * sIn * .07, s: sIn * .86, f: [.95, -.08, -.30], n: [.02, -.88, .48] },
    ];
    GO.K = wide ? [
      { ...home, t: GO.fly },
      { t: .27, x: cx - CL * .10, y: cy - SH * .16, s: .84, f: [-.93, -.24, -.28], n: [.04, -.22, .97] },
      { t: .385, x: cx - CL * .19, y: cy - SH * .62, s: .52, f: [-.42, -.30, -.86], n: [.46, -.58, .67] },
      { t: .49, x: mix(cx, bx, .08), y: cy - Y * .135, s: .33, f: [.70, -.10, -.71], n: [.22, -.74, .64] },
      { t: .63, x: mix(cx, bx, .36), y: mix(cy, by, .30) - Y * .105, s: .235, f: [.90, .20, -.38], n: [.02, -.78, .62] },
      { t: .79, x: mix(cx, bx, .75), y: mix(cy, by, .76) - Y * .042, s: Math.max(.15, sIn * 1.4), f: [.92, .20, -.34], n: [-.02, -.80, .60] },
      ...slotted,
    ] : [
      { ...home, t: GO.fly },
      { t: .27, x: cx - CL * .10, y: cy - SH * .22, s: .82, f: [-.93, -.26, -.26], n: [.04, -.24, .97] },
      { t: .385, x: cx - CL * .22, y: cy - SH * .66, s: .50, f: [-.40, -.34, -.85], n: [.46, -.58, .67] },
      { t: .51, x: W * .25, y: mix(cy, by, .5) - Y * .112, s: .31, f: [.62, -.06, -.78], n: [.22, -.74, .64] },
      { t: .70, x: mix(W * .25, bx, .36), y: by - Y * .062, s: .175, f: [.86, .24, -.44], n: [.02, -.80, .60] },
      ...slotted,
    ];
    // From home's last stop, where the plane hangs over the valley: on ahead the way it points, round at the right as the evening falls, so
    // that it comes back towards us over the roofs, and down as it always does.
    if (perch) {
      const { x, y, len, f, n } = perch, at = (t, x, y, l, yaw, dip, bank) => { const c = Math.cos(yaw * RAD), d = Math.sin(yaw * RAD); return { t, x: x * W, y: y * Y, s: l * W / CL, f: [c, dip, d], n: [-d * bank, -.80, .55 + c * bank * .5] }; };
      FLY.K = [{ t: 0, x, y, s: len / CL, f, n }, ...(wide ? [
        at(.14, mix(x / W, .74, .12), y / Y - .036, .092, -40, -.30, .10),
        at(.27, mix(x / W, .74, .40), y / Y - .112, .068, -4, -.20, .30),
        at(.39, mix(x / W, .74, .71), y / Y - .160, .053, 44, -.02, .45),
        at(.50, mix(x / W, .74, .93), y / Y - .160, .052, 94, .12, .45),
        at(.62, .725, mix(y / Y - .15, ly / Y, .45), .066, 136, .24, .30),
      ] : [
        at(.14, .668, .356, .205, 238, -.22, .10),
        at(.27, .548, .346, .140, 284, -.12, .30),
        at(.39, .528, .342, .104, 336, -.06, .45),
        at(.50, .630, .353, .098, 384, .06, .45),
        at(.61, .765, .374, .124, 438, .16, .45),
        at(.73, .790, mix(.42, ly / Y, .3), .190, 484, .26, .30),
      ]), ...COME.K.slice(wide ? 2 : 3).map((k) => ({ ...k, t: k.t + FLY.end - COME.end }))];
    }
    for (const K of [COME.K, GO.K, ...(perch ? [FLY.K] : [])]) K.forEach((k, i) => { k.l = Math.log(k.s); k.q = quat(frame(k.f, k.n)); if (i && k.q.reduce((d, x, j) => d + x * K[i - 1].q[j], 0) < 0) k.q = k.q.map((x) => -x); });
  }
  function along(K, t, get) {
    let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h), u2 = u * u, u3 = u2 * u;
    const g = (j) => (j <= 0 || j >= K.length - 1 ? 0 : (get(K[j + 1]) - get(K[j - 1])) / (K[j + 1].t - K[j - 1].t));
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * g(i) * h + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * g(i + 1) * h;
  }
  const kq = [0, 1, 2, 3].map((j) => (k) => k.q[j]);

  // where it is t seconds in, and how far folded
  let M = null, folds = null, X = 0, Y = 0;
  function pose(t, way, ends) {
    const K = way.K, post = way === GO, S = Math.exp(along(K, t, (k) => k.l)), Z = PERSP - PERSP / S;   // it shows S large where it is Z away
    X = along(K, t, (k) => k.x); Y = along(K, t, (k) => k.y);
    let q = kq.map((g) => along(K, t, g)); const m = Math.hypot(...q); q = q.map((v) => v / m);
    M = mat(q, [(X - W / 2) / S, (Y - H / 2) / S, Z]);
    const f = (k) => { const x = ss(span(t, ...way[k])); return post ? x : 1 - x; }, al = f('a'), be = f('b'), ga = f('g');
    const flex = post ? -.10 * Math.sin(Math.PI * span(t, GO.fly, GO.fly + .42)) + .05 * ga : .05 * ga + .16 * Math.sin(Math.PI * span(way.end - t, .06, .56)) * (1 - ga);
    folds = { al, be, ga, S };
    shape(al, be, ga, flex, ga * .25, M, ends);
  }

  const reach = () => (wide ? 26 * W / 1695 : 10);        // the most it is smeared along its way, px
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  let last = null;
  function draw(t, way) {
    pose(t, way, false);
    const { al, be, ga, S } = folds, m = reach() + 3, post = way === GO;
    // The lamps' light, each by how far it is, warm against the blue of what is left of the day; nearer to us and open, the light that
    // is painted on the letter.
    const lit = (at, k, r) => { const d = [at[0] - X, at[1] - Y], a = Math.hypot(...d); return { d: unit([d[0], d[1], .34 * a + 40]), k: k / (1 + (a / r) ** 2) }; };
    const come = post ? 1 : ss(span(t, way.lamps[1], way.lamps[1] + .10)), h = lit(lamp, 1.35 * come, W * .15 + 40), s2 = lit(street, .8, W * .08 + 20), rest = [.70, -.50, .52];
    const near = ss(span(S, .22, .92)), open = 1 - ss(span(Math.max(al, be, ga), 0, .9)), own = Math.max(open, .55 * near), at_ = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
    let l = unit([0, 1, 2].map((i) => mix(h.d[i] * h.k + s2.d[i] * s2.k + rest[i] * .30, rest[i], Math.max(near, open)))), kl = mix(mix(h.k + s2.k + .20, .84, .85 * near), 1, open), air = ss(span(Math.max(al, be, ga), .02, .5));
    let lampC = at_([.98, .645, .28], [.714, .612, .449], own), dayC = at_([.20, .275, .47], [.300, .345, .430], own);
    // from home: out of that day's sun, high on the right, and through the evening with no lamp on yet
    if (way === FLY) { const day = 1 - ss(span(t, .03, .45)), dim = 1 - .52 * ss(span(t, .12, .45)) * (1 - ss(span(t, .72, 1.06))); lampC = at_(lampC.map((v) => v * dim), [.94, .86, .74], day); dayC = at_(dayC, [.36, .42, .51], day); l = unit(at_(l, [.34, -.92, -.20], day)); kl = mix(kl, 1, day); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const x0 = Math.max(box[0] - m, -m), y0 = Math.max(box[1] - m, -m), x1 = Math.min(box[2] + m, W + m), y1 = Math.min(box[3] + m, H + m), was = last;
    last = { t, X, Y, way };
    if (x1 <= x0 || y1 <= y0) return;
    if (!sent) { sent = true; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, buf.sheet); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sheet, 0, count * 10); }
    const X0 = Math.floor(x0 * sx), Y0 = Math.floor(y0 * sy), pw = Math.min(on.w, Math.ceil(x1 * sx) - X0), ph = Math.min(on.h, Math.ceil(y1 * sy) - Y0);
    // the light's own view of it
    const at = [M[12], M[13], M[14]], rad = CL * .62, ax = unit(cross([0, 1, 0], l)), ay = cross(l, ax);
    const Sm = [ax[0] / rad, ay[0] / rad, -l[0] / (rad * 2), 0, ax[1] / rad, ay[1] / rad, -l[1] / (rad * 2), 0, ax[2] / rad, ay[2] / rad, -l[2] / (rad * 2), 0, -dot(ax, at) / rad, -dot(ay, at) / rad, dot(l, at) / (rad * 2), 1];
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(vao.sheet);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sun.f); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pr.depth.p); gl.uniformMatrix4fv(pr.depth.u.M, false, M); gl.uniformMatrix4fv(pr.depth.u.V, false, Sm);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.drawArrays(gl.TRIANGLES, 0, count); gl.disable(gl.POLYGON_OFFSET_FILL);
    // and ours: the whole window's view, moved so that its part of it falls on the layer
    gl.bindFramebuffer(gl.FRAMEBUFFER, on.f); gl.viewport(-X0, -(canvas.height - Y0 - ph), canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { p, u } = pr.paper; gl.useProgram(p);
    gl.uniformMatrix4fv(u.M, false, M); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.S, false, Sm); gl.uniform3f(u.eye, 0, 0, PERSP); gl.uniform3fv(u.l, l);
    const into = post && t > GO.slot - .12, g = [.547 * W, .837 * H];   // what is past the slot's own line, down to the right, is in the box
    gl.uniform3f(u.gate, ...(into ? [g[0], g[1], g[0] * (slot[0] / W * 2 - 1) + g[1] * (1 - slot[1] / H * 2)] : [0, 0, 9])); gl.uniform1f(u.in_, into ? slotW * 1.1 : 0);
    for (const [n, v] of Object.entries({ nose: CL / 2, fA: ss(span(al, .15, .8)), fB: ss(span(be, .15, .8)), ga, sh: ss(span(Math.max(al, ga), .02, .30)), body: BODY, side_: SH, len: CL, texel: 1 / SM, kl, air })) gl.uniform1f(u[n], v);
    gl.uniform2f(u.size, CL, 2 * SH); gl.uniform3fv(u.lampC, lampC); gl.uniform3fv(u.dayC, dayC);
    ['A', 'B', 'Z', 'layers'].forEach((n, i) => { bind(i, [tx.A, tx.B, sun.t, tx.layers][i]); gl.uniform1i(u[n], i); });
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, on.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, on.r); gl.blitFramebuffer(0, 0, pw, ph, 0, 0, pw, ph, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    // laid on the window, smeared along its way by a third of a frame's, no more than `reach`
    const dt = was && was.way === way ? t - was.t : 0, k = dt > .001 && !into && S < .98 ? Math.min(1, 1 / 60 / dt) * .34 : 0; let dx = k ? (X - was.X) * k : 0, dy = k ? (Y - was.Y) * k : 0; const far = Math.hypot(dx, dy), cap = far < 1.2 ? 0 : Math.min(1, reach() / far); dx *= cap; dy *= cap;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    const q = pr.layer; gl.useProgram(q.p); bind(0, on.t); gl.uniform1i(q.u.t, 0);
    gl.uniform2f(q.u.f, pw / on.w, ph / on.h); gl.uniform2f(q.u.d, dx * sx / on.w, -dy * sy / on.h); gl.uniform1f(q.u.n, cap ? clamp(Math.ceil(far * cap * sx), 5, 28) : 1);
    gl.uniform4f(q.u.r, X0 / sx, Y0 / sy, (X0 + pw) / sx, (Y0 + ph) / sy); gl.uniform2f(q.u.win, W, H); gl.bindVertexArray(vao.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return {
    draw, lay, get lost() { return lost; },
    // where home's plane hangs (its place in the window, its length, how it points), and its way here from there
    from(p) { if (JSON.stringify(p) !== JSON.stringify(perch)) { perch = p; key = ''; } lay(); return FLY.K.map((k) => ({ ...k, len: k.s * CL })); },
    // (clear: what was drawn on it last is not to be seen again)
    // (under home's last stop its canvas is there all the time, and only not seen: made when they set off, it made them late)
    show(yes) { const stays = !!canvas.closest('div.contact'); canvas.style.display = yes || stays ? 'block' : 'none'; canvas.style.opacity = stays && !yes ? 0 : ''; last = null; if (yes) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
    // its programs, its paper, the letter's face: made while the photograph is on its way, and each thing drawn once
    async load(calm = async () => {}) {
      const built = gl.getExtension('KHR_parallel_shader_compile'), im = new Image(); im.src = new URL('paper.webp', import.meta.url).href;
      const st = $('.letter__stamp', letter);
      await Promise.all([im.decode(), st.complete || new Promise((r) => { st.onload = st.onerror = r; })]); tx.paper = im;
      if (built) while (Object.values(pr).some((q) => !gl.getProgramParameter(q.p, built.COMPLETION_STATUS_KHR))) await frames(1);
      await calm(); Object.values(pr).forEach(settle);
      tx.B = texture(im);
      await calm(); lay();
      await calm(); draw(.6, COME); gl.flush();
    },
    face: paint, state: () => ({ W, H, CL, SH, C, lamp, slot, slotW, COME, GO, FLY, box, dpr, layer: on && [on.w, on.h], count, gl }),
  };
}

/* ── the page ─────────────────────────────────────────────────────── */
let plane = null, busy = false, raf = 0, token = 0, away = false, pause = false;   // away: the page has been out of sight since the letter was posted
document.addEventListener('visibilitychange', () => { pause = true; if (document.hidden) away = true; });

// as it stands: the letter the page's own, nothing drawn
function rest() {
  token++; busy = false; cancelAnimationFrame(raf);
  letter.classList.remove('is-away', 'is-near', 'is-plain');
  if (plane) plane.show(false);
}
// The clock of one way: from 0 to its end, no frame longer than a twentieth of a second. Where the machine cannot keep up it is left:
// a letter that is there at once is better than one that comes in jerks.
function play(way, each) {
  const mine = ++token;
  return new Promise((done, not) => {
    let t = 0, was = 0, behind = 0;
    const tick = (now) => {
      if (mine !== token) return not(new Error('left'));
      if (plane.lost) return not(new Error('lost'));
      if (pause) { pause = false; was = 0; }              // out of sight, no time went by
      if (was) { t += Math.min(50, now - was) / 1000 / SLOW; behind += Math.max(0, now - was - 50); }
      if (behind > 600 && !SOFT) { plane.show(false); plane = null; return not(new Error('slow')); }
      was = now;
      if (each) each(t);
      if (t >= way.end) { plane.draw(way.end, way); return done(); }
      plane.draw(t, way); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}
// it comes: the plane in over the roofs, and the letter
async function come() {
  busy = true;
  letter.classList.add('is-away'); letter.classList.remove('is-near');
  plane.lay(); plane.show(true);
  try {
    let near = false;
    await play(COME, (t) => { lamps(t, COME); if (!near && t > COME.shade) { near = true; letter.classList.add('is-near'); } });
    await landed();
  } catch (e) { if (e.message === 'left') return; }
  rest();
}
// the page's own letter under the last picture of it, and then the picture goes
const landed = () => { letter.classList.remove('is-away'); return frames(2); };
// it goes: folded, round and into the letterbox, while the mail opens
async function post(e) {
  if (busy || !plane || plane.lost || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); busy = true; away = false;
  // The mail opens as from any link, a moment later: by one timer straight from the press, which a phone's browser still takes for the
  // press's own, and a link of the same address, which the browsers inside other apps let through where they do not a change of location.
  const to = Object.assign(document.createElement('a'), { href: e.currentTarget.href, hidden: true });
  setTimeout(() => { document.body.appendChild(to); to.click(); to.remove(); }, GO.mail);
  try {
    plane.lay(); plane.show(true); plane.draw(0, GO);
    await frames(2);
    letter.classList.add('is-away');
    await play(GO);
    plane.show(false);
  } catch (err) { if (err.message !== 'left') rest(); return; }
  // Another one comes once he is back from the mail, or, where nothing came over the page, in a while.
  const mine = token, back = () => new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); });
  if (!away) await Promise.race([wait(1300), back()]);
  if (document.hidden) await back();
  if (away) await wait(250);
  if (mine === token && plane) come();
}

// the lane's lamps: the street's, then the house's
let dusk = false, on = [false, false];
function lamps(t, way) {
  if (!dusk) return;
  way.lamps.forEach((at, i) => { if (!on[i] && t >= at) { on[i] = true; darks[i].addEventListener('animationend', () => darks[i].classList.add('is-out'), { once: true }); darks[i].classList.add('is-lit'); } });
}
// what the lane is without them
const unlit = () => Promise.all(darks.map((d) => { const m = /url\("?(.+?)"?\)/.exec(getComputedStyle(d).backgroundImage), im = new Image(); im.src = m[1]; return im.decode(); }));
const shown = () => (photo.complete ? Promise.resolve() : new Promise((r) => { photo.addEventListener('load', r); photo.addEventListener('error', r); })).then(() => photo.decode());

const written = () => { whole(); hand(); };
const inked = () => (document.fonts && document.fonts.load ? Promise.race([document.fonts.load('500 30px Caveat'), wait(1500)]) : Promise.resolve()).then(written, written);
// what is the same wherever it is: the press, and the window that changes. What is on its way then is there at once, and the letter is laid
// again, and the plane for the next time.
function wire() {
  $('[data-post]').addEventListener('click', post);
  window.addEventListener('pageshow', (e) => { if (e.persisted && !letter.closest('[inert]')) rest(); });
}
function watch(settle) {
  if (typeof ResizeObserver !== 'function') return;
  let first = true, later = 0;
  new ResizeObserver(() => { if (first) { first = false; return; } if (busy) settle(); clearTimeout(later); later = setTimeout(() => { written(); if (plane && !busy && !plane.lost) plane.lay(); }, 250); }).observe(scene);
}

/* ── the page by itself ───────────────────────────────────────────── */
function page() {
  take(document.body);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, still = reduce || query.has('still'), frozen = num('t') ?? num('post');
  const ready = inked(), due = () => html.classList.remove('is-due');
  // (come after the page has stopped waiting for this, it leaves the letter where it stands, and only makes ready to post it)
  const tardy = !html.classList.contains('is-due');
  if (still) { due(); } else if (tardy) {
    ready.then(async () => { const p = engine(); await p.load(); plane = p; }).catch((e) => console.info(e.message));
  } else {
    const guard = setTimeout(() => { due(); view.classList.remove('is-dark'); rest(); }, 5000);
    letter.classList.add('is-away'); view.classList.add('is-dark'); due();
    // the lane, before its lamps are on
    const lane = Promise.all([shown(), unlit()]).catch(() => {}).then(() => { dusk = true; view.classList.remove('is-dark'); view.classList.add('is-dusk'); });
    const seen = document.hidden ? new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); }) : Promise.resolve();
    const can = (async () => { await ready; const p = engine(); await p.load(); plane = p; return true; })().catch((e) => { console.info(e.message); return false; });
    (async () => {
      await seen;
      // The letter waits for the lane, not for long; and for the plane, not for long either.
      const ok = await Promise.race([Promise.all([can, Promise.race([lane, wait(900)])]).then(([c]) => c), wait(1500).then(() => false)]);
      if (frozen != null && ok) { clearTimeout(guard); plane.show(true); plane.draw(frozen, query.has('post') ? GO : COME); darks.forEach((d) => d.classList.add('is-out')); if (query.has('t') && frozen > COME.shade) letter.classList.add('is-near'); html.classList.add('is-set'); return; }
      if (ok) await come(); else { letter.classList.add('is-plain'); letter.classList.remove('is-away'); }
      clearTimeout(guard); lamps(9, COME); lane.then(() => lamps(9, COME));
      setTimeout(() => letter.classList.remove('is-plain'), 900);
      html.classList.add('is-set');
    })();
  }
  if (!still) wire();
  watch(rest);
  // (the address of a page that led here in the same document, come back to after this one was loaded anew: that page is loaded)
  window.addEventListener('popstate', () => { if (!/\/contact\/$/.test(location.pathname)) { history.replaceState({ ...history.state, back: true }, ''); location.reload(); } });
}

/* ── the page under home's last stop ──────────────────────────────── */
// There is no going from one page to the other there, with the wait there is in it: this one is laid under that one, made ready while he
// reads, and when he asks for it what he sees becomes it. The day over the lake goes down into the evening, the village rises in
// front of it, and the one plane flies on from there and is the letter here.
//   const C = await beside(el, calm)  el: this page's .scene in a box of its own, laid out, under all that is on the window; calm():
//                                    when nothing moves there, for each thing that takes a moment
//   C.prime(home)                    all of the way worked out and drawn once beforehand
//   await C.come(home)               home: { perch, draw(t, way) }  where its plane hangs, and what it draws t seconds after it is left
//   await C.leave(home)              and back again, with him who goes back
//   C.stand(yes)                     it is there, or under, at once
export async function beside(el, calm) {
  take(el);
  const slot = $('.view__frame'), near = document.createElement('div'), air = document.createElement('i'), file = (n, w) => `${new URL(n, import.meta.url).href} ${w}w`;
  const files = (tag, ws) => ws.map((w) => file(`near-${tag}-${w}.webp`, w)).join(', ');
  near.className = 'view view--near'; air.className = 'view__air';
  near.innerHTML = `<div class="view__frame"><picture><source media="(min-aspect-ratio: 8/5)" srcset="${files('d', [1440, 2048, 2880])}" sizes="60vw"><source media="(min-aspect-ratio: 9/10)" srcset="${files('m', [900, 1350, 1850])}" sizes="70vw"><img class="view__photo" src="${new URL('near-m-1350.webp', import.meta.url).href}" srcset="${files('m', [900, 1350, 1850])}" sizes="56vh" alt="" decoding="async" draggable="false"></picture></div>`;    // (it is seen while it rises: two thirds of the window's pixels do, and it is on the card in half the time)
  slot.append(air); view.after(near);
  await Promise.all([shown(), unlit(), $('img', near).decode()]);
  dusk = true; view.classList.add('is-dusk');
  await calm(); await inked();
  await calm(); const p = engine(); await p.load(calm); plane = p;
  letter.classList.add('is-away');                         // (it is not there until the plane is)
  wire();
  const title = $('.words__title'), lead = $('.words__lead'), foot = $('.foot'), pics = $('.view__frame', near);
  let list = [], clock = null;
  // The page's own pieces move by the browser's animations and the pictures by the same clock, so none of them is ever ahead of another.
  function start(from, back) {
    list.forEach((a) => a.cancel());
    // (all of the village from under the window: its highest is a gable .38 of the frame down)
    const rise = view.offsetHeight - pics.offsetTop - .378 * pics.offsetHeight, move = (el, [a, b], frames, easing) => el.animate(frames, { delay: a * 1000 * SLOW, duration: (b - a) * 1000 * SLOW, easing, fill: 'both' });
    clock = scene.animate([], { duration: FLY.end * 1000 * SLOW, fill: 'both' });
    list = [clock,
      move(view, FLY.dusk, [{ opacity: 0 }, { opacity: 1 }], 'cubic-bezier(.45, .05, .55, .95)'),
      move(pics, FLY.near, [{ transform: `translate3d(0, ${rise.toFixed(1)}px, 0)` }, { transform: 'none' }], 'cubic-bezier(.33, .02, .16, 1)'),
      move(near, FLY.whole, [{ opacity: 1 }, { opacity: 0 }], 'linear'), move(air, FLY.whole, [{ opacity: 1 }, { opacity: 0 }], 'linear'),
      move(title, FLY.title, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'none' }], 'cubic-bezier(.2, .7, .3, 1)'),
      move(lead, FLY.lead, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], 'cubic-bezier(.2, .7, .3, 1)'),
      move(foot, FLY.foot, [{ opacity: 0 }, { opacity: 1 }], 'ease'), move($('.plane'), FLY.hand, [{ opacity: 0 }, { opacity: 1 }], 'linear')];
    for (const a of list) { a.playbackRate = back || 1; a.currentTime = from * 1000 * SLOW; }
  }
  const finish = () => { list.forEach((a) => a.cancel()); list = []; near.hidden = air.hidden = true; lamps(9, FLY); };
  const now = () => (clock.currentTime || 0) / 1000 / SLOW;
  let done = null;
  watch(() => { if (done) done(); else rest(); });
  const run = (each, over) => new Promise((ok) => {
    const mine = ++token; let was = 0, behind = 0;
    done = () => { if (!done) return; done = null; token++; cancelAnimationFrame(raf); ok(); };
    const tick = (at) => {
      if (mine !== token) return;
      const t = now();
      if (was) behind += Math.max(0, at - was - 90); was = at;
      if (plane.lost || document.hidden || (behind > 450 && !SOFT) || over(t)) return done();
      each(t); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  return {
    FLY,
    prime(home) { plane.from(home.perch); plane.show(false); plane.draw(.6, FLY); },
    stand(yes) { finish(); rest(); letter.classList.toggle('is-away', !yes); host.classList.toggle('is-under', !yes); host.inert = !yes; },
    async come(home) {
      busy = true; on = [false, false]; near.hidden = air.hidden = false;
      for (const d of darks) d.classList.remove('is-lit', 'is-out');
      letter.classList.add('is-away'); letter.classList.remove('is-near');
      const way = plane.from(home.perch);
      start(0); host.classList.remove('is-under');
      let close = false; plane.show(true);
      await run((t) => {
        lamps(t, FLY); plane.draw(t, FLY);
        if (t < FLY.dusk[1] + .03) home.draw(t, way, t < FLY.hand[1] + .02);
        if (!close && t > FLY.shade) { close = true; letter.classList.add('is-near'); }
      }, (t) => t >= FLY.end);
      if (!plane.lost) plane.draw(FLY.end, FLY);
      await landed();
      finish(); rest(); host.inert = false;
    },
    async leave(home) {
      const dark = $('.letter__shadow'); dark.style.transition = 'none'; setTimeout(() => { dark.style.transition = ''; }, 300);
      rest(); busy = true; host.inert = true; near.hidden = air.hidden = false;
      letter.classList.add('is-away'); const way = plane.from(home.perch);
      start(.86, -1.15); on = [true, true]; plane.show(true);
      await run((t) => { t = Math.max(0, t); plane.draw(t, FLY); if (t < FLY.dusk[1] + .06) home.draw(t, way, t < FLY.hand[1] + .02); }, (t) => t <= 0);
      home.draw(0, way, true); host.classList.add('is-under'); finish(); rest(); letter.classList.add('is-away'); near.hidden = air.hidden = false;   // painted for the next time
    },
  };
}

if (html.classList.contains('is-contact')) page();
window.__contact = { get plane() { return plane; }, come, COME, GO, FLY };
