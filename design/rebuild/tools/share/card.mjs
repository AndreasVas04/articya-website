// The card shown where a link to the site is shared (public/images/og.jpg, 1200 x 630): the hero's sky, valley and title, and nothing else of the page.
// node card.mjs <out.png>, then as a JPEG at 86. Needs the site served on 127.0.0.1:4599 (public/) and playwright-core (PLAYWRIGHT: where it is).
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const p = await (await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })).newPage();
await p.goto('http://127.0.0.1:4599/?gl&film=0&dpr=2'); await p.waitForTimeout(15000);
await p.addStyleTag({ content: '.nav, .hero__eyebrow, .hero__deck, .hero__cta { visibility: hidden !important; } .hero__title { transform: translateY(26px) !important; }' });
await p.waitForTimeout(700); await p.screenshot({ path: process.argv[2] }); await b.close();
