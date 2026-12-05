import { sound } from './audio';
import {
  ACTIVE_SKILLS,
  ARTIFACTS,
  SPIRIT_BLADES,
  SWORD_SKINS,
  getBaseSwordSlashDamage,
  getBiomeForStage,
  getBossHpMultiplier,
  getMonsterBaseGold,
  getMonsterBaseHp,
  getSpiritPerkCost,
  getSpiritUpgradeCost,
  getSwordUpgradeCost,
  pickMonsterIdentity,
} from './data';
import { formatNumber } from './format';
import {
  ActiveSkillDef,
  ArtifactDef,
  ArtifactEffectType,
  BuyMode,
  CoinDrop,
  CursorTrailPoint,
  DyingMonsterGhost,
  MonsterInstance,
  Particle,
  SaveData,
  SkillId,
  SkillRuntimeState,
  SlashArc,
  SpiritBladeDef,
  SwordSkinDef,
} from './types';

const SAVE_KEY = 'boss_hunter_save_v1';

export interface ArenaMetrics {
  width: number;
  height: number;
  monsterX: number;
  monsterY: number;
  monsterRadius: number;
  groundY: number;
}

export class GameEngine {
  public state: SaveData;

  // Arena layout updated by renderer resize
  public arena: ArenaMetrics = {
    width: 900,
    height: 500,
    monsterX: 450,
    monsterY: 265,
    monsterRadius: 105,
    groundY: 385,
  };

  // Current encounter
  public monster!: MonsterInstance;
  public dyingGhosts: DyingMonsterGhost[] = [];
  public bossTimer = 0;
  public bossTimerMax = 30;
  public bannerText = '';
  public bannerSubtext = '';
  public bannerTimer = 0;
  public bannerColor = '#fbbf24';

  // Visual entities
  public slashArcs: SlashArc[] = [];
  public coins: CoinDrop[] = [];
  public particles: Particle[] = [];
  public ambientParticles: Particle[] = [];

  // Screen shake
  public shakeIntensity = 0;

  // Combo & Blade Fever Overdrive state
  public comboCount = 0;
  public comboTimer = 0;
  public feverCharge = 0; // 0..100
  public feverRemaining = 0;
  public readonly feverMaxDuration = 6.5;
  public justCollectedGold = false;

  // Sword cursor runtime state
  public cursorX = -200;
  public cursorY = -200;
  public cursorVisible = false;
  public cursorVx = 0;
  public cursorVy = 0;
  public cursorTrail: CursorTrailPoint[] = [];
  public swingProgress = 1; // 1 = idle, 0..1 = active slash swing
  public swingDir = 1; // alternates 1 / -1
  public swingIsCrit = false;
  public swingIsFinisher = false;

  // Held gesture state: Wide-Curve Release Big Slash + Hold-Circle Spinning Sword!
  public isBladeHeld = false;
  private holdSpecialConsumed = false;
  public heldCurvePoints: Array<{ x: number; y: number; time: number }> = [];
  private spinTrackPoints: Array<{ x: number; y: number }> = [];
  public curveChargeProgress = 0;
  public wideCurveCooldown = 0;
  public swordSpinActive = false;
  public swordSpinAngle = 0;
  public swordSpinDir = 1;
  private spinArmDelay = 0;

  // Timers & accumulators
  private dpsSlashAccum = 0;
  private phantomSlashAccum = 0;
  private weakSpotCooldown = 2.4;
  private autoSaveAccum = 0;
  private uiDirty = true;

  // Offline earnings notification
  public offlineReport: { seconds: number; gold: number } | null = null;

  constructor() {
    this.state = this.loadState();
    sound.setMuted(this.state.muted);
    sound.setVolume(this.state.sfxVolume ?? 0.8);
    this.checkSwordSkinUnlocks(true);
    this.spawnEncounter(false);
    this.seedAmbientParticles();
    this.processOfflineEarnings();
  }

  private createDefaultState(): SaveData {
    const skills = {} as Record<SkillId, SkillRuntimeState>;
    for (const sk of ACTIVE_SKILLS) {
      skills[sk.id] = {
        level: 0,
        activeRemaining: 0,
        cooldownRemaining: 0,
      };
    }
    return {
      version: 1,
      gold: 0,
      totalGoldEarned: 0,
      relics: 0,
      totalRelicsEarned: 0,
      prestiges: 0,
      stage: 1,
      highestStage: 1,
      waveInStage: 1,
      farmingMode: false,
      swordLevel: 1,
      highestSwordLevel: 1,
      equippedSwordId: SWORD_SKINS[0].id,
      unlockedSwordIds: [SWORD_SKINS[0].id],
      spiritLevels: {},
      unlockedPerks: {},
      skills,
      artifacts: {},
      stats: {
        totalSlashes: 0,
        totalCrits: 0,
        weakSpotsHit: 0,
        monstersSlain: 0,
        bossesSlain: 0,
      },
      muted: false,
      sfxVolume: 0.8,
      themeMode: 'dark',
      crtScanlines: false,
      impactFrames: true,
      showSpiritSlashes: true,
      lastSavedAt: Date.now(),
    };
  }

  private loadState(): SaveData {
    const defaults = this.createDefaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const merged: SaveData = {
        ...defaults,
        ...parsed,
        stats: {
          ...defaults.stats,
          ...(parsed.stats ?? {}),
        },
        skills: {
          ...defaults.skills,
          ...(parsed.skills ?? {}),
        },
        spiritLevels: { ...(parsed.spiritLevels ?? {}) },
        unlockedPerks: { ...(parsed.unlockedPerks ?? {}) },
        artifacts: { ...(parsed.artifacts ?? {}) },
        unlockedSwordIds: Array.isArray(parsed.unlockedSwordIds) && parsed.unlockedSwordIds.length > 0
          ? parsed.unlockedSwordIds
          : [SWORD_SKINS[0].id],
      };
      // Reset active skill timers safely
      for (const sk of ACTIVE_SKILLS) {
        if (!merged.skills[sk.id]) {
          merged.skills[sk.id] = { level: 0, activeRemaining: 0, cooldownRemaining: 0 };
        }
      }
      return merged;
    } catch {
      return defaults;
    }
  }

  public saveState(): void {
    try {
      this.state.lastSavedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
  }

  public hardReset(): void {
    localStorage.removeItem(SAVE_KEY);
    this.state = this.createDefaultState();
    sound.setMuted(false);
    this.coins = [];
    this.slashArcs = [];
    this.particles = [];
    this.dyingGhosts = [];
    this.spawnEncounter(false);
    this.markUiDirty();
    this.saveState();
  }

  private processOfflineEarnings(): void {
    const now = Date.now();
    const elapsedSec = Math.min(12 * 3600, Math.floor((now - this.state.lastSavedAt) / 1000));
    if (elapsedSec < 20) return;

    const dps = this.getTotalSpiritDps();
    if (dps <= 0) return;

    // Estimate monsters killed per second on current stage
    const stageHp = Math.max(1, getMonsterBaseHp(this.state.stage));
    const stageGold = getMonsterBaseGold(stageHp, this.state.stage) * this.getGoldMultiplier();
    const effectiveKillsPerSec = Math.min(3.5, (dps / stageHp) * 0.65);
    const earned = Math.floor(effectiveKillsPerSec * stageGold * elapsedSec);
    if (earned > 0) {
      this.addGold(earned);
      this.offlineReport = { seconds: elapsedSec, gold: earned };
      this.markUiDirty();
    }
  }

  public markUiDirty(): void {
    this.uiDirty = true;
  }

  public consumeUiDirty(): boolean {
    if (!this.uiDirty) return false;
    this.uiDirty = false;
    return true;
  }

  // =========================================================================
  // STAT & MULTIPLIER CALCULATIONS
  // =========================================================================

  public getArtifactEffect(type: ArtifactEffectType): number {
    let sum = 0;
    for (const art of ARTIFACTS) {
      const lvl = this.state.artifacts[art.id] ?? 0;
      if (lvl > 0 && art.effectType === type) {
        sum += lvl * art.effectPerLevel;
      }
    }
    return sum;
  }

  public getArtifactAllDamageBonus(): number {
    let sum = 0;
    for (const art of ARTIFACTS) {
      const lvl = this.state.artifacts[art.id] ?? 0;
      if (lvl > 0) {
        sum += lvl * art.allDamagePerLevel;
        if (art.effectType === 'allDamage') {
          sum += lvl * art.effectPerLevel;
        }
      }
    }
    return sum;
  }

  public getEquippedSwordSkin(): SwordSkinDef {
    return (
      SWORD_SKINS.find((s) => s.id === this.state.equippedSwordId) ?? SWORD_SKINS[0]
    );
  }

  private getSkinPassiveSum(type: SwordSkinDef['bonusType']): number {
    let total = 0;
    for (const skin of SWORD_SKINS) {
      if (this.state.unlockedSwordIds.includes(skin.id) && skin.bonusType === type) {
        total += skin.bonusValue;
      }
    }
    return total;
  }

  private getPerkBonusSum(
    type: 'allDpsMult' | 'dpsToSlash' | 'slashMult' | 'critChance' | 'critDamage' | 'goldMult'
  ): number {
    let sum = 0;
    for (const sp of SPIRIT_BLADES) {
      const unlocked = this.state.unlockedPerks[sp.id] ?? [];
      for (const perkIdx of unlocked) {
        const perk = sp.perks[perkIdx];
        if (perk && perk.type === type) {
          sum += perk.value;
        }
      }
    }
    return sum;
  }

  public getAllDamageMultiplier(): number {
    return (
      (1 + this.getArtifactAllDamageBonus()) *
      (1 + this.getSkinPassiveSum('allDmg'))
    );
  }

  public getSingleSpiritDps(spirit: SpiritBladeDef): number {
    const lvl = this.state.spiritLevels[spirit.id] ?? 0;
    if (lvl <= 0) return 0;

    let selfMult = 1;
    const unlocked = this.state.unlockedPerks[spirit.id] ?? [];
    for (const idx of unlocked) {
      const p = spirit.perks[idx];
      if (p && p.type === 'selfDpsMult') {
        selfMult *= 1 + p.value;
      }
    }

    const levelScale = lvl * Math.pow(1.022, Math.max(0, lvl - 1));
    const globalSpiritMult = 1 + this.getPerkBonusSum('allDpsMult');

    return spirit.baseDps * levelScale * selfMult * globalSpiritMult * this.getAllDamageMultiplier();
  }

  public getTotalSpiritDps(): number {
    let sum = 0;
    for (const sp of SPIRIT_BLADES) {
      sum += this.getSingleSpiritDps(sp);
    }
    return sum;
  }

  public getSlashDamage(): number {
    const baseSword = getBaseSwordSlashDamage(this.state.swordLevel);
    const slashPerkMult = 1 + this.getPerkBonusSum('slashMult');
    const slashSkinMult = 1 + this.getSkinPassiveSum('slashDmg');
    const slashArtifactMult = 1 + this.getArtifactEffect('slashDamage');

    let activeBerserkMult = 1;
    const berserk = this.state.skills.berserker_blade;
    if (berserk && berserk.level > 0 && berserk.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'berserker_blade')!;
      activeBerserkMult += def.getEffectValue(berserk.level);
    }

    const coreSlash =
      baseSword *
      slashPerkMult *
      slashSkinMult *
      slashArtifactMult *
      this.getAllDamageMultiplier();

    // Tap Titans signature mechanic: % of Total Spirit DPS feeds directly into Slash Damage!
    const dpsFeedRatio = this.getPerkBonusSum('dpsToSlash');
    const dpsAdded = this.getTotalSpiritDps() * dpsFeedRatio;

    return Math.max(1, (coreSlash + dpsAdded) * activeBerserkMult);
  }

  public getCritChance(): number {
    let chance =
      0.05 +
      this.getSkinPassiveSum('critChance') +
      this.getPerkBonusSum('critChance') +
      this.getArtifactEffect('critChance');

    const keen = this.state.skills.keen_edge;
    if (keen && keen.level > 0 && keen.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'keen_edge')!;
      chance += def.getEffectValue(keen.level);
    }
    return Math.min(0.95, chance);
  }

  public getCritMultiplier(): number {
    return (
      2.0 +
      this.getSkinPassiveSum('critMult') +
      this.getPerkBonusSum('critDamage') +
      this.getArtifactEffect('critDamage')
    );
  }

  public getWeakSpotMultiplier(): number {
    let mult = 1.55 + this.getArtifactEffect('weakSpotBonus');
    const radar = this.state.skills.weakpoint_radar;
    if (radar && radar.level > 0 && radar.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'weakpoint_radar')!;
      mult *= def.getEffectValue(radar.level);
    }
    return mult;
  }

  public getGoldMultiplier(): number {
    return (
      (1 + this.getSkinPassiveSum('goldMult')) *
      (1 + this.getPerkBonusSum('goldMult')) *
      (1 + this.getArtifactEffect('goldBonus'))
    );
  }

  public getWavesPerStage(): number {
    const reduction = Math.floor(this.getArtifactEffect('stageMonsterReduction'));
    return Math.max(2, 5 - reduction);
  }

  public getBossDuration(): number {
    return 30 + Math.round(this.getArtifactEffect('bossTimer'));
  }

  public getMimicChance(): number {
    return Math.min(0.45, 0.03 + this.getArtifactEffect('mimicChance'));
  }

  public getSkillCooldownSeconds(def: ActiveSkillDef): number {
    const cdr = Math.min(0.6, this.getArtifactEffect('cooldownReduction'));
    return Math.max(8, Math.round(def.cooldown * (1 - cdr)));
  }

  // =========================================================================
  // MONSTER & WAVE PROGRESSION
  // =========================================================================

  public isBossEncounter(): boolean {
    return !this.state.farmingMode && this.state.waveInStage > this.getWavesPerStage();
  }

  public spawnEncounter(playEntranceSound = true): void {
    const wavesPerStage = this.getWavesPerStage();
    if (this.state.farmingMode && this.state.waveInStage > wavesPerStage) {
      this.state.waveInStage = wavesPerStage;
    }

    const isBoss = !this.state.farmingMode && this.state.waveInStage > wavesPerStage;
    const isMajorBoss = isBoss && this.state.stage % 5 === 0;
    const isMimic = !isBoss && Math.random() < this.getMimicChance();

    const baseHp = getMonsterBaseHp(this.state.stage);
    let maxHp = baseHp;
    if (isBoss) {
      const bossHpRed = Math.min(0.6, this.getArtifactEffect('bossHpReduction'));
      maxHp = Math.max(
        10,
        Math.round(baseHp * getBossHpMultiplier(this.state.stage) * (1 - bossHpRed))
      );
    } else if (isMimic) {
      maxHp = Math.round(baseHp * 1.75);
    } else {
      // Escalating wave-by-wave HP within each stage!
      maxHp = Math.max(12, Math.round(baseHp * (1 + (this.state.waveInStage - 1) * 0.13)));
    }

    let goldReward = getMonsterBaseGold(baseHp, this.state.stage) * this.getGoldMultiplier();
    if (isBoss) {
      goldReward *= isMajorBoss ? 7.5 : 4.2;
    } else if (isMimic) {
      goldReward *= 10;
    }
    goldReward = Math.max(1, Math.ceil(goldReward));

    const identity = pickMonsterIdentity(
      this.state.stage,
      this.state.waveInStage,
      isBoss,
      isMimic
    );
    const biome = getBiomeForStage(this.state.stage);
    const scale = isMajorBoss ? 1.22 : isBoss ? 1.12 : isMimic ? 0.94 : 0.95;
    const restY = this.arena.groundY - this.arena.monsterRadius * scale * 0.75;
    const spawnOffsetX = (Math.random() - 0.5) * Math.min(220, this.arena.width * 0.3);

    this.monster = {
      name: identity.name,
      epithet: identity.epithet,
      archetype: identity.archetype,
      x: this.arena.monsterX + spawnOffsetX,
      y: restY - 45, // Drops/pops onto the arena energetically!
      vx: (Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 90),
      vy: -160,
      inAir: true,
      jumpCooldown: 0.22 + Math.random() * 0.3,
      crouchTimer: 0,
      usedMidAirHop: false,
      hp: maxHp,
      maxHp,
      goldReward,
      isBoss,
      isMajorBoss,
      isMimic,
      primaryColor: identity.primaryColor,
      secondaryColor: identity.secondaryColor,
      eyeColor: identity.eyeColor,
      auraColor: isMajorBoss ? '#f43f5e' : isBoss ? '#fbbf24' : biome.accentGlow,
      scale,
      seed: identity.seed,
      hitFlash: 0,
      hurtTimer: 0,
      stunTimer: 0,
      recoilX: 0,
      recoilY: 0,
      squash: -0.1,
      spawnAnim: 0,
      armorStagesBroken: 0,
      wounds: [],
      weakSpot: null,
    };

    if (isBoss) {
      this.bossTimerMax = this.getBossDuration();
      this.bossTimer = this.bossTimerMax;
      this.weakSpotCooldown = 0.6;
      if (playEntranceSound) {
        sound.playBossEntrance();
      }
      this.showBanner(
        isMajorBoss ? `WORLD BOSS - STAGE ${this.state.stage}` : `BOSS FIGHT - STAGE ${this.state.stage}`,
        identity.name,
        isMajorBoss ? '#d88b8b' : '#d6c69e',
        1.8
      );
    } else {
      this.bossTimer = 0;
      this.weakSpotCooldown = 1.4;
    }

    this.markUiDirty();
  }

  public showBanner(title: string, subtext: string, color = '#fbbf24', duration = 1.8): void {
    this.bannerText = title;
    this.bannerSubtext = subtext;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  public challengeBoss(): void {
    if (!this.state.farmingMode && this.isBossEncounter()) return;
    this.state.farmingMode = false;
    this.state.waveInStage = this.getWavesPerStage() + 1;
    this.spawnEncounter(true);
  }

  public leaveBoss(): void {
    if (!this.isBossEncounter()) return;
    this.state.farmingMode = true;
    this.state.waveInStage = this.getWavesPerStage();
    this.spawnEncounter(false);
  }

  // =========================================================================
  // COMBAT: CLICK SLASH, WEAK SPOTS, SPIRIT SLASHES & DEATH
  // =========================================================================

  public beginBladeHold(x: number, y: number): void {
    this.isBladeHeld = true;
    this.holdSpecialConsumed = false;
    this.swordSpinActive = false;
    const now = performance.now() / 1000;
    this.heldCurvePoints = [{ x, y, time: now }];
    this.spinTrackPoints = [{ x, y }];
    this.curveChargeProgress = 0;
  }

  public endBladeHold(): void {
    if (this.isBladeHeld) {
      if (this.swordSpinActive) {
        this.swordSpinActive = false;
        this.holdSpecialConsumed = true;
      } else if (!this.holdSpecialConsumed && this.heldCurvePoints.length >= 6) {
        this.evaluateHeldWideCurve(true);
      }
    }
    this.isBladeHeld = false;
    this.swordSpinActive = false;
    this.heldCurvePoints = [];
    this.spinTrackPoints = [];
    this.curveChargeProgress = 0;
  }

  public updateCursor(x: number, y: number, isBladeHeld = false): void {
    const prevX = this.cursorX;
    const prevY = this.cursorY;
    this.cursorVx = x - prevX;
    this.cursorVy = y - prevY;
    this.cursorX = x;
    this.cursorY = y;
    this.cursorVisible = true;
    this.isBladeHeld = isBladeHeld;

    const last = this.cursorTrail[this.cursorTrail.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) > 4) {
      this.cursorTrail.push({ x, y, age: 0 });
      if (this.cursorTrail.length > 16) {
        this.cursorTrail.shift();
      }
    }

    // Hovering your pixel sword cursor near dropped coins collects/vacuums them!
    this.collectCoinsNear(x, y, 64);

    if (!isBladeHeld) {
      if (this.heldCurvePoints.length > 0 || this.swordSpinActive) {
        this.endBladeHold();
      }
      return;
    }

    if (this.holdSpecialConsumed) {
      return;
    }

    // If sword is already spinning from a held circle, check if mouse connects with enemy!
    if (this.swordSpinActive) {
      if (this.spinArmDelay <= 0 && this.monster && this.monster.hp > 0) {
        const hitReach = this.arena.monsterRadius * this.monster.scale * 1.28 + 44;
        if (Math.hypot(x - this.monster.x, y - this.monster.y) <= hitReach) {
          this.performSpinningSwordStrike(x, y);
        }
      }
      return;
    }

    // 1. Track circular rotation while holding (without releasing) -> ignites Spinning Sword!
    const clampedX = Math.min(this.arena.width - 4, Math.max(4, x));
    const lastSpinPt = this.spinTrackPoints[this.spinTrackPoints.length - 1];
    if (!lastSpinPt || Math.hypot(clampedX - lastSpinPt.x, y - lastSpinPt.y) >= 7) {
      this.spinTrackPoints.push({ x: clampedX, y });
      if (this.spinTrackPoints.length > 72) {
        this.spinTrackPoints.shift();
      }
      if (this.checkCircleToStartSpin()) {
        return;
      }
    }

    // 2. Record ONE clean wide-curve drag path (capped to single slash length); unleashes ONLY on release!
    const now = performance.now() / 1000;
    const lastCurvePt = this.heldCurvePoints[this.heldCurvePoints.length - 1];
    if (!lastCurvePt || Math.hypot(clampedX - lastCurvePt.x, y - lastCurvePt.y) >= 8) {
      this.heldCurvePoints.push({ x: clampedX, y, time: now });
      // Trim oldest points if path exceeds a single wide-slash length (~410px) so one hold = one clean slash
      while (this.heldCurvePoints.length > 6) {
        let totalLen = 0;
        for (let i = 1; i < this.heldCurvePoints.length; i++) {
          totalLen += Math.hypot(
            this.heldCurvePoints[i].x - this.heldCurvePoints[i - 1].x,
            this.heldCurvePoints[i].y - this.heldCurvePoints[i - 1].y
          );
        }
        if (totalLen <= 410) break;
        this.heldCurvePoints.shift();
      }
    }

    this.evaluateHeldWideCurve(false);
  }

  private checkCircleToStartSpin(): boolean {
    const pts = this.spinTrackPoints;
    if (pts.length < 10) return false;

    for (let s = 0; s <= pts.length - 9; s++) {
      let minX = pts[s].x;
      let maxX = pts[s].x;
      let minY = pts[s].y;
      let maxY = pts[s].y;
      let netTurn = 0;
      let absTurn = 0;

      for (let i = s; i < pts.length; i++) {
        const cur = pts[i];
        if (cur.x < minX) minX = cur.x;
        if (cur.x > maxX) maxX = cur.x;
        if (cur.y < minY) minY = cur.y;
        if (cur.y > maxY) maxY = cur.y;

        if (i > s && i + 1 < pts.length) {
          const vx1 = cur.x - pts[i - 1].x;
          const vy1 = cur.y - pts[i - 1].y;
          const vx2 = pts[i + 1].x - cur.x;
          const vy2 = pts[i + 1].y - cur.y;
          const dTheta = Math.atan2(vx1 * vy2 - vy1 * vx2, vx1 * vx2 + vy1 * vy2);
          netTurn += dTheta;
          absTurn += Math.abs(dTheta);
        }
      }

      const w = maxX - minX;
      const h = maxY - minY;
      const coherence = absTurn > 0.01 ? Math.abs(netTurn) / absTurn : 0;

      // ~275+ degrees of continuous circular motion starts the sword spinning!
      if (Math.abs(netTurn) >= 4.8 && coherence >= 0.68 && w >= 42 && h >= 42) {
        this.swordSpinActive = true;
        this.swordSpinDir = netTurn >= 0 ? 1 : -1;
        this.spinArmDelay = 0.09;
        this.heldCurvePoints = [];
        this.curveChargeProgress = 0;
        sound.playSpinCharge();
        return true;
      }
    }

    return false;
  }

  private performSpinningSwordStrike(arenaX: number, arenaY: number): void {
    const skin = this.getEquippedSwordSkin();
    this.swordSpinActive = false;
    this.holdSpecialConsumed = true;
    this.heldCurvePoints = [];
    this.spinTrackPoints = [];
    this.curveChargeProgress = 0;

    this.state.stats.totalSlashes += 1;
    this.comboCount += 3;
    this.comboTimer = 2.8;

    // Stun the enemy so they cannot move or jump!
    this.monster.stunTimer = Math.max(this.monster.stunTimer, 2.6);
    this.monster.vx = 0;
    this.monster.vy = 0;
    this.monster.crouchTimer = 0;

    let hitWeakSpot = false;
    const ws = this.monster.weakSpot;
    if (ws) {
      const wsX = this.monster.x + ws.offsetX * this.arena.monsterRadius;
      const wsY = this.monster.y + ws.offsetY * this.arena.monsterRadius;
      if (Math.hypot(arenaX - wsX, arenaY - wsY) <= ws.radius + 54) {
        hitWeakSpot = true;
        this.monster.weakSpot = null;
        this.state.stats.weakSpotsHit += 1;
        const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
        this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
      }
    }

    const isCrit = hitWeakSpot || Math.random() < this.getCritChance();
    if (isCrit) {
      this.state.stats.totalCrits += 1;
    }

    if (this.feverRemaining <= 0) {
      this.feverCharge = Math.min(100, this.feverCharge + (hitWeakSpot ? 22 : 15));
      if (this.feverCharge >= 100) {
        this.feverCharge = 0;
        this.feverRemaining = this.feverMaxDuration;
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        sound.playFeverTrigger();
        this.showBanner('BLADE FEVER', '1.45X DAMAGE + TWIN OVERDRIVE SLASHES', '#d8d2c2', 1.7);
      }
    }

    const feverMult = this.feverRemaining > 0 ? 1.45 : 1.0;
    // Exact 10x Slash Damage on Spinning Sword connect!
    let dmg = this.getSlashDamage() * 10 * this.getComboMultiplier() * feverMult;
    if (isCrit) {
      dmg *= this.getCritMultiplier();
    }
    if (hitWeakSpot) {
      dmg *= this.getWeakSpotMultiplier();
    }
    dmg = Math.max(5, Math.round(dmg));

    const hitX = this.monster.x;
    const hitY = this.monster.y;

    this.triggerCursorSwing(true, true);
    sound.playSpinStrike();
    this.shakeIntensity = Math.max(this.shakeIntensity, 14);

    // 4-blade cyclone slash burst on impact (in your equipped sword's slash colors!)
    for (let k = 0; k < 4; k++) {
      this.slashArcs.push({
        x: hitX,
        y: hitY,
        angle: this.swordSpinAngle + (k * Math.PI) / 2,
        length: this.arena.monsterRadius * 2.25,
        thickness: 18,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: hitWeakSpot,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.16,
      });
    }

    this.monster.wounds.push(
      {
        offsetX: 0,
        offsetY: 0,
        angle: Math.PI * 0.25,
        length: 64,
        color: skin.slashColor,
        life: 0,
        maxLife: 0.24,
      },
      {
        offsetX: 0,
        offsetY: 0,
        angle: -Math.PI * 0.25,
        length: 64,
        color: skin.slashColor,
        life: 0,
        maxLife: 0.24,
      }
    );
    while (this.monster.wounds.length > 8) {
      this.monster.wounds.shift();
    }

    this.spawnHitParticles(hitX, hitY, skin.slashColor, 28);
    this.applyDamageToMonster(dmg, hitX, hitY, true, hitWeakSpot, this.swordSpinAngle, true, true);
    this.markUiDirty();
  }

  private evaluateHeldWideCurve(isRelease: boolean): boolean {
    const pts = this.heldCurvePoints;
    if (pts.length < 6) {
      this.curveChargeProgress = 0;
      return false;
    }

    let bestProgress = 0;
    let bestStartIdx = -1;
    let bestDiag = 0;
    let bestLen = 0;

    for (let s = 0; s <= pts.length - 6; s++) {
      const count = pts.length - s;
      let subLen = 0;
      let minX = pts[s].x;
      let maxX = pts[s].x;
      let minY = pts[s].y;
      let maxY = pts[s].y;
      let meanX = 0;
      let meanY = 0;
      let absTurn = 0;
      let sharpKinks = 0;

      for (let i = s; i < pts.length; i++) {
        const cur = pts[i];
        meanX += cur.x;
        meanY += cur.y;
        if (cur.x < minX) minX = cur.x;
        if (cur.x > maxX) maxX = cur.x;
        if (cur.y < minY) minY = cur.y;
        if (cur.y > maxY) maxY = cur.y;

        if (i > s) {
          subLen += Math.hypot(cur.x - pts[i - 1].x, cur.y - pts[i - 1].y);
        }
        if (i > s && i + 1 < pts.length) {
          const vx1 = cur.x - pts[i - 1].x;
          const vy1 = cur.y - pts[i - 1].y;
          const vx2 = pts[i + 1].x - cur.x;
          const vy2 = pts[i + 1].y - cur.y;
          const dTheta = Math.atan2(vx1 * vy2 - vy1 * vx2, vx1 * vx2 + vy1 * vy2);
          if (Math.abs(dTheta) > 2.35) sharpKinks++;
          absTurn += Math.abs(dTheta);
        }
      }

      if (sharpKinks > 1) continue;

      meanX /= count;
      meanY /= count;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (let i = s; i < pts.length; i++) {
        const dx = pts[i].x - meanX;
        const dy = pts[i].y - meanY;
        sxx += dx * dx;
        syy += dy * dy;
        sxy += dx * dy;
      }
      sxx /= count;
      syy /= count;
      sxy /= count;

      // Minor-axis spread from 2x2 covariance accepts C-curves, arches, scoops, S-waves & loops while rejecting straight lines!
      const trace = sxx + syy;
      const det = Math.max(0, sxx * syy - sxy * sxy);
      const disc = Math.sqrt(Math.max(0, trace * trace * 0.25 - det));
      const lambdaMin = Math.max(0, trace * 0.5 - disc);
      const minorWidth = Math.sqrt(lambdaMin) * 2.83;

      const subDiag = Math.hypot(maxX - minX, maxY - minY);

      const pLen = subLen / 185;
      const pDiag = subDiag / 130;
      const pMinor = minorWidth / 34;
      const pTurn = absTurn / 0.85;
      const progress = Math.min(1, Math.min(pLen, pDiag, pMinor, pTurn));

      // Prefer the earliest start index that reaches full progress so the ENTIRE dragged curve shape is preserved!
      if (progress > bestProgress || (progress >= 1 && bestProgress >= 1 && subLen > bestLen)) {
        bestProgress = progress;
        bestStartIdx = s;
        bestDiag = subDiag;
        bestLen = subLen;
      }
    }

    this.curveChargeProgress = this.wideCurveCooldown > 0 ? 0 : bestProgress;

    if (
      isRelease &&
      !this.holdSpecialConsumed &&
      bestProgress >= 1 &&
      bestStartIdx >= 0 &&
      this.wideCurveCooldown <= 0
    ) {
      const arcSlice = pts.slice(bestStartIdx).map((p) => ({ x: p.x, y: p.y }));
      this.holdSpecialConsumed = true;
      this.wideCurveCooldown = 0.45;
      this.heldCurvePoints = [];
      this.curveChargeProgress = 0;
      this.performWideCurveAttack(arcSlice, bestDiag);
      return true;
    }

    return false;
  }

  private smoothCurvePoints(
    pts: Array<{ x: number; y: number }>
  ): Array<{ x: number; y: number }> {
    if (pts.length < 3) return pts;
    let cur = pts;
    for (let pass = 0; pass < 2; pass++) {
      const next: Array<{ x: number; y: number }> = [cur[0]];
      for (let i = 0; i < cur.length - 1; i++) {
        const p0 = cur[i];
        const p1 = cur[i + 1];
        next.push({ x: p0.x * 0.75 + p1.x * 0.25, y: p0.y * 0.75 + p1.y * 0.25 });
        next.push({ x: p0.x * 0.25 + p1.x * 0.75, y: p0.y * 0.25 + p1.y * 0.75 });
      }
      next.push(cur[cur.length - 1]);
      cur = next;
    }
    return cur;
  }

  private performWideCurveAttack(
    rawCurvePts: Array<{ x: number; y: number }>,
    curveSpan: number
  ): void {
    const skin = this.getEquippedSwordSkin();
    const curvePts = this.smoothCurvePoints(rawCurvePts);
    const first = curvePts[0];
    const last = curvePts[curvePts.length - 1];

    let cx = 0;
    let cy = 0;
    for (const p of curvePts) {
      cx += p.x;
      cy += p.y;
    }
    cx /= curvePts.length;
    cy /= curvePts.length;

    const chordDx = last.x - first.x;
    const chordDy = last.y - first.y;
    const sweepAngle =
      Math.hypot(chordDx, chordDy) > 24
        ? Math.atan2(chordDy, chordDx)
        : Math.atan2(last.y - cy, last.x - cx) + Math.PI * 0.5;

    this.triggerCursorSwing(true, true);

    // Clear any initial click/whiff crescent from starting the hold so only your custom-shaped Big Slash shines!
    this.slashArcs = this.slashArcs.filter((a) => a.isGrandCurve || a.isHeavenly);

    // Unleash the Big Slash in the EXACT curved shape of your mouse drag!
    this.slashArcs.push({
      x: cx,
      y: cy,
      angle: sweepAngle,
      length: Math.max(220, curveSpan),
      thickness: 26,
      color: skin.slashColor,
      glow: skin.slashGlow,
      isCrit: true,
      isWeakSpot: false,
      isSpirit: false,
      isHeavenly: false,
      isGrandCurve: true,
      curvePoints: curvePts,
      life: 0,
      maxLife: 0.22,
    });

    // Check if the dragged curve passed through or wrapped around the Boss!
    let minPathDist = Infinity;
    let closestPt = last;
    for (const p of curvePts) {
      const d = Math.hypot(p.x - this.monster.x, p.y - this.monster.y);
      if (d < minPathDist) {
        minPathDist = d;
        closestPt = p;
      }
    }
    const centerDist = Math.hypot(cx - this.monster.x, cy - this.monster.y);
    const monsterBodyR = this.arena.monsterRadius * this.monster.scale;
    const hitsMonster =
      minPathDist <= monsterBodyR * 1.3 + 95 ||
      centerDist <= curveSpan * 0.58 + monsterBodyR;

    if (!hitsMonster) {
      sound.playWideCurveSlash(false);
      this.spawnHitParticles(last.x, last.y, skin.slashColor, 12);
      return;
    }

    this.state.stats.totalSlashes += 1;
    this.comboCount += 2;
    this.comboTimer = 2.6;

    // Check if the wide curve swept across an active Weak Spot!
    let hitWeakSpot = false;
    const ws = this.monster.weakSpot;
    if (ws) {
      const wsX = this.monster.x + ws.offsetX * this.arena.monsterRadius;
      const wsY = this.monster.y + ws.offsetY * this.arena.monsterRadius;
      for (const p of curvePts) {
        if (Math.hypot(p.x - wsX, p.y - wsY) <= ws.radius + 68) {
          hitWeakSpot = true;
          break;
        }
      }
      if (hitWeakSpot) {
        this.monster.weakSpot = null;
        this.state.stats.weakSpotsHit += 1;
        const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
        this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
      }
    }

    const isCrit = hitWeakSpot || Math.random() < Math.min(0.95, this.getCritChance() + 0.15);
    if (isCrit) {
      this.state.stats.totalCrits += 1;
    }

    if (this.feverRemaining <= 0) {
      const gain = hitWeakSpot ? 20 : 12;
      this.feverCharge = Math.min(100, this.feverCharge + gain);
      if (this.feverCharge >= 100) {
        this.feverCharge = 0;
        this.feverRemaining = this.feverMaxDuration;
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        sound.playFeverTrigger();
        this.showBanner('BLADE FEVER', '1.45X DAMAGE + TWIN OVERDRIVE SLASHES', '#d8d2c2', 1.7);
      }
    }

    const feverMult = this.feverRemaining > 0 ? 1.45 : 1.0;
    let dmg = this.getSlashDamage() * 7.5 * this.getComboMultiplier() * feverMult;
    if (isCrit) {
      dmg *= this.getCritMultiplier();
    }
    if (hitWeakSpot) {
      dmg *= this.getWeakSpotMultiplier();
    }
    dmg = Math.max(3, Math.round(dmg));

    const hitX = closestPt.x * 0.4 + this.monster.x * 0.6;
    const hitY = closestPt.y * 0.4 + this.monster.y * 0.6;

    sound.playWideCurveSlash(true);

    if (this.monster.inAir) {
      this.monster.vy = Math.min(this.monster.vy, -210);
    }

    this.monster.wounds.push({
      offsetX: 0,
      offsetY: 0,
      angle: sweepAngle,
      length: 68,
      color: skin.slashColor,
      life: 0,
      maxLife: 0.24,
    });
    if (this.monster.wounds.length > 8) {
      this.monster.wounds.shift();
    }

    this.spawnHitParticles(hitX, hitY, skin.slashColor, 24);
    this.applyDamageToMonster(dmg, hitX, hitY, true, hitWeakSpot, sweepAngle, true, true);
    this.markUiDirty();
  }

  public triggerCursorSwing(isCrit = false, isFinisher = false): void {
    this.swingProgress = 0;
    this.swingDir = -this.swingDir;
    this.swingIsCrit = isCrit;
    this.swingIsFinisher = isFinisher;
  }

  public getComboMultiplier(): number {
    return 1 + Math.min(0.25, this.comboCount * 0.005);
  }

  public isFeverActive(): boolean {
    return this.feverRemaining > 0;
  }

  public performClickSlash(
    arenaX: number,
    arenaY: number,
    customAngle?: number,
    damageScale = 1
  ): void {
    const skin = this.getEquippedSwordSkin();
    const baseAngle =
      customAngle !== undefined
        ? customAngle
        : this.swingDir > 0
          ? -Math.PI * 0.23 + (Math.random() - 0.5) * 0.2
          : -Math.PI * 0.77 + (Math.random() - 0.5) * 0.2;

    // Check if your mouse sword swing connects with the jumping monster's live position!
    const dx = arenaX - this.monster.x;
    const dy = arenaY - this.monster.y;
    const distToMonster = Math.hypot(dx, dy);
    const hitReach = this.arena.monsterRadius * this.monster.scale * 1.28 + 42;

    if (distToMonster > hitReach) {
      // Air Whiff! Swing your little sword and draw a quick fading air-slice crescent
      this.triggerCursorSwing(false, false);
      sound.playWhiff();
      this.slashArcs.push({
        x: arenaX,
        y: arenaY,
        angle: baseAngle,
        length: 112,
        thickness: 7,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: false,
        isWeakSpot: false,
        isSpirit: true,
        isHeavenly: false,
        life: 0,
        maxLife: 0.095,
      });
      return;
    }

    this.state.stats.totalSlashes += 1;

    // 1. Build Slash Combo & Blade Fever Overdrive Gauge!
    this.comboCount += 1;
    this.comboTimer = 2.4;
    const isFinisher = this.comboCount % 5 === 0;

    // 2. Check if the sword tip hit an active Weak Spot reticle on the jumping monster!
    let hitWeakSpot = false;
    const ws = this.monster.weakSpot;
    if (ws) {
      const wsX = this.monster.x + ws.offsetX * this.arena.monsterRadius;
      const wsY = this.monster.y + ws.offsetY * this.arena.monsterRadius;
      const dist = Math.hypot(arenaX - wsX, arenaY - wsY);
      if (dist <= ws.radius + 34) {
        hitWeakSpot = true;
        this.monster.weakSpot = null;
        this.state.stats.weakSpotsHit += 1;
        const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
        this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
      }
    }

    const isCrit = hitWeakSpot || Math.random() < this.getCritChance();
    if (isCrit) {
      this.state.stats.totalCrits += 1;
    }

    // Charge Blade Fever when not already in Fever!
    if (this.feverRemaining <= 0) {
      const gain = hitWeakSpot ? 14 : isFinisher ? 6 : isCrit ? 5 : 2.5;
      this.feverCharge = Math.min(100, this.feverCharge + gain);
      if (this.feverCharge >= 100) {
        this.feverCharge = 0;
        this.feverRemaining = this.feverMaxDuration;
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        sound.playFeverTrigger();
        this.showBanner('BLADE FEVER', '1.45X DAMAGE + TWIN OVERDRIVE SLASHES', '#d8d2c2', 1.7);
      }
    }

    const feverMult = this.feverRemaining > 0 ? 1.45 : 1.0;
    const finisherMult = isFinisher ? 1.85 : 1.0;

    let dmg =
      this.getSlashDamage() * damageScale * this.getComboMultiplier() * feverMult * finisherMult;
    if (isCrit) {
      dmg *= this.getCritMultiplier();
    }
    if (hitWeakSpot) {
      dmg *= this.getWeakSpotMultiplier();
    }
    dmg = Math.max(1, Math.round(dmg));

    this.triggerCursorSwing(isCrit, isFinisher);
    sound.playSlash(isCrit, hitWeakSpot, isFinisher);

    const berserkActive = this.state.skills.berserker_blade.activeRemaining > 0;
    const feverActive = this.feverRemaining > 0;

    const arcLength =
      (isCrit ? 195 : 148) *
      (berserkActive || feverActive ? 1.2 : 1) *
      (hitWeakSpot || isFinisher ? 1.15 : 1);

    this.slashArcs.push({
      x: arenaX,
      y: arenaY,
      angle: baseAngle,
      length: arcLength,
      thickness: isCrit ? 15 : 10,
      color: skin.slashColor,
      glow: skin.slashGlow,
      isCrit,
      isWeakSpot: hitWeakSpot,
      isSpirit: false,
      isHeavenly: false,
      life: 0,
      maxLife: isCrit ? 0.13 : 0.095,
    });

    // Twin X-Cleave on Weak Spot, 5th-Hit Finisher, or Blade Fever (all matching equipped sword color!)
    if (hitWeakSpot || isFinisher || feverActive) {
      this.slashArcs.push({
        x: arenaX,
        y: arenaY,
        angle: baseAngle + (hitWeakSpot || isFinisher ? Math.PI * 0.5 : 0.42),
        length: arcLength * 0.92,
        thickness: 12,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: hitWeakSpot,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.135,
      });
    }

    const maxR = this.arena.monsterRadius * 0.82;
    const hitX = distToMonster > maxR ? this.monster.x + (dx / distToMonster) * maxR : arenaX;
    const hitY = distToMonster > maxR ? this.monster.y + (dy / distToMonster) * maxR : arenaY;

    // Juggle pop on airborne Crits / Finishers, or speed up reactive dodge-hop!
    if (this.monster.inAir && (isFinisher || hitWeakSpot)) {
      this.monster.vy = Math.min(this.monster.vy, -190);
    } else if (!this.monster.inAir && isCrit && this.monster.jumpCooldown > 0.15) {
      this.monster.jumpCooldown = Math.max(0.06, this.monster.jumpCooldown * 0.55);
    }

    // Leave a sizzling glowing cut wound scar right on the jumping Boss!
    this.monster.wounds.push({
      offsetX: (hitX - this.monster.x) / Math.max(1, this.arena.monsterRadius),
      offsetY: (hitY - this.monster.y) / Math.max(1, this.arena.monsterRadius),
      angle: baseAngle,
      length: isCrit ? 52 : 38,
      color: skin.slashColor,
      life: 0,
      maxLife: 0.2,
    });
    if (this.monster.wounds.length > 8) {
      this.monster.wounds.shift();
    }

    this.spawnHitParticles(
      hitX,
      hitY,
      skin.slashColor,
      hitWeakSpot ? 22 : isFinisher ? 16 : isCrit ? 13 : 8
    );

    // Bonus coin showers from Golden Plunder, Weak Spots, or Blade Fever!
    const plunder = this.state.skills.golden_plunder;
    if (plunder && plunder.level > 0 && plunder.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'golden_plunder')!;
      const bonusGold = Math.max(1, Math.ceil(this.monster.goldReward * def.getEffectValue(plunder.level)));
      this.spawnCoins(hitX, hitY, bonusGold, 2);
    } else if (hitWeakSpot) {
      const wsGold = Math.max(1, Math.ceil(this.monster.goldReward * 0.3));
      this.spawnCoins(hitX, hitY, wsGold, 3);
    } else if (feverActive && this.comboCount % 3 === 0) {
      const feverGold = Math.max(1, Math.ceil(this.monster.goldReward * 0.15));
      this.spawnCoins(hitX, hitY, feverGold, 2);
    }

    this.applyDamageToMonster(dmg, hitX, hitY, isCrit, hitWeakSpot, baseAngle, true, isFinisher);
    this.markUiDirty();
  }

  private applyDamageToMonster(
    amount: number,
    _hitX: number,
    _hitY: number,
    isCrit: boolean,
    isWeakSpot: boolean,
    slashAngle: number,
    isManualSlash = false,
    isFinisher = false
  ): void {
    this.monster.hp = Math.max(0, this.monster.hp - amount);
    if (isManualSlash) {
      const flashDuration = isWeakSpot || isFinisher || isCrit ? 0.12 : 0.085;
      this.monster.hitFlash = Math.max(this.monster.hitFlash, flashDuration);
    }
    this.monster.hurtTimer = isManualSlash ? 0.2 : 0;
    const push = isManualSlash
      ? isWeakSpot
        ? 18
        : isFinisher
          ? 14
          : isCrit
            ? 11
            : 6
      : 3;
    this.monster.recoilX = Math.cos(slashAngle) * push * 0.5 + (Math.random() - 0.5) * push;
    this.monster.recoilY = -Math.abs(Math.sin(slashAngle)) * push * 0.4 - (isManualSlash ? 3 : 1);
    this.monster.squash = isManualSlash ? (isWeakSpot ? 0.18 : isCrit ? 0.14 : 0.08) : 0.03;

    if (isManualSlash) {
      if (isWeakSpot) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
      } else if (isFinisher || isCrit) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
      } else {
        this.shakeIntensity = Math.max(this.shakeIntensity, 2.5);
      }
    }

    // Mid-fight Boss Armor Break loot fountains at 75%, 50%, and 25% HP!
    if (this.monster.isBoss && this.monster.hp > 0) {
      const hpRatio = this.monster.hp / Math.max(1, this.monster.maxHp);
      const thresholds = [0.75, 0.5, 0.25];
      while (
        this.monster.armorStagesBroken < thresholds.length &&
        hpRatio <= thresholds[this.monster.armorStagesBroken]
      ) {
        this.monster.armorStagesBroken += 1;
        this.triggerBossArmorBreak(isManualSlash);
      }
    }

    if (this.monster.hp <= 0) {
      this.onMonsterSlain(slashAngle);
    }
  }

  private triggerBossArmorBreak(isManualSlash = false): void {
    const mx = this.monster.x;
    const my = this.monster.y;
    const burstGold = Math.max(2, Math.ceil(this.monster.goldReward * 0.35));
    sound.playArmorBreak();
    if (isManualSlash) {
      this.monster.hitFlash = Math.max(this.monster.hitFlash, 0.14);
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, 12);
    this.spawnDeathExplosion(mx, my, '#ffe44d', this.monster.eyeColor, 18);
    this.spawnCoins(mx, my, burstGold, 7);
  }

  private onMonsterSlain(killingSlashAngle: number): void {
    const slain = this.monster;
    const killX = slain.x;
    const killY = slain.y;
    this.state.stats.monstersSlain += 1;
    if (slain.isBoss) {
      this.state.stats.bossesSlain += 1;
    }

    sound.playMonsterKill(slain.isBoss);
    this.shakeIntensity = Math.max(this.shakeIntensity, slain.isBoss ? 18 : 8);

    // Add split/dissolve ghost animation at exact kill coordinates!
    this.dyingGhosts.push({
      monster: { ...slain, weakSpot: null, wounds: [] },
      x: killX,
      y: killY,
      radius: this.arena.monsterRadius,
      progress: 0,
      slashAngle: killingSlashAngle,
    });

    // Death burst particles
    this.spawnDeathExplosion(
      killX,
      killY,
      slain.primaryColor,
      slain.eyeColor,
      slain.isBoss ? 42 : 22
    );

    // Generous shower of bouncing gold coins & cyan gems!
    const coinCount = slain.isBoss ? 18 : slain.isMimic ? 20 : 8;
    this.spawnCoins(killX, killY, slain.goldReward, coinCount);

    // World Bosses (every 5 stages) also drop instant Boss Relics!
    if (slain.isBoss && this.state.stage % 5 === 0) {
      const relicDrop = Math.max(
        1,
        Math.ceil(
          (1 + Math.floor(this.state.stage / 5)) * (1 + this.getArtifactEffect('relicBonus'))
        )
      );
      this.state.relics += relicDrop;
      this.state.totalRelicsEarned += relicDrop;
    }

    // Advance wave or stage
    const wavesPerStage = this.getWavesPerStage();
    if (slain.isBoss) {
      this.state.stage += 1;
      if (this.state.stage > this.state.highestStage) {
        this.state.highestStage = this.state.stage;
      }
      this.state.waveInStage = 1;
      this.state.farmingMode = false;
      this.checkSwordSkinUnlocks(false);
    } else if (this.state.farmingMode) {
      // Cycle waves 1..wavesPerStage while farming
      this.state.waveInStage = (this.state.waveInStage % wavesPerStage) + 1;
    } else {
      this.state.waveInStage += 1;
    }

    this.spawnEncounter(true);
    this.markUiDirty();
  }

  // =========================================================================
  // COINS & PARTICLES
  // =========================================================================

  private spawnCoins(originX: number, originY: number, totalValue: number, count: number): void {
    const safeCount = Math.max(1, Math.min(16, count));
    const baseEach = Math.floor(totalValue / safeCount);
    let remainder = totalValue - baseEach * safeCount;

    for (let i = 0; i < safeCount; i++) {
      const val = baseEach + (i === 0 ? remainder : 0);
      remainder = 0;
      if (val <= 0) continue;

      if (this.coins.length >= 48) {
        // Auto-bank excess coins if screen is already full of coins
        this.addGold(val);
        continue;
      }

      const spread = (Math.random() - 0.5) * 260;
      this.coins.push({
        x: originX + (Math.random() - 0.5) * 32,
        y: originY + (Math.random() - 0.5) * 24,
        vx: spread,
        vy: -190 - Math.random() * 145,
        groundY: this.arena.groundY + 6 + (Math.random() - 0.5) * 22,
        value: val,
        radius: safeCount >= 10 ? 10 : 9,
        isGem: safeCount >= 12 && i % 4 === 0,
        collected: false,
        collectAnim: 0,
        age: 0,
        bounces: 0,
      });
    }
  }

  public collectCoinsNear(x: number, y: number, radius: number): void {
    for (const c of this.coins) {
      if (c.collected) continue;
      if (Math.hypot(c.x - x, c.y - y) <= radius + c.radius) {
        this.collectCoin(c);
      }
    }
  }

  private collectCoin(c: CoinDrop): void {
    if (c.collected) return;
    c.collected = true;
    this.justCollectedGold = true;
    this.addGold(c.value);
    sound.playCoin();
  }

  public addGold(amount: number): void {
    if (amount <= 0) return;
    this.state.gold += amount;
    this.state.totalGoldEarned += amount;
    this.markUiDirty();
  }

  private spawnHitParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 160) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        gravity: 340,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.25 + Math.random() * 0.22,
        shape: i % 3 === 0 ? 'shard' : 'spark',
        rotation: angle,
        vRot: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnDeathExplosion(
    x: number,
    y: number,
    primaryColor: string,
    accentColor: string,
    count: number
  ): void {
    // Shockwave ring
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: this.arena.monsterRadius * 0.55,
      color: accentColor,
      alpha: 0.9,
      life: 0,
      maxLife: 0.38,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < count; i++) {
      if (this.particles.length > 190) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 310;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        gravity: 420,
        size: 4 + Math.random() * 6,
        color: i % 2 === 0 ? primaryColor : accentColor,
        alpha: 1,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35,
        shape: 'shard',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
      });
    }
  }

  private seedAmbientParticles(): void {
    this.ambientParticles = [];
    for (let i = 0; i < 24; i++) {
      this.ambientParticles.push({
        x: Math.random() * this.arena.width,
        y: Math.random() * this.arena.height,
        vx: (Math.random() - 0.5) * 16,
        vy: -12 - Math.random() * 20,
        gravity: 0,
        size: 1.5 + Math.random() * 2.5,
        color: '#6ee7b7',
        alpha: 0.2 + Math.random() * 0.45,
        life: Math.random() * 5,
        maxLife: 5 + Math.random() * 4,
        shape: 'ember',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  // =========================================================================
  // UPGRADES, SKILLS, ARMORY & PRESTIGE
  // =========================================================================

  public getSwordBulkBuyQuote(mode: BuyMode): { count: number; cost: number } {
    let lvl = this.state.swordLevel;
    if (mode === 'max') {
      let count = 0;
      let total = 0;
      while (count < 1000) {
        const nextCost = getSwordUpgradeCost(lvl + count);
        if (total + nextCost > this.state.gold) break;
        total += nextCost;
        count++;
      }
      if (count === 0) {
        return { count: 1, cost: getSwordUpgradeCost(lvl) };
      }
      return { count, cost: total };
    }

    let cost = 0;
    for (let i = 0; i < mode; i++) {
      cost += getSwordUpgradeCost(lvl + i);
    }
    return { count: mode, cost };
  }

  public upgradeSword(mode: BuyMode): boolean {
    const quote = this.getSwordBulkBuyQuote(mode);
    if (quote.count <= 0 || this.state.gold < quote.cost) return false;

    this.state.gold -= quote.cost;
    this.state.swordLevel += quote.count;
    if (this.state.swordLevel > this.state.highestSwordLevel) {
      this.state.highestSwordLevel = this.state.swordLevel;
    }

    sound.playUpgrade();
    this.checkSwordSkinUnlocks(false);
    this.markUiDirty();
    return true;
  }

  public checkSwordSkinUnlocks(silent: boolean): void {
    let newlyUnlocked: SwordSkinDef | null = null;
    for (const skin of SWORD_SKINS) {
      if (this.state.unlockedSwordIds.includes(skin.id)) continue;
      if (
        this.state.highestSwordLevel >= skin.unlockSwordLevel ||
        this.state.highestStage >= skin.unlockStage
      ) {
        this.state.unlockedSwordIds.push(skin.id);
        this.state.equippedSwordId = skin.id; // Auto-equip freshly forged blade!
        newlyUnlocked = skin;
      }
    }
    if (newlyUnlocked && !silent) {
      this.showBanner(
        'NEW SWORD CURSOR UNLOCKED!',
        `${newlyUnlocked.name} (${newlyUnlocked.bonusLabel})`,
        newlyUnlocked.slashColor,
        2.5
      );
    }
  }

  public equipSwordSkin(skinId: string): boolean {
    if (!this.state.unlockedSwordIds.includes(skinId)) return false;
    this.state.equippedSwordId = skinId;
    sound.playUpgrade();
    this.markUiDirty();
    return true;
  }

  public getSkillUpgradeCost(def: ActiveSkillDef): number {
    const cur = this.state.skills[def.id]?.level ?? 0;
    return Math.floor(def.baseCost * Math.pow(def.costMult, cur));
  }

  public buyOrUpgradeSkill(skillId: SkillId): boolean {
    const def = ACTIVE_SKILLS.find((s) => s.id === skillId);
    if (!def) return false;
    if (this.state.swordLevel < def.unlockSwordLevel) return false;

    const cost = this.getSkillUpgradeCost(def);
    if (this.state.gold < cost) return false;

    const wasLocked = this.state.skills[skillId].level === 0;
    this.state.gold -= cost;
    this.state.skills[skillId].level += 1;
    sound.playUpgrade();

    // Autofire immediately upon unlocking!
    if (wasLocked) {
      this.activateSkill(skillId, true);
    }
    this.markUiDirty();
    return true;
  }

  public activateSkill(skillId: SkillId, isAuto = false): boolean {
    const def = ACTIVE_SKILLS.find((s) => s.id === skillId);
    if (!def) return false;
    const st = this.state.skills[skillId];
    if (!st || st.level <= 0) return false;
    if (st.cooldownRemaining > 0 || st.activeRemaining > 0) return false;

    const cd = this.getSkillCooldownSeconds(def);

    if (skillId === 'heavenly_cleave') {
      // Instant colossal overhead sky-blade strike tracking the Boss's live position!
      st.cooldownRemaining = cd;
      const skin = this.getEquippedSwordSkin();
      const mx = this.monster.x;
      const my = this.monster.y;
      const dmg = Math.round(this.getSlashDamage() * def.getEffectValue(st.level));
      sound.playHeavenlyCleave();
      this.shakeIntensity = Math.max(this.shakeIntensity, 16);

      this.slashArcs.push({
        x: mx,
        y: my,
        angle: -Math.PI * 0.5,
        length: this.arena.monsterRadius * 2.2,
        thickness: 22,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: true,
        life: 0,
        maxLife: 0.2,
      });
      this.spawnHitParticles(mx, my, skin.slashColor, 28);
      this.applyDamageToMonster(dmg, mx, my - 18, true, false, -Math.PI * 0.5, false);
      this.markUiDirty();
      return true;
    }

    st.activeRemaining = def.duration;
    st.cooldownRemaining = cd;
    if (!isAuto) {
      sound.playUpgrade();
    }

    if (skillId === 'weakpoint_radar' && !this.monster.weakSpot) {
      this.spawnWeakSpot();
    }
    this.markUiDirty();
    return true;
  }

  public getSpiritBulkBuyQuote(
    spirit: SpiritBladeDef,
    mode: BuyMode
  ): { count: number; cost: number } {
    const cur = this.state.spiritLevels[spirit.id] ?? 0;
    if (mode === 'max') {
      let count = 0;
      let total = 0;
      while (count < 1000) {
        const c = getSpiritUpgradeCost(spirit, cur + count);
        if (total + c > this.state.gold) break;
        total += c;
        count++;
      }
      if (count === 0) {
        return { count: 1, cost: getSpiritUpgradeCost(spirit, cur) };
      }
      return { count, cost: total };
    }

    let cost = 0;
    for (let i = 0; i < mode; i++) {
      cost += getSpiritUpgradeCost(spirit, cur + i);
    }
    return { count: mode, cost };
  }

  public upgradeSpirit(spiritId: string, mode: BuyMode): boolean {
    const spirit = SPIRIT_BLADES.find((s) => s.id === spiritId);
    if (!spirit) return false;
    const quote = this.getSpiritBulkBuyQuote(spirit, mode);
    if (quote.count <= 0 || this.state.gold < quote.cost) return false;

    this.state.gold -= quote.cost;
    this.state.spiritLevels[spirit.id] = (this.state.spiritLevels[spirit.id] ?? 0) + quote.count;
    sound.playUpgrade();
    this.markUiDirty();
    return true;
  }

  public buySpiritPerk(spiritId: string, perkIndex: number): boolean {
    const spirit = SPIRIT_BLADES.find((s) => s.id === spiritId);
    if (!spirit) return false;
    const perk = spirit.perks[perkIndex];
    if (!perk) return false;

    const curLvl = this.state.spiritLevels[spirit.id] ?? 0;
    if (curLvl < perk.unlockLevel) return false;

    const unlocked = this.state.unlockedPerks[spirit.id] ?? [];
    if (unlocked.includes(perkIndex)) return false;

    const cost = getSpiritPerkCost(spirit, perk);
    if (this.state.gold < cost) return false;

    this.state.gold -= cost;
    this.state.unlockedPerks[spirit.id] = [...unlocked, perkIndex];
    sound.playUpgrade();
    this.markUiDirty();
    return true;
  }

  // =========================================================================
  // PRESTIGE (HUNT ASCENSION) & ARTIFACTS
  // =========================================================================

  public canPrestige(): boolean {
    return this.state.swordLevel >= 80 || this.state.stage >= 10;
  }

  public getPendingPrestigeRelics(): number {
    if (!this.canPrestige()) return 0;

    const stageRelics =
      this.state.stage >= 10
        ? Math.pow(Math.max(1, this.state.stage - 7), 1.55)
        : Math.max(1, Math.floor(this.state.stage / 3));

    let totalSpiritLevels = 0;
    for (const k of Object.keys(this.state.spiritLevels)) {
      totalSpiritLevels += this.state.spiritLevels[k] ?? 0;
    }
    const levelRelics = Math.floor((this.state.swordLevel + totalSpiritLevels) / 140);
    const mult = 1 + this.getArtifactEffect('relicBonus');

    return Math.max(1, Math.floor((stageRelics + levelRelics) * mult));
  }

  public prestige(): number {
    if (!this.canPrestige()) return 0;
    const earned = this.getPendingPrestigeRelics();

    this.state.relics += earned;
    this.state.totalRelicsEarned += earned;
    this.state.prestiges += 1;

    // Reset run progress (preserve Relics, Artifacts, Unlocked Sword Skins, Stats!)
    this.state.gold = 0;
    this.state.stage = 1;
    this.state.waveInStage = 1;
    this.state.farmingMode = false;
    this.state.swordLevel = 1;
    this.state.spiritLevels = {};
    this.state.unlockedPerks = {};
    for (const sk of ACTIVE_SKILLS) {
      this.state.skills[sk.id] = {
        level: 0,
        activeRemaining: 0,
        cooldownRemaining: 0,
      };
    }

    this.coins = [];
    this.slashArcs = [];
    this.dyingGhosts = [];
    sound.playPrestige();
    this.spawnEncounter(false);
    this.showBanner(
      'HUNT ASCENSION COMPLETE!',
      `+${formatNumber(earned)} Boss Relics Forged`,
      '#c084fc',
      2.8
    );
    this.saveState();
    this.markUiDirty();
    return earned;
  }

  public getOwnedArtifactCount(): number {
    return ARTIFACTS.filter((a) => (this.state.artifacts[a.id] ?? 0) > 0).length;
  }

  public getUnownedArtifacts(): ArtifactDef[] {
    return ARTIFACTS.filter((a) => (this.state.artifacts[a.id] ?? 0) <= 0);
  }

  public getNextArtifactSummonCost(): number {
    const owned = this.getOwnedArtifactCount();
    return Math.max(1, Math.ceil(Math.pow(owned + 1, 2.05)));
  }

  public summonArtifact(): ArtifactDef | null {
    const unowned = this.getUnownedArtifacts();
    if (unowned.length === 0) return null;

    const cost = this.getNextArtifactSummonCost();
    if (this.state.relics < cost) return null;

    this.state.relics -= cost;
    const chosen = unowned[Math.floor(Math.random() * unowned.length)];
    this.state.artifacts[chosen.id] = 1;
    sound.playPrestige();
    this.showBanner('ANCIENT ARTIFACT DISCOVERED!', chosen.name, chosen.color, 2.4);
    this.saveState();
    this.markUiDirty();
    return chosen;
  }

  public upgradeArtifact(artifactId: string): boolean {
    const def = ARTIFACTS.find((a) => a.id === artifactId);
    if (!def) return false;
    const cur = this.state.artifacts[def.id] ?? 0;
    if (cur <= 0) return false;
    if (def.maxLevel > 0 && cur >= def.maxLevel) return false;

    const cost = def.costFormula(cur + 1);
    if (this.state.relics < cost) return false;

    this.state.relics -= cost;
    this.state.artifacts[def.id] = cur + 1;
    sound.playUpgrade();
    this.markUiDirty();
    return true;
  }

  // =========================================================================
  // MAIN FRAME TICK
  // =========================================================================

  private updateMonsterJumpPhysics(dt: number): void {
    const m = this.monster;
    if (!m || m.hp <= 0) return;

    // Stunned enemies are completely frozen in place and cannot jump or move!
    if (m.stunTimer > 0) {
      m.vx = 0;
      m.vy = 0;
      m.crouchTimer = 0;
      return;
    }

    const r = this.arena.monsterRadius * m.scale;
    const restY = this.arena.groundY - r * 0.75;
    const minX = Math.max(76, r * 0.92);
    const maxX = Math.max(minX + 40, this.arena.width - Math.max(76, r * 0.92));
    const ceilingY = Math.max(150, this.arena.height * 0.25 + r * 0.35);

    const lowHpEnrage = m.isBoss && m.hp < m.maxHp * 0.5 ? 1.35 : 1.0;

    if (m.inAir) {
      const gravity =
        m.archetype === 'wyvern' || m.archetype === 'seraph' || m.archetype === 'lich'
          ? 860
          : 1180;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += gravity * dt;

      // Flying / levitating archetypes perform a playful mid-air double-flap hop!
      if (
        !m.usedMidAirHop &&
        m.vy > 40 &&
        (m.archetype === 'wyvern' || m.archetype === 'seraph' || m.archetype === 'lich') &&
        Math.random() < 0.45
      ) {
        m.usedMidAirHop = true;
        m.vy = -310 - Math.random() * 90;
        m.vx = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 140);
        m.squash = -0.14;
      }

      // Bounce cleanly off left/right arena boundaries!
      if (m.x <= minX) {
        m.x = minX;
        m.vx = Math.abs(m.vx) * 0.88;
      } else if (m.x >= maxX) {
        m.x = maxX;
        m.vx = -Math.abs(m.vx) * 0.88;
      }

      // Respect arena ceiling below the top Boss HP HUD!
      if (m.y < ceilingY) {
        m.y = ceilingY;
        if (m.vy < 0) m.vy *= -0.25;
      }

      // Touchdown on the arena floor!
      if (m.y >= restY) {
        const impactSpeed = m.vy;
        m.y = restY;
        m.vy = 0;
        m.vx = 0;
        m.inAir = false;
        m.usedMidAirHop = false;
        m.squash = Math.min(0.22, Math.max(0.1, impactSpeed / 2600));

        // Kick up pixel landing dust puffs!
        const heavy =
          m.archetype === 'golem' || m.archetype === 'frostgiant' || m.archetype === 'colossus';
        if (heavy && impactSpeed > 320) {
          this.shakeIntensity = Math.max(this.shakeIntensity, m.isBoss ? 5 : 2.8);
        }
        const footY = this.arena.groundY + 2;
        for (let i = 0; i < (heavy ? 8 : 5); i++) {
          if (this.particles.length > 175) break;
          const dir = i % 2 === 0 ? -1 : 1;
          this.particles.push({
            x: m.x + dir * (10 + Math.random() * r * 0.45),
            y: footY,
            vx: dir * (55 + Math.random() * 115),
            vy: -30 - Math.random() * 65,
            gravity: 260,
            size: heavy ? 4 : 3,
            color: '#94a3b8',
            alpha: 0.9,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.14,
            shape: 'spark',
            rotation: 0,
            vRot: 0,
          });
        }

        // Next jump pause (short & lively!)
        const basePause =
          m.archetype === 'arachne' || m.archetype === 'mimic'
            ? 0.14 + Math.random() * 0.24
            : heavy
              ? 0.34 + Math.random() * 0.35
              : 0.2 + Math.random() * 0.3;
        m.jumpCooldown = basePause / lowHpEnrage;
      }
      return;
    }

    // Keep grounded monster clamped if window resized
    m.y = restY;
    m.x = Math.max(minX, Math.min(maxX, m.x));

    if (m.crouchTimer > 0) {
      m.crouchTimer -= dt;
      m.squash = 0.18;
      if (m.crouchTimer <= 0) {
        // Launch jump toward open side of the arena (with playful unpredictability!)
        m.inAir = true;
        m.crouchTimer = 0;
        m.squash = -0.16;

        const centerBias = (this.arena.width * 0.5 - m.x) / Math.max(1, this.arena.width * 0.5);
        const dir =
          Math.random() < 0.5 + centerBias * 0.38 ? 1 : -1;

        const speedScale =
          m.archetype === 'arachne' || m.archetype === 'mimic' ? 1.22 : 1.0;
        m.vx = dir * (165 + Math.random() * 210) * speedScale * lowHpEnrage;
        m.vy = -(430 + Math.random() * 210) * (m.isBoss ? 1.06 : 1.0);
      }
      return;
    }

    m.jumpCooldown -= dt;
    if (m.jumpCooldown <= 0) {
      m.crouchTimer = 0.11;
    }
  }

  private spawnWeakSpot(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.22 + Math.random() * 0.42;
    const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
    this.monster.weakSpot = {
      offsetX: Math.cos(angle) * dist,
      offsetY: Math.sin(angle) * dist * 0.85,
      radius: radarActive ? 26 : 22,
      life: 0,
      maxLife: radarActive ? 4.5 : 3.4,
      pulse: 0,
    };
  }

  public update(dt: number): void {
    const rawDt = Math.min(0.1, Math.max(0, dt));

    // Cursor swing, spinning sword cyclone & trail
    this.wideCurveCooldown = Math.max(0, this.wideCurveCooldown - rawDt);
    if (this.swordSpinActive) {
      this.swordSpinAngle += rawDt * 34 * this.swordSpinDir;
      this.spinArmDelay = Math.max(0, this.spinArmDelay - rawDt);
      if (this.spinArmDelay <= 0 && this.monster && this.monster.hp > 0) {
        const hitReach = this.arena.monsterRadius * this.monster.scale * 1.28 + 44;
        if (Math.hypot(this.cursorX - this.monster.x, this.cursorY - this.monster.y) <= hitReach) {
          this.performSpinningSwordStrike(this.cursorX, this.cursorY);
        }
      }
    }
    if (this.swingProgress < 1) {
      const swingDuration = this.swingIsFinisher ? 0.15 : 0.1;
      this.swingProgress = Math.min(1, this.swingProgress + rawDt / swingDuration);
    }
    for (let i = this.cursorTrail.length - 1; i >= 0; i--) {
      this.cursorTrail[i].age += rawDt;
      if (this.cursorTrail[i].age > 0.1) {
        this.cursorTrail.splice(i, 1);
      }
    }
    if (!this.isBladeHeld && this.curveChargeProgress > 0) {
      this.curveChargeProgress = 0;
    }

    // Combo & Blade Fever timers
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - rawDt);
      if (this.comboTimer === 0 && this.comboCount > 0) {
        this.comboCount = 0;
        this.markUiDirty();
      }
    }
    if (this.feverRemaining > 0) {
      this.feverRemaining = Math.max(0, this.feverRemaining - rawDt);
      if (this.feverRemaining === 0) {
        this.markUiDirty();
      }
    } else if (this.feverCharge > 0 && this.comboCount === 0) {
      this.feverCharge = Math.max(0, this.feverCharge - rawDt * 8);
    }

    const clampedDt = rawDt;

    // 2. Auto-firing Blade Skills & cooldown timers!
    let skillChanged = false;
    for (const sk of ACTIVE_SKILLS) {
      const st = this.state.skills[sk.id];
      if (!st) continue;
      if (st.activeRemaining > 0) {
        st.activeRemaining = Math.max(0, st.activeRemaining - clampedDt);
        if (st.activeRemaining === 0) skillChanged = true;
      }
      if (st.cooldownRemaining > 0) {
        const beforeCeil = Math.ceil(st.cooldownRemaining);
        st.cooldownRemaining = Math.max(0, st.cooldownRemaining - clampedDt);
        if (Math.ceil(st.cooldownRemaining) !== beforeCeil) {
          skillChanged = true;
        }
      }
      // Autofire immediately whenever off cooldown!
      if (
        st.level > 0 &&
        st.cooldownRemaining <= 0 &&
        st.activeRemaining <= 0 &&
        this.monster &&
        this.monster.hp > 0
      ) {
        this.activateSkill(sk.id, true);
        skillChanged = true;
      }
    }
    if (skillChanged) {
      this.markUiDirty();
    }

    // 3. Phantom Flurry active skill auto-slashes!
    const equippedSkin = this.getEquippedSwordSkin();
    const flurry = this.state.skills.phantom_flurry;
    if (flurry && flurry.level > 0 && flurry.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'phantom_flurry')!;
      const slashesPerSec = def.getEffectValue(flurry.level);
      this.phantomSlashAccum += clampedDt * slashesPerSec;
      while (this.phantomSlashAccum >= 1) {
        this.phantomSlashAccum -= 1;
        const ox = this.monster.x + (Math.random() - 0.5) * this.arena.monsterRadius * 1.1;
        const oy = this.monster.y + (Math.random() - 0.5) * this.arena.monsterRadius * 1.1;
        const ang = Math.random() * Math.PI * 2;
        const dmg = Math.max(1, Math.round(this.getSlashDamage() * 0.65));
        this.slashArcs.push({
          x: ox,
          y: oy,
          angle: ang,
          length: 120,
          thickness: 7,
          color: equippedSkin.slashColor,
          glow: equippedSkin.slashGlow,
          isCrit: false,
          isWeakSpot: false,
          isSpirit: true,
          isHeavenly: false,
          life: 0,
          maxLife: 0.1,
        });
        this.applyDamageToMonster(dmg, ox, oy, false, false, ang, false);
      }
    }

    // 4. Autonomous Spirit Blades DPS (no little characters — pure spectral slashes on the Boss!)
    const totalDps = this.getTotalSpiritDps();
    if (totalDps > 0 && this.monster.hp > 0) {
      // Apply smooth continuous damage + periodic ghostly spirit slash visuals
      const frameDmg = totalDps * clampedDt;
      this.dpsSlashAccum += clampedDt;
      if (this.dpsSlashAccum >= 0.28) {
        const tickTime = this.dpsSlashAccum;
        this.dpsSlashAccum = 0;
        const tickDmg = Math.max(1, Math.round(totalDps * tickTime));
        const ox = this.monster.x + (Math.random() - 0.5) * this.arena.monsterRadius * 1.05;
        const oy = this.monster.y + (Math.random() - 0.5) * this.arena.monsterRadius * 0.95;
        const ang = (Math.random() - 0.5) * Math.PI;

        if (this.state.showSpiritSlashes && this.slashArcs.length < 22) {
          this.slashArcs.push({
            x: ox,
            y: oy,
            angle: ang,
            length: 92,
            thickness: 5,
            color: equippedSkin.slashColor,
            glow: equippedSkin.slashGlow,
            isCrit: false,
            isWeakSpot: false,
            isSpirit: true,
            isHeavenly: false,
            life: 0,
            maxLife: 0.1,
          });
        }
        this.applyDamageToMonster(tickDmg, ox, oy, false, false, ang, false);
      } else {
        // Keep HP bar buttery-smooth between 0.28s ticks when it wouldn't kill yet
        if (this.monster.hp > frameDmg * 1.5) {
          // Visual smoothing handled by 0.28s ticks to keep exact integer DPS match
        }
      }
    }

    // 5. Boss Fight countdown timer
    if (this.monster.isBoss && this.bossTimer > 0) {
      this.bossTimer = Math.max(0, this.bossTimer - clampedDt);
      if (this.bossTimer <= 0 && this.monster.hp > 0) {
        // Boss escaped -> enter Farming Mode (Tap Titans style!)
        this.state.farmingMode = true;
        this.state.waveInStage = this.getWavesPerStage();
        this.showBanner(
          'BOSS ESCAPED!',
          'Farm Gold & Click "FIGHT BOSS" When Ready',
          '#f97316',
          2.4
        );
        this.spawnEncounter(false);
        this.markUiDirty();
      }
    }

    // 6. Monster dynamic jumping physics, stun, recoil, hit flash, wounds & Weak Spot lifecycle!
    this.monster.stunTimer = Math.max(0, this.monster.stunTimer - clampedDt);
    this.updateMonsterJumpPhysics(clampedDt);
    this.monster.spawnAnim = Math.min(1, this.monster.spawnAnim + clampedDt * 5.5);
    this.monster.hitFlash = Math.max(0, this.monster.hitFlash - clampedDt);
    this.monster.hurtTimer = Math.max(0, this.monster.hurtTimer - clampedDt);
    this.monster.recoilX *= Math.pow(0.001, clampedDt);
    this.monster.recoilY *= Math.pow(0.001, clampedDt);
    if (this.monster.crouchTimer <= 0) {
      this.monster.squash *= Math.pow(0.002, clampedDt);
    }

    for (let i = this.monster.wounds.length - 1; i >= 0; i--) {
      this.monster.wounds[i].life += clampedDt;
      if (this.monster.wounds[i].life >= this.monster.wounds[i].maxLife) {
        this.monster.wounds.splice(i, 1);
      }
    }

    if (this.monster.weakSpot) {
      this.monster.weakSpot.life += clampedDt;
      this.monster.weakSpot.pulse += clampedDt * 8;
      if (this.monster.weakSpot.life >= this.monster.weakSpot.maxLife) {
        this.monster.weakSpot = null;
        this.weakSpotCooldown = 2.0 + Math.random() * 1.6;
      }
    } else {
      const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
      this.weakSpotCooldown -= clampedDt * (radarActive ? 3.5 : 1);
      if (this.weakSpotCooldown <= 0) {
        this.spawnWeakSpot();
      }
    }

    // 7. Dying monster split ghosts
    for (let i = this.dyingGhosts.length - 1; i >= 0; i--) {
      this.dyingGhosts[i].progress += clampedDt * 2.8;
      if (this.dyingGhosts[i].progress >= 1) {
        this.dyingGhosts.splice(i, 1);
      }
    }

    // 8. Slash arcs
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life += clampedDt;
      if (this.slashArcs[i].life >= this.slashArcs[i].maxLife) {
        this.slashArcs.splice(i, 1);
      }
    }

    // 10. Coin physics & magnet collection
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.age += clampedDt;

      if (!c.collected) {
        c.x += c.vx * clampedDt;
        c.y += c.vy * clampedDt;
        c.vy += 690 * clampedDt;

        if (c.y >= c.groundY) {
          c.y = c.groundY;
          if (c.bounces < 2 && Math.abs(c.vy) > 65) {
            c.vy = -c.vy * 0.44;
            c.vx *= 0.62;
            c.bounces += 1;
          } else {
            c.vy = 0;
            c.vx *= 0.85;
          }
        }
        // Keep inside arena bounds
        if (c.x < 24) {
          c.x = 24;
          c.vx = Math.abs(c.vx) * 0.6;
        } else if (c.x > this.arena.width - 24) {
          c.x = this.arena.width - 24;
          c.vx = -Math.abs(c.vx) * 0.6;
        }

        // Magnetic pull toward your pixel sword cursor when sweeping nearby!
        if (this.cursorVisible && c.age > 0.12) {
          const mdx = this.cursorX - c.x;
          const mdy = this.cursorY - c.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 145 && mdist > 1) {
            const pull = (1 - mdist / 145) * 1450;
            c.vx += (mdx / mdist) * pull * clampedDt;
            c.vy += (mdy / mdist) * pull * clampedDt;
            if (mdist < 48) {
              this.collectCoin(c);
              continue;
            }
          }
        }

        // Auto-collect after 1.1s on ground!
        if (c.age >= 1.1) {
          this.collectCoin(c);
        }
      } else {
        const targetX = this.cursorVisible && this.cursorX < this.arena.width ? this.cursorX : this.arena.width + 60;
        const targetY = this.cursorVisible && this.cursorX < this.arena.width ? this.cursorY : 120;
        c.collectAnim += clampedDt * 4.5;
        c.x += (targetX - c.x) * Math.min(1, clampedDt * 16);
        c.y += (targetY - c.y) * Math.min(1, clampedDt * 16);
        if (c.collectAnim >= 1 || Math.hypot(c.x - targetX, c.y - targetY) < 22) {
          this.coins.splice(i, 1);
        }
      }
    }

    // 11. Combat & ambient particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.shape === 'ring') {
        p.size += clampedDt * 420;
      } else {
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += p.gravity * clampedDt;
        p.rotation += p.vRot * clampedDt;
      }
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    const biome = getBiomeForStage(this.state.stage);
    for (const ap of this.ambientParticles) {
      ap.life += clampedDt;
      ap.x += ap.vx * clampedDt;
      ap.y += ap.vy * clampedDt;
      ap.color = biome.particleColor;
      if (ap.life >= ap.maxLife || ap.y < -10) {
        ap.life = 0;
        ap.x = Math.random() * this.arena.width;
        ap.y = this.arena.height + 10;
      }
    }

    // 12. Banner & screen shake decay
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - clampedDt);
    }
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 36);
    }

    // 13. Periodic autosave every 6 seconds
    this.autoSaveAccum += clampedDt;
    if (this.autoSaveAccum >= 6) {
      this.autoSaveAccum = 0;
      this.saveState();
    }
  }
}
