// What the page draws at five of its stops, without its words, for stills.py: node stills.mjs <out>. Needs the page served on 127.0.0.1:4599 (public/) and
// playwright-core (PLAYWRIGHT: where it is).
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const out = process.argv[2]; const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
for (const [k, w, h, d, at] of [['d', 1695, 992, 1.3, [0, 1, 2, 3, 4]], ['m', 393, 800, 3, [0, 1, 2, 3, 4]]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: k === 'm', isMobile: k === 'm' })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:4599/v2/about/?t=0&gl&dpr=${d}`, { waitUntil: 'load' }); await p.waitForSelector('html.is-set', { timeout: 90000 });
  await p.addStyleTag({ content: '.nav, .cinema__sky, .foot { visibility: hidden !important; } .cinema__sky * { visibility: hidden !important; }' });
  for (const [i, n] of at.entries()) { const y = await p.evaluate((n) => { const A = window.__about; A.seek(A.STOPS[n]); const { S } = A.E.state(); const d = A.E.down(); return S.Z(3.27) + d[n === 0 ? 0 : n === A.STOPS.length - 1 ? 2 : 1]; }, n); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/raw-${i}-${k}.png` }); console.log(k, i, 'its poles end', ((h - y) / w * 100).toFixed(1), 'vw over the foot'); }
}
await b.close();
