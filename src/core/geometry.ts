import * as THREE from 'three';

/** Deterministic random numbers: the same structure is built on every visit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const damp = (from: number, to: number, rate: number, dt: number) => THREE.MathUtils.damp(from, to, rate, dt);

/** Bevelled plate cut from an irregular polygon, centred on its own depth. */
export function plate(sides: number, radius: number, depth: number, skew = 0, hole = 0): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const r = radius * (1 + skew * Math.sin(i * 2.4 + 1));
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  if (hole) {
    const path = new THREE.Path();
    path.absarc(0, 0, hole, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }
  const bevel = Math.min(depth, radius) * 0.16;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Fine brushed grain used as a roughness map, so metal never looks like plastic. */
export function grainTexture(weave = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rnd = seeded(weave ? 9 : 4);
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, size, size);
  if (weave) {
    for (let y = 0; y < size; y += 8) for (let x = 0; x < size; x += 8) {
      const on = ((x + y) / 8) % 4 < 2;
      ctx.fillStyle = on ? '#5d5d5d' : '#c4c4c4';
      ctx.fillRect(x, y, 7, 7);
    }
  } else {
    for (let i = 0; i < 2600; i++) {
      const v = 110 + Math.floor(rnd() * 110);
      ctx.fillStyle = `rgba(${v},${v},${v},.35)`;
      ctx.fillRect(rnd() * size, rnd() * size, 10 + rnd() * 70, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
