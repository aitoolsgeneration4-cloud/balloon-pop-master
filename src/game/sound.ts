import { GameSettings } from './types';

// Cheerful synthesized arcade SFX + looping marimba-style sky melody using Web Audio API
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;

  private settings: GameSettings = {
    musicMuted: false,
    sfxMuted: false,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    reducedMotion: false,
    showCrosshair: true,
    difficulty: 'normal',
    balloonTheme: 'classic',
    customBalloonColors: ['red', 'blue', 'yellow', 'green', 'purple', 'orange'],
    skyStage: 'auto',
    unlockAllStages: false,
  };

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    if (next.musicMuted && this.musicTimer !== null) {
      this.stopMusicLoop();
    } else if (!next.musicMuted && this.musicActive && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.45);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private sfxGain(): number {
    if (this.settings.sfxMuted) return 0;
    return this.settings.sfxVolume;
  }

  private musicGain(): number {
    if (this.settings.musicMuted) return 0;
    return this.settings.musicVolume;
  }

  public playShoot(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // Soft dart snap
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.06);
    g.gain.setValueAtTime(0.11 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playPop(sizeScale = 1, combo = 1): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.5, 1 + Math.max(0, combo - 1) * 0.055) / Math.max(0.75, sizeScale * 0.92);

    // 1. Crisp latex noise snap
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450 * pitchBoost, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.09);
      filter.Q.value = 1.6;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.36 * vol, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      noise.connect(filter).connect(ng).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.11);
    }

    // 2. Hollow rubber pop thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    og.gain.setValueAtTime(0.32 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playGoldenPop(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.playPop(0.95, 4);
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98]; // D major sparkle

    notes.forEach((freq, i) => {
      const start = now + i * 0.048;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.16 * vol, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.28);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playBomb(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // Low boom
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(320, now);
    lpf.frequency.exponentialRampToValueAtTime(90, now + 0.36);

    og.gain.setValueAtTime(0.38 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(lpf).connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);

    // Filtered noise blast
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.setValueAtTime(900, now);
      nf.frequency.exponentialRampToValueAtTime(160, now + 0.38);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.4 * vol, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      noise.connect(nf).connect(ng).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.42);
    }
  }

  public playMiss(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.14);
    g.gain.setValueAtTime(0.09 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLevelComplete(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.14 }, // C5
      { f: 659.25, t: 0.12, d: 0.14 }, // E5
      { f: 783.99, t: 0.24, d: 0.16 }, // G5
      { f: 1046.5, t: 0.38, d: 0.42 }, // C6
      { f: 783.99, t: 0.38, d: 0.42 }, // G5 harmony
    ];

    for (const note of melody) {
      const start = now + note.t;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.18 * vol, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + note.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.d + 0.02);
    }
  }

  public playGameOver(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const notes = [
      { f: 392.0, t: 0, d: 0.2 },
      { f: 349.23, t: 0.19, d: 0.2 },
      { f: 329.63, t: 0.38, d: 0.24 },
      { f: 261.63, t: 0.6, d: 0.5 },
    ];

    for (const note of notes) {
      const start = now + note.t;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.15 * vol, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + note.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.d + 0.03);
    }
  }

  public playClick(): void {
    const vol = this.sfxGain();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.045);
    g.gain.setValueAtTime(0.09 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public setMusicActive(active: boolean): void {
    this.musicActive = active;
    if (active && !this.settings.musicMuted) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // Playful 16-step C-major sunny arcade groove at ~128 BPM (step ~234ms)
    const melody = [
      523.25, 0, 659.25, 783.99,
      659.25, 0, 587.33, 523.25,
      587.33, 0, 783.99, 880.0,
      783.99, 659.25, 587.33, 0,
      523.25, 0, 659.25, 783.99,
      1046.5, 0, 880.0, 783.99,
      659.25, 587.33, 523.25, 587.33,
      523.25, 0, 0, 0,
    ];
    const bass = [
      130.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
      164.81, 0, 196.0, 0,
      146.83, 0, 196.0, 0,
      130.81, 0, 196.0, 0,
      174.61, 0, 220.0, 0,
      196.0, 0, 146.83, 0,
      130.81, 0, 196.0, 0,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicActive || this.settings.musicMuted) return;
      const vol = this.musicGain();
      if (vol <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.musicStep % melody.length;
      const now = ctx.currentTime;
      const mFreq = melody[idx];
      const bFreq = bass[idx];

      if (mFreq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(mFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055 * vol, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
      }

      if (bFreq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.065 * vol, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }

      this.musicStep += 1;
    }, 235);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public destroy(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
