class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgm: HTMLAudioElement | null = null;
  private muted = false;
  private bgmVolume = 0.5;
  private volume = 0.8;
  private comboStep = 0;
  private lastSlashTime = 0;
  private coinStreak = 0;
  private lastCoinTime = 0;

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.bgm) {
      const baseUrl =
        (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
      const audio = new Audio(`${baseUrl}BittyBoss.mp3`);
      audio.loop = true;
      audio.preload = 'auto';
      audio.muted = this.muted;
      audio.volume = this.muted ? 0 : this.bgmVolume;
      this.bgm = audio;
    }
    return this.bgm;
  }

  public startMusic(): void {
    const bgm = this.ensureBgm();
    if (!bgm) return;
    bgm.muted = this.muted;
    bgm.volume = this.muted ? 0 : this.bgmVolume;
    if (!this.muted && this.bgmVolume > 0.001 && bgm.paused) {
      void bgm.play().catch(() => {
        // Browser autoplay blocked until first user gesture; subsequent click/key retries.
      });
    }
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    const bgm = this.ensureBgm();
    if (!bgm) return;
    bgm.volume = this.muted ? 0 : this.bgmVolume;
    if (this.bgmVolume <= 0.001) {
      if (!bgm.paused) bgm.pause();
    } else if (!this.muted && bgm.paused) {
      this.startMusic();
    }
  }

  public getBgmElement(): HTMLAudioElement | null {
    return this.ensureBgm();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
      this.bgm.volume = muted ? 0 : this.bgmVolume;
    }
    if (!muted) {
      this.startMusic();
    }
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

  public playSlash(isCrit: boolean, isWeakSpot: boolean, isFinisher = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.026) return;
    if (now - this.lastSlashTime < 0.45) {
      this.comboStep = (this.comboStep + 1) % 10;
    } else {
      this.comboStep = 0;
    }
    this.lastSlashTime = now;

    const pitchScale = 1 + this.comboStep * 0.032 + (Math.random() - 0.5) * 0.03;

    // 1. Sub-bass chest punch so every sword hit feels HEAVY and satisfying!
    const punch = ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(isFinisher || isWeakSpot ? 165 : isCrit ? 140 : 115, now);
    punch.frequency.exponentialRampToValueAtTime(38, now + 0.085);
    const punchGain = ctx.createGain();
    punchGain.gain.setValueAtTime(isFinisher || isWeakSpot ? 0.24 : isCrit ? 0.18 : 0.13, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    punch.connect(punchGain);
    punchGain.connect(this.out()!);
    punch.start(now);
    punch.stop(now + 0.095);

    // 2. Filtered noise razor air-slice
    const dur = isFinisher || isCrit ? 0.135 : 0.085;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.7);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((isCrit ? 2400 : 1850) * pitchScale, now);
    filter.frequency.exponentialRampToValueAtTime(540 * pitchScale, now + dur);
    filter.Q.value = isCrit ? 2.6 : 1.7;

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(isCrit ? 0.23 : 0.15, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(whooshGain);
    whooshGain.connect(this.out()!);
    noise.start(now);

    // 3. Crisp 16-bit steel ring
    const osc = ctx.createOscillator();
    osc.type = isFinisher ? 'square' : isCrit ? 'sawtooth' : 'triangle';
    const startFreq = (isWeakSpot ? 1080 : isFinisher ? 860 : isCrit ? 740 : 490) * pitchScale;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + (isCrit ? 0.13 : 0.075));

    const hitGain = ctx.createGain();
    hitGain.gain.setValueAtTime(isFinisher ? 0.14 : isCrit ? 0.15 : 0.1, now);
    hitGain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.13 : 0.075));

    osc.connect(hitGain);
    hitGain.connect(this.out()!);
    osc.start(now);
    osc.stop(now + (isCrit ? 0.14 : 0.08));

    // 4. Precision Weak Spot / Finisher harmonic sparkle!
    if (isWeakSpot || isFinisher) {
      const notes = isWeakSpot ? [1318.5, 1975.5] : [880, 1318.5];
      notes.forEach((f, idx) => {
        const chime = ctx.createOscillator();
        chime.type = 'triangle';
        const t = now + idx * 0.035;
        chime.frequency.setValueAtTime(f, t);
        const chimeGain = ctx.createGain();
        chimeGain.gain.setValueAtTime(0.13, t);
        chimeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        chime.connect(chimeGain);
        chimeGain.connect(this.out()!);
        chime.start(t);
        chime.stop(t + 0.16);
      });
    }
  }

  public playWhiff(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.03) return;
    this.lastSlashTime = now;

    const dur = 0.06;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.out()!);
    noise.start(now);
  }

  public playWideCurveSlash(hitMonster: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.lastSlashTime = now;

    // 1. Deep sweeping wind-arc whoosh
    const dur = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const u = i / bufferSize;
      const env = Math.sin(u * Math.PI) * (1 - u * 0.45);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    filter.Q.value = 2.1;

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(hitMonster ? 0.26 : 0.16, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(wGain);
    wGain.connect(this.out()!);
    noise.start(now);

    // 2. Heavy sub-bass cleave impact + steel resonance
    if (hitMonster) {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(185, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.28, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      sub.connect(subGain);
      subGain.connect(this.out()!);
      sub.start(now);
      sub.stop(now + 0.18);

      [587.33, 880].forEach((freq, i) => {
        const ring = ctx.createOscillator();
        ring.type = 'sawtooth';
        const t = now + i * 0.028;
        ring.frequency.setValueAtTime(freq, t);
        ring.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 0.16);
        const rGain = ctx.createGain();
        rGain.gain.setValueAtTime(0.12, t);
        rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        ring.connect(rGain);
        ring.connect(this.out()!);
        ring.start(t);
        ring.stop(t + 0.18);
      });
    }
  }

  public playSpinCharge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [440, 659.25, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.028;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.out()!);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playSpinStrike(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.22);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.3, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    sub.connect(subG);
    subG.connect(this.out()!);
    sub.start(now);
    sub.stop(now + 0.25);

    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      const bell = ctx.createOscillator();
      bell.type = 'square';
      const t = now + i * 0.022;
      bell.frequency.setValueAtTime(freq, t);
      bell.frequency.exponentialRampToValueAtTime(freq * 0.82, t + 0.22);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      bell.connect(g);
      g.connect(this.out()!);
      bell.start(t);
      bell.stop(t + 0.25);
    });
  }

  public playArmorBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [392, 587.33, 783.99, 1174.66];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      const t = now + i * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(this.out()!);
      osc.start(t);
      osc.stop(t + 0.22);
    });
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
    if (now - this.lastCoinTime < 0.022) return;

    // Ascending pentatonic musical scale as you sweep coins in a streak!
    if (now - this.lastCoinTime < 0.45) {
      this.coinStreak = Math.min(11, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    const pentatonic = [
      783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2349.32, 2637.02, 3135.96, 3520.0,
    ];
    const base = pentatonic[this.coinStreak];

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.setValueAtTime(base * 1.25, now + 0.038);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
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
