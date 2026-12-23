/** All sound is synthesised here; nothing plays until the visitor turns it on. */
export class AudioManager {
  enabled = false;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private filter!: BiquadFilterNode;

  async toggle(): Promise<boolean> {
    this.enabled = !this.enabled;
    if (this.enabled && !this.ctx) this.build();
    if (!this.ctx) return this.enabled;
    if (this.enabled) await this.ctx.resume();
    this.master.gain.setTargetAtTime(this.enabled ? 0.16 : 0, this.ctx.currentTime, 0.25);
    return this.enabled;
  }

  private build(): void {
    const ctx = (this.ctx = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 260;
    this.filter.connect(this.master);
    [55, 55.4, 82.6, 110.3].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'sawtooth' : 'sine';
      osc.frequency.value = f;
      gain.gain.value = i < 2 ? 0.2 : 0.14;
      osc.connect(gain).connect(this.filter);
      osc.start();
    });
  }

  /** Every chapter opens the filter differently, which changes the room tone. */
  chapter(i: number): void {
    if (this.ctx) this.filter.frequency.setTargetAtTime([260, 210, 150, 320, 420, 540, 300][i] ?? 260, this.ctx.currentTime, 1.4);
  }

  play(kind: 'tick' | 'metal' | 'portal' | 'pulse'): void {
    if (!this.enabled || !this.ctx) return;
    const [from, to, time, level] = { tick: [900, 700, 0.05, 0.12], metal: [340, 120, 0.5, 0.3], portal: [70, 420, 1.3, 0.4], pulse: [180, 520, 0.6, 0.28] }[kind];
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind === 'metal' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + Math.min(0.04, time / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + time + 0.05);
  }
}

export const audio = new AudioManager();
