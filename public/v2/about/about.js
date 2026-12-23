/* ArtiCYa v2, About: one evening at an open-air cinema.
 *
 * A bed sheet hangs from a rope between two poles over a valley in the last sun, and there is a title in the sky. A scroll, and in a second
 * and a half the sun goes up the hills and off them, the title sets with it behind the ridge, the dusk goes through its colours, the lamps of the
 * villages come on one after another, the first stars and the first words rise from behind the mountains, and on the sheet there is
 * a picture. Each scroll after that turns the sky a little further: the words go up with the stars and others rise, it is darker,
 * there are more lamps, and the film is pulled on to its next picture. With the last words all of the pictures go by once, and there
 * it stands. A scroll up plays it all back, to the sun.
 *
 * It is one canvas under the words: the sky, the valley (IMG_4619 cut along its ridge; its night is worked out here from its day), the
 * lamps at its own houses, the sheet (rendered in four lights, design/rebuild/tools/about/sheet.py, so that it can be given any), the picture
 * on it as a projector throws it, and the ferns of home's first photograph in front. At rest nothing is drawn.
 *
 * Lengths are css px of the window, places in the photograph its own px (6048 x 4838). ?t=1.5 holds the evening there, ?slow=4, ?still=2
 * the picture a still is made of, ?dpr=1.
 */
import steps from '../steps.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const span = (x, a, b) => clamp((x - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (x) => x * x * (3 - 2 * x);
const eOut = (x, p) => 1 - (1 - x) ** p;
const frames = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
// along a list of [time, value or values]
const at = (T, keys) => { let i = 0; while (i < keys.length - 2 && T > keys[i + 1][0]) i++; const [a, u] = keys[i], [b, v] = keys[i + 1], k = ss(span(T, a, b)); return Array.isArray(u) ? u.map((x, j) => mix(x, v[j], k)) : mix(u, v, k); };

const html = document.documentElement, body = document.body, $ = (s, el = document) => el.querySelector(s);
const cinema = $('.cinema'), canvas = $('.cinema__view'), air = $('.cinema__sky'), hours = [...document.querySelectorAll('.hour')], foot = $('.foot');
const query = new URLSearchParams(location.search), num = (k) => (query.has(k) ? +query.get(k) : null), SLOW = num('slow') || 1;
const DESK = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10), (min-width: 560px) and (min-aspect-ratio: 9/10) and (max-height: 680px)');

/* ── the evening, in seconds ──────────────────────────────────────── */
const STOPS = [0, 1.5, 2.7, 3.9, 5.1], END = STOPS[4], PULL = [.24, .58], PACE = 1.1;   // PULL: when in a turn of the sky the film is pulled on; PACE: how many of these go by in one of ours
const KEYS = {
  sun: [[.04, 0], [.80, 1]],                               // how far up the hills it has gone
  dusk: [[.06, 0], [.60, 1]],
  nite: [[.46, 0], [1.46, .80], [2.6, .91], [3.8, 1]],
  glow: [[.60, 1], [1.5, .55], [2.7, .22], [3.9, 0]],      // what is left of the sun along the ridge
  back: [[.25, 0], [.62, 1], [1.02, .55], [1.5, .10], [2.7, 0]],
  star: [[.80, 0], [1.5, .55], [2.7, .82], [3.9, 1]],
  amb: [[0, [1, 1, 1]], [.55, [.50, .41, .52]], [1.45, [.120, .142, .262]], [2.7, [.082, .104, .205]], [3.9, [.062, .082, .170]]],
  haze: [[0, [0, 0, 0, 0]], [.55, [.56, .30, .30, .34]], [1.45, [.060, .070, .150, .40]], [3.9, [.030, .042, .100, .36]]],
  lift: [[3.95, 0], [4.95, 1]],                            // on a phone the window goes down a little at the end, for the footer to have its place
  turn: [[.3, 0], [1.5, .10], [2.7, .23], [3.9, .36], [5.1, .50]],                       // of the window's height
};
const PICS = ['team', 'circle', 'game', 'lake', 'circle', 'team', 'rocks', 'game', 'road', 'rope', 'lake'], EACH = 1.02;   // from the fourth on by themselves, one in so many seconds
const MEAN = { team: [.40, .31, .22], circle: [.20, .24, .17], game: [.42, .33, .22], lake: [.30, .36, .38], rocks: [.24, .22, .13], road: [.10, .13, .08], rope: [.42, .35, .28] };   // the light each throws about

/* ── the places ───────────────────────────────────────────────────── */
const LAND = { d: { x: 0, w: 4900 }, m: { x: 2250, w: 2100 }, y: 3230, h: 1608 }, SKY = 3700;
const RIDGE = '1716161411100w0v0u0y0w0w0y131718161c1l1v1y1w1t1w1y262c2h2n2l2n2p2o2q2y35322s2o2p2l2j2q2s2u2y31333638363c3d3f3e3e3g3i3h3m3s3z43484b4f4c4g4k4l4h4h4l4i4j4n4p4m4k4k4l4m4t4v4y504y4t4o4m4n4o4r4o4n4i4f4f4f4a'.match(/../g).map((c) => 3200 + 2 * parseInt(c, 36));     // every 50 px (design/rebuild/tools/about/valley.py)
const ridgeAt = (x) => { const i = clamp(x / 50, 0, RIDGE.length - 1.001), k = Math.floor(i); return mix(RIDGE[k], RIDGE[k + 1], i - k); };
const LAMPS = 'a81g6k69t1i6y89d1j4am991k368a01l5cq9i1l6qbai1l7ie921m6rmaw1n4me9n1r4eob01z3989d226h4ak224p49y226sl96233ci91265ana9285gca2287iyaw2a7hyar2b57g9k2c7h9cj2o8uybz2q7pfdg2q58xcr2s6g1cy2u88te42u6q5c32z87ven304jjbn304j3bu309o0cd3k7i6b23o5jbcu3y5e9d33y9isbr408vqc743au9bc458g9di48b5teu497uuci497v8b74a7opbx4bbkicq4b66gf44c98yds4dampg34eah8dn4i9oofs4kc71bk4m7l4e04m6akc54o76kcv4pbiveh4sc9eeo4sdnoe54ubqscl4v7nkdb4w9wmcf4wdt2ex4yac6d4518lhaw538dobw59dnub25aap0b95fa8ads5fbs8dm5gbsmfb5kdbbe15mem4bp5neydf45udhjd564bnrb964bdvfe66fsbcp679t9e66fgfjeg6hchd3y6jcid0n6m7av466nhjid16z9mk0s7gfpxgf7pa8dh97rbta0y7siemef7sclwhp7tflfgw7werq8c7w9mghz7xe8i8r7yij71r7yauc1b839kkgk849bi0r86amlfu88het9z89i53fm89jo6hf8ajr0g18aeipey8dasnc28ffgk8l8ici3ag8jcx1fc8jfjog88jflwhn8kavmgt8lhsli98pj5w6w8qg659l8rfvehu8tlok848ug69dy8wa6t8d8wafubn8wjefdb8xjeb6a8xiordr8ycgi7d90e5q7490jaqf192gctg293luf0c95jqde896ah6en97d7g7v98bsd7n9acgv6k9ac6tfl9bgmb629cl40cq9cjk8fb9djapdh9emo6ef9kblhat9mc6pbw9nlm8dv9qgdney9seqy8y9ygse84a3n356na3nbpa8a5kkq71a7muxcga7jpk8da8ocrf7a8jdae6a9ji95oa9msldqaccsq66aed9q5xafb4c9iagfde6faglgvahahce7b4ahorgbpajcpketajmlb7balkuacyamknkdbanlkt3ianhxwaraoft57oapf76ekapgd0fqardnr7wathjya2auifg51axiltfhaxojmaaazjfag2b2hst37b3cjv2xb5h5b73b5hhl28b6cfx82b8qvt4sb9jmvdtbbjvq45bbqdx2hbcmk03vbdfrjdhbdobs95bflme4dbhpmj7bbhoo9egbhpmg7mbikmv9ubjoba8bbjj9ke7bjmop1zblpb49jblib3avbmijxgabqqux5dbqgmdi0bspnr6kbslu06sbummr68bwfpmibbxr6lepbydrlhrc0mw819c1gl2ezc1nrw81c2ek18mc2q3v43c4j9pbic8s9j6ycbhjo4ecdgeg3tcelq5alceolwbrcgswx5pcgp9k2ycghu62dchq7o7rciepa1mcjtjf9jcjkav2pcmhel7fcqej1gkcslbq3dctnb477cune68jczgco9bczn5625d2pry6ed5eid2id6diu49d7en14mdalodftdgmg72wdillb3zdkprv38dlgai1xdlp867cdmul45sdnh4e5jdsk8p6qdvkqc1cdvktv1mdwumo72dxilfhldxu7l2edxo7ua5dyt5x4zdzfms4ce7n7h3qeahmgfkegrmnc0ehtqm3gemkia9reprlfd8eqp90h3esnhc37etxuthdethgg1zetmj6gqewkvg2rexgixa2eyv35ckeyl9e4xf1hnl58f2m625nf3hm92hf3nli7gf3wkbg2f5qai1if6vmrfcf6mb8ftfakcpaufcpes3nfjiga18fky5d6xfnld8bffpr6leufpx9r9wfqk6ah7fuvo49dg1qvwgig3v6m4ug3wth3vg5mexahgbieq5wgcnmh2rgcrb1drgdoorbyggjm2c9gjwcpclgmsbba2gogsj28gszimbegsnmx'.match(/.{7}/g).map((c) => [parseInt(c.slice(0, 2), 36) * 8, 3600 + parseInt(c.slice(2, 4), 36) * 2, ...[4, 5, 6].map((i) => parseInt(c[i], 36) / 35)]);
// the sheet's picture (rig.webp), shares of it: the sheet itself, and what the projector throws on it
const RIG = { ratio: 1.1891, sheet: [0.1335, 0.11, 0.7335, 0.7408], shown: [0.1573, 0.1473, 0.6858, 0.6662] };

/* ── the shaders ──────────────────────────────────────────────────── */
const VS = `layout(location = 0) in vec2 p; uniform vec4 qa, qb; uniform vec2 win; out vec2 uv, px;
void main() { uv = p; px = mix(mix(qa.xy, qa.zw, p.x), mix(qb.xy, qb.zw, p.x), p.y); gl_Position = vec4((px / win * 2. - 1.) * vec2(1, -1), 0, 1); }`;
const COMMON = `const vec3 LUM = vec3(.2126, .7152, .0722);
vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
vec3 scr(vec3 c) { c = mix(c, .72 + .28 * tanh((c - .72) / .28), step(.72, c)); return pow(max(c, 0.), vec3(1. / 2.2)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
const FS_SKY = `in vec2 uv, px; uniform sampler2D day; uniform vec4 map; uniform vec2 win; uniform float foot, dusk, nite, glow, star, turn, dpr; out vec4 o;
void main() {
  vec2 q = map.xy + px * map.zw; float g = clamp(px.y / foot, 0., 1.);
  vec3 c = texture(day, q).rgb; float cloud = clamp((dot(c, LUM) - dot(textureLod(day, vec2(.5, q.y), 6.).rgb, LUM)) * 2.2, -.5, .5);
  vec3 d = mix(mix(vec3(.205, .270, .490), vec3(.455, .395, .600), smoothstep(0., .52, g)), mix(vec3(.855, .545, .530), vec3(.985, .735, .505), smoothstep(.80, 1., g)), smoothstep(.40, .92, g));
  d += cloud * mix(vec3(.10, .10, .16), vec3(.60, .22, .16), g);
  vec3 n = mix(mix(vec3(.040, .062, .160), vec3(.078, .118, .262), smoothstep(0., .62, g)), vec3(.150, .186, .345), smoothstep(.50, 1.05, g)) + cloud * .035;
  n = mix(n, vec3(.62, .40, .42), glow * .62 * smoothstep(.62, 1.06, g));
  c = mix(mix(c, d, dusk), n, nite);
  // stars, as few and as unlike as they are: most only just there, dimmer in the thicker air low down
  if (star > 0.) for (int k = 0; k < 2; k++) {
    float cell = k == 0 ? 23. : 61.; vec2 p = vec2(px.x, px.y + turn) / cell + float(k) * 17.3, id = floor(p); float h = hash(id + 3.1), m = hash(id + 9.7);
    if (h < (k == 0 ? .40 : .30)) { vec2 a = (fract(p) - (.16 + .68 * vec2(hash(id + 1.3), hash(id + 5.9)))) * cell; float r = k == 0 ? mix(.42, .72, m) : mix(.70, 1.15, m * m); r = max(r, .62 / dpr);
      float b = (k == 0 ? mix(.16, .62, m * m * m) : mix(.55, 1., m)) * exp(-dot(a, a) / (r * r)); c += b * star * (1. - .85 * g * g) * mix(vec3(1., .90, .78), vec3(.80, .89, 1.), hash(id + 2.2)); }
  }
  o = vec4(c + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 7.) - 1.) * .0042, 1);
}`;
// The land in any light: what is of the photograph's own sun in it goes, from the valley up; then the air's colour over it.
const LIGHTS = `uniform vec3 amb; uniform vec4 haze; uniform float sun;
vec3 inlight(vec3 c, float far) {
  vec3 l = lin(c); float y = dot(l, LUM), s = 1. - smoothstep(far * .58, far * .58 + .36, sun);
  vec3 sh = mix(vec3(y), l, .58) / (1. + 2.6 * y) * vec3(1.02, 1.08, 1.20);
  return mix(sh, l, s) * amb;
}`;
const FS_LAND = `in vec2 uv, px; uniform sampler2D t; uniform float deep; out vec4 o;
void main() { vec2 at = vec2(uv.x, uv.y * deep); vec4 c = at.y > .995 ? textureLod(t, vec2(at.x, .97), 5.) : texture(t, at, -.4); if (c.a < .003) discard; float far = 1. - smoothstep(.02, .66, at.y); vec3 l = inlight(c.rgb / c.a, far); l = mix(l, haze.rgb, haze.a * (.22 + .78 * far)); o = vec4(scr(l) + (hash(gl_FragCoord.xy) - .5) * .004, 1) * c.a; }`;
// a lamp: what it lights of the land about it, itself, and the air round it
const VS_LAMP = `layout(location = 0) in vec2 p; layout(location = 1) in vec4 a; layout(location = 2) in float on; uniform vec4 map, tex; uniform vec2 win; uniform float now, big; out vec2 d, uv; out vec3 k; out float r;
void main() { float up = smoothstep(on, on + .05, now); r = (6. + 40. * a.z) * big; k = vec3(up * (.80 + .20 * sin(a.x * 7.)), a.w, a.z); vec2 c = map.xy + a.xy * map.zw, q = c + (p * 2. - 1.) * r; d = (p * 2. - 1.) * r; uv = (q - tex.xy) / tex.zw; gl_Position = up > 0. ? vec4((q / win * 2. - 1.) * vec2(1, -1), 0, 1) : vec4(2, 2, 2, 1); }`;
const FS_LAMP = `in vec2 d, uv; in vec3 k; in float r; uniform sampler2D t; uniform float big; out vec4 o;
void main() {
  float e = length(d) / r; if (e > 1.) discard;
  vec3 w = mix(vec3(1., .50, .17), vec3(1., .80, .54), k.y), alb = lin(texture(t, uv).rgb); float m = length(d) / ((.62 + 1.7 * k.z) * max(big, .62));
  float fall = (1. - e) * (1. - e), under = smoothstep(-r * .35, r * .10, d.y);
  o = vec4(scr(w * k.x * (alb * fall * (.35 + .95 * under) * (.06 + .92 * k.z) + 1.15 * exp(-m * m) + .022 * fall * fall)), 1);
}`;
// The sheet, its poles and ropes. a: as the last sun has them, with alpha. b: three pictures one under another, each grey: the light that
// reaches them from all round, the projector's, and what is sheet. The picture is thrown from in front, so it is flat to whoever looks from there.
const FS_RIG = `in vec2 uv, px; uniform sampler2D a, b, A, B; uniform vec4 shown; uniform vec3 mean; uniform float proj, pull, back; out vec4 o;
float grey(float i) { return texture(b, vec2(uv.x, (uv.y + i) / 3.)).r; }
vec3 film(vec2 q) { float y = q.y * .955 + pull; vec3 c = y < .955 ? texture(A, vec2(q.x, y / .955)).rgb : y < 1. ? vec3(0) : texture(B, vec2(q.x, (y - 1.) / .955)).rgb; return lin(c); }
void main() {
  vec4 c = texture(a, uv, -.3); if (c.a < .003) discard;
  float sheet = grey(2.), low = grey(0.), beam = grey(1.); vec3 l = lin(c.rgb / c.a), al = mix(l * 1.35 + .012, vec3(.86, .83, .77), sheet);
  float s = 1. - smoothstep(.10, .55, sun); vec3 k = l * s * amb + al * low * low * amb * vec3(1.02, .98, 1.) * mix(.92, .34, smoothstep(.55, 1., sun)) * (1. - s);
  // the last of the sky behind it comes through the cloth, and its folds are seen in it
  float fold = mix(1., clamp(dot(l, LUM) / .72, .5, 1.3), .8); k = mix(k, k * fold, sheet * (1. - s)); k += sheet * back * fold * vec3(.30, .135, .115) * smoothstep(-.25, .75, uv.y);
  vec2 q = (uv - shown.xy) / shown.zw, in_ = smoothstep(vec2(-.0035), vec2(.0025), q) * smoothstep(vec2(-.0035), vec2(.0025), 1. - q);
  if (proj > 0.) {
    vec3 f = vec3(0); float sm = .16 * sin(3.14159 * pull);
    if (in_.x * in_.y > 0.) { if (sm < .004) f = film(clamp(q, 0., 1.)); else for (int i = 0; i < 12; i++) { vec2 z = clamp(q, 0., 1.); z.y = clamp(z.y + ((float(i) + hash(gl_FragCoord.xy + 3.)) / 12. - .5) * sm, 0., 1.); f += film(z) / 12.; } }
    float lit = beam * beam * 1.32; k += (f * in_.x * in_.y * sheet * lit * 1.06 + al * mean * (.030 * sheet + .30 * (1. - sheet)) * lit) * proj;
  }
  o = vec4(scr(k) + (hash(gl_FragCoord.xy) - .5) * .004, 1) * c.a;
}`;
// the light on its way there through the evening air: as thick as the cone of it is at that place
const FS_BEAM = `in vec2 px; uniform vec4 box; uniform vec2 from, win; uniform vec3 mean; uniform float proj; out vec4 o;
void main() {
  vec2 d = px - from, lo = (box.xy - from) / d, hi = (box.zw - from) / d, a = min(lo, hi), b = max(lo, hi); float k0 = max(max(a.x, a.y), 1.), k1 = min(b.x, b.y), w = max(0., k1 - k0) / k0;
  float way = 1. / k0; o = vec4((mean * .6 + vec3(.20, .19, .17)) * proj * .085 * smoothstep(0., .55, w) * smoothstep(.02, .30, way) * mix(1.25, .55, way), 1);
}`;
// the ferns before it all: in the evening's light, and in what comes through them from the sheet
const FS_FERN = `in vec2 uv, px; uniform sampler2D t; uniform vec4 box; uniform vec3 mean; uniform float proj, reach; out vec4 o;
void main() {
  vec4 c = texture(t, uv, -.3); if (c.a < .003) discard; vec3 k = c.rgb / c.a, l = inlight(k, -.30) * (1. - .30 * smoothstep(0., .8, sun)); vec2 d = max(max(box.xy - px, px - box.zw), 0.);
  l += lin(k) * mean * proj * 1.15 * exp(-length(d) / reach) * (1. - .75 * uv.y);
  o = vec4(scr(l) + (hash(gl_FragCoord.xy) - .5) * .004, 1) * c.a;
}`;

/* ── the canvas ───────────────────────────────────────────────────── */
function engine() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !(query.has('gl') || query.has('t') || query.has('still')) });
  if (!gl) throw new Error('about: no WebGL 2');
  const link = (vs, fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); return { p, sh, u: {} };
  };
  const pr = { sky: link(VS, COMMON + FS_SKY), land: link(VS, COMMON + LIGHTS + FS_LAND), lamp: link(VS_LAMP, COMMON + FS_LAMP), rig: link(VS, COMMON + LIGHTS + FS_RIG), beam: link(VS, FS_BEAM), fern: link(VS, COMMON + LIGHTS + FS_FERN), shade: link(VS, 'in vec2 uv, px; uniform float a; out vec4 o; void main() { o = vec4(0, 0, 0, a * uv.y * uv.y * (3. - 2. * uv.y)); }'), copy: link(VS, 'in vec2 uv, px; uniform sampler2D t; uniform vec2 f; out vec4 o; void main() { o = texture(t, vec2(uv.x, 1. - uv.y) * f); }') };
  function settle(q) {                                      // asked only once it has had time to be built: asking sooner waits for it
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error('about: ' + q.sh.map((s) => gl.getShaderInfoLog(s)).join(' '));
    for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(q.p, i); q.u[name] = gl.getUniformLocation(q.p, name); }
    q.sh.forEach((s) => gl.deleteShader(s));
  }
  const rect = gl.createBuffer(), one = gl.createVertexArray(), many = gl.createVertexArray();
  gl.bindBuffer(gl.ARRAY_BUFFER, rect); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  for (const v of [one, many]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, rect); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  // when each of them is lit: most in the first evening, the rest one by one until it is night
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(LAMPS.flatMap(([x, y, s, w, on]) => [x, y, s, w, on < .62 ? .58 + on / .62 * .84 : 1.55 + (on - .62) / .38 * 3.4])), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(2, 1);
  gl.bindVertexArray(null);
  const tx = {}, an = gl.getExtension('EXT_texture_filter_anisotropic'); let cut = 'm';
  async function picture(name, url, keep) {
    const r = await fetch(new URL(url, import.meta.url)); if (!r.ok) throw new Error('about: ' + url);
    const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    await idle();
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    im.close(); if (keep) return t; tx[name] = t; wake(); return t;
  }

  // the sky, the valley and the ferns as this window needs them: all three at once, so that nothing is ever drawn half of one cut and half
  // of the other (a phone that is turned)
  async function land() {
    const to = desk ? 'd' : 'm', big = (list) => list.find((w) => w >= part_() * dpr * .94) || list[list.length - 1], w = big(desk ? [1900, 2800, 3800] : [1100, 1600, 2100]);
    const got = await Promise.all([['sky', `sky-${to}.webp`], ['land', `land-${to}-${w}.webp`], ['fern', `fern-${to}.webp`]].map(([n, url]) => picture(n, url, true).then((t) => [n, t])));
    for (const [n, t] of got) { if (tx[n]) gl.deleteTexture(tx[n]); tx[n] = t; } cut = to; wake();
  }

  /* ── where everything is, in this window ───────────────────────── */
  let W = 0, H = 0, F = 0, dpr = 1, desk = false, L = null, S = null, N = null, foot_ = 0, LIFT = 0, key = '', lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  function lay() {
    W = cinema.clientWidth; H = cinema.clientHeight; desk = DESK.matches; dpr = num('dpr') || Math.min(W < 720 ? 3 : 2, window.devicePixelRatio || 1);
    F = foot.offsetTop + foot.offsetHeight + 2;
    cinema.style.setProperty('--drop', '0px');
    const ends = hours.map((el) => { const p = $('p', el); return p.offsetTop + p.offsetHeight; }), B = Math.max(...ends), now = [W, H, F, dpr, B].join();
    if (now === key) return false; key = now;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    LIFT = desk ? 0 : clamp(B - ends[4], 0, foot.offsetHeight + 4);
    // The valley: its ridge under the last of the words, all the width of it that has houses in it. On a phone the part of it with the two
    // villages up the far side, that are over the sheet there.
    const part = desk ? LAND.d : LAND.m, low = H < 480;
    let s, x0, y;
    if (desk) { const over = 3270, top = Math.max(low ? .62 * H : .47 * H, B + 16); s = Math.max(W / part.w, (H - top) / (LAND.y + LAND.h - over)); x0 = part.x; y = top - over * s; }
    else { x0 = part.x + 90; const hi = () => Math.min(...RIDGE.slice(Math.floor(x0 / 50), Math.ceil((x0 + W / s) / 50) + 1)); s = W / (part.w - 90); for (let i = 0; i < 3; i++) s = Math.max(W / (part.w - 90), (F - 34 - B - 14) / (LAND.y + LAND.h - hi())); y = B + 14 - hi() * s; }
    L = { s, x: -x0 * s, y, part };
    // The sheet: on a desktop at the right, its far pole at the window's edge; on a phone between the window's sides
    let w, cx, top; const [sx, sy, sw, sh] = RIG.sheet, tall = sh / RIG.ratio / sw;    // (how high it is to its width)
    if (desk) { const nav = $('.nav').offsetHeight; w = Math.min((F - nav * .72) * .86 / tall, W * .462); cx = W - w * .5 / sw * (1 - .125) + 16; top = Math.max(nav * (low ? .9 : .86), (F - w * tall) * .46); }
    else { const room = clamp((F - B) * .11, 20, 86); w = Math.min(W - 28, (F - B - 14 - room - 10) / tall); cx = W / 2; top = F - 10 - w * tall; }      // (as large as the words leave it: the hills show over it all the same)
    const rw = w / sw, rh = rw / RIG.ratio, rx = cx - (sx + sw / 2) * rw, ry = top - sy * rh; S = { x: rx, y: ry, w: rw, h: rh, box: [rx + RIG.shown[0] * rw, ry + RIG.shown[1] * rh, rx + (RIG.shown[0] + RIG.shown[2]) * rw, ry + (RIG.shown[1] + RIG.shown[3]) * rh], foot: top + w * tall };
    // the ferns: a slope that comes up under it from the left; on a phone across its foot
    if (desk) { const x = S.x - .06 * W, a = -.105, c = Math.cos(a), n = Math.sin(a), y1 = S.foot + (low ? 6 : .012 * H), fw = Math.max((W - x) * 1.10, (H + 8 - y1) / (n * .38 + .1946 * (1.25 * c - .30))), fh = fw * .1946, y0 = y1 - n * fw * .62 - fh * .30; N = [[x, y0], [x + fw * c, y0 + fw * n], [x - fh * n * 1.25, y0 + fh * c * 1.25], [x + fw * c - fh * n * 1.25, y0 + fw * n + fh * c * 1.25]]; }
    else { const y0 = S.foot - 26, fh = Math.max(W * 1.28 * .24, H - y0 + 4 + LIFT), fw = fh / .24, x = W / 2 - fw * .46; N = [[x, y0], [x + fw, y0], [x, y0 + fh], [x + fw, y0 + fh]]; }
    // The words' sky ends at the ridge.
    const at_ = (X) => L.y + ridgeAt((X - L.x) / s) * s, pts = []; for (let i = 0; i <= 48; i++) pts.push(`${(i / 48 * W).toFixed(1)}px ${at_(i / 48 * W).toFixed(1)}px`);
    air.style.clipPath = `polygon(0 -10px, ${W}px -10px, ${pts.reverse().join(', ')})`; foot_ = Math.max(...Array.from({ length: 25 }, (_, i) => at_(i / 24 * W)));
    // On a desktop they begin level with the picture beside them, where there is sky enough for that.
    const p1 = $('p', hours[1]), room = Math.min(...Array.from({ length: 25 }, (_, i) => at_(p1.offsetLeft + i / 24 * p1.offsetWidth))) - Math.max(...ends.slice(1)), drop = desk ? clamp(S.box[1] - p1.offsetTop - .3 * parseFloat(getComputedStyle(p1).fontSize), 0, room * .5) : 0;
    cinema.style.setProperty('--drop', drop.toFixed(1) + 'px');
    hours.forEach((el, i) => { const p = $('p', el), x1 = Math.min(W, p.offsetLeft + p.offsetWidth); let lo = 0; for (let X = Math.max(0, p.offsetLeft - 8); X <= x1; X += 12) lo = Math.max(lo, at_(X)); el.under = lo - (i ? p.offsetTop : $('h1', el).offsetTop) + 8; });
    return true;
  }

  /* ── drawing ───────────────────────────────────────────────────── */
  let big = null;                                           // what it is drawn on while it moves on a slow card: fewer px
  const use = (q) => { gl.useProgram(q.p); gl.uniform2f(q.u.win, W, H); return q.u; };
  const bind = (u, name, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); };
  const quad = (u, a, b, c, d) => { gl.uniform4f(u.qa, ...a, ...b); gl.uniform4f(u.qb, ...c, ...d); gl.bindVertexArray(one); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const box = (u, x, y, w, h) => quad(u, [x, y], [x + w, y], [x, y + h], [x + w, y + h]);
  // T: the evening. film: { a, b, pull }, the two pictures and how far on it is pulled. enter: how much of it has come up into its place.
  // q: with how many of its px; dry: not to be seen, only to be timed
  function draw(T, film, enter, q = 1, dry = false) {
    const cw = Math.round(canvas.width * q), ch = Math.round(canvas.height * q);
    if (q < 1 || dry) {
      if (!big) { big = { t: gl.createTexture(), f: gl.createFramebuffer(), w: 0 }; }
      if (big.w !== canvas.width || big.h !== canvas.height) { big.w = canvas.width; big.h = canvas.height; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, big.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, big.w, big.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, big.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, big.t, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, big.f);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    const k = Object.fromEntries(Object.entries(KEYS).map(([n, v]) => [n, at(T, v)])), up = 1 - enter, { s, x: lx } = L, part = LAND[cut], lift = k.lift * LIFT, ly = L.y - lift, y1 = ly + up * .05 * H, y2 = up * .16 * H - lift, y3 = up * .26 * H - lift;
    // The projector's lamp strikes, dips, and burns; and the film's own flutter as it is pulled on
    const proj = ss(span(T, 1.00, 1.10)) * (1 - .55 * Math.exp(-(((T - 1.17) / .030) ** 2))) * (1 + .10 * Math.sin(Math.PI * film.pull)), mean = MEAN[film.a].map((v, i) => mix(v, MEAN[film.b][i], film.pull));
    const light = (u) => { gl.uniform3f(u.amb, ...k.amb); gl.uniform4f(u.haze, ...k.haze); gl.uniform1f(u.sun, k.sun); };
    gl.disable(gl.BLEND);
    let u = use(pr.sky); bind(u, 'day', 0, tx.sky); gl.uniform4f(u.map, (-lx / s - part.x) / part.w, -ly / s / SKY, 1 / s / part.w, 1 / s / SKY); gl.uniform1f(u.foot, foot_ - lift); for (const n of ['dusk', 'nite', 'glow', 'star']) gl.uniform1f(u[n], k[n]); gl.uniform1f(u.turn, k.turn * H); gl.uniform1f(u.dpr, dpr * q); box(u, 0, 0, W, H);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const place = cut === (desk ? 'd' : 'm') ? [lx + part.x * s, y1 + LAND.y * s, part.w * s, LAND.h * s] : [0, y1 + LAND.y * s, W, LAND.h * s];      // (turned a moment ago: the other cut is on its way)
    if (tx.land) {
      u = use(pr.land); light(u); bind(u, 't', 0, tx.land); gl.uniform1f(u.deep, 1.25); box(u, place[0], place[1], place[2], place[3] * 1.25);
      if (T > .55) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); u = use(pr.lamp); bind(u, 't', 0, tx.land); gl.uniform4f(u.map, lx, y1, s, s); gl.uniform4f(u.tex, ...place); gl.uniform1f(u.now, T); gl.uniform1f(u.big, Math.max(.42, s / .40)); gl.bindVertexArray(many); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, LAMPS.length); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    }
    const shown = [S.box[0], S.box[1] + y2, S.box[2], S.box[3] + y2], from = desk ? [S.x - .10 * W, H * 1.12] : [W * .50, H * 1.10];
    if (tx.rig && tx.lights) { u = use(pr.rig); light(u); bind(u, 'a', 0, tx.rig); bind(u, 'b', 1, tx.lights); const a = tx[film.a], b = tx[film.b] || a; bind(u, 'A', 2, a || tx.rig); bind(u, 'B', 3, b || tx.rig); gl.uniform4f(u.shown, ...RIG.shown); gl.uniform3f(u.mean, ...mean); gl.uniform1f(u.proj, a ? proj : 0); gl.uniform1f(u.pull, film.pull); gl.uniform1f(u.back, k.back); box(u, S.x, S.y + y2, S.w, S.h); }
    if (proj > 0 && tx[film.a]) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); u = use(pr.beam); gl.uniform4f(u.box, ...shown); gl.uniform2f(u.from, ...from); gl.uniform3f(u.mean, ...mean); gl.uniform1f(u.proj, proj); box(u, Math.min(from[0], S.box[0]) - 4, S.box[1], Math.max(from[0], S.box[2]) - Math.min(from[0], S.box[0]) + 8, H - S.box[1]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    if (tx.fern) { u = use(pr.fern); light(u); bind(u, 't', 0, tx.fern); gl.uniform4f(u.box, ...shown); gl.uniform3f(u.mean, ...mean); gl.uniform1f(u.proj, proj); gl.uniform1f(u.reach, (S.box[2] - S.box[0]) * .30); quad(u, ...N.map(([a, b]) => [a, b + y3])); }
    if (k.lift > 0) { u = use(pr.shade); gl.uniform1f(u.a, .52 * k.lift); box(u, 0, F - 132, W, H - F + 132); }       // the foot of it all goes into shade, for the footer that lies there
    if (q < 1 && !dry) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); u = use(pr.copy); bind(u, 't', 0, big.t); gl.uniform2f(u.f, q, q); box(u, 0, 0, W, H); }
    gl.bindVertexArray(null);
  }
  return {
    lay, draw, picture, land, tx, cut: () => cut, lift: (T) => at(T, KEYS.lift) * LIFT, get lost() { return lost; }, get desk() { return desk; }, wide: () => (S.box[2] - S.box[0]) * dpr, rig: () => S.w * dpr,
    async ready() { const built = gl.getExtension('KHR_parallel_shader_compile'); if (built) while (Object.values(pr).some((q) => !gl.getProgramParameter(q.p, built.COMPLETION_STATUS_KHR))) await frames(1); Object.values(pr).forEach(settle); },
    // how long the card takes over all of it, ms
    async cost() { const t = performance.now(); draw(1.5, { a: 'team', b: 'team', pull: 0 }, 1, 1, true); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 200) await new Promise((r) => setTimeout(r, 1)); gl.deleteSync(f); return performance.now() - t; },
    state: () => ({ W, H, F, dpr, desk, L, S, N, foot: foot_, gl }),
  };
  function part_() { return L.part.w * L.s; }
}

/* ── the evening goes by ──────────────────────────────────────────── */
let E = null, T = 0, goal = 0, raf = 0, last = 0, enterAt = 0, enter = 0, tail = 0, q = 1, moving = false, calmAt = 0;
const held = num('t') ?? (query.has('still') ? STOPS[num('still')] : null);
const idle = async () => { while (moving) await frames(4); };
const wake = () => { if (!raf && E) raf = requestAnimationFrame(tick); };

// which two pictures, and how far between them: one to a stop, and at the last all that are left, by themselves
function film() {
  for (let j = 3; j >= 1; j--) if (T > STOPS[j]) { const u = ss(span(T, STOPS[j] + PULL[0], STOPS[j] + PULL[1])), n = j === 3 ? 3 + Math.floor(Math.max(0, tail - .30) / EACH) : j; if (T < END) return { a: PICS[j - 1], b: PICS[Math.min(n, PICS.length - 1)], pull: u }; const i = Math.min(n, PICS.length - 1), k = i < PICS.length - 1 && tail > .30 ? ss(span((tail - .30) % EACH, EACH - .30, EACH)) : 0; return { a: PICS[i], b: PICS[Math.min(i + 1, PICS.length - 1)], pull: k }; }
  return { a: PICS[0], b: PICS[0], pull: 0 };
}
const RUN = .30 + EACH * (PICS.length - 4);                // how long that takes

function words() {
  const lift = E.lift(T); air.style.transform = lift ? `translateY(${-lift.toFixed(1)}px)` : '';
  hours.forEach((el, i) => {
    const a = STOPS[i], here = Math.abs(T - a) < 1e-3; let y = 0, o = 1, on = true;
    if (T > a && i < 4) { const u = i ? span(T, a, a + .36) : span(T, .02, .62); if (i) { y = -.075 * E.state().H * u * u; o = 1 - u; } else y = el.under * u ** 2.1; on = u < 1; }      // up with the stars; the title down with the sun
    else if (T < a) { const u = span(T, i === 1 ? .62 : STOPS[i - 1] + .20, a - .02); y = el.under * (1 - eOut(u, 2.6)); on = u > 0; }
    el.classList.toggle('is-near', on); el.classList.toggle('is-here', here); y += lift; el.style.transform = y ? `translateY(${y.toFixed(1)}px)` : ''; el.style.opacity = o < 1 ? o.toFixed(3) : '';
  });
  body.classList.toggle('is-dark', T > .42); foot.classList.toggle('is-in', T > END - .02); foot.inert = T < END - .02; cinema.classList.toggle('is-last', T > END - .02);
}
function tick(now) {
  raf = 0; if (!E) return;
  const dt = last ? Math.min(.05, (now - last) / 1000) / SLOW : 1 / 60; last = now;
  if (E.lost) return;
  if (held != null) { T = held; tail = T >= END ? 99 : 0; enter = 1; } else {
    if (enterAt && enter < 1) enter = eOut(span(now, enterAt, enterAt + 1250 * SLOW), 3);
    const to = STOPS[goal], d = to - T, hurry = Math.abs(d) > 1.6 ? 1.5 : 1;
    if (d) { T = Math.abs(d) <= dt * hurry * PACE ? to : T + Math.sign(d) * dt * hurry * PACE; if (T < END) tail = d < 0 ? tail : 0; } else if (goal === 4 && tail < RUN) tail += dt;
  }
  const f = film(); moving = held == null && (T !== STOPS[goal] || (enterAt > 0 && enter < 1)); words();
  if (enter > 0 || held != null) { E.draw(T, f, enter, moving ? q : 1); canvas.classList.add('is-drawn'); }
  if (moving || (held == null && goal === 4 && T === END && tail < RUN)) raf = requestAnimationFrame(tick); else last = 0;
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = () => { E = null; cancelAnimationFrame(raf); html.classList.remove('is-due', 'is-act'); foot.classList.remove('is-in'); cinema.classList.remove('is-last'); cinema.removeAttribute('style'); body.classList.remove('is-dark'); foot.inert = false; hours.forEach((el) => el.removeAttribute('style')); air.style.clipPath = air.style.transform = ''; };
(async () => {
  if (reduce && held == null) return still();
  try {
    E = engine(); html.classList.add('is-act'); html.classList.remove('is-due');
    if (document.fonts && document.fonts.load) await Promise.race([Promise.all(['740 60px Archivo', '460 17px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1200))]);
    E.lay(); words();
    const big = (list, need) => list.find((w) => w >= need * .94) || list[list.length - 1], rig = big([1000, 2000], E.rig()), reel = big([960, 1536], E.wide());
    const pic = (n) => E.picture(n, `reel-${n}-${reel}.webp`);
    await Promise.all([E.ready(), E.land(), E.picture('rig', `rig-${rig}.webp`), E.picture('lights', 'rig-lights.webp')]);
    if (held != null) { await Promise.all([...new Set(PICS)].map(pic)); wake(); await frames(4); html.classList.add('is-set'); window.__about = { E, STOPS, seek(x, y, e = 1) { T = x; tail = y ?? (x >= END ? 99 : 0); enter = e; words(); E.draw(T, film(), e); } }; return; }
    enterAt = performance.now(); wake(); html.classList.add('is-set');
    // the first picture at once; what the card can do, once all has come up; and then the others, in their order
    const first = pic('team');
    await new Promise((r) => setTimeout(r, 1500)); await first; await idle();
    let ms = Infinity; for (let i = 0; i < 3; i++) { await idle(); ms = Math.min(ms, await E.cost()); } q = ms < 11 ? 1 : Math.max(.45, Math.sqrt(11 / ms)); wake();
    for (const n of new Set(PICS.slice(1))) await pic(n);
  } catch (e) { console.info(e.message); still(); }
})();

/* ── a scroll ─────────────────────────────────────────────────────── */
if (held == null && !reduce) {
  steps({ can: (dir) => !!E && html.classList.contains('is-act') && goal + dir >= 0 && goal + dir <= 4, resting: () => !moving, step(dir) { goal = clamp(goal + dir, 0, 4); if (goal === 4 && dir > 0) tail = 0; wake(); } });
  let later = 0; new ResizeObserver(() => { if (!E || !html.classList.contains('is-act')) return; clearTimeout(later); later = setTimeout(() => { if (!E || !E.lay()) return; wake(); if (E.cut() !== (E.desk ? 'd' : 'm')) E.land().catch(() => {}); }, 60); }).observe(cinema);
  document.addEventListener('visibilitychange', () => { last = 0; wake(); });
}
window.__about = window.__about || { get E() { return E; }, STOPS, state: () => ({ T, goal, tail, moving, enter, q }) };
