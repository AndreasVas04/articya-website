// still-d.webp and still-m.webp: the landscape at rest with nothing on it, as gain.js itself draws it, for the page where
// the last stop is not made (motion reduced, no script, no WebGL 2). Serve public/ first (python3 -m http.server 4599).
//   node stills.mjs <repository> <folder for the PNGs>     (playwright-core, a Chrome in CHROME)
// then, in Python:  Image.open('still-d.png').convert('RGB').crop((0, 0, 2880, 1685)).save('still-d.webp', quality=68, method=6)
//                   Image.open('still-m.png').convert('RGB').save('still-m.webp', quality=68, method=6)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [repo, out] = process.argv.slice(2), at = process.env.BASE || 'http://127.0.0.1:4599';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, w, h, dpr, touch] of [['still-d', 1695, 992, 1.7, false], ['still-m', 393, 852, 3, true]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch })).newPage();
  // the same script, but for the photographs and the plane
  await p.route('**/gain.js', (r) => {
    let s = fs.readFileSync(`${repo}/public/v2/gain.js`, 'utf8');
    for (const [a, c] of [['const P = plane(', 'const P = null && plane('], ['const photos = () => { if (!st) return;', 'const photos = () => { return;']]) { if (s.split(a).length !== 2) throw new Error('not found once: ' + a); s = s.replace(a, c); }
    return r.fulfill({ body: s, contentType: 'text/javascript' });
  });
  await p.goto(`${at}/v2/?film=7.72&after=0&dpr=${dpr}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__film && window.__film.state().course && window.__film.state().course.ready, null, { timeout: 2e5 });
  await p.evaluate(() => window.__film.seek(7.7201));
  await p.waitForFunction(() => window.__film.state().gain && window.__film.state().gain.ready, null, { timeout: 2e5 });
  await p.addStyleTag({ content: '.nav, .gain__title, .gain__line { visibility: hidden !important; } .film.is-act .gain::after { content: none !important; }' });
  await p.evaluate(() => window.__film.seek(10.52, 0)); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${name}.png` });
}
await b.close();
