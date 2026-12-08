import { sound } from './audio';
import {
  ACTIVE_SKILLS,
  ARTIFACTS,
  BESTIARY_SPECIES,
  BLADE_RUNES,
  HUNTER_MILESTONES,
  SPIRIT_BLADES,
  SWORD_SKINS,
  getBaseSwordSlashDamage,
  getBiomeForStage,
  getBossHpMultiplier,
  getMonsterBaseGold,
  getMonsterBaseHp,
  getRuneUpgradeCost,
  getSpiritPerkCost,
  getSpiritUpgradeCost,
  getSwordUpgradeCost,
  pickMonsterIdentity,
} from './data';
import { formatNumber } from './format';
import {
  ActiveSkillDef,
  ArenaBoonId,
  ArtifactDef,
  ArtifactEffectType,
  BlackExplosionState,
  BladeRuneDef,
  BladeRuneId,
  BossOrb,
  BuyMode,
  CoinDrop,
  CursorTrailPoint,
  DarkFountainState,
  DyingMonsterGhost,
  GroundCrackState,
  LightningBolt,
  MilestoneDef,
  MonsterInstance,
  Particle,
  QueuedEchoSlash,
  RoaringKnightClone,
  RoaringKnightIntroState,
  SaveData,
  SkillId,
  SkillRuntimeState,
  SkyCacheMeteor,
  SlashArc,
  SpiritBladeDef,
  StardustGuardianState,
  SwordSkinDef,
  ZenithBoomerangWave,
} from './types';

// Exact component-sword color pairs from /Terraria/src/entities/projectiles.ts (zenith_arc)!
const ZENITH_ARC_COLORS: ReadonlyArray<readonly [string, string]> = [
  ['#34e864', '#b8ffd0'], // Terra Blade
  ['#ff73d0', '#73fff8'], // Meowmere
  ['#ff771c', '#ffee55'], // Solar / Star Wrath
  ['#9138eb', '#e08cff'], // Night's Edge
  ['#ffd747', '#75e6ff'], // Excalibur
  ['#3be8d1', '#ffffff'], // Influx Waver
];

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

  // Current encounter (2-6 small bosses on normal waves, 1 big boss on stage final boss!)
  public monsters: MonsterInstance[] = [];
  private fallbackMonster!: MonsterInstance;
  public get monster(): MonsterInstance {
    return this.monsters[0] ?? this.fallbackMonster;
  }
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
  public bossOrbs: BossOrb[] = [];
  public zenithWaves: ZenithBoomerangWave[] = [];
  public stardustGuardian: StardustGuardianState = {
    active: false,
    x: 380,
    y: 260,
    facingDir: 1,
    mode: 'guard',
    punchCooldown: 0,
    punchCount: 0,
    spawnAlpha: 0,
    afterimages: [],
    fists: [],
  };
  public skyMeteors: SkyCacheMeteor[] = [];
  public lightningBolts: LightningBolt[] = [];
  public groundCrack: GroundCrackState | null = null;
  public darkFountain: DarkFountainState = {
    active: false,
    x: 450,
    y: 385,
    openTimer: 0,
    age: 0,
  };
  public roaringKnightClones: RoaringKnightClone[] = [];
  public blackExplosion: BlackExplosionState = {
    active: false,
    x: 450,
    y: 250,
    age: 0,
    duration: 0.95,
  };
  public roaringKnightIntro: RoaringKnightIntroState = {
    active: false,
    x: 450,
    y: 235,
    originX: 450,
    originY: 250,
    age: 0,
    duration: 5.0,
    cueStep: 0,
    slashLines: [],
  };
  public static readonly ROARING_KNIGHT_INTRO_SEC = 5.0;
  public static readonly ROARING_KNIGHT_EXPLOSION_SEC = 4.25;
  private knightCloneAccum = 0;
  private knightVolleyParity = 0;
  private echoQueue: QueuedEchoSlash[] = [];
  public activeBoons: Record<ArenaBoonId, number> = {
    gold_frenzy: 0,
    shadow_clone: 0,
    overcharge: 0,
  };

  // Screen shake
  public shakeIntensity = 0;

  // Slash Combo state
  public comboCount = 0;
  public comboTimer = 0;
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
  private zenithSpinArmedThisHold = false;

  // Timers & accumulators
  private dpsSlashAccum = 0;
  private phantomSlashAccum = 0;
  private burnTickAccum = 0;
  private bossOrbCooldown = 2.6;
  private skyMeteorCooldown = 12;
  private weakSpotCooldown = 2.4;
  private autoSaveAccum = 0;
  private uiDirty = true;

  // Offline earnings notification
  public offlineReport: { seconds: number; gold: number } | null = null;
  public devGodMode = false;

  constructor() {
    this.state = this.loadState();
    sound.setMuted(this.state.muted);
    sound.setBgmVolume(this.state.bgmVolume ?? 0.5);
    sound.setVolume(this.state.sfxVolume ?? 0.8);
    this.checkSwordSkinUnlocks(true);
    this.checkMilestones(true);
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
      runeLevels: {
        chain_lightning: 0,
        cinderburn: 0,
        frostshatter: 0,
        echo_slash: 0,
      },
      artifacts: {},
      unlockedMilestones: [],
      bestiaryKills: {},
      stats: {
        totalSlashes: 0,
        totalCrits: 0,
        weakSpotsHit: 0,
        monstersSlain: 0,
        bossesSlain: 0,
        orbsParried: 0,
        meteorsSliced: 0,
        bestCombo: 0,
      },
      muted: false,
      bgmVolume: 0.5,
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
        runeLevels: {
          ...defaults.runeLevels,
          ...(parsed.runeLevels ?? {}),
        },
        spiritLevels: { ...(parsed.spiritLevels ?? {}) },
        unlockedPerks: { ...(parsed.unlockedPerks ?? {}) },
        artifacts: { ...(parsed.artifacts ?? {}) },
        unlockedMilestones: Array.isArray(parsed.unlockedMilestones)
          ? parsed.unlockedMilestones
          : [],
        bestiaryKills: { ...(parsed.bestiaryKills ?? {}) },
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
    sound.stopDarkFountainOpenAudio();
    sound.stopRoaringKnightMusic();
    localStorage.removeItem(SAVE_KEY);
    this.state = this.createDefaultState();
    sound.setMuted(false);
    sound.setBgmVolume(this.state.bgmVolume);
    sound.setVolume(this.state.sfxVolume);
    this.coins = [];
    this.slashArcs = [];
    this.particles = [];
    this.dyingGhosts = [];
    this.bossOrbs = [];
    this.zenithWaves = [];
    this.skyMeteors = [];
    this.lightningBolts = [];
    this.echoQueue = [];
    this.groundCrack = null;
    this.darkFountain = { active: false, x: 450, y: 385, openTimer: 0, age: 0 };
    this.roaringKnightClones = [];
    this.blackExplosion = { active: false, x: 450, y: 250, age: 0, duration: 0.95 };
    this.roaringKnightIntro = {
      active: false,
      x: 450,
      y: 235,
      originX: 450,
      originY: 250,
      age: 0,
      duration: GameEngine.ROARING_KNIGHT_INTRO_SEC,
      cueStep: 0,
      slashLines: [],
    };
    this.activeBoons = { gold_frenzy: 0, shadow_clone: 0, overcharge: 0 };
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

  private getSkinPassiveSum(
    type: Exclude<SwordSkinDef['bonusType'], 'allSwords'>
  ): number {
    let otherSwordsTotalForType = 0;
    let unlockedSum = 0;
    let hasZenith = false;

    for (const skin of SWORD_SKINS) {
      if (skin.bonusType === 'allSwords') {
        if (this.state.unlockedSwordIds.includes(skin.id)) {
          hasZenith = true;
        }
        continue;
      }
      if (skin.bonusType === type) {
        otherSwordsTotalForType += skin.bonusValue;
        if (this.state.unlockedSwordIds.includes(skin.id)) {
          unlockedSum += skin.bonusValue;
        }
      }
    }

    return unlockedSum + (hasZenith ? otherSwordsTotalForType : 0);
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

  public getMilestoneBonusSum(type: MilestoneDef['bonusType']): number {
    let sum = 0;
    for (const ms of HUNTER_MILESTONES) {
      if (ms.bonusType === type && this.state.unlockedMilestones.includes(ms.id)) {
        sum += ms.bonusValue;
      }
    }
    return sum;
  }

  public getSpeciesMasteryTier(kills: number): { tier: number; label: string; bonus: number } {
    if (kills >= 200) return { tier: 3, label: 'GRANDMASTER (+15% ALL DMG)', bonus: 0.15 };
    if (kills >= 50) return { tier: 2, label: 'SLAYER (+10% ALL DMG)', bonus: 0.1 };
    if (kills >= 10) return { tier: 1, label: 'TRACKER (+5% ALL DMG)', bonus: 0.05 };
    if (kills >= 1) return { tier: 0, label: 'SIGHTED', bonus: 0 };
    return { tier: 0, label: 'UNDISCOVERED', bonus: 0 };
  }

  public getBestiaryAllDamageBonus(): number {
    let sum = 0;
    for (const sp of BESTIARY_SPECIES) {
      const kills = this.state.bestiaryKills[sp.archetype] ?? 0;
      sum += this.getSpeciesMasteryTier(kills).bonus;
    }
    return sum;
  }

  public checkMilestones(silent: boolean): void {
    let newlyUnlocked: MilestoneDef | null = null;
    for (const ms of HUNTER_MILESTONES) {
      if (this.state.unlockedMilestones.includes(ms.id)) continue;
      const prog = ms.getProgress(this.state);
      if (prog.cur >= prog.target) {
        this.state.unlockedMilestones.push(ms.id);
        this.state.relics += ms.relicReward;
        this.state.totalRelicsEarned += ms.relicReward;
        newlyUnlocked = ms;
      }
    }
    if (newlyUnlocked && !silent) {
      sound.playPrestige();
      this.showBanner(
        'HUNTER MILESTONE UNLOCKED',
        `${newlyUnlocked.name}: ${newlyUnlocked.bonusLabel} & +${newlyUnlocked.relicReward} Relics`,
        '#fbbf24',
        2.4
      );
      this.markUiDirty();
    }
  }

  private recordCombo(added: number, timerDuration: number): void {
    this.comboCount += added;
    this.comboTimer = Math.max(this.comboTimer, timerDuration);
    if (this.comboCount > (this.state.stats.bestCombo ?? 0)) {
      this.state.stats.bestCombo = this.comboCount;
    }
    this.checkMilestones(false);
  }

  public getAllDamageMultiplier(): number {
    return (
      (1 + this.getArtifactAllDamageBonus()) *
      (1 + this.getSkinPassiveSum('allDmg')) *
      (1 + this.getMilestoneBonusSum('allDmg') + this.getBestiaryAllDamageBonus())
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
    const slashMilestoneMult = 1 + this.getMilestoneBonusSum('slashDmg');

    let activeBerserkMult = 1;
    const berserk = this.state.skills.berserker_blade;
    if (berserk && berserk.level > 0 && berserk.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'berserker_blade')!;
      activeBerserkMult += def.getEffectValue(berserk.level);
    }
    const overchargeMult = this.activeBoons.overcharge > 0 ? 2.0 : 1.0;

    const coreSlash =
      baseSword *
      slashPerkMult *
      slashSkinMult *
      slashArtifactMult *
      slashMilestoneMult *
      this.getAllDamageMultiplier();

    // Tap Titans signature mechanic: % of Total Spirit DPS feeds directly into Slash Damage!
    const dpsFeedRatio = this.getPerkBonusSum('dpsToSlash');
    const dpsAdded = this.getTotalSpiritDps() * dpsFeedRatio;

    const godMult = this.devGodMode ? 1e25 : 1;
    return Math.max(1, (coreSlash + dpsAdded) * activeBerserkMult * overchargeMult * godMult);
  }

  public getCritChance(): number {
    let chance =
      0.05 +
      this.getSkinPassiveSum('critChance') +
      this.getPerkBonusSum('critChance') +
      this.getArtifactEffect('critChance') +
      this.getMilestoneBonusSum('critChance') +
      (this.activeBoons.overcharge > 0 ? 0.25 : 0);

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
      this.getArtifactEffect('critDamage') +
      this.getMilestoneBonusSum('critMult')
    );
  }

  public getWeakSpotMultiplier(): number {
    let mult =
      1.55 + this.getArtifactEffect('weakSpotBonus') + this.getMilestoneBonusSum('weakSpot');
    const radar = this.state.skills.weakpoint_radar;
    if (radar && radar.level > 0 && radar.activeRemaining > 0) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'weakpoint_radar')!;
      mult *= def.getEffectValue(radar.level);
    }
    return mult;
  }

  public getGoldMultiplier(): number {
    const frenzyMult = this.activeBoons.gold_frenzy > 0 ? 3.0 : 1.0;
    return (
      (1 + this.getSkinPassiveSum('goldMult')) *
      (1 + this.getPerkBonusSum('goldMult')) *
      (1 + this.getArtifactEffect('goldBonus')) *
      (1 + this.getMilestoneBonusSum('goldMult')) *
      frenzyMult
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

    if (isBoss) {
      // Stage Final Boss: ONE big commanding Boss!
      const scale = isMajorBoss ? 1.24 : 1.14;
      const r = this.arena.monsterRadius * scale;
      const restY = this.arena.groundY - r * 0.75;
      const ceilingY = Math.max(145, this.arena.height * 0.25 + r * 0.35);
      const isDragon = identity.archetype === 'wyvern';
      const spawnOffsetX = (Math.random() - 0.5) * Math.min(200, this.arena.width * 0.25);

      const bossUnit: MonsterInstance = {
        name: identity.name,
        epithet: identity.epithet,
        archetype: identity.archetype,
        x: this.arena.monsterX + spawnOffsetX,
        y: isDragon ? (ceilingY + (restY - r * 0.55)) * 0.5 : restY - 45,
        vx: (Math.random() < 0.5 ? -1 : 1) * (isDragon ? 185 + Math.random() * 85 : 140 + Math.random() * 90),
        vy: isDragon ? (Math.random() - 0.5) * 110 : -160,
        inAir: true,
        jumpCooldown: isDragon ? 0.55 + Math.random() * 0.45 : 0.22 + Math.random() * 0.3,
        crouchTimer: 0,
        usedMidAirHop: false,
        hp: maxHp,
        maxHp,
        goldReward,
        isBoss: true,
        isMajorBoss,
        isMimic: false,
        primaryColor: identity.primaryColor,
        secondaryColor: identity.secondaryColor,
        eyeColor: identity.eyeColor,
        auraColor: isMajorBoss ? '#f43f5e' : '#fbbf24',
        scale,
        seed: identity.seed,
        hitFlash: 0,
        hurtTimer: 0,
        stunTimer: 0,
        recoilX: 0,
        recoilY: 0,
        squash: isDragon ? 0 : -0.1,
        spawnAnim: 0,
        armorStagesBroken: 0,
        wounds: [],
        weakSpot: null,
      };
      this.monsters = [bossUnit];
      this.fallbackMonster = bossUnit;
    } else {
      // Normal Wave: Spawn a lively pack of 2 to 6 small versions of the bosses!
      const packCount = 2 + Math.floor(Math.random() * 5); // 2..6
      const unitMaxHp = Math.max(3, Math.round((maxHp / packCount) * 1.1));
      const unitGold = Math.max(1, Math.ceil(goldReward / packCount));
      const spreadSpan = Math.min(520, Math.max(200, this.arena.width * 0.62));
      const isDragon = identity.archetype === 'wyvern';
      const pack: MonsterInstance[] = [];

      for (let i = 0; i < packCount; i++) {
        const scale = (isMimic ? 0.46 : 0.45) + (Math.random() - 0.5) * 0.08;
        const r = this.arena.monsterRadius * scale;
        const restY = this.arena.groundY - r * 0.75;
        const ceilingY = Math.max(145, this.arena.height * 0.25 + r * 0.35);
        const skyFloorY = Math.max(ceilingY + 35, restY - 85);
        const slotU = packCount === 1 ? 0 : i / (packCount - 1) - 0.5;
        const jitterX = (Math.random() - 0.5) * 38;
        const spawnX = Math.max(
          72,
          Math.min(this.arena.width - 72, this.arena.monsterX + slotU * spreadSpan + jitterX)
        );

        const unit: MonsterInstance = {
          name: identity.name,
          epithet: identity.epithet,
          archetype: identity.archetype,
          x: spawnX,
          y: isDragon
            ? ceilingY + 18 + Math.random() * Math.max(24, skyFloorY - ceilingY - 18)
            : restY - (55 + Math.random() * 95),
          vx: (i % 2 === 0 ? 1 : -1) * (isDragon ? 150 + Math.random() * 115 : 145 + Math.random() * 130),
          vy: isDragon ? (Math.random() - 0.5) * 130 : -(260 + Math.random() * 250),
          inAir: true,
          jumpCooldown: isDragon
            ? 0.35 + i * 0.14 + Math.random() * 0.4
            : 0.08 + i * 0.09 + Math.random() * 0.22,
          crouchTimer: 0,
          usedMidAirHop: false,
          hp: unitMaxHp,
          maxHp: unitMaxHp,
          goldReward: unitGold,
          isBoss: false,
          isMajorBoss: false,
          isMimic,
          primaryColor: identity.primaryColor,
          secondaryColor: identity.secondaryColor,
          eyeColor: identity.eyeColor,
          auraColor: biome.accentGlow,
          scale,
          seed: identity.seed + i * 17,
          hitFlash: 0,
          hurtTimer: 0,
          stunTimer: 0,
          recoilX: 0,
          recoilY: 0,
          squash: isDragon ? 0 : -0.1,
          spawnAnim: 0,
          armorStagesBroken: 0,
          wounds: [],
          weakSpot: null,
        };
        pack.push(unit);
      }

      // Rare Elite Gilded Champion inside normal waves (hidden HP, golden pixel aura, 5x Gold)!
      if (!isMimic && this.state.stage >= 2 && pack.length > 0 && Math.random() < 0.22) {
        const champ = pack[Math.floor(Math.random() * pack.length)];
        champ.isChampion = true;
        champ.scale *= 1.18;
        champ.maxHp = Math.round(champ.maxHp * 2.0);
        champ.hp = champ.maxHp;
        champ.goldReward = Math.ceil(champ.goldReward * 5.0);
        champ.primaryColor = '#facc15';
        champ.secondaryColor = '#b45309';
        champ.eyeColor = '#ffffff';
        champ.auraColor = '#fde047';
      }

      this.monsters = pack;
      this.fallbackMonster = pack[0];
    }

    this.bossOrbs = [];
    this.bossOrbCooldown = 2.4 + Math.random() * 1.1;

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

  public isRoaringKnightActive(): boolean {
    return this.monsters.some((m) => m && m.hp > 0 && Boolean(m.isRoaringKnight));
  }

  public isRoaringKnightIntroPlaying(): boolean {
    return this.roaringKnightIntro.active && this.isRoaringKnightActive();
  }

  public isRoaringKnightRevealed(): boolean {
    return (
      !this.roaringKnightIntro.active ||
      this.roaringKnightIntro.age >= GameEngine.ROARING_KNIGHT_EXPLOSION_SEC
    );
  }

  public challengeBoss(): void {
    if (this.darkFountain.active || this.isRoaringKnightActive()) return;
    if (!this.state.farmingMode && this.isBossEncounter()) return;
    this.state.farmingMode = false;
    this.state.waveInStage = this.getWavesPerStage() + 1;
    this.spawnEncounter(true);
  }

  public leaveBoss(): void {
    if (this.darkFountain.active || this.isRoaringKnightActive()) return;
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
    this.zenithSpinArmedThisHold = false;
    const now = performance.now() / 1000;
    this.heldCurvePoints = [{ x, y, time: now }];
    this.spinTrackPoints = [{ x, y }];
    this.curveChargeProgress = 0;
  }

  public endBladeHold(releaseX?: number, releaseY?: number): void {
    if (this.isBladeHeld) {
      if (this.swordSpinActive) {
        this.swordSpinActive = false;
        this.holdSpecialConsumed = true;
      } else if (!this.holdSpecialConsumed && this.heldCurvePoints.length >= 1) {
        if (releaseX !== undefined && releaseY !== undefined) {
          const clampedX = Math.min(this.arena.width - 4, Math.max(4, releaseX));
          const lastPt = this.heldCurvePoints[this.heldCurvePoints.length - 1];
          if (Math.hypot(clampedX - lastPt.x, releaseY - lastPt.y) >= 4) {
            this.heldCurvePoints.push({
              x: clampedX,
              y: releaseY,
              time: performance.now() / 1000,
            });
          }
        }
        this.evaluateHeldWideCurve(true);
      }
    }
    this.isBladeHeld = false;
    this.swordSpinActive = false;
    this.zenithSpinArmedThisHold = false;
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
      if (
        this.zenithSpinArmedThisHold &&
        this.state.equippedSwordId === 'zenith' &&
        !this.darkFountain.active &&
        !this.isRoaringKnightActive() &&
        y >= this.arena.groundY - 28 &&
        x >= 36 &&
        x <= this.arena.width - 36
      ) {
        this.zenithSpinArmedThisHold = false;
        this.performZenithGroundSpinSlam(x);
      }
      return;
    }

    // If sword is already spinning from a held circle, check if mouse slams Zenith into ground or hits enemy/orb/starfall!
    if (this.swordSpinActive) {
      if (this.spinArmDelay <= 0) {
        if (this.tryStrikeCrackWithDirk([{ x, y }], 78)) {
          this.swordSpinActive = false;
          this.holdSpecialConsumed = true;
          return;
        }
        if (
          this.state.equippedSwordId === 'zenith' &&
          !this.darkFountain.active &&
          !this.isRoaringKnightActive() &&
          y >= this.arena.groundY - 26 &&
          x >= 36 &&
          x <= this.arena.width - 36
        ) {
          this.performZenithGroundSpinSlam(x);
          return;
        }
        this.tryParryOrbsAndSliceMeteors([{ x, y }], 54);
        const hitTarget = this.findClosestMonsterInReach(x, y, 44);
        if (hitTarget) {
          this.performSpinningSwordStrike(x, y, hitTarget);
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

    // 2. Record ONE clean drag path (capped to single slash length); unleashes ONLY on release!
    const now = performance.now() / 1000;
    const lastCurvePt = this.heldCurvePoints[this.heldCurvePoints.length - 1];
    if (!lastCurvePt || Math.hypot(clampedX - lastCurvePt.x, y - lastCurvePt.y) >= 6) {
      this.heldCurvePoints.push({ x: clampedX, y, time: now });
      while (this.heldCurvePoints.length > 4) {
        let totalLen = 0;
        for (let i = 1; i < this.heldCurvePoints.length; i++) {
          totalLen += Math.hypot(
            this.heldCurvePoints[i].x - this.heldCurvePoints[i - 1].x,
            this.heldCurvePoints[i].y - this.heldCurvePoints[i - 1].y
          );
        }
        if (totalLen <= 420) break;
        this.heldCurvePoints.shift();
      }
    }

    this.evaluateHeldWideCurve(false);
  }

  private checkCircleToStartSpin(): boolean {
    const pts = this.spinTrackPoints;
    if (pts.length < 11) return false;

    for (let s = 0; s <= pts.length - 10; s++) {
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

      // Require a genuine ~325+ degree full circle so normal curved slashes never get hijacked into spin!
      if (Math.abs(netTurn) >= 5.65 && coherence >= 0.72 && w >= 46 && h >= 46) {
        this.swordSpinActive = true;
        this.swordSpinDir = netTurn >= 0 ? 1 : -1;
        this.spinArmDelay = 0.09;
        this.zenithSpinArmedThisHold = this.state.equippedSwordId === 'zenith';
        this.heldCurvePoints = [];
        this.curveChargeProgress = 0;
        sound.playSpinCharge();
        return true;
      }
    }

    return false;
  }

  private openZenithGroundCrack(rawX: number): void {
    if (this.darkFountain.active || this.isRoaringKnightActive()) return;
    const minCrackX = Math.max(90, Math.round(this.arena.width * 0.16));
    const maxCrackX = Math.max(minCrackX + 20, Math.round(this.arena.width * 0.84));
    const crackX = Math.max(minCrackX, Math.min(maxCrackX, Math.round(rawX)));

    this.groundCrack = {
      x: crackX,
      y: this.arena.groundY,
      age: 0,
    };
    sound.playGroundCrack();
    this.shakeIntensity = Math.max(this.shakeIntensity, 16);
    this.spawnDeathExplosion(crackX, this.arena.groundY, '#aef7cf', '#090910', 18);
    this.showBanner(
      'A SMALL CRACK OPENED...',
      'Darkness hums beneath the fractured stone',
      '#aef7cf',
      2.0
    );
  }

  private performZenithGroundSpinSlam(arenaX: number): void {
    const skin = this.getEquippedSwordSkin();
    const groundY = this.arena.groundY;
    const hitX = Math.max(48, Math.min(this.arena.width - 48, arenaX));

    this.swordSpinActive = false;
    this.zenithSpinArmedThisHold = false;
    this.holdSpecialConsumed = true;
    this.heldCurvePoints = [];
    this.spinTrackPoints = [];
    this.curveChargeProgress = 0;

    this.state.stats.totalSlashes += 1;
    this.triggerCursorSwing(true, true);
    sound.playSpinStrike();

    for (let k = 0; k < 4; k++) {
      this.slashArcs.push({
        x: hitX,
        y: groundY - 6,
        angle: this.swordSpinAngle + (k * Math.PI) / 2,
        length: this.arena.monsterRadius * 2.1,
        thickness: 18,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.26,
      });
    }

    // Also cleave any monster near the ground slam!
    const nearby = this.monsters.filter(
      (m) => m.hp > 0 && Math.hypot(m.x - hitX, m.y - groundY) <= this.arena.monsterRadius * 1.5
    );
    for (const m of nearby) {
      const dmg = Math.max(5, Math.round(this.getSlashDamage() * 10 * this.getComboMultiplier()));
      this.applyDamageToMonster(dmg, m.x, m.y, true, false, this.swordSpinAngle, true, true, m);
    }

    this.openZenithGroundCrack(hitX);
    this.markUiDirty();
  }

  private tryStrikeCrackWithDirk(
    points: Array<{ x: number; y: number }>,
    extraReach: number
  ): boolean {
    if (!this.groundCrack || this.darkFountain.active) return false;

    let hitCrack = false;
    for (const p of points) {
      if (Math.hypot(p.x - this.groundCrack.x, p.y - this.groundCrack.y) <= extraReach) {
        hitCrack = true;
        break;
      }
    }
    if (!hitCrack) return false;

    if (this.state.equippedSwordId !== 'rusty_dirk') {
      this.spawnHitParticles(this.groundCrack.x, this.groundCrack.y - 2, '#94a3b8', 5);
      return false;
    }

    this.openDarkFountainAndSpawnTitan(this.groundCrack.x);
    return true;
  }

  // Exact waveform-analyzed cues in DarkFountainTobyFox.mp3:
  // 0.00s..0.72s: quiet blade-stab Determination charge & trembling floor seam
  // 0.73s:        VIOLENT FOUNTAIN RIP-OPEN TRANSIENT (rms jumps 0.017 -> 0.266, peak 0.830!)
  // 0.73s..4.45s: colossal roaring Dark Fountain geyser surging into the heavens
  // 4.45s..6.85s: deep Titan emergence bass swell (peak 0.873 @ 4.90s) as Fountain fades to summon The Titan!
  public static readonly FOUNTAIN_RIP_OPEN_SEC = 0.73;

  public getTitanRiseProgress(): number {
    if (!this.darkFountain.active) return 1;
    const raw = (this.darkFountain.age - 4.35) / 2.3;
    const t = Math.max(0, Math.min(1, raw));
    return 1 - Math.pow(1 - t, 3);
  }

  public getDarkFountainFadeAlpha(): number {
    if (!this.darkFountain.active) return 0;
    const age = this.darkFountain.age;
    if (age <= 4.45) return 1;
    if (age >= 6.85) return 0;
    return Math.pow(1 - (age - 4.45) / 2.4, 1.15);
  }

  public openDarkFountainAndSpawnTitan(fountainX: number): void {
    this.groundCrack = null;
    this.bossOrbs = [];
    this.bossTimer = 0;
    this.bossOrbCooldown = 0.25;

    const centeredFountainX = Math.max(
      Math.round(this.arena.width * 0.34),
      Math.min(Math.round(this.arena.width * 0.66), Math.round(fountainX))
    );

    this.darkFountain = {
      active: true,
      x: centeredFountainX,
      y: this.arena.groundY,
      openTimer: 1.15,
      age: 0,
    };

    // Start DarkFountainTobyFox.mp3 at 0.00s; clear any lingering crack banner so 0.00s..0.73s holds tense silence
    // until the colossal Dark Fountain RIPS OPEN on the exact 0.73s audio blast!
    this.bannerTimer = 0;
    sound.playDarkFountainOpen();
    this.shakeIntensity = 9;
    this.spawnHitParticles(centeredFountainX, this.arena.groundY - 6, '#ffffff', 16);

    // Titan HP scales directly with the stage you are currently on!
    const stage = this.state.stage;
    const baseHp = getMonsterBaseHp(stage);
    const bossHpRed = Math.min(0.6, this.getArtifactEffect('bossHpReduction'));
    const titanMaxHp = Math.max(
      250,
      Math.round(baseHp * 25 * (1 - bossHpRed * 0.5))
    );
    const titanGold = Math.max(
      50,
      Math.ceil(getMonsterBaseGold(baseHp, stage) * this.getGoldMultiplier() * 25)
    );

    const scale = 1.55;
    const spawnY = Math.max(150, this.arena.groundY - 175);

    const titanUnit: MonsterInstance = {
      name: 'The Titan',
      epithet: `Stage ${stage} Harbinger of the Dark`,
      archetype: 'roaring_titan',
      x: centeredFountainX,
      y: spawnY,
      vx: 0,
      vy: 0,
      inAir: false,
      jumpCooldown: 1.2,
      crouchTimer: 0,
      usedMidAirHop: false,
      hp: titanMaxHp,
      maxHp: titanMaxHp,
      goldReward: titanGold,
      isBoss: true,
      isMajorBoss: true,
      isMimic: false,
      isRoaringTitan: true,
      spawnStage: stage,
      primaryColor: '#05050a',
      secondaryColor: '#cbd5e1',
      eyeColor: '#ffffff',
      auraColor: '#ffffff',
      scale,
      seed: stage * 131 + 7,
      hitFlash: 0,
      hurtTimer: 0,
      stunTimer: 0,
      recoilX: 0,
      recoilY: 0,
      squash: 0,
      spawnAnim: 1,
      armorStagesBroken: 0,
      wounds: [],
      weakSpot: null,
    };

    this.monsters = [titanUnit];
    this.fallbackMonster = titanUnit;
    this.weakSpotCooldown = 5.6;
    this.markUiDirty();
  }

  private shatterSkyMeteor(meteor: SkyCacheMeteor): void {
    sound.playMeteorShatter();
    this.shakeIntensity = Math.max(this.shakeIntensity, 12);
    this.spawnDeathExplosion(meteor.x, meteor.y, meteor.color, '#ffffff', 24);
    this.state.stats.meteorsSliced = (this.state.stats.meteorsSliced ?? 0) + 1;
    this.recordCombo(3, 2.6);

    if (meteor.boonType === 'gold_frenzy') {
      this.activeBoons.gold_frenzy = 20;
      const baseHp = getMonsterBaseHp(this.state.stage);
      const cacheGold = Math.max(
        10,
        Math.ceil(getMonsterBaseGold(baseHp, this.state.stage) * this.getGoldMultiplier() * 3.5)
      );
      this.spawnCoins(meteor.x, meteor.y, cacheGold, 14);
      this.showBanner('STARFALL BOON: GOLD FRENZY', '3x Gold Dropped for 20s', '#facc15', 2.2);
    } else if (meteor.boonType === 'shadow_clone') {
      this.activeBoons.shadow_clone = 18;
      this.showBanner(
        'STARFALL BOON: SHADOW TWIN',
        'Every Manual Slash Unleashes a Twin Echo for 18s',
        '#c084fc',
        2.2
      );
    } else if (meteor.boonType === 'overcharge') {
      this.activeBoons.overcharge = 18;
      for (const sk of ACTIVE_SKILLS) {
        if (this.state.skills[sk.id]?.level > 0) {
          this.state.skills[sk.id].cooldownRemaining = 0;
        }
      }
      this.showBanner(
        'STARFALL BOON: OVERCHARGE',
        '+100% Slash Dmg, +25% Crit & Skills Ready',
        '#38bdf8',
        2.2
      );
    } else {
      const relics = Math.max(1, Math.ceil(1 + this.state.stage / 12));
      this.state.relics += relics;
      this.state.totalRelicsEarned += relics;
      this.showBanner(
        'ASTRAL RELIC CACHE',
        `+${formatNumber(relics)} Boss Relics Claimed`,
        '#f472b6',
        2.4
      );
    }
    this.markUiDirty();
  }

  private tryParryOrbsAndSliceMeteors(
    points: Array<{ x: number; y: number }>,
    extraReach: number
  ): boolean {
    let hitAny = false;

    for (const orb of this.bossOrbs) {
      if (orb.parried) continue;
      let hitOrb = false;
      for (const p of points) {
        if (Math.hypot(p.x - orb.x, p.y - orb.y) <= orb.radius + extraReach) {
          hitOrb = true;
          break;
        }
      }
      if (hitOrb) {
        orb.parried = true;
        if (orb.isGrayKnightProjectile) {
          orb.color = '#cbd5e1';
          orb.coreColor = '#f1f5f9';
        } else {
          orb.color = '#38bdf8';
          orb.coreColor = '#fef08a';
        }
        const boss = this.monsters[0];
        if (boss) {
          const dx = boss.x - orb.x;
          const dy = boss.y - orb.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          orb.vx = (dx / dist) * 940;
          orb.vy = (dy / dist) * 940;
        } else {
          orb.vx = -orb.vx * 3;
          orb.vy = -orb.vy * 3;
        }
        sound.playParry();
        this.shakeIntensity = Math.max(this.shakeIntensity, 9);
        this.state.stats.orbsParried = (this.state.stats.orbsParried ?? 0) + 1;
        this.recordCombo(5, 2.8);
        this.spawnHitParticles(
          orb.x,
          orb.y,
          orb.isGrayKnightProjectile ? '#cbd5e1' : '#67e8f9',
          16
        );
        hitAny = true;
      }
    }

    for (let i = this.skyMeteors.length - 1; i >= 0; i--) {
      const meteor = this.skyMeteors[i];
      let hitMeteor = false;
      for (const p of points) {
        if (Math.hypot(p.x - meteor.x, p.y - meteor.y) <= meteor.radius + extraReach) {
          hitMeteor = true;
          break;
        }
      }
      if (hitMeteor) {
        this.skyMeteors.splice(i, 1);
        this.shatterSkyMeteor(meteor);
        hitAny = true;
      }
    }

    return hitAny;
  }

  private buildJaggedSegment(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    jitter = 18
  ): Array<{ x: number; y: number }> {
    const steps = 4;
    const pts: Array<{ x: number; y: number }> = [{ x: ax, y: ay }];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const offset = (Math.random() - 0.5) * 2 * jitter;
      pts.push({
        x: ax + dx * t + nx * offset,
        y: ay + dy * t + ny * offset,
      });
    }
    pts.push({ x: bx, y: by });
    return pts;
  }

  private triggerChainLightning(
    startMonster: MonsterInstance,
    originX: number,
    originY: number,
    boltLvl: number
  ): void {
    const boltDef = BLADE_RUNES.find((r) => r.id === 'chain_lightning')!;
    const boltDmg = Math.max(1, Math.round(this.getSlashDamage() * boltDef.getEffectValue(boltLvl)));
    const alive = this.monsters.filter((u) => u.hp > 0);
    if (alive.length === 0) return;

    const chainTargets: MonsterInstance[] = [startMonster];
    const remaining = alive
      .filter((u) => u !== startMonster)
      .sort(
        (a, b) =>
          Math.hypot(a.x - startMonster.x, a.y - startMonster.y) -
          Math.hypot(b.x - startMonster.x, b.y - startMonster.y)
      );
    for (let i = 0; i < Math.min(3, remaining.length); i++) {
      chainTargets.push(remaining[i]);
    }

    const boltPoints: Array<{ x: number; y: number }> = [];
    let prevX = originX;
    let prevY = originY;

    if (chainTargets.length === 1) {
      const boss = chainTargets[0];
      const r = this.arena.monsterRadius * boss.scale * 0.55;
      const oppX = boss.x + (boss.x - originX >= 0 ? r : -r);
      const oppY = boss.y + (Math.random() - 0.5) * r;
      boltPoints.push(...this.buildJaggedSegment(originX, originY, boss.x, boss.y, 14));
      boltPoints.push(...this.buildJaggedSegment(boss.x, boss.y, oppX, oppY, 16).slice(1));
    } else {
      for (const tgt of chainTargets) {
        const seg = this.buildJaggedSegment(prevX, prevY, tgt.x, tgt.y, 16);
        if (boltPoints.length > 0) seg.shift();
        boltPoints.push(...seg);
        prevX = tgt.x;
        prevY = tgt.y;
      }
    }

    if (this.lightningBolts.length < 10) {
      this.lightningBolts.push({
        points: boltPoints,
        color: '#67e8f9',
        life: 0,
        maxLife: 0.2,
      });
    }
    sound.playLightning();

    for (const tgt of chainTargets) {
      if (tgt.hp > 0) {
        this.applyDamageToMonster(boltDmg, tgt.x, tgt.y, false, false, 0, false, false, tgt);
      }
    }
  }

  private applyBladeRunesToHit(
    m: MonsterInstance,
    baseDmg: number,
    isCrit: boolean,
    hitX: number,
    hitY: number,
    isPrimaryTarget: boolean
  ): number {
    let modifiedDmg = baseDmg;

    const frostLvl = this.state.runeLevels?.frostshatter ?? 0;
    if (frostLvl > 0) {
      const frostDef = BLADE_RUNES.find((r) => r.id === 'frostshatter')!;
      if ((m.chillTimer ?? 0) > 0 || m.stunTimer > 0) {
        modifiedDmg = Math.round(modifiedDmg * (1 + frostDef.getEffectValue(frostLvl)));
        this.spawnHitParticles(hitX, hitY, '#67e8f9', 6);
      }
      if (isCrit) {
        m.chillTimer = Math.max(m.chillTimer ?? 0, 2.8);
      }
    }

    const burnLvl = this.state.runeLevels?.cinderburn ?? 0;
    if (burnLvl > 0) {
      const burnDef = BLADE_RUNES.find((r) => r.id === 'cinderburn')!;
      m.burnTimer = 3.0;
      m.burnDps = Math.max(1, (this.getSlashDamage() * burnDef.getEffectValue(burnLvl)) / 3.0);
    }

    if (isPrimaryTarget) {
      const boltLvl = this.state.runeLevels?.chain_lightning ?? 0;
      if (boltLvl > 0 && m.hp > 0) {
        this.triggerChainLightning(m, hitX, hitY, boltLvl);
      }
    }

    return modifiedDmg;
  }

  private maybeQueueEchoSlash(echo: Omit<QueuedEchoSlash, 'delay'>): void {
    const echoLvl = this.state.runeLevels?.echo_slash ?? 0;
    const echoChance =
      echoLvl > 0
        ? BLADE_RUNES.find((r) => r.id === 'echo_slash')!.getEffectValue(echoLvl)
        : 0;
    if (this.activeBoons.shadow_clone > 0 || (echoChance > 0 && Math.random() < echoChance)) {
      if (this.echoQueue.length < 8) {
        this.echoQueue.push({ ...echo, delay: 0.08 });
      }
    }
  }

  private executeQueuedEchoSlash(q: QueuedEchoSlash): void {
    const skin = this.getEquippedSwordSkin();
    if (q.isGrandCurve && q.curvePoints && q.curvePoints.length >= 2) {
      const shiftedPts = q.curvePoints.map((p) => ({ x: p.x + 12, y: p.y - 10 }));
      this.slashArcs.push({
        x: q.x + 12,
        y: q.y - 10,
        angle: q.angle,
        length: Math.max(200, q.curveSpan ?? 220),
        thickness: 18,
        color: '#e9d5ff',
        glow: skin.slashColor,
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: false,
        isGrandCurve: true,
        curvePoints: shiftedPts,
        life: 0,
        maxLife: 0.26,
      });
      const snapshot = [...this.monsters];
      for (const m of snapshot) {
        if (m.hp <= 0) continue;
        let minD = Infinity;
        for (const p of shiftedPts) {
          const d = Math.hypot(p.x - m.x, p.y - m.y);
          if (d < minD) minD = d;
        }
        const bodyR = this.arena.monsterRadius * m.scale;
        if (minD <= bodyR * 1.35 + 88) {
          this.spawnHitParticles(m.x, m.y, '#c084fc', 8);
          this.applyDamageToMonster(q.dmg, m.x, m.y, true, false, q.angle, true, false, m);
        }
      }
    } else {
      const echoAngle = q.angle + 0.34;
      this.slashArcs.push({
        x: q.x + 10,
        y: q.y - 8,
        angle: echoAngle,
        length: 165,
        thickness: 11,
        color: '#e9d5ff',
        glow: skin.slashColor,
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.22,
      });
      const snapshot = [...this.monsters];
      for (const m of snapshot) {
        if (m.hp <= 0) continue;
        const reach = this.arena.monsterRadius * m.scale * 1.32 + 52;
        if (Math.hypot(q.x - m.x, q.y - m.y) <= reach) {
          this.spawnHitParticles(m.x, m.y, '#c084fc', 6);
          this.applyDamageToMonster(q.dmg, m.x, m.y, true, false, echoAngle, true, false, m);
        }
      }
    }
  }

  private findClosestMonsterInReach(
    x: number,
    y: number,
    extraPad: number
  ): MonsterInstance | null {
    let best: MonsterInstance | null = null;
    let bestDist = Infinity;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      if (m.isRoaringTitan && y > this.arena.groundY + 12) continue;
      if (m.isRoaringKnight && this.roaringKnightIntro.active) continue;
      const reach = this.arena.monsterRadius * m.scale * 1.32 + extraPad;
      const d = Math.hypot(x - m.x, y - m.y);
      if (d <= reach && d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  private performSpinningSwordStrike(
    arenaX: number,
    arenaY: number,
    primaryTarget?: MonsterInstance
  ): void {
    const target = primaryTarget ?? this.findClosestMonsterInReach(arenaX, arenaY, 64) ?? this.monsters[0];
    if (!target) return;

    const skin = this.getEquippedSwordSkin();
    this.swordSpinActive = false;
    this.holdSpecialConsumed = true;
    this.heldCurvePoints = [];
    this.spinTrackPoints = [];
    this.curveChargeProgress = 0;

    this.state.stats.totalSlashes += 1;
    this.recordCombo(3, 2.8);
    this.tryParryOrbsAndSliceMeteors(
      [
        { x: arenaX, y: arenaY },
        { x: target.x, y: target.y },
      ],
      74
    );

    const hitX = target.x;
    const hitY = target.y;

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
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.25,
      });
    }

    // Hit & slam-stun every enemy caught in the cyclone burst!
    const cycloneRadius = this.arena.monsterRadius * 1.6;
    const caught = this.monsters.filter(
      (m) => m.hp > 0 && (m === target || Math.hypot(m.x - hitX, m.y - hitY) <= cycloneRadius)
    );

    for (const m of caught) {
      const r = this.arena.monsterRadius * m.scale;
      const restY = this.arena.groundY - r * 0.75;
      m.vx = 0;
      m.crouchTimer = 0;
      if (m.isRoaringTitan) {
        m.inAir = false;
        m.vy = 0;
        m.stunTimer = 0.75;
        m.squash = Math.max(m.squash, 0.05);
      } else if (m.isRoaringKnight) {
        m.inAir = true;
        m.vy = 0;
        m.stunTimer = 0.55;
        m.squash = Math.max(m.squash, 0.06);
      } else if (m.inAir || m.y < restY - 0.5) {
        m.inAir = true;
        m.stunTimer = 10;
        m.vy = Math.max(200, m.vy);
      } else {
        m.y = restY;
        m.vy = 0;
        m.inAir = false;
        m.stunTimer = 0;
        m.squash = Math.max(m.squash, 0.16);
      }

      let hitWeakSpot = false;
      const ws = m.weakSpot;
      if (ws) {
        const wsX = m.x + ws.offsetX * this.arena.monsterRadius * m.scale;
        const wsY = m.y + ws.offsetY * this.arena.monsterRadius * m.scale;
        if (Math.hypot(arenaX - wsX, arenaY - wsY) <= ws.radius + 54) {
          hitWeakSpot = true;
          m.weakSpot = null;
          this.state.stats.weakSpotsHit += 1;
          const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
          this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
        }
      }

      const isCrit = hitWeakSpot || Math.random() < this.getCritChance();
      if (isCrit) {
        this.state.stats.totalCrits += 1;
      }

      let dmg = this.getSlashDamage() * 10 * this.getComboMultiplier();
      if (isCrit) dmg *= this.getCritMultiplier();
      if (hitWeakSpot) dmg *= this.getWeakSpotMultiplier();
      dmg = Math.max(5, Math.round(dmg));

      m.wounds.push(
        {
          offsetX: 0,
          offsetY: 0,
          angle: Math.PI * 0.25,
          length: 64 * m.scale,
          color: skin.slashColor,
          life: 0,
          maxLife: 0.24,
        },
        {
          offsetX: 0,
          offsetY: 0,
          angle: -Math.PI * 0.25,
          length: 64 * m.scale,
          color: skin.slashColor,
          life: 0,
          maxLife: 0.24,
        }
      );
      while (m.wounds.length > 8) {
        m.wounds.shift();
      }

      this.spawnHitParticles(m.x, m.y, skin.slashColor, 18);
      const finalSpinDmg = this.applyBladeRunesToHit(m, dmg, isCrit, m.x, m.y, m === target);
      this.applyDamageToMonster(
        finalSpinDmg,
        m.x,
        m.y,
        true,
        hitWeakSpot,
        this.swordSpinAngle,
        true,
        true,
        m
      );
    }

    if (
      this.state.equippedSwordId === 'zenith' &&
      !this.darkFountain.active &&
      (arenaY >= this.arena.groundY - 68 ||
        target.y >= this.arena.groundY - this.arena.monsterRadius * target.scale)
    ) {
      this.openZenithGroundCrack(arenaX);
    }

    this.markUiDirty();
  }

  private evaluateHeldWideCurve(isRelease: boolean): boolean {
    const pts = this.heldCurvePoints;
    if (pts.length < 2) {
      this.curveChargeProgress = 0;
      return false;
    }

    let pathLen = 0;
    let minX = pts[0].x;
    let maxX = pts[0].x;
    let minY = pts[0].y;
    let maxY = pts[0].y;

    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      if (cur.x < minX) minX = cur.x;
      if (cur.x > maxX) maxX = cur.x;
      if (cur.y < minY) minY = cur.y;
      if (cur.y > maxY) maxY = cur.y;
      if (i > 0) {
        pathLen += Math.hypot(cur.x - pts[i - 1].x, cur.y - pts[i - 1].y);
      }
    }

    const bboxDiag = Math.hypot(maxX - minX, maxY - minY);
    const progress = Math.min(1, Math.min(pathLen / 92, bboxDiag / 78));

    this.curveChargeProgress = progress;

    if (isRelease && !this.holdSpecialConsumed && progress >= 1) {
      const arcSlice = pts.map((p) => ({ x: p.x, y: p.y }));
      this.holdSpecialConsumed = true;
      this.heldCurvePoints = [];
      this.curveChargeProgress = 0;
      this.performWideCurveAttack(arcSlice, bboxDiag);
      return true;
    }

    return false;
  }

  private smoothCurvePoints(
    pts: Array<{ x: number; y: number }>
  ): Array<{ x: number; y: number }> {
    if (pts.length < 2) return pts;
    let cur = pts;
    if (cur.length === 2) {
      const a = cur[0];
      const b = cur[1];
      cur = [
        a,
        { x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 },
        { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 },
        { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 },
        b,
      ];
      return cur;
    }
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
      maxLife: 0.32,
    });

    // Check all active monsters along your dragged curve so a wide slash cleaves every enemy in its path!
    const hitEntries: Array<{ m: MonsterInstance; closestPt: { x: number; y: number } }> = [];
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      let minPathDist = Infinity;
      let closestPt = last;
      for (const p of curvePts) {
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < minPathDist) {
          minPathDist = d;
          closestPt = p;
        }
      }
      const centerDist = Math.hypot(cx - m.x, cy - m.y);
      const monsterBodyR = this.arena.monsterRadius * m.scale;
      if (
        minPathDist <= monsterBodyR * 1.35 + 88 ||
        centerDist <= curveSpan * 0.56 + monsterBodyR
      ) {
        hitEntries.push({ m, closestPt });
      }
    }

    if (this.tryStrikeCrackWithDirk(curvePts, 84)) {
      this.state.stats.totalSlashes += 1;
      this.markUiDirty();
      return;
    }

    const aerialHit = this.tryParryOrbsAndSliceMeteors(curvePts, 66);

    if (hitEntries.length === 0) {
      if (aerialHit) {
        this.state.stats.totalSlashes += 1;
        this.checkMilestones(false);
        this.markUiDirty();
        return;
      }
      sound.playWideCurveSlash(false);
      this.spawnHitParticles(last.x, last.y, skin.slashColor, 12);
      return;
    }

    this.state.stats.totalSlashes += 1;
    this.recordCombo(2, 2.6);
    sound.playWideCurveSlash(true);

    this.maybeQueueEchoSlash({
      x: cx,
      y: cy,
      angle: sweepAngle,
      dmg: Math.max(2, Math.round(this.getSlashDamage() * 7.5 * 0.75)),
      isGrandCurve: true,
      curvePoints: curvePts,
      curveSpan,
    });

    let runePrimaryTriggered = false;
    for (const { m, closestPt } of hitEntries) {
      let hitWeakSpot = false;
      const ws = m.weakSpot;
      if (ws) {
        const wsX = m.x + ws.offsetX * this.arena.monsterRadius * m.scale;
        const wsY = m.y + ws.offsetY * this.arena.monsterRadius * m.scale;
        for (const p of curvePts) {
          if (Math.hypot(p.x - wsX, p.y - wsY) <= ws.radius + 64) {
            hitWeakSpot = true;
            break;
          }
        }
        if (hitWeakSpot) {
          m.weakSpot = null;
          this.state.stats.weakSpotsHit += 1;
          const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
          this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
        }
      }

      const isCrit = hitWeakSpot || Math.random() < Math.min(0.95, this.getCritChance() + 0.15);
      if (isCrit) {
        this.state.stats.totalCrits += 1;
      }

      let dmg = this.getSlashDamage() * 7.5 * this.getComboMultiplier();
      if (isCrit) dmg *= this.getCritMultiplier();
      if (hitWeakSpot) dmg *= this.getWeakSpotMultiplier();
      dmg = Math.max(3, Math.round(dmg));

      const hitX = closestPt.x * 0.4 + m.x * 0.6;
      const hitY = closestPt.y * 0.4 + m.y * 0.6;

      if (m.inAir) {
        m.vy = Math.min(m.vy, -210);
      }

      m.wounds.push({
        offsetX: 0,
        offsetY: 0,
        angle: sweepAngle,
        length: 68 * m.scale,
        color: skin.slashColor,
        life: 0,
        maxLife: 0.24,
      });
      if (m.wounds.length > 8) {
        m.wounds.shift();
      }

      this.spawnHitParticles(hitX, hitY, skin.slashColor, 16);
      const finalCurveDmg = this.applyBladeRunesToHit(
        m,
        dmg,
        isCrit,
        hitX,
        hitY,
        !runePrimaryTriggered
      );
      runePrimaryTriggered = true;
      this.applyDamageToMonster(
        finalCurveDmg,
        hitX,
        hitY,
        true,
        hitWeakSpot,
        sweepAngle,
        true,
        true,
        m
      );
    }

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

    // Strike Zenith ground crack with Hunter's Iron Dirk -> Opens Dark Fountain!
    if (this.tryStrikeCrackWithDirk([{ x: arenaX, y: arenaY }], 78)) {
      this.state.stats.totalSlashes += 1;
      this.triggerCursorSwing(true, true);
      this.slashArcs.push({
        x: arenaX,
        y: arenaY,
        angle: -Math.PI * 0.5,
        length: 190,
        thickness: 15,
        color: '#ffffff',
        glow: '#38bdf8',
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: true,
        life: 0,
        maxLife: 0.28,
      });
      this.markUiDirty();
      return;
    }

    // Deflect Boss Orbs or shatter Falling Star Caches in midair!
    const aerialHit = this.tryParryOrbsAndSliceMeteors([{ x: arenaX, y: arenaY }], 56);

    // Check if your mouse sword swing connects with any live jumping monster!
    const primaryTarget = this.findClosestMonsterInReach(arenaX, arenaY, 46);
    if (!primaryTarget) {
      if (this.state.equippedSwordId === 'zenith') {
        this.state.stats.totalSlashes += 1;
        this.triggerCursorSwing(true, false);
        sound.playSlash(false, false, false);
        this.slashArcs.push({
          x: arenaX,
          y: arenaY,
          angle: baseAngle,
          length: 155,
          thickness: 11,
          color: skin.slashColor,
          glow: skin.slashGlow,
          isCrit: false,
          isWeakSpot: false,
          isSpirit: false,
          isHeavenly: false,
          life: 0,
          maxLife: 0.21,
        });
        this.launchZenithBoomerangShockwave(arenaX, arenaY, baseAngle, damageScale);
        this.checkMilestones(false);
        this.markUiDirty();
        return;
      }
      if (aerialHit) {
        this.state.stats.totalSlashes += 1;
        this.triggerCursorSwing(true, false);
        this.slashArcs.push({
          x: arenaX,
          y: arenaY,
          angle: baseAngle,
          length: 175,
          thickness: 13,
          color: skin.slashColor,
          glow: skin.slashGlow,
          isCrit: true,
          isWeakSpot: false,
          isSpirit: false,
          isHeavenly: false,
          life: 0,
          maxLife: 0.23,
        });
        this.checkMilestones(false);
        this.markUiDirty();
        return;
      }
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
        maxLife: 0.19,
      });
      return;
    }

    // Also cleave any overlapping little bosses right inside your blade swing!
    const preSlashLiveMonsters = this.monsters.filter((m) => m.hp > 0);
    const hitMonsters = this.monsters.filter((m) => {
      if (m.hp <= 0) return false;
      if (m === primaryTarget) return true;
      const cleaveR = this.arena.monsterRadius * m.scale * 1.15 + 36;
      return Math.hypot(arenaX - m.x, arenaY - m.y) <= cleaveR;
    });

    this.state.stats.totalSlashes += 1;

    // 1. Build Slash Combo!
    this.recordCombo(1, 2.4);
    const isFinisher = this.comboCount % 5 === 0;

    // 2. Check if the sword tip hit an active Weak Spot reticle on any struck monster!
    let anyWeakSpot = false;
    for (const m of hitMonsters) {
      const ws = m.weakSpot;
      if (ws) {
        const wsX = m.x + ws.offsetX * this.arena.monsterRadius * m.scale;
        const wsY = m.y + ws.offsetY * this.arena.monsterRadius * m.scale;
        if (Math.hypot(arenaX - wsX, arenaY - wsY) <= ws.radius + 34) {
          anyWeakSpot = true;
          m.weakSpot = null;
          this.state.stats.weakSpotsHit += 1;
          const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
          this.weakSpotCooldown = radarActive ? 0.5 : 2.6 + Math.random() * 1.4;
        }
      }
    }

    const isCrit = anyWeakSpot || Math.random() < this.getCritChance();
    if (isCrit) {
      this.state.stats.totalCrits += 1;
    }

    const finisherMult = isFinisher ? 1.85 : 1.0;

    let dmg =
      this.getSlashDamage() * damageScale * this.getComboMultiplier() * finisherMult;
    if (isCrit) {
      dmg *= this.getCritMultiplier();
    }
    if (anyWeakSpot) {
      dmg *= this.getWeakSpotMultiplier();
    }
    dmg = Math.max(1, Math.round(dmg));

    this.triggerCursorSwing(isCrit, isFinisher);
    sound.playSlash(isCrit, anyWeakSpot, isFinisher);

    const berserkActive = this.state.skills.berserker_blade.activeRemaining > 0;

    const arcLength =
      (isCrit ? 195 : 148) *
      (berserkActive ? 1.2 : 1) *
      (anyWeakSpot || isFinisher ? 1.15 : 1);

    this.slashArcs.push({
      x: arenaX,
      y: arenaY,
      angle: baseAngle,
      length: arcLength,
      thickness: isCrit ? 15 : 10,
      color: skin.slashColor,
      glow: skin.slashGlow,
      isCrit,
      isWeakSpot: anyWeakSpot,
      isSpirit: false,
      isHeavenly: false,
      life: 0,
      maxLife: isCrit ? 0.25 : 0.21,
    });

    // Twin X-Cleave on Weak Spot or 5th-Hit Finisher (matching equipped sword color!)
    if (anyWeakSpot || isFinisher) {
      this.slashArcs.push({
        x: arenaX,
        y: arenaY,
        angle: baseAngle + (anyWeakSpot || isFinisher ? Math.PI * 0.5 : 0.42),
        length: arcLength * 0.92,
        thickness: 12,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: anyWeakSpot,
        isSpirit: false,
        isHeavenly: false,
        life: 0,
        maxLife: 0.25,
      });
    }

    for (const m of hitMonsters) {
      const dx = arenaX - m.x;
      const dy = arenaY - m.y;
      const distToMonster = Math.hypot(dx, dy);
      const maxR = this.arena.monsterRadius * m.scale * 0.82;
      const hitX = distToMonster > maxR && distToMonster > 0.01 ? m.x + (dx / distToMonster) * maxR : arenaX;
      const hitY = distToMonster > maxR && distToMonster > 0.01 ? m.y + (dy / distToMonster) * maxR : arenaY;

      if (m.inAir && (isFinisher || anyWeakSpot)) {
        m.vy = Math.min(m.vy, -190);
      } else if (!m.inAir && isCrit && m.jumpCooldown > 0.15) {
        m.jumpCooldown = Math.max(0.06, m.jumpCooldown * 0.55);
      }

      m.wounds.push({
        offsetX: (hitX - m.x) / Math.max(1, this.arena.monsterRadius * m.scale),
        offsetY: (hitY - m.y) / Math.max(1, this.arena.monsterRadius * m.scale),
        angle: baseAngle,
        length: (isCrit ? 52 : 38) * m.scale,
        color: skin.slashColor,
        life: 0,
        maxLife: 0.2,
      });
      if (m.wounds.length > 8) {
        m.wounds.shift();
      }

      this.spawnHitParticles(
        hitX,
        hitY,
        skin.slashColor,
        anyWeakSpot ? 18 : isFinisher ? 14 : isCrit ? 11 : 7
      );

      if (m === primaryTarget) {
        const plunder = this.state.skills.golden_plunder;
        if (plunder && plunder.level > 0 && plunder.activeRemaining > 0) {
          const def = ACTIVE_SKILLS.find((s) => s.id === 'golden_plunder')!;
          const bonusGold = Math.max(1, Math.ceil(m.goldReward * def.getEffectValue(plunder.level)));
          this.spawnCoins(hitX, hitY, bonusGold, 2);
        } else if (anyWeakSpot) {
          const wsGold = Math.max(1, Math.ceil(m.goldReward * 0.3));
          this.spawnCoins(hitX, hitY, wsGold, 3);
        }
      }

      const finalClickDmg = this.applyBladeRunesToHit(
        m,
        dmg,
        isCrit,
        hitX,
        hitY,
        m === primaryTarget
      );
      this.applyDamageToMonster(
        finalClickDmg,
        hitX,
        hitY,
        isCrit,
        anyWeakSpot,
        baseAngle,
        true,
        isFinisher,
        m
      );
    }

    if (this.state.equippedSwordId === 'zenith') {
      const survivingFromWave = preSlashLiveMonsters.filter((m) => m.hp > 0);
      this.launchZenithBoomerangShockwave(
        arenaX,
        arenaY,
        baseAngle,
        damageScale,
        survivingFromWave.length > 0 ? survivingFromWave : undefined
      );
    }

    this.maybeQueueEchoSlash({
      x: arenaX,
      y: arenaY,
      angle: baseAngle,
      dmg: Math.max(1, Math.round(dmg * 0.75)),
      isGrandCurve: false,
    });

    this.markUiDirty();
  }

  private launchZenithBoomerangShockwave(
    originX: number,
    originY: number,
    fallbackAngle: number,
    damageScale = 1,
    candidateTargets?: MonsterInstance[]
  ): void {
    const pool = (candidateTargets ?? this.monsters).filter((m) => m && m.hp > 0);
    const sorted = [...pool].sort(
      (a, b) => Math.hypot(a.x - originX, a.y - originY) - Math.hypot(b.x - originX, b.y - originY)
    );

    let startX = originX;
    let startY = originY;
    let baseTargetX = originX + Math.cos(fallbackAngle) * 240;
    let baseTargetY = originY + Math.sin(fallbackAngle) * 240;
    let targetMonster: MonsterInstance | null = sorted[0] ?? null;

    if (sorted.length > 0) {
      const nearest = sorted[0];
      const nearDist = Math.hypot(nearest.x - originX, nearest.y - originY);
      const aimEnemy = nearDist < 52 && sorted.length >= 2 ? sorted[1] : nearest;
      targetMonster = aimEnemy;
      baseTargetX = aimEnemy.x;
      baseTargetY = aimEnemy.y;

      const adx = baseTargetX - originX;
      const ady = baseTargetY - originY;
      const adist = Math.hypot(adx, ady);
      const dirX = adist >= 12 ? adx / adist : Math.cos(fallbackAngle);
      const dirY = adist >= 12 ? ady / adist : Math.sin(fallbackAngle);

      // When slashing directly on top of a boss, pull the ellipse anchor back behind the cursor
      // so the full wide sweeping Terraria Zenith elliptical arc loops cleanly through the enemy!
      if (adist < 130) {
        const pullBack = 145 - adist * 0.5;
        startX = Math.max(20, Math.min(this.arena.width - 20, originX - dirX * pullBack));
        startY = Math.max(40, Math.min(this.arena.groundY - 10, originY - dirY * pullBack));
      }
    }

    // 50% of regular slash damage per shockwave hit (pierces all enemies & hits up to twice!)
    const baseHalfSlashDamage = Math.max(
      1,
      Math.round(this.getSlashDamage() * damageScale * this.getComboMultiplier() * 0.5)
    );

    sound.playZenithBoomerangLaunch();

    // Spawn twin elliptical zenith_arc boomerangs per swing (matching Terraria/src/entities/player.ts)!
    const baseColorIdx = Math.floor(Math.random() * ZENITH_ARC_COLORS.length);
    for (let k = 0; k < 2; k++) {
      if (this.zenithWaves.length >= 24) {
        this.zenithWaves.shift();
      }
      const pal =
        ZENITH_ARC_COLORS[(baseColorIdx + k * 2 + (Math.random() < 0.5 ? 1 : 0)) % ZENITH_ARC_COLORS.length];
      const sign = k === 0 ? 1 : -1;
      const arcOffset = sign * (34 + Math.random() * 62) * (this.swingDir >= 0 ? 1 : -1);
      const jitterX = (Math.random() - 0.5) * 32;
      const jitterY = (Math.random() - 0.5) * 32;

      this.zenithWaves.push({
        x: startX,
        y: startY,
        startX,
        startY,
        targetX: baseTargetX + jitterX,
        targetY: baseTargetY + jitterY,
        jitterX,
        jitterY,
        arcOffset,
        headingAngle: Math.atan2(baseTargetY - startY, baseTargetX - startX),
        radius: 28,
        baseHalfSlashDamage,
        age: 0,
        duration: 0.48,
        color: pal[0],
        accentColor: pal[1],
        targetMonster,
        history: [],
        hitMap: new Map(),
      });
    }
  }

  private distancePointToSegment(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): number {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
  }

  private updateZenithBoomerangWaves(dt: number): void {
    for (let i = this.zenithWaves.length - 1; i >= 0; i--) {
      const wave = this.zenithWaves[i];
      if (!wave) continue;
      const prevX = wave.x;
      const prevY = wave.y;
      wave.age += dt;
      const prog = wave.age / wave.duration;
      if (prog >= 1) {
        this.zenithWaves.splice(i, 1);
        continue;
      }

      // Record 12-point ribbon trail history (matching Terraria/src/entities/projectiles.ts:455-458)
      wave.history.push({ x: wave.x, y: wave.y });
      if (wave.history.length > 12) {
        wave.history.shift();
      }

      // Track live enemy target gently if still alive so jumping bosses get pierced cleanly on both passes
      if (wave.targetMonster && wave.targetMonster.hp > 0) {
        wave.targetX = wave.targetMonster.x + wave.jitterX;
        wave.targetY = wave.targetMonster.y + wave.jitterY;
      }

      // Dynamic origin blends smoothly toward cursor on return leg if cursor moved across the arena
      const originWeight =
        prog > 0.5 && this.cursorVisible && this.cursorX <= this.arena.width &&
        Math.hypot(wave.targetX - this.cursorX, wave.targetY - this.cursorY) >= 95
          ? (prog - 0.5) * 1.2
          : 0;
      const origX = wave.startX * (1 - originWeight) + this.cursorX * originWeight;
      const origY = wave.startY * (1 - originWeight) + this.cursorY * originWeight;

      // Exact Terraria repo elliptical boomerang sword arc: origin -> target -> origin!
      const theta = prog * Math.PI * 2;
      const midX = (origX + wave.targetX) * 0.5;
      const midY = (origY + wave.targetY) * 0.5;
      const dx = wave.targetX - origX;
      const dy = wave.targetY - origY;
      const angle = Math.atan2(dy, dx);
      const halfA = Math.max(85, Math.hypot(dx, dy) * 0.58);
      const halfB = wave.arcOffset || 75;

      const lx = -Math.cos(theta) * halfA;
      const ly = Math.sin(theta) * halfB;
      const nx = midX + lx * Math.cos(angle) - ly * Math.sin(angle);
      const ny = midY + lx * Math.sin(angle) + ly * Math.cos(angle);

      const vx = nx - prevX;
      const vy = ny - prevY;
      if (Math.hypot(vx, vy) > 0.25) {
        wave.headingAngle = Math.atan2(vy, vx);
      }
      wave.x = nx;
      wave.y = ny;

      // Spawn sparse glowing trail spark motes like projectiles.ts:480
      if (this.particles.length < 150 && Math.random() < 0.28) {
        this.particles.push({
          x: nx,
          y: ny,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45,
          gravity: 0,
          size: 3,
          color: wave.color,
          alpha: 0.85,
          life: 0,
          maxLife: 0.18,
          shape: 'spark',
          rotation: 0,
          vRot: 0,
        });
      }

      // Boomerang arcs also parry enemy dark projectiles / orbs & slice sky caches in flight!
      this.tryParryOrbsAndSliceMeteors(
        [
          { x: prevX, y: prevY },
          { x: wave.x, y: wave.y },
        ],
        wave.radius + 10
      );

      // Pierce ALL live monsters along the swept path; hit each enemy up to TWICE (once outbound, once return)!
      const isReturnPass = prog >= 0.5;
      const liveSnapshot = [...this.monsters];
      for (const m of liveSnapshot) {
        if (!m || m.hp <= 0) continue;
        const bodyReach =
          this.arena.monsterRadius * m.scale * (m.isRoaringTitan ? 1.15 : 0.92) + wave.radius;
        const segDist = this.distancePointToSegment(m.x, m.y, prevX, prevY, wave.x, wave.y);
        if (segDist > bodyReach) continue;

        const rec = wave.hitMap.get(m) ?? {
          outboundHit: false,
          returnHit: false,
          lastHitAge: -1,
        };

        if (!isReturnPass) {
          if (rec.outboundHit) continue;
          rec.outboundHit = true;
          rec.lastHitAge = wave.age;
          wave.hitMap.set(m, rec);
        } else {
          if (rec.returnHit || wave.age - rec.lastHitAge < 0.045) continue;
          rec.returnHit = true;
          rec.lastHitAge = wave.age;
          wave.hitMap.set(m, rec);
        }

        const isCrit = Math.random() < this.getCritChance();
        if (isCrit) {
          this.state.stats.totalCrits += 1;
        }
        const shockDmg = Math.max(
          1,
          Math.round(wave.baseHalfSlashDamage * (isCrit ? this.getCritMultiplier() : 1))
        );

        m.wounds.push({
          offsetX: Math.max(
            -0.65,
            Math.min(0.65, (wave.x - m.x) / Math.max(1, this.arena.monsterRadius * m.scale))
          ),
          offsetY: Math.max(
            -0.65,
            Math.min(0.45, (wave.y - m.y) / Math.max(1, this.arena.monsterRadius * m.scale))
          ),
          angle: wave.headingAngle,
          length: 44 * m.scale,
          color: wave.color,
          life: 0,
          maxLife: 0.2,
        });
        if (m.wounds.length > 8) {
          m.wounds.shift();
        }

        sound.playZenithBoomerangHit(isReturnPass);
        this.spawnHitParticles(
          (wave.x + m.x) * 0.5,
          (wave.y + m.y) * 0.5,
          wave.color,
          isCrit ? 8 : 5
        );
        this.applyDamageToMonster(
          shockDmg,
          wave.x,
          wave.y,
          isCrit,
          false,
          wave.headingAngle,
          true,
          false,
          m
        );
      }
    }
  }

  private updateStardustGuardian(dt: number): void {
    const g = this.stardustGuardian;
    const shouldBeActive = this.state.equippedSwordId === 'zenith';

    if (!shouldBeActive) {
      if (g.active) {
        this.spawnHitParticles(g.x, g.y, '#38bdf8', 8);
        g.active = false;
        g.spawnAlpha = 0;
        g.fists = [];
        g.afterimages = [];
      }
      return;
    }

    if (!g.active) {
      g.active = true;
      g.x = Math.max(54, Math.min(this.arena.width - 54, this.cursorX - 52));
      g.y = Math.max(82, Math.min(this.arena.groundY - 56, this.cursorY - 28));
      g.facingDir = 1;
      g.mode = 'guard';
      g.punchCooldown = 0.08;
      g.punchCount = 0;
      g.spawnAlpha = 0.1;
      g.fists = [];
      g.afterimages = [];
      this.spawnHitParticles(g.x, g.y, '#fde047', 10);
    }

    g.spawnAlpha = Math.min(1, g.spawnAlpha + dt * 4.2);

    // Age & prune dash afterimages
    for (let i = g.afterimages.length - 1; i >= 0; i--) {
      g.afterimages[i].age += dt;
      if (g.afterimages[i].age >= 0.18) {
        g.afterimages.splice(i, 1);
      }
    }

    // Age & move flying ORA-ORA energy fists
    for (let i = g.fists.length - 1; i >= 0; i--) {
      const f = g.fists[i];
      f.life += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.life >= f.maxLife) {
        g.fists.splice(i, 1);
      }
    }

    // Find live enemies (wait for The Titan to start rising & Roaring Knight's 5s entrance to finish!)
    const candidates = this.monsters.filter(
      (m) =>
        m &&
        m.hp > 0 &&
        (!m.isRoaringTitan || this.getTitanRiseProgress() > 0.12) &&
        (!m.isRoaringKnight || !this.roaringKnightIntro.active)
    );

    const refX =
      this.cursorVisible && this.cursorX <= this.arena.width
        ? this.cursorX
        : this.arena.width * 0.5;
    const refY =
      this.cursorVisible && this.cursorX <= this.arena.width
        ? this.cursorY
        : this.arena.groundY - 140;

    let target: MonsterInstance | null = null;
    if (candidates.length === 1) {
      // Only one enemy left — Stardust Guardian still rushes & pummels the lone survivor!
      target = candidates[0];
    } else if (candidates.length > 1) {
      // Compute how actively each enemy is currently being attacked by Zenith's lasers (zenithWaves)
      const laserPressure = new Map<MonsterInstance, number>();
      for (const m of candidates) {
        let pressure = 0;
        const reach =
          this.arena.monsterRadius * m.scale * (m.isRoaringTitan ? 1.15 : 0.95) + 42;
        for (const wave of this.zenithWaves) {
          if (wave.targetMonster === m) {
            pressure += 3;
          } else if (wave.hitMap.has(m)) {
            pressure += 2;
          } else if (Math.hypot(m.x - wave.x, m.y - wave.y) <= reach) {
            pressure += 1;
          }
        }
        laserPressure.set(m, pressure);
      }

      // Strictly prioritize enemies NOT currently being attacked by Zenith's lasers (pressure === 0);
      // if every enemy is currently touched by lasers, pick from the least-pressured tier!
      let minPressure = Infinity;
      for (const m of candidates) {
        const p = laserPressure.get(m) ?? 0;
        if (p < minPressure) minPressure = p;
      }
      const priorityPool = candidates.filter((m) => (laserPressure.get(m) ?? 0) === minPressure);

      // Among top-priority unattacked enemies, stick smoothly to current target or nearest to Guardian!
      let bestScore = Infinity;
      for (const m of priorityPool) {
        const distToGuardian = Math.hypot(m.x - g.x, m.y - g.y);
        const stickyBonus = g.currentTarget === m ? -95 : 0;
        const score = distToGuardian + stickyBonus;
        if (score < bestScore) {
          bestScore = score;
          target = m;
        }
      }
    }
    g.currentTarget = target;

    const bob = Math.sin(performance.now() * 0.0045) * 8;
    const prevX = g.x;
    const prevY = g.y;

    if (!target) {
      // Hover majestically behind & slightly above your Zenith sword cursor with arms crossed!
      g.mode = 'guard';
      const guardX = Math.max(52, Math.min(this.arena.width - 52, refX - 54));
      const guardY = Math.max(78, Math.min(this.arena.groundY - 56, refY - 30 + bob));
      const lerp = Math.min(1, dt * 8.5);
      g.x += (guardX - g.x) * lerp;
      g.y += (guardY - g.y) * lerp;
      if (Math.abs(refX - g.x) > 12) {
        g.facingDir = refX >= g.x ? 1 : -1;
      }
      return;
    }

    // Choose combat flank side beside the target enemy without clipping into arena edges
    const standoff =
      this.arena.monsterRadius * target.scale * (target.isRoaringTitan ? 0.58 : 0.76) + 46;
    let flankSide = g.x <= target.x ? -1 : 1;
    if (target.x - standoff < 52) flankSide = 1;
    else if (target.x + standoff > this.arena.width - 52) flankSide = -1;

    const targetCenterY = target.isRoaringTitan ? this.arena.groundY - 175 : target.y;
    const goalX = Math.max(48, Math.min(this.arena.width - 48, target.x + flankSide * standoff));
    const goalY = Math.max(74, Math.min(this.arena.groundY - 54, targetCenterY - 8 + bob));

    const distToGoal = Math.hypot(goalX - g.x, goalY - g.y);
    const rushLerp = Math.min(1, dt * (target.isRoaringKnight ? 18.5 : 12.5));
    g.x += (goalX - g.x) * rushLerp;
    g.y += (goalY - g.y) * rushLerp;
    g.facingDir = target.x >= g.x ? 1 : -1;

    const stepMoved = Math.hypot(g.x - prevX, g.y - prevY);
    if (stepMoved > 5.5 && g.afterimages.length < 4) {
      g.afterimages.push({
        x: prevX,
        y: prevY,
        facingDir: g.facingDir,
        isBarrage: distToGoal < 75,
        age: 0,
      });
    }

    if (distToGoal > 78) {
      g.mode = 'rush';
      return;
    }

    // Within Stand range: unleash Terraria 1.4 rapid-fire ORA-ORA Stardust Punch Barrage!
    g.mode = 'barrage';
    g.punchCooldown -= dt;
    if (g.punchCooldown <= 0) {
      g.punchCooldown = 0.085;
      g.punchCount += 1;

      const aimX = target.x;
      const aimY = targetCenterY + (Math.random() - 0.5) * 32;
      const baseAng = Math.atan2(aimY - g.y, aimX - g.x);

      // Spawn 2 translucent streaking astral fists per barrage tick!
      for (let k = 0; k < 2; k++) {
        if (g.fists.length >= 14) {
          g.fists.shift();
        }
        const spreadY = (k === 0 ? -1 : 1) * (6 + Math.random() * 14);
        const startFx = g.x + g.facingDir * 18;
        const startFy = g.y - 4 + spreadY;
        const fistAng = Math.atan2(aimY + spreadY * 0.5 - startFy, aimX - startFx);
        const spd = 620 + Math.random() * 160;
        g.fists.push({
          x: startFx,
          y: startFy,
          vx: Math.cos(fistAng) * spd,
          vy: Math.sin(fistAng) * spd,
          angle: fistAng,
          life: 0,
          maxLife: 0.14,
          isGoldAccent: (g.punchCount + k) % 3 === 0,
        });
      }

      // Guardian punches can also deflect incoming Boss Orbs / Dark Projectiles near its fists!
      this.tryParryOrbsAndSliceMeteors(
        [{ x: g.x + g.facingDir * 30, y: g.y }],
        58
      );

      const isCrit = Math.random() < this.getCritChance();
      const punchDmg = Math.max(
        1,
        Math.round(
          this.getSlashDamage() *
            0.18 *
            this.getComboMultiplier() *
            (isCrit ? this.getCritMultiplier() : 1)
        )
      );

      const hitX = target.x - g.facingDir * Math.min(28, this.arena.monsterRadius * 0.25);
      const hitY = aimY;
      if (this.particles.length < 155) {
        this.spawnHitParticles(
          hitX,
          hitY,
          g.punchCount % 3 === 0 ? '#fde047' : '#38bdf8',
          2
        );
      }

      // Every 12th punch (~1s) triggers a Stardust Starburst shockwave splashing nearby enemies!
      if (g.punchCount % 12 === 0) {
        this.particles.push({
          x: hitX,
          y: hitY,
          vx: 0,
          vy: 0,
          gravity: 0,
          size: 16,
          color: g.punchCount % 24 === 0 ? '#fde047' : '#38bdf8',
          alpha: 0.88,
          life: 0,
          maxLife: 0.24,
          shape: 'ring',
          rotation: 0,
          vRot: 0,
        });
        const splashDmg = Math.max(1, Math.round(this.getSlashDamage() * 0.35));
        const others = [...this.monsters];
        for (const other of others) {
          if (other && other !== target && other.hp > 0 && Math.hypot(other.x - hitX, other.y - hitY) <= 165) {
            this.applyDamageToMonster(splashDmg, other.x, other.y, false, false, baseAng, false, false, other);
          }
        }
      }

      this.applyDamageToMonster(
        punchDmg,
        hitX,
        hitY,
        isCrit,
        false,
        baseAng,
        false,
        false,
        target
      );
    }
  }

  private applyDamageToMonster(
    amount: number,
    _hitX: number,
    _hitY: number,
    isCrit: boolean,
    isWeakSpot: boolean,
    slashAngle: number,
    isManualSlash = false,
    isFinisher = false,
    targetMonster?: MonsterInstance
  ): void {
    const m = targetMonster ?? this.monsters[0];
    if (!m || m.hp <= 0) return;
    if (m.isRoaringKnight && this.roaringKnightIntro.active) return;

    m.hp = Math.max(0, m.hp - amount);
    if (isManualSlash) {
      const flashDuration = isWeakSpot || isFinisher || isCrit ? 0.12 : 0.085;
      m.hitFlash = Math.max(m.hitFlash, flashDuration);
      if (this.state.equippedSwordId === 'crimson_katana') {
        m.taggedByCrimsonKatana = true;
      }
    }
    m.hurtTimer = isManualSlash ? 0.2 : 0;
    const push =
      (isManualSlash
        ? isWeakSpot
          ? 18
          : isFinisher
            ? 14
            : isCrit
              ? 11
              : 6
        : 3) * (m.isRoaringTitan ? 0.45 : m.isRoaringKnight ? 0.6 : 1);
    m.recoilX = Math.cos(slashAngle) * push * 0.5 + (Math.random() - 0.5) * push;
    m.recoilY = -Math.abs(Math.sin(slashAngle)) * push * 0.4 - (isManualSlash ? 3 : 1);
    m.squash =
      (isManualSlash ? (isWeakSpot ? 0.18 : isCrit ? 0.14 : 0.08) : 0.03) *
      (m.isRoaringTitan ? 0.28 : m.isRoaringKnight ? 0.45 : 1);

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
    if (m.isBoss && m.hp > 0) {
      const hpRatio = m.hp / Math.max(1, m.maxHp);
      const thresholds = [0.75, 0.5, 0.25];
      while (
        m.armorStagesBroken < thresholds.length &&
        hpRatio <= thresholds[m.armorStagesBroken]
      ) {
        m.armorStagesBroken += 1;
        this.triggerBossArmorBreak(m, isManualSlash);
      }
    }

    if (m.hp <= 0) {
      this.onMonsterSlain(m, slashAngle, isManualSlash);
    }
  }

  private spawnTitanRoarShockwaves(
    rx: number,
    ry: number,
    count = 4,
    initialDelay = 0.14
  ): void {
    const colors = ['#ffffff', '#38bdf8', '#ffffff', '#bae6fd'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: rx,
        y: ry,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: 14,
        color: colors[i % colors.length],
        alpha: 0.92,
        life: -(initialDelay + i * 0.17),
        maxLife: 0.48,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private spawnTitanDarkProjectileVolley(
    boss: MonsterInstance,
    count: number,
    radialBurst = false
  ): void {
    const maxOrbs = 26;
    const starY = Math.max(115, this.arena.groundY - 205);
    const shoulderY = Math.max(150, this.arena.groundY - 88);
    const shoulderSpan = Math.min(148, this.arena.width * 0.16);
    const origins = [
      { x: boss.x, y: starY },
      { x: boss.x - shoulderSpan, y: shoulderY },
      { x: boss.x + shoulderSpan, y: shoulderY },
      { x: this.arena.width * (0.14 + Math.random() * 0.72), y: 74 + Math.random() * 24 },
    ];

    for (let i = 0; i < count; i++) {
      if (this.bossOrbs.length >= maxOrbs) break;
      const orig = radialBurst
        ? { x: boss.x, y: starY }
        : origins[(i + Math.floor(this.darkFountain.age * 5)) % origins.length];

      let vx: number;
      let vy: number;
      const speed = 205 + Math.random() * 115;

      if (radialBurst) {
        const frac = count <= 1 ? 0.5 : i / (count - 1);
        const ang = Math.PI * (0.12 + frac * 0.76); // downward fan across the entire arena!
        vx = Math.cos(ang) * speed * 1.1;
        vy = Math.sin(ang) * speed * 0.95;
      } else {
        const laneFrac =
          count <= 1
            ? 0.12 + Math.random() * 0.76
            : Math.min(0.92, Math.max(0.08, (i + 0.5) / count + (Math.random() - 0.5) * 0.18));
        const targetX = this.arena.width * laneFrac;
        const targetY = this.arena.groundY - 16 - Math.random() * 110;
        const dx = targetX - orig.x;
        const dy = Math.max(55, targetY - orig.y);
        const dist = Math.max(1, Math.hypot(dx, dy));
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
      }

      this.bossOrbs.push({
        x: orig.x,
        y: orig.y,
        vx,
        vy,
        radius: 15 + (i % 3) * 2,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#38bdf8' : '#cbd5e1',
        coreColor: '#040408',
        parried: false,
        age: 0,
        isDarkProjectile: true,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private triggerBossArmorBreak(m: MonsterInstance, isManualSlash = false): void {
    const mx = m.x;
    const my = m.y;
    const burstGold = Math.max(2, Math.ceil(m.goldReward * 0.35));
    sound.playArmorBreak();
    if (isManualSlash) {
      m.hitFlash = Math.max(m.hitFlash, 0.14);
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, 12);
    this.spawnDeathExplosion(mx, my, '#ffe44d', m.eyeColor, 18);
    this.spawnCoins(mx, my, burstGold, 7);

    // On every Titan Armor Break (75%, 50%, 25% HP), unleash a radial Dark Starburst projectile ring!
    if (m.isRoaringTitan) {
      this.spawnTitanDarkProjectileVolley(m, 6, true);
    }

    if (m.isRoaringKnight) {
      this.spawnKnightGrayProjectileVolley(m, 9, true);
      if (m.armorStagesBroken === 2) {
        this.blackExplosion = {
          active: true,
          x: mx,
          y: my,
          age: 0.12,
          duration: 0.78,
        };
        sound.playBlackExplosion();
        this.shakeIntensity = Math.max(this.shakeIntensity, 22);
      }
    }

    // At 50% HP, The Titan unleashes a furious mid-fight Deltarune enrage shriek!
    if (m.isRoaringTitan && m.armorStagesBroken === 2) {
      sound.playTitanScream(1.16, 0, 0.56);
      this.shakeIntensity = Math.max(this.shakeIntensity, 20);
      this.spawnTitanRoarShockwaves(mx, Math.max(120, this.arena.groundY - 205), 3, 0);
    }
  }

  private spawnIntroImplosionMotes(cx: number, cy: number, count: number, radius = 190): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) break;
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dist = radius * (0.68 + Math.random() * 0.42);
      const travelSec = 0.34 + Math.random() * 0.16;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist * 0.78;
      this.particles.push({
        x: px,
        y: py,
        vx: (cx - px) / travelSec,
        vy: (cy - py) / travelSec,
        gravity: 0,
        size: 3.5 + Math.random() * 3,
        color: i % 3 === 0 ? '#cbd5e1' : i % 3 === 1 ? '#64748b' : '#020206',
        alpha: 0.95,
        life: 0,
        maxLife: travelSec,
        shape: 'shard',
        rotation: ang,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private spawnIntroPhantomBlitz(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    pitch: number
  ): void {
    sound.playKnightRiftSlash(pitch);
    this.shakeIntensity = Math.max(this.shakeIntensity, 16);
    this.roaringKnightIntro.slashLines.push({
      x0,
      y0,
      x1,
      y1,
      age: 0,
      maxAge: 1.55,
    });

    // Streak 7 high-speed dark clones of The Roaring Knight along the blitz trajectory!
    const steps = 7;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lean = Math.max(-0.18, Math.min(0.18, dx * 0.0005));
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1);
      this.roaringKnightClones.unshift({
        x: x0 + dx * u,
        y: y0 + dy * u,
        vx: (dx / Math.max(1, Math.hypot(dx, dy))) * 95,
        vy: (dy / Math.max(1, Math.hypot(dx, dy))) * 65 - 12,
        scale: 0.72,
        squash: -0.1,
        lean,
        age: (1 - u) * 0.16,
        maxAge: 0.56,
      });
    }
    while (this.roaringKnightClones.length > 24) {
      this.roaringKnightClones.pop();
    }
  }

  public summonRoaringKnightFromBlackExplosion(rawX: number, rawY: number): void {
    // Center the 5-second Black-Knife singularity & climax Black Explosion prominently in the arena sky!
    const centerX = Math.round(
      this.arena.width * 0.5 +
        Math.max(-90, Math.min(90, (rawX - this.arena.width * 0.5) * 0.35))
    );
    const minY = Math.max(142, Math.round(this.arena.height * 0.24));
    const maxY = Math.max(minY + 24, Math.round(this.arena.groundY - 120));
    const centerY = Math.max(
      minY,
      Math.min(maxY, Math.round(this.arena.groundY - 148))
    );

    this.groundCrack = null;
    this.bossOrbs = [];
    this.bossTimer = 0;
    this.bossOrbCooldown = 0.28;
    this.roaringKnightClones = [];
    this.knightCloneAccum = 0;
    this.knightVolleyParity = 0;
    this.blackExplosion.active = false;
    this.bannerTimer = 0;

    // Begin the 5.0-second cinematic Black Knife entrance synchronized to BlackKnifeTobyFox.m4a's 6-bar intro!
    this.roaringKnightIntro = {
      active: true,
      x: centerX,
      y: centerY,
      originX: Math.round(rawX),
      originY: Math.round(rawY),
      age: 0,
      duration: GameEngine.ROARING_KNIGHT_INTRO_SEC,
      cueStep: 1,
      slashLines: [
        {
          x0: Math.round(rawX),
          y0: Math.round(rawY),
          x1: centerX,
          y1: centerY,
          age: 0,
          maxAge: 1.35,
        },
        {
          x0: centerX,
          y0: Math.max(48, centerY - 118),
          x1: centerX,
          y1: Math.min(this.arena.groundY - 18, centerY + 118),
          age: 0,
          maxAge: 2.1,
        },
      ],
    };

    sound.startRoaringKnightMusic();
    sound.playKnightRiftSlash(0.92);
    this.shakeIntensity = Math.max(this.shakeIntensity, 14);
    this.spawnIntroImplosionMotes(centerX, centerY, 22, 200);

    const stage = this.state.stage;
    const baseHp = getMonsterBaseHp(stage);
    const bossHpRed = Math.min(0.6, this.getArtifactEffect('bossHpReduction'));
    const knightMaxHp = Math.max(
      500,
      Math.round(baseHp * 22 * (1 - bossHpRed * 0.5))
    );
    const knightGold = Math.max(
      100,
      Math.ceil(getMonsterBaseGold(baseHp, stage) * this.getGoldMultiplier() * 26)
    );

    const scale = 0.72;

    const knightUnit: MonsterInstance = {
      name: 'The Roaring Knight',
      epithet: `Stage ${stage} Black Knife Sovereign`,
      archetype: 'roaring_knight',
      x: centerX,
      y: centerY,
      vx: 0,
      vy: 0,
      inAir: true,
      jumpCooldown: 0.25,
      crouchTimer: 0,
      usedMidAirHop: false,
      hp: knightMaxHp,
      maxHp: knightMaxHp,
      goldReward: knightGold,
      isBoss: true,
      isMajorBoss: true,
      isMimic: false,
      isRoaringKnight: true,
      spawnStage: stage,
      primaryColor: '#030307',
      secondaryColor: '#94a3b8',
      eyeColor: '#ffffff',
      auraColor: '#94a3b8',
      scale,
      seed: stage * 157 + 19,
      hitFlash: 0,
      hurtTimer: 0,
      stunTimer: 0,
      recoilX: 0,
      recoilY: 0,
      squash: 0,
      spawnAnim: 0,
      armorStagesBroken: 0,
      wounds: [],
      weakSpot: null,
    };

    this.monsters = [knightUnit];
    this.fallbackMonster = knightUnit;
    this.weakSpotCooldown = 5.8;
    this.markUiDirty();
  }

  private updateRoaringKnightIntro(rawDt: number): void {
    const intro = this.roaringKnightIntro;
    if (!intro.active) return;

    const syncedTime = sound.getSyncedBlackKnifeTime();
    if (
      syncedTime !== null &&
      syncedTime >= intro.age - 0.05 &&
      syncedTime < intro.duration + 0.6
    ) {
      intro.age = Math.max(intro.age + rawDt * 0.5, syncedTime);
    } else {
      intro.age += rawDt;
    }

    for (let i = intro.slashLines.length - 1; i >= 0; i--) {
      intro.slashLines[i].age += rawDt;
      if (intro.slashLines[i].age >= intro.slashLines[i].maxAge) {
        intro.slashLines.splice(i, 1);
      }
    }

    const cx = intro.x;
    const cy = intro.y;
    const age = intro.age;
    const spanX = Math.min(265, Math.round(this.arena.width * 0.31));
    const spanY = Math.min(108, Math.round((this.arena.groundY - 90) * 0.28));

    // Continuous subtle dark suction motes during Acts I-III (0.00s..4.05s)
    if (age < 4.05 && Math.random() < rawDt * 18) {
      this.spawnIntroImplosionMotes(cx, cy, 2, 165 + age * 22);
    }

    // 0.80s (Bar 2): Diagonal Reality Rift X-Tear!
    if (intro.cueStep === 1 && age >= 0.8) {
      intro.cueStep = 2;
      sound.playKnightRiftSlash(1.06);
      this.shakeIntensity = Math.max(this.shakeIntensity, 15);
      intro.slashLines.push(
        {
          x0: cx - Math.round(spanX * 0.62),
          y0: cy - Math.round(spanY * 0.85),
          x1: cx + Math.round(spanX * 0.62),
          y1: cy + Math.round(spanY * 0.85),
          age: 0,
          maxAge: 1.75,
        },
        {
          x0: cx + Math.round(spanX * 0.62),
          y0: cy - Math.round(spanY * 0.85),
          x1: cx - Math.round(spanX * 0.62),
          y1: cy + Math.round(spanY * 0.85),
          age: 0,
          maxAge: 1.75,
        }
      );
      this.spawnIntroImplosionMotes(cx, cy, 18, 210);
    }

    // 1.65s (Bar 3): Phantom Dark-Clone Blitz #1 (Top-Left -> Bottom-Right)!
    if (intro.cueStep === 2 && age >= 1.65) {
      intro.cueStep = 3;
      this.spawnIntroPhantomBlitz(cx - spanX, cy - spanY, cx + spanX, cy + spanY * 0.8, 1.16);
    }

    // 2.05s: Phantom Dark-Clone Blitz #2 (Top-Right -> Bottom-Left)!
    if (intro.cueStep === 3 && age >= 2.05) {
      intro.cueStep = 4;
      this.spawnIntroPhantomBlitz(cx + spanX, cy - spanY * 0.85, cx - spanX, cy + spanY * 0.85, 1.25);
    }

    // 2.45s (Bar 4): Phantom Dark-Clone Blitz #3 (Wide Horizontal Black-Knife Cleave)!
    if (intro.cueStep === 4 && age >= 2.45) {
      intro.cueStep = 5;
      this.spawnIntroPhantomBlitz(
        Math.max(48, cx - Math.round(spanX * 1.18)),
        cy + 14,
        Math.min(this.arena.width - 48, cx + Math.round(spanX * 1.18)),
        cy - 14,
        1.34
      );
    }

    // 2.85s: Phantom Dark-Clone Blitz #4 (Steep Skyward-to-Abyss Plunge)!
    if (intro.cueStep === 5 && age >= 2.85) {
      intro.cueStep = 6;
      this.spawnIntroPhantomBlitz(
        cx + Math.round(spanX * 0.36),
        Math.max(54, cy - Math.round(spanY * 1.25)),
        cx - Math.round(spanX * 0.36),
        Math.min(this.arena.groundY - 24, cy + Math.round(spanY * 1.18)),
        1.45
      );
    }

    // 3.35s (Bar 5): Unstable Singularity Charge, Watching Visor Glint & Violent Vacuum Implosion!
    if (intro.cueStep === 6 && age >= 3.35) {
      intro.cueStep = 7;
      sound.playKnightSingularityImplode();
      this.spawnIntroImplosionMotes(cx, cy, 34, 240);
    }

    if (age >= 3.35 && age < GameEngine.ROARING_KNIGHT_EXPLOSION_SEC) {
      const chargeProg = (age - 3.35) / (GameEngine.ROARING_KNIGHT_EXPLOSION_SEC - 3.35);
      this.shakeIntensity = Math.max(this.shakeIntensity, 6 + chargeProg * 11);
    }

    // 4.25s (Bar 6 Climax): COLOSSAL ARENA-WIDE BLACK EXPLOSION + THE ROARING KNIGHT REVEAL!
    if (intro.cueStep === 7 && age >= GameEngine.ROARING_KNIGHT_EXPLOSION_SEC) {
      intro.cueStep = 8;
      this.blackExplosion = {
        active: true,
        x: cx,
        y: cy,
        age: 0,
        duration: 1.05,
      };
      sound.playBlackExplosion();
      this.shakeIntensity = Math.max(this.shakeIntensity, 34);

      const ringColors = ['#020205', '#cbd5e1', '#020205', '#94a3b8', '#020205'];
      for (let rIdx = 0; rIdx < ringColors.length; rIdx++) {
        this.particles.push({
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          gravity: 0,
          size: 14 + rIdx * 9,
          color: ringColors[rIdx],
          alpha: 0.96,
          life: -(rIdx * 0.07),
          maxLife: 0.54,
          shape: 'ring',
          rotation: 0,
          vRot: 0,
        });
      }
      for (let i = 0; i < 64; i++) {
        if (this.particles.length > 245) break;
        const ang = (i / 64) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const spd = 115 + Math.random() * 390;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          gravity: 150,
          size: 5 + Math.random() * 6.5,
          color: i % 4 === 0 ? '#cbd5e1' : i % 4 === 2 ? '#475569' : '#020206',
          alpha: 1,
          life: 0,
          maxLife: 0.52 + Math.random() * 0.36,
          shape: 'shard',
          rotation: ang,
          vRot: (Math.random() - 0.5) * 14,
        });
      }

      // Fan 8 dark afterimage clones radially outward from the Black Explosion heart!
      for (let c = 0; c < 8; c++) {
        const ang = (c / 8) * Math.PI * 2;
        this.roaringKnightClones.push({
          x: cx + Math.cos(ang) * 12,
          y: cy + Math.sin(ang) * 9,
          vx: Math.cos(ang) * 155 + 45,
          vy: Math.sin(ang) * 115 - 15,
          scale: 0.72,
          squash: 0,
          lean: 0,
          age: 0.04,
          maxAge: 0.62,
        });
      }

      this.showBanner(
        'THE ROARING KNIGHT',
        'Emerged from the Black Explosion - Defeat It!',
        '#cbd5e1',
        2.7
      );
      this.markUiDirty();
    }

    // 5.00s (Bar 7 Main Beat Drop in BlackKnifeTobyFox.m4a): Unleash radial Gray Starburst & launch into combat!
    if (age >= intro.duration) {
      intro.active = false;
      intro.slashLines = [];
      const knight = this.monsters.find((m) => m && m.hp > 0 && m.isRoaringKnight);
      if (knight) {
        const launchDir = Math.random() < 0.5 ? -1 : 1;
        knight.vx = launchDir * 620;
        knight.vy = -125;
        knight.jumpCooldown = 0.34;
        knight.spawnAnim = 1;
        this.spawnKnightGrayProjectileVolley(knight, 10, true);
        this.bossOrbCooldown = 0.28;
      }
      this.markUiDirty();
    }
  }

  private spawnKnightGrayProjectileVolley(
    boss: MonsterInstance,
    count: number,
    radialBurst = false
  ): void {
    const maxOrbs = 30;
    this.knightVolleyParity = (this.knightVolleyParity + 1) % 3;

    const bladeOrigin = {
      x: Math.max(36, Math.min(this.arena.width - 36, boss.x - 26)),
      y: Math.max(64, Math.min(this.arena.groundY - 36, boss.y + 4)),
    };
    const latestClone = this.roaringKnightClones[0];
    const cloneOrigin = latestClone
      ? {
          x: Math.max(36, Math.min(this.arena.width - 36, latestClone.x + 16)),
          y: Math.max(64, Math.min(this.arena.groundY - 36, latestClone.y)),
        }
      : {
          x: Math.max(36, Math.min(this.arena.width - 36, boss.x + 30)),
          y: Math.max(64, Math.min(this.arena.groundY - 36, boss.y - 12)),
        };
    const skyOrigin = {
      x: this.arena.width * (0.14 + Math.random() * 0.72),
      y: 72 + Math.random() * 26,
    };

    const origins = [bladeOrigin, cloneOrigin, skyOrigin];

    for (let i = 0; i < count; i++) {
      if (this.bossOrbs.length >= maxOrbs) break;

      const orig = radialBurst
        ? {
            x: Math.max(40, Math.min(this.arena.width - 40, boss.x)),
            y: Math.max(68, Math.min(this.arena.groundY - 40, boss.y)),
          }
        : origins[(i + this.knightVolleyParity) % origins.length];

      const speed = 215 + Math.random() * 110;
      let vx: number;
      let vy: number;

      if (radialBurst) {
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + 0.18;
        vx = Math.cos(ang) * speed * 1.08;
        vy = Math.sin(ang) * speed * 0.92;
        if (orig.y < 140 && vy < 35) {
          vy = Math.abs(vy) + 55;
        } else if (orig.y > this.arena.groundY - 90 && vy > -20) {
          vy = -Math.abs(vy) - 45;
        }
      } else {
        const laneFrac =
          count <= 1
            ? 0.15 + Math.random() * 0.7
            : Math.min(0.92, Math.max(0.08, (i + 0.5) / count + (Math.random() - 0.5) * 0.16));
        const aimX =
          i === 0 && this.cursorVisible && this.cursorX > 20 && this.cursorX < this.arena.width - 20
            ? this.cursorX + (Math.random() - 0.5) * 70
            : this.arena.width * laneFrac;
        const aimY =
          i === 0 && this.cursorVisible && this.cursorY > 75 && this.cursorY < this.arena.groundY - 12
            ? this.cursorY + (Math.random() - 0.5) * 55
            : 135 + Math.random() * Math.max(70, this.arena.groundY - 175);
        let dx = aimX - orig.x;
        let dy = aimY - orig.y;
        if (Math.hypot(dx, dy) < 75) {
          dx = orig.x < this.arena.width * 0.5 ? 180 : -180;
          dy = 85;
        }
        const dist = Math.max(1, Math.hypot(dx, dy));
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
      }

      // 100% GRAY deflectable Deltarune dark-star projectiles!
      this.bossOrbs.push({
        x: orig.x,
        y: orig.y,
        vx,
        vy,
        radius: 15 + (i % 3) * 2,
        color: '#94a3b8',
        coreColor: '#040408',
        parried: false,
        age: 0,
        isDarkProjectile: true,
        isGrayKnightProjectile: true,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public getSecretBossRelicDrop(round = this.state.stage, isRoaringKnight = false): number {
    const cleanRound = Math.max(1, Math.floor(round));
    const baseRoundRelics =
      cleanRound * 1.4 + Math.pow(cleanRound, 1.52) * (isRoaringKnight ? 0.72 : 0.65);
    const relicMult = 1 + this.getArtifactEffect('relicBonus');
    return Math.max(5, Math.ceil(baseRoundRelics * relicMult));
  }

  private onMonsterSlain(
    slain: MonsterInstance,
    killingSlashAngle: number,
    isManualKill = false
  ): void {
    const idx = this.monsters.indexOf(slain);
    if (idx !== -1) {
      this.monsters.splice(idx, 1);
    }
    this.fallbackMonster = slain;

    const killX = slain.x;
    const killY = slain.y;
    this.state.stats.monstersSlain += 1;
    if (slain.isBoss) {
      this.state.stats.bossesSlain += 1;
    }
    this.state.bestiaryKills[slain.archetype] =
      (this.state.bestiaryKills[slain.archetype] ?? 0) + 1;

    // Cinderbrand Rune death blast: scorching shockwave onto nearby monsters!
    if ((slain.burnTimer ?? 0) > 0 && (this.state.runeLevels?.cinderburn ?? 0) > 0) {
      const blastDmg = Math.max(1, Math.round((slain.burnDps ?? 1) * 1.8));
      this.particles.push({
        x: killX,
        y: killY,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: 28,
        color: '#fb923c',
        alpha: 0.85,
        life: 0,
        maxLife: 0.28,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
      const nearby = [...this.monsters];
      for (const other of nearby) {
        if (other.hp > 0 && Math.hypot(other.x - killX, other.y - killY) <= 185) {
          other.burnTimer = 2.5;
          other.burnDps = slain.burnDps;
          this.applyDamageToMonster(blastDmg, other.x, other.y, false, false, 0, false, false, other);
        }
      }
    }

    sound.playMonsterKill(slain.isBoss);
    this.shakeIntensity = Math.max(this.shakeIntensity, slain.isBoss ? 18 : 6);

    // Add split/dissolve ghost animation at exact kill coordinates!
    this.dyingGhosts.push({
      monster: { ...slain, weakSpot: null, wounds: [] },
      x: killX,
      y: killY,
      radius: this.arena.monsterRadius,
      progress: 0,
      slashAngle: killingSlashAngle,
    });

    const killedWithCrimsonKatanaTrigger =
      this.state.stage > 100 &&
      this.state.equippedSwordId === 'crimson_katana' &&
      (isManualKill || Boolean(slain.taggedByCrimsonKatana)) &&
      !slain.isRoaringTitan &&
      !slain.isRoaringKnight &&
      !this.darkFountain.active &&
      !this.isRoaringKnightActive();

    // Death burst particles (pure pitch-black & slate-gray detonation when summoning The Roaring Knight!)
    this.spawnDeathExplosion(
      killX,
      killY,
      killedWithCrimsonKatanaTrigger ? '#020205' : slain.primaryColor,
      killedWithCrimsonKatanaTrigger ? '#64748b' : slain.eyeColor,
      slain.isBoss || killedWithCrimsonKatanaTrigger ? 42 : 14
    );

    // Generous shower of bouncing gold coins & cyan gems!
    const coinCount =
      slain.isRoaringTitan || slain.isRoaringKnight
        ? 24
        : slain.isBoss
          ? 18
          : slain.isMimic
            ? 9
            : 4;
    this.spawnCoins(killX, killY, slain.goldReward, coinCount);

    // Defeating The Roaring Knight stops BlackKnifeTobyFox.m4a, drops round-scaled Boss Relics, and resumes the hunt!
    if (slain.isRoaringKnight) {
      sound.stopRoaringKnightMusic();
      sound.playRoaringKnightDefeat();
      this.roaringKnightClones = [];
      this.roaringKnightIntro.active = false;
      this.roaringKnightIntro.slashLines = [];
      this.bossOrbs = [];
      this.blackExplosion = {
        active: true,
        x: killX,
        y: killY,
        age: 0.14,
        duration: 0.75,
      };
      const roundNum = slain.spawnStage ?? this.state.stage;
      const knightRelics = this.getSecretBossRelicDrop(roundNum, true);
      this.state.relics += knightRelics;
      this.state.totalRelicsEarned += knightRelics;
      this.checkMilestones(false);
      this.spawnEncounter(false);
      this.showBanner(
        'ROARING KNIGHT DEFEATED',
        `The Knight Fled! +${formatNumber(knightRelics)} Boss Relics`,
        '#cbd5e1',
        2.8
      );
      this.saveState();
      this.markUiDirty();
      return;
    }

    // Above Stage 100 + killing an enemy with Crimson Moon Katana -> The Roaring Knight bursts out of a Black Explosion!
    if (killedWithCrimsonKatanaTrigger) {
      this.summonRoaringKnightFromBlackExplosion(killX, killY);
      this.checkMilestones(false);
      this.saveState();
      this.markUiDirty();
      return;
    }

    // Defeating the Deltarune Roaring Titan seals the Dark Fountain and drops round-scaled Boss Relics!
    if (slain.isRoaringTitan) {
      this.darkFountain.active = false;
      this.darkFountain.openTimer = 0;
      this.groundCrack = null;
      const roundNum = slain.spawnStage ?? this.state.stage;
      const titanRelics = this.getSecretBossRelicDrop(roundNum, false);
      this.state.relics += titanRelics;
      this.state.totalRelicsEarned += titanRelics;
      this.spawnTitanRoarShockwaves(killX, Math.max(120, this.arena.groundY - 250), 3, 0);
      sound.playTitanSeal();
      this.checkMilestones(false);
      this.spawnEncounter(false);
      this.showBanner(
        'DARK FOUNTAIN SEALED',
        `Stage ${roundNum} Titan Fell! +${formatNumber(titanRelics)} Boss Relics`,
        '#aef7cf',
        2.8
      );
      this.saveState();
      this.markUiDirty();
      return;
    }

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

    // Only advance to the next wave (or Stage Final Boss) once ALL monsters in this wave are slain!
    if (this.monsters.length > 0) {
      this.checkMilestones(false);
      this.markUiDirty();
      return;
    }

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

    this.checkMilestones(false);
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
      const unlockedByLevel =
        skin.unlockSwordLevel > 0 && this.state.highestSwordLevel >= skin.unlockSwordLevel;
      const unlockedByStage = this.state.highestStage >= skin.unlockStage;
      if (unlockedByLevel || unlockedByStage) {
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

  public getRuneCost(def: BladeRuneDef): number {
    const cur = this.state.runeLevels?.[def.id] ?? 0;
    return getRuneUpgradeCost(def, cur);
  }

  public buyOrUpgradeRune(runeId: BladeRuneId): boolean {
    const def = BLADE_RUNES.find((r) => r.id === runeId);
    if (!def) return false;
    if (this.state.swordLevel < def.unlockSwordLevel) return false;
    const cur = this.state.runeLevels[runeId] ?? 0;
    if (cur >= def.maxLevel) return false;

    const cost = this.getRuneCost(def);
    if (this.state.gold < cost) return false;

    this.state.gold -= cost;
    this.state.runeLevels[runeId] = cur + 1;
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
      // Instant colossal overhead sky-blade strike cleaving the Boss or little-boss pack!
      st.cooldownRemaining = cd;
      const skin = this.getEquippedSwordSkin();
      const targets = [...this.monsters];
      if (targets.length === 0) return false;
      const mx = targets.reduce((acc, u) => acc + u.x, 0) / targets.length;
      const my = targets.reduce((acc, u) => acc + u.y, 0) / targets.length;
      const dmg = Math.round(this.getSlashDamage() * def.getEffectValue(st.level));
      sound.playHeavenlyCleave();
      this.shakeIntensity = Math.max(this.shakeIntensity, 16);

      this.slashArcs.push({
        x: mx,
        y: my,
        angle: -Math.PI * 0.5,
        length: this.arena.monsterRadius * 2.4,
        thickness: 22,
        color: skin.slashColor,
        glow: skin.slashGlow,
        isCrit: true,
        isWeakSpot: false,
        isSpirit: false,
        isHeavenly: true,
        life: 0,
        maxLife: 0.3,
      });
      this.spawnHitParticles(mx, my, skin.slashColor, 28);
      for (const u of targets) {
        this.applyDamageToMonster(dmg, u.x, u.y - 18, true, false, -Math.PI * 0.5, false, false, u);
      }
      this.markUiDirty();
      return true;
    }

    st.activeRemaining = def.duration;
    st.cooldownRemaining = cd;
    if (!isAuto) {
      sound.playUpgrade();
    }

    if (skillId === 'weakpoint_radar' && !this.monsters.some((u) => u.weakSpot !== null)) {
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
  // SECRET DEVELOPER CONSOLE ACTIONS
  // =========================================================================

  public devSetStage(targetStage: number, spawnBossImmediately = false): void {
    sound.stopDarkFountainOpenAudio();
    sound.stopRoaringKnightMusic();
    const cleanStage = Math.max(1, Math.min(99999, Math.floor(targetStage || 1)));
    this.darkFountain.active = false;
    this.darkFountain.openTimer = 0;
    this.roaringKnightClones = [];
    this.blackExplosion.active = false;
    this.roaringKnightIntro.active = false;
    this.roaringKnightIntro.slashLines = [];
    this.groundCrack = null;
    this.state.stage = cleanStage;
    if (cleanStage > this.state.highestStage) {
      this.state.highestStage = cleanStage;
    }
    this.state.farmingMode = false;
    this.state.waveInStage = spawnBossImmediately ? this.getWavesPerStage() + 1 : 1;
    this.checkSwordSkinUnlocks(true);
    this.checkMilestones(true);
    this.spawnEncounter(true);
    this.showBanner(
      `DEV WARP: STAGE ${cleanStage}`,
      spawnBossImmediately ? 'Stage Final Boss Engaged' : getBiomeForStage(cleanStage).name,
      '#38bdf8',
      1.8
    );
    this.saveState();
    this.markUiDirty();
  }

  public devUnlockAllSwords(equipId?: string): void {
    for (const skin of SWORD_SKINS) {
      if (!this.state.unlockedSwordIds.includes(skin.id)) {
        this.state.unlockedSwordIds.push(skin.id);
      }
    }
    if (equipId && SWORD_SKINS.some((s) => s.id === equipId)) {
      this.state.equippedSwordId = equipId;
    }
    sound.playPrestige();
    this.showBanner('DEV ARMORY UNLOCKED', 'All 13 Pixel Swords Ready', '#aef7cf', 2.0);
    this.saveState();
    this.markUiDirty();
  }

  public devSetSwordLevel(targetLevel: number): void {
    const cleanLvl = Math.max(1, Math.min(999999, Math.floor(targetLevel || 1)));
    this.state.swordLevel = cleanLvl;
    if (cleanLvl > this.state.highestSwordLevel) {
      this.state.highestSwordLevel = cleanLvl;
    }
    this.checkSwordSkinUnlocks(true);
    sound.playUpgrade();
    this.saveState();
    this.markUiDirty();
  }

  public devGrantResources(goldAmount: number, relicAmount: number): void {
    if (goldAmount > 0) {
      this.addGold(goldAmount);
    }
    if (relicAmount > 0) {
      this.state.relics += relicAmount;
      this.state.totalRelicsEarned += relicAmount;
    }
    sound.playCoin();
    this.saveState();
    this.markUiDirty();
  }

  public devMaxRunesAndSkills(): void {
    if (this.state.swordLevel < 200) {
      this.state.swordLevel = 200;
      this.state.highestSwordLevel = Math.max(this.state.highestSwordLevel, 200);
    }
    for (const rune of BLADE_RUNES) {
      this.state.runeLevels[rune.id] = rune.maxLevel;
    }
    for (const sk of ACTIVE_SKILLS) {
      const cur = this.state.skills[sk.id]?.level ?? 0;
      this.state.skills[sk.id] = {
        level: Math.max(10, cur + 5),
        activeRemaining: 0,
        cooldownRemaining: 0,
      };
    }
    sound.playUpgrade();
    this.showBanner('DEV BLADE MAXED', 'All Runes Maxed & Skills Upgraded', '#c084fc', 2.0);
    this.saveState();
    this.markUiDirty();
  }

  public devUnlockAllArtifacts(): void {
    for (const art of ARTIFACTS) {
      const cur = this.state.artifacts[art.id] ?? 0;
      this.state.artifacts[art.id] =
        art.maxLevel > 0 ? art.maxLevel : Math.max(10, cur + 10);
    }
    sound.playPrestige();
    this.showBanner('DEV RELIC VAULT', 'All 12 Artifacts Unlocked & Upgraded', '#fbbf24', 2.0);
    this.saveState();
    this.markUiDirty();
  }

  public devTriggerAllBoonsAndStarfall(): void {
    this.activeBoons.gold_frenzy = 30;
    this.activeBoons.shadow_clone = 30;
    this.activeBoons.overcharge = 30;
    this.skyMeteorCooldown = 0.05;
    sound.playMeteorShatter();
    this.showBanner('DEV STARFALL OVERDRIVE', 'All Boons Active for 30s + Starfall Spawned', '#38bdf8', 2.0);
    this.markUiDirty();
  }

  public devSlayCurrentEncounter(): void {
    this.roaringKnightIntro.active = false;
    this.roaringKnightIntro.slashLines = [];
    const targets = [...this.monsters];
    for (const m of targets) {
      if (m.hp > 0) {
        this.applyDamageToMonster(m.maxHp * 10 + 999999, m.x, m.y, true, false, -Math.PI * 0.25, true, true, m);
      }
    }
    this.markUiDirty();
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
    this.state.runeLevels = {
      chain_lightning: 0,
      cinderburn: 0,
      frostshatter: 0,
      echo_slash: 0,
    };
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
    this.bossOrbs = [];
    this.zenithWaves = [];
    this.skyMeteors = [];
    this.lightningBolts = [];
    this.echoQueue = [];
    this.groundCrack = null;
    this.darkFountain = { active: false, x: 450, y: 385, openTimer: 0, age: 0 };
    this.roaringKnightClones = [];
    this.blackExplosion = { active: false, x: 450, y: 250, age: 0, duration: 0.95 };
    this.roaringKnightIntro = {
      active: false,
      x: 450,
      y: 235,
      originX: 450,
      originY: 250,
      age: 0,
      duration: GameEngine.ROARING_KNIGHT_INTRO_SEC,
      cueStep: 0,
      slashLines: [],
    };
    sound.stopDarkFountainOpenAudio();
    sound.stopRoaringKnightMusic();
    this.activeBoons = { gold_frenzy: 0, shadow_clone: 0, overcharge: 0 };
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

  private updateMonsterJumpPhysics(m: MonsterInstance, dt: number): void {
    if (!m || m.hp <= 0) return;

    // The Titan looms colossally behind the background horizon (only shoulders & head above groundY)!
    if (m.isRoaringTitan) {
      if (m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - dt);
      }
      const rise = this.getTitanRiseProgress();
      const swaySpan = Math.min(72, this.arena.width * 0.09);
      const anchorX =
        this.darkFountain.x * (1 - rise * 0.55) + this.arena.width * 0.5 * (rise * 0.55);
      m.x = anchorX + Math.sin(Math.max(0, this.darkFountain.age - 1.1) * 0.72) * swaySpan * rise;
      m.y =
        this.arena.groundY -
        175 +
        (1 - rise) * 210 +
        Math.sin(this.darkFountain.age * 1.65) * 6 * rise;
      m.vx = 0;
      m.vy = 0;
      m.inAir = false;
      m.recoilX *= 0.88;
      m.recoilY *= 0.88;
      return;
    }

    // The Roaring Knight (Deltarune Ch. 3): smaller, nimble swordsman darting & dashing rapidly across the sky!
    if (m.isRoaringKnight) {
      if (this.roaringKnightIntro.active) {
        m.x = this.roaringKnightIntro.x;
        m.y = this.roaringKnightIntro.y + Math.sin(this.roaringKnightIntro.age * 4.5) * 4;
        m.vx = 0;
        m.vy = 0;
        m.inAir = true;
        if (this.roaringKnightIntro.age >= GameEngine.ROARING_KNIGHT_EXPLOSION_SEC) {
          m.spawnAnim = Math.min(
            1,
            (this.roaringKnightIntro.age - GameEngine.ROARING_KNIGHT_EXPLOSION_SEC) / 0.55
          );
        } else {
          m.spawnAnim = 0;
        }
        return;
      }
      const r = this.arena.monsterRadius * m.scale;
      const minX = Math.max(106, r * 1.15);
      const maxX = Math.max(minX + 60, this.arena.width - Math.max(88, r * 0.94));
      const ceilingY = Math.max(122, this.arena.height * 0.19);
      const skyLowY = Math.max(ceilingY + 64, this.arena.groundY - 78);
      const skyMidY = (ceilingY + skyLowY) * 0.5;
      const enrage = m.hp < m.maxHp * 0.5 ? 1.35 : 1.0;

      if (m.stunTimer > 0) {
        m.vx *= Math.pow(0.04, dt);
        m.vy *= Math.pow(0.04, dt);
        m.x = Math.max(minX, Math.min(maxX, m.x));
        m.y = Math.max(ceilingY, Math.min(skyLowY, m.y));
        return;
      }

      m.inAir = true;
      m.jumpCooldown -= dt;
      if (m.jumpCooldown <= 0) {
        m.jumpCooldown = (0.36 + Math.random() * 0.26) / enrage;
        const centerBias = (this.arena.width * 0.5 - m.x) / Math.max(1, this.arena.width * 0.5);
        const dir =
          Math.abs(centerBias) > 0.42
            ? Math.sign(centerBias)
            : Math.random() < 0.65
              ? -(Math.sign(m.vx) || 1)
              : Math.sign(m.vx) || 1;
        const dashSpeed = (560 + Math.random() * 250) * enrage;
        m.vx = dir * dashSpeed;
        const targetAlt = ceilingY + Math.random() * Math.max(24, skyLowY - ceilingY);
        m.vy = (targetAlt - m.y) * 4.4 + (Math.random() - 0.5) * 240;
        m.squash = -0.09;
      }

      // Fast agile glide between Black-Knife dashes + swift vertical weaving!
      m.vx *= Math.pow(0.58, dt);
      const minCruise = 245 * enrage;
      if (Math.abs(m.vx) < minCruise) {
        m.vx = (m.vx >= 0 ? 1 : -1) * minCruise;
      }
      const hoverForce =
        (skyMidY - m.y) * 3.1 + Math.sin(performance.now() * 0.0085 + m.seed) * 240;
      m.vy += hoverForce * dt;
      m.vy *= Math.pow(0.42, dt);

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (m.x <= minX) {
        m.x = minX;
        m.vx = Math.abs(m.vx) * 0.96 + 140;
      } else if (m.x >= maxX) {
        m.x = maxX;
        m.vx = -Math.abs(m.vx) * 0.96 - 140;
      }

      if (m.y < ceilingY) {
        m.y = ceilingY;
        if (m.vy < 0) m.vy = Math.abs(m.vy) * 0.65 + 75;
      } else if (m.y > skyLowY) {
        m.y = skyLowY;
        if (m.vy > 0) m.vy = -Math.abs(m.vy) * 0.65 - 85;
      }
      return;
    }

    const r = this.arena.monsterRadius * m.scale;
    const restY = this.arena.groundY - r * 0.75;
    const minX = Math.max(54, r * 0.92);
    const maxX = Math.max(minX + 40, this.arena.width - Math.max(54, r * 0.92));
    const ceilingY = m.isRoaringTitan
      ? Math.max(215, this.arena.height * 0.31 + r * 0.32)
      : m.isBoss
        ? Math.max(145, this.arena.height * 0.25 + r * 0.35)
        : Math.max(118, this.arena.height * 0.17 + r * 0.35);

    // Stunned airborne enemies fall straight down, and stun ends the instant they touch the ground!
    if (m.stunTimer > 0) {
      m.vx = 0;
      m.crouchTimer = 0;
      m.x = Math.max(minX, Math.min(maxX, m.x));
      if (m.inAir || m.y < restY) {
        m.inAir = true;
        m.vy = Math.max(0, m.vy) + 1550 * dt;
        m.y += m.vy * dt;
        if (m.y >= restY) {
          const impactSpeed = m.vy;
          m.y = restY;
          m.vy = 0;
          m.inAir = false;
          m.usedMidAirHop = false;
          m.stunTimer = 0;
          m.squash = Math.min(0.24, Math.max(0.14, impactSpeed / 2200));
          this.shakeIntensity = Math.max(this.shakeIntensity, m.isBoss ? 7 : 4);
          const footY = this.arena.groundY + 2;
          for (let i = 0; i < 6; i++) {
            if (this.particles.length > 175) break;
            const dir = i % 2 === 0 ? -1 : 1;
            this.particles.push({
              x: m.x + dir * (10 + Math.random() * r * 0.45),
              y: footY,
              vx: dir * (65 + Math.random() * 115),
              vy: -35 - Math.random() * 65,
              gravity: 260,
              size: 4,
              color: '#94a3b8',
              alpha: 0.9,
              life: 0,
              maxLife: 0.28,
              shape: 'spark',
              rotation: 0,
              vRot: 0,
            });
          }
          m.jumpCooldown = 0.22 + Math.random() * 0.28;
        }
      } else {
        m.y = restY;
        m.vy = 0;
        m.inAir = false;
        m.stunTimer = 0;
      }
      return;
    }

    const lowHpEnrage = m.isBoss && m.hp < m.maxHp * 0.5 ? 1.35 : 1.0;

    // Dragons (wyvern) & the Deltarune Roaring Titan genuinely FLY / LEVITATE across the sky without perching on the floor!
    if (m.archetype === 'wyvern' || m.archetype === 'roaring_titan') {
      const isTitan = m.archetype === 'roaring_titan';
      const skyLowY = Math.max(ceilingY + 42, restY - (isTitan ? 44 : m.isBoss ? 58 : 78));
      const skyMidY = (ceilingY + skyLowY) * 0.5;

      // If just knocked onto the ground by a Spin Slash, immediately rise back into the sky!
      if (!m.inAir || m.y > skyLowY + 18) {
        m.inAir = true;
        m.crouchTimer = 0;
        const launchDir =
          Math.abs(m.vx) > 30 ? Math.sign(m.vx) : Math.random() < 0.5 ? 1 : -1;
        m.vx = launchDir * (isTitan ? 120 + Math.random() * 65 : 175 + Math.random() * 95) * lowHpEnrage;
        m.vy = Math.min(m.vy, isTitan ? -240 : -320);
        m.squash = -0.08;
      }

      const minCruise = (isTitan ? 95 : 135) * lowHpEnrage;
      if (Math.abs(m.vx) < minCruise) {
        const dir = m.vx === 0 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(m.vx);
        m.vx = dir * (isTitan ? 115 + Math.random() * 65 : 165 + Math.random() * 85) * lowHpEnrage;
      }

      m.jumpCooldown -= dt;
      if (m.jumpCooldown <= 0) {
        m.jumpCooldown = ((isTitan ? 0.85 : 0.55) + Math.random() * 0.65) / lowHpEnrage;
        const centerBias = (this.arena.width * 0.5 - m.x) / Math.max(1, this.arena.width * 0.5);
        const turnChance = 0.28 + Math.abs(centerBias) * 0.35;
        const dir =
          Math.random() < turnChance
            ? centerBias >= 0
              ? 1
              : -1
            : Math.sign(m.vx) || 1;
        m.vx = dir * (isTitan ? 115 + Math.random() * 85 : 165 + Math.random() * 125) * lowHpEnrage;

        const altitudeRatio = (m.y - ceilingY) / Math.max(1, skyLowY - ceilingY);
        const climbBias = altitudeRatio > 0.58 ? -1 : altitudeRatio < 0.32 ? 1 : Math.random() < 0.55 ? -1 : 1;
        m.vy = climbBias * (isTitan ? 90 + Math.random() * 95 : 125 + Math.random() * 135) * lowHpEnrage;
        if (climbBias < 0) {
          m.squash = -0.07;
        }
      }

      const pullToSkyBand = (skyMidY - m.y) * 2.4;
      const wingWave = Math.sin(performance.now() * (isTitan ? 0.0045 : 0.007) + m.seed) * (isTitan ? 135 : 190);
      m.vy += (pullToSkyBand + wingWave) * dt;
      m.vy *= Math.pow(0.45, dt);

      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (m.x <= minX) {
        m.x = minX;
        m.vx = Math.abs(m.vx);
      } else if (m.x >= maxX) {
        m.x = maxX;
        m.vx = -Math.abs(m.vx);
      }

      if (m.y < ceilingY) {
        m.y = ceilingY;
        if (m.vy < 0) m.vy = Math.abs(m.vy) * 0.55 + 45;
      } else if (m.y > skyLowY) {
        m.y = skyLowY;
        if (m.vy > 0) m.vy = -Math.abs(m.vy) * 0.65 - 75;
      }
      return;
    }

    if (m.inAir) {
      const gravity = m.archetype === 'seraph' || m.archetype === 'lich' ? 860 : 1180;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += gravity * dt;

      // Levitating archetypes perform a playful mid-air double-hop!
      if (
        !m.usedMidAirHop &&
        m.vy > 40 &&
        (m.archetype === 'seraph' || m.archetype === 'lich') &&
        Math.random() < 0.45
      ) {
        m.usedMidAirHop = true;
        m.vy = (m.isBoss ? -310 : -410) - Math.random() * 100;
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
        m.vx = dir * (175 + Math.random() * 225) * speedScale * lowHpEnrage;
        m.vy = m.isBoss
          ? -(455 + Math.random() * 220)
          : -(660 + Math.random() * 290);
      }
      return;
    }

    m.jumpCooldown -= dt;
    if (m.jumpCooldown <= 0) {
      m.crouchTimer = 0.16;
    }
  }

  private spawnWeakSpot(): void {
    if (this.monsters.length === 0 || this.isRoaringKnightIntroPlaying()) return;
    const target = this.monsters[Math.floor(Math.random() * this.monsters.length)];
    const radarActive = this.state.skills.weakpoint_radar.activeRemaining > 0;
    const baseR = target.isBoss ? (radarActive ? 26 : 22) : radarActive ? 17 : 14;
    if (target.isRoaringTitan) {
      // Weak spots on The Titan appear dead-center on Titan_Battle_Idle.webp's blazing Star-face or wings/shoulders!
      const spots = [
        { ox: -0.04, oy: -0.14 },
        { ox: -0.78, oy: 0.16 },
        { ox: 0.68, oy: 0.06 },
      ];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      target.weakSpot = {
        offsetX: pick.ox,
        offsetY: pick.oy,
        radius: baseR + 4,
        life: 0,
        maxLife: radarActive ? 4.8 : 3.8,
        pulse: 0,
      };
      return;
    }
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.22 + Math.random() * 0.42;
    target.weakSpot = {
      offsetX: Math.cos(angle) * dist,
      offsetY: Math.sin(angle) * dist * 0.85,
      radius: baseR,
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
      if (this.spinArmDelay <= 0) {
        if (this.tryStrikeCrackWithDirk([{ x: this.cursorX, y: this.cursorY }], 78)) {
          this.swordSpinActive = false;
          this.holdSpecialConsumed = true;
        } else if (
          this.state.equippedSwordId === 'zenith' &&
          !this.darkFountain.active &&
          !this.isRoaringKnightActive() &&
          this.cursorY >= this.arena.groundY - 26 &&
          this.cursorX >= 36 &&
          this.cursorX <= this.arena.width - 36
        ) {
          this.performZenithGroundSpinSlam(this.cursorX);
        } else {
          this.tryParryOrbsAndSliceMeteors([{ x: this.cursorX, y: this.cursorY }], 54);
          const hitTarget = this.findClosestMonsterInReach(this.cursorX, this.cursorY, 44);
          if (hitTarget) {
            this.performSpinningSwordStrike(this.cursorX, this.cursorY, hitTarget);
          }
        }
      }
    }
    if (this.groundCrack) {
      this.groundCrack.age += rawDt;
    }
    if (this.blackExplosion.active) {
      this.blackExplosion.age += rawDt;
      if (this.blackExplosion.age >= this.blackExplosion.duration) {
        this.blackExplosion.active = false;
      }
    }
    if (this.roaringKnightIntro.active) {
      this.updateRoaringKnightIntro(rawDt);
    }
    // Update & emit The Roaring Knight's iconic Deltarune Chapter 3 Dark Clone Trail!
    for (let i = this.roaringKnightClones.length - 1; i >= 0; i--) {
      const cl = this.roaringKnightClones[i];
      cl.age += rawDt;
      cl.x += cl.vx * rawDt;
      cl.y += cl.vy * rawDt;
      if (cl.age >= cl.maxAge) {
        this.roaringKnightClones.splice(i, 1);
      }
    }
    const activeKnight = this.monsters.find((m) => m && m.hp > 0 && m.isRoaringKnight);
    if (activeKnight && this.isRoaringKnightRevealed()) {
      const kSpeed = Math.hypot(activeKnight.vx, activeKnight.vy);
      const cloneInterval = kSpeed > 340 ? 0.021 : 0.033;
      this.knightCloneAccum += rawDt;
      if (this.knightCloneAccum >= cloneInterval) {
        this.knightCloneAccum = 0;
        if (this.roaringKnightClones.length >= 16) {
          this.roaringKnightClones.pop();
        }
        // Dark clones peel off behind the Knight's fast dash path AND billow rightward/upward behind its cape!
        const driftVx =
          kSpeed > 200
            ? -activeKnight.vx * 0.16 + 44
            : 84 + Math.sin(performance.now() * 0.008) * 18;
        const driftVy =
          kSpeed > 200
            ? -activeKnight.vy * 0.15 - 14
            : -20 + Math.cos(performance.now() * 0.006) * 12;
        const lean = Math.max(-0.16, Math.min(0.16, activeKnight.vx * 0.00024));
        this.roaringKnightClones.unshift({
          x: activeKnight.x + activeKnight.recoilX,
          y: activeKnight.y + activeKnight.recoilY,
          vx: driftVx,
          vy: driftVy,
          scale: activeKnight.scale,
          squash: activeKnight.squash,
          lean,
          age: 0,
          maxAge: 0.46,
        });
      }
    }
    if (this.darkFountain.active) {
      const prevAge = this.darkFountain.age;
      const syncedAudioTime = sound.getSyncedDarkFountainTime();
      if (syncedAudioTime !== null && this.darkFountain.age < 9.5) {
        this.darkFountain.age = Math.max(this.darkFountain.age, syncedAudioTime);
      } else {
        this.darkFountain.age += rawDt;
      }
      this.darkFountain.openTimer = Math.max(0, this.darkFountain.openTimer - rawDt);

      const age = this.darkFountain.age;
      const ripSec = GameEngine.FOUNTAIN_RIP_OPEN_SEC;

      // 0.00s..0.73s: Pre-rip trembling ground fissure building Determination pressure!
      if (age < ripSec) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 4 + (age / ripSec) * 7);
      }

      // 0.73s: EXACT RIP-OPEN TRANSIENT in DarkFountainTobyFox.mp3!
      if (prevAge < ripSec && age >= ripSec) {
        const fx = this.darkFountain.x;
        this.shakeIntensity = Math.max(this.shakeIntensity, 30);
        this.spawnDeathExplosion(fx, this.arena.groundY - 18, '#ffffff', '#38bdf8', 48);
        this.spawnTitanRoarShockwaves(fx, this.arena.groundY - 38, 4, 0);
        this.showBanner(
          'DARK FOUNTAIN OPENED',
          'Darkness rips violently into the heavens!',
          '#67e8f9',
          2.9
        );
      }

      // 4.85s: Deep Titan emergence climax in DarkFountainTobyFox.mp3 as the Fountain fades!
      if (prevAge < 4.85 && age >= 4.85) {
        const titan = this.monsters.find((m) => m.isRoaringTitan);
        const rx = titan ? titan.x : this.darkFountain.x;
        this.shakeIntensity = Math.max(this.shakeIntensity, 24);
        this.spawnTitanRoarShockwaves(rx, Math.max(120, this.arena.groundY - 205), 4, 0);
        this.showBanner('THE TITAN', 'Summoned from the Dark Fountain', '#ffffff', 2.6);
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

    // Slash Combo timer
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - rawDt);
      if (this.comboTimer === 0 && this.comboCount > 0) {
        this.comboCount = 0;
        this.markUiDirty();
      }
    }

    const clampedDt = rawDt;

    // 1b. Active Starfall Boon timers & Queued Echo Slashes!
    const boonIds: ArenaBoonId[] = ['gold_frenzy', 'shadow_clone', 'overcharge'];
    for (const bid of boonIds) {
      if (this.activeBoons[bid] > 0) {
        const prevSec = Math.ceil(this.activeBoons[bid]);
        this.activeBoons[bid] = Math.max(0, this.activeBoons[bid] - clampedDt);
        if (Math.ceil(this.activeBoons[bid]) !== prevSec) {
          this.markUiDirty();
        }
      }
    }

    for (let i = this.echoQueue.length - 1; i >= 0; i--) {
      this.echoQueue[i].delay -= clampedDt;
      if (this.echoQueue[i].delay <= 0) {
        const ready = this.echoQueue.splice(i, 1)[0];
        this.executeQueuedEchoSlash(ready);
      }
    }

    // 1c. Cinderbrand Rune burn DoT ticks!
    this.burnTickAccum += clampedDt;
    if (this.burnTickAccum >= 0.3) {
      const burnDt = this.burnTickAccum;
      this.burnTickAccum = 0;
      const snapshot = [...this.monsters];
      for (const m of snapshot) {
        if (m.hp > 0 && (m.burnTimer ?? 0) > 0) {
          const tickDmg = Math.max(1, Math.round((m.burnDps ?? 1) * burnDt));
          if (this.particles.length < 155) {
            const r = this.arena.monsterRadius * m.scale * 0.55;
            this.particles.push({
              x: m.x + (Math.random() - 0.5) * r,
              y: m.y + (Math.random() - 0.5) * r,
              vx: (Math.random() - 0.5) * 28,
              vy: -55 - Math.random() * 45,
              gravity: -35,
              size: 3.5,
              color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
              alpha: 0.95,
              life: 0,
              maxLife: 0.34,
              shape: 'ember',
              rotation: 0,
              vRot: 0,
            });
          }
          this.applyDamageToMonster(tickDmg, m.x, m.y, false, false, 0, false, false, m);
        }
      }
    }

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
        this.monsters.length > 0 &&
        !this.isRoaringKnightIntroPlaying()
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
    if (
      flurry &&
      flurry.level > 0 &&
      flurry.activeRemaining > 0 &&
      this.monsters.length > 0 &&
      !this.isRoaringKnightIntroPlaying()
    ) {
      const def = ACTIVE_SKILLS.find((s) => s.id === 'phantom_flurry')!;
      const slashesPerSec = def.getEffectValue(flurry.level);
      this.phantomSlashAccum += clampedDt * slashesPerSec;
      while (this.phantomSlashAccum >= 1 && this.monsters.length > 0) {
        this.phantomSlashAccum -= 1;
        const tgt = this.monsters[Math.floor(Math.random() * this.monsters.length)];
        const ox = tgt.x + (Math.random() - 0.5) * this.arena.monsterRadius * tgt.scale * 1.1;
        const oy = tgt.y + (Math.random() - 0.5) * this.arena.monsterRadius * tgt.scale * 1.1;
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
          maxLife: 0.18,
        });
        this.applyDamageToMonster(dmg, ox, oy, false, false, ang, false, false, tgt);
      }
    }

    // 4. Autonomous Spirit Blades DPS (no little characters — pure spectral slashes on enemies!)
    const totalDps = this.getTotalSpiritDps();
    if (totalDps > 0 && this.monsters.length > 0 && !this.isRoaringKnightIntroPlaying()) {
      this.dpsSlashAccum += clampedDt;
      if (this.dpsSlashAccum >= 0.28) {
        const tickTime = this.dpsSlashAccum;
        this.dpsSlashAccum = 0;
        const tickDmg = Math.max(1, Math.round(totalDps * tickTime));
        const tgt = this.monsters[Math.floor(Math.random() * this.monsters.length)];
        const ox = tgt.x + (Math.random() - 0.5) * this.arena.monsterRadius * tgt.scale * 1.05;
        const oy = tgt.y + (Math.random() - 0.5) * this.arena.monsterRadius * tgt.scale * 0.95;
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
            maxLife: 0.18,
          });
        }
        this.applyDamageToMonster(tickDmg, ox, oy, false, false, ang, false, false, tgt);
      }
    }

    // 5. Boss Fight countdown timer
    if (this.monsters.length > 0 && this.monsters[0].isBoss && this.bossTimer > 0) {
      this.bossTimer = Math.max(0, this.bossTimer - clampedDt);
      if (this.bossTimer <= 0 && this.monsters[0].hp > 0) {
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

    // 6. Monster dynamic jumping physics, stun, statuses, recoil, hit flash, wounds & Weak Spot lifecycle!
    let anyWeakSpotAlive = false;
    for (const m of this.monsters) {
      m.stunTimer = Math.max(0, m.stunTimer - clampedDt);
      if ((m.burnTimer ?? 0) > 0) {
        m.burnTimer = Math.max(0, (m.burnTimer ?? 0) - clampedDt);
      }
      if ((m.chillTimer ?? 0) > 0) {
        m.chillTimer = Math.max(0, (m.chillTimer ?? 0) - clampedDt);
      }
      const moveDt =
        m.stunTimer <= 0 && (m.chillTimer ?? 0) > 0 ? clampedDt * 0.65 : clampedDt;
      this.updateMonsterJumpPhysics(m, moveDt);
      m.spawnAnim = Math.min(1, m.spawnAnim + clampedDt * 5.5);
      m.hitFlash = Math.max(0, m.hitFlash - clampedDt);
      m.hurtTimer = Math.max(0, m.hurtTimer - clampedDt);
      m.recoilX *= Math.pow(0.001, clampedDt);
      m.recoilY *= Math.pow(0.001, clampedDt);
      if (m.crouchTimer <= 0) {
        m.squash *= Math.pow(0.002, clampedDt);
      }

      for (let i = m.wounds.length - 1; i >= 0; i--) {
        m.wounds[i].life += clampedDt;
        if (m.wounds[i].life >= m.wounds[i].maxLife) {
          m.wounds.splice(i, 1);
        }
      }

      if (m.weakSpot) {
        m.weakSpot.life += clampedDt;
        m.weakSpot.pulse += clampedDt * 8;
        if (m.weakSpot.life >= m.weakSpot.maxLife) {
          m.weakSpot = null;
          this.weakSpotCooldown = 2.0 + Math.random() * 1.6;
        } else {
          anyWeakSpotAlive = true;
        }
      }
    }

    if (!anyWeakSpotAlive && this.monsters.length > 0) {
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

    // 8. Slash arcs, Zenith Rainbow Boomerang Shockwaves, Stardust Guardian & Chain Lightning bolts
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life += clampedDt;
      if (this.slashArcs[i].life >= this.slashArcs[i].maxLife) {
        this.slashArcs.splice(i, 1);
      }
    }
    this.updateZenithBoomerangWaves(clampedDt);
    this.updateStardustGuardian(clampedDt);
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life += clampedDt;
      if (this.lightningBolts[i].life >= this.lightningBolts[i].maxLife) {
        this.lightningBolts.splice(i, 1);
      }
    }

    // 9. Deflectable Boss Orbs / Titan & Roaring Knight Projectile Barrages (Sword Parry) & Falling Star Caches!
    if (
      this.monsters.length > 0 &&
      this.monsters[0].isBoss &&
      (this.bossTimer > 1.5 ||
        Boolean(this.monsters[0].isRoaringKnight) ||
        (this.monsters[0].isRoaringTitan && this.darkFountain.age > 5.85))
    ) {
      this.bossOrbCooldown -= clampedDt;
      const boss = this.monsters[0];
      if (boss.isRoaringKnight) {
        if (!this.roaringKnightIntro.active && this.bossOrbCooldown <= 0 && this.bossOrbs.length < 30) {
          const enraged = boss.hp < boss.maxHp * 0.5;
          this.bossOrbCooldown = enraged
            ? 0.21 + Math.random() * 0.1
            : 0.28 + Math.random() * 0.13;
          const volleyCount = enraged
            ? 5 + Math.floor(Math.random() * 3)
            : 4 + Math.floor(Math.random() * 3);
          this.spawnKnightGrayProjectileVolley(boss, volleyCount, false);
        }
      } else if (boss.isRoaringTitan) {
        if (this.bossOrbCooldown <= 0 && this.bossOrbs.length < 26) {
          const enraged = boss.hp < boss.maxHp * 0.5;
          this.bossOrbCooldown = enraged
            ? 0.25 + Math.random() * 0.14
            : 0.34 + Math.random() * 0.18;
          const volleyCount = enraged
            ? 5 + Math.floor(Math.random() * 3)
            : 3 + Math.floor(Math.random() * 3);
          this.spawnTitanDarkProjectileVolley(boss, volleyCount, false);
        }
      } else if (this.bossOrbCooldown <= 0 && this.bossOrbs.length < 2) {
        this.bossOrbCooldown = 2.6 + Math.random() * 1.25;
        const originX = boss.x;
        const originY = boss.y;
        const aimRight = originX < this.arena.width * 0.5;
        const targetX = aimRight
          ? this.arena.width * (0.68 + Math.random() * 0.2)
          : this.arena.width * (0.12 + Math.random() * 0.2);
        const targetY = 165 + Math.random() * Math.max(60, this.arena.groundY - 235);
        const dx = targetX - originX;
        const dy = targetY - originY;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = 230 + Math.random() * 65;
        this.bossOrbs.push({
          x: originX,
          y: originY,
          vx: (dx / dist) * speed,
          vy: (dy / dist) * speed,
          radius: 17,
          color: boss.eyeColor || '#f43f5e',
          coreColor: '#ffffff',
          parried: false,
          age: 0,
        });
      }
    }

    for (let i = this.bossOrbs.length - 1; i >= 0; i--) {
      const orb = this.bossOrbs[i];
      if (!orb) continue;
      orb.age += clampedDt;
      if (orb.parried) {
        const boss = this.monsters[0];
        if (!boss || boss.hp <= 0) {
          this.bossOrbs.splice(i, 1);
          continue;
        }
        const dx = boss.x - orb.x;
        const dy = boss.y - orb.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        orb.vx = (dx / dist) * 960;
        orb.vy = (dy / dist) * 960;
        orb.x += orb.vx * clampedDt;
        orb.y += orb.vy * clampedDt;

        const hitRadius = this.arena.monsterRadius * boss.scale * 0.72 + orb.radius;
        if (Math.hypot(orb.x - boss.x, orb.y - boss.y) <= hitRadius) {
          const parryMult = boss.isRoaringKnight ? 2.6 : boss.isRoaringTitan ? 3.5 : 15;
          const parryDmg = Math.max(
            10,
            Math.round(this.getSlashDamage() * parryMult * this.getCritMultiplier())
          );
          this.shakeIntensity = Math.max(
            this.shakeIntensity,
            boss.isRoaringTitan || boss.isRoaringKnight ? 9 : 15
          );
          this.spawnDeathExplosion(
            orb.x,
            orb.y,
            orb.isGrayKnightProjectile ? '#cbd5e1' : '#38bdf8',
            orb.isGrayKnightProjectile ? '#64748b' : '#fde047',
            18
          );
          this.bossOrbs.splice(i, 1);
          this.applyDamageToMonster(parryDmg, boss.x, boss.y, true, false, 0, true, true, boss);
        }
      } else {
        orb.x += orb.vx * clampedDt;
        orb.y += orb.vy * clampedDt;
        if (orb.isDarkProjectile) {
          orb.x += Math.sin(orb.age * 7.2 + (orb.swayPhase ?? 0)) * 46 * clampedDt;
        }
        if (
          orb.x < -30 ||
          orb.x > this.arena.width + 30 ||
          orb.y < 36 ||
          orb.y > this.arena.groundY + 12 ||
          orb.age > 6.5
        ) {
          if (this.bossTimer > 1.4) {
            this.bossTimer = Math.max(0.35, this.bossTimer - 1.2);
          }
          this.spawnHitParticles(
            Math.max(16, Math.min(this.arena.width - 16, orb.x)),
            Math.max(48, Math.min(this.arena.groundY, orb.y)),
            orb.color,
            6
          );
          this.bossOrbs.splice(i, 1);
        }
      }
    }

    this.skyMeteorCooldown -= clampedDt;
    if (this.skyMeteorCooldown <= 0 && this.skyMeteors.length === 0) {
      this.skyMeteorCooldown = 19 + Math.random() * 12;
      const fromLeft = Math.random() < 0.5;
      const roll = Math.random();
      const boonType: SkyCacheMeteor['boonType'] =
        roll < 0.32
          ? 'gold_frenzy'
          : roll < 0.6
            ? 'shadow_clone'
            : roll < 0.85
              ? 'overcharge'
              : 'relic_shard';
      const color =
        boonType === 'gold_frenzy'
          ? '#facc15'
          : boonType === 'shadow_clone'
            ? '#c084fc'
            : boonType === 'overcharge'
              ? '#38bdf8'
              : '#f472b6';
      this.skyMeteors.push({
        x: fromLeft ? -24 : this.arena.width + 24,
        y: 138 + Math.random() * 112,
        vx: (fromLeft ? 1 : -1) * (118 + Math.random() * 42),
        vy: 6 + Math.random() * 14,
        radius: 20,
        boonType,
        color,
        age: 0,
      });
    }

    for (let i = this.skyMeteors.length - 1; i >= 0; i--) {
      const meteor = this.skyMeteors[i];
      meteor.age += clampedDt;
      meteor.x += meteor.vx * clampedDt;
      meteor.y += meteor.vy * clampedDt;
      if (this.particles.length < 155 && Math.random() < 0.55) {
        this.particles.push({
          x: meteor.x - Math.sign(meteor.vx) * 10 + (Math.random() - 0.5) * 8,
          y: meteor.y + (Math.random() - 0.5) * 8,
          vx: -meteor.vx * 0.22,
          vy: (Math.random() - 0.5) * 18,
          gravity: 0,
          size: 3,
          color: meteor.color,
          alpha: 0.85,
          life: 0,
          maxLife: 0.26,
          shape: 'spark',
          rotation: 0,
          vRot: 0,
        });
      }
      if (
        meteor.x < -60 ||
        meteor.x > this.arena.width + 60 ||
        meteor.y > this.arena.groundY - 20 ||
        meteor.age > 16
      ) {
        this.skyMeteors.splice(i, 1);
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
      if (p.life < 0) continue;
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
