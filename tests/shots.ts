import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { createServer } from 'vite';

mkdirSync('tests/shots', { recursive: true });
const server = await createServer({ server: { port: 5199, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems: string[] = [];

async function open(width: number, height: number, query = '', mobile = false): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${width}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${width}: ${e.message}`));
  await page.goto(`http://127.0.0.1:5199/${query}`);
  await page.waitForFunction(() => !document.documentElement.classList.contains('booting'), null, { timeout: 60000 });
  await page.waitForTimeout(700);
  return page;
}
async function at(page: Page, id: string, local: number, name: string): Promise<void> {
  await page.evaluate(([i, l]) => { const s = document.getElementById(i as string)!; scrollTo({ top: s.offsetTop + s.offsetHeight * (l as number), behavior: 'instant' }); }, [id, local] as const);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `tests/shots/${name}.png` });
}
const STOPS: [string, number, string][] = [['core', 0, '1-core'], ['core', 0.45, '2-open'], ['core', 0.75, '3-through'], ['heroes', 0.263, '4-heroes'], ['vault', 0.3, '5-vault'], ['films', 0.192, '6-films'], ['multiverse', 0.4, '7-multiverse'], ['terminal', 0.4, '8-terminal'], ['pass', 0.5, '9-pass']];

try {
  for (const [w, h, tag, mobile] of [[1600, 900, 'd', false], [390, 844, 'm', true], [3440, 1440, 'u', false]] as const) {
    const page = await open(w, h, '', mobile);
    for (const [id, local, name] of STOPS) await at(page, id, local, `${tag}-${name}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(tag, 'horizontal overflow', overflow);
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(problems.length ? [...new Set(problems)].join('\n') : 'console clean');
