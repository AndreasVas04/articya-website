/* ArtiCYa v2 — the orbit act: "What we do", seen from where all of it shows at once.
 *
 * The cloud that closes the hero is the cloud this act starts inside. The view climbs out of it
 * over the Atlantic, looking east along the Mediterranean; the Earth falls away until it is whole;
 * dusk crosses Europe and the cities come on; the view comes back down, and from Cyprus the
 * routes go out.
 *
 * One WebGL canvas, three programs, one composited surface:
 *   earth  a full-frame ray cast. Ground, a cloud shell above it (so the weather slides over the
 *          land and throws shadows on it), air on the limb, the terminator, city lights.
 *          Every map is NASA's (design/rebuild/tools/earth.py); nothing on the planet is drawn.
 *   arcs   ribbons from Cyprus, each with its track on the ground under it.
 *   marks  discs lying on the sphere where a route starts or lands.
 * Words are real text above the canvas.
 *
 * The routes carry no names and stand for no list: they say "across Europe", which is what the
 * organisation can vouch for.
 *
 * ?orbit=0.72 freezes the act at that point of its scroll and pins it to the window; &t=12 freezes
 * its clock. That is how a single moment is looked at.
 */
(() => {
  'use strict';

  const root = document.querySelector('[data-orbit]');
  if (!root) return;
  const stage = root.querySelector('.orbit__stage');
  const canvas = root.querySelector('.orbit__canvas');
  const stats = root.querySelector('.orbit__stats');
  const html = document.documentElement;
  const counts = Array.from(root.querySelectorAll('[data-count]'), (el) => ({ el, to: +el.dataset.count, shown: -1 }));

  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const query = new URLSearchParams(location.search);
  const frozen = query.has('orbit') ? +query.get('orbit') : null;
  const frozenT = query.has('t') ? +query.get('t') : null;

  const DEG = Math.PI / 180;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const mix = (a, b, t) => a + (b - a) * t;
  const ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  const geo = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // ── what the act knows ────────────────────────────────────────────
  const HOME = [35.13, 33.43];                            // Cyprus
  const PLACES = [                                        // where the routes land: across Europe, unnamed
    [38.7223, -9.1393], [40.4168, -3.7038], [41.9028, 12.4964], [37.9838, 23.7275], [52.52, 13.405],
    [52.2297, 21.0122], [44.4268, 26.1025], [42.6977, 23.3219], [47.4979, 19.0402], [50.0755, 14.4378],
    [48.1486, 17.1077], [46.0569, 14.5058], [45.815, 15.9819], [48.2082, 16.3738], [52.3676, 4.9041],
    [50.8503, 4.3517], [48.8566, 2.3522], [54.6872, 25.2797], [56.9496, 24.1052], [59.437, 24.7536],
  ];
  const REGION = [-30, 60, 20, 75];                       // the Europe tile: lon0, lon1, lat0, lat1
  const FOCAL = 1 / Math.tan(20 * DEG);                   // a 40° lens, measured top to bottom
  const SUN_LAT = 20;                                     // July, like the day map

  // The score, in shares of the pinned scroll.
  const S = {
    clear: [0, .15],        // the cloud thins and falls away below
    pull: [0, .37],         // out, until the planet is whole
    dark: .12,              // from here the bar reads light on dark
    title: .27, lead: .31,
    copyOut: .52,
    push: [.50, .69],       // back down over Europe
    home: .52,              // Cyprus lights up
    stats: .655,
    routes: [.655, .945],
    sun: [-72, -118],       // the longitude the sun stands over: late afternoon in Portugal → night over Europe
    foot: [.955, 1],        // the lower edge gives way to space as the act lets go
  };
  const ARC_SHARE = .36;    // how much of the routes' beat one route takes to fly

  const home = geo(HOME[0], HOME[1]);
  const places = PLACES.map(([la, lo]) => { const v = geo(la, lo); return { v, w: Math.acos(clamp(dot(v, home), -1, 1)) }; })
    .sort((a, b) => a.w - b.w);                           // the nearest lands first: the fan opens outward
  const N = places.length;

  // ── geometry ──────────────────────────────────────────────────────
  let W = 0, Hh = 0, dpr = 1, desk = false, K = [], top = 0, travel = 1, thrift = 1, statsTop = 0;
  const altFor = (r) => Math.sqrt(1 + (FOCAL / r) * (FOCAL / r)) - 1;   // the height at which the disc's radius is r half-heights

  // Three places the camera stands. cx, cy: where the Earth's centre falls in the frame (-1..1).
  function poses() {
    const a = W / Hh;
    if (desk) {
      const r1 = clamp(.40 * a, .50, .66), r2 = clamp(.80 * a, .90, 1.30);
      return [
        { lat: 38.5, lon: -17, alt: .50, head: 78, pitch: 33, cx: 0, cy: -FOCAL * Math.tan(33 * DEG) },
        { lat: 45, lon: 11, alt: altFor(r1), head: 0, pitch: 0, cx: .32, cy: -.05 },
        { lat: 43, lon: 21, alt: altFor(r2), head: 0, pitch: 9, cx: r2 / a - .58, cy: -.10 },
      ];
    }
    const r1 = Math.min(.45, .80 * a), r2 = clamp(1.54 * a, .62, 1.0);
    const rest = r2 - 1 + 2 * (Hh - statsTop + 30) / Hh;            // on a phone the planet's lower limb stops clear of the numbers under it
    return [
      { lat: 38.5, lon: -15, alt: .56, head: 76, pitch: 29, cx: 0, cy: -FOCAL * Math.tan(29 * DEG) },
      { lat: 45, lon: 11, alt: altFor(r1), head: 0, pitch: 0, cx: 0, cy: -.46 },
      { lat: 43, lon: 19, alt: altFor(r2), head: 0, pitch: 9, cx: 0, cy: rest },
    ];
  }
  const between = (A, B, t) => ({
    lat: mix(A.lat, B.lat, t), lon: mix(A.lon, B.lon, t), alt: Math.exp(mix(Math.log(A.alt), Math.log(B.alt), t)),
    head: mix(A.head, B.head, t), pitch: mix(A.pitch, B.pitch, t), cx: mix(A.cx, B.cx, t), cy: mix(A.cy, B.cy, t),
  });
  function poseAt(p) {
    const b = ease((p - S.push[0]) / (S.push[1] - S.push[0]));
    const k = b > 0 ? between(K[1], K[2], b) : between(K[0], K[1], ease((p - S.pull[0]) / (S.pull[1] - S.pull[0])));
    // once whole, the planet keeps turning under the view; over the routes the view follows them west
    k.lon -= 2 * clamp((p - S.pull[1]) / (S.push[0] - S.pull[1]), 0, 1) + 4 * clamp((p - S.push[1]) / (1 - S.push[1]), 0, 1);
    const lean = ss((p - S.dark) / .1);                              // not while the cloud is still parting
    k.lon += mx * 1.5 * lean;
    k.lat -= my * 1.0 * lean;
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
    return { pos: [s[0] * d, s[1] * d, s[2] * d], r, u, f, alt: k.alt, lens: [FOCAL, k.cx * (W / Hh), k.cy + FOCAL * Math.tan(k.pitch * DEG)] };
  }

  function layout() {
    W = stage.clientWidth;
    Hh = stage.clientHeight;
    desk = mqDesk.matches;
    statsTop = stats.offsetTop;
    K = poses();
    const cap = fine ? 5.2e6 : 3.4e6;                     // the ray cast runs per pixel: the frame is held to a budget
    dpr = Math.min(window.devicePixelRatio || 1, fine ? 2 : 3, Math.sqrt(cap / Math.max(1, W * Hh))) * thrift;
    const cw = Math.round(W * dpr), ch = Math.round(Hh * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    top = root.offsetTop;
    travel = Math.max(1, root.offsetHeight - Hh);
  }

  // ── scroll ────────────────────────────────────────────────────────
  let pT = 0, p = 0, pinned = false, inAct = false, arriving = false, near = false;
  let mxT = 0, myT = 0, mx = 0, my = 0;
  function readScroll() {
    const y = window.scrollY;
    if (frozen != null) { pT = clamp(frozen, 0, 1); pinned = true; inAct = true; arriving = true; near = true; return; }
    const raw = clamp((y - top) / travel, 0, 1);
    // reduced motion: two still frames, the whole planet and Europe by night, and a cut between them
    pT = reduce ? (raw < .5 ? .46 : 1) : raw;
    pinned = y >= top - 1;
    inAct = pinned && y <= top + travel + 2;
    arriving = y > top - Hh && y <= top + travel + 2;      // from the moment the hero starts to leave
    near = y > top - Hh * 2.4;
  }

  // ── GL ────────────────────────────────────────────────────────────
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
uniform vec4 uAir;      // clock (s), how far the weather has turned (rad), how far the cloud has cleared (0..1), climb
uniform vec4 uTone;     // exposure, how far the foot has gone to space, unused, unused
uniform sampler2D uGDay, uEDay, uGNight, uENight, uCloud, uNoise;
out vec4 o;

const float PI = 3.141592653589793;
const float RC = 1.006;                       // the cloud shell: high enough to slide over the land as the view moves
const vec3 CLOUD = vec3(.9451, .9608, .9804); // --cloud: the ground of the hero's last frame
const vec3 SPACE = vec3(.0196, .0314, .0471); // --space

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

float cloudMap(vec3 p, float soft) {
  vec2 l = vec2(atan(p.x, p.z) + uAir.y, asin(clamp(p.y, -1., 1.)));
  return texture(uCloud, vec2(l.x / (2. * PI) + .5, .5 - l.y / PI), soft).r;
}

float cloudAt(vec3 p) {
  vec2 l = vec2(atan(p.x, p.z) + uAir.y, asin(clamp(p.y, -1., 1.)));
  float c = texture(uCloud, vec2(l.x / (2. * PI) + .5, .5 - l.y / PI), .9).r;   // read a little soft: the map's own pixels must not show
  vec2 d = vec2(l.x * cos(l.y), l.y) * 11.;   // and given an edge finer than the map has, so it holds from low down
  float n = texture(uNoise, d).r * .5 + texture(uNoise, d * 3.3 + .37).g * .3 + texture(uNoise, d * 9.1 + .11).r * .2;
  return clamp(c + (n - .5) * .62 * smoothstep(.03, .30, c) * (1. - smoothstep(.78, 1., c)), 0., 1.);
}

vec3 sunThrough(float mu) {                   // sunlight after the air it has crossed: white high up, ember at the horizon
  return exp(-vec3(.012, .032, .075) / max(mu + .045, .012));
}

vec3 airColour(float mu) {                    // what the air scatters at this angle to the sun
  float lit = smoothstep(-.20, .10, mu);
  float dusk = exp(-pow((mu + .02) / .075, 2.));
  return mix(vec3(.17, .43, 1.), vec3(1., .45, .20), dusk * .7) * lit;
}

void main() {
  vec2 q = gl_FragCoord.xy / uRes * 2. - 1.;
  vec2 sp = vec2(q.x * uRes.x / uRes.y, q.y);

  // ── the cloud the act starts inside. It is not torn open: it thins, the way cloud does when you climb out of it,
  //    in two depths that sink at different rates.
  float clear = uAir.z;
  float veil = 0.;
  vec3 veilC = CLOUD;
  if (clear < 1.) {
    float tau = -1.7 * log(max(clear, 1e-5));              // how thick it still is
    vec2 w1 = sp * .19 + vec2(.13 + uAir.x * .003, uAir.w * .55);
    vec2 w2 = sp * .47 + vec2(.61 - uAir.x * .005, uAir.w * 1.25 + .3);
    float n1 = texture(uNoise, w1).g;                       // the bank, broad
    float n2 = texture(uNoise, w2).r * .65 + texture(uNoise, w2 * 2.6 + .4).r * .35;   // the wisps nearer the eye
    float thick = exp(2.8 * (n1 - .5) + 1.9 * (n2 - .5) - .6 * sp.y);   // thicker below: the top of the frame opens first
    veil = mix(1., 1. - exp(-tau * thick), smoothstep(0., .14, clear));
    float up = texture(uNoise, w2 + vec2(0., .03)).r - texture(uNoise, w2).r;           // lit from above
    veilC = mix(CLOUD, vec3(.74, .81, .92), clamp(.5 - up * 6., 0., 1.) * .45 * smoothstep(.02, .3, clear));
    if (veil > .998) { o = vec4(veilC, 1.); return; }
  }

  // ── the ray ──
  vec3 ro = uCam;
  vec3 rd = normalize(uF * uLens.x + uR * (sp.x - uLens.y) + uU * (sp.y - uLens.z));
  float b = dot(ro, rd), cc = dot(ro, ro);
  float tca = -b;
  float disc = b * b - (cc - 1.);
  float dmin = sqrt(max(cc - b * b, 0.));      // how close the ray passes to the centre
  float px = 2. / (uRes.y * uLens.x);          // one pixel, as an angle
  float hit = clamp((1. - dmin) / (sqrt(cc - 1.) * px) + .5, 0., 1.) * step(0., tca);

  vec3 light = vec3(0.);
  if (dmin < 1.04 && tca > 0.) {
    vec3 n = normalize(ro + rd * (tca - sqrt(max(disc, 0.))));
    vec2 l = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.)));
    vec2 gu = vec2(l.x / (2. * PI) + .5, .5 - l.y / PI);
    vec2 eu = vec2((l.x - uReg.x) / (uReg.y - uReg.x), (uReg.w - l.y) / (uReg.w - uReg.z));
    vec2 ed = min(eu, 1. - eu);
    float em = smoothstep(0., .035, ed.x) * smoothstep(0., .055, ed.y);
    eu = clamp(eu, 0., 1.);
    vec3 day = mix(texture(uGDay, gu).rgb, texture(uEDay, eu).rgb, em);
    float lamp = mix(texture(uGNight, gu).r, texture(uENight, eu).r, em);
    float glow = mix(texture(uGNight, gu, 2.5).r, texture(uENight, eu, 3.5).r, em);
    lamp = pow(max(lamp - .022, 0.) / .978, 1.5);                  // as light, not as a picture of light: the map's near-black
    glow = pow(max(glow - .022, 0.) / .978, 1.5);                  // noise falls away and only what is lit stays
    vec3 dim = lin(mix(texture(uGDay, gu, 2.2).rgb, texture(uEDay, eu, 3.2).rgb, em));   // the same ground, read soft, for the dark

    float mu = dot(n, uSun);
    vec3 nC = normalize(ro + rd * (tca - sqrt(max(b * b - (cc - RC * RC), 0.))));
    float cl = cloudAt(nC);                                        // the weather along the line of sight
    float sh = cloudMap(normalize(n + (uSun - n * mu) * (.006 / max(mu, .14))), .9);   // and between this ground and the sun
    float sunC2 = smoothstep(-.075, .15, mu);                      // the weather is higher: it keeps the light a little longer
    cl = mix(cloudMap(nC, 3.4), cl, sunC2);                        // in the dark it is read soft: the map's own blocks would show
    float clA = smoothstep(.20, .62, cl) * .94;

    float sunUp = smoothstep(-.035, .17, mu);
    vec3 sunC = sunThrough(mu);
    vec3 alb = lin(day);
    float sea = smoothstep(0., .05, min(day.b - day.g - .01, day.b - day.r - .04));
    alb = mix(alb, alb * vec3(.74, .88, 1.10), sea * .6);

    vec3 g = alb * sunC * sunUp * 2.5 * (1. - .58 * smoothstep(.20, .62, sh) * sunUp);
    vec3 hv = normalize(uSun - rd);
    float nh = max(dot(n, hv), 0.);
    g += sunC * vec3(1., .86, .66) * sea * sunUp * (pow(nh, 520.) * .30 + pow(nh, 50.) * .025) * (1. - clA);    // the sun on the sea

    float night = 1. - smoothstep(-.17, .02, mu);
    g += dim * vec3(.26, .42, .90) * (.055 + .30 * smoothstep(-.20, .02, mu) * (1. - sunUp));   // blue hour, then a dim Earth: never black
    float live = .90 + .20 * texture(uNoise, gu * 310. + uAir.x * .013).r;   // towns are not steady: a slow shimmer
    g += (vec3(1., .70, .34) * lamp * 2.5 + vec3(1., .93, .76) * lamp * lamp * 1.9 + vec3(1., .52, .18) * glow * 1.5)
       * night * live * (1. - .45 * clA);

    vec3 cloudC = sunThrough(mu + .035) * sunC2 * 2.35 * (.70 + .30 * cl) + vec3(.20, .30, .56) * (.035 + .16 * smoothstep(-.20, .02, mu) * (1. - sunC2));
    g = mix(g, cloudC, clA * (.17 + .83 * sunC2));                 // by night the weather is a veil, not a lid

    float rim = pow(1. - max(dot(n, -rd), 0.), 2.4);               // air thickens toward the limb
    vec3 air = airColour(mu);
    g = g * (1. - .5 * rim * smoothstep(-.20, .10, mu)) + air * (.05 + 1.25 * rim);

    vec3 nL = normalize(ro + rd * tca);
    float alt = max(dmin - 1., 0.);
    float muL = dot(nL, uSun);
    vec3 halo = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
    light = mix(halo, g, hit);
  } else if (tca > 0.) {
    vec3 nL = normalize(ro + rd * tca);
    float alt = dmin - 1.;
    float muL = dot(nL, uSun);
    light = airColour(muL) * exp(-alt / .009) * 1.4 + vec3(.17, .43, 1.) * smoothstep(-.05, .30, muL) * exp(-alt / .05) * .20;
  }

  vec3 c = 1. - exp(-light * uTone.x);
  vec3 s0 = lin(SPACE);
  c = pow(s0 + c * (1. - s0), vec3(1. / 2.2));
  c = mix(c, SPACE, uTone.y * (1. - smoothstep(-.98, -.30, q.y)));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;   // against banding in the dark
  o = vec4(mix(c, veilC, veil), 1.);
}`;

  // A route's centre line, shared by the ribbon in the air and its track on the ground.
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
bool behind(vec3 P) {                          // is the planet between this point and the eye?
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
in vec4 aArc;                                  // route, place along it (0..1), side (-1/1), level (0 ground, 1 air)
uniform vec3 uHome;
uniform vec3 uTo[${N}];
uniform vec2 uFly[${N}];                       // how far the head has flown (0..1), how high the route stands
uniform vec4 uW;                               // half-width in px, strength, how fast the trail dims, unused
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
  float h = uFly[i].y * aArc.w;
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
  vK = vec4(t, aArc.z, aArc.w, uFly[i].x);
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
  float ends = smoothstep(0., .30, t) * .78 + .22 * smoothstep(0., .03, t);
  vec3 c;
  float a;
  if (vK.z > .5) {
    float tip = exp(-pow((head - t) * 90., 2.)) * step(head, .995);        // the head itself, while it is still flying
    a = (exp(-px * px / 1.2) + .26 * exp(-px * px / 14.)) * (.36 + .64 * lit) * ends + tip * exp(-px * px / 5.) * .9;
    c = mix(vec3(.957, .827, .369), vec3(1., .97, .84), lit * .75);
  } else {
    a = .075 * exp(-px * px / 30.) * smoothstep(0., .12, t);   // the track on the ground: what the height is read against
    c = vec3(.957, .70, .28);
  }
  o = vec4(c * a * uW.y, 1.);
}`;

  const VS_MARK = `#version 300 es
precision highp float;
in vec3 aMark;                                 // which mark (0 is home), corner x, corner y
uniform vec3 uAt[${N + 1}];
uniform float uOn[${N + 1}];                   // 0 not yet, 0..1 landing, >1 landed
uniform vec2 uSize;                            // a mark's radius on the sphere (rad), home's scale
${GLSL_VIEW}
out vec3 vP;
out vec4 vM;
void main() {
  int i = int(aMark.x + .5);
  vec3 m = uAt[i];
  vec3 e = normalize(cross(vec3(0., 1., 0.), m));
  vec3 n = cross(m, e);
  float r = uSize.x * (i == 0 ? uSize.y : 1.);
  vec3 P = m * 1.0035 + (e * aMark.y + n * aMark.z) * r;
  gl_Position = vec4(project(P), 0., 1.);
  vP = P;
  vM = vec4(aMark.yz, uOn[i], aMark.x);
}`;
  const FS_MARK = `#version 300 es
precision highp float;
in vec3 vP;
in vec4 vM;
uniform float uClock;
${GLSL_HIDE}
out vec4 o;
void main() {
  float on = vM.z;
  float r = length(vM.xy);
  if (on <= 0. || r > 1.) discard;
  if (behind(vP)) discard;
  float land = clamp(on, 0., 1.);
  float core = exp(-pow(r / .15, 2.)) * smoothstep(.45, 1., land);
  float ring = (1. - land) * step(.001, land) * exp(-pow((r - land * .9) / .07, 2.));      // the landing, once
  float ph = fract(uClock * .26 + vM.w * .371);
  float beat = step(1., on) * (1. - ph) * (1. - ph) * exp(-pow((r - ph * .88) / .05, 2.)) * .30;   // then it keeps time
  float a = core * 1.25 + ring * .9 + beat;
  o = vec4(vec3(.957, .827, .369) * a + vec3(1., .97, .86) * core * .7, 1.);
}`;

  let gl = null, isGL2 = false, prog = {}, buf = {}, tex = {}, ready = false, texReady = false, readyAt = 0;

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
      gl.shaderSource(s, isGL2 ? src : down(src, type === gl.FRAGMENT_SHADER));
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram();
    const a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(pr, a); gl.attachShader(pr, b);
    attribs.forEach((name, i) => gl.bindAttribLocation(pr, i, name));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      console.error('orbit:', gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(pr));
      return null;
    }
    const u = {};
    const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(pr, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(pr, name); }
    return { pr, u };
  }

  function initGL() {
    const opts = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts);
    isGL2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', opts);
    if (!gl) return false;
    prog.earth = program(VS_QUAD, FS_EARTH, ['aP']);
    prog.arc = program(VS_ARC, FS_ARC, ['aArc']);
    prog.mark = program(VS_MARK, FS_MARK, ['aMark']);
    if (!prog.earth || !prog.arc || !prog.mark) return false;

    buf.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const SEG = 64, arc = [];
    for (let lev = 0; lev < 2; lev++) for (let i = 0; i < N; i++) for (let s = 0; s < SEG; s++) {
      const a = s / SEG, b = (s + 1) / SEG;
      arc.push(i, a, -1, lev, i, a, 1, lev, i, b, -1, lev, i, b, -1, lev, i, a, 1, lev, i, b, 1, lev);
    }
    buf.arc = gl.createBuffer();
    buf.arcN = N * SEG * 6;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.arc);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arc), gl.STATIC_DRAW);

    const mark = [];
    for (let i = 0; i <= N; i++) mark.push(i, -1, -1, i, 1, -1, i, -1, 1, i, -1, 1, i, 1, -1, i, 1, 1);
    buf.mark = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mark);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mark), gl.STATIC_DRAW);

    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    return true;
  }

  function upload(img, wrapS) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapS === gl.REPEAT && img.width === img.height ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }

  // ── state ─────────────────────────────────────────────────────────
  const flags = {};
  const flag = (el, name, on) => { if (flags[name] === on) return; flags[name] = on; el.classList.toggle(name, on); };
  const after = (name, at) => p > at - (flags[name] ? .012 : 0);     // a little give, so a resting scroll does not flicker a state

  let countAt = 0, counting = false;
  function step(now) {
    const k = fine && !reduce && frozen == null ? .16 : 1;            // a wheel is smoothed; a finger is followed
    p += (pT - p) * k;
    if (Math.abs(pT - p) < 2e-4) p = pT;
    mx += (mxT - mx) * .05;
    my += (myT - my) * .05;

    flag(root, 'is-title', after('is-title', S.title));
    flag(root, 'is-lead', after('is-lead', S.lead));
    flag(root, 'is-copy-out', after('is-copy-out', S.copyOut));
    flag(root, 'is-stats', after('is-stats', S.stats));
    // The bar stays away from the hero's exit until the cloud has parted, and comes back light on dark: it is never
    // an opaque bar over the canvas. It steps aside again once the planet takes the frame, where it would sit on
    // daylit cloud, and is back when the act lets go.
    flag(html, 'is-orbit-rise', arriving && (p < S.dark || p > S.push[0] + .012));
    flag(html, 'is-orbit-dark', pinned && p >= S.dark);

    // The numbers keep their own clock, like the words: once shown they always arrive at what is true, however far
    // the scroll has gone. A number tied to the scroll would read "13+ projects" to anyone who stopped there.
    if (!flags['is-stats']) countAt = 0;
    else if (!countAt) countAt = now + 160;
    const x = reduce || frozen != null ? 1 : countAt ? clamp((now - countAt) / 1500, 0, 1) : 1;
    const shown = 1 - Math.pow(1 - x, 3);
    counting = countAt > 0 && x < 1;
    for (const c of counts) {
      const v = Math.round(c.to * shown);
      if (v !== c.shown) { c.shown = v; c.el.textContent = v; }
    }
  }

  // ── draw ──────────────────────────────────────────────────────────
  const t0 = performance.now();
  const fly = new Float32Array(N * 2), toV = new Float32Array(N * 3), atV = new Float32Array((N + 1) * 3), on = new Float32Array(N + 1);
  places.forEach((pl, i) => { toV.set(pl.v, i * 3); atV.set(pl.v, (i + 1) * 3); fly[i * 2 + 1] = .022 + .21 * pl.w; });
  atV.set(home, 0);

  function view(pr, cam) {
    gl.uniform3fv(pr.u.uCam, cam.pos);
    if (pr.u.uR) { gl.uniform3fv(pr.u.uR, cam.r); gl.uniform3fv(pr.u.uU, cam.u); gl.uniform3fv(pr.u.uF, cam.f); gl.uniform3fv(pr.u.uLens, cam.lens); }
    if (pr.u.uRes) gl.uniform2f(pr.u.uRes, canvas.width, canvas.height);
  }

  function draw(now) {
    const clock = frozenT != null ? frozenT : reduce ? 0 : (now - t0) / 1000;
    // the cloud holds until the maps are in, then lets go at its own pace wherever the scroll already is
    const held = texReady ? clamp((now - readyAt) / 900, 0, 1) : 0;
    const cx = clamp((p - S.clear[0]) / (S.clear[1] - S.clear[0]), 0, 1);
    const clear = reduce ? 1 : Math.min(1 - (1 - cx) * (1 - cx), frozen != null ? 1 : held);   // it starts to thin with the first pixels of scroll

    gl.viewport(0, 0, canvas.width, canvas.height);
    if (!texReady || clear <= 0) {
      gl.clearColor(241 / 255, 245 / 255, 250 / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    const cam = camera(poseAt(p));
    const sun = geo(SUN_LAT, mix(S.sun[0], S.sun[1], p));

    let pr = prog.earth;
    gl.useProgram(pr.pr);
    gl.disable(gl.BLEND);
    view(pr, cam);
    gl.uniform3fv(pr.u.uSun, sun);
    gl.uniform4f(pr.u.uReg, REGION[0] * DEG, REGION[1] * DEG, REGION[2] * DEG, REGION[3] * DEG);
    gl.uniform4f(pr.u.uAir, clock, (-.42 + clock * .0011) % (2 * Math.PI), clear, p * 3.2);
    gl.uniform4f(pr.u.uTone, 1.15, ss((p - S.foot[0]) / (S.foot[1] - S.foot[0])), 0, 0);
    ['uGDay', 'uEDay', 'uGNight', 'uENight', 'uCloud', 'uNoise'].forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[name]);
      gl.uniform1i(pr.u[name], i);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const homeOn = ss((p - S.home) / .05);
    if (homeOn <= 0) return;
    const q = clamp((p - S.routes[0]) / (S.routes[1] - S.routes[0]), 0, 1);
    for (let i = 0; i < N; i++) {
      const x = (q - (i / (N - 1)) * (1 - ARC_SHARE)) / ARC_SHARE;
      const m = (x - .84) / .34;                             // a mark lands as its route arrives
      fly[i * 2] = reduce ? 1 : ease(x);
      on[i + 1] = reduce ? 2 : m <= 0 ? 0 : m < 1 ? m : 2;
    }
    on[0] = homeOn >= 1 ? 2 : homeOn;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);                           // light adds to what is under it

    if (q > 0 || reduce) {
      pr = prog.arc;
      gl.useProgram(pr.pr);
      view(pr, cam);
      gl.uniform3fv(pr.u.uHome, home);
      gl.uniform3fv(pr.u.uTo, toV);
      gl.uniform2fv(pr.u.uFly, fly);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.arc);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      const thin = desk ? 1 : .78;                           // a phone's frame is a third as wide: the lines are drawn finer
      gl.uniform4f(pr.u.uW, 9 * dpr * thin, 1, 2.6, dpr * thin);
      gl.drawArrays(gl.TRIANGLES, 0, buf.arcN);             // the tracks on the ground first
      gl.uniform4f(pr.u.uW, 7 * dpr * thin, 1, 2.6, dpr * thin);
      gl.drawArrays(gl.TRIANGLES, buf.arcN, buf.arcN);      // then the routes over them
    }

    pr = prog.mark;
    gl.useProgram(pr.pr);
    view(pr, cam);
    gl.uniform3fv(pr.u.uAt, atV);
    gl.uniform1fv(pr.u.uOn, on);
    gl.uniform1f(pr.u.uClock, clock);
    gl.uniform2f(pr.u.uSize, (desk ? 20 : 14) / (FOCAL / cam.alt * Hh / 2), 1.7);   // about 20 px on screen (14 on a phone), whatever the height
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.mark);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, (N + 1) * 6);
  }

  // ── the loop: runs while the act is on screen ─────────────────────
  let raf = 0, visible = false, idle = 0, last = 0;
  const pace = [];
  function tick(now) {
    raf = 0;
    const was = p;
    step(now);
    const moved = was !== p || p !== pT;
    const leaning = Math.abs(mxT - mx) > .002 || Math.abs(myT - my) > .002;
    if (moved && texReady && last && now - readyAt > 1500) {
      pace.push(now - last);
      if (pace.length === 24) {
        const mid = pace.slice().sort((a, b) => a - b)[12];
        pace.length = 0;
        if (mid > 24 && thrift > .55) { thrift *= .8; layout(); }   // under ~42 frames a second while scrolling
      }
    } else if (!moved) pace.length = 0;
    last = now;
    idle = moved ? 0 : idle + 1;
    if (moved || leaning || idle % 2 === 1 || !texReady) draw(now);   // at rest the clock still runs, at half the rate
    if (visible && ready && (!reduce || moved || counting) && frozen == null) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && visible && ready) raf = requestAnimationFrame(tick); };

  // ── the maps: fetched while the hero plays, sent to the card as the act nears ──
  const load = (src) => new Promise((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.fetchPriority = 'low';                                 // the hero's planes go first
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
  let images = null, fetching = false;
  function fetchMaps() {
    if (fetching) return;
    fetching = true;
    const big = W * dpr > 1300 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
    const m = big ? '' : '-m';
    Promise.all(['earth/g-day.webp', `earth/eu-day${m}.webp`, 'earth/g-night.webp', `earth/eu-night${m}.webp`, 'earth/g-cloud.webp', 'noise.png'].map(load))
      .then((list) => { images = list; sendMaps(); })
      .catch(() => { ready = false; root.classList.remove('is-act'); });
  }
  function sendMaps() {
    if (!images || texReady || !(near || frozen != null)) return;
    const names = ['uGDay', 'uEDay', 'uGNight', 'uENight', 'uCloud', 'uNoise'];
    const next = names.findIndex((nm) => !tex[nm]);
    if (next < 0) {
      texReady = true;
      readyAt = performance.now();
      window.__orbit = { ready: true, state: () => ({ p, pT, dpr, thrift, w: canvas.width, h: canvas.height, gl2: isGL2 }) };   // for the checks in design/rebuild
      wake();
      if (frozen != null) { p = pT; step(readyAt); draw(readyAt); }
      return;
    }
    const nm = names[next];
    const wrap = nm === 'uEDay' || nm === 'uENight' ? gl.CLAMP_TO_EDGE : gl.REPEAT;
    tex[nm] = upload(images[next], wrap);
    requestAnimationFrame(sendMaps);                         // one map a frame: no single frame carries them all
  }

  // ── wiring ────────────────────────────────────────────────────────
  if (!initGL()) {
    // Without WebGL the section stays as the stylesheet lays it out, a still under the words. The bar still has to
    // know it is over a dark ground.
    const bar = () => flag(html, 'is-orbit-dark', window.scrollY > root.offsetTop - 64);
    window.addEventListener('scroll', bar, { passive: true });
    bar();
    return;
  }
  root.classList.add('is-act');
  ready = true;
  if (frozen != null) html.classList.add('is-orbit-frozen');
  layout();
  readScroll();
  p = pT;

  if (document.readyState === 'complete') setTimeout(fetchMaps, 1200);
  else window.addEventListener('load', () => setTimeout(fetchMaps, 1200), { once: true });

  window.addEventListener('scroll', () => { readScroll(); if (near) { fetchMaps(); sendMaps(); } wake(); }, { passive: true });
  if (fine && !reduce && frozen == null) window.addEventListener('pointermove', (ev) => {
    mxT = clamp(ev.clientX / window.innerWidth * 2 - 1, -1, 1);
    myT = clamp(ev.clientY / window.innerHeight * 2 - 1, -1, 1);
  }, { passive: true });
  new ResizeObserver(() => { layout(); readScroll(); wake(); if (frozen != null && texReady) { p = pT; step(performance.now()); draw(performance.now()); } }).observe(stage);
  mqDesk.addEventListener('change', () => { layout(); readScroll(); wake(); });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) { fetchMaps(); sendMaps(); } wake(); }, { rootMargin: '20% 0px' }).observe(root);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); ready = false; texReady = false; tex = {}; });
  canvas.addEventListener('webglcontextrestored', () => { if (initGL()) { ready = true; sendMaps(); wake(); } });
  if (near) { fetchMaps(); }
  step(performance.now());
})();
