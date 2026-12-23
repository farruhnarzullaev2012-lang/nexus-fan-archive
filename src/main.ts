import '@fontsource-variable/golos-text';
import '@fontsource-variable/sofia-sans-extra-condensed';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.css';
import gsap from 'gsap';
import { audio } from './audio/AudioManager';
import { $, el, render } from './components/dom';
import { store, type AppState, type ThemeId } from './core/StateManager';
import { artUrl, trailerUrl } from './data/art';
import { artifacts } from './data/artifacts';
import { kindFromPath, matchArt, type ArtKind } from './data/matchArt';
import { loadOwnArt, ownArt, removeOwnArt, saveOwnArt } from './data/ownArt';
import { filmById, films } from './data/films';
import { dossierById, dossiers } from './data/heroes';
import { pick, t, TAGS, THEMES, WORLD_TEXT, type Key } from './data/i18n';
import { search, type Hit } from './data/search';
import type { Tag } from './data/types';
import { runCommand } from './experience/commands';
import type { World } from './experience/World';
import type { PassData } from './scenes/AccessPass';

const CHAPTERS = ['core', 'heroes', 'vault', 'films', 'multiverse', 'terminal', 'pass'] as const;
const CHAPTER_KEYS: Key[] = ['home', 'heroes', 'artifacts', 'timeline', 'multiverse', 'terminal', 'pass'];
const WORLD_IDS = ['forge', 'prism', 'strata', 'aureole'] as const;
const WORLD_COLORS = ['#ff5a36', '#ffad42', '#a06bff', '#f0cf8a'];
const ACCENTS: Record<ThemeId, string> = { nexus: '#e62429', forge: '#ff6a3d', prism: '#ffad42', strata: '#a06bff', aureole: '#e8c67c' };
const root = document.documentElement;
const sections = CHAPTERS.map((id) => $(`#${id}`));

let world: World | null = null;
let chapter = -1;
let hero = -1;
let film = -1;
let exhibit = 0;
let byStory = false;
let rotating = true;
let speaking = false;
let openHero: string | null = null;
let toastTimer = 0;

const order = () => (byStory ? [...films].sort((a, b) => a.story - b.story) : films);
const calm = () => store.get().motion === 'reduced';

function toast(text: string): void {
  const node = $('#toast');
  node.textContent = text;
  node.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove('on'), 3200);
}

/* ---------- scroll ---------- */
const topOf = (i: number) => sections[i].offsetTop;
/** Scroll span over which a chapter's own progress runs from 0 to 1. */
const spanOf = (i: number) => sections[i].offsetHeight - (i === CHAPTERS.length - 1 ? innerHeight : 0);

function readScroll(): void {
  let i = CHAPTERS.length - 1;
  while (i > 0 && scrollY < topOf(i) - 1) i--;
  const local = Math.min(1, Math.max(0, (scrollY - topOf(i)) / Math.max(1, spanOf(i))));
  if (world) world.goal = i + local;
  if (i !== chapter) {
    chapter = i;
    drawNav();
    audio.chapter(i);
    if (!root.classList.contains('booting') && location.hash !== `#${CHAPTERS[i]}`) history.replaceState(null, '', `#${CHAPTERS[i]}`);
  }
  const max = root.scrollHeight - innerHeight;
  $('#journey-bar').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  root.dataset.tone = i === 0 && local < 0.52 && world ? 'light' : 'dark';
  // The opening copy leaves before the unfolding core reaches it.
  const copy = $('.intro-copy');
  const fade = world && i === 0 ? Math.min(1, Math.max(0, 1 - (local - 0.05) / 0.13)) : 1;
  copy.style.opacity = String(fade);
  copy.style.visibility = fade === 0 ? 'hidden' : '';
  $('#core-hint').style.opacity = String(fade);
  const at = (from: number, to: number, n: number) => Math.round(Math.min(1, Math.max(0, (local - from) / (to - from))) * (n - 1));
  const h = i < 1 ? 0 : i > 1 ? dossiers.length - 1 : at(0.06, 0.92, dossiers.length);
  const f = i < 3 ? 0 : i > 3 ? films.length - 1 : at(0.05, 0.95, films.length);
  if (h !== hero) { hero = h; drawHero(); }
  if (f !== film) { film = f; drawFilm(); }
}

function jump(y: number): void {
  // Very long distances jump: a smooth ride past 30 films would be a wait.
  const far = Math.abs(y - scrollY) > innerHeight * 6;
  scrollTo({ top: y, behavior: calm() || far ? 'instant' : 'smooth' });
}
const goChapter = (id: string) => jump(topOf(CHAPTERS.indexOf(id as (typeof CHAPTERS)[number])) + 2);
const goHero = (i: number) => jump(topOf(1) + spanOf(1) * (0.06 + (0.86 * i) / (dossiers.length - 1)));
const goFilm = (i: number) => jump(topOf(3) + spanOf(3) * (0.05 + (0.9 * i) / (films.length - 1)));

/* ---------- chapters ---------- */
function drawNav(): void {
  const link = (i: number) => el('a', { href: `#${CHAPTERS[i]}`, 'data-k': CHAPTERS[i], ...(i === chapter ? { 'aria-current': 'true' } : {}) }, t(CHAPTER_KEYS[i]));
  render($('#nav'), ...[0, 1, 2, 3, 4, 5].map(link));
  $('#journey-name').textContent = t(CHAPTER_KEYS[Math.max(0, chapter)]);
  $('#journey-next').style.visibility = chapter === CHAPTERS.length - 1 ? 'hidden' : '';
}

function drawHero(): void {
  const d = dossiers[Math.max(0, hero)];
  const host = $('#hero-caption');
  render(host,
    el('h3', { class: 'big' }, pick(d.name)),
    el('p', {}, pick(d.real)),
    el('div', { class: 'row' },
      el('button', { class: 'btn solid-btn', 'data-k': 'open', click: () => openDossier(d.id) }, t('openDossier')),
      el('button', { class: 'text-btn', 'data-k': 'prev', click: () => goHero(Math.max(0, hero - 1)) }, t('prev')),
      el('button', { class: 'text-btn', 'data-k': 'next', click: () => goHero(Math.min(dossiers.length - 1, hero + 1)) }, t('next'))));
  if (!calm() && chapter === 1) gsap.fromTo(host.firstElementChild, { clipPath: 'inset(0 100% 0 0)', x: -24 }, { clipPath: 'inset(0 0% 0 0)', x: 0, duration: 0.55, ease: 'expo.out' });
}

function drawFlat(): void {
  render($('#hero-flat'), ...dossiers.map((d) => el('li', {}, el('button', { style: `--a:${d.palette[0]};--b:${d.palette[1]};--art:url(${artUrl('hero', d.id, 'small')})`, click: () => openDossier(d.id) }, pick(d.name)))));
}

function drawVault(): void {
  render($('#vault-list'), ...artifacts.map((a, i) => el('button', { 'aria-pressed': String(i === exhibit), 'data-k': a.id, click: () => showArtifact(i) }, pick(a.name))));
  const a = artifacts[exhibit];
  render($('#vault-info'), el('h3', {}, pick(a.name)), el('p', {}, pick(a.text)), el('p', { class: 'note' }, `${pick(a.source)}. ${t('sculptureNote')}`));
  render($('#vault-tools'),
    el('button', { class: 'text-btn', 'data-k': 'inspect', click: () => { rotating = false; if (world) { world.vault.spinning = false; world.vault.holder.rotation.set(0.05, 0, 0); } drawVault(); } }, t('inspect')),
    el('button', { class: 'text-btn', 'data-k': 'rotate', 'aria-pressed': String(rotating), click: () => { rotating = !rotating; if (world) world.vault.spinning = rotating; drawVault(); } }, `${t('rotate')}: ${t(rotating ? 'on' : 'off')}`),
    el('button', { class: 'text-btn', 'data-k': 'reset', click: () => world?.vault.reset() }, t('reset')));
}
function showArtifact(i: number): void {
  exhibit = i;
  world?.vault.show(i);
  audio.play('metal');
  drawVault();
}

function drawFilm(): void {
  const f = order()[Math.max(0, film)];
  const { watched, spoilers } = store.get();
  const seen = watched.includes(f.id);
  const meta = [String(f.year), `${t('phase')} ${f.phase}`, ...(f.minutes ? [`${f.minutes} ${t('minutes')}`] : [])].join(', ');
  const toggle = (story: boolean) => () => { byStory = story; world?.setFilms(order()); drawFilm(); };
  render($('#film-caption'),
    el('div', {}, el('p', { class: 'meta' }, meta), el('h2', { class: 'big' }, pick(f.title))),
    el('div', {}, el('p', {}, pick(f.text)), el('p', { class: 'note' }, pick(f.leads)), ...(spoilers ? [el('p', { class: 'spoiler' }, pick(f.spoiler))] : [])),
    el('div', { class: 'film-actions' },
      el('button', { class: 'btn', 'data-k': 'art', click: () => openArt('film', f.id) }, t('art')),
      el('button', { class: seen ? 'btn solid-btn' : 'btn', 'data-k': 'seen', 'aria-pressed': String(seen), click: () => { store.toggleWatched(f.id); audio.play('tick'); } }, t(seen ? 'watched' : 'markWatched')),
      el('div', { class: 'row' },
        el('button', { class: 'text-btn', 'data-k': 'prev', click: () => goFilm(Math.max(0, film - 1)) }, t('prev')),
        el('button', { class: 'text-btn', 'data-k': 'next', click: () => goFilm(Math.min(films.length - 1, film + 1)) }, t('next')))),
    el('div', { class: 'film-tools' },
      el('button', { 'data-k': 'rel', 'aria-pressed': String(!byStory), click: toggle(false) }, t('release')),
      el('button', { 'data-k': 'sto', 'aria-pressed': String(byStory), title: t('storyNote'), click: toggle(true) }, t('story')),
      el('button', { 'data-k': 'spo', 'aria-pressed': String(spoilers), click: () => store.set({ spoilers: !spoilers }) }, t('spoilers')),
      el('a', { 'data-k': 'tra', href: trailerUrl(f.title.en, f.year), target: '_blank', rel: 'noopener noreferrer' }, t('trailer')),
      el('button', { 'data-k': 'wat', click: openWatchlist }, `${t('watchlist')} ${watched.length}/${films.length}`)));
}

function drawPortals(): void {
  render($('#portal-list'), ...WORLD_IDS.map((id, i) => el('button', { 'data-k': id, style: `--c:${WORLD_COLORS[i]}`, click: () => void enterWorld(i) }, pick(THEMES[id]))));
}

/* ---------- worlds ---------- */
let travelling = false;
const veil = { r: 0 };
const paintVeil = () => { $('#veil').style.clipPath = `circle(${veil.r}% at 50% 50%)`; };
async function enterWorld(i: number): Promise<void> {
  if (!world || travelling) return;
  travelling = true;
  $('#veil').style.setProperty('--veil', WORLD_COLORS[i >= 0 ? i : Math.max(0, world.world)]);
  const time = calm() ? 0.01 : 0.45;
  const cover = () => new Promise<void>((done) => {
    gsap.to(veil, { r: 120, duration: time, ease: 'power2.in', onUpdate: paintVeil, onComplete: () => done() });
  });
  await world.travel(i, cover, () => {
    root.classList.toggle('away', i >= 0);
    $('#world-ui').hidden = i < 0;
    document.body.style.overflow = i >= 0 ? 'hidden' : '';
    if (i >= 0) {
      $('#world-name').textContent = pick(THEMES[WORLD_IDS[i]]);
      $('#world-text').textContent = pick(WORLD_TEXT[WORLD_IDS[i]]);
      $('#world-back').focus({ preventScroll: true });
    }
    gsap.to(veil, { r: 0, duration: time * 1.6, ease: 'power3.out', onUpdate: paintVeil });
  });
  travelling = false;
}

/* ---------- dialogs ---------- */
type DialogName = 'dossier' | 'search' | 'watchlist' | 'settings' | 'passform' | 'menu' | 'art';
const dialog = (name: DialogName) => $<HTMLDialogElement>(`#d-${name}`);
function show(name: DialogName): void {
  document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== dialog(name)) (d as HTMLDialogElement).close(); });
  if (!dialog(name).open) dialog(name).showModal();
  root.classList.add('modal');
}
const closeButton = (name: DialogName) => el('button', { class: 'close', 'data-k': 'close', click: () => dialog(name).close() }, t('close'));
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) root.classList.remove('modal');
    if (d.id === 'd-dossier') { openHero = null; if (world) world.sheet = 0; }
  });
  d.addEventListener('click', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
});

function drawDossier(): void {
  const d = openHero && dossierById.get(openHero);
  if (!d) return;
  const fav = store.get().favourite === d.id;
  const row = (key: Key, ...value: (Node | string)[]) => [el('dt', {}, t(key)), el('dd', {}, ...value)];
  render(dialog('dossier'),
    el('div', { class: 'top' }, closeButton('dossier')),
    el('button', { class: 'cover', 'data-k': 'art', 'aria-label': t('art'), click: () => openArt('hero', d.id) }, el('img', { src: smallArt('hero', d.id), alt: '', width: '1280', height: '720' }), el('span', {}, t('art'))),
    el('h2', {}, pick(d.name)), el('p', { class: 'real' }, pick(d.real)), el('p', { class: 'bio' }, pick(d.bio)),
    el('dl', { class: 'facts' },
      ...row('team', pick(d.teams)), ...row('powers', pick(d.powers)),
      ...row('films', ...d.films.map((id) => el('button', { click: () => { dialog('dossier').close(); showFilm(id); } }, pick(filmById.get(id)!.title)))),
      ...row('links', ...d.links.map((id) => el('button', { click: () => openDossier(id) }, pick(dossierById.get(id)!.name)))),
      ...row('source', pick(d.source))),
    el('button', { class: fav ? 'btn solid-btn' : 'btn', 'data-k': 'fav', 'aria-pressed': String(fav), click: () => store.set({ favourite: fav ? null : d.id }) }, t(fav ? 'favourited' : 'favourite')),
    el('p', { class: 'note', style: 'margin-top:22px' }, t('sculptureNote')));
}
const smallArt = (kind: ArtKind, id: string) => ownArt(`${kind}-${id}`) ?? artUrl(kind, id, 'small');
function showArt(kind: ArtKind, id: string): void {
  if (kind === 'film') world?.rail.setArt(id, smallArt(kind, id));
  else world?.gallery.setArt(id, smallArt(kind, id), !!ownArt(`${kind}-${id}`));
}
async function importArt(list: File[]): Promise<void> {
  const pictures = list.filter((f) => f.type.startsWith('image/'));
  let added = 0;
  const missed: string[] = [];
  toast(t('bulkBusy'));
  for (const file of pictures) {
    try {
      let kind = kindFromPath(file.webkitRelativePath);
      if (!kind) {
        const probe = await createImageBitmap(file);
        kind = probe.height > probe.width ? 'film' : 'hero';
        probe.close();
      }
      const key = matchArt(file.name, kind);
      if (!key) { missed.push(file.name); continue; }
      await saveOwnArt(key, file);
      showArt(kind, key.slice(5));
      added++;
    } catch { missed.push(file.name); }
  }
  // Ask the browser not to clear the pictures when the disk runs low.
  if (added) void navigator.storage?.persist?.();
  const status = document.getElementById('bulk-status');
  const text = `${t('bulkDone')} ${added}${missed.length ? `. ${t('bulkMissed')} ${missed.join(', ')}` : ''}`;
  if (status) status.textContent = text;
  toast(text);
  drawAll();
}
function bulkPicker(): HTMLElement {
  const input = (folder: boolean) => {
    const node = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, 'data-k': folder ? 'bulk-folder' : 'bulk-files', change: () => { const chosen = [...(node.files ?? [])]; node.value = ''; void importArt(chosen); } });
    if (folder) node.webkitdirectory = true;
    return node;
  };
  const folder = input(true);
  const some = input(false);
  return el('div', { class: 'bulk' }, el('strong', {}, t('bulk')), el('p', {}, t('bulkNote')),
    el('div', { class: 'row' }, el('button', { class: 'btn', click: () => folder.click() }, t('bulkFolder')), el('button', { class: 'btn', click: () => some.click() }, t('bulkFiles'))),
    folder, some, el('p', { id: 'bulk-status', role: 'status' }));
}
/** The preview shows at once; the 4K file loads only when somebody opens it. */
function openArt(kind: ArtKind, id: string): void {
  const key = `${kind}-${id}`;
  const own = ownArt(key);
  const title = pick(kind === 'film' ? filmById.get(id)!.title : dossierById.get(id)!.name);
  const note = t(own ? 'ownNote' : 'artNote');
  const full = artUrl(kind, id, 'full');
  const img = el('img', { src: smallArt(kind, id), alt: `${title}. ${note}` });
  if (!own) {
    const big = new Image();
    big.onload = () => { img.src = full; };
    big.src = full;
  }
  const refresh = () => {
    showArt(kind, id);
    openArt(kind, id);
  };
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/avif', hidden: true, change: () => {
    const chosen = file.files?.[0];
    if (chosen) saveOwnArt(key, chosen).then(refresh, () => toast(t('ownFail')));
  } });
  render(dialog('art'),
    el('div', { class: 'top' },
      el('div', { class: 'row' },
        el('button', { class: 'text-btn', 'data-k': 'own', click: () => file.click() }, t('own')), file,
        own ? el('button', { class: 'text-btn', 'data-k': 'unown', click: () => void removeOwnArt(key).then(refresh, () => toast(t('ownFail'))) }, t('ownRemove'))
          : el('a', { class: 'text-btn', href: full, download: `nexus-${key}.webp` }, t('saveArt'))),
      closeButton('art')),
    el('figure', { class: kind }, img, el('figcaption', {}, el('strong', {}, title), el('span', {}, note))));
  show('art');
}
function openDossier(id: string): void {
  openHero = id;
  goHero(dossiers.findIndex((d) => d.id === id));
  if (world) world.sheet = 1;
  audio.play('pulse');
  drawDossier();
  show('dossier');
  dialog('dossier').scrollTop = 0;
}
function showFilm(id: string): void {
  goFilm(order().findIndex((f) => f.id === id));
}

let query = '';
let tag: Tag | null = null;
function drawHits(): void {
  const open = (h: Hit) => () => {
    dialog('search').close();
    if (h.kind === 'dossier') openDossier(h.id);
    else if (h.kind === 'film') showFilm(h.id);
    else { showArtifact(artifacts.findIndex((a) => a.id === h.id)); goChapterMid('vault'); }
  };
  const hits = search(query, tag);
  render($('#hits'), ...(hits.length ? hits.map((h) => el('button', { click: open(h) }, el('strong', {}, pick(h.title)), el('span', {}, pick(h.meta)))) : [el('p', {}, t('noHits'))]));
}
const goChapterMid = (id: string) => { const i = CHAPTERS.indexOf(id as (typeof CHAPTERS)[number]); jump(topOf(i) + spanOf(i) * 0.3); };
function drawSearch(): void {
  const input = el('input', { type: 'search', 'data-k': 'q', placeholder: t('searchPlaceholder'), 'aria-label': t('search'), input: (e) => { query = (e.target as HTMLInputElement).value; drawHits(); } });
  input.value = query;
  render(dialog('search'), el('div', { class: 'top' }, el('h2', {}, t('search')), closeButton('search')), el('div', { style: 'margin-top:16px' }, input),
    el('div', { class: 'chips' }, ...Object.entries(TAGS).map(([id, label]) => el('button', { 'data-k': id, 'aria-pressed': String(tag === id), click: () => { tag = tag === id ? null : (id as Tag); drawSearch(); } }, pick(label)))),
    el('div', { id: 'hits', class: 'hits', 'aria-live': 'polite' }));
  drawHits();
}
function openSearch(filter: Tag | null = null): void {
  query = '';
  tag = filter;
  drawSearch();
  show('search');
  dialog('search').querySelector('input')!.focus();
}

let listFilter: 'all' | 'unseen' | 'watched' = 'all';
let armed = false;
function drawWatchlist(): void {
  const { watched } = store.get();
  const list = films.filter((f) => listFilter === 'all' || watched.includes(f.id) === (listFilter === 'watched'));
  render(dialog('watchlist'), el('div', { class: 'top' }, el('h2', {}, `${t('watchlist')} ${watched.length}/${films.length}`), closeButton('watchlist')),
    el('div', { class: 'chips' }, ...(['all', 'unseen', 'watched'] as const).map((k) => el('button', { 'data-k': k, 'aria-pressed': String(listFilter === k), click: () => { listFilter = k; drawWatchlist(); } }, t(k)))),
    el('div', { class: 'films-list' }, ...(list.length ? list.map((f) => {
      const box = el('input', { type: 'checkbox', 'data-k': f.id, change: () => store.toggleWatched(f.id) });
      box.checked = watched.includes(f.id);
      return el('label', {}, box, pick(f.title), el('span', {}, String(f.year)));
    }) : [el('p', {}, t('emptyList'))])),
    el('button', { class: 'btn', style: 'margin-top:20px', 'data-k': 'wipe', click: () => { if (armed) { armed = false; store.set({ watched: [] }); } else armed = true; drawWatchlist(); } }, t(armed ? 'resetSure' : 'resetProgress')));
}
function openWatchlist(): void {
  armed = false;
  drawWatchlist();
  show('watchlist');
}

function drawSettings(): void {
  const s = store.get();
  const group = (label: Key, current: string, options: [string, string][], set: (v: string) => void) =>
    el('div', { class: 'set', role: 'group', 'aria-label': t(label) }, el('span', {}, t(label)),
      el('div', { class: 'chips' }, ...options.map(([v, text]) => el('button', { 'data-k': `${label}-${v}`, 'aria-pressed': String(v === current), click: () => { set(v); drawSettings(); } }, text))));
  const put = <K extends keyof AppState>(key: K) => (v: string) => store.set({ [key]: v } as Partial<AppState>);
  const onOff: [string, string][] = [['on', t('on')], ['off', t('off')]];
  render(dialog('settings'), el('div', { class: 'top' }, el('h2', {}, t('settings')), closeButton('settings')), bulkPicker(), el('div', { style: 'margin-top:14px' },
    group('language', s.lang, [['en', 'English'], ['ru', 'Русский']], put('lang')),
    group('theme', s.theme, Object.entries(THEMES).map(([id, n]) => [id, pick(n)]), put('theme')),
    group('sound', audio.enabled ? 'on' : 'off', onOff, (v) => { if ((v === 'on') !== audio.enabled) void audio.toggle().then(() => audio.chapter(chapter)); }),
    group('motion', s.motion, [['full', t('full')], ['reduced', t('reduced')]], put('motion')),
    group('graphics', s.quality, (['auto', 'low', 'medium', 'high'] as const).map((q) => [q, t(q)]), put('quality')),
    group('cursor', s.cursor ? 'on' : 'off', onOff, (v) => store.set({ cursor: v === 'on' }))),
    ...(world ? [el('button', { class: 'btn', style: 'margin-top:20px', 'data-k': 'demo', click: startDemo }, t('demo'))] : []));
}

/* ---------- pass ---------- */
function passData(): PassData {
  const s = store.get();
  const fav = s.favourite ? dossierById.get(s.favourite) : undefined;
  return {
    name: s.passName.trim() || t('guest'), id: s.passId, favourite: fav ? pick(fav.name) : t('none'), universe: pick(THEMES[s.theme]), accent: ACCENTS[s.theme],
    labels: { name: t('passName'), favourite: t('favHero'), universe: t('universe'), role: t('role'), note: t('passNote') },
  };
}
const refreshPass = () => world?.setPass(passData());
function drawPassForm(): void {
  const s = store.get();
  const name = el('input', { maxlength: '24', 'data-k': 'name', autocomplete: 'off', input: (e) => store.set({ passName: (e.target as HTMLInputElement).value }) });
  name.value = s.passName;
  const select = (value: string, options: [string, string][], set: (v: string) => void) => {
    const node = el('select', { change: (e) => set((e.target as HTMLSelectElement).value) }, ...options.map(([v, text]) => el('option', { value: v }, text)));
    node.value = value;
    return node;
  };
  render(dialog('passform'), el('div', { class: 'top' }, el('h2', {}, t('pass')), closeButton('passform')),
    el('div', { class: 'fields' },
      el('label', {}, t('passName'), name),
      el('label', {}, t('favHero'), select(s.favourite ?? '', [['', t('none')], ...dossiers.map((d): [string, string] => [d.id, pick(d.name)])], (v) => store.set({ favourite: v || null }))),
      el('label', {}, t('universe'), select(s.theme, Object.entries(THEMES).map(([id, n]) => [id, pick(n)]), (v) => store.set({ theme: v as ThemeId })))),
    el('button', { class: 'btn solid-btn', click: () => void downloadPass() }, t('download')), el('p', { class: 'note', style: 'margin-top:14px' }, t('localOnly')));
}
async function downloadPass(): Promise<void> {
  const { drawPass } = await import('./scenes/AccessPass');
  const canvas = document.createElement('canvas');
  drawPass(canvas, passData());
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    el('a', { href: url, download: `nexus-pass-${store.get().passId}.png` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(t('downloaded'));
  }, 'image/png');
}
async function share(): Promise<void> {
  const url = location.href.split('#')[0];
  try {
    if (navigator.share) await navigator.share({ title: 'NEXUS', url });
    else { await navigator.clipboard.writeText(url); toast(t('copied')); }
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast(t('copyFail'));
  }
}

/* ---------- terminal ---------- */
const go = (id: string) => (id === 'heroes' ? goHero(0) : id === 'films' ? goFilm(0) : id === 'core' ? goChapter(id) : goChapterMid(id));
function log(text: string, mine = false): void {
  const node = $('#log');
  node.append(el('p', mine ? { class: 'you' } : {}, text));
  while (node.childElementCount > 40) node.firstElementChild!.remove();
  node.scrollTop = node.scrollHeight;
}
function submit(text: string): void {
  if (text.trim()) log(text.trim(), true);
  world?.orb.pulse();
  audio.play('pulse');
  // Navigation waits a moment, so the reply and the pulse are seen first.
  const later = (fn: () => void) => { setTimeout(fn, calm() ? 200 : 900); };
  const reply = runCommand(text, {
    go: (id) => later(() => go(id)), dossier: (id) => later(() => openDossier(id)), film: (id) => later(() => showFilm(id)),
    artifact: (id) => later(() => { showArtifact(artifacts.findIndex((a) => a.id === id)); goChapterMid('vault'); }),
    team: (id) => later(() => openSearch(id as Tag)), theme: (id) => { store.set({ theme: id as ThemeId }); world?.orb.pulse(ACCENTS[id as ThemeId]); },
    watchlist: () => later(openWatchlist), protocol: () => [0, 350, 700].forEach((ms, i) => setTimeout(() => { world?.orb.pulse(['#ffad42', '#a06bff', '#5cd9ff'][i]); audio.play('portal'); }, ms)),
    demo: () => later(startDemo), diagnostic: () => { $('#diag').hidden = !$('#diag').hidden; },
  });
  log(reply);
  if (speaking && 'speechSynthesis' in window) {
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(reply);
    line.lang = store.get().lang === 'ru' ? 'ru-RU' : 'en-US';
    speechSynthesis.speak(line);
  }
}
interface Recogniser { lang: string; onresult: ((e: { results: { [i: number]: { [i: number]: { transcript: string } } } }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start(): void }
function setupVoice(): void {
  const w = window as unknown as Record<string, (new () => Recogniser) | undefined>;
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  const button = $('#voice');
  if (!Speech) { button.hidden = true; return; }
  let warned = false;
  button.addEventListener('click', () => {
    if (!warned) { warned = true; toast(t('voiceNote')); }
    const rec = new Speech();
    rec.lang = store.get().lang === 'ru' ? 'ru-RU' : 'en-US';
    button.setAttribute('aria-pressed', 'true');
    rec.onresult = (e) => submit(e.results[0][0].transcript);
    rec.onend = rec.onerror = () => button.setAttribute('aria-pressed', 'false');
    rec.start();
  });
}

/* ---------- demo ---------- */
function startDemo(): void {
  if (!world) return;
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
  scrollTo({ top: 0, behavior: 'instant' });
  world.demo = true;
  world.toggleCore(true);
  root.classList.add('demo');
  toast(t('demoExit'));
  const stop = () => {
    world!.demo = false;
    world!.toggleCore(false);
    root.classList.remove('demo');
    ['pointerdown', 'keydown'].forEach((n) => removeEventListener(n, stop));
  };
  setTimeout(() => ['pointerdown', 'keydown'].forEach((n) => addEventListener(n, stop)), 400);
}

/* ---------- shared rendering ---------- */
function applyPrefs(): void {
  const s = store.get();
  root.lang = s.lang;
  root.classList.toggle('calm', s.motion === 'reduced');
  root.classList.toggle('cursor', s.cursor);
  root.style.setProperty('--accent', ACCENTS[s.theme]);
}
function drawAll(): void {
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t as Key); });
  $<HTMLInputElement>('#term-input').placeholder = t('termPlaceholder');
  $('#core-hint').textContent = t(matchMedia('(pointer: coarse)').matches ? 'hintTouch' : 'hintDrag');
  drawNav(); drawHero(); drawFlat(); drawVault(); drawFilm(); drawPortals();
}
store.subscribe((s, changed) => {
  applyPrefs();
  if (changed.has('lang')) { drawAll(); if (dialog('settings').open) drawSettings(); }
  if (changed.has('theme')) world?.setTheme(s.theme);
  if (changed.has('quality')) world?.perf.setMode(s.quality);
  if (changed.has('lang') || changed.has('watched')) { world?.setFilms(order()); drawFilm(); if (dialog('watchlist').open) drawWatchlist(); }
  if (changed.has('spoilers')) drawFilm();
  if (changed.has('favourite')) drawDossier();
  if (['lang', 'theme', 'favourite', 'passName'].some((k) => changed.has(k as keyof AppState))) refreshPass();
});

function bind(): void {
  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', readScroll);
  document.addEventListener('click', (e) => {
    const target = e.target as Element;
    const opener = target.closest<HTMLElement>('[data-open]')?.dataset.open;
    if (opener === 'search') openSearch();
    if (opener === 'settings') { drawSettings(); show('settings'); }
    if (opener === 'passform') { drawPassForm(); show('passform'); }
    if (opener === 'menu') {
      render(dialog('menu'), el('div', { class: 'top' }, el('button', { class: 'text-btn', click: () => { drawSettings(); show('settings'); } }, t('settings')), closeButton('menu')),
        el('nav', {}, ...CHAPTERS.map((id, i) => el('a', { href: `#${id}`, click: () => dialog('menu').close() }, t(CHAPTER_KEYS[i])))));
      show('menu');
    }
    const link = target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (link && !e.ctrlKey && !e.metaKey) {
      const id = link.hash.slice(1);
      if (!CHAPTERS.includes(id as (typeof CHAPTERS)[number])) return;
      e.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      go(id);
    }
  });
  addEventListener('popstate', () => go(location.hash.slice(1) || 'core'));
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); if (!root.classList.contains('booting')) openSearch(); }
    if (e.key === 'Escape' && root.classList.contains('away')) void enterWorld(-1);
  });
  $('#world-back').addEventListener('click', () => void enterWorld(-1).then(() => $('#portal-list button').focus({ preventScroll: true })));
  $('#journey-next').addEventListener('click', () => go(CHAPTERS[Math.min(CHAPTERS.length - 1, chapter + 1)]));
  $('#share').addEventListener('click', () => void share());
  $('#speak').addEventListener('click', (e) => { speaking = !speaking; (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(speaking)); toast(`${t('speak')}: ${t(speaking ? 'on' : 'off')}`); });
  $('#term-form').addEventListener('submit', (e) => { e.preventDefault(); const input = $<HTMLInputElement>('#term-input'); submit(input.value); input.value = ''; });
  addEventListener('pointermove', (e) => {
    const c = $('#cursor');
    c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    if ((e.target as Element).closest?.('a,button')) { c.classList.add('on'); c.firstElementChild!.textContent = ''; } else if (!c.firstElementChild!.textContent) c.classList.remove('on');
  });
  setInterval(() => { if (world && !$('#diag').hidden) $('#diag').textContent = world.diagnostics(); }, 400);
  setupVoice();
}

async function boot(): Promise<void> {
  root.classList.add('booting');
  history.scrollRestoration = 'manual';
  await loadOwnArt();
  applyPrefs();
  drawAll();
  bind();
  const percent = (n: number) => { $('#percent').textContent = `${n}%`; };
  try {
    if (new URLSearchParams(location.search).has('flat')) throw new Error('Simplified version requested');
    percent(10);
    await Promise.all([document.fonts.load('900 100px "Sofia Sans Extra Condensed Variable"', 'NEXUS Привет'), document.fonts.load('500 20px "IBM Plex Mono"', 'NX Имя')]);
    percent(30);
    const { World } = await import('./experience/World');
    percent(50);
    world = new World($<HTMLCanvasElement>('#world'), {
      openDossier: (i) => openDossier(dossiers[i].id), goFilm: (i) => { if (i === film) openArt('film', order()[i].id); else goFilm(i); }, enterWorld: (i) => void enterWorld(i),
      variantFound: () => { toast(t('variant')); audio.play('portal'); },
      hint: (h) => { const c = $('#cursor'); c.classList.toggle('on', !!h); c.firstElementChild!.textContent = h ? t(h === 'drag' ? 'rotate' : 'inspect').split(':')[0] : ''; },
    });
    percent(70);
    world.setFilms(order());
    refreshPass();
    await world.prepare();
    percent(100);
    world.start();
    world.rail.loadArt((id) => smallArt('film', id));
    dossiers.forEach((d) => showArt('hero', d.id));
  } catch (error) {
    console.info('NEXUS runs without 3D:', (error as Error).message);
    world = null;
    root.classList.add('flat');
  }
  const start = location.hash.slice(1);
  if (world) {
    const intro = world.intro(store.get().introSeen || (!!start && start !== 'core'));
    $('#skip-intro').addEventListener('click', () => intro.progress(1));
    await intro.then();
    store.set({ introSeen: true });
  } else toast(t('flat'));
  root.classList.remove('booting');
  if (CHAPTERS.includes(start as (typeof CHAPTERS)[number]) && start !== 'core') {
    root.style.scrollBehavior = 'auto';
    go(start);
    root.style.scrollBehavior = '';
  }
  readScroll();
  log(t('termPlaceholder'));
}

void boot();
