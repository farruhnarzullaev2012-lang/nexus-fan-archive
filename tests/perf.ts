import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 5197, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  for (const [width, height] of [[1920, 1080], [3440, 1440]]) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    await page.addInitScript(() => localStorage.setItem('nexus-archive:v1', JSON.stringify({ quality: 'high', introSeen: true })));
    const started = Date.now();
    await page.goto('http://127.0.0.1:5197/');
    await page.waitForFunction(() => !document.documentElement.classList.contains('booting'), null, { timeout: 60000 });
    console.log(`${width}x${height} high, ready in ${Date.now() - started} ms including the short intro`);
    await page.evaluate(() => { document.getElementById('diag')!.hidden = false; });
    for (const id of ['core', 'heroes', 'vault', 'films', 'multiverse', 'terminal', 'pass']) {
      await page.evaluate((s) => { const n = document.getElementById(s)!; scrollTo({ top: n.offsetTop + n.offsetHeight * 0.4, behavior: 'instant' }); }, id);
      await page.waitForTimeout(1200);
      const ms = await page.evaluate(() => new Promise<number[]>((done) => {
        const list: number[] = [];
        let last = performance.now();
        const step = (now: number) => { list.push(now - last); last = now; if (list.length < 200) requestAnimationFrame(step); else done(list.slice(1).sort((a, b) => a - b)); };
        requestAnimationFrame(step);
      }));
      const avg = ms.reduce((a, b) => a + b) / ms.length;
      const calls = (await page.locator('#diag').innerText()).match(/calls (\d+)/)?.[1];
      console.log(id.padEnd(11), `fps ${(1000 / avg).toFixed(0)}`, `p99 ${ms[Math.floor(ms.length * 0.99)].toFixed(1)} ms`, `calls ${calls}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}
