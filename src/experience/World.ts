import gsap from 'gsap';
import * as THREE from 'three';
import { audio } from '../audio/AudioManager';
import { CameraController } from '../core/CameraController';
import { damp } from '../core/geometry';
import { PerformanceManager } from '../core/PerformanceManager';
import { SceneManager } from '../core/SceneManager';
import { store, type ThemeId } from '../core/StateManager';
import { dossiers } from '../data/heroes';
import type { Film } from '../data/types';
import { AccessPass, type PassData } from '../scenes/AccessPass';
import { Gallery, heroSpot, Vault } from '../scenes/Exhibits';
import { FilmRail } from '../scenes/FilmRail';
import { Multiverse, Orb, worldOrigin } from '../scenes/Multiverse';
import { NexusCore } from '../scenes/NexusCore';
import { PLACES, QuantumTimeline } from '../scenes/QuantumTimeline';
import { createWord } from '../scenes/Word';

export const THEME_COLOR: Record<ThemeId, string | null> = {
  nexus: null, forge: '#ff6a3d', prism: '#ffad42', strata: '#a06bff', aureole: '#e8c67c',
};
const HIDDEN_VARIANT = 42;
const DARK = new THREE.Color('#08090d');

export interface WorldEvents {
  openDossier(index: number): void;
  goFilm(index: number): void;
  enterWorld(index: number): void;
  variantFound(): void;
  hint(text: 'drag' | 'inspect' | null): void;
}

/** The single 3D world: turns scroll progress into camera, light and set changes. */
export class World {
  readonly stage: SceneManager;
  readonly perf: PerformanceManager;
  readonly core: NexusCore;
  readonly timeline = new QuantumTimeline();
  readonly gallery = new Gallery();
  readonly vault = new Vault();
  readonly rail = new FilmRail();
  readonly multiverse = new Multiverse();
  readonly orb = new Orb();
  readonly pass = new AccessPass();
  progress = 0;
  goal = 0;
  /** 1 while a dossier sheet is open: moves the sculpture out from under it. */
  sheet = 0;
  demo = false;
  world = -1;
  private word = createWord();
  private rigs = new CameraController();
  private events: WorldEvents;
  private pointer = new THREE.Vector2();
  private eased = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private spin = new THREE.Vector2();
  private velocity = new THREE.Vector2();
  private drag: { x: number; y: number; moved: number } | null = null;
  private moved = false;
  private sheetNow = 0;
  private openGoal = 0;
  private dark = 1;
  private fly = 0;
  private flyTo = new THREE.Vector3();
  private accent = new THREE.Color('#e62429');
  private override: THREE.Color | null = null;
  private last = 0;
  private time = 0;

  constructor(canvas: HTMLCanvasElement, events: WorldEvents) {
    this.events = events;
    this.stage = new SceneManager(canvas);
    this.perf = new PerformanceManager((level) => this.stage.setLevel(level));
    this.core = new NexusCore(this.perf.level === 'high' ? 150 : 96);
    this.core.group.position.x = 2.2;
    this.stage.scene.add(
      this.core.group, this.word, this.timeline.group, this.gallery.group, this.vault.group,
      this.rail.group, this.multiverse.group, this.orb.group, this.pass.group,
    );
    this.vault.reset();
    this.perf.setMode(store.get().quality);
    this.setTheme(store.get().theme);
    this.listen();
  }

  get calm(): boolean {
    return store.get().motion === 'reduced';
  }

  /** Compiles shaders up front so no chapter stutters on first sight. */
  async prepare(): Promise<void> {
    this.multiverse.worlds.forEach((w) => { w.visible = true; });
    await this.stage.renderer.compileAsync(this.stage.scene, this.stage.camera);
    this.multiverse.worlds.forEach((w) => { w.visible = false; });
  }

  start(): void {
    this.last = performance.now();
    this.stage.renderer.setAnimationLoop((now) => this.frame(now));
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now();
      this.stage.renderer.setAnimationLoop(document.hidden ? null : (now) => this.frame(now));
    });
  }

  intro(short: boolean): gsap.core.Timeline {
    const seconds = this.calm ? 0.01 : short ? 1.3 : 3;
    return gsap.timeline()
      .to(this.core, { assemble: 1, duration: seconds, ease: 'power2.inOut' }, 0)
      .to(this, { dark: 0, duration: seconds * 0.6, ease: 'power2.inOut' }, seconds * 0.35);
  }

  setTheme(theme: ThemeId): void {
    const color = THEME_COLOR[theme];
    this.override = color ? new THREE.Color(color) : null;
  }

  setFilms(order: Film[]): void {
    this.rail.setData(order, store.get().lang, store.get().watched);
  }

  setPass(data: PassData): void {
    this.pass.draw(data);
  }

  toggleCore(force?: boolean): void {
    this.openGoal = (force ?? this.openGoal === 0) ? 1 : 0;
    audio.play('metal');
  }

  /** Flies into a portal and swaps sets at the moment `cover` hides the frame. */
  travel(index: number, cover: () => Promise<void>, reveal: () => void): Promise<void> {
    const entering = index >= 0;
    if (entering) this.flyTo.copy(this.multiverse.portalPosition(index));
    audio.play('portal');
    return new Promise((done) => {
      gsap.to(this, {
        fly: entering && !this.calm ? 1 : 0, duration: entering && !this.calm ? 0.9 : 0.01, ease: 'power3.in',
        onComplete: () => {
          void cover().then(() => {
            this.fly = 0;
            this.world = index;
            this.multiverse.worlds.forEach((w, i) => { w.visible = i === index; });
            reveal();
            done();
          });
        },
      });
    });
  }

  private listen(): void {
    const interactive = (e: Event) => (e.target as Element).closest?.('button,a,input,select,label,dialog,form,.solid');
    addEventListener('resize', () => this.stage.resize());
    addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      this.moved = !interactive(e);
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.velocity.set(dx * 0.0052, e.pointerType === 'touch' ? 0 : dy * 0.0036);
    });
    addEventListener('pointerdown', (e) => {
      if (e.button || interactive(e)) return;
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      this.drag = { x: e.clientX, y: e.clientY, moved: 0 };
    });
    addEventListener('pointerup', () => {
      const click = this.drag && this.drag.moved < 8;
      this.drag = null;
      if (click) this.click();
    });
    addEventListener('pointercancel', () => { this.drag = null; });
    document.addEventListener('pointerleave', () => { this.moved = false; this.clearHover(); });
  }

  private clearHover(): void {
    this.core.hovered = this.gallery.hovered = this.rail.hovered = this.multiverse.hovered = -1;
  }

  private hitIndex(targets: THREE.Object3D[]): number {
    const hit = this.ray.intersectObjects(targets, false)[0];
    return hit ? (hit.object.userData.index as number) ?? 0 : -1;
  }

  private hover(): void {
    this.clearHover();
    this.ray.setFromCamera(this.pointer, this.stage.camera);
    const chapter = Math.floor(this.progress);
    let hint: 'drag' | 'inspect' | null = null;
    if (this.world >= 0) hint = null;
    else if (chapter === 0) { this.core.hovered = this.core.pick(this.ray); if (this.core.hovered >= 0) hint = 'drag'; }
    else if (chapter === 1) { this.gallery.hovered = this.hitIndex(this.gallery.targets); if (this.gallery.hovered >= 0) hint = 'inspect'; }
    else if (chapter === 2) { if (this.hitIndex([this.vault.hit]) >= 0) hint = 'drag'; }
    else if (chapter === 3) { this.rail.hovered = this.hitIndex(this.rail.targets); if (this.rail.hovered >= 0) hint = 'inspect'; }
    else if (chapter === 4) { this.multiverse.hovered = this.hitIndex(this.multiverse.targets); if (this.multiverse.hovered >= 0) hint = 'inspect'; }
    else if (chapter === 6) { if (this.hitIndex([this.pass.hit]) >= 0) hint = 'drag'; }
    this.events.hint(hint);
  }

  private click(): void {
    this.hover();
    if (this.core.hovered === HIDDEN_VARIANT) this.events.variantFound();
    if (this.core.hovered >= 0) this.toggleCore();
    else if (this.gallery.hovered >= 0) this.events.openDossier(this.gallery.hovered);
    else if (this.rail.hovered >= 0) this.events.goFilm(this.rail.hovered);
    else if (this.multiverse.hovered >= 0) this.events.enterWorld(this.multiverse.hovered);
  }

  private frame(now: number): void {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.perf.tick(dt);
    const { calm, time } = this;
    const { camera, scene, background } = this.stage;
    this.progress = calm ? this.goal : damp(this.progress, this.goal, 7, dt);
    const p = this.progress;

    const show = (g: THREE.Object3D, from: number, to: number) => { g.visible = p >= from && p <= to; };
    show(this.core.group, 0, 1.02);
    show(this.word, 0, 0.78);
    show(this.gallery.group, 0.6, 2.12);
    show(this.vault.group, 1.85, 3.02);
    show(this.rail.group, 2.75, 4.12);
    show(this.multiverse.group, 3.8, 5.12);
    show(this.orb.group, 4.7, 6.15);
    show(this.pass.group, 5.6, 7);

    // Inertia: a flick keeps turning the object and settles by itself.
    if (this.drag || this.velocity.lengthSq() > 1e-8) {
      this.spin.x += this.velocity.x;
      this.spin.y = THREE.MathUtils.clamp(this.spin.y + this.velocity.y, -0.7, 0.7);
      const chapter = Math.floor(p);
      if (chapter === 2) this.vault.holder.rotation.y += this.velocity.x;
      if (chapter === 2) this.vault.holder.rotation.x = THREE.MathUtils.clamp(this.vault.holder.rotation.x + this.velocity.y, -0.9, 0.9);
      if (chapter === 6) this.pass.spin += this.velocity.x;
      this.velocity.multiplyScalar(this.drag ? 0.6 : Math.exp(-3.2 * dt));
    }
    if (this.moved && !this.drag) { this.hover(); this.moved = false; }

    this.eased.x = damp(this.eased.x, calm ? 0 : this.pointer.x, 3, dt);
    this.eased.y = damp(this.eased.y, calm ? 0 : this.pointer.y, 3, dt);
    // Scroll opens the core on the way in; a click opens it at any time.
    const scrollOpen = THREE.MathUtils.smoothstep(p, 0.12, 0.5);
    this.core.open = damp(this.core.open, Math.max(this.openGoal, scrollOpen), calm ? 30 : 3.2, dt);
    this.core.shell.rotation.y = (calm ? 0 : time * 0.07) + this.spin.x + this.eased.x * 0.16;
    this.core.shell.rotation.x = this.spin.y - this.eased.y * 0.1;

    const portrait = camera.aspect < 1;
    this.multiverse.layout(portrait);
    this.word.scale.setScalar(portrait ? THREE.MathUtils.clamp(camera.aspect * 0.86, 0.36, 0.7) : Math.max(1, camera.aspect / 1.95));
    this.word.position.set(portrait ? 2.2 : 0, portrait ? 3.6 : -3.5, -3.4);
    const pose = this.rigs.sample(p, camera.aspect);
    this.sheetNow = damp(this.sheetNow, this.sheet, 5, dt);
    const shift = camera.aspect > 1 ? this.sheetNow * 5.2 : 0;
    if (this.world >= 0) {
      const o = worldOrigin(this.world);
      camera.position.set(o.x + this.eased.x * 1.4, o.y + 0.4 + this.eased.y * 0.7, 10.5 * Math.max(1, 0.9 / camera.aspect));
      camera.lookAt(o.x, o.y, -3);
      pose.bg.set(this.multiverseDeep());
    } else if (this.demo) {
      const a = calm ? 0.4 : time * 0.12;
      camera.position.set(2.2 + Math.sin(a) * 11, 1.6 + Math.sin(a * 0.7) * 1.8, Math.cos(a) * 11);
      camera.lookAt(2.2, 0, 0);
    } else {
      camera.position.copy(pose.pos);
      camera.position.x += this.eased.x * 0.45 + shift;
      camera.position.y += this.eased.y * 0.28;
      pose.look.x += shift;
      if (this.fly) {
        camera.position.lerp(this.flyTo, this.fly * 0.94);
        pose.look.lerp(this.flyTo, Math.min(1, this.fly * 1.6));
      }
      camera.lookAt(pose.look);
    }

    background.copy(pose.bg).lerp(DARK, this.dark);
    this.accent.copy(this.override ?? pose.accent);
    this.timeline.setAccent(this.gallery.hovered >= 0 ? new THREE.Color(dossiers[this.gallery.hovered].palette[1]) : this.accent);
    this.core.setAccent(this.override ?? this.accent.set('#e62429'));
    this.stage.accent.color.copy(this.override ?? pose.accent);
    this.stage.rim.color.copy(this.override ?? pose.accent).lerp(new THREE.Color('#ffffff'), 0.35);
    scene.environmentIntensity = pose.env * (1 - this.dark * 0.5);
    this.stage.aim(p < 0.7 && this.world < 0 ? this.core.group.position : this.world >= 0 ? worldOrigin(this.world) : pose.look);

    if (this.core.group.visible) this.core.update(time, dt, calm);
    // On phones the terminal text sits where the timeline would cross it.
    this.timeline.group.visible = !(portrait && p > 4.9 && p < 5.85);
    this.timeline.update(time, calm);
    if (this.gallery.group.visible) this.gallery.update(time, dt, calm, camera.position.x - shift + (portrait ? 0 : 2.2), portrait);
    if (this.vault.group.visible) this.vault.update(time, dt, calm);
    if (this.rail.group.visible) this.rail.update(camera.position.x, dt);
    if (this.multiverse.group.visible) this.multiverse.update(time, dt, calm);
    if (this.orb.group.visible) this.orb.update(time, dt, calm);
    if (this.pass.group.visible) { this.pass.tilt.copy(this.eased); this.pass.update(time, dt, calm); }
    this.stage.render();
  }

  private multiverseDeep(): string {
    return ['#190c0b', '#140d20', '#0e0b1c', '#080d1e'][this.world];
  }

  diagnostics(): string {
    const { render } = this.stage.renderer.info;
    const { domElement: c } = this.stage.renderer;
    return `FPS ${this.perf.fps.toFixed(0)}\n${this.perf.frameTime.toFixed(1)} ms\n${this.perf.level}\n${c.width}×${c.height}\ncalls ${render.calls}\ntris ${(render.triangles / 1000).toFixed(0)}k`;
  }
}

export { heroSpot, PLACES };
