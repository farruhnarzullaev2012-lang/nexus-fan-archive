import * as THREE from 'three';
import { grainTexture, plate, seeded } from '../core/geometry';
import { PULSE_FRAG, PULSE_VERT } from '../shaders/energy';

/** World X of every chapter. The camera and the timeline share this map. */
export const PLACES = { core: 0, heroes: 30, vault: 228, films: 256, multiverse: 486, terminal: 528, pass: 560 } as const;

/** One continuous segmented structure that runs through the whole journey. */
export class QuantumTimeline {
  readonly group = new THREE.Group();
  readonly curve: THREE.CatmullRomCurve3;
  private pulse: THREE.ShaderMaterial;

  constructor() {
    const pts: [number, number, number][] = [
      [-20, 17, -16], [-7, 10, -11], [0.5, 4.2, -6.5], [3, -1.6, -4.8], [7, -1.8, 0.5], [12, 1.6, 2], [20, 2.6, -3],
    ];
    // Stays behind the gallery slabs, so it never crosses a picture.
    for (let x = PLACES.heroes; x < PLACES.vault - 20; x += 9) pts.push([x, Math.sin(x * 0.19) * 2.6, -7 + Math.cos(x * 0.13) * 1.1]);
    const { vault: V, films: F, multiverse: M, terminal: T, pass: P } = PLACES;
    pts.push([V - 11, 4.6, -9], [V, 3.2, -12], [V + 11, 1, -7]);
    for (let x = F - 6; x < M - 24; x += 10) pts.push([x, Math.sin(x * 0.11) * 1.3, -2.6 + Math.cos(x * 0.17) * 1.2]);
    pts.push([M - 14, 1, -4], [M, 0, -13], [M + 14, -2.6, -8], [T - 13, -7, -10], [T - 1, -3.4, -7], [T + 6, 0.6, -4], [T + 15, 5, -5], [P - 5, 8.5, -4], [P, 3.7, 0], [P + 5, 7.5, -3], [P + 20, 12, -8]);
    this.curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    this.curve.arcLengthDivisions = 1600;

    const metal = new THREE.MeshStandardMaterial({ color: '#7f858f', metalness: 1, roughness: 0.4, roughnessMap: grainTexture() });
    this.pulse = new THREE.ShaderMaterial({
      vertexShader: PULSE_VERT, fragmentShader: PULSE_FRAG,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#e62429') } },
    });
    const collar = plate(6, 0.34, 0.2, 0.06, 0.15);
    const insert = new THREE.CylinderGeometry(0.075, 0.075, 0.46, 8).rotateX(Math.PI / 2);

    const length = this.curve.getLength();
    const total = Math.floor(length / 0.52);
    const frames = this.curve.computeFrenetFrames(total, false);
    const rnd = seeded(21);
    const basis = new THREE.Matrix4();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const roll = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const scale = new THREE.Vector3();
    const chunk = 64;

    // Chunks keep frustum culling useful for a structure this long.
    for (let start = 0; start < total; start += chunk) {
      const n = Math.min(chunk, total - start);
      const collars = new THREE.InstancedMesh(collar, metal, n);
      const geo = insert.clone();
      const along = new Float32Array(n);
      const inserts = new THREE.InstancedMesh(geo, this.pulse, n);
      for (let j = 0; j < n; j++) {
        const i = start + j;
        const pos = this.curve.getPointAt(i / total);
        basis.makeBasis(frames.normals[i], frames.binormals[i], frames.tangents[i]);
        q.setFromRotationMatrix(basis).multiply(roll.setFromAxisAngle(zAxis, i * 0.21));
        // Ruptures: short stretches where the segments drift apart.
        const rupture = Math.max(0, Math.sin(i * 0.045) - 0.93) * 14;
        inserts.setMatrixAt(j, m.compose(pos, q, scale.setScalar(rupture > 0 ? 0.55 : 1)));
        pos.x += (rnd() - 0.5) * rupture;
        pos.y += (rnd() - 0.5) * rupture;
        pos.z += (rnd() - 0.5) * rupture;
        const s = (i % 5 === 0 ? 1.38 : 1) * (1 - rupture * 0.35);
        collars.setMatrixAt(j, m.compose(pos, q, scale.set(s, s, i % 5 === 0 ? 1.5 : 1)));
        along[j] = i * 0.52;
      }
      geo.setAttribute('aAlong', new THREE.InstancedBufferAttribute(along, 1));
      collars.computeBoundingSphere();
      inserts.computeBoundingSphere();
      this.group.add(collars, inserts);
    }
  }

  setAccent(color: THREE.Color): void {
    (this.pulse.uniforms.uColor.value as THREE.Color).copy(color);
  }

  update(time: number, calm: boolean): void {
    this.pulse.uniforms.uTime.value = calm ? 0 : time;
  }
}
