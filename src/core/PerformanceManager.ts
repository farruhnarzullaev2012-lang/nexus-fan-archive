import type { Quality } from './StateManager';
import type { Level } from './SceneManager';

const ORDER: Level[] = ['low', 'medium', 'high'];

/** Auto mode: quick to lower quality under sustained load, slow to raise it again. */
export class PerformanceManager {
  fps = 60;
  frameTime = 16.7;
  level: Level;
  private mode: Quality = 'auto';
  private slow = 0;
  private fast = 0;
  private drops = 0;
  private apply: (level: Level) => void;

  constructor(apply: (level: Level) => void) {
    this.apply = apply;
    const modest = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) <= 4;
    this.level = modest ? 'medium' : 'high';
  }

  setMode(mode: Quality): void {
    this.mode = mode;
    this.slow = this.fast = this.drops = 0;
    if (mode !== 'auto') this.level = mode;
    this.apply(this.level);
  }

  tick(dt: number): void {
    if (dt <= 0 || dt > 0.25) return;
    this.frameTime += (dt * 1000 - this.frameTime) * 0.05;
    this.fps = 1000 / this.frameTime;
    if (this.mode !== 'auto') return;
    this.slow = this.fps < 45 ? this.slow + dt : 0;
    this.fast = this.fps > 57 ? this.fast + dt : 0;
    if (this.slow > 2.5) { this.drops++; this.step(-1); }
    else if (this.fast > 15 && this.drops < 2) this.step(1);
  }

  private step(by: number): void {
    this.slow = this.fast = 0;
    const next = ORDER[ORDER.indexOf(this.level) + by];
    if (!next) return;
    this.level = next;
    this.apply(next);
  }
}
