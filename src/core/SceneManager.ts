import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type Level = 'low' | 'medium' | 'high';
const DPR: Record<Level, number> = { low: 0.8, medium: 1.25, high: 1.75 };

/** Owns the only renderer, canvas and light rig of the site. */
export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 160);
  readonly renderer: THREE.WebGLRenderer;
  readonly background = new THREE.Color('#e9e7e1');
  readonly key = new THREE.DirectionalLight('#fff6ea', 1.5);
  readonly rim = new THREE.DirectionalLight('#ff5a4a', 0.9);
  readonly fill = new THREE.HemisphereLight('#ffffff', '#3c3a44', 0.25);
  readonly accent = new THREE.PointLight('#e62429', 14, 20, 1.9);
  level: Level = 'high';
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.info.autoReset = false;
    this.scene.background = this.background;
    this.scene.fog = new THREE.Fog(this.background, 24, 70);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.03).texture;
    this.scene.environmentIntensity = 0.62;
    room.dispose();
    pmrem.dispose();

    this.scene.add(this.key, this.key.target, this.rim, this.rim.target, this.fill, this.accent);
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.4, 1.35);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  setLevel(level: Level): void {
    this.level = level;
    this.bloom.enabled = level !== 'low';
    this.resize();
  }

  resize(): void {
    const w = innerWidth;
    const h = innerHeight;
    // Cap total pixels too, so 4K and ultrawide screens stay within budget.
    const budget = this.level === 'high' ? 6.2e6 : this.level === 'medium' ? 3.4e6 : 1.5e6;
    const ratio = Math.min(devicePixelRatio, DPR[this.level], Math.sqrt(budget / (w * h)));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
  }

  /** Lights travel with the focus point, so each chapter is lit like a set. */
  aim(focus: THREE.Vector3): void {
    this.key.position.set(focus.x - 6, focus.y + 9, focus.z + 9);
    this.key.target.position.copy(focus);
    this.rim.position.set(focus.x + 9, focus.y + 2, focus.z - 8);
    this.rim.target.position.copy(focus);
    this.accent.position.set(focus.x + 4, focus.y - 3, focus.z + 4);
  }

  render(): void {
    this.renderer.info.reset();
    this.composer.render();
  }
}
