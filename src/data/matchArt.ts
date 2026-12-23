import { films } from './films.ts';
import { dossiers } from './heroes.ts';

export type ArtKind = 'film' | 'hero';
const words = (s: string): string[] => s.toLowerCase().replaceAll('\u0451', '\u0435').normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
interface Entry { key: string; kind: ArtKind; titles: string[][]; year: string }
const entries: Entry[] = [
  ...films.map((f): Entry => ({ key: `film-${f.id}`, kind: 'film', titles: [words(f.title.en), words(f.title.ru)], year: String(f.year) })),
  ...dossiers.map((d): Entry => ({ key: `hero-${d.id}`, kind: 'hero', titles: [words(d.name.en), words(d.name.ru)], year: '' })),
];

/** Every word of the file name must be in the title; the closest title wins and a tie matches nothing. */
export function matchArt(fileName: string, kind: ArtKind): string | null {
  const name = words(fileName.replace(/\.[^.]+$/, ''));
  if (!name.length) return null;
  let best = Infinity;
  let found: string | null = null;
  for (const e of entries) {
    if (e.kind !== kind) continue;
    for (const title of e.titles) {
      const asked = name.filter((w) => w !== e.year || title.includes(w));
      if (!asked.length || !asked.every((w) => title.includes(w))) continue;
      const extra = title.filter((w) => !asked.includes(w)).length;
      if (extra < best) { best = extra; found = e.key; }
      else if (extra === best && found !== e.key) found = null;
    }
  }
  return found;
}

/** The folder name decides the kind; without one, tall pictures are posters. */
export function kindFromPath(path: string): ArtKind | null {
  const folders = path.toLowerCase().normalize('NFC').split('/').slice(0, -1);
  if (folders.some((f) => /^(\u0433\u0435\u0440\u043e\u0438|heroes)$/.test(f))) return 'hero';
  if (folders.some((f) => /^(\u0444\u0438\u043b\u044c\u043c\u044b|films|movies)$/.test(f))) return 'film';
  return null;
}
