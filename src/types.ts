export type BuyMode = 1 | 10 | 100 | 'max';
export type TabId = 'blade' | 'spirits' | 'armory' | 'relics';

export type SwordBladeShape =
  | 'dirk'
  | 'knight'
  | 'rapier'
  | 'katana'
  | 'crystal'
  | 'falchion'
  | 'greatsword'
  | 'scimitar'
  | 'sunblade'
  | 'voidreaver'
  | 'dragonbone'
  | 'excalibur'
  | 'zenith';

export interface SwordSkinDef {
  id: string;
  name: string;
  subtitle: string;
  shape: SwordBladeShape;
  unlockSwordLevel: number;
  unlockStage: number;
  bladePrimary: string;
  bladeSecondary: string;
  edgeHighlight: string;
  guardColor: string;
  gripColor: string;
  slashColor: string;
  slashGlow: string;
  bonusType: 'slashDmg' | 'critChance' | 'critMult' | 'goldMult' | 'allDmg' | 'allSwords';
  bonusValue: number; // e.g., 0.25 = +25%, 0.03 = +3% crit
  bonusLabel: string;
}

export type SkillId =
  | 'heavenly_cleave'
  | 'phantom_flurry'
  | 'keen_edge'
  | 'golden_plunder'
  | 'berserker_blade'
  | 'weakpoint_radar';

export type BladeRuneId =
  | 'chain_lightning'
  | 'cinderburn'
  | 'frostshatter'
  | 'echo_slash';

export interface BladeRuneDef {
  id: BladeRuneId;
  name: string;
  unlockSwordLevel: number;
  baseCost: number;
  costMult: number;
  maxLevel: number;
  color: string;
  getDescription: (level: number) => string;
  getEffectValue: (level: number) => number;
}

export type ArenaBoonId = 'gold_frenzy' | 'shadow_clone' | 'overcharge';

export interface ActiveSkillDef {
  id: SkillId;
  name: string;
  hotkey: string;
  unlockSwordLevel: number;
  baseCost: number;
  costMult: number;
  cooldown: number; // seconds
  duration: number; // 0 for instant
  color: string;
  getDescription: (level: number) => string;
  getEffectValue: (level: number) => number;
}

export interface SkillRuntimeState {
  level: number;
  activeRemaining: number;
  cooldownRemaining: number;
}

export type PerkBonusType =
  | 'selfDpsMult'
  | 'allDpsMult'
  | 'dpsToSlash'
  | 'slashMult'
  | 'critChance'
  | 'critDamage'
  | 'goldMult'
  | 'bossGoldMult';

export interface SpiritPerkDef {
  unlockLevel: number;
  name: string;
  type: PerkBonusType;
  value: number;
  label: string;
}

export interface SpiritBladeDef {
  id: string;
  name: string;
  title: string;
  baseCost: number;
  baseDps: number;
  accentColor: string;
  glowColor: string;
  perks: SpiritPerkDef[];
}

export type ArtifactEffectType =
  | 'allDamage'
  | 'slashDamage'
  | 'critChance'
  | 'critDamage'
  | 'goldBonus'
  | 'bossTimer'
  | 'bossHpReduction'
  | 'mimicChance'
  | 'relicBonus'
  | 'weakSpotBonus'
  | 'cooldownReduction'
  | 'stageMonsterReduction';

export interface ArtifactDef {
  id: string;
  name: string;
  description: string;
  color: string;
  maxLevel: number; // 0 = unlimited
  effectType: ArtifactEffectType;
  effectPerLevel: number;
  allDamagePerLevel: number; // Like Tap Titans, every artifact also grants +All Damage %!
  costFormula: (nextLevel: number) => number;
  formatEffect: (level: number) => string;
}

export type BossArchetype =
  | 'golem'
  | 'arachne'
  | 'wyvern'
  | 'lich'
  | 'kraken'
  | 'frostgiant'
  | 'colossus'
  | 'seraph'
  | 'mimic'
  | 'roaring_titan'
  | 'roaring_knight';

export interface BiomeDef {
  id: string;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  accentGlow: string;
  fogColor: string;
  particleColor: string;
  archetypes: BossArchetype[];
  bossArchetype: BossArchetype;
}

export interface WeakSpot {
  offsetX: number; // normalized relative to monster radius (-0.65..0.65)
  offsetY: number; // normalized relative to monster radius (-0.65..0.55)
  radius: number; // px
  life: number;
  maxLife: number;
  pulse: number;
}

export interface WoundScar {
  offsetX: number; // relative to monster radius
  offsetY: number;
  angle: number;
  length: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface MonsterInstance {
  name: string;
  epithet: string;
  archetype: BossArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  inAir: boolean;
  jumpCooldown: number;
  crouchTimer: number;
  usedMidAirHop: boolean;
  hp: number;
  maxHp: number;
  goldReward: number;
  isBoss: boolean;
  isMajorBoss: boolean;
  isMimic: boolean;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  auraColor: string;
  scale: number;
  seed: number;
  hitFlash: number;
  hurtTimer: number;
  stunTimer: number;
  recoilX: number;
  recoilY: number;
  squash: number;
  spawnAnim: number; // 0 -> 1 entrance pop
  armorStagesBroken: number; // 0..3 for 75%, 50%, 25% Boss Armor Break loot bursts!
  isRoaringTitan?: boolean;
  isRoaringKnight?: boolean;
  spawnStage?: number;
  taggedByCrimsonKatana?: boolean;
  isChampion?: boolean;
  burnTimer?: number;
  burnDps?: number;
  chillTimer?: number;
  wounds: WoundScar[];
  weakSpot: WeakSpot | null;
}

export interface GroundCrackState {
  x: number;
  y: number;
  age: number;
}

export interface DarkFountainState {
  active: boolean;
  x: number;
  y: number;
  openTimer: number; // 0..1.2 dramatic white beam -> billowing fountain surge!
  age: number;
}

export interface RoaringKnightClone {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  squash: number;
  lean: number;
  age: number;
  maxAge: number;
}

export interface BlackExplosionState {
  active: boolean;
  x: number;
  y: number;
  age: number;
  duration: number;
}

export interface KnightIntroSlashLine {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  age: number;
  maxAge: number;
}

export interface RoaringKnightIntroState {
  active: boolean;
  x: number;
  y: number;
  originX: number;
  originY: number;
  age: number;
  duration: number;
  cueStep: number;
  slashLines: KnightIntroSlashLine[];
}

export interface BossOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  coreColor: string;
  parried: boolean;
  age: number;
  isDarkProjectile?: boolean;
  isGrayKnightProjectile?: boolean;
  swayPhase?: number;
}

export interface ZenithBoomerangWave {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  jitterX: number;
  jitterY: number;
  arcOffset: number;
  headingAngle: number;
  radius: number;
  baseHalfSlashDamage: number;
  age: number;
  duration: number;
  color: string;
  accentColor: string;
  targetMonster: MonsterInstance | null;
  history: Array<{ x: number; y: number }>;
  hitMap: Map<
    MonsterInstance,
    { outboundHit: boolean; returnHit: boolean; lastHitAge: number }
  >;
}

export interface StardustPunchFist {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  maxLife: number;
  isGoldAccent: boolean;
}

export interface StardustGuardianState {
  active: boolean;
  x: number;
  y: number;
  facingDir: 1 | -1;
  mode: 'guard' | 'rush' | 'barrage';
  punchCooldown: number;
  punchCount: number;
  spawnAlpha: number;
  currentTarget?: MonsterInstance | null;
  afterimages: Array<{
    x: number;
    y: number;
    facingDir: 1 | -1;
    isBarrage: boolean;
    age: number;
  }>;
  fists: StardustPunchFist[];
}

export interface SkyCacheMeteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  boonType: ArenaBoonId | 'relic_shard';
  color: string;
  age: number;
}

export interface LightningBolt {
  points: Array<{ x: number; y: number }>;
  color: string;
  life: number;
  maxLife: number;
}

export interface QueuedEchoSlash {
  delay: number;
  x: number;
  y: number;
  angle: number;
  dmg: number;
  isGrandCurve: boolean;
  curvePoints?: Array<{ x: number; y: number }>;
  curveSpan?: number;
}

export interface MilestoneDef {
  id: string;
  name: string;
  description: string;
  bonusType: 'allDmg' | 'slashDmg' | 'critChance' | 'critMult' | 'goldMult' | 'weakSpot';
  bonusValue: number;
  bonusLabel: string;
  relicReward: number;
  getProgress: (state: SaveData) => { cur: number; target: number };
}

export interface DyingMonsterGhost {
  monster: MonsterInstance;
  x: number;
  y: number;
  radius: number;
  progress: number; // 0 -> 1
  slashAngle: number;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  length: number;
  thickness: number;
  color: string;
  glow: string;
  isCrit: boolean;
  isWeakSpot: boolean;
  isSpirit: boolean;
  isHeavenly: boolean;
  isGrandCurve?: boolean;
  curvePoints?: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
}

export interface DamageNumber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  scale: number;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

export interface CoinDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  groundY: number;
  value: number;
  radius: number;
  isGem: boolean;
  collected: boolean;
  collectAnim: number;
  age: number;
  bounces: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'spark' | 'shard' | 'ring' | 'ember';
  rotation: number;
  vRot: number;
}

export interface CursorTrailPoint {
  x: number;
  y: number;
  age: number;
}

export interface SaveData {
  version: number;
  gold: number;
  totalGoldEarned: number;
  relics: number;
  totalRelicsEarned: number;
  prestiges: number;
  stage: number;
  highestStage: number;
  waveInStage: number; // 1..wavesPerStage for normal, wavesPerStage+1 = Boss
  farmingMode: boolean; // True if player left or failed boss timer and can click "FIGHT BOSS"
  swordLevel: number;
  highestSwordLevel: number;
  equippedSwordId: string;
  unlockedSwordIds: string[];
  spiritLevels: Record<string, number>;
  unlockedPerks: Record<string, number[]>; // spiritId -> array of perk indices bought
  skills: Record<SkillId, SkillRuntimeState>;
  runeLevels: Record<BladeRuneId, number>;
  artifacts: Record<string, number>;
  unlockedMilestones: string[];
  bestiaryKills: Partial<Record<BossArchetype, number>>;
  stats: {
    totalSlashes: number;
    totalCrits: number;
    weakSpotsHit: number;
    monstersSlain: number;
    bossesSlain: number;
    orbsParried: number;
    meteorsSliced: number;
    bestCombo: number;
  };
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  themeMode: 'dark' | 'light';
  crtScanlines: boolean;
  impactFrames: boolean;
  showSpiritSlashes: boolean;
  lastSavedAt: number;
}
