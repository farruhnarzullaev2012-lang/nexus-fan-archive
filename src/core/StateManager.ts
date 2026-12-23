import type { Lang } from '../data/types';

export type ThemeId = 'nexus' | 'forge' | 'prism' | 'strata' | 'aureole';
export type Quality = 'low' | 'medium' | 'high' | 'auto';

export interface AppState {
  lang: Lang;
  theme: ThemeId;
  quality: Quality;
  motion: 'full' | 'reduced';
  cursor: boolean;
  spoilers: boolean;
  watched: string[];
  favourite: string | null;
  passName: string;
  passId: string;
  introSeen: boolean;
}

const KEY = 'nexus-archive:v1';
const LANGS = ['en', 'ru'];
const THEMES = ['nexus', 'forge', 'prism', 'strata', 'aureole'];
const QUALITIES = ['low', 'medium', 'high', 'auto'];

function newPassId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `NX-${hex.slice(0, 4)}-${hex.slice(4)}`;
}

function defaults(): AppState {
  return {
    lang: 'en',
    theme: 'nexus',
    quality: 'auto',
    motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : 'full',
    cursor: true,
    spoilers: false,
    watched: [],
    favourite: null,
    passName: '',
    passId: newPassId(),
    introSeen: false,
  };
}

/** Stored data is untrusted: every field is checked before it is used. */
function load(): AppState {
  const base = defaults();
  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object') return base;
    raw = parsed as Record<string, unknown>;
  } catch {
    return base;
  }
  if (LANGS.includes(raw.lang as string)) base.lang = raw.lang as Lang;
  if (THEMES.includes(raw.theme as string)) base.theme = raw.theme as ThemeId;
  if (QUALITIES.includes(raw.quality as string)) base.quality = raw.quality as Quality;
  if (raw.motion === 'full' || raw.motion === 'reduced') base.motion = raw.motion;
  if (typeof raw.cursor === 'boolean') base.cursor = raw.cursor;
  if (typeof raw.spoilers === 'boolean') base.spoilers = raw.spoilers;
  if (typeof raw.introSeen === 'boolean') base.introSeen = raw.introSeen;
  if (Array.isArray(raw.watched)) {
    base.watched = [...new Set(raw.watched.filter((x): x is string => typeof x === 'string'))];
  }
  if (typeof raw.favourite === 'string') base.favourite = raw.favourite;
  if (typeof raw.passName === 'string') base.passName = raw.passName.slice(0, 24);
  if (typeof raw.passId === 'string' && /^NX-[0-9A-F]{4}-[0-9A-F]{4}$/.test(raw.passId)) {
    base.passId = raw.passId;
  }
  return base;
}

type Listener = (state: Readonly<AppState>, changed: ReadonlySet<keyof AppState>) => void;

export class StateManager {
  private state = load();
  private listeners = new Set<Listener>();

  constructor() {
    this.save();
  }

  get(): Readonly<AppState> {
    return this.state;
  }

  set(patch: Partial<AppState>): void {
    const changed = new Set<keyof AppState>();
    for (const key of Object.keys(patch) as (keyof AppState)[]) {
      if (this.state[key] !== patch[key]) changed.add(key);
    }
    if (!changed.size) return;
    this.state = { ...this.state, ...patch };
    this.save();
    this.listeners.forEach((fn) => fn(this.state, changed));
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  toggleWatched(id: string): void {
    const has = this.state.watched.includes(id);
    this.set({ watched: has ? this.state.watched.filter((x) => x !== id) : [...this.state.watched, id] });
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      // Private mode or full storage: the site still works for this session.
    }
  }
}

export const store = new StateManager();
