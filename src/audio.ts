import type { AudioCue } from "./game";

export class AudioEngine {
  private ctx: AudioContext | null = null;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctor = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext | undefined;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /** Called on first user gesture to unlock audio. */
  unlock(): void {
    this.ensure();
  }

  play(cue: AudioCue): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (cue === "paddle") {
      this.blip(ctx, now, 520, 0.18, 0.22, "square");
      this.blip(ctx, now, 780, 0.10, 0.10, "square");
    } else if (cue === "bounce") {
      this.blip(ctx, now, 300, 0.12, 0.14, "triangle");
    } else {
      // point: descending two-tone
      this.blip(ctx, now, 440, 0.18, 0.22, "sawtooth");
      this.blip(ctx, now + 0.09, 220, 0.30, 0.20, "sawtooth");
    }
  }

  private blip(
    ctx: AudioContext,
    start: number,
    freq: number,
    dur: number,
    gain: number,
    type: OscillatorType,
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
}
