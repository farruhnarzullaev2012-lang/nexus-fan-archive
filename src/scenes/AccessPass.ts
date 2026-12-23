import * as THREE from 'three';
import { damp, plate } from '../core/geometry';
import { DISPLAY_FONT } from './FilmRail';
import { PLACES } from './QuantumTimeline';

export interface PassData {
  name: string;
  id: string;
  favourite: string;
  universe: string;
  labels: { name: string; favourite: string; universe: string; role: string; note: string };
  accent: string;
}

/** Shrinks text until it fits, then trims it, so nothing is ever cut off. */
function fit(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, weight = 800): void {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${DISPLAY_FONT}`; s -= 2; } while (ctx.measureText(text).width > max && s > 30);
  let out = text;
  while (ctx.measureText(out).width > max && out.length > 1) out = `${out.slice(0, -2).trimEnd()}…`;
  ctx.fillText(out, x, y);
}

/** Draws the pass face. The same drawing is the 3D texture and the PNG export. */
export function drawPass(canvas: HTMLCanvasElement, data: PassData): void {
  canvas.width = 1000;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#121419';
  ctx.fillRect(0, 0, 1000, 1500);
  ctx.fillStyle = data.accent;
  ctx.fillRect(0, 0, 1000, 560);
  ctx.fillStyle = '#0b0c10';
  fit(ctx, 'NEXUS', 60, 390, 880, 460, 900);
  ctx.font = '500 30px "IBM Plex Mono", monospace';
  ctx.fillText(data.id, 64, 490);
  // Generative seal: every pass id produces its own pattern.
  const seed = [...data.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  ctx.strokeStyle = '#0b0c10';
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const start = ((seed >> i) % 63) / 10;
    ctx.beginPath();
    ctx.arc(838, 470, 14 + i * 7, start, start + 2 + ((seed >> (i + 3)) % 30) / 10);
    ctx.stroke();
  }
  const row = (label: string, value: string, y: number, size: number) => {
    ctx.fillStyle = '#a9afb9';
    ctx.font = '500 28px "IBM Plex Mono", monospace';
    ctx.fillText(label, 64, y);
    ctx.fillStyle = '#f3f1eb';
    fit(ctx, value, 60, y + size * 0.92, 880, size);
  };
  row(data.labels.name, data.name, 660, 140);
  row(data.labels.favourite, data.favourite, 890, 96);
  row(data.labels.universe, data.universe, 1075, 96);
  ctx.fillStyle = data.accent;
  ctx.fillRect(64, 1240, 872, 6);
  ctx.fillStyle = '#f3f1eb';
  fit(ctx, data.labels.role, 60, 1345, 880, 84);
  ctx.fillStyle = '#a9afb9';
  ctx.font = '400 26px "IBM Plex Mono", monospace';
  ctx.fillText(data.labels.note, 64, 1425);
}

export class AccessPass {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  readonly canvas = document.createElement('canvas');
  readonly tilt = new THREE.Vector2();
  spin = 0;
  private swing = new THREE.Group();
  private texture: THREE.CanvasTexture;
  private strip = new THREE.MeshStandardMaterial({ color: '#08090d', emissive: '#e62429', emissiveIntensity: 1.6 });

  constructor() {
    this.group.position.set(PLACES.pass, 3.4, 0);
    this.canvas.width = 1000;
    this.canvas.height = 1500;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    const metal = new THREE.MeshStandardMaterial({ color: '#2a2d34', metalness: 1, roughness: 0.34 });
    const shape = new THREE.Shape();
    [[-1.4, -2.15], [1.05, -2.15], [1.55, -1.65], [1.55, 2.3], [-1.05, 2.3], [-1.55, 1.8], [-1.55, -2.0]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }), metal);
    body.position.z = -0.13;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.9), new THREE.MeshPhysicalMaterial({
      map: this.texture, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25, iridescence: 0.5, iridescenceIOR: 1.4, envMapIntensity: 0.5,
    }));
    face.position.set(0, 0.06, 0.11);
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.2, 0.05), this.strip);
    light.position.set(1.44, 0.2, 0.08);
    const loop = new THREE.Mesh(plate(6, 0.3, 0.14, 0, 0.16), metal);
    loop.position.set(0, 2.55, 0);
    this.hit = body;
    this.swing.add(body, face, light, loop);
    this.swing.position.y = -3.1;
    this.group.add(this.swing);
  }

  draw(data: PassData): void {
    drawPass(this.canvas, data);
    this.strip.emissive.set(data.accent);
    this.texture.needsUpdate = true;
  }

  update(time: number, dt: number, calm: boolean): void {
    this.group.rotation.z = calm ? 0 : Math.sin(time * 0.8) * 0.045;
    this.swing.rotation.y = damp(this.swing.rotation.y, this.tilt.x * 0.45 + this.spin, 4, dt);
    this.swing.rotation.x = damp(this.swing.rotation.x, -this.tilt.y * 0.22, 4, dt);
  }
}
