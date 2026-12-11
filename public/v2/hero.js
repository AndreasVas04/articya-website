/* ArtiCYa v2 — the hero's depth stage.
 *
 * One photograph (IMG_4585), cut into five planes whose colour pixels are the photograph's own.
 * Every plane is drawn into ONE WebGL canvas: the compositor sees a single surface however many
 * planes the scene has. The sky is a plain image under the title; the title is real text between
 * the sky and the canvas, so the mountains hide it for real.
 *
 * Planes only ever rise relative to the plane behind them. That is what keeps the scene free of
 * doubled edges without painting anything in: a nearer plane moving up can only cover more.
 * At rest the composite is the photograph.
 */
(() => {
  'use strict';

  const META = {
    W: 2880, H: 3840,
    planes: { far: [1278, 1760], ranges: [1310, 1760], valley: [1472, 2276], near: [1595, 3088], fern: [2247, 3840] },
    sky: { h: 1804, horizon: 1399 },
  };
  const ORDER = ['far', 'ranges', 'valley', 'near', 'fern'];

  // rise: how far each plane climbs over the pinned act, as a share of the stage height.
  // par:  pointer drift in px at the edge of the window (fine pointers only).
  const CFG = {
    // tilt: in the second half of the act the whole land comes up together — the view drops to the path and the people on it.
    // cloud: where the cloud bank's edge stands when the pin ends (share of the stage height) and how ragged it is.
    desk: { zoom: 1.02, focus: .5,  tilt: .31, cloud: .93, ragged: .12, rise: { far: .210, ranges: .245, valley: .310, near: .395, fern: .440 }, par: { far: 2, ranges: 3.5, valley: 5.5, near: 8, fern: 10 } },
    mob:  { zoom: 1.50, focus: .06, tilt: .35, cloud: .74, ragged: .09, rise: { far: .250, ranges: .285, valley: .345, near: .415, fern: .450 }, par: { far: 0, ranges: 0, valley: 0, near: 0, fern: 0 } },
  };
  const MIST = [
    // drawn in front of `after`; row is where it sits in the photograph; it only appears as the planes part
    { after: 'ranges', row: .428, width: .011, strength: .20, between: ['ranges', 'valley'] },
    { after: 'valley', row: .505, width: .030, strength: .13, between: ['valley', 'near'] },
  ];
  const CLOUD = [241 / 255, 245 / 255, 250 / 255];   // --cloud, the ground of the next section
  const HAZE = [228 / 255, 236 / 255, 245 / 255];

  const hero = document.querySelector('[data-hero]');
  if (!hero) return;
  const stage = hero.querySelector('.hero__stage');
  const canvas = hero.querySelector('.hero__canvas');
  const sky = hero.querySelector('.hero__sky');
  const cta = hero.querySelector('.hero__cta');
  const navEl = document.querySelector('.nav');

  const mqDesk = matchMedia('(min-width: 720px) and (min-aspect-ratio: 9/10)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3.2);

  // ── geometry ──────────────────────────────────────────────────────
  let W = 0, Hh = 0, dpr = 1, cfg = CFG.mob, scale = 1, ox = 0, oy = 0, heroTop = 0, travel = 1, deckBottom = 0, navBottom = 0;

  function layout() {
    W = stage.clientWidth;
    Hh = stage.clientHeight;
    cfg = mqDesk.matches ? CFG.desk : CFG.mob;
    const ridge = parseFloat(getComputedStyle(hero).getPropertyValue('--ridge')) || .66;

    scale = (W * cfg.zoom) / META.W;                       // css px per photograph px
    // the land must still reach under the cloud bank when every plane has finished rising, whatever the window's shape
    const reach = (cfg.cloud + cfg.ragged / 2 + .02 + cfg.rise.fern + cfg.tilt - ridge) * Hh / (META.H - META.sky.horizon);
    scale = Math.max(scale, reach);
    ox = -(META.W * scale - W) * cfg.focus;
    oy = ridge * Hh - META.sky.horizon * scale;

    // the sky shares the land's scale whenever that covers the frame, so sky and land register exactly
    const need = Math.max(W / META.W, (ridge * Hh * 1.02) / META.sky.horizon);
    const sScale = Math.max(scale, need);
    const sx = sScale === scale ? ox : (W - META.W * sScale) / 2;
    const sy = ridge * Hh - META.sky.horizon * sScale;
    sky.style.width = META.W * sScale + 'px';
    sky.style.height = META.sky.h * sScale + 'px';
    sky.style.transform = `translate(${sx}px, ${sy}px)`;

    dpr = Math.min(window.devicePixelRatio || 1, mqDesk.matches ? 2 : 3);
    dpr *= Math.sqrt(Math.min(1, 9.5e6 / (W * Hh * dpr * dpr)));
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(Hh * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    deckBottom = cta ? cta.offsetTop + cta.offsetHeight : 0;   // the reading matter ends here, in stage px
    navBottom = navEl ? navEl.offsetHeight : 0;
    heroTop = hero.getBoundingClientRect().top + window.scrollY;
    travel = Math.max(1, hero.offsetHeight - Hh);
  }

  // ── state ─────────────────────────────────────────────────────────
  let pT = 0, p = 0, eT = 0, e = 0;          // pinned progress and exit slide, target and shown
  let mxT = 0, myT = 0, mx = 0, my = 0;      // pointer, -1..1
  let enter = reduce ? 1 : 0, enterAt = 0;   // the land's arrival, 0..1
  let ready = false, visible = true, raf = 0, deep = false, past = false, leaving = false, under = false;
  const t0 = performance.now();

  function readScroll() {
    if (reduce) { pT = 0; eT = 0; return; }             // no pinned act under reduced motion: the scene is a still
    const y = window.scrollY - heroTop;
    pT = clamp(y / travel, 0, 1);
    eT = clamp((y - travel) / Hh, 0, 1);
  }

  const lift = (k) => Hh * (cfg.rise[k] * (.5 * p + .5 * ss(p) + .10 * e) + cfg.tilt * ss((p - .42) / .58));
  const landEnter = () => (1 - easeOut(enter)) * .18 * Hh;

  function rect(k) {
    const [y0, y1] = META.planes[k];
    const par = cfg.par[k] * Math.min(1, W / 1440);
    return [
      ox + mx * par,
      oy + y0 * scale - lift(k) + landEnter() + my * par * .4,
      META.W * scale,
      (y1 - y0) * scale,
    ];
  }
  // The cloud bank follows its own timing, but never lets the bottom edge of the nearest plane show:
  // on tall, narrow windows the ferns lift clear of the frame before the pin ends, and the cloud is what is under them.
  const cloudEdge = () => {
    const [, fy, , fh] = rect('fern');
    const timed = Hh * (1.36 - (1.36 - cfg.cloud) * ss((p - .62) / .38) - .95 * e);
    return Math.min(timed, fy + fh - (cfg.ragged / 2 + .05) * Hh);
  };

  // ── drawing: WebGL, with a plain 2-D fallback ─────────────────────
  let gl = null, ctx2d = null, isGL2 = false, progPlane, progAir, quad, tex = {}, noiseTex = null, imgs = {};

  const VS = 'attribute vec2 a;uniform vec4 r;varying vec2 v;void main(){v=a;gl_Position=vec4(r.xy+a*r.zw,0.,1.);}';
  const FS_PLANE = 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}';
  const FS_AIR = [
    'precision highp float;varying vec2 v;uniform sampler2D n;uniform vec2 res;uniform vec3 col;',
    'uniform float time,mode,edge,soft,amp,band,bandw,strength;',
    'void main(){',
    ' vec2 px=v*res;vec2 q=vec2(v.x*res.x/res.y,v.y);',
    ' float n1=texture2D(n,q*vec2(.55,.9)+vec2(time*.006,-time*.002)).g;',
    ' float n2=texture2D(n,q*vec2(1.7,2.3)+vec2(-time*.011,time*.003)).b;',
    ' float f=n1*.68+n2*.32;float a;',
    ' if(mode<.5){float ed=edge+(f-.5)*amp;a=smoothstep(ed-soft,ed+soft,px.y);',
    '  a=max(a,.5*smoothstep(.56,.86,n1)*smoothstep(ed-5.*soft,ed,px.y));}',
    ' else{float d=(px.y-band)/bandw;a=strength*exp(-d*d)*smoothstep(.34,.78,f);}',
    ' gl_FragColor=vec4(col*a,a);}',
  ].join('\n');

  function compile(vs, fs) {
    const mk = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    const u = {};
    const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(pr, i); u[info.name] = gl.getUniformLocation(pr, info.name); }
    return { pr, u };
  }

  function upload(img, repeat) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (isGL2 || repeat) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }

  function initGL() {
    const opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl2', opts);
    isGL2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', opts);
    if (!gl) return false;
    try {
      progPlane = compile(VS, FS_PLANE);
      progAir = compile(VS, FS_AIR);
    } catch (err) { gl = null; return false; }
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    for (const k of ORDER) tex[k] = upload(imgs[k], false);
    noiseTex = upload(imgs.noise, true);
    return true;
  }

  const clipRect = (x, y, w, h) => [x / W * 2 - 1, 1 - y / Hh * 2, w / W * 2, -h / Hh * 2];

  function drawAir(u, time) {
    gl.useProgram(progAir.pr);
    gl.bindTexture(gl.TEXTURE_2D, noiseTex);
    gl.uniform4f(progAir.u.r, -1, 1, 2, -2);
    gl.uniform2f(progAir.u.res, W, Hh);
    gl.uniform1f(progAir.u.time, time);
    gl.uniform3f(progAir.u.col, u.col[0], u.col[1], u.col[2]);
    gl.uniform1f(progAir.u.mode, u.mode);
    gl.uniform1f(progAir.u.edge, u.edge || 0);
    gl.uniform1f(progAir.u.soft, u.soft || 1);
    gl.uniform1f(progAir.u.amp, u.amp || 0);
    gl.uniform1f(progAir.u.band, u.band || 0);
    gl.uniform1f(progAir.u.bandw, u.bandw || 1);
    gl.uniform1f(progAir.u.strength, u.strength || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function draw(now) {
    const time = reduce ? 0 : (now - t0) / 1000;
    const parted = reduce ? 0 : ss(p / .35);            // mist exists only once the planes have parted
    const edge = cloudEdge();

    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const k of ORDER) {
        const r = rect(k);
        if (r[1] < Hh && r[1] + r[3] > 0) {
          gl.useProgram(progPlane.pr);
          gl.bindTexture(gl.TEXTURE_2D, tex[k]);
          const c = clipRect(r[0], r[1], r[2], r[3]);
          gl.uniform4f(progPlane.u.r, c[0], c[1], c[2], c[3]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        if (parted > .01) for (const m of MIST) if (m.after === k) {
          const liftMid = (lift(m.between[0]) + lift(m.between[1])) / 2;
          drawAir({ mode: 1, col: HAZE, strength: m.strength * parted, band: oy + m.row * META.H * scale - liftMid + landEnter(), bandw: m.width * META.H * scale }, time);
        }
      }
      if (edge < Hh * 1.3) drawAir({ mode: 0, col: CLOUD, edge, soft: .045 * Hh, amp: cfg.ragged * Hh }, time);
    } else if (ctx2d) {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, W, Hh);
      for (const k of ORDER) { const r = rect(k); ctx2d.drawImage(imgs[k], r[0], r[1], r[2], r[3]); }
      if (edge < Hh * 1.16) {
        const g = ctx2d.createLinearGradient(0, edge - .16 * Hh, 0, edge);
        g.addColorStop(0, 'rgba(241,245,250,0)'); g.addColorStop(1, 'rgba(241,245,250,1)');
        ctx2d.fillStyle = g; ctx2d.fillRect(0, edge - .16 * Hh, W, Hh);
      }
    }
  }

  // ── the loop: runs only while something is moving ─────────────────
  function step(now) {
    const k = fine ? .16 : 1;                             // a wheel is smoothed; a finger is followed
    p += (pT - p) * k; if (Math.abs(pT - p) < 1e-4) p = pT;
    e += (eT - e) * k; if (Math.abs(eT - e) < 1e-4) e = eT;
    mx += (mxT - mx) * .06; my += (myT - my) * .06;

    if (enterAt && enter < 1) enter = clamp((now - enterAt) / 1350, 0, 1);

    // The reading matter steps out just before the valley's dark trees would pass behind it; the bar, before the
    // mountains reach it. Both are read off the planes themselves, so they hold at any window shape.
    const valleyTop = oy + (META.planes.valley[0] + 16) * scale - lift('valley');
    const rangesTop = oy + (META.planes.ranges[0] + 8) * scale - lift('ranges');
    const nowDeep = valleyTop < deckBottom + (deep ? 34 : 12);
    if (nowDeep !== deep) { deep = nowDeep; hero.classList.toggle('is-deep', deep); }
    const nowUnder = rangesTop < navBottom + (under ? 30 : 8);
    if (nowUnder !== under) { under = nowUnder; document.documentElement.classList.toggle('is-under-land', under); }
    const nowPast = e > .82, nowLeaving = e > .02 && !nowPast;   // while the stage slides out the bar would sit on the land: it steps aside
    if (nowPast !== past) { past = nowPast; document.documentElement.classList.toggle('is-past-hero', past); }
    if (nowLeaving !== leaving) { leaving = nowLeaving; document.documentElement.classList.toggle('is-leaving-hero', leaving); }
  }

  function moving() {
    if (!ready) return false;
    if (enterAt && enter < 1) return true;
    if (p !== pT || e !== eT) return true;
    if (Math.abs(mxT - mx) > .002 || Math.abs(myT - my) > .002) return true;
    return !reduce && p > .01 && e < 1;                    // mist and cloud drift while they are on screen
  }

  function tick(now) {
    raf = 0;
    step(now);
    draw(now);
    if (visible && moving()) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && visible && ready) raf = requestAnimationFrame(tick); };

  // ── wiring ────────────────────────────────────────────────────────
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

  layout();
  readScroll();
  const set = W * cfg.zoom * dpr > 1950 ? 'd' : 'm';
  const skyReady = load(`planes/${set}/sky.jpg`).then(() => { sky.src = `planes/${set}/sky.jpg`; }, () => {});

  // the words never wait on the photograph: they arrive as soon as their typeface has
  const goLive = () => hero.classList.add('is-live');
  const fontsIn = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsIn, new Promise((r) => setTimeout(r, 900))]).then(goLive);

  Promise.all(ORDER.map((k) => load(`planes/${set}/${k}.webp`)).concat([load('noise.png'), skyReady])).then((list) => {
    ORDER.forEach((k, i) => { imgs[k] = list[i]; });
    imgs.noise = list[ORDER.length];
    if (!initGL()) ctx2d = canvas.getContext('2d');
    ready = true;
    if (reduce || pT > .02) enter = 1;                     // arriving mid-page: no entrance to sit through
    else enterAt = performance.now();
    p = pT; e = eT;
    wake();
  }).catch(() => {});

  window.addEventListener('scroll', () => { readScroll(); wake(); }, { passive: true });
  if (fine && !reduce) window.addEventListener('pointermove', (ev) => {
    mxT = clamp(ev.clientX / window.innerWidth * 2 - 1, -1, 1);
    myT = clamp(ev.clientY / window.innerHeight * 2 - 1, -1, 1);
    wake();
  }, { passive: true });
  new ResizeObserver(() => { layout(); readScroll(); wake(); }).observe(stage);
  mqDesk.addEventListener('change', () => { layout(); readScroll(); wake(); });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); ready = false; });
  canvas.addEventListener('webglcontextrestored', () => { if (initGL()) { ready = true; wake(); } });

  // ── the section below: arrive once, count once ────────────────────
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      en.target.classList.add('is-in');
      en.target.querySelectorAll('[data-count]').forEach((el) => {
        const to = +el.dataset.count, suffix = el.dataset.suffix || '';
        if (reduce) return;
        const start = performance.now() + 140, dur = 1400;
        const run = (now) => {
          const x = clamp((now - start) / dur, 0, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - x, 3))) + suffix;
          if (x < 1) requestAnimationFrame(run);
        };
        el.textContent = '0' + suffix;
        requestAnimationFrame(run);
      });
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: .15 });
  document.querySelectorAll('[data-in]').forEach((el) => io.observe(el));
})();
