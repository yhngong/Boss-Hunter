class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private titanScreamBuf: AudioBuffer | null = null;
  private fountainShriekBuf: AudioBuffer | null = null;
  private darkFountainRawBytes: ArrayBuffer | null = null;
  private darkFountainMp3Buf: AudioBuffer | null = null;
  private darkFountainDecodeStarted = false;
  private darkFountainSrc: AudioBufferSourceNode | null = null;
  private darkFountainGain: GainNode | null = null;
  private darkFountainCtxStart = 0;
  private darkFountainPlaying = false;
  private darkFountainEl: HTMLAudioElement | null = null;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;
  private bgm: HTMLAudioElement | null = null;
  private blackKnifeBgm: HTMLAudioElement | null = null;
  private activeBgmTrack: 'default' | 'black_knife' = 'default';
  private bgmDuckTimer: number | null = null;
  private muted = false;
  private bgmVolume = 0.5;
  private volume = 0.8;
  private swingParity = 0;
  private lastSlashTime = 0;
  private coinStreak = 0;
  private lastCoinTime = 0;

  private ensureBgm(): HTMLAudioElement | null {
    this.preloadDarkFountainMp3();
    if (typeof Audio === 'undefined') return null;
    const baseUrl =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    if (!this.bgm) {
      const audio = new Audio(`${baseUrl}BittyBoss.mp3`);
      audio.loop = true;
      audio.preload = 'auto';
      audio.muted = this.muted;
      audio.volume = this.muted ? 0 : this.bgmVolume;
      this.bgm = audio;
    }
    if (!this.blackKnifeBgm) {
      const knightAudio = new Audio(`${baseUrl}BlackKnifeTobyFox.m4a`);
      knightAudio.loop = true;
      knightAudio.preload = 'auto';
      knightAudio.muted = this.muted;
      knightAudio.volume = this.muted ? 0 : this.bgmVolume;
      this.blackKnifeBgm = knightAudio;
    }
    return this.bgm;
  }

  private getActiveBgmElement(): HTMLAudioElement | null {
    this.ensureBgm();
    return this.activeBgmTrack === 'black_knife' ? this.blackKnifeBgm : this.bgm;
  }

  public getActiveBgmTrack(): 'default' | 'black_knife' {
    return this.activeBgmTrack;
  }

  public getBlackKnifeElement(): HTMLAudioElement | null {
    this.ensureBgm();
    return this.blackKnifeBgm;
  }

  public getSyncedBlackKnifeTime(): number | null {
    if (
      this.activeBgmTrack === 'black_knife' &&
      this.blackKnifeBgm &&
      !this.blackKnifeBgm.paused &&
      !this.blackKnifeBgm.ended &&
      this.blackKnifeBgm.currentTime > 0
    ) {
      return this.blackKnifeBgm.currentTime;
    }
    return null;
  }

  private getEffectiveBgmVolume(): number {
    if (this.muted) return 0;
    return this.bgmDuckTimer !== null ? this.bgmVolume * 0.18 : this.bgmVolume;
  }

  public startMusic(): void {
    const active = this.getActiveBgmElement();
    if (!active) return;
    const inactive = this.activeBgmTrack === 'black_knife' ? this.bgm : this.blackKnifeBgm;
    if (inactive && !inactive.paused) {
      inactive.pause();
    }
    active.muted = this.muted;
    active.volume = this.getEffectiveBgmVolume();
    if (!this.muted && this.bgmVolume > 0.001 && active.paused) {
      void active.play().catch(() => {
        // Browser autoplay blocked until first user gesture; subsequent click/key retries.
      });
    }
  }

  public startRoaringKnightMusic(): void {
    this.ensureBgm();
    this.activeBgmTrack = 'black_knife';
    if (this.bgm && !this.bgm.paused) {
      this.bgm.pause();
    }
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
      this.bgmDuckTimer = null;
    }
    if (this.blackKnifeBgm) {
      this.blackKnifeBgm.currentTime = 0;
      this.blackKnifeBgm.muted = this.muted;
      this.blackKnifeBgm.volume = this.getEffectiveBgmVolume();
      if (!this.muted && this.bgmVolume > 0.001) {
        void this.blackKnifeBgm.play().catch(() => {
          // Retried on next user slash gesture if needed
        });
      }
    }
  }

  public stopRoaringKnightMusic(): void {
    if (this.activeBgmTrack !== 'black_knife') return;
    this.activeBgmTrack = 'default';
    if (this.blackKnifeBgm) {
      if (!this.blackKnifeBgm.paused) {
        this.blackKnifeBgm.pause();
      }
      this.blackKnifeBgm.currentTime = 0;
    }
    this.startMusic();
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.ensureBgm();
    const eff = this.getEffectiveBgmVolume();
    if (this.bgm) this.bgm.volume = eff;
    if (this.blackKnifeBgm) this.blackKnifeBgm.volume = eff;
    const active = this.getActiveBgmElement();
    if (!active) return;
    if (this.bgmVolume <= 0.001) {
      if (!active.paused) active.pause();
    } else if (!this.muted && active.paused) {
      this.startMusic();
    }
  }

  public getBgmElement(): HTMLAudioElement | null {
    return this.getActiveBgmElement();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const eff = this.getEffectiveBgmVolume();
    if (this.bgm) {
      this.bgm.muted = muted;
      this.bgm.volume = eff;
    }
    if (this.blackKnifeBgm) {
      this.blackKnifeBgm.muted = muted;
      this.blackKnifeBgm.volume = eff;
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
      this.preloadDarkFountainMp3();
      this.decodeDarkFountainBuffer(this.ctx);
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

  private lastZenithWaveTime = 0;

  public playZenithBoomerangLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastZenithWaveTime < 0.045) return;
    this.lastZenithWaveTime = now;

    this.scheduleNoiseSlice(ctx, now, 0.075, 1900, 6400, 1450, 2.2, 0.14, true);
    this.scheduleSteelShimmer(ctx, now + 0.006, [1174.66, 1760, 2349.32], 0.032, 0.09);
  }

  public playZenithBoomerangHit(isReturnHit: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.scheduleImpactThud(ctx, now, isReturnHit ? 195 : 165, 38, 0.065, 0.18);
    this.scheduleSteelShimmer(
      ctx,
      now,
      isReturnHit ? [1567.98, 2349.32] : [1318.51, 1975.53],
      0.024,
      0.075
    );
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

  private duckBgmBriefly(durationMs: number): void {
    const bgm = this.getActiveBgmElement();
    if (!bgm || this.muted || this.bgmVolume <= 0.001) return;
    bgm.volume = Math.max(0, this.bgmVolume * 0.18);
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
    }
    this.bgmDuckTimer = window.setTimeout(() => {
      this.bgmDuckTimer = null;
      const active = this.getActiveBgmElement();
      if (active && !this.muted) {
        active.volume = this.bgmVolume;
      }
    }, durationMs);
  }

  private getTitanScreamBuffer(ctx: AudioContext): AudioBuffer {
    if (this.titanScreamBuf) return this.titanScreamBuf;

    // Synthesizes the iconic Deltarune Chapter 4 Titan / SNES Lavos-style apocalyptic shriek:
    // tritone-stacked metallic glottal cords + 33Hz reality-tearing FM/AM throat-flutter +
    // dual sweeping vocal scream formants + 12.5kHz SNES sample-hold bitcrusher + cavernous Dark-World echoes!
    const sr = ctx.sampleRate;
    const dur = 2.35;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const dry = new Float32Array(len);

    let ph1 = 0;
    let ph2 = 0;
    let ph3 = 0;
    let subPh = 0;

    // Two 2-pole state-variable bandpass resonators for vocal scream formants F1 & F2
    let f1Low = 0;
    let f1Band = 0;
    let f2Low = 0;
    let f2Band = 0;

    const holdStep = Math.max(1, Math.round(sr / 12800));
    let heldSample = 0;
    let rng = 0x13579bdf;

    for (let i = 0; i < len; i++) {
      const t = i / sr;

      // 1. Pitch contour: violent 0.10s shriek upward -> warbling plateau -> agonizing downward wail
      let baseF0: number;
      if (t < 0.1) {
        baseF0 = 285 * Math.pow(985 / 285, t / 0.1);
      } else if (t < 0.88) {
        const u = (t - 0.1) / 0.78;
        baseF0 = 985 - u * 165;
      } else {
        const u = Math.min(1, (t - 0.88) / 1.35);
        baseF0 = 820 * Math.pow(215 / 820, Math.pow(u, 0.92));
      }

      const slowWailVib = 1 + 0.045 * Math.sin(2 * Math.PI * 6.7 * t);
      const fastTearFm = 1 + 0.115 * Math.sin(2 * Math.PI * (34 - t * 3.5) * t);
      const f0 = baseF0 * slowWailVib * fastTearFm;

      ph1 = (ph1 + f0 / sr) % 1;
      ph2 = (ph2 + (f0 * 1.4142) / sr) % 1; // Tritone metallic dissonance!
      ph3 = (ph3 + (f0 * 2.38) / sr) % 1; // High piercing banshee overtone!
      subPh = (subPh + ((54 - Math.min(24, t * 11)) / sr)) % 1;

      const saw1 = ph1 * 2 - 1;
      const pulse2 = (ph2 < 0.36 ? 1 : -1) * 0.72;
      const saw3 = (ph3 * 2 - 1) * 0.52;

      // Deterministic xorshift white noise for roaring breath & tearing air
      rng ^= rng << 13;
      rng ^= rng >>> 17;
      rng ^= rng << 5;
      const noise = ((rng & 0xffff) / 32768 - 1) * 0.65;

      const throatGargle = 0.7 + 0.3 * Math.sin(2 * Math.PI * 31.5 * t);
      const rawExcite = (saw1 + pulse2 + saw3 + noise) * throatGargle;

      // 2. Sweeping Vocal Scream Formants (SVF Bandpass)
      const fc1 =
        t < 0.12
          ? 620 + (t / 0.12) * 580
          : t < 0.9
            ? 1200 - ((t - 0.12) / 0.78) * 240
            : Math.max(420, 960 - ((t - 0.9) / 1.3) * 520);
      const fc2 =
        t < 0.12
          ? 1550 + (t / 0.12) * 1350
          : t < 0.9
            ? 2900 - ((t - 0.12) / 0.78) * 650
            : Math.max(980, 2250 - ((t - 0.9) / 1.3) * 1200);

      const svf1F = Math.min(0.75, 2 * Math.sin((Math.PI * fc1) / sr));
      const svf1Q = 0.19;
      f1Low += svf1F * f1Band;
      const f1High = rawExcite - f1Low - svf1Q * f1Band;
      f1Band += svf1F * f1High;

      const svf2F = Math.min(0.82, 2 * Math.sin((Math.PI * fc2) / sr));
      const svf2Q = 0.16;
      f2Low += svf2F * f2Band;
      const f2High = rawExcite - f2Low - svf2Q * f2Band;
      f2Band += svf2F * f2High;

      // 3. Authentic 16-bit SNES sample-and-hold decimation + saturation crunch!
      if (i % holdStep === 0) {
        const formantMix = f1Band * 0.62 + f2Band * 0.52 + rawExcite * 0.16;
        const driven = Math.tanh(formantMix * 2.15);
        heldSample = Math.round(driven * 28) / 28;
      }

      // Envelope: razor-fast scream attack -> sustained roar -> haunting decay
      const env =
        t < 0.022
          ? t / 0.022
          : t < 0.85
            ? 1.0 - (t - 0.022) * 0.12
            : Math.pow(Math.max(0, 1 - (t - 0.85) / (dur - 0.85)), 1.55);

      const subRumble = Math.tanh(Math.sin(2 * Math.PI * subPh) * 1.8) * 0.34 * env;
      dry[i] = heldSample * 0.76 * env + subRumble;
    }

    // 4. Cavernous Dark-Fountain multi-tap echo + clean peak normalization
    const out = buf.getChannelData(0);
    const d1 = Math.floor(sr * 0.165);
    const d2 = Math.floor(sr * 0.33);
    const d3 = Math.floor(sr * 0.495);
    let peak = 0.001;

    for (let i = 0; i < len; i++) {
      let v = dry[i];
      if (i >= d1) v += dry[i - d1] * 0.36;
      if (i >= d2) v += dry[i - d2] * 0.2;
      if (i >= d3) v += dry[i - d3] * 0.11;
      out[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }

    const norm = 0.9 / peak;
    for (let i = 0; i < len; i++) {
      out[i] *= norm;
    }

    this.titanScreamBuf = buf;
    return buf;
  }

  public playTitanScream(playbackRate = 1.0, delaySec = 0, gainLevel = 0.62): void {
    const ctx = this.ensureContext();
    const dest = this.out();
    if (!ctx || !dest) return;

    this.duckBgmBriefly(Math.round((delaySec + 2.25 / Math.max(0.5, playbackRate)) * 1000));

    const buf = this.getTitanScreamBuffer(ctx);
    const startAt = ctx.currentTime + Math.max(0, delaySec);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;
    src.playbackRate.setValueAtTime(playbackRate, startAt);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, startAt);

    src.connect(g);
    g.connect(dest);
    src.start(startAt);
  }

  private getFountainShriekBuffer(ctx: AudioContext): AudioBuffer {
    if (this.fountainShriekBuf) return this.fountainShriekBuf;

    // Deltarune Chapter 4 Dark Fountain Emergence / Summoning Shriek:
    // Piercing ascending supernatural siren + tritone/fifth choir dissonance +
    // 37Hz digital ring-mod flutter + roaring pressurized geyser jet + 16-bit sample-hold shimmer!
    const sr = ctx.sampleRate;
    const dur = 2.1;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const dry = new Float32Array(len);

    let p1 = 0;
    let p2 = 0;
    let p3 = 0;
    let p4 = 0;
    let bp1Low = 0;
    let bp1Band = 0;
    let bp2Low = 0;
    let bp2Band = 0;

    const holdStep = Math.max(1, Math.round(sr / 14400));
    let held = 0;
    let rng = 0x5f3759df;

    for (let i = 0; i < len; i++) {
      const t = i / sr;

      // Rapid skyward geyser shriek sweep -> piercing trembling climax -> ethereal fade
      let baseF: number;
      if (t < 0.34) {
        baseF = 215 * Math.pow(1260 / 215, Math.pow(t / 0.34, 0.72));
      } else if (t < 1.35) {
        const u = (t - 0.34) / 1.01;
        baseF = 1260 + Math.sin(u * Math.PI * 0.85) * 240;
      } else {
        const u = Math.min(1, (t - 1.35) / 0.75);
        baseF = 1410 * Math.pow(760 / 1410, u);
      }

      const vib = 1 + 0.028 * Math.sin(2 * Math.PI * 6.4 * t);
      const ringFlutter = 1 + 0.085 * Math.sin(2 * Math.PI * 37.5 * t);
      const f0 = baseF * vib * ringFlutter;

      p1 = (p1 + f0 / sr) % 1;
      p2 = (p2 + (f0 * 1.4142) / sr) % 1; // Tritone tension
      p3 = (p3 + (f0 * 1.4983) / sr) % 1; // Shimmering fifth
      p4 = (p4 + (f0 * 2.003) / sr) % 1; // High crystalline octave shriek

      const oscMix =
        (p1 * 2 - 1) * 0.85 +
        (p2 < 0.42 ? 1 : -1) * 0.58 +
        (p3 * 2 - 1) * 0.52 +
        Math.sin(2 * Math.PI * p4) * 0.48;

      rng ^= rng << 13;
      rng ^= rng >>> 17;
      rng ^= rng << 5;
      const white = (rng & 0xffff) / 32768 - 1;

      const ringAm = 0.74 + 0.26 * Math.sin(2 * Math.PI * 35.0 * t);
      const excite = oscMix * ringAm + white * 0.62;

      const fc1 = t < 0.36 ? 780 + (t / 0.36) * 1420 : 2200 - Math.min(900, (t - 0.36) * 520);
      const fc2 = t < 0.36 ? 1650 + (t / 0.36) * 1850 : 3500 - Math.min(1300, (t - 0.36) * 760);

      const f1 = Math.min(0.78, 2 * Math.sin((Math.PI * fc1) / sr));
      bp1Low += f1 * bp1Band;
      const hp1 = excite - bp1Low - 0.16 * bp1Band;
      bp1Band += f1 * hp1;

      const f2 = Math.min(0.84, 2 * Math.sin((Math.PI * fc2) / sr));
      bp2Low += f2 * bp2Band;
      const hp2 = excite - bp2Low - 0.14 * bp2Band;
      bp2Band += f2 * hp2;

      if (i % holdStep === 0) {
        const driven = Math.tanh((bp1Band * 0.58 + bp2Band * 0.54 + oscMix * 0.18) * 1.95);
        held = Math.round(driven * 32) / 32;
      }

      const env =
        t < 0.03
          ? t / 0.03
          : t < 1.15
            ? 1.0
            : Math.pow(Math.max(0, 1 - (t - 1.15) / (dur - 1.15)), 1.45);

      dry[i] = held * env;
    }

    const out = buf.getChannelData(0);
    const d1 = Math.floor(sr * 0.14);
    const d2 = Math.floor(sr * 0.28);
    let peak = 0.001;
    for (let i = 0; i < len; i++) {
      let v = dry[i];
      if (i >= d1) v += dry[i - d1] * 0.38;
      if (i >= d2) v += dry[i - d2] * 0.2;
      out[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
    const norm = 0.9 / peak;
    for (let i = 0; i < len; i++) {
      out[i] *= norm;
    }

    this.fountainShriekBuf = buf;
    return buf;
  }

  public playFountainSummonShriek(gainLevel = 0.64): void {
    const ctx = this.ensureContext();
    const dest = this.out();
    if (!ctx || !dest) return;

    const buf = this.getFountainShriekBuffer(ctx);
    const startAt = ctx.currentTime + 0.02;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, startAt);

    src.connect(g);
    g.connect(dest);
    src.start(startAt);
  }

  private preloadDarkFountainMp3(): void {
    if (typeof window === 'undefined' || this.darkFountainRawBytes || this.darkFountainEl) return;
    const baseUrl =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const url = `${baseUrl}DarkFountainTobyFox.mp3`;

    if (typeof Audio !== 'undefined') {
      const el = new Audio(url);
      el.preload = 'auto';
      el.loop = false;
      this.darkFountainEl = el;
    }

    if (typeof fetch !== 'undefined') {
      void fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((ab) => {
          this.darkFountainRawBytes = ab;
          if (this.ctx && !this.darkFountainMp3Buf && !this.darkFountainDecodeStarted) {
            this.decodeDarkFountainBuffer(this.ctx);
          }
        })
        .catch(() => {
          // HTMLAudioElement fallback remains available
        });
    }
  }

  private decodeDarkFountainBuffer(ctx: AudioContext): void {
    if (!this.darkFountainRawBytes || this.darkFountainDecodeStarted || this.darkFountainMp3Buf) {
      return;
    }
    this.darkFountainDecodeStarted = true;
    void ctx
      .decodeAudioData(this.darkFountainRawBytes.slice(0))
      .then((decoded) => {
        this.darkFountainMp3Buf = decoded;
      })
      .catch(() => {
        this.darkFountainDecodeStarted = false;
      });
  }

  public stopDarkFountainOpenAudio(): void {
    this.darkFountainPlaying = false;
    if (this.darkFountainSrc && this.ctx) {
      try {
        if (this.darkFountainGain) {
          const now = this.ctx.currentTime;
          this.darkFountainGain.gain.cancelScheduledValues(now);
          this.darkFountainGain.gain.setValueAtTime(
            Math.max(0.0001, this.darkFountainGain.gain.value),
            now
          );
          this.darkFountainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        }
        this.darkFountainSrc.stop(this.ctx.currentTime + 0.17);
      } catch {
        // Already stopped
      }
    }
    this.darkFountainSrc = null;
    this.darkFountainGain = null;

    if (this.darkFountainEl && !this.darkFountainEl.paused) {
      this.darkFountainEl.pause();
      this.darkFountainEl.currentTime = 0;
    }
  }

  public getSyncedDarkFountainTime(): number | null {
    if (this.darkFountainPlaying && this.ctx && this.darkFountainSrc) {
      return Math.max(0, this.ctx.currentTime - this.darkFountainCtxStart);
    }
    if (
      this.darkFountainEl &&
      !this.darkFountainEl.paused &&
      !this.darkFountainEl.ended &&
      this.darkFountainEl.currentTime > 0
    ) {
      return this.darkFountainEl.currentTime;
    }
    return null;
  }

  public playDarkFountainOpen(): void {
    this.preloadDarkFountainMp3();
    this.stopDarkFountainOpenAudio();

    if (this.muted || this.volume <= 0.001) return;

    // Duck background music across the full DarkFountainTobyFox.mp3 opening & Titan emergence!
    this.duckBgmBriefly(8500);

    const ctx = this.ensureContext();
    const dest = this.out();

    if (ctx && !this.darkFountainMp3Buf && this.darkFountainRawBytes) {
      this.decodeDarkFountainBuffer(ctx);
    }

    if (ctx && dest && this.darkFountainMp3Buf) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.darkFountainMp3Buf;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95, now);

      src.connect(g);
      g.connect(dest);
      src.onended = () => {
        if (this.darkFountainSrc === src) {
          this.darkFountainPlaying = false;
          this.darkFountainSrc = null;
          this.darkFountainGain = null;
        }
      };

      this.darkFountainSrc = src;
      this.darkFountainGain = g;
      this.darkFountainCtxStart = now;
      this.darkFountainPlaying = true;
      src.start(now);
      return;
    }

    // Immediate HTMLAudioElement fallback if clicked before WebAudio decode finishes
    if (this.darkFountainEl) {
      this.darkFountainEl.muted = this.muted;
      this.darkFountainEl.volume = Math.max(0, Math.min(1, this.volume * 0.95));
      this.darkFountainEl.currentTime = 0;
      void this.darkFountainEl.play().catch(() => {
        // Fallback to procedural shriek only if media playback is blocked
        this.playFountainSummonShriek(0.62);
      });
    }
  }

  public playTitanSeal(): void {
    this.stopDarkFountainOpenAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.duckBgmBriefly(2200);
    // Slowed, pitched-down dying Titan cry followed by the serene Dark-Fountain sealing chord!
    this.playTitanScream(0.74, 0, 0.52);
    this.scheduleImpactThud(ctx, now, 160, 32, 0.22, 0.36);
    const sealNotes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    this.scheduleSteelShimmer(ctx, now + 0.38, sealNotes, 0.095, 0.52);
  }

  public playBlackExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Abyssal void implosion -> thunderous black explosion + cold Black-Knife blade draw!
    this.scheduleImpactThud(ctx, now, 220, 24, 0.34, 0.46);
    this.scheduleImpactThud(ctx, now + 0.06, 145, 22, 0.38, 0.38);
    this.scheduleNoiseSlice(ctx, now, 0.26, 260, 2350, 140, 1.15, 0.42, true);
    this.scheduleNoiseSlice(ctx, now + 0.05, 0.32, 950, 3200, 240, 1.5, 0.28, true);
    this.scheduleSteelShimmer(
      ctx,
      now + 0.04,
      [146.83, 207.65, 293.66, 415.3, 587.33, 880],
      0.11,
      0.42
    );
  }

  public playKnightRiftSlash(pitchScale = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Razor-cold dimensional reality slice + crystalline Black-Knife ring
    this.scheduleImpactThud(ctx, now, 175 * pitchScale, 32, 0.09, 0.24);
    this.scheduleNoiseSlice(
      ctx,
      now,
      0.085,
      1450 * pitchScale,
      3600 * pitchScale,
      540,
      1.7,
      0.26,
      true
    );
    this.scheduleSteelShimmer(
      ctx,
      now + 0.006,
      [293.66 * pitchScale, 415.3 * pitchScale, 880 * pitchScale, 1318.51 * pitchScale],
      0.058,
      0.22
    );
  }

  public playKnightSingularityImplode(): void {
    const ctx = this.ensureContext();
    const dest = this.out();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    // 0.85s reverse-gravity vacuum whine + dark sub contraction right before the Black Explosion!
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.78);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.88);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.exponentialRampToValueAtTime(0.16, now + 0.74);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.89);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.9);

    this.scheduleNoiseSlice(ctx, now + 0.15, 0.68, 220, 2100, 3200, 1.8, 0.22, true);
  }

  public playRoaringKnightDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.duckBgmBriefly(1400);
    this.scheduleImpactThud(ctx, now, 195, 26, 0.3, 0.44);
    this.scheduleNoiseSlice(ctx, now, 0.24, 1650, 3400, 220, 1.35, 0.36, true);
    const shatterChord = [293.66, 349.23, 440, 587.33, 698.46, 880, 1174.66];
    this.scheduleSteelShimmer(ctx, now + 0.06, shatterChord, 0.105, 0.48);
  }
}

export const sound = new SoundSynth();
