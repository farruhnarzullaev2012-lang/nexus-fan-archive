import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { plate, seeded } from '../src/core/geometry';
import { films } from '../src/data/films';
import { dossiers } from '../src/data/heroes';
import type { Form } from '../src/data/types';
import { FORMS, sculpture } from '../src/scenes/Sculptures';

/**
 * Offline renderer for the original key art. Every picture is an abstract
 * composition; none depicts a character, a costume, a prop or an existing poster.
 */
interface Job { id: string; w: number; h: number; form: Form; second: Form; layout: number; base: string; glow: string; sky: string; seed: number }

// Sky, body, glow. Chosen for this archive.
const TONES: [string, string, string][] = [
  ['#c8553d', '#3a2b33', '#ffd8a8'], ['#1f4d57', '#51666a', '#9ff0d0'], ['#d9b26f', '#4a3a35', '#fff0c9'],
  ['#4a3f78', '#5c5470', '#ffb0d8'], ['#8aa0a8', '#2f3a44', '#ff8b61'], ['#7b2d43', '#5a4650', '#ffc77d'],
  ['#2b3f7a', '#5a6480', '#a8d4ff'], ['#5f7350', '#3b4238', '#f4f0a0'], ['#b9b2a3', '#5a4a44', '#e8543f'],
  ['#25303a', '#6b6f78', '#ff9f5c'], ['#a3617a', '#3b3144', '#ffe2ec'], ['#3f7f86', '#2c3c48', '#ffe39a'], ['#14181f', '#7a7468', '#8fe3ff'],
];

const jobs: Job[] = [
  ...films.map((f, i): Job => {
    const [sky, base, glow] = TONES[(i * 5) % TONES.length];
    return { id: `film-${f.id}`, w: 2160, h: 3240, form: FORMS[(i * 7) % 12], second: FORMS[(i * 5 + 3) % 12], layout: i % 6, base, glow, sky, seed: 100 + i };
  }),
  ...dossiers.map((d, i): Job => ({
    id: `hero-${d.id}`, w: 3840, h: 2160, form: d.form, second: d.form, layout: (i * 5 + 1) % 6, base: d.palette[0], glow: d.palette[1],
    sky: `#${new THREE.Color(d.palette[0]).lerp(new THREE.Color(d.palette[1]), 0.3).getHexString()}`, seed: 300 + i,
  })),
];

const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

function sky(color: string, glow: string, low: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(120, 90), new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { a: { value: new THREE.Color(color) }, b: { value: new THREE.Color(glow) }, low: { value: low } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform float low; varying vec2 v; void main(){ float y=(v.y-0.5)*3.0; vec3 c=mix(a*0.12,a,smoothstep(1.0,-0.35,y)); c=mix(c,mix(a,b,0.5),exp(-pow((y-low)*3.2,2.0))*0.55); gl_FragColor=vec4(c,1.0); }',
  }));
}

function compose(job: Job, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
  const rnd = seeded(job.seed);
  const wide = job.w > job.h;
  const side = wide ? 2.4 : 0;
  const stone = new THREE.MeshStandardMaterial({ color: new THREE.Color(job.base).lerp(new THREE.Color(job.sky), 0.35), roughness: 0.8, metalness: 0.2 });
  const lit = new THREE.MeshStandardMaterial({ color: '#08090d', emissive: job.glow, emissiveIntensity: 1.5 });
  const put = (o: THREE.Object3D, x: number, y: number, z: number, s = 1, rx = 0, ry = 0, rz = 0) => {
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    o.rotation.set(rx, ry, rz);
    o.traverse((n) => { n.castShadow = n.receiveShadow = true; });
    scene.add(o);
    return o;
  };
  const piece = (form = job.form) => sculpture(form, [job.base, job.glow]);
  const disc = (r: number, x: number, y: number, z: number) => put(new THREE.Mesh(new THREE.CircleGeometry(r, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(job.glow).multiplyScalar(0.95), fog: false })), x, y, z);
  const floor = (y: number) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), stone); put(f, 0, y, -30, 1, -Math.PI / 2); };
  camera.position.set(0, 0, 14);
  let look = new THREE.Vector3(0, 0, 0);

  if (job.layout === 0) { // A monument against a low sun
    disc(wide ? 4.6 : 3.7, side, 1.2, -16);
    floor(-3.2);
    put(piece(), side, 0.1, 0, 1.75, 0.15, rnd() * 3);
    for (let i = 0; i < 26; i++) { const h = 0.5 + rnd() ** 2 * 4; put(new THREE.Mesh(plate(5, 0.5 + rnd() * 0.5, h), stone), (rnd() - 0.5) * 30, -3.2 + h / 2, -5 - rnd() * 14, 1, Math.PI / 2); }
    camera.position.set(0, -2.1, 13);
    look.set(0, 0.7, 0);
  } else if (job.layout === 1) { // Receding gates
    const turn = (rnd() - 0.5) * 0.7;
    const drift = (rnd() - 0.5) * 0.9;
    const sides = 3 + Math.floor(rnd() * 6);
    const hole = 2.5 + rnd() * 0.8;
    for (let i = 0; i < 12; i++) put(new THREE.Mesh(plate(sides, sides === 3 ? 7.4 : 4.8, 0.3, 0.04, hole), stone), side * 0.6 + drift * i, turn * i, 3 - i * 3.2, 1, 0, 0, i * turn);
    for (let i = 1; i < 12; i += 3) put(new THREE.Mesh(new THREE.TorusGeometry(hole + 0.12, 0.05, 8, 120), lit), side * 0.6 + drift * i, turn * i, 3.3 - i * 3.2);
    disc(2.2, side * 0.6, 0, -42);
    put(piece(), side * 0.6, 0, -3, 1.15, 0.4, 0.7);
  } else if (job.layout === 2) { // Close crop
    put(piece(), wide ? 2.6 : 0.9, wide ? 0 : 1.1, 0, wide ? 3 : 2.9, 0.5, rnd() * 3, 0.35);
    put(piece(job.second), wide ? -5 : -2.6, -3.6, -7, 1.1, 0.3, 1);
    disc(0.9, wide ? -5 : -2.4, 4.2, -14);
  } else if (job.layout === 3) { // A field of columns
    for (let x = -9; x <= 9; x++) for (let z = 0; z < 13; z++) {
      const h = 0.8 + (Math.sin(x * 0.7 + job.seed) + Math.cos(z * 0.6 + x * 0.3) + 2) * 0.75;
      put(new THREE.Mesh(plate(6, 0.52, h), stone), x * 1.05 + (z % 2) * 0.5, -4.6 + h / 2, 3 - z * 1.3, 1, Math.PI / 2);
    }
    for (let i = 0; i < 9; i++) put(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 6), lit), Math.round((rnd() - 0.5) * 14) * 1.05, -2.2 + rnd() * 1.6, -1 - rnd() * 9, 1, Math.PI / 2);
    disc(1.5, side - 2.6, 4.6, -26);
    put(piece(), side, 1.4, -2, 1.5, 0.2, rnd() * 3);
    camera.position.set(0, 1.8, 14);
  } else if (job.layout === 4) { // Eclipse
    put(new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.05, 12, 220), lit), side, 0.8, -5);
    put(new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.16, 12, 220, 4.6), stone), side, 0.8, -5, 1, 0.1, 0.2, rnd() * 6);
    put(piece(), side, 0.8, 0, 1.8, 0.3, rnd() * 3);
    for (let i = 0; i < 70; i++) put(new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + rnd() ** 3 * 0.5, 0), stone), (rnd() - 0.5) * 17, (rnd() - 0.5) * 14, 3 - rnd() * 13, 1, rnd() * 6, rnd() * 6);
  } else { // Diagonal cascade
    for (let i = 0; i < 6; i++) put(piece(i % 2 ? job.second : job.form), -3.6 + i * 1.5 + side * 0.6, -4.4 + i * 1.75, 2.2 - i * 2.6, 1.3 - i * 0.06, i * 0.5, i * 0.8, 0.3);
    disc(3, wide ? 6 : 2.4, 4.4, -20);
  }
  camera.lookAt(look);
}

async function encode(source: HTMLCanvasElement, w: number, h: number, quality: number, grain: boolean): Promise<string> {
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  if (grain) {
    // Fine grain also hides banding in long gradients.
    const tile = document.createElement('canvas');
    tile.width = tile.height = 512;
    const t = tile.getContext('2d')!;
    const data = t.createImageData(512, 512);
    const rnd = seeded(8);
    for (let i = 0; i < data.data.length; i += 4) { data.data[i] = data.data[i + 1] = data.data[i + 2] = rnd() * 255; data.data[i + 3] = 11; }
    t.putImageData(data, 0, 0);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
    ctx.fillRect(0, 0, w, h);
  }
  const blob = await new Promise<Blob | null>((done) => out.toBlob(done, 'image/webp', quality));
  if (!blob || blob.type !== 'image/webp') throw new Error('WebP encoding failed');
  return new Promise((done) => { const r = new FileReader(); r.onload = () => done((r.result as string).split(',')[1]); r.readAsDataURL(blob); });
}

async function renderJob(index: number): Promise<{ id: string; full: string; small: string }> {
  const job = jobs[index];
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.5;
  scene.fog = new THREE.Fog(new THREE.Color(job.sky).multiplyScalar(0.7), 13, 46);
  const camera = new THREE.PerspectiveCamera(job.w > job.h ? 38 : 46, job.w / job.h, 0.1, 200);
  const back = sky(job.sky, job.glow, job.layout === 0 ? -0.2 : 0.1);
  back.position.z = -60;
  scene.add(back);
  const key = new THREE.DirectionalLight('#fff3e2', 2.4);
  key.position.set(-7, 10, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 });
  const rim = new THREE.DirectionalLight(job.glow, 3.2);
  rim.position.set(8, 3, -9);
  scene.add(key, rim);
  compose(job, scene, camera);

  renderer.setPixelRatio(1);
  renderer.setSize(job.w, job.h, false);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(job.w, job.h, { type: THREE.HalfFloatType, samples: 8 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(job.w, job.h), 0.16, 0.5, 1.2));
  composer.addPass(new OutputPass());
  composer.render();
  const small = job.w > job.h ? [1280, 720] : [512, 768];
  const result = {
    id: job.id,
    full: await encode(renderer.domElement, job.w, job.h, 0.88, true),
    small: await encode(renderer.domElement, small[0], small[1], 0.8, false),
  };
  composer.dispose();
  return result;
}

Object.assign(window, { studio: { count: jobs.length, ids: jobs.map((j) => j.id), renderJob } });
