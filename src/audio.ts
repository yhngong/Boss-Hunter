class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.8;
  private comboStep = 0;
  private lastSlashTime = 0;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  private out(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return this.masterGain;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playSlash(isCrit: boolean, isWeakSpot: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.03) return; // Cap audio overlap at ~33/sec
    if (now - this.lastSlashTime < 0.35) {
      this.comboStep = (this.comboStep + 1) % 8;
    } else {
      this.comboStep = 0;
    }
    this.lastSlashTime = now;

    const pitchScale = 1 + this.comboStep * 0.035 + (Math.random() - 0.5) * 0.04;

    // 1. Filtered noise blade whoosh
    const bufferSize = Math.floor(ctx.sampleRate * (isCrit ? 0.13 : 0.085));
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((isCrit ? 2200 : 1700) * pitchScale, now);
    filter.frequency.exponentialRampToValueAtTime(520 * pitchScale, now + (isCrit ? 0.12 : 0.08));
    filter.Q.value = isCrit ? 2.4 : 1.6;

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(isCrit ? 0.22 : 0.14, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.12 : 0.08));

    noise.connect(filter);
    filter.connect(whooshGain);
    whooshGain.connect(this.out()!);
    noise.start(now);

    // 2. Crisp steel ring + meaty impact thud
    const osc = ctx.createOscillator();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    const startFreq = (isWeakSpot ? 980 : isCrit ? 740 : 460) * pitchScale;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + (isCrit ? 0.13 : 0.075));

    const hitGain = ctx.createGain();
    hitGain.gain.setValueAtTime(isCrit ? 0.15 : 0.09, now);
    hitGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.13 : 0.075));

    osc.connect(hitGain);
    hitGain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + (isCrit ? 0.14 : 0.08));

    // 3. Precision Weak Spot crystalline shatter chime
    if (isWeakSpot) {
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1320, now);
      chime.frequency.exponentialRampToValueAtTime(1980, now + 0.14);

      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.14, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      chime.connect(chimeGain);
      chimeGain.connect(this.out()!);
      chime.start(now);
      chime.stop(now + 0.17);
    }
  }

  public playHeavenlyCleave(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.42);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 1150 + Math.random() * 220;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.setValueAtTime(base * 1.34, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playMonsterKill(isBoss: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (!isBoss) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.16);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(this.out()!);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    // Boss Victory Fanfare + Shatter!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.out()!);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playBossEntrance(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(82.4, now + 0.38);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playUpgrade(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playPrestige(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.out()!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const sound = new SoundSynth();
