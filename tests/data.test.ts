import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { dossiers, dossierById } = await server.ssrLoadModule('/src/data/heroes.ts');
  const { films, filmById } = await server.ssrLoadModule('/src/data/films.ts');
  const { artifacts } = await server.ssrLoadModule('/src/data/artifacts.ts');
  const { search } = await server.ssrLoadModule('/src/data/search.ts');

  assert.equal(dossierById.size, dossiers.length, 'duplicate dossier id');
  assert.equal(filmById.size, films.length, 'duplicate film id');
  assert.equal(new Set(films.map((f: any) => f.story)).size, films.length, 'duplicate story position');
  for (const d of dossiers) {
    for (const id of d.films) assert.ok(filmById.has(id), `${d.id}: unknown film ${id}`);
    for (const id of d.links) assert.ok(dossierById.has(id), `${d.id}: unknown link ${id}`);
  }
  films.reduce((prev: number, f: any) => (assert.ok(f.year >= prev, `${f.id} out of order`), f.year), 0);

  const first = (q: string, tag?: string) => search(q, tag)[0]?.id;
  assert.equal(first('tony stark'), 'iron-man');
  assert.equal(first('tchalla'), 'black-panther');
  assert.equal(first('Локи'), 'loki');
  assert.equal(first('ragnarok'), 'ragnarok');
  assert.equal(first('мьельнир'), 'mjolnir');
  assert.ok(search('guardians of the galaxy').some((h: any) => h.id === 'star-lord'));
  assert.ok(search('', 'villains').every((h: any) => h.kind === 'dossier'));
  assert.equal(search('zzzz').length, 0);
  console.log(`OK: ${dossiers.length} dossiers, ${films.length} films, ${artifacts.length} artifacts`);
} finally {
  await server.close();
}
