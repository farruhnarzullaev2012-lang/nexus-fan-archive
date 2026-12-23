import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { preview } from 'vite';

/** Runs against the production build in dist/. */
const server = await preview({ preview: { port: 5198, host: '127.0.0.1' }, logLevel: 'error' });
const URL_ = 'http://127.0.0.1:5198/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems: string[] = [];
let failed = 0;

async function check(name: string, fn: () => Promise<void>): Promise<void> {
  try { await fn(); console.log('PASS', name); } catch (e) { failed++; console.log('FAIL', name, '-', (e as Error).message.split('\n')[0]); }
}
async function ready(page: Page, query = ''): Promise<void> {
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(URL_ + query);
  await page.waitForFunction(() => !document.documentElement.classList.contains('booting'), null, { timeout: 60000 });
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('nexus-archive:v1')!));
const close = (page: Page) => page.locator('dialog[open] .close').click();

try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })).newPage();
  await ready(page);

  await check('navigation, hash and Back', async () => {
    await page.click('#nav a[href="#films"]');
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => location.hash), '#films');
    assert.equal(await page.locator('#nav a[aria-current]').getAttribute('href'), '#films');
    await page.click('#nav a[href="#heroes"]');
    await page.waitForTimeout(1500);
    await page.goBack();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('#nav a[aria-current]').getAttribute('href'), '#films');
  });
  await check('Ctrl+K search, filter, dossier, Escape', async () => {
    await page.keyboard.press('Control+k');
    await page.keyboard.type('odinson');
    assert.match(await page.locator('#hits button').first().innerText(), /thor/i);
    await page.fill('#d-search input', '');
    await page.click('#d-search .chips button:has-text("Villains")');
    assert.equal(await page.locator('#hits button').count(), 4);
    await page.locator('#hits button').first().click();
    await page.waitForSelector('#d-dossier[open]');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
  });
  await check('favourite hero is stored', async () => {
    await page.waitForTimeout(1500);
    await page.click('#hero-caption [data-k=open]');
    await page.click('#d-dossier [data-k=fav]');
    assert.ok((await saved(page)).favourite);
    await close(page);
  });
  await check('artifact switch and tools', async () => {
    await page.click('#nav a[href="#vault"]');
    await page.waitForTimeout(1500);
    await page.click('#vault-list [data-k=vibranium]');
    assert.match(await page.locator('#vault-info').innerText(), /vibranium/i);
    for (const k of ['inspect', 'rotate', 'reset']) await page.click(`#vault-tools [data-k=${k}]`);
    assert.match(await page.locator('#vault-tools [data-k=rotate]').innerText(), /on/i);
  });
  await check('films: order, spoilers, watched, filter, reset', async () => {
    await page.click('#nav a[href="#films"]');
    await page.waitForTimeout(1500);
    const title = page.locator('#film-caption h2');
    assert.match(await title.innerText(), /iron man/i);
    await page.click('#film-caption [data-k=sto]');
    assert.match(await title.innerText(), /first avenger/i);
    await page.click('#film-caption [data-k=spo]');
    assert.equal(await page.locator('.spoiler').count(), 1);
    await page.click('#film-caption [data-k=seen]');
    assert.deepEqual((await saved(page)).watched, ['first-avenger']);
    await page.click('#film-caption [data-k=wat]');
    await page.click('#d-watchlist [data-k=watched]');
    assert.equal(await page.locator('.films-list label').count(), 1);
    await page.click('#d-watchlist [data-k=wipe]');
    assert.equal((await saved(page)).watched.length, 1);
    await page.click('#d-watchlist [data-k=wipe]');
    assert.equal((await saved(page)).watched.length, 0);
    await close(page);
  });
  await check('4K art viewer and trailer link', async () => {
    const link = page.locator('#film-caption [data-k=tra]');
    assert.match((await link.getAttribute('href'))!, /^https:\/\/www\.youtube\.com\/results\?/);
    await page.click('#film-caption [data-k=art]');
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>('#d-art img')?.naturalWidth === 2160, null, { timeout: 15000 });
    await page.screenshot({ path: 'tests/shots/art-viewer.png' });
    await page.keyboard.press('Escape');
    await page.click('#nav a[href="#heroes"]');
    await page.waitForTimeout(1800);
    await page.click('#hero-caption [data-k=open]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'tests/shots/art-dossier.png' });
    await page.click('#d-dossier [data-k=art]');
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>('#d-art img')?.naturalWidth === 3840, null, { timeout: 15000 });
    await close(page);
  });
  await check('all art files exist', async () => {
    const { films } = await import('../src/data/films.ts');
    const { dossiers } = await import('../src/data/heroes.ts').catch(() => ({ dossiers: [] as { id: string }[] }));
    const ids = [...films.map((f) => `film-${f.id}`), ...dossiers.map((d) => `hero-${d.id}`)];
    assert.equal(ids.length, 57);
    for (const id of ids) for (const size of ['full', 'small']) {
      const r = await page.request.head(`${URL_}art/${size}/${id}.webp`);
      assert.match(r.headers()['content-type'] ?? '', /webp/, `${size}/${id}`);
    }
  });
  await check('all four portals and return', async () => {
    await page.click('#nav a[href="#multiverse"]');
    await page.waitForTimeout(1800);
    for (const id of ['forge', 'prism', 'strata', 'aureole']) {
      await page.click(`#portal-list [data-k=${id}]`);
      await page.waitForSelector('#world-ui:not([hidden])');
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `tests/shots/w-${id}.png` });
      await page.click('#world-back');
      await page.waitForSelector('#world-ui', { state: 'hidden' });
      await page.waitForTimeout(900);
    }
  });
  const command = async (text: string) => {
    await page.evaluate(() => { const s = document.getElementById('terminal')!; scrollTo({ top: s.offsetTop + s.offsetHeight * 0.3, behavior: 'instant' }); });
    await page.waitForTimeout(600);
    await page.fill('#term-input', text);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
  };
  await check('terminal commands', async () => {
    await command('show me Doctor Strange');
    assert.match(await page.locator('#d-dossier h2').innerText(), /strange/i);
    await close(page);
    await command('open the avengers archive');
    assert.equal(await page.locator('#d-search [aria-pressed=true]').innerText(), 'Avengers');
    await close(page);
    await command('show my watchlist');
    await page.waitForSelector('#d-watchlist[open]');
    await close(page);
    await command('prism mode');
    assert.equal((await saved(page)).theme, 'prism');
    await command('покажи тора');
    assert.match(await page.locator('#d-dossier h2').innerText(), /thor/i);
    await close(page);
    await command('<img src=x onerror=alert(1)>');
    assert.equal(await page.locator('#log img').count(), 0);
    await command('diagnostic');
    await page.waitForTimeout(500);
    assert.match(await page.locator('#diag').innerText(), /FPS/);
  });
  await check('settings survive reload', async () => {
    await page.click('[data-open=settings]');
    await page.click('#d-settings [data-k=language-ru]');
    await page.click('#d-settings [data-k=graphics-medium]');
    await page.click('#d-settings [data-k=sound-on]');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#d-settings [data-k=sound-on]').getAttribute('aria-pressed'), 'true');
    await page.reload();
    await page.waitForFunction(() => !document.documentElement.classList.contains('booting'));
    const s = await saved(page);
    assert.deepEqual([s.lang, s.quality, s.theme], ['ru', 'medium', 'prism']);
    assert.match(await page.locator('#nav').innerText(), /Герои/);
  });
  await check('pass form and PNG export', async () => {
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(1500);
    await page.click('[data-open=passform]');
    await page.fill('#d-passform [data-k=name]', 'WWWWWWWWWWWWWWWWWWWWWWWW');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#d-passform .solid-btn')]);
    await file.saveAs('tests/shots/pass-export.png');
    const png = readFileSync('tests/shots/pass-export.png');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1000, 1500]);
    await close(page);
  });
  await check('infinite mode starts and stops', async () => {
    await page.click('[data-open=settings]');
    await page.click('#d-settings [data-k=demo]');
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('demo')));
    await page.keyboard.press('a');
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('demo'))));
  });
  await page.context().close();

  await check('own picture stays in this browser', async () => {
    const own = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const sent: string[] = [];
    own.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
    await ready(own);
    const openViewer = async () => {
      await own.click('#nav a[href="#films"]');
      await own.waitForTimeout(1500);
      await own.click('#film-caption [data-k=art]');
    };
    const isOwn = () => own.waitForFunction(() => { const i = document.querySelector<HTMLImageElement>('#d-art img'); return i?.src.startsWith('blob:') && i.naturalWidth === 1280; }, null, { timeout: 8000 });
    await openViewer();
    await own.setInputFiles('#d-art input[type=file]', 'public/art/small/hero-thor.webp');
    await isOwn();
    await own.reload();
    await own.waitForFunction(() => !document.documentElement.classList.contains('booting'));
    await own.waitForTimeout(500);
    await openViewer();
    await isOwn();
    await own.setInputFiles('#d-art input[type=file]', { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
    await own.waitForSelector('#toast.on');
    await isOwn();
    await own.click('#d-art [data-k=unown]');
    await own.waitForFunction(() => document.querySelector<HTMLImageElement>('#d-art img')?.naturalWidth === 2160, null, { timeout: 15000 });
    assert.deepEqual(sent, []);
    await own.context().close();
  });
  await check('folder import sorts pictures by name', async () => {
    const { mkdirSync, copyFileSync, rmSync } = await import('node:fs');
    const dir = 'tests/shots/import';
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(`${dir}/Герои`, { recursive: true });
    mkdirSync(`${dir}/Фильмы`, { recursive: true });
    copyFileSync('public/art/small/hero-thor.webp', `${dir}/Герои/Тор.webp`);
    copyFileSync('public/art/small/film-thor.webp', `${dir}/Фильмы/Thor 2011.webp`);
    copyFileSync('public/art/small/film-thor.webp', `${dir}/Фильмы/Unknown thing.webp`);
    const own = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await ready(own);
    await own.click('[data-open=settings]');
    await own.setInputFiles('[data-k=bulk-folder]', dir);
    await own.waitForFunction(() => /2.*Unknown thing/.test(document.getElementById('bulk-status')?.textContent ?? ''), null, { timeout: 10000 });
    await own.context().close();
  });
  await check('version without WebGL', async () => {
    const flat = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    await ready(flat, '?flat');
    assert.equal(await flat.locator('#hero-flat button').count(), 18);
    await flat.locator('#hero-flat button').first().click();
    await flat.waitForSelector('#d-dossier[open]');
    await close(flat);
    await flat.locator('#film-caption [data-k=next]').click();
    await flat.waitForTimeout(400);
    assert.doesNotMatch(await flat.locator('#film-caption h2').innerText(), /^iron man$/i);
    await flat.context().close();
  });
  await check('reduced motion and phone widths', async () => {
    for (const width of [360, 390, 412, 768]) {
      const phone = await (await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage();
      await ready(phone);
      assert.equal((await saved(phone)).motion, 'reduced');
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `overflow at ${width}`);
      await phone.tap('[data-open=menu]');
      await phone.tap('#d-menu a[href="#multiverse"]');
      await phone.waitForTimeout(500);
      assert.equal(await phone.evaluate(() => location.hash), '#multiverse');
      await phone.context().close();
    }
  });
} finally {
  await browser.close();
  await server.close();
}
console.log(problems.length ? `CONSOLE:\n${[...new Set(problems)].join('\n')}` : 'console clean');
process.exit(failed || problems.length ? 1 : 0);
