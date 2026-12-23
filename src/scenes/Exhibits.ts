import * as THREE from 'three';
import { damp, plate } from '../core/geometry';
import { artifacts } from '../data/artifacts';
import { dossiers } from '../data/heroes';
import { PLACES } from './QuantumTimeline';
import { sculpture } from './Sculptures';

export const HERO_STEP = 10;

/** Position of a dossier sculpture. Depth and height vary to avoid a grid. */
export function heroSpot(i: number): THREE.Vector3 {
  return new THREE.Vector3(
    PLACES.heroes + i * HERO_STEP,
    [0.3, -0.7, 0.9, -0.2, 0.6, -0.9][i % 6],
    [0, -2.6, 1.1, -1.4, 0.6, -3.2][i % 6],
  );
}

const SLAB_W = 6;
const SLAB_H = 3.375;

/** Spatial gallery: one abstract sculpture in front of an offset slab per dossier. */
export class Gallery {
  readonly group = new THREE.Group();
  readonly targets: THREE.Mesh[] = [];
  hovered = -1;
  private pieces: THREE.Group[] = [];
  private slabs: THREE.Mesh[] = [];
  private pictures: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private own: boolean[] = dossiers.map(() => false);

  constructor() {
    const slabGeo = plate(4, Math.SQRT1_2, 0.05);
    const pictureGeo = new THREE.PlaneGeometry(0.975, 0.955);
    const hitGeo = new THREE.SphereGeometry(1.9, 12, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    dossiers.forEach((d, i) => {
      const spot = heroSpot(i);
      const piece = sculpture(d.form, d.palette);
      piece.position.copy(spot);
      const slab = new THREE.Mesh(slabGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color(d.palette[0]).multiplyScalar(0.5), metalness: 0.4, roughness: 0.6 }));
      slab.scale.set(SLAB_W, SLAB_H, 1);
      const picture = new THREE.Mesh(pictureGeo, new THREE.MeshBasicMaterial({ color: '#d8d8d8' }));
      picture.position.z = 0.09;
      picture.visible = false;
      slab.add(picture);
      this.pictures.push(picture);
      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.copy(spot);
      hit.userData.index = i;
      this.pieces.push(piece);
      this.slabs.push(slab);
      this.targets.push(hit);
      this.group.add(piece, slab, hit);
    });
  }

  /** Puts a picture on the slab. The visitor's own one also moves the sculpture out of its way. */
  setArt(id: string, src: string, own: boolean): void {
    const i = dossiers.findIndex((d) => d.id === id);
    if (i < 0) return;
    const img = new Image();
    img.onload = () => {
      const copy = document.createElement('canvas');
      copy.width = 1280;
      copy.height = 720;
      const k = Math.max(1280 / img.naturalWidth, 720 / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      const ctx = copy.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      // Faces are usually near the top, so crop less there.
      ctx.drawImage(img, (1280 - w) / 2, (720 - h) * 0.25, w, h);
      const map = new THREE.CanvasTexture(copy);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const { material } = this.pictures[i];
      material.map?.dispose();
      material.map = map;
      material.needsUpdate = true;
      this.pictures[i].visible = true;
      this.own[i] = own;
    };
    img.src = src;
  }

  update(time: number, dt: number, calm: boolean, focusX: number, portrait: boolean): void {
    // Phones get a centred, smaller slab; wide screens keep it clear of the caption.
    const k = portrait ? 0.8 : 1;
    this.pieces.forEach((piece, i) => {
      const on = i === this.hovered;
      // Pieces already passed fold away, so they never sit behind the caption.
      const spot = heroSpot(i);
      const own = this.own[i];
      const slab = this.slabs[i];
      slab.position.set(spot.x + (portrait ? 0 : 0.8), spot.y * 0.4 + (portrait ? 0.3 : 0.7), spot.z * 0.4 - 2.4);
      slab.scale.x = SLAB_W * k;
      const passed = spot.x < focusX - 3.4;
      const full = own ? 0.4 : 1;
      const size = damp(piece.scale.x, passed ? 0.001 : full * (on ? 1.12 : 1), 6, dt);
      piece.position.x = damp(piece.position.x, own ? slab.position.x + 2.5 * k : spot.x, 6, dt);
      piece.position.y = damp(piece.position.y, own ? slab.position.y - 1.75 * k : spot.y, 6, dt);
      piece.scale.setScalar(size);
      piece.visible = this.slabs[i].visible = size > 0.03;
      this.slabs[i].scale.y = SLAB_H * k * Math.min(1, size / full);
      piece.rotation.y = calm ? 0.6 : 0.6 + time * 0.16 * (i % 2 ? -1 : 1);
      piece.rotation.x = 0.28;
      this.slabs[i].rotation.y = damp(this.slabs[i].rotation.y, on ? -0.22 : i % 2 ? 0.12 : -0.08, 5, dt);
    });
  }
}

/** Rotating exhibit inside an open mechanical chamber. */
export class Vault {
  readonly group = new THREE.Group();
  readonly hit = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), new THREE.MeshBasicMaterial({ visible: false }));
  readonly holder = new THREE.Group();
  spinning = true;
  private pieces: THREE.Group[];
  private current = 0;
  private rings: THREE.Mesh[] = [];
  private dust: THREE.Points;
  private burst = 0;

  constructor() {
    this.group.position.x = PLACES.vault;
    this.pieces = artifacts.map((a, i) => {
      const piece = sculpture(a.form, a.palette);
      piece.visible = i === 0;
      this.holder.add(piece);
      return piece;
    });
    const metal = new THREE.MeshStandardMaterial({ color: '#777c85', metalness: 1, roughness: 0.36 });
    [2.35, 2.62].forEach((r, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 10, 120, Math.PI * 1.62), metal);
      ring.rotation.set(i ? 0.35 : -0.3, i ? 0.5 : -0.4, i * 2);
      this.rings.push(ring);
      this.group.add(ring);
    });
    const base = new THREE.Mesh(plate(8, 2, 0.24, 0, 1.2), metal);
    base.rotation.x = Math.PI / 2;
    base.position.y = -2.5;
    const pos = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      const v = new THREE.Vector3().setFromSphericalCoords(1.4 + (i % 7) * 0.12, Math.acos(1 - (2 * i) / 420), i * 2.4);
      v.toArray(pos, i * 3);
    }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: artifacts[0].palette[1], size: 0.05, transparent: true, opacity: 0, depthWrite: false }));
    this.group.add(this.holder, this.dust, base, this.hit);
  }

  show(index: number): void {
    if (index === this.current) return;
    this.current = index;
    this.burst = 1;
    (this.dust.material as THREE.PointsMaterial).color.set(artifacts[index].palette[1]);
  }

  reset(): void {
    this.holder.rotation.set(0.25, 0.5, 0);
  }

  update(time: number, dt: number, calm: boolean): void {
    this.burst = damp(this.burst, 0, calm ? 14 : 2.6, dt);
    // The old exhibit shrinks into dust before the next one assembles.
    this.pieces.forEach((piece, i) => {
      const goal = i === this.current && this.burst < 0.55 ? 1 : 0.001;
      const s = damp(piece.scale.x, goal, 9, dt);
      piece.scale.setScalar(s);
      piece.visible = s > 0.02;
    });
    (this.dust.material as THREE.PointsMaterial).opacity = Math.min(1, this.burst * 1.6);
    this.dust.scale.setScalar(1 + (1 - this.burst) * 1.5);
    if (this.spinning && !calm) this.holder.rotation.y += dt * 0.25;
    this.rings.forEach((ring, i) => { if (!calm) ring.rotation.z = time * 0.1 * (i ? -1 : 1) + i * 2; });
  }
}
