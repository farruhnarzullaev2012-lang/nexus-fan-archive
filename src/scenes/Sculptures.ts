import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grainTexture, plate, seeded } from '../core/geometry';
import type { Form } from '../data/types';

/**
 * Twelve families of original abstract sculpture. They are studies in rhythm
 * and mass; none of them depicts a character, a costume or a prop.
 * Each form is two merged meshes (body and light), so it costs two draw calls.
 */
interface Parts { body: THREE.BufferGeometry[]; light: THREE.BufferGeometry[] }
type Builder = (rnd: () => number) => Parts;

const place = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return g.translate(x, y, z);
};
const box = (x: number, y: number, z: number) => plate(4, Math.SQRT1_2, 1).scale(x * 0.86, y * 0.86, z * 0.86);

const builders: Record<Form, Builder> = {
  lattice: () => {
    const parts: Parts = { body: [], light: [] };
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) === 0) continue;
      parts.body.push(box(0.36, 0.36, 0.36).translate(x * 0.95, y * 0.95, z * 0.95));
      if (x < 1) parts.light.push(new THREE.BoxGeometry(0.62, 0.035, 0.035).translate(x * 0.95 + 0.475, y * 0.95, z * 0.95));
      if (y < 1) parts.body.push(new THREE.BoxGeometry(0.07, 0.62, 0.07).translate(x * 0.95, y * 0.95 + 0.475, z * 0.95));
    }
    return parts;
  },
  strata: (rnd) => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 13; i++) {
      const y = (i - 6) * 0.23;
      const r = 1.25 + Math.sin(i * 0.9) * 0.42;
      parts.body.push(place(plate(5 + (i % 3), r, 0.1, 0.16), rnd() * 0.2, y, 0, Math.PI / 2, i * 0.24));
      if (i % 3 === 1) parts.light.push(place(new THREE.TorusGeometry(r * 0.86, 0.022, 6, 48), 0, y + 0.11, 0, Math.PI / 2));
    }
    return parts;
  },
  knot: () => ({
    body: [new THREE.TorusKnotGeometry(1.05, 0.27, 220, 18, 2, 5)],
    light: [new THREE.TorusKnotGeometry(1.05, 0.035, 220, 6, 2, 5).scale(1.33, 1.33, 1.33)],
  }),
  shards: (rnd) => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 26; i++) {
      const len = 1.1 + rnd() * 1.5;
      const spike = new THREE.ConeGeometry(0.1 + rnd() * 0.13, len, 4).translate(0, len / 2 + 0.3, 0);
      const g = place(spike, 0, 0, 0, rnd() * Math.PI * 2, rnd() * Math.PI * 2, rnd() * Math.PI * 2);
      (i % 6 === 0 ? parts.light : parts.body).push(g);
    }
    parts.body.push(new THREE.IcosahedronGeometry(0.55, 0));
    return parts;
  },
  orbits: () => {
    const parts: Parts = { body: [], light: [new THREE.IcosahedronGeometry(0.36, 4)] };
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.TorusGeometry(0.72 + i * 0.2, 0.075 - i * 0.006, 10, 90, Math.PI * (1.3 + (i % 3) * 0.2));
      parts.body.push(place(ring, 0, 0, 0, i * 0.62, i * 0.45, i));
    }
    return parts;
  },
  monolith: () => {
    const parts: Parts = { body: [], light: [] };
    [[-0.72, 2.5], [-0.24, 3.3], [0.24, 2.9], [0.72, 1.9]].forEach(([x, h], i) => {
      parts.body.push(box(0.42, h, 0.8 + (i % 2) * 0.35).translate(x, (h - 3) * 0.3, (i % 2) * 0.16));
      if (i < 3) parts.light.push(new THREE.BoxGeometry(0.03, h * 0.8, 0.5).translate(x + 0.24, (h - 3) * 0.3, 0.2));
    });
    return parts;
  },
  coil: () => {
    const parts: Parts = { body: [], light: [] };
    for (let k = 0; k < 2; k++) {
      const pts = Array.from({ length: 90 }, (_, i) => {
        const t = i / 89;
        const a = t * Math.PI * 9 + k * Math.PI;
        const r = 0.25 + Math.sin(t * Math.PI) * 1.05;
        return new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * 3, Math.sin(a) * r);
      });
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, k ? 0.03 : 0.12, 10);
      (k ? parts.light : parts.body).push(tube);
    }
    return parts;
  },
  bloom: () => {
    const parts: Parts = { body: [], light: [new THREE.SphereGeometry(0.3, 24, 16)] };
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9 + ring * 3; i++) {
      const a = (i / (9 + ring * 3)) * Math.PI * 2 + ring * 0.2;
      const petal = plate(4, 0.3, 0.05, 0.3).scale(0.62, 1.7, 1).translate(0, 0.75 + ring * 0.32, 0).rotateX(0.95 - ring * 0.36);
      parts.body.push(petal.rotateZ(a));
    }
    return parts;
  },
  helix: () => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 22; i++) {
      const t = i / 21 - 0.5;
      const a = t * Math.PI * 3.4;
      parts.body.push(place(box(1.9 - Math.abs(t) * 1.1, 0.1, 0.34), 0, t * 3.1, 0, 0, a));
      const r = 1.02 - Math.abs(t) * 0.6;
      parts.light.push(new THREE.SphereGeometry(0.055, 10, 8).translate(Math.cos(a) * r, t * 3.1, -Math.sin(a) * r));
    }
    return parts;
  },
  prism: () => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 7; i++) {
      const s = 1.55 - i * 0.2;
      parts.body.push(place(plate(3, s, 0.09, 0, s * 0.36), 0, 0, (i - 3) * 0.34, 0, 0, i * 0.3));
    }
    parts.light.push(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8).rotateX(Math.PI / 2));
    return parts;
  },
  dunes: () => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 0.19;
      const h = Math.sqrt(Math.max(0.05, 1 - (x / 1.72) ** 2)) * 1.45 + Math.sin(i * 1.3) * 0.14;
      const fin = new THREE.CylinderGeometry(h, h, i % 4 === 2 ? 0.025 : 0.1, 40).rotateZ(Math.PI / 2).translate(x, 0, Math.sin(i * 0.7) * 0.2);
      (i % 4 === 2 ? parts.light : parts.body).push(fin);
    }
    return parts;
  },
  swarm: (rnd) => {
    const parts: Parts = { body: [], light: [] };
    for (let i = 0; i < 70; i++) {
      const a = i * 2.399;
      const y = 1 - (i / 69) * 2;
      const r = Math.sqrt(1 - y * y) * (1.35 + rnd() * 0.3);
      const g = new THREE.OctahedronGeometry(0.09 + rnd() * 0.17, 0).translate(Math.cos(a) * r, y * 1.45, Math.sin(a) * r);
      (i % 7 === 0 ? parts.light : parts.body).push(g);
    }
    return parts;
  },
};

function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = list.map((g) => {
    const out = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(out.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) out.deleteAttribute(name);
    }
    return out;
  });
  const merged = mergeGeometries(flat, false);
  if (!merged) throw new Error('Sculpture parts could not be merged');
  return merged;
}

const cache = new Map<Form, { body: THREE.BufferGeometry; light: THREE.BufferGeometry }>();
let grain: THREE.Texture | null = null;

export function sculpture(form: Form, palette: [string, string]): THREE.Group {
  let geo = cache.get(form);
  if (!geo) {
    const parts = builders[form](seeded(form.length * 31 + form.charCodeAt(0)));
    geo = { body: merge(parts.body), light: merge(parts.light) };
    cache.set(form, geo);
  }
  grain ??= grainTexture();
  const body = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(palette[0]).lerp(new THREE.Color('#ffffff'), 0.2), metalness: 0.72, roughness: 0.42, roughnessMap: grain, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const light = new THREE.MeshStandardMaterial({ color: '#08090d', emissive: palette[1], emissiveIntensity: 1.7 });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo.body, body), new THREE.Mesh(geo.light, light));
  return group;
}

export const FORMS = Object.keys(builders) as Form[];
