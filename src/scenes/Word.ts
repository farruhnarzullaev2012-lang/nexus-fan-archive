import * as THREE from 'three';
import { DISPLAY_FONT } from './FilmRail';

/** Giant wordmark that lives in 3D space, so the core really covers the letters. */
export function createWord(): THREE.Mesh {
  const board = document.createElement('canvas');
  board.width = 2048;
  board.height = 640;
  const ctx = board.getContext('2d')!;
  ctx.font = `900 760px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#14151a';
  const width = ctx.measureText('NEXUS').width;
  ctx.setTransform(2000 / width, 0, 0, 1.12, 24, 0);
  ctx.fillText('NEXUS', 0, 540);
  const map = new THREE.CanvasTexture(board);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const word = new THREE.Mesh(new THREE.PlaneGeometry(20, 6.25), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }));
  word.position.set(0, -3.5, -3.4);
  return word;
}
