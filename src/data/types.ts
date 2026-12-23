export type Lang = 'en' | 'ru';
export type L10n = Record<Lang, string>;

export type Tag =
  | 'heroes' | 'villains' | 'avengers' | 'guardians'
  | 'xmen' | 'mystics' | 'cosmic' | 'technology';

/** Abstract sculpture families. None of them depicts a character or a prop. */
export type Form =
  | 'lattice' | 'strata' | 'knot' | 'shards' | 'orbits' | 'monolith'
  | 'coil' | 'bloom' | 'helix' | 'prism' | 'dunes' | 'swarm';

export interface Dossier {
  id: string;
  name: L10n;
  real: L10n;
  /** Which continuity the facts below come from. */
  source: L10n;
  teams: L10n;
  tags: Tag[];
  /** Original palette of the abstract sculpture: base, glow. */
  palette: [string, string];
  form: Form;
  bio: L10n;
  powers: L10n;
  films: string[];
  links: string[];
}

export interface Artifact {
  id: string;
  name: L10n;
  source: L10n;
  text: L10n;
  palette: [string, string];
  form: Form;
  keywords: string;
}

export interface Film {
  id: string;
  title: L10n;
  year: number;
  phase: number;
  minutes?: number;
  /** Position in story order; approximate where films overlap. */
  story: number;
  leads: L10n;
  text: L10n;
  spoiler: L10n;
}
