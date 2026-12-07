class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;
  private bgm: HTMLAudioElement | null = null;
  private muted = false;
  private bgmVolume = 0.5;
  private volume = 0.8;
  private swingParity = 0;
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Studio-grade soft-knee compressor glues punch + blade slice + steel shimmer without clipping!
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.002;
      this.compressor.release.value = 0.09;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Pre-bake 1.2s organic warm-tilted noise buffer once (zero per-slash GC allocation!)
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        prev = white * 0.78 + prev * 0.22;
        data[i] = prev;
      }

      // Smooth tanh warm saturation curve for tactile physical impact transients
      const curveLen = 512;
      const curve = new Float32Array(new ArrayBuffer(curveLen * 4));
      for (let i = 0; i < curveLen; i++) {
        const x = (i * 2) / (curveLen - 1) - 1;
        curve[i] = Math.tanh(x * 2.4);
      }
      this.driveCurve = curve;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseSource(ctx: AudioContext): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf!;
    return src;
  }

  private scheduleNoiseSlice(
    ctx: AudioContext,
    startTime: number,
    dur: number,
    fStart: number,
    fPeak: number,
    fEnd: number,
    q: number,
    peakGain: number,
    saturate = false
  ): void {
    const dest = this.out();
    if (!dest || !this.noiseBuf) return;

    const src = this.createNoiseSource(ctx);
    const offset = Math.random() * Math.max(0.05, this.noiseBuf.duration - dur - 0.05);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(fStart, startTime);
    bp.frequency.exponentialRampToValueAtTime(fPeak, startTime + Math.min(0.018, dur * 0.24));
    bp.frequency.exponentialRampToValueAtTime(fEnd, startTime + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.005, dur * 0.12));
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

    src.connect(bp);
    if (saturate && this.driveCurve) {
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.driveCurve;
      bp.connect(shaper);
      shaper.connect(env);
    } else {
      bp.connect(env);
    }
    env.connect(dest);

    src.start(startTime, offset, dur + 0.01);
    src.stop(startTime + dur + 0.012);
  }

  private scheduleSteelShimmer(
    ctx: AudioContext,
    startTime: number,
    partials: readonly number[],
    gainPerPartial: number,
    decaySec: number
  ): void {
    const dest = this.out();
    if (!dest) return;

    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      // Pure sine inharmonic partials sound like cold ringing steel — NEVER buzzy or "pew-pew"!
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.992, startTime + decaySec);

      const g = ctx.createGain();
      const partialGain = gainPerPartial * Math.pow(0.72, idx);
      const d = decaySec * Math.pow(0.82, idx);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(partialGain, startTime + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0005, startTime + d);

      osc.connect(g);
      g.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + d + 0.01);
    });
  }

  private scheduleImpactThud(
    ctx: AudioContext,
    startTime: number,
    topFreq: number,
    endFreq: number,
    dur: number,
    peakGain: number
  ): void {
    const dest = this.out();
    if (!dest) return;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(topFreq, startTime);
    sub.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.008);

    sub.connect(g);
    if (this.driveCurve) {
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.driveCurve;
      g.connect(shaper);
      shaper.connect(dest);
    } else {
      g.connect(dest);
    }
    sub.start(startTime);
    sub.stop(startTime + dur + 0.012);
  }

  public playSlash(isCrit: boolean, isWeakSpot: boolean, isFinisher = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.024) return;
    this.lastSlashTime = now;

    // Alternate subtly between forehand & backhand blade timbre + micro human variance (no squeaky pitch climb!)
    this.swingParity ^= 1;
    const tone = (this.swingParity === 0 ? 0.965 : 1.035) * (0.98 + Math.random() * 0.04);
    const heavy = isCrit || isWeakSpot || isFinisher;

    // 1. Tight, tactile physical impact thud ("THUMP" — 45ms fast punch, zero rubber boing!)
    this.scheduleImpactThud(
      ctx,
      now,
      heavy ? 168 : 138,
      heavy ? 36 : 42,
      heavy ? 0.058 : 0.044,
      isFinisher || isWeakSpot ? 0.28 : isCrit ? 0.24 : 0.18
    );

    // 2. Meaty mid-body hit snap ("THWACK" — 22ms armor/flesh contact crack!)
    this.scheduleNoiseSlice(
      ctx,
      now,
      heavy ? 0.028 : 0.02,
      980 * tone,
      1420 * tone,
      360 * tone,
      1.35,
      heavy ? 0.3 : 0.22,
      true
    );

    // 3. Crisp razor blade slice through air & target ("SHHHK!")
    this.scheduleNoiseSlice(
      ctx,
      now,
      heavy ? 0.115 : 0.082,
      1850 * tone,
      (heavy ? 5400 : 4500) * tone,
      1550 * tone,
      heavy ? 2.6 : 2.1,
      heavy ? 0.26 : 0.19,
      heavy
    );

    // 4. Cold tempered steel blade shimmer (inharmonic high metallic partials — zero "pew-pew"!)
    const steelPartials = heavy
      ? [2880 * tone, 4390 * tone, 6120 * tone]
      : [2560 * tone, 3910 * tone, 5480 * tone];
    this.scheduleSteelShimmer(
      ctx,
      now,
      steelPartials,
      heavy ? 0.062 : 0.036,
      heavy ? 0.11 : 0.062
    );

    // 5. Crystalline shatter ping when bullseyeing a Weak Spot or landing a Finisher!
    if (isWeakSpot || isFinisher) {
      const notes = isWeakSpot ? [2093, 3135.96, 4186.01] : [1567.98, 2349.32];
      this.scheduleSteelShimmer(ctx, now + 0.008, notes, 0.068, 0.15);
    }
  }

  public playWhiff(): void {
    const ctx = this.ensureContext();
    const dest = this.out();
    if (!ctx || !dest || !this.noiseBuf) return;

    const now = ctx.currentTime;
    if (now - this.lastSlashTime < 0.03) return;
    this.lastSlashTime = now;

    this.swingParity ^= 1;
    const tone = (this.swingParity === 0 ? 0.95 : 1.05) * (0.98 + Math.random() * 0.04);
    const dur = 0.078;

    // Silky, brisk katana/broadsword air-whip ("SWISH")
    const src = this.createNoiseSource(ctx);
    const offset = Math.random() * Math.max(0.05, this.noiseBuf.duration - dur - 0.05);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.65;
    bp.frequency.setValueAtTime(780 * tone, now);
    bp.frequency.exponentialRampToValueAtTime(2650 * tone, now + 0.024);
    bp.frequency.exponentialRampToValueAtTime(680 * tone, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(now, offset, dur + 0.01);
    src.stop(now + dur + 0.012);
  }

  public playWideCurveSlash(hitMonster: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.lastSlashTime = now;

    // 1. Wide greatsword wind-cleave arc
    this.scheduleNoiseSlice(
      ctx,
      now,
      0.185,
      580,
      3600,
      520,
      1.85,
      hitMonster ? 0.3 : 0.19,
      hitMonster
    );

    if (!hitMonster) {
      this.scheduleSteelShimmer(ctx, now + 0.01, [2240, 3420, 4880], 0.032, 0.11);
      return;
    }

    // 2. Heavy greatsword cleave slam + saturated armor-rending crack + singing steel resonance!
    this.scheduleImpactThud(ctx, now, 175, 31, 0.11, 0.34);
    this.scheduleNoiseSlice(ctx, now, 0.042, 720, 1650, 310, 1.3, 0.34, true);
    this.scheduleNoiseSlice(ctx, now + 0.012, 0.145, 2200, 6200, 1800, 2.8, 0.25, true);
    this.scheduleSteelShimmer(ctx, now + 0.004, [1760, 2680, 4120, 5680], 0.075, 0.2);
  }

  public playSpinCharge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Rapid whirling blade-spin whooshes + rising tempered steel glint!
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.032;
      this.scheduleNoiseSlice(ctx, t, 0.05, 1200 + i * 400, 3800 + i * 500, 950, 2.2, 0.15, false);
    }
    this.scheduleSteelShimmer(ctx, now + 0.02, [2349.32, 3520, 4698.63], 0.055, 0.14);
  }

  public playSpinStrike(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 10x Cyclone Strike: tectonic slam + triple rapid razor-slices ("SHHK-SHHK-SHING!") + resonant steel ring!
    this.scheduleImpactThud(ctx, now, 195, 28, 0.14, 0.38);
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.026;
      const mul = 1 + i * 0.11;
      this.scheduleNoiseSlice(ctx, t, 0.085, 1800 * mul, 5800 * mul, 1600 * mul, 2.6, 0.24, true);
    }
    this.scheduleSteelShimmer(ctx, now + 0.015, [1975.53, 2959.96, 4434.92, 5919.91], 0.082, 0.24);
  }

  public playArmorBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleImpactThud(ctx, now, 150, 38, 0.08, 0.25);
    this.scheduleNoiseSlice(ctx, now, 0.09, 1400, 4800, 1100, 2.2, 0.22, true);
    this.scheduleSteelShimmer(ctx, now, [1567.98, 2349.32, 3135.96], 0.065, 0.18);
  }

  public playHeavenlyCleave(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Colossal sky-splitting greatsword thunder-cleave!
    this.scheduleImpactThud(ctx, now, 185, 26, 0.22, 0.4);
    this.scheduleNoiseSlice(ctx, now, 0.26, 650, 5200, 480, 2.1, 0.34, true);
    this.scheduleSteelShimmer(ctx, now + 0.01, [1318.51, 1975.53, 2637.02, 3951.07], 0.085, 0.32);
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCoinTime < 0.022) return;

    if (now - this.lastCoinTime < 0.45) {
      this.coinStreak = Math.min(11, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    const pentatonic = [
      783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2349.32, 2637.02, 3135.96,
      3520.0,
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

    // Crunchy split-in-two cleave impact (replaces old hollow triangle boop!)
    this.scheduleImpactThud(ctx, now, isBoss ? 180 : 148, 32, isBoss ? 0.14 : 0.08, isBoss ? 0.34 : 0.24);
    this.scheduleNoiseSlice(ctx, now, isBoss ? 0.14 : 0.09, 900, 4200, 620, 1.9, isBoss ? 0.28 : 0.2, true);

    if (!isBoss) {
      this.scheduleSteelShimmer(ctx, now + 0.008, [1760, 2637.02], 0.045, 0.1);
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

  public playParry(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp katana/aegis DEFLECT CLANG + sub-impact!
    this.scheduleImpactThud(ctx, now, 185, 42, 0.075, 0.34);
    this.scheduleNoiseSlice(ctx, now, 0.065, 2200, 6500, 1900, 3.2, 0.28, true);
    this.scheduleSteelShimmer(ctx, now, [1760, 2637.02, 3951.07, 5274.04], 0.095, 0.28);
  }

  public playLightning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleNoiseSlice(ctx, now, 0.055, 2800, 7200, 1600, 3.6, 0.16, true);
    this.scheduleSteelShimmer(ctx, now, [3135.96, 4698.63], 0.032, 0.065);
  }

  public playMeteorShatter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleImpactThud(ctx, now, 165, 36, 0.1, 0.3);
    this.scheduleNoiseSlice(ctx, now, 0.11, 1600, 5600, 1400, 2.4, 0.24, true);
    this.scheduleSteelShimmer(ctx, now + 0.01, [1046.5, 1318.51, 1567.98, 2093, 2637.02], 0.075, 0.34);
  }

  public playGroundCrack(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tectonic stone floor fracture + deep hollow earth echo
    this.scheduleImpactThud(ctx, now, 135, 24, 0.24, 0.42);
    this.scheduleNoiseSlice(ctx, now, 0.14, 420, 1850, 260, 1.4, 0.34, true);
    this.scheduleSteelShimmer(ctx, now + 0.03, [220, 311.13, 440], 0.12, 0.18);
  }

  public playDarkFountainOpen(): void {
    const ctx = this.ensureContext();
    const dest = this.out();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    // 1. Sharp Determination Dirk earth-stab impact
    this.scheduleImpactThud(ctx, now, 210, 26, 0.28, 0.45);
    this.scheduleNoiseSlice(ctx, now, 0.12, 1600, 5800, 620, 2.2, 0.32, true);

    // 2. Deep surging Dark Fountain sub-bass roar (55Hz -> 82.4Hz)
    for (const freq of [55, 82.41, 110]) {
      const osc = ctx.createOscillator();
      osc.type = freq === 55 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.96, now + 0.06);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.9);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, now + 0.06);
      lp.frequency.exponentialRampToValueAtTime(920, now + 0.55);
      lp.frequency.exponentialRampToValueAtTime(260, now + 1.35);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.06);
      g.gain.linearRampToValueAtTime(freq === 55 ? 0.22 : 0.14, now + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);

      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now + 0.06);
      osc.stop(now + 1.45);
    }

    // 3. Haunting Deltarune-style Fountain crystalline resonance chord
    const fountainNotes = [220, 329.63, 493.88, 523.25, 659.25, 987.77, 1318.51];
    fountainNotes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + 0.1 + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.88);
    });
  }

  public playTitanSeal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleImpactThud(ctx, now, 160, 32, 0.22, 0.36);
    const sealNotes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    this.scheduleSteelShimmer(ctx, now + 0.02, sealNotes, 0.09, 0.48);
  }
}

export const sound = new SoundSynth();
