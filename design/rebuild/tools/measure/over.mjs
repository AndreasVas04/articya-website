// where a canvas gives more light than it covers (a colour channel over its alpha): node over.mjs W H d "s1,s2,…"
import { chromium } from '/home/claude/work/fonts/node_modules/playwright-core/index.mjs';
const [W, H, d, S] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +d, hasTouch: +W < 700, isMobile: +W < 700 }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; window.__cv = new Set(); HTMLCanvasElement.prototype.getContext = function (k, o) { const r = g.call(this, k, k === 'webgl2' ? { ...o, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: false } : o); if (k === 'webgl2') window.__cv.add(this); return r; }; });
const T = S.split(',').map(Number);
await p.goto(`http://127.0.0.1:4599/v2/?gl&film=${T[0]}`, { waitUntil: 'load' }); await p.waitForFunction(() => { const s = window.__film && window.__film.state(); return s && s.lamps && s.start && s.start.ready; }, null, { timeout: 120000 }).catch(() => console.log('not all in')); await p.waitForTimeout(2500);
for (const t of T) {
  await p.evaluate((t) => window.__film.seek(t), t); await p.waitForTimeout(+W < 700 ? 900 : 1600);
  const r = await p.evaluate(() => [...window.__cv].filter((c) => c.isConnected && c.width > 300 && getComputedStyle(c).display !== 'none' && getComputedStyle(c).visibility !== 'hidden').map((c) => {
    const gl = c.getContext('webgl2'), w = c.width, h = c.height, a = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
    let n = 0, m = 0, zero = 0, clear = 0; for (let i = 0; i < a.length; i += 4) { const q = Math.max(a[i], a[i + 1], a[i + 2]) - a[i + 3]; if (a[i + 3] < 255) clear++; if (q > 0) { n++; if (q > m) m = q; if (!a[i + 3]) zero++; } }
    return `${c.className || c.id || 'canvas'} ${w}x${h}: over ${(100 * n / (w * h)).toFixed(2)}% (most ${m}), of no cover ${(100 * zero / (w * h)).toFixed(2)}%, see-through ${(100 * clear / (w * h)).toFixed(0)}%`;
  }));
  console.log(t.toFixed(2), r.join(' | '));
}
await b.close();
