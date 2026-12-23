// one sky's life: arriving at stop 3, resting, a trivial change, resting, the way on
import { chromium } from '/home/claude/work/fonts/node_modules/playwright-core/index.mjs'; import fs from 'fs';
const [to] = process.argv.slice(2), b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const c = await b.newContext({ viewport: { width: 1695, height: 992 }, deviceScaleFactor: 2 }), p = await c.newPage();
await p.goto(`http://127.0.0.1:4599/v2/?dpr=.35&gl`, { waitUntil: 'load' });
await p.waitForFunction(() => { const s = window.__film && window.__film.state(); return s && s.start.ready && s.own[0] && s.own[1]; }, null, { timeout: 200000 });
const go = async (i) => { await p.evaluate((i) => performance.mark('to' + i), i); await p.keyboard.press('ArrowDown'); await p.waitForFunction((i) => { const s = window.__film.state(); return s.goal === i && s.S === s.STOPS[i]; }, i, { timeout: 90000 }); await p.evaluate((i) => performance.mark('at' + i), i); };
for (let i = 1; i < +to; i++) await go(i);
const cdp = await c.newCDPSession(p), LY = {}; await cdp.send('DOM.enable'); cdp.on('LayerTree.layerTreeDidChange', ({ layers }) => { for (const l of layers || []) LY[l.layerId] = { n: l.backendNodeId, w: l.width, h: l.height }; }); await cdp.send('LayerTree.enable');
await b.startTracing(p, { path: 'life.json', categories: ['blink.user_timing', 'devtools.timeline', 'cc', 'disabled-by-default-devtools.timeline'] });
await go(+to); await p.waitForTimeout(4000);
await p.evaluate(() => { performance.mark('trivial'); document.documentElement.style.setProperty('--x', '1'); requestAnimationFrame(() => 0); }); await p.waitForTimeout(2500);
await p.evaluate(() => { performance.mark('trivial2'); requestAnimationFrame(() => 0); }); await p.waitForTimeout(1500);
await p.evaluate(() => performance.mark('on')); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(2500);
await b.stopTracing(); const NM = {}; for (const [k, l] of Object.entries(LY)) { let n = '?'; if (l.n) try { const { node } = await cdp.send('DOM.describeNode', { backendNodeId: l.n }); n = node.nodeName + ' ' + (node.attributes || []).filter((x, i, a) => a[i - 1] === 'class' || a[i - 1] === 'id').join(' '); } catch (e) {} NM[k] = `${n} ${l.w}x${l.h}`; } await b.close();
const T = JSON.parse(fs.readFileSync('life.json')).traceEvents, m = T.filter((e) => /^(to|at)\d|^trivial|^on$/.test(e.name) && e.cat.includes('user_timing')).map((e) => [e.ts, e.name]).sort((a, b) => a[0] - b[0]), t0 = m[0][0];
console.log(m.map(([t, n]) => `${n}@${((t - t0) / 1000).toFixed(0)}`).join(' '));
const by = {}; for (const e of T) if (e.name === 'RasterTask' && e.ph === 'X') { const k = e.args.tileData.layerId, t = Math.round((e.ts - t0) / 50000) * 50; (by[k] = by[k] || {})[t] = (by[k][t] || 0) + 1; }
for (const [k, v] of Object.entries(by)) console.log((NM[k] || k).padEnd(44), Object.entries(v).map(([t, n]) => `${t}:${n}`).join(' ').slice(0, 260));
