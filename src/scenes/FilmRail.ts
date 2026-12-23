import * as THREE from 'three';
import { damp } from '../core/geometry';
import { films } from '../data/films';
import type { Film, Lang } from '../data/types';
import { PLACES } from './QuantumTimeline';

export const FILM_STEP = 5.2;
export const DISPLAY_FONT = '"Sofia Sans Extra Condensed Variable", sans-serif';
const PHASE_TONES = ['#c9382f', '#c98a2e', '#6d7fd1', '#a35bb5', '#2f9a8f', '#c7c2b4'];

export function filmSpot(i: number): THREE.Vector3 {
  return new THREE.Vector3(PLACES.films + i * FILM_STEP, [0.35, -0.25, 0.15, -0.4][i % 4], [0, 0.8, -1.5, -0.4][i % 4]);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}

/** Film plates: original abstract key art with the title set by the site. */
function paint(canvas: HTMLCanvasElement, film: Film, lang: Lang, seen: boolean, art?: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const tone = PHASE_TONES[film.phase - 1];
  ctx.fillStyle = '#14161c';
  ctx.fillRect(0, 0, 512, 768);
  if (art) ctx.drawImage(art, 0, 0);
  const shade = ctx.createLinearGradient(0, 400, 0, 768);
  shade.addColorStop(0, '#08090d00');
  shade.addColorStop(0.55, '#08090dd9');
  shade.addColorStop(1, '#08090df5');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 400, 512, 368);
  ctx.fillStyle = tone;
  ctx.fillRect(0, seen ? 744 : 760, 512, 24);
  ctx.fillStyle = '#f3f1eb';
  let size = 76;
  let lines: string[];
  do {
    ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
    lines = wrap(ctx, film.title[lang], 456);
    size -= 5;
  } while ((lines.length * size > 190 || lines.some((l) => ctx.measureText(l).width > 456)) && size > 30);
  lines.forEach((l, i) => ctx.fillText(l, 28, 724 - (lines.length - 1 - i) * (size + 5)));
}

export class FilmRail {
  readonly group = new THREE.Group();
  readonly targets: THREE.Mesh[] = [];
  hovered = -1;
  private canvases: HTMLCanvasElement[] = [];
  private textures: THREE.CanvasTexture[] = [];
  private order: Film[] = films;
  private art = new Map<string, HTMLCanvasElement>();
  private repaint: (id: string) => void = () => {};

  constructor() {
    const geo = new THREE.BoxGeometry(2.5, 3.75, 0.12);
    const edge = new THREE.MeshStandardMaterial({ color: '#6b7079', metalness: 1, roughness: 0.4 });
    films.forEach((_, i) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 768;
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      const face = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.28 });
      const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, face, edge]);
      mesh.position.copy(filmSpot(i));
      mesh.userData.index = i;
      this.canvases.push(canvas);
      this.textures.push(map);
      this.targets.push(mesh);
      this.group.add(mesh);
    });
  }

  setData(order: Film[], lang: Lang, watched: readonly string[]): void {
    this.order = order;
    const draw = (film: Film, i: number) => {
      paint(this.canvases[i], film, lang, watched.includes(film.id), this.art.get(film.id));
      this.textures[i].needsUpdate = true;
    };
    order.forEach(draw);
    this.repaint = (id) => { const i = order.findIndex((f) => f.id === id); draw(order[i], i); };
  }

  /** Previews arrive in the background; plates show the title until then. */
  loadArt(source: (id: string) => string): void {
    films.forEach((film) => this.setArt(film.id, source(film.id)));
  }

  setArt(id: string, src: string): void {
    const img = new Image();
    img.onload = () => {
      // Keep only a plate-sized copy: dozens of full posters would fill memory.
      const copy = document.createElement('canvas');
      copy.width = 512;
      copy.height = 768;
      const k = Math.max(512 / img.naturalWidth, 768 / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      const ctx = copy.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (512 - w) / 2, (768 - h) / 2, w, h);
      this.art.set(id, copy);
      this.repaint(id);
    };
    img.src = src;
  }

  at(i: number): Film | undefined {
    return this.order[i];
  }

  update(focusX: number, dt: number): void {
    this.targets.forEach((mesh, i) => {
      const off = THREE.MathUtils.clamp((mesh.position.x - focusX) / 9, -1, 1);
      mesh.rotation.y = damp(mesh.rotation.y, -off * 0.5, 6, dt);
      const spot = filmSpot(i);
      mesh.position.z = damp(mesh.position.z, spot.z + (1 - Math.abs(off)) * 1.2 + (i === this.hovered ? 0.5 : 0), 6, dt);
    });
  }
}
