import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp01, damp, grainTexture, plate, seeded, smooth } from '../core/geometry';
import { ENERGY_FRAG, ENERGY_VERT } from '../shaders/energy';

interface Module {
  mesh: THREE.InstancedMesh;
  slot: number;
  home: THREE.Vector3;
  open: THREE.Vector3;
  far: THREE.Vector3;
  bend: THREE.Vector3;
  rest: THREE.Quaternion;
  axis: THREE.Vector3;
  spin: number;
  scale: THREE.Vector3;
  delay: number;
  lift: number;
}

/** Original sculpture: an asymmetric shell of bevelled modules around a living energy source. */
export class NexusCore {
  readonly group = new THREE.Group();
  readonly shell = new THREE.Group();
  readonly meshes: THREE.InstancedMesh[] = [];
  hovered = -1;
  /** 0 scattered, 1 assembled. */
  assemble = 0;
  /** 0 closed, 1 open. */
  open = 0;
  private modules: Module[] = [];
  private rings: THREE.Mesh[] = [];
  private energy: THREE.ShaderMaterial;
  private glow: THREE.MeshStandardMaterial;
  private accentMetal: THREE.MeshPhysicalMaterial;
  private light = new THREE.PointLight('#ff3b30', 8, 7, 2);
  private m = new THREE.Matrix4();
  private p = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();

  constructor(count: number) {
    const rnd = seeded(77);
    const grain = grainTexture();
    const weave = grainTexture(true);
    weave.repeat.set(2, 2);
    this.accentMetal = new THREE.MeshPhysicalMaterial({ color: '#8f0d15', metalness: 0.9, roughness: 0.36, roughnessMap: grain, clearcoat: 0.8, clearcoatRoughness: 0.18 });
    this.glow = new THREE.MeshStandardMaterial({ color: '#160405', emissive: '#ff2f2a', emissiveIntensity: 1.9, roughness: 0.4 });
    const materials: THREE.Material[] = [
      new THREE.MeshStandardMaterial({ color: '#23262d', metalness: 1, roughness: 0.42, roughnessMap: grain }),
      this.accentMetal,
      new THREE.MeshStandardMaterial({ color: '#b9b5ab', metalness: 0, roughness: 0.78 }),
      new THREE.MeshPhysicalMaterial({ color: '#15171c', metalness: 0.6, roughness: 0.7, roughnessMap: weave, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
      new THREE.MeshPhysicalMaterial({ color: '#c9d6e0', metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.42, clearcoat: 1 }),
      this.glow,
    ];
    const geometries = [
      new RoundedBoxGeometry(0.62, 0.84, 0.7, 3, 0.06), plate(4, 0.44, 0.62, 0.16), new RoundedBoxGeometry(0.42, 0.92, 0.5, 3, 0.05),
      plate(5, 0.42, 0.5, 0.24), plate(3, 0.42, 0.7, 0.12), new RoundedBoxGeometry(0.1, 0.6, 0.4, 2, 0.03),
    ];
    const weights = [0.42, 0.56, 0.66, 0.86, 0.92, 1];
    const kinds = Array.from({ length: count }, () => { const r = rnd(); return weights.findIndex((w) => r <= w); });
    materials.forEach((material, kind) => {
      const total = Math.max(1, kinds.filter((k) => k === kind).length);
      const mesh = new THREE.InstancedMesh(geometries[kind], material, total);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = kinds.filter((k) => k === kind).length;
      this.meshes.push(mesh);
      this.shell.add(mesh);
    });

    const slots = materials.map(() => 0);
    const golden = Math.PI * (3 - Math.sqrt(5));
    const front = new THREE.Vector3(0, 0, 1);
    kinds.forEach((kind, i) => {
      const y = 1 - ((i + 0.5) / count) * 2;
      const r = Math.sqrt(1 - y * y);
      const dir = new THREE.Vector3(Math.cos(golden * i) * r, y, Math.sin(golden * i) * r);
      const radius = 2.3 + Math.sin(dir.x * 3.1 + dir.y * 2.3) * 0.3 + rnd() * 0.55;
      const side = new THREE.Vector3(-dir.z, 0.25 - rnd() * 0.5, dir.x).normalize();
      const s = 0.78 + rnd() * 0.42;
      this.modules.push({
        mesh: this.meshes[kind], slot: slots[kind]++,
        home: dir.clone().multiplyScalar(radius),
        open: dir.clone().multiplyScalar(radius * 1.18 + rnd() * 0.6).addScaledVector(side, 0.8),
        far: dir.clone().multiplyScalar(9 + rnd() * 9).addScaledVector(side, (rnd() - 0.5) * 12),
        bend: side.clone().multiplyScalar([0, 2.5, 5][i % 3]),
        rest: new THREE.Quaternion().setFromUnitVectors(front, dir).multiply(new THREE.Quaternion().setFromAxisAngle(front, Math.floor(rnd() * 4) * Math.PI / 4)),
        axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        spin: (rnd() - 0.5) * 9,
        scale: new THREE.Vector3(s, s * (0.85 + rnd() * 0.4), s),
        delay: rnd() * 0.45, lift: 0,
      });
    });

    this.energy = new THREE.ShaderMaterial({
      vertexShader: ENERGY_VERT, fragmentShader: ENERGY_FRAG,
      uniforms: {
        uTime: { value: 0 }, uAmp: { value: 0.28 }, uPower: { value: 1 },
        uColor: { value: new THREE.Color('#e62429') }, uHot: { value: new THREE.Color('#ffb199') },
      },
    });
    this.group.add(this.shell, new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 24), this.energy), this.light);
    const ringMetal = new THREE.MeshStandardMaterial({ color: '#8d939c', metalness: 1, roughness: 0.28, roughnessMap: grain });
    [1.4, 1.62, 1.84].forEach((radius, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045 + i * 0.012, 10, 96, Math.PI * (1.55 + i * 0.12)), ringMetal);
      ring.rotation.set(i * 1.1 + 0.4, i * 0.8, 0);
      this.rings.push(ring);
      this.group.add(ring);
    });
  }

  setAccent(color: THREE.Color): void {
    this.accentMetal.color.copy(color).multiplyScalar(0.72);
    this.glow.emissive.copy(color);
    (this.energy.uniforms.uColor.value as THREE.Color).copy(color);
    this.light.color.copy(color);
  }

  /** Returns the index of the module under the ray, or -1. */
  pick(ray: THREE.Raycaster): number {
    this.meshes.forEach((mesh) => { mesh.boundingSphere = null; });
    const hit = ray.intersectObjects(this.meshes, false)[0];
    if (!hit) return -1;
    return this.modules.findIndex((mod) => mod.mesh === hit.object && mod.slot === hit.instanceId);
  }

  update(time: number, dt: number, calm: boolean): void {
    const active = this.modules[this.hovered];
    const open = smooth(this.open);
    this.modules.forEach((mod, i) => {
      const k = smooth(clamp01(this.assemble * 1.45 - mod.delay));
      const near = active ? Math.max(0, 1 - active.home.distanceTo(mod.home) / 1.6) : 0;
      mod.lift = damp(mod.lift, i === this.hovered ? 0.5 : near * 0.14, 9, dt);
      this.p.copy(mod.home).lerp(mod.open, open);
      if (!calm) this.p.multiplyScalar(1 + Math.sin(time * 0.8 + i) * 0.008 * (1 + open * 3));
      this.p.addScaledVector(mod.home, mod.lift / 2.5);
      this.p.lerpVectors(mod.far, this.p, k).addScaledVector(mod.bend, Math.sin(k * Math.PI));
      this.q2.setFromAxisAngle(mod.axis, (1 - k) * mod.spin + open * 0.55);
      this.q.copy(mod.rest).multiply(this.q2);
      mod.mesh.setMatrixAt(mod.slot, this.m.compose(this.p, this.q, mod.scale));
    });
    this.meshes.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    const speed = calm ? 0 : 1;
    this.rings.forEach((ring, i) => {
      ring.rotation.z = time * (0.3 + i * 0.14) * (i % 2 ? -1 : 1) * speed;
      ring.scale.setScalar(clamp01(this.assemble * 1.6) * (1 + open * 0.28));
    });
    this.energy.uniforms.uTime.value = calm ? 0 : time;
    this.energy.uniforms.uPower.value = 0.8 + open * 0.35 + (calm ? 0 : Math.sin(time * 1.7) * 0.08);
    this.light.intensity = 8 + open * 8;
  }
}
