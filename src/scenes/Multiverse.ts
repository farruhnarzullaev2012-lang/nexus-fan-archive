import * as THREE from 'three';
import { damp, plate, seeded } from '../core/geometry';
import { ENERGY_FRAG, ENERGY_VERT, NOISE } from '../shaders/energy';
import { PLACES } from './QuantumTimeline';
import { sculpture } from './Sculptures';

export type WorldId = 'forge' | 'prism' | 'strata' | 'aureole';
export const WORLDS: { id: WorldId; color: string; deep: string; spot: [number, number, number]; size: number }[] = [
  { id: 'forge', color: '#ff5a36', deep: '#1a0b0a', spot: [-6.4, 2.4, -3], size: 1.45 },
  { id: 'prism', color: '#ffad42', deep: '#150d22', spot: [6.4, 2.7, -4], size: 1.6 },
  { id: 'strata', color: '#a06bff', deep: '#0e0b1c', spot: [-5.4, -0.9, 0], size: 1.15 },
  { id: 'aureole', color: '#f0cf8a', deep: '#080d1e', spot: [5.6, -0.7, 0.4], size: 1.2 },
];
/** Each world is a separate set far above the hub; the portal hides the jump. */
export const worldOrigin = (i: number) => new THREE.Vector3(PLACES.multiverse, 70 * (i + 1), 0);

const PORTAL_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uColor; uniform vec3 uDeep; uniform float uHover; varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv*2.0-1.0; float r = length(p); if(r>1.0) discard;
  float a = atan(p.y,p.x) + (1.0-r)*2.6 + uTime*0.12;
  vec3 q = vec3(cos(a)*r*2.4, sin(a)*r*2.4, uTime*0.16 - log(r+0.06)*1.5);
  float n = fbm(q); float n2 = fbm(q*2.1+4.0);
  float threads = pow(max(0.0,1.0-abs(n)*3.0),5.0);
  float rim = smoothstep(0.72,1.0,r);
  vec3 c = mix(uDeep, uColor*0.42, smoothstep(-0.25,0.6,n+n2*0.5));
  c += uColor*threads*(0.5+uHover*0.5) + uColor*rim*(1.0+uHover);
  c *= 0.35 + 0.65*smoothstep(0.0,0.5,r);
  gl_FragColor = vec4(c,1.0);
}`;
const UV_VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';

interface Portal { group: THREE.Group; mat: THREE.ShaderMaterial; rings: THREE.Mesh[]; hover: number }

export class Multiverse {
  readonly group = new THREE.Group();
  readonly targets: THREE.Mesh[] = [];
  readonly worlds: THREE.Group[] = [];
  hovered = -1;
  private portals: Portal[] = [];
  private portrait = false;
  private debris: THREE.InstancedMesh;
  private spinners: THREE.Object3D[] = [];

  constructor() {
    this.group.position.x = PLACES.multiverse;
    const metal = new THREE.MeshStandardMaterial({ color: '#4d525c', metalness: 1, roughness: 0.38 });
    this.addPortal('#e62429', '#0a0509', [0, 0, -9], 3.7, metal, -1);
    WORLDS.forEach((w, i) => this.addPortal(w.color, w.deep, w.spot, w.size, metal, i));

    const rnd = seeded(5);
    this.debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), metal, 90);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 90; i++) {
      q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
      const s = 0.2 + rnd() ** 3 * 2.4;
      m.compose(new THREE.Vector3((rnd() - 0.5) * 38, (rnd() - 0.5) * 18, -6 - rnd() * 26), q, new THREE.Vector3(s, s * (0.5 + rnd()), s));
      this.debris.setMatrixAt(i, m);
    }
    this.group.add(this.debris, this.stars(260, 60, 7));
    WORLDS.forEach((w, i) => {
      const world = this.buildWorld(w.id, w.color, metal);
      world.position.copy(worldOrigin(i)).setX(0);
      world.visible = false;
      this.worlds.push(world);
      this.group.add(world);
    });
  }

  private stars(count: number, spread: number, seed: number): THREE.Points {
    const rnd = seeded(seed);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos.set([(rnd() - 0.5) * spread, (rnd() - 0.5) * spread * 0.55, -8 - rnd() * 34], i * 3);
      const v = 0.15 + rnd() ** 4 * 1.1;
      col.set([v, v * 0.93, v * (0.85 + rnd() * 0.3)], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, fog: false }));
  }

  private addPortal(color: string, deep: string, spot: [number, number, number], size: number, metal: THREE.Material, index: number): void {
    const group = new THREE.Group();
    group.position.set(...spot);
    const mat = new THREE.ShaderMaterial({
      vertexShader: UV_VERT, fragmentShader: PORTAL_FRAG,
      uniforms: { uTime: { value: 0 }, uHover: { value: 0 }, uColor: { value: new THREE.Color(color) }, uDeep: { value: new THREE.Color(deep) } },
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(size, 64), mat);
    disc.userData.index = index;
    const lit = new THREE.MeshStandardMaterial({ color: '#08090d', emissive: color, emissiveIntensity: 1.6 });
    const rings = [
      new THREE.Mesh(new THREE.TorusGeometry(size * 1.07, size * 0.055, 12, 110), metal),
      new THREE.Mesh(new THREE.TorusGeometry(size * 1.19, size * 0.028, 8, 110, Math.PI * 1.4), metal),
      new THREE.Mesh(new THREE.TorusGeometry(size * 1.13, size * 0.012, 6, 110, Math.PI * 0.7), lit),
    ];
    group.add(disc, ...rings);
    if (index >= 0) this.targets.push(disc);
    this.portals.push({ group, mat, rings, hover: 0 });
    this.group.add(group);
  }

  /** Four original environments built from the shared sculpture kit. */
  private buildWorld(id: WorldId, color: string, metal: THREE.Material): THREE.Group {
    const world = new THREE.Group();
    const lit = new THREE.MeshStandardMaterial({ color: '#08090d', emissive: color, emissiveIntensity: 1.5 });
    const rnd = seeded(id.length * 13 + 1);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      world.add(mesh);
      return mesh;
    };
    if (id === 'forge') {
      const gear = plate(12, 2.6, 0.4, 0.05, 1.5);
      [[-5, 1, -7, 1.3], [4.6, 2.4, -10, 1.7], [1, -3.6, -6, 1]].forEach(([x, y, z, s]) => {
        const g = add(gear, metal, x, y, z);
        g.scale.setScalar(s);
        this.spinners.push(g);
      });
      for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.05, 12, 0.05), i % 3 ? metal : lit, (i - 4) * 2.3, 0, -12 + (i % 2) * 3);
      const piece = sculpture('lattice', ['#4a4446', color]);
      world.add(piece);
      this.spinners.push(piece);
    } else if (id === 'prism') {
      for (let i = 0; i < 11; i++) {
        const frame = add(plate(3, 1.6 + i * 0.75, 0.12, 0, 0.7 + i * 0.36), i % 4 === 1 ? lit : metal, 0, 0, -i * 1.5);
        frame.rotation.z = i * 0.21;
        this.spinners.push(frame);
      }
    } else if (id === 'strata') {
      for (let i = 0; i < 46; i++) {
        const h = 0.6 + rnd() ** 2 * 6;
        const x = (rnd() - 0.5) * 20;
        const z = -2 - rnd() * 15;
        const column = add(plate(6, 0.55, h), metal, x, -4.6 + h / 2, z);
        column.rotation.x = Math.PI / 2;
        // Light sits in thin seams, so the columns keep their volume.
        if (i % 3 === 0) {
          const seam = add(new THREE.TorusGeometry(0.6, 0.025, 6, 6), lit, x, -4.6 + h * 0.82, z);
          seam.rotation.x = Math.PI / 2;
        }
      }
      const piece = sculpture('strata', ['#4b4660', color]);
      piece.position.y = 0.6;
      world.add(piece);
      this.spinners.push(piece);
    } else {
      const body = new THREE.MeshStandardMaterial({ color: '#8a7250', roughness: 0.85, metalness: 0.1 });
      add(new THREE.SphereGeometry(7, 64, 48), body, 6.5, -4.5, -17);
      add(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshStandardMaterial({ color: '#5a4b86', roughness: 0.8 }), -5.4, 2.6, -8);
      for (let i = 0; i < 5; i++) {
        const ring = add(new THREE.TorusGeometry(9 + i * 0.7, 0.03 + (i % 2) * 0.05, 6, 160), i % 2 ? metal : lit, 6.5, -4.5, -17);
        ring.rotation.x = 1.25;
      }
      world.add(this.stars(320, 56, 12));
    }
    return world;
  }

  /** Tall screens get a compact ring of portals around the central one. */
  layout(portrait: boolean): void {
    if (portrait === this.portrait) return;
    this.portrait = portrait;
    WORLDS.forEach((w, i) => {
      const [x, y, z] = w.spot;
      this.portals[i + 1].group.position.set(portrait ? Math.sign(x) * 2.5 : x, portrait ? (i < 2 ? 4.6 : -2.6) : y, portrait ? -3 : z);
    });
  }

  portalPosition(i: number): THREE.Vector3 {
    return this.portals[i + 1].group.getWorldPosition(new THREE.Vector3());
  }

  update(time: number, dt: number, calm: boolean): void {
    const t = calm ? 0 : time;
    this.portals.forEach((p, i) => {
      p.hover = damp(p.hover, i - 1 === this.hovered && i > 0 ? 1 : 0, 7, dt);
      p.mat.uniforms.uTime.value = t;
      p.mat.uniforms.uHover.value = p.hover;
      p.group.scale.setScalar(1 + p.hover * 0.08);
      p.rings[1].rotation.z = t * 0.2;
      p.rings[2].rotation.z = -t * 0.45;
    });
    this.debris.rotation.y = Math.sin(t * 0.04) * 0.08;
    if (!calm) this.spinners.forEach((s, i) => { if (s instanceof THREE.Group) s.rotation.y += dt * 0.2; else s.rotation.z += dt * (i % 2 ? -0.1 : 0.12); });
  }
}

/** The VESPER terminal: a noise-driven body with rings and a particle halo. */
export class Orb {
  readonly group = new THREE.Group();
  private mat: THREE.ShaderMaterial;
  private rings: THREE.Mesh[] = [];
  private halo: THREE.Points;
  private pulseValue = 0;
  private spin = 0;

  constructor() {
    this.group.position.x = PLACES.terminal;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: ENERGY_VERT, fragmentShader: ENERGY_FRAG,
      uniforms: { uTime: { value: 0 }, uAmp: { value: 0.35 }, uPower: { value: 0.8 }, uColor: { value: new THREE.Color('#5cd9ff') }, uHot: { value: new THREE.Color('#d8f6ff') } },
    });
    const metal = new THREE.MeshStandardMaterial({ color: '#7f8a94', metalness: 1, roughness: 0.32 });
    this.group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 24), this.mat));
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75 + i * 0.27, 0.028, 8, 110, Math.PI * (1 + i * 0.2)), metal);
      ring.rotation.set(i * 0.7, i * 0.9, 0);
      this.rings.push(ring);
      this.group.add(ring);
    }
    const pos = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) new THREE.Vector3().setFromSphericalCoords(2.5 + Math.sin(i * 7.7) * 0.5, Math.acos(1 - (2 * (i + 0.5)) / 900), i * 2.399).toArray(pos, i * 3);
    this.halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#5cd9ff', size: 0.028, transparent: true, opacity: 0.7, depthWrite: false }));
    this.group.add(this.halo);
  }

  pulse(color?: string): void {
    this.pulseValue = 1;
    if (color) this.setColor(new THREE.Color(color));
  }

  setColor(color: THREE.Color): void {
    (this.mat.uniforms.uColor.value as THREE.Color).copy(color);
    (this.halo.material as THREE.PointsMaterial).color.copy(color);
  }

  update(time: number, dt: number, calm: boolean): void {
    this.pulseValue = damp(this.pulseValue, 0, 1.8, dt);
    this.spin += calm ? 0 : dt * (0.35 + this.pulseValue * 3);
    this.mat.uniforms.uTime.value = calm ? this.pulseValue : time;
    this.mat.uniforms.uAmp.value = 0.35 + this.pulseValue * 0.9;
    this.mat.uniforms.uPower.value = 0.8 + this.pulseValue * 0.5;
    this.rings.forEach((r, i) => { r.rotation.z = this.spin * (i % 2 ? -1 : 1) * (0.6 + i * 0.2); });
    this.halo.rotation.y = this.spin * 0.25;
    this.halo.scale.setScalar(1 + this.pulseValue * 0.22);
  }
}
