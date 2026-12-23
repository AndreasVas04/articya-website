/* ArtiCYa v2 — "What you gain", the film's fifth stop, and the way out of it into the last of its photographs.
 *
 * A scroll at Training Courses, and its postcard folds itself into a paper plane: the corners in, the edges in, the body
 * down and the wings out, in half a second. While it folds the page's dark green turns out to be a wood; the camera
 * climbs out of it into the day, over a lake in the north of Portugal (IMG_3004, parted into its near plants, its land and
 * its sky; nothing in it is changed). The title is there to be read after a little over half of it, and the plane, come round at
 * the left, draws a jute twine across under it with four of the organisation's own photographs pegged to it, each with what it
 * shows written on its border. All of that is a second and a half. Then, for whoever stays, the plane comes round to its place in
 * the sky and the photographs swing to rest, on their own clock; nobody waits for it. A scroll up plays it all back, down to
 * the postcard lying where it lay.
 *
 * What is real in it: the twine, the pegs, the hitch on the plane's keel and their shadows are renders of modelled
 * objects under the photograph's own light (design/rebuild/tools/gain). The sheets, the plane and the photographs alike,
 * bend, shade and let the light through here. How the line hangs and swings as it is towed is worked out as it goes, in
 * real seconds, whatever the film's playhead does. Once it hangs still nothing moves, and nothing is drawn.
 *
 * film.js loads this as soon as the hero stands, and uses it so:
 *   const G = gain({ section, send, twice, paint, calm, glopt, end, pace });
 *       send(gl, src, o)     a picture on its way to a card, in strips, off the page's thread: resolves to { t, w, h }
 *       twice(gl, small, full, o, put)   the same picture in two sizes, the small one put in its place first
 *       paint(i, photo, k)   a postcard painted from the page's own (0 Youth Exchanges, 1 Training Courses), k px to a css px
 *       calm()               a frame in which nothing moves, for a piece of work
 *   G.stage(win, laid)       its canvas and its programs, each drawn once; laid: when the postcards are in their places
 *   await G.load(win)        its pictures
 *   G.lay(win)               the window has changed;  G.papers(i): the sheet's face (0) or its back (1) has
 *   G.draw(x, clock, mx, my) the frame x seconds in; clock is real seconds, mx and my the pointer (-1..1). True while there is
 *                            more to come of its own accord
 *   await G.follow(make, el, end)   what comes after the line, made ready on the same canvas: `make` is start.js, `el` its
 *                            section. From then on x goes on past `end`, `end` of its own seconds more
 *   G.perch                  where the plane hangs in the last photograph: x y, its length, f heading, n top
 *   G.away(t, way, flies)    he has gone on from there to the next page, t seconds ago: the evening comes over the photograph, and the
 *                            plane, while it is drawn here (flies), is on its way (its keys, as contact.js gives them); G.stay() undoes it
 *   G.hide()                 back at the postcard
 *   G.undo()                 it could not be made: the section as it was
 * win: { W, H } the stage, foot (how much of it a phone's bars leave), desk, dpr, card [x, y, w, h], frame (the
 * photograph's place on the postcard, the same way).
 */

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const span = (x, a, b) => clamp((x - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (x) => x * x * (3 - 2 * x);
const s5 = (x) => x * x * x * (x * (6 * x - 15) + 10);
const eOut = (x, p) => 1 - (1 - x) ** p;
const RAD = Math.PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const m = Math.hypot(a[0], a[1], a[2]); return a.map((x) => x / m); };

/* ── what it is made of ───────────────────────────────────────────── */
// The photograph IMG_3004: its size, the first row of each of its planes' files and the last of the land's, the row the
// mountains' line is at, and the row of the heath the window's foot comes from.
const LAND = { W: 3024, H: 4032, near: 2140, far: 1790, farFoot: 3300, ridge: 1828, heath: 3080 };
const DARK = [15 / 255, 33 / 255, 27 / 255];              // the page's ground (--forest): the wood before the light
const PRINT = '#F3EFE5';                                  // the photographs' paper
// The four photographs: how wide each picture is to its height (one row on a desktop; two rows of two on a phone, both
// as wide as the window), where its crop sits, and how its sheet has set: bow (px the sides stand off the middle), bend
// (radians, top to foot), the lift of the two lower corners, the lean of the hand.
const SHOTS = [
  { name: 'skills', ar: [.87, .87], at: [.50, .34], bow: 15, bend: .13, cl: 3, cr: 20, r: -.7 },
  { name: 'friends', ar: [1.27, 1.27], at: [.46, .50], bow: -19, bend: .07, cl: 22, cr: 6, r: .6 },
  { name: 'learning', ar: [.87, .98], at: [.50, .16], bow: 13, bend: .16, cl: 6, cr: 15, r: -.4 },
  { name: 'travel', ar: [1.27, 1.16], at: [.42, .78], bow: -20, bend: .10, cl: 5, cr: 24, r: .7 },
];
const PEGS = [[-2.1, 1.4], [1.2, -1.8], [-1.5, 2.2], [2.0, -1.1]];   // how each peg has gone on, degrees
const PERSP = 2000;                                       // the eye, css px from the page
const PEG = .85;                                          // the pegs' size

/* ── when, in seconds of the film (one takes `pace` of ours) ───────── */
// a: the corners in. b: the edges in. g: the body down and the wings out. h: on a phone first the postcard's head goes,
// behind. fly: the plane's way. rise: the camera out of the wood. lit: the day down the wood. words: the title. tie: the twine's
// end has reached the plane's keel. The film's playhead goes to `end`; what is after it runs on its own clock, to REST.
const TIMES = {
  desk: { a: [0, .15], b: [.11, .26], g: [.19, .36], h: [0, .15], fly: .19, rise: [.05, .84], lit: [.06, .70], words: .38, tie: [.42, .50] },
  mob: { a: [.05, .18], b: [.14, .28], g: [.21, .37], h: [0, .14], fly: .21, rise: [.05, .84], lit: [.06, .70], words: .38, tie: [.42, .50] },
};
const REST = 1.5, ON = 10, OFF = 30;                      // (on the way into the last photograph the plane's time is ON and so many seconds, and OFF once it has left it)

/* ── the shaders ──────────────────────────────────────────────────── */
// The light of the photograph (18:33 on 26 July): a warm sun at the left, a third of the way up and a little on our side,
// the blue of the sky over, green and brown under. A sheet that faces us gets 1.0 of it. x right, y down, z to us.
const SUN = [-.70, -.47, .54];
const SUN2 = [.34, -.92, -.20];                           // the road's (start.js): high, on the right, a little ahead of us
const LIGHT = `
const vec3 SUN = vec3(${SUN.join(', ')}), SUNC = vec3(1.59, 1.439, 1.185);
vec3 amb(vec3 N) { return mix(vec3(.074, .083, .037), vec3(.386, .552, .856), .5 - .5 * N.y); }
vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toScreen(vec3 c) { c = mix(c, .78 + .22 * tanh((c - .78) / .22), step(.78, c)); return pow(max(c, 0.), vec3(1. / 2.2)); }
`;
// a rectangle r of the window, css px; uv from its top left
const VS_RECT = `layout(location = 0) in vec2 p; uniform vec4 r; uniform vec2 win; out vec2 uv, s;
void main() { s = mix(r.xy, r.zw, p); uv = p; gl_Position = vec4((s / win * 2. - 1.) * vec2(1, -1), 0, 1); }`;
const FS_FLAT = `uniform vec4 c; out vec4 o; void main() { o = c; }`;

// the land: the photograph
const FS_FAR = `in vec2 uv; uniform sampler2D t; out vec4 o; void main() { o = texture(t, uv, -.5); }`;

// The near plants. Before the camera is out of the wood they are its dark, the first light on their tops; then the day
// comes down them.
const FS_NEAR = `in vec2 uv, s; uniform sampler2D t; uniform vec3 dark; uniform float lit, foot, zone, dusk; out vec4 o;
void main() {
  vec4 c = texture(t, uv, -.5);
  float l = smoothstep(0., 1., lit * 1.9 - uv.y * .9) * (1. - zone * smoothstep(foot - 330., foot - 8., s.y));
  if (lit > .999 && zone < .001) l = 1.;
  vec3 d = mix(dark * c.a, dark * c.a * .45 + c.rgb * .34, dusk * (1. - smoothstep(.30, .62, uv.y)));
  o = vec4(mix(d, c.rgb, l), c.a);
}`;

// The sheet that is folded. Lying on the page it is the postcard as the page shows it (1.0 of its own colours); from the
// first fold it has a light, and out of the wood the light of the day.
const VS_PAPER = `layout(location = 0) in vec3 P; layout(location = 1) in vec3 N; layout(location = 2) in vec2 U; layout(location = 3) in vec2 Q;
uniform mat4 M, V, S; uniform vec3 eye; uniform float nose; out vec3 n, e, wp; out vec2 uv, fq; out vec4 sp; out float ax;
void main() { vec4 w = M * vec4(P, 1); n = mat3(M) * N; uv = U; fq = Q; sp = S * w; wp = w.xyz; e = eye - w.xyz; ax = nose - P.x; gl_Position = V * w; }`;
const FS_PAPER = `in vec3 n, e, wp; in vec2 uv, fq; in vec4 sp; in float ax;
uniform sampler2D A, B, relief, layers; uniform sampler2DShadow Z;
uniform vec3 l; uniform vec2 size, strip; uniform float texel, day, sh, wide, ga, clean, fA, fB, body, side_, len, head; out vec4 o;
${LIGHT}
void main() {
  vec3 N = normalize(n); bool front = dot(N, e) > 0.; if (!front) N = -N;
  // the sheet's own outline, its corners rounded by 6 px
  vec2 q = (uv - .5) * size, h = abs(q) - (size * .5 - 6.);
  float d = length(max(h, 0.)) + min(max(h.x, h.y), 0.) - 6., al = 1. - smoothstep(-.6, .6, d);
  if (al < .02) discard;
  // Training Courses on one side, Youth Exchanges on the other. Writing seen at a glance is softer.
  float gz = mix(0., mix(2.2, -.4 * day, smoothstep(.10, .42, abs(dot(N, normalize(e))))), ga);
  vec4 c = front ? texture(A, uv, gz) : texture(B, wide > .5 ? vec2(1. - uv.x, uv.y) : vec2(uv.x, 1. - uv.y), gz);
  // what the flaps do not reach of the photograph goes as they shut over it
  if (front && fq.y > .5) { float a = wide > .5 ? uv.x * size.x : uv.y * size.y; c.rgb = mix(c.rgb, vec3(.949, .933, .894), clean * step(strip.x, a) * step(a, strip.y)); }
  float s = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(Z, vec3(sp.xy * .5 + .5 + vec2(i, j) * texel * 2., sp.z * .5 + .5 - .0022));
  s /= 9.;
  // where this lies in the sheet: px back from the nose and out from its middle, and which way those run in the world
  vec2 m = wide > .5 ? vec2(uv.x * size.x, (.5 - uv.y) * size.y) : vec2(uv.y * size.y - head, (uv.x - .5) * size.x);
  vec3 dx = dFdx(wp), dy = dFdy(wp), r1 = cross(dy, N), r2 = cross(N, dx);
  vec2 ux = dFdx(m), uy = dFdy(m);
  vec3 T = r1 * ux.x + r2 * uy.x, Bt = r1 * ux.y + r2 * uy.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-12)); T *= inv; Bt *= inv;
  float px = max(length(ux), length(uy)), u = m.x, v = abs(m.y), side = sign(m.y), used = max(day, fA);
  // its folds: rounded over, the ink broken along them
  float g1 = v, g2 = (u - v) * .70711, g3 = v * .92388 - u * .38268, g4 = (fq.x - 1.) * body, w = max(2.2, px * 1.1), w2 = w * w;
  float e1 = exp(-g1 * g1 / w2) * ga, e2 = exp(-g2 * g2 / w2) * fA, e3 = exp(-g3 * g3 / w2) * fB, e4 = exp(-g4 * g4 / w2) * ga;
  c.rgb = mix(c.rgb, vec3(.965, .95, .915), .45 * max(max(e1, e2), max(e3, e4)));
  s = mix(s, .6, .92 * max(e2, e3));
  // a sheet that has been handled
  vec3 rl = texture(relief, m / 760. + .13).rgb, rf = texture(relief, m / 210.).rgb;
  vec2 sl = ((rl.rg - .5) * .80 + (rf.rg - .5) * .055) * used;
  sl += vec2(-.3827, .9239 * side) * sign(g3) * e3 * .34 + vec2(.7071, -.7071 * side) * sign(g2) * e2 * .22;
  N = normalize(N + (T * sl.x + Bt * sl.y)); c.rgb *= mix(1., .975 + .05 * rl.b, used);
  float nl = dot(N, l), lam = max(nl, 0.), s0 = mix(1., s, sh * smoothstep(.02, .18, nl));
  // down in the fold between the wings: how much of the sky is seen from there, and what its white walls hand each other
  bool ins = (fq.y > .5) == front;
  float deep = max(0., 1. - fq.x), op = 2. * cos(ga * (88.6 - 9.4 * pow(clamp(ax / len, 0., 1.), 1.25)) * .0174533);
  float vis = op / sqrt(op * op + deep * deep); vis = vis / (1. - .78 * (1. - vis)); vis = ins ? mix(1., vis, ga) : 1.;
  float f0 = mix(max(l.z, 0.), 1., ga), thru = max(-nl, 0.) * .30, am = mix(.55, .42, ga), k = am * vis + (1. - am) * (lam * s0 + thru * vis) / f0;
  if (ins) k *= 1. - .07 * ga * exp(-abs(fq.x - 1.) * 16.);
  k = min(k, 1.03) * mix(1., .985, ga);
  vec3 col = c.rgb * k;
  if (day > 0.) {
    // out in the day: the sun, the sky, and what comes through the paper by how many sheets lie there
    float occ = ins ? vis * (1. - .10 * ga * exp(-abs(fq.x - 1.) * 12.)) : .86;
    float ly = max(1., texture(layers, vec2(ax / len, fq.x * body / side_)).r * 255. / 40.);
    float np = .5 * (nl + sqrt(nl * nl + .012)), nm = np - nl;
    vec3 E = SUNC * np * mix(1., s, smoothstep(.0, .12, nl)) + amb(N) * occ + SUNC * vec3(1., .92, .76) * nm * pow(.44, ly) * 1.15 * mix(1., vis, .6);
    float fr = pow(1. - max(dot(N, normalize(e)), 0.), 4.);
    vec3 L = toLin(c.rgb) * E / 1.095 * .585 + vec3(.5, .66, .95) * fr * .10;
    L *= 1. + .10 * smoothstep(-2. * px, -.4 * px, d);
    col = mix(col, toScreen(L), day);
  }
  o = vec4(col * al, al);
}`;
const VS_BARE = `layout(location = 0) in vec3 P; uniform mat4 M, V; void main() { gl_Position = V * M * vec4(P, 1); }`;
const FS_NONE = `void main() {}`;
const FS_ONE = `out vec4 o; void main() { o = vec4(1); }`;
const FS_BLUR = `in vec2 uv; uniform sampler2D t; uniform vec2 d; out vec4 o;
void main() { vec2 q = vec2(uv.x, 1. - uv.y); float s = 0., w = 0.; for (int i = -12; i <= 12; i++) { float g = exp(-float(i * i) / 72.); s += g * texture(t, q + d * float(i)).r; w += g; } o = vec4(s / w); }`;
const FS_CAST = `in vec2 uv; uniform sampler2D t; uniform float a; out vec4 o; void main() { o = vec4(0, 0, 0, a * texture(t, vec2(uv.x, 1. - uv.y)).r); }`;
// a layer drawn off the window laid on it: as it is (n 1), or smeared along d. f: the part of the texture it was drawn in.
const FS_LAYER = `in vec2 uv; uniform sampler2D t; uniform vec2 d, f; uniform vec3 tint; uniform float n; out vec4 o;
void main() {
  vec4 s = vec4(0); vec2 q = vec2(uv.x, 1. - uv.y) * f;
  for (int i = 0; i < 28; i++) { if (float(i) >= n) break; vec2 k = q + d * ((float(i) + .5) / n - .5), a = step(vec2(0), k) * step(k, f); s += textureLod(t, k, 0.) * a.x * a.y; }
  o = s / n; o.rgb *= tint;
}`;

// A photograph on the line: a sheet S px across and down (S.z: how far over the twine its top edge stands) turned about
// the twine by Bd.x, bent by Bd.y, twisted by Bd.z, bowed by Bd.w, its lower corners lifted by C.xy, its foot fluttering
// (C.zw). It is brought back to its own middle in the perspective, or the outer ones would seem to blow the other way.
const VS_PRINT = `layout(location = 0) in vec2 p; uniform mat4 V; uniform vec3 O, Ex, Ey; uniform vec4 S, Bd, C; out vec2 uv; out vec3 n, w;
vec3 sheet(vec2 q) {
  float s = q.x * 2. - 1., x = (q.x - .5) * S.x, y = q.y * S.y - S.z, yy = max(y, 0.), t = yy / (S.y - S.z), th = Bd.x + Bd.z * s * t, k = Bd.y / S.y;
  vec2 d = abs(Bd.y) < .004 ? vec2(cos(th), sin(th)) * yy : vec2(sin(th + k * yy) - sin(th), cos(th) - cos(th + k * yy)) / k;
  if (y < 0.) d = vec2(cos(Bd.x), sin(Bd.x)) * y;
  float a = max(0., (.5 - .5 * s + q.y - 1.36) / .64), b = max(0., (.5 + .5 * s + q.y - 1.36) / .64);
  float z = d.y + Bd.w * (s * s - .36) * smoothstep(0., .5, t) + C.x * a * a + C.y * b * b + C.z * sin(C.w + s * 2.6 - t * 3.4) * t * (.45 + .55 * (1. - q.x));
  vec3 r = O + Ex * x + Ey * d.x + vec3(0, 0, z); r.xy -= O.xy * (z / ${PERSP}.) * .8; return r;
}
void main() { uv = p; const float h = .012; w = sheet(p); n = cross(sheet(p + vec2(h, 0)) - sheet(p - vec2(h, 0)), sheet(p + vec2(0, h)) - sheet(p - vec2(0, h))); gl_Position = V * vec4(w, 1); }`;
// Pg: where its two pegs are along the top, and their size. Pic: the picture on the paper. Tw: how steeply the twine
// leaves the pegs at the left and the right, and how far it hangs between them: its shadow lies under it.
const FS_PRINT = `in vec2 uv; in vec3 n, w; uniform sampler2D t, shade, relief; uniform vec4 S, Pg, Pic; uniform vec3 eye, Tw; uniform vec2 off; uniform float hollow; out vec4 o;
${LIGHT}
vec3 peg(vec2 m) { m /= Pg.w; vec2 q = vec2((m.x + 9.) / 30., (m.y + 4.8) / 26.); if (q.x <= 0. || q.x >= 1. || q.y <= 0. || q.y >= 1.) return vec3(1); return textureLod(shade, vec2(q.x * .9355 + .001, q.y), 0.).rgb; }
void main() {
  vec2 p = uv * S.xy, q = p - S.xy * .5, h = abs(q) - (S.xy * .5 - 1.6);
  if (hollow > .5 && p.x > Pic.x + 2. && p.y > Pic.y + 2. && p.x < Pic.z - 2. && p.y < Pic.w - 2.) discard;
  float d = length(max(h, 0.)) + min(max(h.x, h.y), 0.) - 1.6, aa = .75 * fwidth(d), al = 1. - smoothstep(-aa, aa * .2, d);
  vec4 c0 = texture(t, uv, -.6), r = texture(relief, p / S.w / 64. + off);
  if (al < .01) discard;
  vec3 N = normalize(n), E = normalize(eye - w); bool back = dot(N, E) < 0.; if (back) N = -N;
  vec2 mm = (p - vec2(0, S.z)) / S.w;
  bool pic = p.x > Pic.x && p.y > Pic.y && p.x < Pic.z && p.y < Pic.w;
  vec3 M = normalize(vec3(N.xy * 1.6, N.z) + vec3((r.rg - .5) * (pic ? .05 : .13), 0.));
  vec3 c = back ? vec3(.055, .056, .058) : toLin(c0.rgb) * (pic ? 1. : .955 + .09 * r.b), v = vec3(1);
  if (!back) {
    v = min(peg((p - vec2(Pg.x, S.z)) / S.w), peg((p - vec2(Pg.y, S.z)) / S.w));
    float tu = (p.x - Pg.x) / (Pg.y - Pg.x), ty = p.x < Pg.x ? (Pg.x - p.x) * Tw.x : p.x > Pg.y ? (p.x - Pg.y) * Tw.y : Tw.z * 4. * tu * (1. - tu);
    v = min(v, textureLod(shade, vec2(.972, clamp((mm.y - ty / S.w + 4.8) / 26., .0, 1.)), 0.).rgb);
  }
  float nl = max(dot(M, SUN), 0.), lu = dot((SUNC * nl + amb(M)) / 1.095, vec3(.21, .72, .07)), kl = 1. + .095 * tanh((lu - 1.) / .20);
  vec3 e = vec3(pic && !back ? mix(1., kl, .55) : kl) * v;
  // the picture has a gloss: the sky in it when the sheet leans back, the hill when it leans forward
  vec3 R = reflect(-E, N); float f = .04 + .96 * pow(1. - max(dot(N, E), 0.), 5.);
  vec3 env = mix(vec3(.05, .06, .03), mix(vec3(.62, .78, .95), vec3(.25, .45, .90), clamp(-R.y * 1.4, 0., 1.)), smoothstep(-.10, .16, -R.y));
  vec3 L = c * e * .87 + env * f * (pic && !back ? .42 : .10);
  // its edge: the side towards the sun catches it, the other is the paper's own thickness in shade
  vec2 g = vec2(h.x > h.y ? sign(q.x) : 0., h.x > h.y ? 0. : sign(q.y)); L *= 1. + smoothstep(-1.5, -.35, d) * (dot(g, normalize(SUN.xy)) > 0. ? .10 : -.26);
  o = vec4(toScreen(L) * al, al);
}`;
// the twine, the pegs, the hitch: pictures on strips and squares
const VS_PIECE = `layout(location = 0) in vec3 P; layout(location = 1) in vec3 U; uniform mat4 V; out vec3 uv; void main() { uv = U; gl_Position = V * vec4(P, 1); }`;
const FS_PIECE = `in vec3 uv; uniform sampler2D t; uniform float bias, al; out vec4 o; void main() { vec4 c = texture(t, uv.xy, bias); o = vec4(c.rgb * uv.z, c.a) * al; }`;

/* ── turning about ────────────────────────────────────────────────── */
// a plane heading f, its top towards n
const frame = (f, n) => { f = unit(f); const d = dot(f, n); n = unit(n.map((x, i) => x - d * f[i])); return [f, cross(n, f), n]; };
function quat([a, b, c]) {
  const tr = a[0] + b[1] + c[2];
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(b[2] - c[1]) / s, (c[0] - a[2]) / s, (a[1] - b[0]) / s, s / 4]; }
  if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; return [s / 4, (b[0] + a[1]) / s, (c[0] + a[2]) / s, (b[2] - c[1]) / s]; }
  if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; return [(b[0] + a[1]) / s, s / 4, (c[1] + b[2]) / s, (c[0] - a[2]) / s]; }
  const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; return [(c[0] + a[2]) / s, (c[1] + b[2]) / s, s / 4, (a[1] - b[0]) / s];
}
const about = (v, a) => { const s = Math.sin(a / 2); return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; };
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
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

// the near plants' highest leaf in each of 504 columns, in thousandths of their picture's height (design/rebuild/tools/film/pack.py)
const TOPS = '1515150z0z0z121f181c1f1y1y1y2n394l4c454545484r4r4r4y5e5a5a5e4o4o4o4l5757575q5k5n5n5n5n5n5u5n5n666369757b7b8k8e8a8a848h8a9w8t8q8484847i6s6p6p6m6m6z6s6m6j6d60605x5x635q5e5e5a514y5e5e5e606669636s6z6s6d6g6d6d6s848a849p9g9g9j9j9g9g9g9g9p9m9g9g9zar9s9w8t8q8a8a8a848487817y7y7v7y7v7v848e8e8a848181817y817y7y8a8e8ha8a2a29p9m9m9j9g9d9g9m9s9p9m9j9j9j9jabafaba5a2afayararard8d2cvcsd2d8cvcscscvcjcjc9c6cccccpcpcsd2czcpcpcjcmcjcgcscpcmcjcmcvcvcvcvdlczc9c6c6c3cpbtbqbtbtbkbkbtalalalalaobnbkbkbkbkcpcsczd2d5didydydodldldfdodbd5czd2d8d8dldre4e7e7e7eaede7e4e4e4eaeadydydydydye1dydye1dydududydudodrdrdldldidididfdfdbd8d5d5cvcscscpcpb4b4b1b1b1b1b1aoaiaiafaialb4b7b7bababebebebkc6c9cmcmd8dbd8d5d8dfdidldldldididididididfdldidfdfdidididldodidldldldodododododldldldodododrdududrdrdododldldldidfdidldodldodododrdrdrdrdrdrdrdodododldfdbdbdbdldld8d5d5d2czcvcvczczczczczcjc9c6c6c9cgcmcmcvcvd2d2d2czczd2d5d5d8d8d8czd2d2d5d2cvcscpcpcvcpcpcscscscvcvczczczdfdidldldidfdfdfdfdi8n8h8h8a8a7b787875757b7b78787y8475727575544y4l4l4l4i4i4i4i4i4i';

export default function gain({ section, send, twice, paint, calm, glopt, end, pace }) {
  const title = section.querySelector('.gain__title');
  const items = SHOTS.map((s) => section.querySelector(`[data-shot="${s.name}"]`));
  const END = end;
  let ready = false, on = false, win = null, key = '';

  /* ── the page's own pieces ─────────────────────────────────────── */
  // the sky is the page's, behind the title; the land, the plane and the line are the canvas's, in front of it
  // (in a box of its own that is what moves: a picture that grows is painted anew by Chrome at every size of it, a box with one in it is not)
  const sky = document.createElement('img'), pane = document.createElement('div');
  Object.assign(sky, { alt: '', decoding: 'async', draggable: false }); pane.className = 'gain__sky'; pane.append(sky);
  const canvas = document.createElement('canvas');
  canvas.className = 'gain__canvas'; canvas.setAttribute('aria-hidden', 'true');
  const words = [];

  /* ── the card ──────────────────────────────────────────────────── */
  let gl = null, pr = {}, tx = {}, vao = {}, buf = {}, fbo = {};
  const link = (vs, fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n' + src);
      gl.compileShader(s); gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);
    return { p, sh, u: {} };
  };
  // asked only once it has had time to be built: asking sooner waits for it
  function settle(q) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(`gain: ${q.sh.map((s) => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(q.p)}`);
    for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(q.p, i).name; q.u[n] = gl.getUniformLocation(q.p, n); }
    q.sh.forEach((s) => gl.deleteShader(s));
  }
  function texture(img, repeat = false, was = null) {
    const t = was || gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);   // a bitmap comes with it done
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  function plain(format, w, h) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    return t;
  }
  // Something drawn off the window first: `many` for a shape whose edges need several samples to a pixel (the plane, with
  // its depth), which then settle into the texture; else straight into it.
  function layer(w, h, many) {
    const L = { w, h, t: plain(gl.RGBA8, w, h), r: gl.createFramebuffer(), f: null, rb: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, L.r);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, L.t, 0);
    if (many) {
      const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      L.f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, L.f);
      for (const [format, at] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
        const b = gl.createRenderbuffer(); L.rb.push(b);
        gl.bindRenderbuffer(gl.RENDERBUFFER, b);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, format, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return L;
  }
  function drop(L) { if (!L) return; gl.deleteTexture(L.t); gl.deleteFramebuffer(L.r); if (L.f) gl.deleteFramebuffer(L.f); L.rb.forEach((b) => gl.deleteRenderbuffer(b)); }

  const SM = 1024, GN = 26;                               // the light's view of the plane, texels a side; a photograph's grid
  function context() {
    gl = canvas.getContext('webgl2', glopt);
    if (!gl) throw new Error('gain: no WebGL 2');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
    // a page come back to is drawn again, still or not
    document.addEventListener('visibilitychange', () => { shown = null; });
    window.addEventListener('pageshow', () => { shown = null; });
    pr = {
      flat: link(VS_RECT, FS_FLAT), far: link(VS_RECT, FS_FAR), near: link(VS_RECT, FS_NEAR), paper: link(VS_PAPER, FS_PAPER), depth: link(VS_BARE, FS_NONE),
      shape: link(VS_BARE, FS_ONE), blur: link(VS_RECT, FS_BLUR), cast: link(VS_RECT, FS_CAST), layer: link(VS_RECT, FS_LAYER), print: link(VS_PRINT, FS_PRINT), piece: link(VS_PIECE, FS_PIECE),
    };
    const attribs = (list, stride) => list.forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); });
    const make = (name, list, stride, data) => { vao[name] = gl.createVertexArray(); buf[name] = gl.createBuffer(); gl.bindVertexArray(vao[name]); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); attribs(list, stride); };
    make('rect', [[0, 2, 0]], 0, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    make('sheet', [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 2, 32]], 40);
    make('piece', [[0, 3, 0], [1, 3, 12]], 24);
    const g = [], ix = [];
    for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) g.push(i / GN, j / GN);
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const a = j * (GN + 1) + i; ix.push(a, a + 1, a + GN + 1, a + 1, a + GN + 2, a + GN + 1); }
    make('print', [[0, 2, 0]], 0, new Float32Array(g));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    // the light's view: how far from it the plane's nearest paper is
    const z = plain(gl.DEPTH_COMPONENT24, SM, SM);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    fbo.sun = { t: z, f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.sun.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ── where everything is, in this window ───────────────────────── */
  let W = 0, H = 0, foot = 0, desk = false, sx = 1, sy = 1, C = null, F = null, T = null, V = null, EYE = null, VIEW = null, IN = null;
  let L = null, LOW = 0, restY = 0, titleAt = [0, 0], skyAt = [0, 0], tops = null, G0 = 0, PHOTO = 0, B = 0, CAP = 0, MM = 1, OVER = 0, NEAR0 = 0, wash = 0;
  let CL = 0, SH = 0, U0 = 0, SL = 0, BODY = 0, pieces = [], sheet = null, count = 0, box = [0, 0, 0, 0];
  let K1 = [], K2 = [], K3 = [], K4 = [], ropes = [], prints = [], XL = 0, tIn = 0, tOut = 0, GR = 1, strip = [0, 0];

  // clip space from css px about the window's middle, seen from `e`: from PERSP away one to one at z = 0
  function viewFrom(e, near) {
    const far = 40000, k = (far + near) / (far - near);
    return [2 * PERSP / W, 0, 0, 0, 0, -2 * PERSP / H, 0, 0, 0, 0, -k, -1, -2 * PERSP / W * e[0], 2 * PERSP / H * e[1], e[2] * k - 2 * far * near / (far - near), e[2]];
  }
  function place() {
    W = win.W; H = win.H; foot = win.foot; desk = win.desk; C = win.card; F = win.frame; T = desk ? TIMES.desk : TIMES.mob;
    V = VIEW = viewFrom(EYE = [0, 0, PERSP], 200);
    const titleFoot = title.offsetTop + title.offsetHeight; titleAt = [title.offsetLeft, title.offsetTop];

    // the land: on a desktop as wide as the window; on a phone as tall as it, its lake under the photographs
    if (desk) { const k = W / LAND.W; L = { k, x: 0, y: .548 * H - 1985 * k, near: 400 * k }; }
    else { const k = Math.max(H * 1.085 / LAND.H, W * 1.3 / LAND.W); L = { k, x: -(LAND.W * k - W) * .55, y: H * 1.125 + 60 - LAND.H * k, near: 0 }; }

    // the sheet, half of it (the other half is its mirror): u back from the nose, v out from the middle. On a phone the
    // photograph runs further back than the flaps reach, and a scrap of it would be left on the plane: there the head of
    // the postcard, U0 px of it, is first folded away behind, and the nose is that much further down.
    CL = desk ? C[2] : C[3]; SH = (desk ? C[3] : C[2]) / 2; U0 = desk ? 0 : Math.max(0, F[1] + F[3] + 3.5 - SH * Math.SQRT2); SL = CL - U0; BODY = SH * .25;
    strip = [SH * 1.3, (desk ? F[0] + F[2] : F[1] + F[3]) + 1];
    cut();

    // the photographs: a print's picture is 108 mm high, and everything on the line is in that scale
    G0 = desk ? parseFloat(getComputedStyle(section).paddingLeft) + 4 : Math.max(17, W * .043);
    const rows = desk ? [[0, 1, 2, 3]] : [[0, 1], [2, 3]], ar = (i) => SHOTS[i].ar[desk ? 0 : 1], gap = desk ? W * .030 : 14;
    PHOTO = desk ? Math.min((W - 2 * G0 - 3 * gap) / (ar(0) + ar(1) + ar(2) + ar(3) + 8 * .044), foot * (H > 480 ? .305 : .345))
      : Math.min((W - 2 * G0 - gap) / (ar(0) + ar(1) + 4 * .05), foot * (W >= 600 ? .236 : .232));
    B = Math.round(PHOTO * (desk ? .044 : .05)); CAP = Math.round(PHOTO * (desk ? .225 : .235)); MM = PHOTO / 108; OVER = 2.7 * MM;
    ropes = rows.map((row, r) => {
      const w = row.map((i) => Math.round(PHOTO * ar(i)) + 2 * B), space = (W - 2 * G0 - w.reduce((a, b) => a + b, 0)) / (row.length - 1), h = PHOTO + B + CAP;
      const y0 = desk ? titleFoot + foot * .078 : titleFoot + foot * .054 + r * (h + foot * .060);
      let x = G0;
      const at = row.map((i, j) => { const X = x + w[j] / 2; x += w[j] + space; return { ...SHOTS[i], i, r, X, w: w[j], h, a: .33 * w[j], m: w[j] * h / (PHOTO * PHOTO) }; });
      return { y0, y1: y0 - (desk ? foot * .008 : foot * .006 * (r ? -1 : 1)), sag: desk ? foot * .022 : foot * .010, at };
    });
    prints = ropes.flatMap((r) => r.at).sort((a, b) => a.i - b.i);
    prints.forEach((o) => {
      o.el = items[o.i]; o.p = o.el.querySelector('p');
      Object.assign(o.el.style, { width: o.w + 'px', height: o.h + 'px', marginBottom: -o.h + 'px' });   // one over another, each still a line of its own to who copies them all
      Object.assign(o.p.style, { height: CAP + 'px', fontSize: '100px' });
    });
    // one size of the hand for the four: the largest that fits the narrowest
    const wide = (o) => { const r = document.createRange(); r.selectNodeContents(o.p); return r.getBoundingClientRect().width; };
    const size = Math.min(PHOTO * (desk ? .150 : .165), ...prints.map((o) => (o.w - 3.7 * B) / wide(o) * 100));
    prints.forEach((o) => { o.p.style.fontSize = size.toFixed(2) + 'px'; o.tw = wide(o); });

    way(titleFoot);
    line();

    // The pines may touch a photograph's foot, never its words (on a phone not even its foot: there they would be specks
    // on the paper): how much lower the land has to lie in this window.
    const rest = hanging(), wS = LAND.W * L.k * 1.012, x0 = L.x - LAND.W * L.k * .006, y0 = L.y - L.near + LAND.near * L.k, hS = (LAND.H - LAND.near) * L.k, n = tops.length;
    LOW = 0;
    for (const s of rest) {
      const { o } = s;
      if (o.i === 3) restY = s.y;
      if (desk && o.i === 0) continue;                    // the first hangs in front of the pines at the left
      const tw = desk ? o.tw / 2 + 10 : o.w / 2 + 6, low = desk ? seen(s, .5, 1 - CAP * .24 / o.h)[1] + 8 : seen(s, .5, 1)[1] + 3;
      for (let i = Math.max(0, Math.floor((o.X - tw - x0) / wS * n)); i <= Math.min(n - 1, Math.ceil((o.X + tw - x0) / wS * n)); i++) LOW = Math.max(LOW, low - (y0 + tops[i] * hS));
    }
    NEAR0 = desk ? (prints[0].X + prints[0].w / 2 + prints[1].X - prints[1].w / 2) / 2 : 0;

    // The sky larger than the land: on a desktop set by its deeper blue (one to one, the title lay on its palest corner,
    // white 2.4:1); on a phone as large as it takes for its own horizon to lie at the mountains' line.
    const ridge = L.y + LOW + LAND.ridge * L.k, ks = desk ? 1.28 : Math.max(1.32, (ridge + 2) / (1760 * L.k));
    skyAt = desk ? [-(LAND.W * (1 - 1 / ks) - 6) * L.k * ks, ridge - 1515 * L.k * ks] : [20 - 740 * L.k * ks, -2];
    sky.style.width = LAND.W * L.k * ks + 'px';
    wash = 60 + H * .125;
  }

  // the canvas and what is drawn off it: again whenever its size in pixels changes
  let room = null;                                        // the most the plane takes of this window: early on, and later
  function size() {
    const cw = Math.max(1, Math.round(W * win.dpr * tiny)), ch = Math.max(1, Math.round(H * win.dpr * tiny));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    sx = cw / W; sy = ch / H;
    ['plane', 'small', 'line'].forEach((n) => { drop(fbo[n]); fbo[n] = null; });
    // the plane's two: one that holds it as it folds and lifts, a small one for the rest of its way
    const most = (...ways) => { let w = 0, h = 0; for (const [x0, x1] of ways) for (let x = x0; x <= x1; x += .025) { fly(x, 0, 0, true); w = Math.max(w, Math.min(box[2], W) - Math.max(box[0], 0)); h = Math.max(h, Math.min(box[3], H) - Math.max(box[1], 0)); } return [w, h]; };
    if (!room) room = [most([0, .42], [ON + K3[0].t, ON + mix(K3[0].t, K3[K3.length - 1].t, .4)]), most([.42, REST], [ON, ON + K3[0].t], [ON + mix(K3[0].t, K3[K3.length - 1].t, .4), ON + K3[K3.length - 1].t])];
    const [big, small] = room, pad = 2 * reach() + 6;
    fbo.plane = layer(Math.min(cw + 64, Math.ceil((big[0] * 1.04 + pad) * sx)), Math.min(ch + 64, Math.ceil((big[1] * 1.04 + pad) * sy)), true);
    fbo.small = layer(Math.ceil((small[0] * 1.06 + pad + 40 * MM) * sx), Math.ceil((small[1] * 1.06 + pad + 40 * MM) * sy), true);
    const q = Math.min(1, 1.5 / win.dpr); fbo.line = layer(Math.ceil(cw * q), Math.ceil(ch * q), false);
    const bw = Math.round(W / 4), bh = Math.round(H / 4);
    if (!fbo.soft || fbo.soft[0].w !== bw || fbo.soft[0].h !== bh) {
      (fbo.soft || []).forEach((s) => { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); });
      fbo.soft = [0, 1, 2, 3].map(() => { const t = plain(gl.R8, bw, bh), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: bw, h: bh }; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }

  /* ── the sheet ─────────────────────────────────────────────────── */
  // Each piece of it: its corner of the sheet, the folds it goes through (f: 0 none, 1 the edge, 2 the corner and then the
  // edge, 3 the corner alone, 4 the head) and where the body's crease crosses it. Cut into small triangles, so the wings
  // can bend; corners are shared inside a piece, so it is lit as one smooth surface.
  function cut() {
    const lap = .9, t = Math.tan(Math.PI / 8), R = Math.SQRT1_2, all = [[0, 0], [SL, 0], [SL, SH], [0, SH]];
    const M0 = clip(all, t, -1, -lap), S0 = clip(clip(all, -t, 1, 0), 1, -1, -lap), C0 = clip(all, -1, 1, 0), C1 = clip(C0, 1, -t, 0), C2 = clip(C0, -1, t, -lap * .5);
    pieces = U0 ? [{ poly: [[-U0, 0], [lap, 0], [lap, SH], [-U0, SH]], f: 4, wing: false }] : [];
    for (const [poly, f, cr] of [[M0, 0, [0, 1]], [S0, 1, [R, -R]], [C1, 2, [-R, R]], [C2, 3, [1, 0]]]) {
      const inner = clip(poly, -cr[0], -cr[1], -BODY), outer = clip(poly, cr[0], cr[1], BODY);
      if (inner.length > 2) pieces.push({ poly: inner, f, wing: false });
      if (outer.length > 2) pieces.push({ poly: outer, f, wing: true });
    }
    let n = 0;
    for (const pc of pieces) {
      const seenAt = new Map(), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      pc.v = []; pc.tri = [];
      const at = (p) => { const k = p[0].toFixed(3) + ' ' + p[1].toFixed(3); if (!seenAt.has(k)) { seenAt.set(k, pc.v.length); pc.v.push(p); } return seenAt.get(k); };
      for (let i = 1; i < pc.poly.length - 1; i++) {
        let ts = [[pc.poly[0], pc.poly[i], pc.poly[i + 1]]];
        for (let k = 0; k < (desk ? 3 : 2); k++) ts = ts.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
        for (const q of ts) pc.tri.push(q.map(at));
      }
      pc.ends = pc.poly.map(at);
      const [a, b, c] = pc.tri[0].map((i) => pc.v[i]);
      pc.sign = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1;
      pc.at = new Float64Array(pc.v.length * 4); pc.n = new Float64Array(pc.v.length * 3); pc.tri = new Uint16Array(pc.tri.flat());
      n += pc.tri.length / 3;
    }
    sheet = new Float32Array(n * 3 * 2 * 10); hull = new Float32Array(pieces.reduce((a, pc) => a + pc.v.length, 0) * 6); made = '';
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.sheet);
    gl.bufferData(gl.ARRAY_BUFFER, sheet.byteLength, gl.DYNAMIC_DRAW);
    // how many sheets lie over each other where: what the light comes through
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = 512; cv.height = 256; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(40, 40, 40)';
    for (const [poly, f] of [[M0, 0], [S0, 1], [C1, 2], [C2, 3]]) {
      g.beginPath();
      poly.forEach(([u, v]) => { const [x, y] = f === 0 ? [u, v] : f === 1 ? [(u + v) * R, (u - v) * R] : f === 2 ? [(u + v) * R, (v - u) * R] : [v, u]; g.lineTo(x / SL * 512, y / SH * 256); });
      g.closePath(); g.fill();
    }
    tx.layers = texture(cv, false, tx.layers);
  }

  // The sheet folded: al the corners, be the edges, ga the body and the wings (0..1), its wings bent by flex and raised by
  // dih, the head turned by hd; its corners, and where it is in the window as M places it (box, css px).
  let made = '', sent = false, hull = null, hulls = 0;
  function shape(al, be, ga, flex, dih, hd, M, ends = false) {
    flex = Math.round(flex / .006) * .006;                // (a wing's tip a px at most from where it would be)
    const now = [al, be, ga, flex, dih, hd, ends].join();
    if (now !== made) { made = now; sent = false; crease(al, be, ga, flex, dih, hd, ends); }
    if (!M) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < hulls; i += 3) {
      const a = hull[i], b = hull[i + 1], c = hull[i + 2], f = PERSP / (PERSP - (M[2] * a + M[6] * b + M[10] * c + M[14])), X = W / 2 + (M[0] * a + M[4] * b + M[8] * c + M[12]) * f, Y = H / 2 + (M[1] * a + M[5] * b + M[9] * c + M[13]) * f;
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    box = [x0, y0, x1, y1];
  }
  // (ends: only the corners of its pieces, for its box)
  function crease(al, be, ga, flex, dih, hd, ends) {
    const A = al * mix(178.6, 180, be) * RAD, E = be * mix(178.2, 179.6, ga) * RAD, cd = Math.cos(dih), sd = Math.sin(dih), HD = hd * Math.PI, R = Math.SQRT1_2;
    const cA = Math.cos(A), sA = Math.sin(A), cE = Math.cos(E), sE = Math.sin(E), c8 = Math.cos(Math.PI / 8), s8 = Math.sin(Math.PI / 8), kb = Math.min(1, be * 3), ka = Math.min(1, al * 3), O = CL / 2 - U0;
    let j = 0; count = 0; hulls = 0;
    for (const s of [1, -1]) for (const pc of pieces) {
      if (pc.f === 4 && hd >= .5) continue;
      if (pc.f === 2 && be > .985) continue;              // shut between two layers: nothing of it shows
      const { v, tri, at, n, sign, f } = pc, left = s > 0;
      for (let j2 = 0, all = ends ? pc.ends.length : v.length; j2 < all; j2++) {
        const i = ends ? pc.ends[j2] : j2, k = i * 4;
        let u = v[i][0], w0 = v[i][1], x, y, z, fq;
        if (f === 4) { fq = w0; y = w0; if (u > 0) { x = u; z = 0; } else { x = u * Math.cos(HD); z = u * Math.sin(HD) - .8 * hd; } } else {
          fq = f === 0 ? w0 : f === 1 ? (u - w0) * R : f === 2 ? (w0 - u) * R : u;       // out from the middle once it is folded flat
          // the hair's overlap at a fold is drawn in as the fold shuts, or it would show past the folded edge
          if (f === 0) { const o = w0 * c8 - u * s8; if (o > 1e-6) { u += s8 * o * kb; w0 -= c8 * o * kb; } } else if (f === 1) { const o = (w0 - u) * R; if (o > 1e-6) { u += R * o * ka; w0 -= R * o * ka; } }
          x = u; y = w0; z = 0;
          // each fold: turned about its line in the sheet's own plane through the nose, the outer side up
          if (f >= 2) { const a = (x + y) * R, q = (y - x) * R, o = q * cA; z = q * sA; x = (a - o) * R; y = (a + o) * R; }
          if (f === 1 || f === 2) { const a = x * c8 + y * s8, q = y * c8 - x * s8, o = q * cE - z * sE; z = q * sE + z * cE; x = a * c8 - o * s8; y = a * s8 + o * c8; }
          z += f === 1 ? 2.4 * be : f === 2 ? .8 * al * (1 - be) + 1.6 * be : f === 3 ? .8 * al : 0;
          // the body is shut at the nose and has sprung open a little towards the tail; at a crease its sheets are pressed together
          const r2 = clamp(x / SL), g = ga * (88.6 - 9.4 * r2 ** 1.25) * RAD, cg = Math.cos(g), sg = Math.sin(g), w = z * (1 - .72 * ga * Math.exp(-Math.max(0, y - BODY) / (BODY * .9)));
          if (Math.abs(fq - BODY) < 1e-3) {
            // on the crease itself both sides stand off along the line between their two normals, so no layer opens there
            const h = (g + dih) / 2, m = w / Math.max(.4, Math.cos((g - dih) / 2)), r = y - fq; y = (BODY + r) * cg - m * Math.sin(h); z = r * sg + m * Math.cos(h);
          } else if (!pc.wing) { const q = y; y = q * cg - w * sg; z = -BODY * sg + q * sg + w * cg; } else {
            // no two wings of a folded sheet are the same: each has its own bow, twist and lift at the back edge
            const o = y - BODY, r1 = o / SH, e = Math.max(0, r2 - .72), bend = SH * ((flex + ga * (left ? .030 : -.012)) * r1 * r1 * 1.6 + ga * r1 * ((left ? .050 : .085) * Math.sin(r2 * 2.9 + (left ? .3 : .9)) * .55 + (left ? .10 : .06) * e * e * 6));
            y = BODY * cg + o * cd - (w + bend) * sd; z = o * sd + (w + bend) * cd;
          }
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
        sheet[j++] = desk ? u / CL : .5 + s * vv / (2 * SH); sheet[j++] = desk ? .5 - s * vv / (2 * SH) : (u + U0) / CL;
        sheet[j++] = at[q + 3] / BODY; sheet[j++] = flat;
      }
      count += tri.length;
    }
  }
  function sendSheet() { if (sent) return; sent = true; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, buf.sheet); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sheet, 0, count * 10); }

  /* ── the plane's way ───────────────────────────────────────────── */
  // Keys of place (px of the window where it shows, and how large it shows), heading and top, joined by one smooth curve.
  function way(titleFoot) {
    const cx = C[0] + C[2] / 2, cy = C[1] + C[3] / 2, Y = foot, TY = titleFoot + Y * .104;
    // Up from the postcard's place, round at the left, in sight all the way, and across under the title with the line behind it,
    // quick at first and slowing, so that the photographs come to their places as the film ends; then, on its own clock, out at
    // the right, round and into its own. How far along the line's end is (shares of the window) comes first, and the plane is so much ahead of it.
    const towed = (t) => 1 - (1 - span(t, .47, 1.0) ** 1.35) ** 2.2, tow = (t, f, n, s) => ({ t, x: (desk ? mix(-.04, 1.06, towed(t)) : mix(-.10, 1.12, towed(t))) * W + BODY_ * s, y: (desk ? TY : Y * .300), s, f, n }), BODY_ = CL * .43;
    const K = K1 = desk ? [
      { t: .19, x: cx, y: cy, s: 1, f: [-1, 0, 0], n: [0, 0, 1] },
      { t: .27, x: cx + W * .002, y: cy, s: .93, f: [-1, .02, .02], n: [.05, -.12, 1] },
      { t: .35, x: W * .345, y: Y * .470, s: .62, f: [-.74, -.36, -.56], n: [.02, -.50, .86] },
      { t: .43, x: W * .150, y: Y * .395, s: .445, f: [-.66, -.26, -.70], n: [.14, -.56, .81] },
      tow(.50, [.05, -.10, -.99], [.30, -.64, .70], .375), tow(.55, [.84, -.04, -.54], [.14, -.69, .71], .345), tow(.62, [.96, 0, -.28], [.06, -.70, .71], .33),
      tow(.72, [.98, .02, -.18], [.02, -.70, .71], .315), tow(.84, [.98, .01, -.18], [0, -.71, .70], .305), tow(1.0, [.94, -.10, -.32], [-.06, -.73, .68], .295),
      { t: 1.18, x: W * 1.15, y: Y * .200, s: .285, f: [-.10, -.36, -.93], n: [-.40, -.62, .67] },
      { t: REST, x: W * .835, y: Y * (H > 480 ? .178 : .245), s: H > 480 ? .30 : .235, f: [-.74, -.30, -.60], n: [-.08, -.62, .78] },
    ] : [
      { t: .21, x: cx, y: cy, s: 1, f: [0, -1, 0], n: [0, 0, 1] },
      { t: .29, x: cx, y: cy, s: .94, f: [0, -1, .03], n: [0, .08, 1] },
      { t: .37, x: W * .41, y: Y * .53, s: .64, f: [-.34, -.76, -.55], n: [-.10, -.40, .91] },
      { t: .44, x: W * .17, y: Y * .385, s: .49, f: [-.56, -.40, -.73], n: [.10, -.50, .86] },
      tow(.50, [.05, -.10, -.99], [.30, -.64, .70], .43), tow(.55, [.84, -.04, -.54], [.14, -.69, .71], .405), tow(.62, [.96, 0, -.28], [.06, -.70, .71], .385),
      tow(.72, [.98, .02, -.18], [.02, -.70, .71], .37), tow(.84, [.97, .05, -.22], [.02, -.70, .71], .355), tow(1.0, [.90, .20, -.38], [-.06, -.70, .70], .34),
      { t: 1.18, x: W * 1.42, y: Y * .74, s: .25, f: [-.10, .30, -.95], n: [-.40, -.66, .63] },
      { t: REST, x: W * .80, y: Y * .900, s: .205, f: [-.78, -.24, -.57], n: [-.16, -.70, .70] },
    ];
    // And from there into the last photograph (t from the start of that): up and out at the top as the page goes in under
    // it, and back from behind us once the paper has gone by, low on one side, past us and on ahead over the walkers.
    K2 = desk ? [
      { t: 0 },
      { t: .11, x: W * .790, y: Y * .060, s: .34, f: [-.52, -.72, -.46], n: [-.24, -.40, .88] },
      { t: .21, x: W * .640, y: Y * -.42, s: .44, f: [-.40, -.84, -.36], n: [-.16, -.32, .93] },
    ] : [
      { t: 0 },
      { t: .10, x: W * .96, y: Y * .95, s: .22, f: [.40, .10, -.91], n: [-.30, -.70, .64] },
      { t: .20, x: W * 1.40, y: Y * 1.10, s: .26, f: [.66, .24, -.71], n: [-.40, -.66, .63] },
    ];
    K3 = desk ? [
      { t: .27, x: W * -.52, y: Y * 1.04, s: 1.30, f: [.74, -.26, -.62], n: [.06, -.92, .39] },
      { t: .37, x: W * -.07, y: Y * .800, s: .92, f: [.62, -.32, -.72], n: [-.04, -.90, .43] },
      { t: .48, x: W * .165, y: Y * .605, s: .54, f: [.50, -.32, -.80], n: [-.14, -.90, .41] },
      { t: .64, x: W * .300, y: Y * .445, s: W * .175 / CL, f: [.54, -.30, -.79], n: [-.10, -.86, .50] },
      { t: .95, x: W * (H > 520 ? .362 : .62), y: Y * (H > 520 ? .372 : .50), s: W * .108 / CL, f: [.64, -.28, -.72], n: [-.02, -.80, .60] },
    ] : [
      { t: .25, x: W * 1.75, y: Y * .98, s: 1.0, f: [-.62, -.38, -.69], n: [-.06, -.90, .43] },
      { t: .37, x: W * 1.22, y: Y * .76, s: .74, f: [-.54, -.42, -.73], n: [.04, -.88, .47] },
      { t: .48, x: W * .92, y: Y * .56, s: .44, f: [-.44, -.38, -.81], n: [.14, -.88, .45] },
      { t: .64, x: W * .82, y: Y * .435, s: W * .37 / CL, f: [-.50, -.32, -.80], n: [.12, -.86, .50] },
      { t: .95, x: W * .765, y: Y * .384, s: W * .245 / CL, f: [-.62, -.28, -.73], n: [.04, -.80, .60] },
    ];
    Object.assign(K2[0], K[K.length - 1], { t: 0 });
    for (const L of [K, K2, K3]) L.forEach((k, i) => { k.q = quat(frame(k.f, k.n)); if (i && k.q.reduce((d, x, j) => d + x * L[i - 1].q[j], 0) < 0) k.q = k.q.map((x) => -x); });
    if (!desk) {
      // as large as the room under the photographs lets it be, all of it in the window
      const k = K[K.length - 1], top = Math.max(...ropes.flatMap((r) => r.at.map((o) => r.y0 + r.sag * .8 + o.h - OVER))) + 4, M = mat(k.q, [0, 0, 0]);
      let a = 1e9, b = -1e9;
      shape(1, 1, 1, .05, .12, 1);
      for (let i = 0; i < count * 10; i += 10) { const y = M[1] * sheet[i] + M[5] * sheet[i + 1] + M[9] * sheet[i + 2]; a = Math.min(a, y); b = Math.max(b, y); }
      k.s = Math.min(k.s, Math.max(.06, (foot - top - 16) / (b - a))); k.y = top + (foot - 10 - top) / 2 - (a + b) / 2 * k.s; K2[0].s = k.s; K2[0].y = k.y;
    }
    for (const k of [...K, ...K2, ...K3]) k.l = Math.log(k.s);
  }
  function along(t, get) {
    const K = t >= OFF ? K4 : t < ON - 1 ? K1 : t - ON < K3[0].t - .04 ? K2 : K3; t -= t >= OFF ? OFF : t >= ON - 1 ? ON : 0;   // from one to the next out of the window
    let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h), u2 = u * u, u3 = u2 * u;
    const g = (j) => (j <= 0 || j >= K.length - 1 ? 0 : (get(K[j + 1]) - get(K[j - 1])) / (K[j + 1].t - K[j - 1].t));
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * g(i) * h + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * g(i + 1) * h;
  }
  const kx = (k) => k.x, ky = (k) => k.y, kl = (k) => k.l, kq = [0, 1, 2, 3].map((j) => (k) => k.q[j]);
  // into the last photograph it goes on from where it has got to
  function leave(X) { let q = kq.map((g) => along(X, g)); const m = Math.hypot(...q), l = along(X, kl); q = q.map((v) => v / m); if (K2[1].q.reduce((d, x, j) => d + x * q[j], 0) < 0) q = q.map((v) => -v); Object.assign(K2[0], { x: along(X, kx), y: along(X, ky), l, s: Math.exp(l), q }); }
  // where it is x seconds in, drawn a little by the pointer
  function pose(x, px, py) {
    const S = Math.exp(along(x, kl)), Z = PERSP - PERSP / S;   // it shows S large where it is Z away
    const X = along(x, kx) + px * 14, Y = along(x, ky) + py * 10;
    let q = kq.map((g) => along(x, g)); const m = Math.hypot(...q); q = q.map((v) => v / m);
    if (px) q = qmul(q, about([1, 0, 0], px * .10));
    return mat(q, [(X - W / 2) / S, (Y - H / 2) / S, Z]);
  }
  // the hole in its keel, on the window; the twine's hitch stands a little behind it
  function hole(x) {
    const M = pose(x, 0, 0), a = -CL / 2 * .915, k = -BODY * .52, f = PERSP / (PERSP - (M[2] * a + M[10] * k + M[14]));
    return [W / 2 + (M[0] * a + M[8] * k + M[12]) * f, H / 2 + (M[1] * a + M[9] * k + M[13]) * f];
  }
  const tail = (x) => { const [X, Y] = hole(x); return [X - 9.2 * MM, Y]; };
  let path = null; const FROM = .40, EACH = .005;
  function tailAt(x) { const i = clamp((x - FROM) / EACH, 0, path.length - 1.001), k = Math.floor(i), a = path[k], b = path[k + 1]; return [mix(a[0], b[0], i - k), mix(a[1], b[1], i - k)]; }

  /* ── the line ──────────────────────────────────────────────────── */
  // The twine is a string under tension with the photographs' weight on it at the pegs. Each photograph is a stiff sheet
  // that swings about the twine, tips with it and drags its foot through the air: heavy, not stiff (SOFT), so it swings
  // about twice a second as the paper it is. The playhead says where the end of the twine is; how the line answers is
  // worked out as it goes, until it hangs still.
  const SOFT = .045;
  let LS = null;
  function line() {
    XL = -Math.max(...prints.map((o) => o.w)) * 1.12 - 40; GR = 15000 * PHOTO / 302;
    tIn = T.tie[0]; tOut = 1.0; path = []; for (let x = FROM; x <= tOut + EACH * 1.5; x += EACH) path.push(tail(x));
    const p0 = tailAt(tOut), ease = (u, k) => Math.exp(-k * u) * (1 + k * u);
    ropes.forEach((rp, r) => {
      // its end comes in at the left to meet the plane there, and goes with it; on a phone the lower line a little after the upper,
      // and low, so it never crosses over a photograph
      const lag = r * .03, at = (X) => { X = Math.min(X - lag, tOut); const j = ss(span(X, ...T.tie)), [a, b] = tailAt(Math.max(X, T.tie[1])); return [mix(-40, a, j), mix(mix(rp.y0, b, .5), b, j)]; };
      const rest = at(REST)[0], far = W + 14 + (desk ? .24 : 1.02) * W - rest; rp.slide = (X) => at(X)[0] - rest;       // how far its photographs are from their places
      // (once out of the window its end goes on to where it hangs from; and no plane holds the lower one's: that is out at the right
      // before a photograph is on it)
      rp.endX = (X) => (r ? Math.max(at(X)[0], mix(-40, rest, ss(span(X, .45, .58)))) : at(X)[0]) + far * ss(span(X, .90, 1.3));
      rp.endY = (X) => (r ? mix(rp.y1, at(X)[1], ease(Math.max(0, X - .52), 22)) : X <= tOut ? at(X)[1] : rp.y1 + (p0[1] - rp.y1) * ease(X - tOut, 9));
      rp.S1 = rp.endX(REST);
      rp.ten = rp.at.reduce((a, o) => a + o.m, 0) * GR * (rp.S1 - XL) / (8 * rp.sag);
      // a photograph's nine: 0 1 the height of its pegs' middle and its speed, 2 3 its tip in the page, 4 5 its swing about
      // the twine, 6 7 its twist, 8 the flutter of its foot
      rp.q = rp.at.map(() => new Float64Array(9)); rp.v = rp.vp = 0;
    });
    LS = null;
  }
  const isIn = (o, shift) => o.X + shift - o.a > XL + 6;
  const PX = new Float64Array(12), PY = new Float64Array(12);
  function step(rp, shift, xr, yr, v, ax, dt, t) {
    let n = 1; const id = []; PX[0] = XL; PY[0] = rp.y0;
    rp.at.forEach((o, i) => {
      const q = rp.q[i];
      if (!isIn(o, shift)) { q.fill(0); q[0] = rp.y0; return; }
      const s = Math.sin(q[2]) * o.a; id.push(i, n);
      PX[n] = o.X + shift - o.a; PY[n++] = q[0] - s; PX[n] = o.X + shift + o.a; PY[n++] = q[0] + s;
    });
    PX[n] = xr; PY[n] = yr;
    const pull = (j) => rp.ten * ((PY[j + 1] - PY[j]) / Math.max(40, PX[j + 1] - PX[j]) - (PY[j] - PY[j - 1]) / Math.max(40, PX[j] - PX[j - 1])), sp = Math.min(1.2, Math.abs(v) / (W * 1.7));
    for (let k = 0; k < id.length; k += 2) {
      const o = rp.at[id[k]], q = rp.q[id[k]], fa = pull(id[k + 1]), fb = pull(id[k + 1] + 1), I = o.m * ((o.w * o.w + o.h * o.h) / 12 + o.h * o.h / 4);
      const w2 = 1.5 * GR / o.h;
      q[1] += (GR + (fa + fb) / o.m - 15 * q[1]) * dt; q[0] += q[1] * dt;
      // tipped by the pegs' heights, its own weight, and the pull when the line is started or stopped
      q[3] += ((SOFT * (fb - fa) * o.a * Math.cos(q[2]) - o.m * GR * o.h / 2 * (Math.sin(q[2]) + 9 * q[2] ** 3) + o.m * o.h / 2 * (ax * .15 + GR * .12 * sp * Math.sign(v))) / I - 6.5 * q[3]) * dt; q[2] += q[3] * dt;
      q[5] += (w2 * (sp * .20 * Math.sin(t * 13 + o.i * 2.1) - Math.sin(q[4])) - 3.4 * q[5]) * dt; q[4] += q[5] * dt;
      q[7] += (w2 * 3.4 * (sp * .10 * Math.sin(t * 19 + o.i * 1.3) - q[6]) - 4.6 * q[7]) * dt; q[6] += q[7] * dt;
      q[8] += (sp * sp - q[8]) * (1 - Math.exp(-dt * 14));
    }
  }
  function fresh() { for (const rp of ropes) { rp.v = rp.vp = 0; for (const q of rp.q) { q.fill(0); q[0] = rp.y0; } } }
  // on from the playhead at x0 to x1, over dt real seconds that end at t1
  function run(x0, x1, t1, dt) {
    const n = Math.max(1, Math.ceil(dt * 480)), h = dt / n, kv = 1 - Math.exp(-h * 55);
    for (let i = 1; i <= n; i++) {
      const a = mix(x0, x1, (i - 1) / n), b = mix(x0, x1, i / n);
      for (const rp of ropes) { const by = rp.slide(b); rp.v += ((by - rp.slide(a)) / h - rp.v) * kv; const ax = (rp.v - rp.vp) / h; rp.vp = rp.v; step(rp, by, rp.endX(b), rp.endY(b), rp.v, ax, h, t1 - dt + h * i); }
    }
  }
  // nothing on the line moves by more than a tenth of a px a frame
  const stirs = () => ropes.some((rp) => Math.abs(rp.v) > 1 || rp.q.some((q, i) => { const h = rp.at[i].h; return Math.abs(q[1]) > 2 || Math.abs(q[3]) * h > 2 || Math.abs(q[5]) * h > 3 || Math.abs(q[7]) * h > 3 || q[8] > .002; }));
  // How the line is at X; null before its end has come in. At rest, once it has hung still for half a second, it is left as it
  // hangs.
  function lineAt(X, clock) {
    if (X < tIn) { LS = null; return null; }
    const end = X >= REST - 1e-6;
    if (LS && LS.still && X === LS.x) return LS.still;
    // out of nowhere (a reload, a held frame): from its start to here, and at rest as long as it has been there
    if (!LS || Math.abs(X - LS.x) > .3 || clock < LS.c) { fresh(); run(tIn, X, Math.min(clock, X), Math.max(1e-3, X - tIn)); if (end && clock > X) run(X, X, clock, Math.min(8, clock - X)); }
    else run(LS.x, X, clock, clamp(clock - LS.c, 1e-4, 8));
    const since = !end || stirs() ? clock : LS ? LS.since : clock, st = ropes.map((rp) => {
      const xr = rp.endX(X), shift = rp.slide(X);
      return { rp, xr, yr: rp.endY(X), v: Math.min(1, Math.abs(rp.v) / (W * 1.7)), t: clock, at: rp.at.map((o, i) => { const q = rp.q[i], pegged = isIn(o, shift); return { o, pegged, on: pegged && shift + o.X + o.w / 2 > -30, x: o.X + shift, y: q[0], ph: q[2], th: q[4], tw: q[6], fl: q[8], bend: o.bend - q[5] * .05, t: clock }; }) };
    });
    LS = { x: X, c: clock, since, still: clock - since > .5 ? st : null };
    return st;
  }
  // how it hangs when nothing moves it
  function hanging() {
    fresh();
    for (let i = 0; i < 1500; i++) for (const rp of ropes) step(rp, 0, rp.S1, rp.y1, 0, 0, 1 / 240, 0);
    const r = ropes.flatMap((rp) => rp.at.map((o, i) => { const q = rp.q[i]; return { o, x: o.X, y: q[0], ph: q[2], th: q[4], tw: q[6], bend: o.bend }; }));
    fresh();
    return r;
  }
  // where a point of a photograph's sheet shows in the window (VS_PRINT's own sum)
  function seen(s, qx, qy) {
    const { o } = s, k0 = MM / 2.8, sd = qx * 2 - 1, x = (qx - .5) * o.w, yy = Math.max(qy * o.h - OVER, 0), t = yy / (o.h - OVER), th = s.th + s.tw * sd * t, k = s.bend / o.h;
    const d = Math.abs(s.bend) < .004 ? [Math.cos(th) * yy, Math.sin(th) * yy] : [(Math.sin(th + k * yy) - Math.sin(th)) / k, (Math.cos(th) - Math.cos(th + k * yy)) / k];
    const a = Math.max(0, (.5 - .5 * sd + qy - 1.36) / .64), b = Math.max(0, (.5 + .5 * sd + qy - 1.36) / .64), z = d[1] + o.bow * k0 * (sd * sd - .36) * ss(span(t, 0, .5)) + o.cl * k0 * a * a + o.cr * k0 * b * b;
    const c = Math.cos(s.ph), n = Math.sin(s.ph), X = (s.x - W / 2) * (1 - z / PERSP * .8) + x * c - d[0] * n, Y = (s.y - H / 2) * (1 - z / PERSP * .8) + x * n + d[0] * c, f = PERSP / (PERSP - z);
    return [W / 2 + X * f, H / 2 + Y * f];
  }

  /* ── what is drawn once, on paper ──────────────────────────────── */
  // a photograph's face: its paper, its picture whole as it was taken but for the trim, and the hand under it
  function face(o) {
    const im = pics[o.i], k = Math.min(3, sx * 1.3), cv = document.createElement('canvas'), g = cv.getContext('2d'), pw = o.w - 2 * B, ph = PHOTO;
    cv.width = Math.round(o.w * k); cv.height = Math.round(o.h * k);
    g.scale(cv.width / o.w, cv.height / o.h);
    g.fillStyle = PRINT; g.fillRect(0, 0, o.w, o.h);
    // (whole px, and never past the picture's edge: Safari draws nothing of a bitmap asked for a hair more than there is)
    const s = Math.max(pw / im.width, ph / im.height), [ax, ay] = o.at, cw = Math.min(im.width, Math.floor(pw / s)), ch = Math.min(im.height, Math.floor(ph / s));
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, Math.floor((im.width - cw) * ax), Math.floor((im.height - ch) * ay), cw, ch, B, B, pw, ph);
    g.lineWidth = .7;
    for (const [c, pts] of [['rgba(30, 22, 10, .42)', [[B, B + ph], [B, B], [B + pw, B]]], ['rgba(255, 255, 255, .35)', [[B + pw, B], [B + pw, B + ph], [B, B + ph]]]]) { g.strokeStyle = c; g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.stroke(); }
    const cs = getComputedStyle(o.p), text = o.p.textContent;
    g.textRendering = 'optimizeLegibility'; g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.getPropertyValue('--sepia-deep').trim() || '#352509'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText(text);
    g.translate(o.w / 2, o.h - CAP / 2); g.rotate(o.r * RAD); g.fillText(text, 0, (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    tx['shot' + o.i] = texture(cv, false, tx['shot' + o.i]);
  }
  const cardsAsPaper = [
    () => { tx.course = texture(paint(1, true, papK()), false, tx.course); },
    () => { tx.evening = texture(paint(0, false, papK()), false, tx.evening); },     // the sheet's back: the notes alone
  ], faces = [0, 1, 2, 3].map((i) => () => face(prints[i])), papK = () => Math.min(2, Math.max(1.5, sx));

  /* ── drawing ───────────────────────────────────────────────────── */
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const rect = (q, x0, y0, x1, y1) => { gl.uniform4f(q.u.r, x0, y0, x1, y1); gl.uniform2f(q.u.win, W, H); gl.bindVertexArray(vao.rect); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const over = () => { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  const fill = (x0, y0, x1, y1) => { gl.useProgram(pr.flat.p); gl.uniform4f(pr.flat.u.c, ...DARK, 1); rect(pr.flat, x0, y0, x1, y1); };

  // The shutter: what goes fast is smeared along its way, for no more than a third of the frame and `reach` px: enough
  // that it does not stutter, not enough to hide it.
  const SHUT = .34, reach = () => (desk ? 26 * W / 1695 : 10);
  function smear(dx, dy) { const l = Math.hypot(dx, dy), k = l < 1.6 ? 0 : Math.min(1, reach() / l); return [dx * k, dy * k, l * k]; }
  // a layer laid on the window: the part of it that was drawn, w x h of its pixels, at the css px rectangle r
  function lay(Lr, w, h, r, [dx, dy, len], tint = [1, 1, 1]) {
    const q = pr.layer; gl.useProgram(q.p); bind(0, Lr.t); gl.uniform1i(q.u.t, 0);
    const kx = w / (r[2] - r[0]), ky = h / (r[3] - r[1]);
    gl.uniform2f(q.u.f, w / Lr.w, h / Lr.h); gl.uniform2f(q.u.d, dx * kx / Lr.w, -dy * ky / Lr.h); gl.uniform1f(q.u.n, len ? clamp(Math.ceil(len * kx), 5, 28) : 1); gl.uniform3fv(q.u.tint, tint);
    rect(q, ...r);
  }

  // The plane as it is x seconds in: its matrix, and its sheet folded (sent to the card where it is to be drawn).
  let M = null, folds = null;
  function fly(x, px, py, ends) {
    const al = ss(span(x, ...T.a)), be = ss(span(x, ...T.b)), ga = ss(span(x, ...T.g));
    M = pose(x, px, py); folds = { al, be, ga };
    shape(al, be, ga, -.10 * Math.sin(Math.PI * span(span(x, T.fly, REST), .1, .9)) + .05 * ga, ga * .25, U0 ? ss(span(x, ...T.h)) : 1, M, ends);
  }

  // Its shadow on the page while it lies there, the page's own two: the sheet's outline, `grow` px larger all round,
  // blurred by `soft` px, into one of the small surfaces.
  function shadow(to, grow, soft) {
    const [a, b] = fbo.soft, st = soft / 6, m = M.slice(), kw = 1 + 2 * grow / C[2], kh = 1 + 2 * grow / C[3], [ku, kv] = desk ? [kw, kh] : [kh, kw];
    for (let i = 0; i < 3; i++) { m[i] *= ku; m[4 + i] *= kv; }
    gl.viewport(0, 0, a.w, a.h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pr.shape.p); gl.uniformMatrix4fv(pr.shape.u.M, false, m); gl.uniformMatrix4fv(pr.shape.u.V, false, V); gl.bindVertexArray(vao.sheet); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.useProgram(pr.blur.p); gl.uniform1i(pr.blur.u.t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); bind(0, a.t); gl.uniform2f(pr.blur.u.d, st / W, 0); rect(pr.blur, 0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); bind(0, b.t); gl.uniform2f(pr.blur.u.d, 0, st / H); rect(pr.blur, 0, 0, W, H);
  }
  function cast(from, dy, a) { gl.useProgram(pr.cast.p); bind(0, from.t); gl.uniform1i(pr.cast.u.t, 0); gl.uniform1f(pr.cast.u.a, a); rect(pr.cast, 0, dy, W, H + dy); }

  // The plane, on a layer of its own just large enough for it (null where none of it is in the window).
  function plane(x, day, move) {
    const lit = x > ON - 1 ? ss(span(x - ON, .12, .30)) : 0, light = unit([-.42, -.52, .74].map((v, i) => mix(mix(v, SUN[i], day), SUN2[i], lit))), knot = x > T.tie[0] + .05 && x < tOut + .02, m = reach() + 3;
    let [x0, y0, x1, y1] = box;
    if (knot) { const [hx, hy] = hole(x); x0 = Math.min(x0, hx - 28 * MM); y0 = Math.min(y0, hy - 14 * MM); x1 = Math.max(x1, hx + 8 * MM); y1 = Math.max(y1, hy + 16 * MM); }
    x0 = Math.max(x0 - m, -m); y0 = Math.max(y0 - m, -m); x1 = Math.min(x1 + m, W + m); y1 = Math.min(y1 + m, H + m);
    if (x1 <= x0 || y1 <= y0) return null;
    const X0 = Math.floor(x0 * sx), Y0 = Math.floor(y0 * sy), w = Math.ceil(x1 * sx) - X0, h = Math.ceil(y1 * sy) - Y0;
    const S = w <= fbo.small.w && h <= fbo.small.h ? fbo.small : fbo.plane, pw = Math.min(w, S.w), ph = Math.min(h, S.h);
    // the light's own view of it
    const at = [M[12], M[13], M[14]], rad = CL * .62, lx = unit(cross([0, 1, 0], light)), ly = cross(light, lx);
    const Sm = [lx[0] / rad, ly[0] / rad, -light[0] / (rad * 2), 0, lx[1] / rad, ly[1] / rad, -light[1] / (rad * 2), 0, lx[2] / rad, ly[2] / rad, -light[2] / (rad * 2), 0, -dot(lx, at) / rad, -dot(ly, at) / rad, dot(light, at) / (rad * 2), 1];
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(vao.sheet);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.sun.f); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pr.depth.p); gl.uniformMatrix4fv(pr.depth.u.M, false, M); gl.uniformMatrix4fv(pr.depth.u.V, false, Sm);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.drawArrays(gl.TRIANGLES, 0, count); gl.disable(gl.POLYGON_OFFSET_FILL);
    // and ours: the whole window's view, moved so that its part of it falls on the layer
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(-X0, -(canvas.height - Y0 - ph), canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { p, u } = pr.paper, { al, be, ga } = folds; gl.useProgram(p);
    gl.uniformMatrix4fv(u.M, false, M); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.S, false, Sm); gl.uniform3f(u.eye, 0, 0, PERSP); gl.uniform3fv(u.l, light);
    gl.uniform1f(u.nose, CL / 2 - U0); gl.uniform1f(u.fA, ss(span(al, .15, .8))); gl.uniform1f(u.fB, ss(span(be, .15, .8))); gl.uniform1f(u.ga, ga); gl.uniform1f(u.sh, ss(span(al, .02, .30))); gl.uniform1f(u.day, day);
    gl.uniform1f(u.body, BODY); gl.uniform1f(u.side_, SH); gl.uniform1f(u.len, SL); gl.uniform1f(u.head, U0); gl.uniform2f(u.size, C[2], C[3]); gl.uniform1f(u.wide, desk ? 1 : 0); gl.uniform1f(u.clean, desk ? span(be, .90, 1) : 0); gl.uniform2f(u.strip, ...strip); gl.uniform1f(u.texel, 1 / SM);
    ['A', 'B', 'Z', 'relief', 'layers'].forEach((n, i) => { bind(i, [tx.course, tx.evening, fbo.sun.t, tx.relief, tx.layers][i]); gl.uniform1i(u[n], i); });
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.disable(gl.DEPTH_TEST);
    if (knot) hitch(x);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.r);
    gl.blitFramebuffer(0, 0, pw, ph, 0, 0, pw, ph, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    return { S, w: pw, h: ph, r: [X0 / sx, Y0 / sy, (X0 + pw) / sx, (Y0 + ph) / sy], move };
  }

  const VX = new Float32Array(1 << 15);                   // the twine's strips, the pegs', the hitch's: x y z, u v, light
  let vn = 0;
  const vert = (x, y, z, u, v, k) => { VX[vn++] = x - W / 2; VX[vn++] = y - H / 2; VX[vn++] = z; VX[vn++] = u; VX[vn++] = v; VX[vn++] = k; };
  const quad = (a, b, c, d) => { vert(...a); vert(...b); vert(...c); vert(...b); vert(...d); vert(...c); };
  function pieceOf(bias) {
    const { p, u } = pr.piece; gl.useProgram(p); gl.uniformMatrix4fv(u.V, false, VIEW); gl.uniform1i(u.t, 0); gl.uniform1f(u.bias, bias); gl.uniform1f(u.al, 1);
    gl.bindVertexArray(vao.piece); gl.bindBuffer(gl.ARRAY_BUFFER, buf.piece); gl.bufferData(gl.ARRAY_BUFFER, VX.subarray(0, vn), gl.DYNAMIC_DRAW);
    return u;
  }
  // 28 x 18 mm of twine: up to the keel, through it and hitched round itself; and the shadow of what lies on the paper
  function hitch(x) {
    const [hx, hy] = hole(x), b = tail(x), y0 = ropes.reduce((a, r) => a + r.y0, 0) / ropes.length, an = clamp(Math.atan2(b[1] - y0, Math.max(260 * MM / 2.8, b[0] - XL)) * .8, -.3, .3), c = Math.cos(an), n = Math.sin(an);
    const put = (x0, x1, ya, yb, d, k) => { const v = (X, Y) => { const px = (X - 9.2) * MM, py = Y * MM; return [hx + px * c - py * n + d * 1.1 * MM, hy + px * n + py * c + d * MM, 3, (X + 17) / 28, (Y + 6.6) / 18, k]; }; quad(v(x0, ya), v(x1, ya), v(x0, yb), v(x1, yb)); };
    vn = 0; put(3.6, 11, -4, 4, 1, 0); put(-17, 11, -6.6, 11.4, 0, 1);
    over(); const u = pieceOf(-.3); bind(0, tx.knot); gl.uniform1f(u.al, .30); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.uniform1f(u.al, 1); gl.drawArrays(gl.TRIANGLES, 6, 6);
  }

  // The line: its photographs, the twine over their top edges, the pegs over it.
  // flat: how far the last of them has straightened; then what is given is drawn between the photographs and the twine.
  const QX = new Float64Array(12), QY = new Float64Array(12);
  function hang(st, flat = 0, between = null) {
    over();
    const { p, u } = pr.print; gl.useProgram(p); gl.uniformMatrix4fv(u.V, false, VIEW); gl.uniform3f(u.eye, ...EYE); gl.uniform1i(u.t, 0); gl.uniform1i(u.shade, 1); gl.uniform1i(u.relief, 2); bind(1, tx.shade); bind(2, tx.relief); gl.bindVertexArray(vao.print);
    vn = 0; const k0 = MM / 2.8;
    for (const { rp, xr, yr, at: hung, v: sp, t: clk } of st) {
      const lay = 1 - flat, at = flat ? hung.map((s) => (s.o.i === 3 ? { ...s, ph: s.ph * lay, th: s.th * lay, tw: s.tw * lay, bend: s.bend * lay, o: { ...s.o, bow: s.o.bow * lay, cl: s.o.cl * lay, cr: s.o.cr * lay } } : s)) : hung;
      let n = 1; QX[0] = XL; QY[0] = rp.y0;
      const first = at.map((s) => { const j = n; if (s.pegged) { const c = Math.cos(s.ph) * s.o.a, d = Math.sin(s.ph) * s.o.a; QX[n] = s.x - c; QY[n++] = s.y - d; QX[n] = s.x + c; QY[n++] = s.y + d; } return j; });
      QX[n] = xr; QY[n++] = yr;
      // how far the twine hangs under a straight line between two pegs, and how steeply it leaves them
      const gap = (j) => QX[j + 1] - QX[j], sag = (j) => 3.2 * k0 * (gap(j) / (400 * k0)) ** 2 * (j % 2 ? 1 : 1 + 1.1 * sp), leave = (j) => 4 * sag(j) / Math.max(40, gap(j)), rise = (j) => (QY[j + 1] - QY[j]) / Math.max(40, gap(j));
      at.forEach((s, i) => {
        if (!s.on) return;
        const { o } = s, c = Math.cos(s.ph), d = Math.sin(s.ph), j = first[i], tn = Math.tan(s.ph);
        bind(0, tx['shot' + o.i]);
        gl.uniform3f(u.O, s.x - W / 2, s.y - H / 2, 0); gl.uniform3f(u.Ex, c, d, 0); gl.uniform3f(u.Ey, -d, c, 0);
        gl.uniform4f(u.S, o.w, o.h, OVER, MM); gl.uniform4f(u.Bd, s.th, s.bend, s.tw, o.bow * k0); gl.uniform4f(u.C, o.cl * k0, o.cr * k0, s.fl * 6 * k0, clk * 34 + o.i * 1.9);
        gl.uniform4f(u.Pg, o.w / 2 - o.a, o.w / 2 + o.a, 0, PEG); gl.uniform4f(u.Pic, B, B, o.w - B, B + PHOTO); gl.uniform2f(u.off, o.i * .37, o.i * .61);
        gl.uniform1f(u.hollow, between && o.i === 3 ? 1 : 0);                // what shows through it is drawn after it
        gl.uniform3f(u.Tw, tn - rise(j - 1) + leave(j - 1), rise(j + 1) - tn + leave(j + 1), sag(j));
        gl.drawElements(gl.TRIANGLES, GN * GN * 6, gl.UNSIGNED_SHORT, 0);
      });
      // straight from weight to weight but for its own; it ripples as it is towed, except on the paper, between a
      // photograph's own two pegs
      const hh = 3.609 * MM, turn = 211.2 * MM, X = [], Y = [];
      for (let j = 0; j < n - 1; j++) {
        const d = gap(j), m = Math.max(2, Math.ceil(d / 12)), sg = sag(j), rp2 = j % 2 ? 0 : 5.5 * k0 * sp * Math.min(1, d / (260 * k0));
        for (let i = j ? 1 : 0; i <= m; i++) { const q = i / m, x = mix(QX[j], QX[j + 1], q); X.push(x); Y.push(mix(QY[j], QY[j + 1], q) + sg * 4 * q * (1 - q) + rp2 * Math.sin((x - xr) / (46 * k0) + clk * 16) * Math.sin(Math.PI * q)); }
      }
      let pa = null, pb = null;
      X.forEach((x, i) => {
        const a = Math.max(0, i - 1), b = Math.min(X.length - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l * hh, ny = dx / l * hh, tu = (x - xr) / turn;
        const qa = [x - nx, Y[i] - ny, 1, tu, 0, 1], qb = [x + nx, Y[i] + ny, 1, tu, 1, 1];
        if (i) quad(pa, qa, pb, qb); pa = qa; pb = qb;
      });
    }
    if (between) { between(); over(); }
    const nT = vn / 6, k = MM * PEG;
    for (const { at } of st) for (const s of at) if (s.pegged) for (const e of [0, 1]) {
      const { o } = s, a = PEGS[o.i][e] * RAD + s.ph, c = Math.cos(a), d = Math.sin(a), X = s.x + (e ? 1 : -1) * o.a * Math.cos(s.ph), Y = s.y + (e ? 1 : -1) * o.a * Math.sin(s.ph), ct = Math.cos(s.th * .8), st2 = Math.sin(s.th * .8), vi = (o.i * 2 + e * 3) % 4;
      const q = (x, y, uu, v) => [X + x * c - y * ct * d, Y + x * d + y * ct * c, 2 + y * st2, (vi * 128 + 4 + uu * 120) / 512, v, 1], y0 = -22.7 * k, y1 = 10.3 * k;
      quad(q(-5 * k, y0, 0, 0), q(5 * k, y0, 1, 0), q(-5 * k, y1, 0, 1), q(5 * k, y1, 1, 1));
    }
    pieceOf(-.5); bind(0, tx.twine); gl.drawArrays(gl.TRIANGLES, 0, nT); bind(0, tx.pegs); gl.drawArrays(gl.TRIANGLES, nT, vn / 6 - nT);
  }

  /* ── the words ─────────────────────────────────────────────────── */
  // The title comes up word by word from under its own line. What is written on the photographs is drawn on their paper;
  // the page's own words lie over it, clear, to be selected, copied and read out.
  let titleT = null, skyT = '', lineOn = null;
  function wordsAt(x, st) {
    const t = clamp(x - T.words, 0, 1);
    if (t !== titleT) {
      titleT = t;
      title.style.visibility = t > 0 ? 'visible' : 'hidden';
      words.forEach((w, i) => { const q = eOut(span(t - i * .035, 0, .36), 3.4); w.style.visibility = q > 0 ? '' : 'hidden'; w.style.transform = q >= 1 ? '' : `translateY(${((1 - q) * 130).toFixed(2)}%)`; });
    }
    const show = !!st && x > tOut - .12;
    if (show !== lineOn) { lineOn = show; section.classList.toggle('is-in', show); }
    if (!show) return;
    for (const { at } of st) for (const s of at) {
      const { o } = s, v = 1 - CAP / 2 / o.h, c0 = seen(s, .5, v), a = seen(s, .84, v), a0 = seen(s, .16, v), b = seen(s, .5, v + .05), ux = .68 * o.w, uy = .05 * o.h, r = o.r * RAD, c = Math.cos(r), n = Math.sin(r);
      const m = [(a[0] - a0[0]) / ux, (a[1] - a0[1]) / ux, (b[0] - c0[0]) / uy, (b[1] - c0[1]) / uy], x0 = (c0[0] * 2 + a[0] + a0[0]) / 4, y0 = (c0[1] * 2 + a[1] + a0[1]) / 4;
      o.p.style.transform = `matrix(${[m[0] * c + m[2] * n, m[1] * c + m[3] * n, m[2] * c - m[0] * n, m[3] * c - m[1] * n, x0 - o.w / 2, y0 - o.h + CAP / 2].map((z) => z.toFixed(4)).join()})`;
    }
  }

  // What the window is drawn on: the canvas, or on a slow card, while the film moves, a smaller surface laid over it when done.
  let out = { w: 1, h: 1 };
  function onto(slow) {
    if (slow) { const w = Math.round(canvas.width * win.ease), h = Math.round(canvas.height * win.ease); if (!fbo.low || fbo.low.w !== w || fbo.low.h !== h) { drop(fbo.low); fbo.low = layer(w, h, false); } }
    out = slow ? fbo.low : { w: canvas.width, h: canvas.height, r: null };
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.r); gl.viewport(0, 0, out.w, out.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  function done() { if (!out.r) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, out.r); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, out.w, out.h, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  /* ── a frame ───────────────────────────────────────────────────── */
  let last = null, shown = null;                          // shown: what the window has on it, once the line hangs still
  // The scene's own time: the film's playhead as far as its end, and then the clock's, to REST. Going back from there all of it
  // is played back in the playhead's time.
  let hold = 0, stretch = 1, tick = null, left = false;
  function sceneAt(x, clock) {
    if (tick === null || clock < tick || clock - tick > .25) hold = x >= END - 1e-6 ? clamp((clock - x) / pace, 0, REST - END) : 0;
    else if (x >= END - 1e-6) hold = Math.min(REST - END, hold + (clock - tick) / pace);
    if (x >= END - 1e-6) { tick = clock; stretch = 1 + hold / END; return END + hold; }
    if (x < .02 || tick === null) stretch = 1;
    tick = clock;
    return x * stretch;
  }
  function draw(film, clock, mx, my) {
    if (!on) { on = true; section.classList.add('is-on'); }
    const past = IN && IN.ready ? film - END : 0, t = past < 1e-3 ? 0 : past > IN.end - 1e-3 ? IN.end : past, cam = t > 0 ? IN.at(t) : null;
    if (t && last === null) hold = REST - END;             // (arriving straight there)
    const x = t > 0 ? END + hold : sceneAt(Math.min(film, END), clock);
    if (t > 0 && !left) leave(x);
    left = t > 0;
    const st = cam && cam.all ? null : lineAt(x, clock), still = cam && cam.all ? t >= IN.end : !t && !!st && LS.still === st;
    if (still && t) mx = my = 0;                          // (in the photograph the pointer moves nothing)
    if (still && shown && shown.x === film && Math.abs(shown.mx - mx) + Math.abs(shown.my - my) < 1e-3) return false;
    shown = still ? { x: film, mx, my } : null;
    if (IN) IN.words(t);
    if (cam) { into(ON + t, t, cam, st, mx, my, still); return !still; }
    if (VIEW !== V) back();
    const xp = last === null || Math.abs(x - last) > .06 ? x - 1 / 60 : last;
    last = x;
    const u = span(x, ...T.rise), r = ss(u), up = 1 - r, px = mx * r, py = my * r, { k } = L;
    // how far over their places the planes stand before the camera has risen
    const nY = L.y - L.near + LOW * r - up * (L.y - L.near + LAND.heath * k + 24) + py * 7, nX = L.x + px * 10, fY = L.y + LOW * r - up * .20 * H + py * 2, fX = L.x + px * 3, foot0 = nY + LAND.H * k;

    // first what is drawn off the window, so that the window itself is drawn in one go: a phone's card pays for each return to it
    fly(x, px, py);
    sendSheet();
    const lift = span(x, T.fly, T.fly + .20), by = (g) => SHUT * (along(x, g) - along(xp, g));
    if (lift < 1) { shadow(fbo.soft[2], mix(-22, 0, lift), 35 + 29 * lift); shadow(fbo.soft[3], 0, 11 + 23 * lift); }
    const P = plane(x, r, smear(by(kx), by(ky)));
    // (as fast as the photographs go, not the line's end: that goes on out of the window when they are where they stay)
    const go = st ? smear(SHUT * (ropes[0].slide(x) - ropes[0].slide(Math.max(xp, tIn))), 0) : null, LN = fbo.line;
    if (go && go[2]) { gl.bindFramebuffer(gl.FRAMEBUFFER, LN.r); gl.viewport(0, 0, LN.w, LN.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); hang(st); }

    onto(win.ease < 1 && x < END);                         // (what swings on its own clock is drawn whole on every card: it is being looked at)
    over();
    if (r > 0) {
      const wS = LAND.W * k * 1.012, ox = LAND.W * k * .006;
      gl.useProgram(pr.far.p); gl.uniform1i(pr.far.u.t, 0); bind(0, tx.far);
      rect(pr.far, fX - ox, fY + LAND.far * k, fX - ox + wS, fY + LAND.farFoot * k);
      const pines = (x0, x1) => {
        const { p, u: n } = pr.near; gl.useProgram(p); gl.uniform1i(n.t, 0); gl.uniform3fv(n.dark, DARK);
        gl.uniform1f(n.dusk, ss(span(x, .06, .24))); gl.uniform1f(n.lit, span(x, ...T.lit)); gl.uniform1f(n.zone, 1 - ss(span(foot0, H, H + wash * .92))); gl.uniform1f(n.foot, foot0); bind(0, tx.near);
        const a = Math.round(x0 * out.w / W); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, 0, Math.round(x1 * out.w / W) - a, out.h); rect(pr.near, nX - ox, nY + LAND.near * k, nX - ox + wS, foot0); gl.disable(gl.SCISSOR_TEST);
      };
      // (smeared, only over the rows they hang in)
      const photos = () => {
        if (!st) return; if (!go[2]) { hang(st); return; }
        const a = Math.min(...st.map((q) => Math.min(q.rp.y0, q.yr))) - 30 * MM, b = Math.max(...st.flatMap((q) => q.at.map((p) => p.y + p.o.h))) + 24, v = out.h / H, y = Math.max(0, Math.floor((H - b) * v));
        gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, out.w, Math.max(1, Math.ceil((H - a) * v) - y)); lay(LN, LN.w, LN.h, [0, 0, W, H], go); gl.disable(gl.SCISSOR_TEST);
      };
      // on a desktop the first photograph hangs in front of the pines at the left, the rest behind the nearest ones
      if (desk && st) { pines(0, NEAR0); photos(); pines(NEAR0, W); } else { photos(); pines(0, W); }
      if (foot0 < H) fill(0, foot0 - .6, W, H);
    } else fill(0, 0, W, H);
    if (lift < 1) { cast(fbo.soft[2], 36 + 44 * lift, .62 * (1 - lift)); cast(fbo.soft[3], 8 + 30 * lift, .28 * (1 - lift)); }
    if (P) lay(P.S, P.w, P.h, P.r, P.move);
    gl.bindVertexArray(null);
    done();

    const at = `translate(${skyAt[0].toFixed(2)}px, ${(skyAt[1] - up * (desk ? .07 * H + LOW : 0)).toFixed(2)}px)`;
    if (at !== skyT) { skyT = at; pane.style.transform = at; }
    wordsAt(x, st);
    return !still;
  }
  // the eye where it was before it went into the photograph, and the page's own pieces with it
  function back() { VIEW = V; EYE = [0, 0, PERSP]; title.style.transform = ''; skyT = ''; }
  // Into the last photograph, t seconds on: the camera goes in to it past the line, as start.js says (cam); once the print has
  // straightened (FLAT) the photograph itself is seen in its paper, and when the paper is out of the window, it alone.
  const FLAT = .11;
  function into(x, t, cam, st, mx, my, still, eve = 0, flies = true) {
    const xp = last === null || Math.abs(x - last) > .06 ? x - 1 / 60 : last, by = (g) => (xp < ON ? 0 : SHUT * (along(x, g) - along(xp, g))), hand = 1 - ss(span(t, 0, .15)), { k } = L;
    last = x;
    fly(x, mx * hand, my * hand);
    sendSheet();
    const P = flies ? plane(x, 1, smear(by(kx), by(ky))) : null;
    onto(win.ease < 1 && !still);
    over();
    title.style.visibility = cam.all ? 'hidden' : 'visible';     // (its sky is under the road's then, and stays there painted for the way back)
    if (cam.all) { VIEW = null; IN.draw(t, out, eve); } else {
      // The print's middle was at c and is at d, Z times as large, and so is the line it hangs on: seen by an eye straight in
      // front of where that is, that much nearer. What is on our side of it grows faster (z more than Z); what is far hardly
      // does, and goes over a little with the camera, never past its own edge.
      const { Z, from: c, to: d } = cam, near = (z) => [(X) => d[0] + (X - c[0]) * z, (Y) => d[1] + (Y - c[1]) * z];
      const afar = (z) => { const go = Math.sign(d[0] - c[0]) * Math.min(Math.abs(d[0] - c[0]), .96 * (z - 1) * (d[0] < c[0] ? W - c[0] : c[0])); return [(X) => c[0] + go + (X - c[0]) * z, (Y) => c[1] + (d[1] - c[1]) * .06 + (Y - c[1]) * z]; };
      EYE = [c[0] - W / 2 - (d[0] - W / 2) / Z, c[1] - H / 2 - (d[1] - H / 2) / Z, PERSP / Z]; VIEW = viewFrom(EYE, 20);
      const wS = LAND.W * k * 1.012, x0 = L.x - LAND.W * k * .006, yF = L.y + LOW, yN = L.y - L.near + LOW + my * 7, [fX, fY] = afar(Z ** .11), [nX, nY] = near(Z ** 1.12), foot0 = nY(yN + LAND.H * k);
      gl.useProgram(pr.far.p); gl.uniform1i(pr.far.u.t, 0); bind(0, tx.far);
      rect(pr.far, fX(x0 + mx * 3), fY(yF + LAND.far * k + my * 2), fX(x0 + wS + mx * 3), fY(yF + LAND.farFoot * k + my * 2));
      const pines = (from, to) => {
        const a = clamp(Math.round(from * out.w / W), 0, out.w), b = clamp(Math.round(to * out.w / W), 0, out.w), { p, u: n } = pr.near; if (b <= a) return;
        gl.useProgram(p); gl.uniform1i(n.t, 0); gl.uniform3fv(n.dark, DARK); gl.uniform1f(n.dusk, 1); gl.uniform1f(n.lit, 1); gl.uniform1f(n.zone, 0); gl.uniform1f(n.foot, foot0); bind(0, tx.near);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(a, 0, b - a, out.h); rect(pr.near, nX(x0 + mx * 10), nY(yN + LAND.near * k), nX(x0 + wS + mx * 10), foot0); gl.disable(gl.SCISSOR_TEST);
      };
      const line = () => hang(st, ss(span(t, 0, FLAT)), t < FLAT ? null : () => IN.draw(t, out));
      if (desk) { pines(0, nX(NEAR0)); line(); pines(nX(NEAR0), W); } else { line(); pines(0, W); }
      if (foot0 < H) fill(0, foot0 - .6, W, H);
      const zt = Z ** .92, [tX, tY] = near(zt), at = `translate(${skyAt[0].toFixed(2)}px, ${skyAt[1].toFixed(2)}px)`;
      title.style.transform = `translate(${(tX(titleAt[0]) - titleAt[0]).toFixed(1)}px, ${(tY(titleAt[1]) - titleAt[1]).toFixed(1)}px) scale(${zt.toFixed(4)})`;
      if (at !== skyT) { skyT = at; pane.style.transform = at; }        // the sky is too far away to come any nearer: it stands, and is not painted anew
    }
    if (P) lay(P.S, P.w, P.h, P.r, P.move, [mix(1, .50, eve), mix(1, .56, eve), mix(1, .74, eve)]);
    gl.bindVertexArray(null);
    done();
    lineOn = null; section.classList.remove('is-in');
  }
  function away(t, way, flies) {
    if (K4.way !== way) { K4 = way.map((k) => ({ ...k, l: Math.log(k.len / CL) })); K4.way = way; last = null; }
    into(OFF + t, IN.end, IN.at(IN.end), null, 0, 0, false, ss(span(t, 0, .50)), flies); shown = null;
  }
  // where the last photograph lies on its print: its picture's place in the window as the print hangs (x y w h), how large
  // it is on it (css px to half a px of the photograph) and the photograph's point at the picture's corner
  function spot() {
    const o = prints[3], im = pics[3], pw = o.w - 2 * B, ph = PHOTO, s = Math.max(pw / im.width, ph / im.height), cw = Math.min(im.width, Math.floor(pw / s)), ch = Math.min(im.height, Math.floor(ph / s)), q = 1350 / im.width;
    return { x: o.X - pw / 2, y: restY - OVER + B, w: pw, h: ph, s: pw / cw / q, u: Math.floor((im.width - cw) * o.at[0]) * q, v: 30 + Math.floor((im.height - ch) * o.at[1]) * q };
  }
  function hide() {
    if (!on) return;
    if (IN) IN.hide();
    if (VIEW !== V) back();
    on = false; last = shown = tick = null; LS = null; left = false;
    section.classList.remove('is-on', 'is-in'); titleT = lineOn = null;
    title.style.visibility = '';                          // hidden with the section
  }

  /* ── getting ready ─────────────────────────────────────────────── */
  let pics = [];
  // the section as the page had it: it is to stand as a still
  let gone = false;
  const quiet = async () => { await calm(); if (gone) throw new Error('gain: given up'); };
  function undo() {
    gone = true; hide(); if (IN) IN.undo(); IN = null;
    pane.remove(); canvas.remove();
    title.textContent = title.textContent; title.removeAttribute('style');
    items.forEach((el) => { el.removeAttribute('style'); el.querySelector('p').removeAttribute('style'); });
  }
  // First, while the hero's own pictures are on their way, all of it that needs none: its canvas, its programs, where everything
  // is in this window, and each thing drawn once, so that the card has it built before it is wanted.
  let opened = null, whenReady = null, tiny = 1, placed = false;
  function stage(w, laid) {
    win = w;
    title.innerHTML = title.textContent.trim().split(/\s+/).map((t) => `<span class="gain__w"><span>${t}</span></span>`).join(' ');
    words.push(...title.querySelectorAll('.gain__w > span'));
    section.prepend(pane);
    title.after(canvas);
    context();
    tops = new Float32Array(TOPS.length / 2).map((_, i) => parseInt(TOPS.slice(2 * i, 2 * i + 2), 36) / 1000);
    opened = (async () => {
      const soon = () => new Promise(requestAnimationFrame), built = gl.getExtension('KHR_parallel_shader_compile');
      if (built) while (Object.values(pr).some((q) => !gl.getProgramParameter(q.p, built.COMPLETION_STATUS_KHR))) await soon();
      for (const q of Object.values(pr)) { await soon(); settle(q); }
      await laid;
      // (drawn a twentieth of its size: it is the programs that take the time)
      const once = (x) => () => { draw(x, x, 0, 0); hide(); };
      for (const job of [() => { key = keyOf(win); placed = true; place(); }, () => { tiny = .05; size(); }, ...[.01, .3, .45, .62, .9, END].map(once), () => { tiny = 1; size(); }, once(.3)]) { await quiet(); job(); }
    })();
    opened.catch(() => {});
  }
  function load(w) { whenReady = make(w); return whenReady; }
  async function make(w) {
    // The larger pictures where the window has the pixels for them. The land and its plants come twice, small first: the full ones
    // take their places when they are in.
    const k = w.desk ? w.W / LAND.W : Math.max(w.H * 1.085 / LAND.H, w.W * 1.3 / LAND.W), set = LAND.W * k * w.dpr > 1900 ? 'd' : 'm', shot = w.W * w.dpr > 1300 ? '' : '-m', at = (n) => `gain/${n}.webp`;
    const take = (n, o) => send(gl, at(n), { sharp: true, ...o }).then((r) => { tx[n] = r.t; }), two = (n) => twice(gl, at(n + '-s'), at(`${n}-${set}`), { how: 'alpha', sharp: true }, (t) => { tx[n] = t; shown = null; });
    const image = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return im.decode().then(() => im); };
    sky.src = at('sky-' + set);
    const come = Promise.all([two('far'), two('near'), take('relief', { repeat: true }), take('twine', { how: 'alpha', repeat: true }), take('pegs', { how: 'alpha' }), take('shade'), take('knot', { how: 'alpha' }), sky.decode().catch(() => {})]); come.catch(() => {});
    const four = Promise.all(SHOTS.map((s) => image(at(`shot-${s.name}${shot}`)))); four.catch(() => {});
    await opened;
    pics = await four; await come;
    for (const job of [...cardsAsPaper, ...faces]) { await quiet(); job(); }
    ready = true;
  }
  const keyOf = (w) => JSON.stringify([w.W, w.H, w.foot, w.desk, w.card, w.frame]);
  function relay(w) {
    const same = keyOf(w) === key, px = win && w.dpr === win.dpr, had = sx;
    win = w;
    if (!placed || (same && px)) return;
    key = keyOf(w); shown = null;
    if (!same) { place(); room = null; titleT = null; skyT = ''; }
    size();
    // (fewer px for the same window, where the card is slow: what the papers have on them is more than enough)
    if (!same || sx > had * 1.01) { cardsAsPaper.forEach((f, i) => { if (i ? tx.evening : tx.course) f(); }); faces.forEach((f, i) => { if (tx['shot' + i]) f(); }); }
    if (IN && !same) IN.lay(win, spot());
  }
  // what comes after the line, on the same canvas (start.js): made once this stands
  async function follow(make, el, end) {
    const N = make({ gl, link, settle, send, twice, bind, calm, section: el, end }), come = N.fetch(win);
    come.catch(() => {});
    try { await whenReady; await N.load(win, spot(), come); } catch (e) { N.undo(); throw e; }
    N.lay(win, spot());                                   // (the window may have changed meanwhile)
    IN = N; shown = null;
  }

  return {
    get ready() { return ready; },
    get open() { return IN ? IN.open : 0; },               // when the last photograph is all of the window
    get still() { return IN && IN.still; },                // and how its still lies where it does at rest
    papers(i) { if (i ? tx.evening : tx.course) cardsAsPaper[i](); },     // (not painted yet, it will be from the postcard as it is by then)
    get perch() { const k = K3[K3.length - 1]; return { x: k.x, y: k.y, len: k.s * CL, f: k.f, n: k.n }; },
    get rise() { return IN.state().rise; },                // how far under its place the last stop's title comes up from
    away, stay() { K4 = []; last = shown = null; },
    stage, load, lay: relay, draw, hide, undo, follow,
    state: () => ({ W, H, foot, desk, LOW, L, K: K1, K2, K3, ropes, prints, next: IN && IN.state(), tIn, tOut, PHOTO, MM, CAP, box, still: !!(LS && LS.still), at: lineAt, seen, gl, canvas, titleFoot: title.offsetTop + title.offsetHeight, fbo: { plane: [fbo.plane.w, fbo.plane.h], small: [fbo.small.w, fbo.small.h], line: [fbo.line.w, fbo.line.h] } }),
  };
}
