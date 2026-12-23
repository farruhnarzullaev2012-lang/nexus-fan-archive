import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

/** Checks the published site in fresh signed-out contexts. */
const url = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems: string[] = [];
try {
  for (const mobile of [false, true]) {
    const ctx = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    const start = Date.now();
    await page.goto(url, { timeout: 60000 });
    await page.waitForFunction(() => !document.documentElement.classList.contains('booting'), null, { timeout: 60000 });
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('flat')), false, '3D did not start');
    console.log(mobile ? 'phone emulation' : 'desktop', 'ready in', Date.now() - start, 'ms including intro');
    await page.evaluate(() => { const s = document.getElementById('films')!; scrollTo({ top: s.offsetTop + s.offsetHeight * 0.192, behavior: 'instant' }); });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `tests/shots/live-${mobile ? 'm' : 'd'}.png` });
    await page.click('#film-caption [data-k=art]');
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>('#d-art img')?.naturalWidth === 2160, null, { timeout: 30000 });
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(problems.length ? [...new Set(problems)].join('\n') : 'live site clean');
process.exit(problems.length ? 1 : 0);
