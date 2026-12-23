import * as THREE from 'three';
import { smooth } from './geometry';
import { FILM_STEP } from '../scenes/FilmRail';
import { HERO_STEP } from '../scenes/Exhibits';
import { PLACES } from '../scenes/QuantumTimeline';
import { dossiers } from '../data/heroes';
import { films } from '../data/films';

export const CHAPTERS = ['core', 'heroes', 'vault', 'films', 'multiverse', 'terminal', 'pass'] as const;
export type Chapter = (typeof CHAPTERS)[number];

interface Shot { at: number; pos: [number, number, number]; look: [number, number, number]; bg: string; accent: string; env: number }

const H0 = PLACES.heroes;
const H1 = PLACES.heroes + (dossiers.length - 1) * HERO_STEP;
const F0 = PLACES.films;
const F1 = PLACES.films + (films.length - 1) * FILM_STEP;
const V = PLACES.vault;
const M = PLACES.multiverse;
const T = PLACES.terminal;
const P = PLACES.pass;

/** `at` = chapter index + progress inside that chapter's scroll section. */
const SHOTS: Shot[] = [
  { at: 0, pos: [0, 0.3, 15], look: [0, 0, 0], bg: '#e9e7e1', accent: '#e62429', env: 0.62 },
  { at: 0.35, pos: [1.2, 0.4, 11.5], look: [1.4, 0, 0], bg: '#d3d4d6', accent: '#e62429', env: 0.6 },
  { at: 0.62, pos: [2.6, 0.2, 5.4], look: [3.4, 0, 0], bg: '#5b626e', accent: '#c81f2a', env: 0.45 },
  { at: 0.8, pos: [7.5, 0.4, 1.2], look: [16, 1, -1.5], bg: '#12151c', accent: '#5cd9ff', env: 0.3 },
  { at: 1, pos: [H0 - 5, 0.6, 11], look: [H0 - 3, 0, -1], bg: '#0d0f15', accent: '#5cd9ff', env: 0.42 },
  { at: 1.06, pos: [H0 - 2.4, 0.3, 11.5], look: [H0 - 2.2, 0, -1], bg: '#0d0f15', accent: '#5cd9ff', env: 0.42 },
  { at: 1.92, pos: [H1 - 2.4, 0.3, 11.5], look: [H1 - 2.2, 0, -1], bg: '#100d14', accent: '#8f7bff', env: 0.42 },
  { at: 2, pos: [V - 9, 2.2, 10], look: [V - 3, 0.6, -1], bg: '#08090d', accent: '#d6b26a', env: 0.3 },
  { at: 2.2, pos: [V - 2.4, 0.4, 11], look: [V - 2.4, 0, 0], bg: '#07080b', accent: '#d6b26a', env: 0.32 },
  { at: 2.8, pos: [V - 2.2, 0.2, 10.4], look: [V - 2.2, 0, 0], bg: '#07080b', accent: '#d6b26a', env: 0.32 },
  { at: 3, pos: [F0 - 5, 0, 11], look: [F0 - 1, -1.3, -1], bg: '#1b0609', accent: '#e62429', env: 0.38 },
  { at: 3.05, pos: [F0, -1.2, 12.6], look: [F0, -1.45, -1], bg: '#1b0609', accent: '#e62429', env: 0.42 },
  { at: 3.95, pos: [F1, -1.2, 12.6], look: [F1, -1.45, -1], bg: '#160a14', accent: '#a35bb5', env: 0.42 },
  { at: 4.1, pos: [M - 7, 1.4, 14], look: [M, 0, -5], bg: '#07060c', accent: '#795bff', env: 0.3 },
  { at: 4.35, pos: [M, -0.6, 14], look: [M, -1, -5], bg: '#06060b', accent: '#795bff', env: 0.32 },
  { at: 4.75, pos: [M, -0.6, 13], look: [M, -1, -5], bg: '#06060b', accent: '#795bff', env: 0.32 },
  { at: 5.1, pos: [T - 3, 1, 12], look: [T - 2.4, 0, 0], bg: '#081016', accent: '#5cd9ff', env: 0.34 },
  { at: 5.7, pos: [T - 2.4, 0.2, 10.6], look: [T - 2.4, 0, 0], bg: '#081016', accent: '#5cd9ff', env: 0.34 },
  { at: 6.2, pos: [P - 3.4, 0.6, 12], look: [P - 2.4, 0.3, 0], bg: '#7d0a14', accent: '#e62429', env: 0.5 },
  { at: 7, pos: [P - 2.4, 0.3, 10.8], look: [P - 2.4, 0.3, 0], bg: '#b5121c', accent: '#ff6a5a', env: 0.6 },
];

export interface Pose { pos: THREE.Vector3; look: THREE.Vector3; bg: THREE.Color; accent: THREE.Color; env: number }

/** Pure function of progress: scrolling back always retraces the same path. */
export class CameraController {
  readonly pose: Pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), bg: new THREE.Color(), accent: new THREE.Color(), env: 0.6 };
  private colors = SHOTS.map((s) => ({ bg: new THREE.Color(s.bg), accent: new THREE.Color(s.accent) }));

  sample(progress: number, aspect: number): Pose {
    let i = 0;
    while (i < SHOTS.length - 2 && progress > SHOTS[i + 1].at) i++;
    const a = SHOTS[i];
    const b = SHOTS[i + 1];
    const raw = Math.min(1, Math.max(0, (progress - a.at) / (b.at - a.at)));
    // Long gallery runs stay linear, so scroll distance maps to travel distance.
    const k = b.at - a.at > 0.85 ? raw : smooth(raw);
    const { pos, look, bg, accent } = this.pose;
    pos.fromArray(a.pos).lerp(new THREE.Vector3().fromArray(b.pos), k);
    look.fromArray(a.look).lerp(new THREE.Vector3().fromArray(b.look), k);
    bg.lerpColors(this.colors[i].bg, this.colors[i + 1].bg, k);
    accent.lerpColors(this.colors[i].accent, this.colors[i + 1].accent, k);
    this.pose.env = a.env + (b.env - a.env) * k;
    if (aspect < 1) this.portrait(progress, aspect);
    return this.pose;
  }

  /** On tall screens the object is centred in the upper part and the text sits below. */
  private portrait(progress: number, aspect: number): void {
    const { pos, look } = this.pose;
    const chapter = Math.min(6, Math.floor(progress));
    if (chapter === 1) { pos.x += 2.2; look.x += 2.2; }
    const centre = [2.2, null, V, null, M, T, P][chapter];
    if (centre !== null && !(chapter === 0 && progress > 0.7)) {
      const dx = (centre - look.x) * 0.92;
      pos.x += dx;
      look.x += dx;
    }
    const dolly = THREE.MathUtils.clamp(0.95 / aspect, 1, 1.75);
    pos.sub(look).multiplyScalar(dolly).add(look);
    const drop = chapter === 1 ? 1.3 : chapter === 3 ? 2.3 : 2.5;
    pos.y -= drop;
    look.y -= drop;
  }
}
