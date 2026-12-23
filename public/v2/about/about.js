/* ArtiCYa v2, About: one evening at an open-air cinema.
 *
 * On a meadow over a valley a canvas is laced to a frame of poles, with a wire of bulbs over it; an old projector runs on its crate and a
 * paper plane has come down in the grass. The sun has just gone and the film is on. What is said is written by hand on four sheets, one over
 * another, as on the site's other papers: on a phone they are pegged to the foot of the screen, on a desktop to a twine that goes round its near
 * pole. The title, the screen and the first sheet are all there, whole, from the first.
 *
 * Each scroll lets the uppermost sheet fall, and the next has hung under it; the dusk goes through its colours, the lamps of the villages come
 * on and the stars rise from behind the mountains, the reels go round and the film is pulled on to its next picture. A scroll up brings it all back.
 * What is under the finger, the sheet and the photograph, answers it in the same frame, on and back; the sky comes after them at its own pace.
 *
 * It is one canvas under the words: the sky, the valley (IMG_4619 cut along its ridge; its evening and its night are worked out here from its
 * day), the lamps at its own houses (a phone has a plain sky in their place), and the set (design/rebuild/tools/about), which is a picture of it in no light but the sky's, and what
 * each light gives by itself, so that the page can light it by any hour and any photograph. At rest nothing is drawn.
 *
 * Lengths are css px of the window, places in the photograph its own px (6048 x 4838), and on the set metres: from the middle of the screen,
 * and up from the grass. ?t=1.3 holds the evening there (between its second stop and its third), ?slow=4, ?debug=about what the device itself measures, ?still=2 the picture a still is made of, ?dpr=1.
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
const cinema = $('.cinema'), canvas = $('.cinema__view'), title = $('.title'), line = $('.line'), sheets = [...document.querySelectorAll('.sheet')], foot = $('.foot');
const query = new URLSearchParams(location.search), num = (k) => (query.has(k) ? +query.get(k) : null), SLOW = num('slow') || 1;
const DESK = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10), (min-width: 560px) and (min-aspect-ratio: 9/10) and (max-height: 680px)');

/* ── the evening ──────────────────────────────────────────────────── */
// at: what hour of the evening it is at each of its stops; films: the photograph that is on there.
const WAY = { at: [.55, 1.9, 3.4, 5.1], films: ['team', 'circle', 'rope', 'road'] }, LAST = WAY.at.length - 1;
const LIT = 2.8;                                            // how strong the picture's light is on what is before it
// How things move, each on its own. film, back, sky: springs that do not swing, how stiff (the film is .94 of its way there in .3 s, a sheet that comes back
// too; the sky in a second). A sheet let go falls: off, how fast it is as it leaves, and pull, its weight, both of the window's height, in a second and in a second squared.
const MOVE = { film: 15, back: 15, sky: 4.7, off: .55, pull: 4.8 };
// what the hour does
const KEYS = {
  sun: [[.04, 0], [.80, 1]],                               // how far up the hills it has gone
  dusk: [[.06, 0], [.54, 1]],
  nite: [[.55, 0], [1.46, .80], [2.6, .91], [3.8, 1]],
  glow: [[.60, 1], [1.5, .55], [2.7, .22], [3.9, 0]],      // what is left of the sun along the ridge
  bulb: [[.55, .96], [1.5, .90], [3.9, .90], [5.0, 1]],    // the bulbs over the screen
  star: [[.80, 0], [1.5, .55], [2.7, .82], [3.9, 1]],
  amb: [[.55, [.50, .41, .52]], [1.45, [.120, .142, .262]], [2.7, [.076, .104, .218]], [3.9, [.054, .082, .190]]],
  haze: [[.55, [.56, .30, .30, .34]], [1.45, [.060, .070, .150, .30]], [3.9, [.024, .042, .116, .28]]],
  set: [[.55, [.300, .232, .330]], [1.45, [.058, .072, .128]], [2.7, [.040, .054, .104]], [3.9, [.030, .043, .088]]],       // the sky's light on the set
  turn: [[.55, 0], [1.5, .10], [2.7, .23], [3.9, .36], [5.1, .50]],                       // of the window's height
};
// the light each photograph throws to its left and to its right (design/rebuild/tools/about/reels.py)
const MEAN = {
  team: [[0.34, 0.287, 0.231], [0.303, 0.245, 0.187]],
  circle: [[0.117, 0.141, 0.118], [0.089, 0.135, 0.103]],
  rope: [[0.445, 0.316, 0.268], [0.342, 0.206, 0.16]],
  road: [[0.054, 0.077, 0.055], [0.067, 0.079, 0.032]],
};

/* ── the places ───────────────────────────────────────────────────── */
const LAND = { x: 0, w: 4900, y: 3230, h: 1608 }, SKY = 3700;
const RIDGE = '1716161411100w0v0u0y0w0w0y131718161c1l1v1y1w1t1w1y262c2h2n2l2n2p2o2q2y35322s2o2p2l2j2q2s2u2y31333638363c3d3f3e3e3g3i3h3m3s3z43484b4f4c4g4k4l4h4h4l4i4j4n4p4m4k4k4l4m4t4v4y504y4t4o4m4n4o4r4o4n4i4f4f4f4a'.match(/../g).map((c) => 3200 + 2 * parseInt(c, 36));     // every 50 px (design/rebuild/tools/about/valley.py)
const ridgeAt = (x) => { const i = clamp(x / 50, 0, RIDGE.length - 1.001), k = Math.floor(i); return mix(RIDGE[k], RIDGE[k + 1], i - k); };
const LAMPS = 'a81g6k69t1i6y89d1j4am991k368a01l5cq9i1l6qbai1l7ie921m6rmaw1n4me9n1r4eob01z3989d226h4ak224p49y226sl96233ci91265ana9285gca2287iyaw2a7hyar2b57g9k2c7h9cj2o8uybz2q7pfdg2q58xcr2s6g1cy2u88te42u6q5c32z87ven304jjbn304j3bu309o0cd3k7i6b23o5jbcu3y5e9d33y9isbr408vqc743au9bc458g9di48b5teu497uuci497v8b74a7opbx4bbkicq4b66gf44c98yds4dampg34eah8dn4i9oofs4kc71bk4m7l4e04m6akc54o76kcv4pbiveh4sc9eeo4sdnoe54ubqscl4v7nkdb4w9wmcf4wdt2ex4yac6d4518lhaw538dobw59dnub25aap0b95fa8ads5fbs8dm5gbsmfb5kdbbe15mem4bp5neydf45udhjd564bnrb964bdvfe66fsbcp679t9e66fgfjeg6hchd3y6jcid0n6m7av466nhjid16z9mk0s7gfpxgf7pa8dh97rbta0y7siemef7sclwhp7tflfgw7werq8c7w9mghz7xe8i8r7yij71r7yauc1b839kkgk849bi0r86amlfu88het9z89i53fm89jo6hf8ajr0g18aeipey8dasnc28ffgk8l8ici3ag8jcx1fc8jfjog88jflwhn8kavmgt8lhsli98pj5w6w8qg659l8rfvehu8tlok848ug69dy8wa6t8d8wafubn8wjefdb8xjeb6a8xiordr8ycgi7d90e5q7490jaqf192gctg293luf0c95jqde896ah6en97d7g7v98bsd7n9acgv6k9ac6tfl9bgmb629cl40cq9cjk8fb9djapdh9emo6ef9kblhat9mc6pbw9nlm8dv9qgdney9seqy8y9ygse84a3n356na3nbpa8a5kkq71a7muxcga7jpk8da8ocrf7a8jdae6a9ji95oa9msldqaccsq66aed9q5xafb4c9iagfde6faglgvahahce7b4ahorgbpajcpketajmlb7balkuacyamknkdbanlkt3ianhxwaraoft57oapf76ekapgd0fqardnr7wathjya2auifg51axiltfhaxojmaaazjfag2b2hst37b3cjv2xb5h5b73b5hhl28b6cfx82b8qvt4sb9jmvdtbbjvq45bbqdx2hbcmk03vbdfrjdhbdobs95bflme4dbhpmj7bbhoo9egbhpmg7mbikmv9ubjoba8bbjj9ke7bjmop1zblpb49jblib3avbmijxgabqqux5dbqgmdi0bspnr6kbslu06sbummr68bwfpmibbxr6lepbydrlhrc0mw819c1gl2ezc1nrw81c2ek18mc2q3v43c4j9pbic8s9j6ycbhjo4ecdgeg3tcelq5alceolwbrcgswx5pcgp9k2ycghu62dchq7o7rciepa1mcjtjf9jcjkav2pcmhel7fcqej1gkcslbq3dctnb477cune68jczgco9bczn5625d2pry6ed5eid2id6diu49d7en14mdalodftdgmg72wdillb3zdkprv38dlgai1xdlp867cdmul45sdnh4e5jdsk8p6qdvkqc1cdvktv1mdwumo72dxilfhldxu7l2edxo7ua5dyt5x4zdzfms4ce7n7h3qeahmgfkegrmnc0ehtqm3gemkia9reprlfd8eqp90h3esnhc37etxuthdethgg1zetmj6gqewkvg2rexgixa2eyv35ckeyl9e4xf1hnl58f2m625nf3hm92hf3nli7gf3wkbg2f5qai1if6vmrfcf6mb8ftfakcpaufcpes3nfjiga18fky5d6xfnld8bffpr6leufpx9r9wfqk6ah7fuvo49dg1qvwgig3v6m4ug3wth3vg5mexahgbieq5wgcnmh2rgcrb1drgdoorbyggjm2c9gjwcpclgmsbba2gogsj28gszimbegsnmx'.match(/.{7}/g).map((c) => [parseInt(c.slice(0, 2), 36) * 8, 3600 + parseInt(c.slice(2, 4), 36) * 2, ...[4, 5, 6].map((i) => parseInt(c[i], 36) / 35)]);
// The set, in metres (design/rebuild/tools/about/set.py). Each layer: left, right, foot, top.
const CROP = { d: [-6, 1.9, -1.04, 3.394], m: [-2.2, 2.2, -1.04, 3.394], machine: [-4.06, -2.62, -.95, .96] };
const PIC = { w: 2.70, h: 2.25, foot: .50 }, POLE = { x: 1.62, top: 3.27 }, LENS = [-3.0, .315];
const BULBS = [[-1.389, 3.116], [-1.059, 3.090], [-.714, 3.072], [-.375, 3.061], [-.022, 3.057], [.359, 3.060], [.710, 3.071], [1.056, 3.090], [1.426, 3.117]];
// the projector's reels: where the middle of each is, a metre along it, a metre up it (only up), and how fast it goes round
const REELS = [{ at: [-2.9838, .6716], along: [1.2939, .1455], up: 1.5846, goes: 1 }, { at: [-3.4366, .5872], along: [1.4487, .1689], up: 1.6775, goes: 1.8 }];

/* ── the shaders ──────────────────────────────────────────────────── */
const VS = `layout(location = 0) in vec2 p; uniform vec4 qa, qb; uniform vec2 win; out vec2 uv, px;
void main() { uv = p; px = mix(mix(qa.xy, qa.zw, p.x), mix(qb.xy, qb.zw, p.x), p.y); gl_Position = vec4((px / win * 2. - 1.) * vec2(1, -1), 0, 1); }`;
const COMMON = `const vec3 LUM = vec3(.2126, .7152, .0722);
vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
vec3 scr(vec3 c) { c = mix(c, .72 + .28 * tanh((c - .72) / .28), step(.72, c)); return pow(max(c, 0.), vec3(1. / 2.2)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
// stars, as few and as unlike as they are: most only just there, dimmer in the thicker air low down
const STARS = `uniform float star, turn, dpr;
vec3 stars(vec2 px, float g) {
  vec3 c = vec3(0);
  if (star > 0.) for (int k = 0; k < 2; k++) {
    float cell = k == 0 ? 23. : 61.; vec2 p = vec2(px.x, px.y + turn) / cell + float(k) * 17.3, id = floor(p); float h = hash(id + 3.1), m = hash(id + 9.7);
    if (h < (k == 0 ? .40 : .30)) { vec2 a = (fract(p) - (.16 + .68 * vec2(hash(id + 1.3), hash(id + 5.9)))) * cell; float r = k == 0 ? mix(.42, .72, m) : mix(.70, 1.15, m * m); r = max(r, .62 / dpr);
      float b = (k == 0 ? mix(.16, .62, m * m * m) : mix(.55, 1., m)) * exp(-dot(a, a) / (r * r)); c += b * star * (1. - .85 * g * g) * mix(vec3(1., .90, .78), vec3(.80, .89, 1.), hash(id + 2.2)); }
  }
  return c;
}`;
const FS_SKY = STARS + `in vec2 uv, px; uniform sampler2D day; uniform vec4 map; uniform vec2 win; uniform float foot, calm, dusk, nite, glow; out vec4 o;
void main() {
  vec2 q = map.xy + px * map.zw; float g = clamp(px.y / foot, 0., 1.);
  vec3 c = texture(day, q).rgb; float cloud = clamp((dot(c, LUM) - dot(textureLod(day, vec2(.5, q.y), 6.).rgb, LUM)) * 2.2, -.5, .5);
  vec3 d = mix(mix(vec3(.205, .270, .490), vec3(.455, .395, .600), smoothstep(.05, .54, g)), mix(mix(vec3(.572, .313, .403), vec3(.880, .545, .485), smoothstep(calm, calm + .085, g)), vec3(.985, .715, .480), smoothstep(calm + .05, 1.03, g)), smoothstep(.36, calm, g));      // (calm: down to where there are words, and no brighter than they allow)
  d += cloud * mix(vec3(.10, .10, .16), vec3(.26, .10, .08), g);
  vec3 n = mix(mix(vec3(.040, .062, .160), vec3(.078, .118, .262), smoothstep(0., .62, g)), vec3(.150, .186, .345), smoothstep(.50, 1.05, g)) + cloud * .035;
  n = mix(n, vec3(.62, .40, .42), glow * .62 * smoothstep(.62, 1.06, g));
  c = mix(mix(c, d, dusk), n, nite);
  c += stars(px, g);
  o = vec4(c + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 7.) - 1.) * .0042, 1);
}`;
// On a phone, where there is room for no valley, it is one colour from its top to the grass: a strip of hills behind the title was taken for a mistake.
const FS_EVEN = STARS + `in vec2 uv, px; uniform vec3 tone; uniform vec2 win; out vec4 o;
void main() { o = vec4(tone + stars(px, px.y / win.y), 1); }`, EVEN = [[.2078, .2745, .4902], [.0706, .1020, .2235]];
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
// The set. a: as it is under an even sky, with alpha. b: greys one under another, the roots of what each light gives there: the left half of the
// picture, the right half, the bulbs; for the projector the whole picture, the bulbs, its own lamp.
const FS_SET = `in vec2 uv, px; uniform sampler2D a, b; uniform vec4 part; uniform vec3 set, left, right, warm; out vec4 o;
float grey(float i) { float v = texture(b, vec2(part.x + uv.x * part.y, (clamp(uv.y, .002, .998) + i) / 3.)).r; return v * v; }
#ifdef REELS
uniform vec4 crop, at[2]; uniform vec2 by[2];              // at: a reel's middle, along it; by: up it, how far round it is
vec2 round_(vec2 uv) {
  vec2 d = mix(crop.xw, crop.yz, uv);
  for (int i = 0; i < 2; i++) { vec2 e = d - at[i].xy; float y = e.x / at[i].z; vec2 p = vec2(y, (e.y - y * at[i].w) / by[i].x); if (dot(p, p) < .0160) { float c = cos(by[i].y), s = sin(by[i].y); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y); d = at[i].xy + p.x * at[i].zw + vec2(0, p.y * by[i].x); break; } }
  return (d - crop.xw) / (crop.yz - crop.xw);
}
#endif
void main() {
#ifdef REELS
  vec4 c = textureGrad(a, round_(uv), dFdx(uv) * .75, dFdy(uv) * .75);
#else
  vec4 c = texture(a, vec2(part.x + uv.x * part.y, uv.y), -.4);
#endif
  if (c.a < .003) discard;
  vec3 l = lin(c.rgb / c.a), k = l * (set + grey(0.) * left + grey(1.) * right + grey(2.) * warm);
  o = vec4(scr(k) + (hash(gl_FragCoord.xy) - .5) * .004, 1) * c.a;
}`;
// The photograph on the canvas: light that falls on cotton, so it has the cloth's threads and its hollows, and its edge is a light's, a little soft, its
// corners a little round. Pulled on, it runs (run: how much of it goes by while a frame is open). cloth: where it lies in the picture of the set; size: its own, m. small: all but the first in one file, one
// under another; fine: how much of A's and of B's own file there is, and which of the four each is.
const FS_FILM = `in vec2 uv; uniform sampler2D A, B, small, set_; uniform vec4 fine; uniform float pull, run, on; uniform vec3 set; uniform vec4 cloth; uniform vec2 size; out vec4 o;
vec3 low(vec2 q, float i) { if (i < 0.) return vec3(.012); return textureLod(small, vec2(q.x, (i * 300. + clamp(q.y * 300., .5, 299.5)) / 900.), 0.).rgb; }
vec3 one(vec2 q, float b) { return fine.x < 1. ? mix(low(q, fine.z), texture(A, q, b).rgb, fine.x) : texture(A, q, b).rgb; }
vec3 two(vec2 q, float b) { return fine.y < 1. ? mix(low(q, fine.w), texture(B, q, b).rgb, fine.y) : texture(B, q, b).rgb; }
vec3 film(vec2 q, float b) { float y = q.y * .955 + pull; return y < .955 ? one(vec2(q.x, y / .955), b) : y < 1. ? vec3(.012) : two(vec2(q.x, (y - 1.) / .955), b); }
void main() {
  vec3 f = vec3(0);
  if (pull < .0005 || pull > .9995) f = pull > .5 ? two(uv, -.6) : one(uv, -.6); else { float sharp = -.6 * (1. - smoothstep(0., .02, run)); for (int i = 0; i < 10; i++) { vec2 z = uv; z.y = clamp(z.y + ((float(i) + hash(gl_FragCoord.xy + 3.)) / 10. - .5) * run, 0., 1.); f += lin(film(z, sharp)) / 10.; } f = pow(f, vec3(1. / 2.2)); }
  vec2 w = uv - .5; f *= 1. - .16 * dot(w, w); float cotton = dot(texture(set_, cloth.xy + uv * cloth.zw, -.4).rgb, LUM) / .845; f *= mix(1., cotton, .72); f = pow(pow(f, vec3(2.2)) * on + set * .022, vec3(1. / 2.2));
  vec2 e = abs(w) * size - size * .5 + .022; float far = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .022, a = smoothstep(.001, -.007, far);
  o = vec4(f + (hash(gl_FragCoord.xy) - .5) * .004, 1) * a;
}`;
// a bulb that is on: the opal glass, and the air round it. r: its glass, px; on: how much
const FS_BULB = `in vec2 px; uniform vec2 at; uniform float r, on; out vec4 o;
void main() {
  float d = length(px - at) / r, glass = (1. - smoothstep(.84, 1.08, d)) * min(1., on * 2.4); vec3 hot = mix(vec3(1., .47, .13), vec3(1., .87, .62), on);
  o = vec4(mix(hot, vec3(1., .95, .84), .55 * on * (1. - smoothstep(.0, .8, d))) * glass * (1. - .10 * d * d) + vec3(1., .50, .18) * on * (.46 * exp(-d * .60) + .115 * exp(-d * .17)) * smoothstep(16., 8., d) * (1. - glass), glass);
}`;
// what a bright picture does to the air and to the eye: a light round it
const FS_HALO = `in vec2 px; uniform vec4 box; uniform vec3 mean; uniform float proj, reach; out vec4 o;
void main() { vec2 d = max(max(box.xy - px, px - box.zw), 0.); float e = length(d) / reach; o = vec4(mean * proj * .075 * exp(-e * 2.6) * smoothstep(1.25, .75, e) * smoothstep(0., .06, e), 1); }`;
// the light on its way there through the evening air: as thick as the cone of it is at that place
const FS_BEAM = `in vec2 px; uniform vec4 box; uniform vec2 from, win; uniform vec3 mean; uniform float proj; out vec4 o;
void main() {
  vec2 d = px - from, lo = (box.xy - from) / d, hi = (box.zw - from) / d, a = min(lo, hi), b = max(lo, hi); float k0 = max(max(a.x, a.y), 1.), k1 = min(b.x, b.y), w = max(0., k1 - k0) / k0;
  float way = 1. / k0; o = vec4((mean * .6 + vec3(.20, .19, .17)) * proj * .150 * smoothstep(0., .50, w) * smoothstep(.0, .12, way) * mix(1.5, .30, sqrt(way)), 1);
}`;
/* ── the canvas ───────────────────────────────────────────────────── */
function engine() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !(query.has('gl') || query.has('t') || query.has('still')) });
  if (!gl) throw new Error('about: no WebGL 2');
  const link = (vs, fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); return { p, sh, u: {} };
  };
  const pr = { sky: link(VS, COMMON + FS_SKY), land: link(VS, COMMON + LIGHTS + FS_LAND), lamp: link(VS_LAMP, COMMON + FS_LAMP), set: link(VS, COMMON + FS_SET), machine: link(VS, '#define REELS\n' + COMMON + FS_SET), film: link(VS, COMMON + FS_FILM), even: link(VS, COMMON + FS_EVEN), bulb: link(VS, FS_BULB), halo: link(VS, FS_HALO), beam: link(VS, FS_BEAM), shade: link(VS, 'in vec2 uv, px; uniform float a; out vec4 o; void main() { o = vec4(0, 0, 0, a * uv.y * uv.y * (3. - 2. * uv.y)); }'), copy: link(VS, 'in vec2 uv, px; uniform sampler2D t; uniform vec2 f; out vec4 o; void main() { vec2 e = .5 / vec2(textureSize(t, 0)); o = texture(t, clamp(vec2(uv.x, 1. - uv.y) * f, e, f - 2. * e)); }') };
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
  // (some of it has been asked for already, by the page's head)
  const sent = window.__sent || {}, grab = (url) => { const p = sent[url], ask = () => fetch(new URL(url, import.meta.url)); delete sent[url]; return p ? p.catch(ask) : ask(); };
  async function picture(name, url, keep) {
    const grey = url.includes('-lights');                   // one channel of it is enough, a quarter of the card's memory
    const r = await grab(url); if (!r.ok) throw new Error('about: ' + url);
    const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    await idle();
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    im.close(); if (keep) return t; tx[name] = t; wake(); return t;
  }

  // A photograph is fetched, decoded and made into bytes away from the page (as home's are, film.js), and goes to the card in strips of 1 MB, one a frame
  // while something moves: it need not wait until all is at rest, and nothing waits for it.
  let hand = null, askN = 0; const owed = new Map(), strips = [];
  try {
    hand = new Worker(URL.createObjectURL(new Blob([`onmessage = ({ data: { id, src, blob } }) => (blob ? Promise.resolve(blob) : fetch(src).then((r) => { if (!r.ok) throw 0; return r.blob(); })).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((im) => {
  const w = im.width, h = im.height, x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }), n = Math.max(16, Math.floor(262144 / w)); x.drawImage(im, 0, 0); im.close();
  for (let y = 0; y < h; y += n) { const r = Math.min(n, h - y), px = x.getImageData(0, y, w, r).data; postMessage({ id, y, w, h, r, px: px.buffer }, [px.buffer]); }
}).catch(() => postMessage({ id, bad: true }));`], { type: 'text/javascript' })));
    hand.onmessage = ({ data }) => { const f = owed.get(data.id); if (f) f(data); }; hand.onerror = () => { hand = null; for (const [id, f] of [...owed]) f({ id, bad: true }); };
  } catch (e) { hand = null; }
  const feed = () => { let n = moving ? 1 : 3; while (n-- && strips.length) strips.shift()(); if (strips.length) requestAnimationFrame(feed); };
  const coming = {}, photo = (name, url) => (coming[name] = coming[name] || (!hand ? picture(name, url) : new Promise((res, rej) => {
    const id = ++askN; let t = null;
    owed.set(id, (m) => {
      if (m.bad) { owed.delete(id); picture(name, url).then(res, rej); return; }                   // (some can decode there but not draw)
      const end = m.y + m.r >= m.h; if (end) owed.delete(id);
      strips.push(() => {
        gl.activeTexture(gl.TEXTURE0); if (!t) { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(m.w, m.h))) + 1, gl.RGBA8, m.w, m.h); } else gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, m.y, m.w, m.r, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.px)); if (!end) return;
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        tx[name] = t; res(); wake();
      });
      if (strips.length === 1) requestAnimationFrame(feed);
    });
    const src = new URL(url, import.meta.url).href; if (sent[url]) grab(url).then((r) => r.ok && r.blob()).catch(() => null).then((blob) => hand ? hand.postMessage({ id, src, blob }) : owed.get(id)({ id, bad: true })); else hand.postMessage({ id, src });
  })));

  // the sky, the valley and the set as this window needs them: all at once, so that nothing is ever drawn half of one cut and half of the other
  // (a phone that is turned)
  async function land() {
    const to = desk ? 'd' : 'm', big = (list, need) => list.find((w) => w >= need * dpr * .90) || list[list.length - 1], c = CROP[to], w = big([1900, 2800, 3800], LAND.w * (L ? L.s : 0)), v = big(desk ? [2560, 3840] : [1610, 2140], (c[1] - c[0]) * S.m);
    const got = await Promise.all([...(desk ? [['sky', 'sky-d.webp'], ['land', `land-d-${w}.webp`]] : []), ['set', `set-${to}-${v}.webp`], ['set-lights', `set-${to}-lights.webp`]].map(([n, url]) => picture(n, url, true).then((t) => [n, t])));
    for (const [n, t] of got) { if (tx[n]) gl.deleteTexture(tx[n]); tx[n] = t; } cut = to; wake();
  }

  /* ── where everything is, in this window ───────────────────────── */
  let W = 0, H = 0, F = 0, dpr = 1, desk = false, L = null, S = null, foot_ = 0, key = '', lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  function lay() {
    W = cinema.clientWidth; H = cinema.clientHeight; desk = DESK.matches; dpr = num('dpr') || Math.min(W < 720 ? 3 : 2, window.devicePixelRatio || 1);
    F = foot.offsetTop + foot.offsetHeight + 2;
    // The sheets, all but the last of one height: what is under the one that is read does not show. How high they are says how wide the screen can be.
    line.style.setProperty('--sh', '0px'); const hs = sheets.map((el) => el.offsetHeight), hm = Math.max(...hs.slice(0, -1)), sw = sheets[0].offsetWidth; line.style.setProperty('--sh', hm + 'px');
    const B0 = title.offsetTop + title.offsetHeight, a = $('.nav ul a').getBoundingClientRect(), bar = a.bottom + scrollY, now = [W, H, F, dpr, B0, hs, sw].join();
    if (now === key) return false; key = now;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const low = H < 480;
    // The set: on a desktop at the right, its far pole at the window's edge and the bulbs' wire clear of the menu's words; on a phone from side to
    // side, under the title, with the sheets hanging from it: all three whole in the window, from the first. What room is left goes over and under them.
    // (In Safari on an iPhone there is page under the foot of what is counted as the window.)
    const over = POLE.top - PIC.foot - PIC.h, tall = POLE.top - PIC.foot; let m, cx, top;
    if (desk) { const under = bar + (low ? -4 : 2), below = low ? .34 : .62; m = Math.min((F - under) / (tall + below), W * .505 / (2 * POLE.x)); cx = W - POLE.x * m; top = under + over * m + Math.max(0, F - under - (tall + below) * m) * .42; }
    else { const from = B0 + 6, end = F + (W < 600 && CSS.supports('-webkit-touch-callout', 'none') ? 6 : -10), all = hm + GRIP; m = clamp((end - from - all) / tall, W / 4.38, W / (2 * POLE.x - .03)); cx = W / 2; top = from + Math.max(0, end - from - all - tall * m) * .42 + over * m; }
    if (desk) top = Math.max(top, H + 2 - (PIC.h + PIC.foot - CROP.d[2]) * m);      // (the meadow goes down past the window's foot)
    // (its picture on whole px of the screen, that it be as sharp as it is)
    const px = (v) => Math.round(v * dpr) / dpr, bx = px(cx - PIC.w / 2 * m), by = px(top), X = (x) => cx + x * m, Z = (z) => by + (PIC.foot + PIC.h - z) * m;
    S = { m, sy: 0, sw, calm: B0 + 4, low: 0, box: [bx, by, px(cx + PIC.w / 2 * m), px(by + PIC.h * m)], X, Z };
    // The line: on a phone it is the foot of the screen, that the sheets are pegged to; on a desktop twine, round the near pole and out of the window.
    const sx = desk ? title.offsetLeft : px((W - sw) / 2), sy = desk ? px(B0 + clamp((Z(.94) - B0 - hm) * .5, .045 * H, .085 * H)) : S.box[3] + GRIP;
    S.sy = sy; line.style.setProperty('--sx', sx.toFixed(2) + 'px'); line.style.setProperty('--sy', sy.toFixed(2) + 'px'); if (desk) twine(sx, sy, sw, [X(-POLE.x) + .042 * m, sy - .012 * W], .112 * m); sheets.forEach(ink);
    // The valley: its ridge under the title, all the width of it that has houses in it (the villages in the open, left of the screen; what is past the
    // photograph's right edge is behind it). A phone has none.
    if (desk) { const over = 3290, head = Math.max(low ? .58 * H : .47 * H, B0 + 16), from = 1500, s = Math.max(W / 4600, (H - head) / (LAND.y + LAND.h - over)); L = { s, x: -from * s, y: head - over * s }; foot_ = Math.max(...Array.from({ length: 25 }, (_, i) => L.y + ridgeAt((i / 24 * W - L.x) / s) * s)); }
    return true;
  }

  /* ── drawing ───────────────────────────────────────────────────── */
  let tone = EVEN[0];                                       // the sky's colour on a phone, as it is now
  let big = null;                                           // what it is drawn on while it moves on a slow card: fewer px
  const use = (q) => { gl.useProgram(q.p); gl.uniform2f(q.u.win, W, H); return q.u; };
  const bind = (u, name, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); };
  const quad = (u, a, b, c, d) => { gl.uniform4f(u.qa, ...a, ...b); gl.uniform4f(u.qb, ...c, ...d); gl.bindVertexArray(one); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const box = (u, x, y, w, h) => quad(u, [x, y], [x + w, y], [x, y + h], [x + w, y + h]);
  // sky: how far the evening has gone, in stops. film: { a, b, pull, run, at }, the two pictures, how far on it is pulled, how fast it goes, and all it has gone. enter: how much of it has come up into its place.
  // q: with how many of its px; dry: not to be seen, only to be timed
  function draw(sky, film, enter, q = 1, dry = false) {
    const cw = Math.round(canvas.width * q), ch = Math.round(canvas.height * q);
    if (q < 1 || dry) {
      if (!big) { big = { t: gl.createTexture(), f: gl.createFramebuffer(), w: 0 }; }
      if (big.w !== canvas.width || big.h !== canvas.height) { big.w = canvas.width; big.h = canvas.height; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, big.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, big.w, big.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, big.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, big.t, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, big.f);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    const hour = hourOf(sky), k = Object.fromEntries(Object.entries(KEYS).map(([n, v]) => [n, at(hour, v)])), up = 1 - enter, y2 = up * .09 * H, y3 = up * .15 * H;
    // The projector starts as the page comes: the light flutters, then stands. A little of that each time the film is pulled on.
    const on = ss(span(enter, .30, .85)) * (1 - .16 * Math.sin(Math.PI * film.pull)), pull = (i) => MEAN[film.a][i].map((v, j) => mix(v, MEAN[film.b][i][j], film.pull)), ML = pull(0), MR = pull(1), mean = ML.map((v, i) => (v + MR[i]) / 2);
    const light = (u) => { gl.uniform3f(u.amb, ...k.amb); gl.uniform4f(u.haze, ...k.haze); gl.uniform1f(u.sun, k.sun); };
    if (!desk) k.set = k.set.map((v, i) => v * mix([.86, 1.12, 1.08][i], 1, span(hour, .55, 1.5)));      // (under a blue sky, not a rose one)
    gl.disable(gl.BLEND);
    let u; const wide = desk && tx.sky && tx.land, night = (u) => { gl.uniform1f(u.star, k.star); gl.uniform1f(u.turn, k.turn * H); gl.uniform1f(u.dpr, dpr * q); };
    if (!wide) { u = use(pr.even); const t = ss(span(hour, .55, 1.7)); tone = EVEN[0].map((v, i) => mix(v, EVEN[1][i], t)); gl.uniform3f(u.tone, ...tone); night(u); box(u, 0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    else {
      const { s, x: lx, y: ly } = L, y1 = ly + up * .04 * H, place = [lx + LAND.x * s, y1 + LAND.y * s, LAND.w * s, LAND.h * s];
      u = use(pr.sky); bind(u, 'day', 0, tx.sky); gl.uniform4f(u.map, (-lx / s - LAND.x) / LAND.w, -ly / s / SKY, 1 / s / LAND.w, 1 / s / SKY); gl.uniform1f(u.foot, foot_); gl.uniform1f(u.calm, clamp(S.calm / foot_, .6, .97)); for (const n of ['dusk', 'nite', 'glow']) gl.uniform1f(u[n], k[n]); night(u); box(u, 0, 0, W, H);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      u = use(pr.land); light(u); bind(u, 't', 0, tx.land); gl.uniform1f(u.deep, 1.25); box(u, place[0], place[1], place[2], place[3] * 1.25); if (place[0] + place[2] < W) box(u, place[0] + 2 * place[2], place[1], -place[2], place[3] * 1.25);
      if (hour > .56) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); u = use(pr.lamp); bind(u, 't', 0, tx.land); gl.uniform4f(u.map, lx, y1, s, s); gl.uniform4f(u.tex, ...place); gl.uniform1f(u.now, hour); gl.uniform1f(u.big, Math.max(.50, s / .33)); gl.bindVertexArray(many); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, LAMPS.length); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    }
    const shown = [S.box[0], S.box[1] + y2, S.box[2], S.box[3] + y2], layer = (u, [a, b, c, d], y) => box(u, S.X(a), S.Z(d) + y, (b - a) * S.m, (d - c) * S.m), add = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR), over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // the bulbs come on one after another as the page comes
    const lamps = BULBS.map((_, i) => k.bulb * ss(span(enter, .30 + .05 * i, .42 + .05 * i))), lit = lamps.reduce((a, b) => a + b, 0) / lamps.length, much = (c, v) => c.map((x) => x * v), soft = (c) => { const l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return c.map((x) => mix(l, x, .78)); }, warm = much([.78, .36, .13], 6.2 * lit);
    if (tx.set && tx['set-lights']) {
      u = use(pr.set); bind(u, 'a', 0, tx.set); bind(u, 'b', 1, tx['set-lights']); gl.uniform3f(u.set, ...k.set); gl.uniform3f(u.left, ...much(soft(ML), LIT * on)); gl.uniform3f(u.right, ...much(soft(MR), LIT * on)); gl.uniform3f(u.warm, ...warm); gl.uniform4f(u.part, 0, 1, 0, 0); layer(u, CROP[cut], y2);
      // (a window wider than its picture: the meadow goes on to the left, turned about)
      if (cut === 'd') for (let i = 0, x = -6; S.X(x) > 0 && i < 6; i++, x -= 1.8) { const k = 1.8 / 7.9; gl.uniform4f(u.part, i % 2 ? 0 : k, i % 2 ? k : -k, 0, 0); layer(u, [x - 1.8, x, CROP.d[2], CROP.d[3]], y2); }
      u = use(pr.bulb); BULBS.forEach(([x, z], i) => { if (lamps[i] < .004) return; const r = .0335 * S.m, q = r * 16, X = S.X(x), Y = S.Z(z) + y2; gl.uniform2f(u.at, X, Y); gl.uniform1f(u.r, r); gl.uniform1f(u.on, lamps[i]); box(u, X - q, Y - q, 2 * q, 2 * q); });
      add();
      const wide = shown[2] - shown[0], reach = wide * .42, e = reach * 1.25; u = use(pr.halo); gl.uniform4f(u.box, ...shown); gl.uniform3f(u.mean, ...mean); gl.uniform1f(u.proj, on * .9); gl.uniform1f(u.reach, reach); box(u, shown[0] - e, shown[1] - e, wide + 2 * e, shown[3] - shown[1] + 2 * e);
      if (desk) { const from = [S.X(LENS[0]), S.Z(LENS[1]) + y3 + S.low]; u = use(pr.beam); gl.uniform4f(u.box, ...shown); gl.uniform2f(u.from, ...from); gl.uniform3f(u.mean, ...mean); gl.uniform1f(u.proj, on); box(u, from[0] - 4, shown[1], shown[2] - from[0] + 8, H - shown[1]); }
      over();
    }
    if (desk && tx.machine && tx['machine-lights']) {
      u = use(pr.machine); gl.uniform4f(u.part, 0, 1, 0, 0); bind(u, 'a', 0, tx.machine); bind(u, 'b', 1, tx['machine-lights']); gl.uniform3f(u.set, ...k.set); gl.uniform3f(u.left, ...much(soft(mean), 1.6 * LIT * on)); gl.uniform3f(u.right, ...warm); gl.uniform3f(u.warm, ...much([2.2, 1.35, .66], on)); gl.uniform4f(u.crop, ...CROP.machine);
      gl.uniform4fv(u['at[0]'], REELS.flatMap((r) => [...r.at, ...r.along])); gl.uniform2fv(u['by[0]'], REELS.flatMap((r) => [r.up, 2.6 * r.goes * film.at])); layer(u, CROP.machine, y3 + S.low);
    }
    // On a phone the meadow ends under the sheets: it goes on, turned about, into the dark before the screen.
    if (!desk && tx.set && tx['set-lights']) { const foot = S.Z(CROP.m[2]) + y2 - 1; if (foot < H) { u = use(pr.set); bind(u, 'a', 0, tx.set); bind(u, 'b', 1, tx['set-lights']); gl.uniform4f(u.part, 0, 1, 0, 0); const h = (CROP.m[3] - CROP.m[2]) * S.m, x0 = S.X(CROP.m[0]), w = (CROP.m[1] - CROP.m[0]) * S.m; quad(u, [x0, foot + h], [x0 + w, foot + h], [x0, foot], [x0 + w, foot]); }
      const dark = mix(.35, 1, ss(span(sky, .08, .8))), y0 = S.Z(.1); if (dark > 0) { u = use(pr.shade); gl.uniform1f(u.a, .80 * dark); box(u, 0, y0, W, H - y0); } }
    const end = ss(span(sky, LAST - .72, LAST - .08)); if (end > 0) { u = use(pr.shade); gl.uniform1f(u.a, (desk ? .66 : .84) * end); box(u, 0, F - 150, W, H - F + 150); }       // the foot of it all goes into shade, for the footer that lies there
    if (tx.set) {
      const a = tx[film.a] || tx.small, b = tx[film.b] || tx.small || a, k_ = (n) => (tx[n] ? (n in fine ? fine[n] : 1) : 0), had = tx[film.b] || tx.small; if (a) { const c = CROP[cut]; u = use(pr.film); bind(u, 'A', 0, a); bind(u, 'B', 1, b); bind(u, 'set_', 2, tx.set); bind(u, 'small', 3, tx.small || a); gl.uniform4f(u.fine, tx.small ? k_(film.a) : 1, tx.small ? k_(film.b) : 1, ORDER.indexOf(film.a), ORDER.indexOf(film.b)); gl.uniform4f(u.cloth, (-PIC.w / 2 - c[0]) / (c[1] - c[0]), (c[3] - PIC.foot - PIC.h) / (c[3] - c[2]), PIC.w / (c[1] - c[0]), PIC.h / (c[3] - c[2])); gl.uniform2f(u.size, PIC.w, PIC.h); gl.uniform1f(u.pull, had ? film.pull : 0); gl.uniform1f(u.run, film.run); gl.uniform1f(u.on, on); gl.uniform3f(u.set, ...k.set); box(u, shown[0], shown[1], shown[2] - shown[0], shown[3] - shown[1]); }
    }
    if (q < 1 && !dry) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); u = use(pr.copy); bind(u, 't', 0, big.t); gl.uniform2f(u.f, q, q); box(u, 0, 0, W, H); }
    gl.bindVertexArray(null);
  }
  return {
    lay, draw, picture, photo, land, tx, tone: () => (desk ? null : tone), cut: () => cut, get lost() { return lost; }, get desk() { return desk; }, wide: () => (S.box[2] - S.box[0]) * dpr,
    async ready() { const built = gl.getExtension('KHR_parallel_shader_compile'); if (built) while (Object.values(pr).some((q) => !gl.getProgramParameter(q.p, built.COMPLETION_STATUS_KHR))) await frames(1); Object.values(pr).forEach(settle); },
    // how long the card takes over all of it, ms
    async cost() { const t = performance.now(); draw(1.3, { a: 'team', b: 'team', pull: .5, run: .05, at: 1 }, 1, 1, true); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 200) await new Promise((r) => setTimeout(r, 1)); gl.deleteSync(f); return performance.now() - t; },
    state: () => ({ W, H, F, dpr, desk, L, S, foot: foot_, gl }),
  };
}

/* ── the evening goes by ──────────────────────────────────────────── */
// fine: how much of each photograph's own file is shown, 1 all of it. One that comes while it is looked at takes the small one's place in a third of a
// second. ORDER: as they are in the small file.
const fine = {}, ORDER = ['circle', 'rope', 'road'];
// P, Pv: where the film is, in stops, and how fast it goes; hung: how far each sheet has fallen, 0 on the line to 1 out of the window; sky: how far the evening has gone.
// acts: something he has moved is still on its way; moving: that, or the page's own coming.
let P = 0, Pv = 0, sky = 0, skyV = 0, acts = false; const hung = sheets.map(() => ({ f: 0, v: 0 }));
let E = null, goal = 0, raf = 0, last = 0, enterAt = 0, enter = 0, q = 1, moving = false, held = num('t');
const GRIP = 8;                                             // how far under the picture a sheet's edge is, that hangs from the screen
const hourOf = (x) => { const i = clamp(Math.floor(x), 0, LAST - 1); return mix(WAY.at[i], WAY.at[i + 1], clamp(x - i)); };
/* ── what is written ─────────────────────────────────────────────── */
// The twine: from out of the window to the first peg, over the sheet to the other, and up to the pole, and a few turns round that.
function twine(sx, sy, sw, [px, py], thick) {
  const at = [[-20, sy - .02 * sw], [sx + .09 * sw, sy], [sx + .91 * sw, sy], [px, py]];
  [...line.querySelectorAll('.line__twine i')].forEach((el, i) => { const [x, y] = at[i], dx = at[i + 1][0] - x, dy = at[i + 1][1] - y; el.style.width = Math.hypot(dx, dy).toFixed(1) + 'px'; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`; });
  const b = $('.line__twine b'); b.style.width = thick.toFixed(1) + 'px'; b.style.transform = `translate(${(px - thick * .5).toFixed(1)}px, ${py.toFixed(1)}px) translateY(-50%) rotate(-4deg)`;
}
// Two strokes of the pen under what matters most on a sheet, as on the postcards; without this the type's own underline stands.
function ink(sheet) {
  const keep = sheet.style.transform, old = $('.sheet__ink', sheet); if (old) old.remove(); sheet.style.transform = 'none';
  const o = sheet.getBoundingClientRect(), q = parseFloat(getComputedStyle(sheet).fontSize) / 28, n = (v) => v.toFixed(1); let d = '';
  for (const em of sheet.querySelectorAll('em')) for (const r of em.getClientRects()) { const x0 = r.left - o.left, x1 = r.right - o.left, y = r.bottom - o.top - .092 * r.height, m = (x0 + x1) / 2;
    d += `M${n(x0 - 2 * q)} ${n(y + q)}Q${n(m)} ${n(y + 3.8 * q)} ${n(x1 + 3 * q)} ${n(y - .4 * q)}M${n(x0 + 9 * q)} ${n(y + 5.2 * q)}Q${n(m + 6 * q)} ${n(y + 6.8 * q)} ${n(x1 - 8 * q)} ${n(y + 3.9 * q)}`; }
  sheet.insertAdjacentHTML('beforeend', `<svg class="sheet__ink" aria-hidden="true" focusable="false" width="${Math.ceil(o.width)}" height="${Math.ceil(o.height)}"><path d="${d}" fill="none" stroke="#352509" stroke-opacity=".8" stroke-width="${(1.7 * q).toFixed(2)}" stroke-linecap="round"/></svg>`);
  sheet.classList.add('is-hand'); sheet.style.transform = keep;
}
const SAFARI = CSS.supports('-webkit-touch-callout', 'none'); let over = '';
const idle = async () => { while (moving) await frames(4); };
const wake = () => { if (!raf && E) raf = requestAnimationFrame(tick); };

// which two photographs, and how far between them
function film() {
  const i = clamp(Math.floor(P), 0, LAST - 1), pull = clamp(P - i), { films } = WAY, run = Math.min(.055, Math.abs(Pv) * .0095 / SLOW);
  return pull < .0008 ? { a: films[i], b: films[i], pull: 0, run: 0, at: P } : { a: films[i], b: films[i + 1], pull: pull > .9992 ? 1 : pull, run, at: P };
}
// how each sheet hangs, degrees, and which way it goes as it falls
const HANG = [-.7, .5, -.4, .6], FALL = [1, -1, 1];
const drop = () => { const { H, S } = E.state(); return H - S.sy + .11 * S.sw + 12; };      // how far it is until nothing of it is seen
function words() {
  const { H, W } = E.state(), up = (1 - enter) * .09 * H, D = drop();
  line.style.transform = up ? `translateY(${up.toFixed(1)}px)` : ''; line.classList.toggle('is-near', enter > 0);
  // each scroll lets the uppermost sheet fall: the next has hung under it
  sheets.forEach((el, i) => {
    const { f } = hung[i], side = FALL[i] || 1;
    const at = f < 1 ? `translate(${(side * .05 * W * f).toFixed(1)}px, ${(f * D).toFixed(1)}px) rotate(${(HANG[i] + side * 11 * f * (.45 + .55 * f)).toFixed(3)}deg)` : `translate(0, ${(H * 1.4).toFixed(0)}px)`; if (el.style.transform !== at) el.style.transform = at;
    el.classList.toggle('is-next', enter >= 1 || Math.abs(i - goal) < 2 || (f > 0 && f < 1)); el.classList.toggle('is-here', !acts && i === goal);
  });
  const end = goal === LAST && sky > LAST - .35; foot.classList.toggle('is-in', end); foot.inert = !end; cinema.classList.toggle('is-last', end); body.classList.toggle('is-night', sky > .4);
}
// A spring that does not swing, over dt: exact, whatever dt is.
const spring = (x, v, to, w, dt) => { const d = x - to, b = v + w * d, e = Math.exp(-w * dt); return [to + (d + b * dt) * e, (v - w * b * dt) * e]; };
function goOn(dt) {
  acts = false; const { H } = E.state(), D = drop();
  if (P !== goal || Pv) { [P, Pv] = spring(P, Pv, goal, MOVE.film, dt); if (Math.abs(P - goal) < .0008 && Math.abs(Pv) < .02) { P = goal; Pv = 0; } else acts = true; }
  hung.forEach((h, i) => {
    if (i < goal) { if (h.f >= 1) return; if (h.v < MOVE.off * H / D) h.v = MOVE.off * H / D; const a = MOVE.pull * H / D; h.f += h.v * dt + a * dt * dt / 2; h.v += a * dt; if (h.f >= 1) { h.f = 1; h.v = 0; } else acts = true; }
    else if (h.f || h.v) { [h.f, h.v] = spring(h.f, h.v, 0, MOVE.back, dt); if (h.f < .0008 && Math.abs(h.v) < .02) h.f = h.v = 0; else acts = true; }
  });
  if (sky !== goal || skyV) { [sky, skyV] = spring(sky, skyV, goal, MOVE.sky, dt); if (Math.abs(sky - goal) < .0015 && Math.abs(skyV) < .01) { sky = goal; skyV = 0; } }
}
// where all of it is at a moment that is held (?t=)
const hold = (x) => { P = sky = x; Pv = skyV = 0; acts = false; goal = clamp(Math.round(x), 0, LAST); hung.forEach((h, i) => { h.f = i < LAST ? clamp(x - i) ** 2 : 0; h.v = 0; }); };
function tick(now) {
  raf = 0; if (!E) return; if (last && moving) beats.push(now - last);
  const dt = last ? Math.min(.05, (now - last) / 1000) / SLOW : 1 / 60; last = now;
  if (E.lost) return;
  if (held != null) { hold(held); enter = 1; } else {
    if (enterAt && enter < 1) enter = eOut(span(now, enterAt, enterAt + 1250 * SLOW), 3);
    goOn(dt);
  }
  const f = film(), was = moving; moving = held == null && (acts || (enterAt > 0 && enter < 1)); const later = held == null && sky !== goal; words();
  let clears = false; if (E.tx.small) for (const n of ORDER) { if (!E.tx[n]) fine[n] = 0; else if (fine[n] < 1) { fine[n] = held == null && enter > 0 && ((n === f.a && f.pull < 1) || (n === f.b && f.pull > 0)) ? Math.min(1, fine[n] + dt / .32) : 1; clears = clears || fine[n] < 1; } }
  if (enter > 0 || held != null) { E.draw(sky, f, enter, moving ? q : 1); canvas.classList.add('is-drawn'); }
  // the strip over the page, where an iPhone's clock is, has the body's colour: the sky's, in the same frame
  if (SAFARI) { const c = E.tone(), v = c ? `rgb(${c.map((x) => Math.round(x * 255)).join(' ')})` : ''; if (v !== over) body.style.backgroundColor = over = v; }
  if (DEBUG) DEBUG.frame(now, dt);
  if (moving || later || clears) raf = requestAnimationFrame(tick); else last = 0;
  if (was && !moving) judge();
}

// Is the card quick enough for all its px while something moves? What has just moved says so: only where its frames were late is it asked how long one takes,
// at rest (asking costs it a third of a second, and used to fall on the first scroll).
const beats = []; let judged = false;
// ?debug=about: from the finger to the first frame that shows it, and how the frames of that step went
const DEBUG = query.get('debug') === 'about' ? (() => {
  const el = document.createElement('pre'), lines = []; el.style.cssText = 'position:absolute;left:8px;top:8px;z-index:99;margin:0;padding:6px 8px;background:rgba(0,0,0,.82);color:#fff;font:11px/1.4 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none'; body.append(el);
  let touch = 0, ask = 0, first = 0, was = 0, gaps = []; addEventListener('touchstart', () => { touch = performance.now(); }, { passive: true, capture: true });
  const say = () => { const s = E ? E.state() : {}; el.textContent = `${s.W}x${s.H} @${s.dpr} q ${q.toFixed(2)} ${Object.keys(E ? E.tx : {}).join(' ')}\n` + lines.slice(-7).join('\n'); };
  return { asked() { ask = performance.now(); first = 0; gaps = []; was = 0; }, frame(now) { if (!ask) { say(); return; } if (!first) first = performance.now(); if (was) gaps.push(now - was); was = now;
    if (!acts) { const g = gaps.sort((a, b) => a - b), at = (k) => (g.length ? g[Math.min(g.length - 1, Math.floor(g.length * k))].toFixed(0) : '-'); lines.push(`to ${goal}: finger ${(ask - touch).toFixed(0)} ms, then drawn ${(first - ask).toFixed(0)}, there ${(performance.now() - ask).toFixed(0)}; frames ${g.length}, ${at(.5)} / ${at(.95)} / ${at(1)} ms`); ask = 0; say(); } } };
})() : null;
async function judge() {
  const b = beats.splice(0).sort((x, y) => x - y); if (judged || b.length < 4 || b[Math.floor(b.length * .6)] < 24) return; judged = true;
  let ms = Infinity; for (let i = 0; i < 3; i++) { await idle(); if (!E) return; ms = Math.min(ms, await E.cost()); } q = ms < 11 ? 1 : Math.max(.45, Math.sqrt(11 / ms)); wake();
}
const machine = () => ['', '-lights'].filter((n) => !E.tx['machine' + n]).map((n) => E.picture('machine' + n, `machine${n}.webp`)); let more = async () => {};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = () => { E = null; cancelAnimationFrame(raf); html.classList.remove('is-due', 'is-act'); foot.classList.remove('is-in'); cinema.classList.remove('is-last'); cinema.removeAttribute('style'); line.removeAttribute('style'); body.style.backgroundColor = ''; body.classList.remove('is-night'); foot.inert = false; sheets.forEach((el) => { el.style.transform = ''; el.classList.remove('is-next', 'is-here'); }); };
(async () => {
  if (reduce && held == null) return still();
  try {
    E = engine(); html.classList.add('is-act'); html.classList.remove('is-due');
    if (document.fonts && document.fonts.load) await Promise.race([Promise.all(['740 60px Archivo', '460 17px "Atkinson Hyperlegible Next"', '500 23px "Caveat Lines"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1200))]);
    E.lay(); if (query.has('still')) held = num('still'); words();
    const reel = [1080, 1536].find((w) => w >= E.wide() * .90) || 1536, pics = [...new Set(WAY.films)], file = (n) => `reel-${n}-${reel}.webp`, pic = (n) => (E.tx[n] ? 0 : E.picture(n, file(n)));
    const first = Promise.all([E.land(), pic(pics[0]), ...(E.desk ? machine() : [])]); if (held == null) { E.picture('small', 'reels-small.webp').catch(() => {}); if (!E.desk) E.photo(pics[1], file(pics[1])).catch(() => {}); first.then(rest).catch(() => {}); }
    // the other photographs, as soon as what is seen first has come: the one he is at or is going to, then those nearest to it
    async function rest() { for (let n; (n = pics.filter((x) => !E.tx[x]).sort((a, b) => Math.abs(pics.indexOf(a) - goal - .1) - Math.abs(pics.indexOf(b) - goal - .1))[0]);) await E.photo(n, file(n)); }
    await Promise.all([E.ready(), first]);
    if (held != null) { await Promise.all(pics.map(pic)); wake(); await frames(4); html.classList.add('is-set'); window.__about = { E, STOPS: [0, 1, 2, 3], seek(x, e = 1) { hold(x); enter = e; words(); E.draw(sky, film(), e); } }; return; }
    enterAt = performance.now(); wake(); html.classList.add('is-set');
    more = async () => { if (E.desk) await Promise.all(machine()); };
  } catch (e) { console.info(e.message); still(); }
})();

/* ── a scroll ─────────────────────────────────────────────────────── */
if (held == null && !reduce) {
  steps({ can: (dir) => !!E && html.classList.contains('is-act') && goal + dir >= 0 && goal + dir <= LAST, resting: () => !moving, step(dir) { const s = getSelection(); if (s && !s.isCollapsed && line.contains(s.anchorNode)) s.removeAllRanges(); goal = clamp(goal + dir, 0, LAST); if (DEBUG) DEBUG.asked(); wake(); }      // (what was selected falls with its sheet)
  });
  let later = 0; new ResizeObserver(() => { if (!E || !html.classList.contains('is-act')) return; clearTimeout(later); later = setTimeout(() => { if (!E || !E.lay()) return; words(); wake(); if (E.cut() !== (E.desk ? 'd' : 'm')) E.land().then(more).catch(() => {}); }, 60); }).observe(cinema);
  document.addEventListener('visibilitychange', () => { last = 0; wake(); });
}
window.__about = window.__about || { get E() { return E; }, STOPS: [0, 1, 2, 3], state: () => ({ T: P, sky, hung: hung.map((h) => h.f), goal, moving, enter, q }) };
