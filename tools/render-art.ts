import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/** node tools/render-art.ts [id-part]: renders all key art, or only matching ids. */
const only = process.argv[2] ?? '';
mkdirSync('public/art/full', { recursive: true });
mkdirSync('public/art/small', { recursive: true });
const server = await createServer({ server: { port: 5196, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bytes = 0;
let made = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[error]', m.text()); });
  await page.goto('http://127.0.0.1:5196/tools/studio.html');
  await page.waitForFunction(() => 'studio' in window, null, { timeout: 60000 });
  const ids: string[] = await page.evaluate(() => (window as any).studio.ids);
  for (const [i, id] of ids.entries()) {
    if (!id.includes(only)) continue;
    const art = await page.evaluate((n) => (window as any).studio.renderJob(n), i);
    const full = Buffer.from(art.full, 'base64');
    writeFileSync(`public/art/full/${id}.webp`, full);
    writeFileSync(`public/art/small/${id}.webp`, Buffer.from(art.small, 'base64'));
    bytes += full.length;
    made++;
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`${made} pictures, full size total ${(bytes / 1048576).toFixed(1)} MB`);
