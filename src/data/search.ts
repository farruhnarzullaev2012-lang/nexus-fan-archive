import { artifacts } from './artifacts';
import { filmById, films } from './films';
import { dossiers } from './heroes';
import type { L10n, Tag } from './types';

export type HitKind = 'dossier' | 'artifact' | 'film';

export interface Hit {
  kind: HitKind;
  id: string;
  title: L10n;
  meta: L10n;
}

interface Entry extends Hit {
  tags: Tag[];
  names: string;
  body: string;
}

/** Lower-case, strip accents and punctuation so "tchalla" finds T'Challa. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’"«»*]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const both = (t: L10n) => `${t.en} ${t.ru}`;

const index: Entry[] = [
  ...dossiers.map((d): Entry => ({
    kind: 'dossier', id: d.id, title: d.name, meta: d.real, tags: d.tags,
    names: normalise(`${both(d.name)} ${both(d.real)}`),
    body: normalise(`${both(d.teams)} ${d.films.map((id) => both(filmById.get(id)!.title)).join(' ')}`),
  })),
  ...artifacts.map((a): Entry => ({
    kind: 'artifact', id: a.id, title: a.name, meta: { en: 'Artifact', ru: 'Артефакт' }, tags: [],
    names: normalise(both(a.name)), body: normalise(a.keywords),
  })),
  ...films.map((f): Entry => ({
    kind: 'film', id: f.id, title: f.title, meta: { en: `Film, ${f.year}`, ru: `Фильм, ${f.year}` }, tags: [],
    names: normalise(both(f.title)), body: normalise(both(f.leads)),
  })),
];

function score(entry: Entry, words: string[]): number {
  let total = 0;
  for (const word of words) {
    if (entry.names.startsWith(word)) total += 6;
    else if (` ${entry.names}`.includes(` ${word}`)) total += 4;
    else if (entry.names.includes(word)) total += 2;
    else if (entry.body.includes(word)) total += 1;
    else return 0;
  }
  return total;
}

export function search(query: string, tag: Tag | null = null, limit = 24): Hit[] {
  const words = normalise(query).split(' ').filter(Boolean);
  const pool = tag ? index.filter((e) => e.tags.includes(tag)) : index;
  if (!words.length) return pool.filter((e) => tag || e.kind === 'dossier').slice(0, limit);
  return pool
    .map((entry) => ({ entry, points: score(entry, words) }))
    .filter((r) => r.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, limit)
    .map((r) => r.entry);
}
