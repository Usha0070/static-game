// Browser smoke test: serves dist/, opens every episode in headless Edge (or Chrome), starts it,
// lets it run a few seconds, saves a screenshot and fails on any page error.
// Run `npm run build` first. Usage: node scripts/smoke.mjs [episode numbers...]
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const eps = process.argv.slice(2).map(Number).filter(Boolean);
const list = eps.length ? eps : [1, 2, 3, 4, 5];
const server = await preview({ preview: { port: 4179, strictPort: true, open: false }, logLevel: 'silent' });
const url = 'http://localhost:4179/';
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
let browser;
for (const channel of ['msedge', 'chrome']) {
  try {
    browser = await chromium.launch({ channel, args });
    break;
  } catch {}
}
if (!browser) throw new Error('smoke: needs Microsoft Edge or Google Chrome installed');
mkdirSync('test-results', { recursive: true });

// noise a headless GPU-less browser always prints, unrelated to the game
const IGNORE = /AudioContext|GL Driver|GPU stall|WebGL|speechSynthesis|pointer ?lock/i;
let failed = 0;
for (const ep of list) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on(
    'console',
    (m) => m.type() === 'error' && !IGNORE.test(m.text()) && errors.push(m.text() + ' ' + (m.location().url || '')),
  );
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(`${url}?ep=${ep}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.screenshot({ path: `test-results/ep${ep}-menu.png` });
  await page.click('#go');
  await page.waitForTimeout(6000);
  const hud = await page.evaluate(() => document.getElementById('hud').classList.contains('on'));
  await page.screenshot({ path: `test-results/ep${ep}-play.png` });
  if (!hud) errors.push('HUD not shown after start');
  console.log(`episode ${ep}: ${errors.length ? 'FAIL' : 'ok'}`);
  errors.forEach((e) => console.log('   ', e));
  failed += errors.length ? 1 : 0;
  await page.close();
}

// phone pass: touch controls appear, and a right-thumb drag turns the camera
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${url}?ep=${list[0]}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.tap('#go');
  await page.waitForTimeout(12000); // let the opening cutscene hand over control
  const compass = () =>
    page.evaluate(() => [...document.getElementById('comp').children].map((c) => c.style.left).join());
  const before = await compass();
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y: 150, id: 1 }] });
  await touch('touchStart', 500);
  for (let x = 480; x >= 300; x -= 20) await touch('touchMove', x);
  await touch('touchEnd', null);
  await page.waitForTimeout(300);
  if (!(await page.isVisible('#touchUI'))) errors.push('touch controls not shown');
  if ((await compass()) === before) errors.push('dragging did not turn the camera');
  await page.screenshot({ path: 'test-results/phone-play.png' });
  console.log(`phone: ${errors.length ? 'FAIL' : 'ok'}`);
  errors.forEach((e) => console.log('   ', e));
  failed += errors.length ? 1 : 0;
  await ctx.close();
}
await browser.close();
server.httpServer.close();
process.exit(failed ? 1 : 0);
