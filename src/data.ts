import {
  ActiveSkillDef,
  ArtifactDef,
  BiomeDef,
  BossArchetype,
  SpiritBladeDef,
  SpiritPerkDef,
  SwordSkinDef,
} from './types';

export const SWORD_SKINS: SwordSkinDef[] = [
  {
    id: 'rusty_dirk',
    name: "Hunter's Iron Dirk",
    subtitle: 'Worn steel tempered on woodland beasts',
    shape: 'dirk',
    unlockSwordLevel: 1,
    unlockStage: 1,
    bladePrimary: '#cbd5e1',
    bladeSecondary: '#64748b',
    edgeHighlight: '#f8fafc',
    guardColor: '#b45309',
    gripColor: '#451a03',
    slashColor: '#e2e8f0',
    slashGlow: '#38bdf8',
    bonusType: 'slashDmg',
    bonusValue: 0.1,
    bonusLabel: '+10% Slash Damage',
  },
  {
    id: 'knight_broadsword',
    name: 'Vanguard Broadsword',
    subtitle: 'Balanced silvered steel of the Royal Hunt',
    shape: 'knight',
    unlockSwordLevel: 15,
    unlockStage: 3,
    bladePrimary: '#e2e8f0',
    bladeSecondary: '#94a3b8',
    edgeHighlight: '#ffffff',
    guardColor: '#eab308',
    gripColor: '#1e3a8a',
    slashColor: '#bae6fd',
    slashGlow: '#0284c7',
    bonusType: 'slashDmg',
    bonusValue: 0.25,
    bonusLabel: '+25% Slash Damage',
  },
  {
    id: 'emerald_rapier',
    name: 'Viperfang Rapier',
    subtitle: 'Needle-thin dueling blade tuned for weak spots',
    shape: 'rapier',
    unlockSwordLevel: 35,
    unlockStage: 6,
    bladePrimary: '#a7f3d0',
    bladeSecondary: '#10b981',
    edgeHighlight: '#ecfdf5',
    guardColor: '#fbbf24',
    gripColor: '#064e3b',
    slashColor: '#6ee7b7',
    slashGlow: '#059669',
    bonusType: 'critChance',
    bonusValue: 0.04,
    bonusLabel: '+4% Crit Chance',
  },
  {
    id: 'crimson_katana',
    name: 'Crimson Moon Katana',
    subtitle: 'Folded blood-steel that sings with each draw',
    shape: 'katana',
    unlockSwordLevel: 65,
    unlockStage: 10,
    bladePrimary: '#fecdd3',
    bladeSecondary: '#e11d48',
    edgeHighlight: '#fff1f2',
    guardColor: '#18181b',
    gripColor: '#881337',
    slashColor: '#fda4af',
    slashGlow: '#e11d48',
    bonusType: 'critMult',
    bonusValue: 0.75,
    bonusLabel: '+75% Crit Damage',
  },
  {
    id: 'glacier_saber',
    name: 'Frostbite Prism Saber',
    subtitle: 'Carved from an eternal heart-glacier',
    shape: 'crystal',
    unlockSwordLevel: 100,
    unlockStage: 15,
    bladePrimary: '#cffafe',
    bladeSecondary: '#06b6d4',
    edgeHighlight: '#ffffff',
    guardColor: '#38bdf8',
    gripColor: '#164e63',
    slashColor: '#67e8f9',
    slashGlow: '#0891b2',
    bonusType: 'allDmg',
    bonusValue: 0.35,
    bonusLabel: '+35% All Damage',
  },
  {
    id: 'thunder_falchion',
    name: 'Stormcaller Falchion',
    subtitle: 'Crackles with high-altitude arc lightning',
    shape: 'falchion',
    unlockSwordLevel: 150,
    unlockStage: 22,
    bladePrimary: '#fef08a',
    bladeSecondary: '#eab308',
    edgeHighlight: '#ffffff',
    guardColor: '#ca8a04',
    gripColor: '#312e81',
    slashColor: '#fde047',
    slashGlow: '#f59e0b',
    bonusType: 'goldMult',
    bonusValue: 0.4,
    bonusLabel: '+40% Gold Dropped',
  },
  {
    id: 'obsidian_greatsword',
    name: 'Volcanic Cleaver',
    subtitle: 'Obsidian slab veined with living magma',
    shape: 'greatsword',
    unlockSwordLevel: 220,
    unlockStage: 30,
    bladePrimary: '#fdba74',
    bladeSecondary: '#ea580c',
    edgeHighlight: '#ffedd5',
    guardColor: '#27272a',
    gripColor: '#7c2d12',
    slashColor: '#fb923c',
    slashGlow: '#dc2626',
    bonusType: 'slashDmg',
    bonusValue: 0.65,
    bonusLabel: '+65% Slash Damage',
  },
  {
    id: 'venom_scimitar',
    name: 'Abyssal Fang Scimitar',
    subtitle: 'Curved leviathan tooth steeped in miasma',
    shape: 'scimitar',
    unlockSwordLevel: 310,
    unlockStage: 40,
    bladePrimary: '#d9f99d',
    bladeSecondary: '#65a30d',
    edgeHighlight: '#f7fee7',
    guardColor: '#7e22ce',
    gripColor: '#1a2e05',
    slashColor: '#bef264',
    slashGlow: '#4d7c0f',
    bonusType: 'critChance',
    bonusValue: 0.06,
    bonusLabel: '+6% Crit Chance',
  },
  {
    id: 'solaris_sunblade',
    name: 'Solaris Dawnblade',
    subtitle: 'Forged inside a captured corona flare',
    shape: 'sunblade',
    unlockSwordLevel: 425,
    unlockStage: 55,
    bladePrimary: '#fef9c3',
    bladeSecondary: '#f97316',
    edgeHighlight: '#ffffff',
    guardColor: '#facc15',
    gripColor: '#78350f',
    slashColor: '#fde047',
    slashGlow: '#ea580c',
    bonusType: 'allDmg',
    bonusValue: 0.8,
    bonusLabel: '+80% All Damage',
  },
  {
    id: 'void_reaver',
    name: 'Nether Riftblade',
    subtitle: 'Slices seams directly through reality',
    shape: 'voidreaver',
    unlockSwordLevel: 575,
    unlockStage: 70,
    bladePrimary: '#e9d5ff',
    bladeSecondary: '#9333ea',
    edgeHighlight: '#faf5ff',
    guardColor: '#4c1d95',
    gripColor: '#09090b',
    slashColor: '#d8b4fe',
    slashGlow: '#7e22ce',
    bonusType: 'critMult',
    bonusValue: 1.5,
    bonusLabel: '+150% Crit Damage',
  },
  {
    id: 'dragonbone_cleaver',
    name: 'Elder Dragonspine',
    subtitle: 'Serrated wyrm-ivory humming with draconic fury',
    shape: 'dragonbone',
    unlockSwordLevel: 750,
    unlockStage: 90,
    bladePrimary: '#f5f5f4',
    bladeSecondary: '#dc2626',
    edgeHighlight: '#ffffff',
    guardColor: '#b91c1c',
    gripColor: '#292524',
    slashColor: '#fca5a5',
    slashGlow: '#ef4444',
    bonusType: 'slashDmg',
    bonusValue: 1.5,
    bonusLabel: '+150% Slash Damage',
  },
  {
    id: 'celestial_excalibur',
    name: 'Astral Godslayer',
    subtitle: 'The Sovereign Blade of Mythic Boss Hunters',
    shape: 'excalibur',
    unlockSwordLevel: 1000,
    unlockStage: 115,
    bladePrimary: '#e0f2fe',
    bladeSecondary: '#6366f1',
    edgeHighlight: '#ffffff',
    guardColor: '#fde047',
    gripColor: '#312e81',
    slashColor: '#a5f3fc',
    slashGlow: '#818cf8',
    bonusType: 'allDmg',
    bonusValue: 2.5,
    bonusLabel: '+250% All Damage',
  },
];

export const ACTIVE_SKILLS: ActiveSkillDef[] = [
  {
    id: 'heavenly_cleave',
    name: 'Heavenly Cleave',
    hotkey: '1',
    unlockSwordLevel: 10,
    baseCost: 75,
    costMult: 4.2,
    cooldown: 35,
    duration: 0,
    color: '#38bdf8',
    icon: '⚡',
    getEffectValue: (lvl) => 45 + (lvl - 1) * 28,
    getDescription: (lvl) =>
      `Calls down a colossal sky-blade dealing ${45 + (Math.max(1, lvl) - 1) * 28}× Slash Damage instantly.`,
  },
  {
    id: 'phantom_flurry',
    name: 'Phantom Flurry',
    hotkey: '2',
    unlockSwordLevel: 25,
    baseCost: 380,
    costMult: 4.5,
    cooldown: 55,
    duration: 18,
    color: '#a855f7',
    icon: '🌀',
    getEffectValue: (lvl) => 8 + (lvl - 1) * 3,
    getDescription: (lvl) =>
      `Unleashes ${8 + (Math.max(1, lvl) - 1) * 3} autonomous phantom sword slashes per second for 18s.`,
  },
  {
    id: 'keen_edge',
    name: 'Keen Edge',
    hotkey: '3',
    unlockSwordLevel: 50,
    baseCost: 2200,
    costMult: 4.8,
    cooldown: 65,
    duration: 20,
    color: '#10b981',
    icon: '🎯',
    getEffectValue: (lvl) => Math.min(0.85, 0.4 + (lvl - 1) * 0.06),
    getDescription: (lvl) =>
      `Grants +${Math.round(Math.min(0.85, 0.4 + (Math.max(1, lvl) - 1) * 0.06) * 100)}% Critical Slash Chance for 20s.`,
  },
  {
    id: 'golden_plunder',
    name: 'Golden Plunder',
    hotkey: '4',
    unlockSwordLevel: 85,
    baseCost: 16000,
    costMult: 5.0,
    cooldown: 75,
    duration: 20,
    color: '#f59e0b',
    icon: '🪙',
    getEffectValue: (lvl) => 0.12 + (lvl - 1) * 0.05,
    getDescription: (lvl) =>
      `Every click slash shakes loose +${Math.round((0.12 + (Math.max(1, lvl) - 1) * 0.05) * 100)}% of monster gold value for 20s.`,
  },
  {
    id: 'berserker_blade',
    name: 'Crimson Overdrive',
    hotkey: '5',
    unlockSwordLevel: 130,
    baseCost: 140000,
    costMult: 5.3,
    cooldown: 85,
    duration: 20,
    color: '#ef4444',
    icon: '🔥',
    getEffectValue: (lvl) => 1.8 + (lvl - 1) * 0.75,
    getDescription: (lvl) =>
      `Boosts Slash Damage by +${Math.round((1.8 + (Math.max(1, lvl) - 1) * 0.75) * 100)}% with oversized fire arcs for 20s.`,
  },
  {
    id: 'weakpoint_radar',
    name: "Hunter's Mark",
    hotkey: '6',
    unlockSwordLevel: 190,
    baseCost: 1200000,
    costMult: 5.6,
    cooldown: 90,
    duration: 16,
    color: '#ec4899',
    icon: '👁️',
    getEffectValue: (lvl) => 2.2 + (lvl - 1) * 0.55,
    getDescription: (lvl) =>
      `Constantly exposes Boss Weak Spots and amplifies Weak Spot damage by ×${(2.2 + (Math.max(1, lvl) - 1) * 0.55).toFixed(1)} for 16s.`,
  },
];

function buildStandardPerks(seedIndex: number): SpiritPerkDef[] {
  const dpsToSlashValues = [0.004, 0.005, 0.004, 0.006];
  const tapFeed = dpsToSlashValues[seedIndex % dpsToSlashValues.length];
  return [
    {
      unlockLevel: 10,
      name: 'Honed Enchantment',
      type: 'selfDpsMult',
      value: 1.0,
      label: '+100% This Spirit DPS',
    },
    {
      unlockLevel: 25,
      name: 'Soul Resonance',
      type: 'dpsToSlash',
      value: tapFeed,
      label: `+${(tapFeed * 100).toFixed(1)}% Total DPS added to Slash Damage`,
    },
    {
      unlockLevel: 50,
      name:
        seedIndex % 3 === 0
          ? 'Razor Alignment'
          : seedIndex % 3 === 1
            ? 'Gilded Binding'
            : 'Lethal Temper',
      type:
        seedIndex % 3 === 0
          ? 'critChance'
          : seedIndex % 3 === 1
            ? 'goldMult'
            : 'critDamage',
      value: seedIndex % 3 === 0 ? 0.02 : seedIndex % 3 === 1 ? 0.2 : 0.35,
      label:
        seedIndex % 3 === 0
          ? '+2% Crit Slash Chance'
          : seedIndex % 3 === 1
            ? '+20% Gold Dropped'
            : '+35% Crit Slash Damage',
    },
    {
      unlockLevel: 100,
      name: 'Ascended Sigil',
      type: 'allDpsMult',
      value: 0.25,
      label: '+25% All Spirit DPS',
    },
    {
      unlockLevel: 200,
      name: 'Sovereign Temper',
      type: 'slashMult',
      value: 0.35,
      label: '+35% Slash Damage',
    },
    {
      unlockLevel: 400,
      name: 'Mythic Overcharge',
      type: 'selfDpsMult',
      value: 3.0,
      label: '+300% This Spirit DPS',
    },
  ];
}

// Tap Titans-inspired autonomous Enchanted Spirit Blades (zero humanoid characters!)
const RAW_SPIRITS: Array<{
  id: string;
  name: string;
  title: string;
  accentColor: string;
  glowColor: string;
  runeSymbol: string;
}> = [
  {
    id: 'whisper_needle',
    name: 'Whispering Needle',
    title: 'Spectral Iron Stiletto',
    accentColor: '#94a3b8',
    glowColor: '#38bdf8',
    runeSymbol: '✦',
  },
  {
    id: 'cinder_brand',
    name: 'Cinderbrand Sigil',
    title: 'Floating Ember Wakizashi',
    accentColor: '#fb923c',
    glowColor: '#ef4444',
    runeSymbol: '🜂',
  },
  {
    id: 'gale_kukri',
    name: 'Zephyr Kukri',
    title: 'Wind-Bound Crescent',
    accentColor: '#34d399',
    glowColor: '#10b981',
    runeSymbol: '🜁',
  },
  {
    id: 'frost_shard',
    name: 'Rimeheart Gladius',
    title: 'Crystalline Ice Blade',
    accentColor: '#67e8f9',
    glowColor: '#06b6d4',
    runeSymbol: '❄',
  },
  {
    id: 'storm_rapier',
    name: 'Voltspike Estoc',
    title: 'Arc-Charged Foil',
    accentColor: '#fde047',
    glowColor: '#eab308',
    runeSymbol: '⚡',
  },
  {
    id: 'venom_kris',
    name: 'Nightshade Kris',
    title: 'Serpentine Spirit Dagger',
    accentColor: '#a3e635',
    glowColor: '#65a30d',
    runeSymbol: '☣',
  },
  {
    id: 'blood_nodachi',
    name: 'Sanguine Nodachi',
    title: 'Cursed Crimson Arc',
    accentColor: '#fb7185',
    glowColor: '#e11d48',
    runeSymbol: '🩸',
  },
  {
    id: 'solar_chakram',
    name: 'Helios Edge',
    title: 'Radiant Sunfire Saber',
    accentColor: '#fbbf24',
    glowColor: '#f97316',
    runeSymbol: '☀',
  },
  {
    id: 'phantom_zweihander',
    name: 'Wraith Zweihänder',
    title: 'Ethereal Relic Greatsword',
    accentColor: '#c084fc',
    glowColor: '#9333ea',
    runeSymbol: '☽',
  },
  {
    id: 'abyss_harpe',
    name: 'Tidebreaker Harpe',
    title: 'Deep-Trench Sickle Sword',
    accentColor: '#38bdf8',
    glowColor: '#2563eb',
    runeSymbol: '🌊',
  },
  {
    id: 'magma_executioner',
    name: 'Pyroclasm Cleaver',
    title: 'Molten Core Broadblade',
    accentColor: '#f97316',
    glowColor: '#dc2626',
    runeSymbol: '🌋',
  },
  {
    id: 'chrono_katana',
    name: 'Chronos Tachi',
    title: 'Time-Splitting Spirit Edge',
    accentColor: '#2dd4bf',
    glowColor: '#0d9488',
    runeSymbol: '⏳',
  },
  {
    id: 'dragon_fang',
    name: 'Bahamut Talon',
    title: 'Draconic Spirit Claymore',
    accentColor: '#f87171',
    glowColor: '#b91c1c',
    runeSymbol: '🐉',
  },
  {
    id: 'starlight_lance',
    name: 'Nebula Sabre',
    title: 'Comet-Forged Phantasm',
    accentColor: '#818cf8',
    glowColor: '#4f46e5',
    runeSymbol: '☄',
  },
  {
    id: 'eclipse_reaver',
    name: 'Eclipse Scytheblade',
    title: 'Umbral Horizon Cutter',
    accentColor: '#e879f9',
    glowColor: '#a21caf',
    runeSymbol: '🌑',
  },
  {
    id: 'singularity_edge',
    name: 'Omega Singularity',
    title: 'Genesis Spirit Sword',
    accentColor: '#f0abfc',
    glowColor: '#6366f1',
    runeSymbol: '✧',
  },
];

export const SPIRIT_BLADES: SpiritBladeDef[] = RAW_SPIRITS.map((raw, idx) => {
  // Exponential Tap Titans scaling across 16 tiers
  const baseCost = Math.round(50 * Math.pow(6.8, idx));
  const baseDps = Math.max(4, Math.round(4 * Math.pow(5.35, idx)));
  return {
    ...raw,
    baseCost,
    baseDps,
    perks: buildStandardPerks(idx),
  };
});

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'whetstone_of_ruin',
    name: 'Whetstone of Ruin',
    description: 'Permanently sharpens your mouse blade for massive Slash Damage.',
    icon: '🪨',
    color: '#38bdf8',
    maxLevel: 0,
    effectType: 'slashDamage',
    effectPerLevel: 0.35,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(Math.pow(lvl, 1.55))),
    formatEffect: (lvl) => `+${Math.round(lvl * 35)}% Slash Damage`,
  },
  {
    id: 'crown_of_greed',
    name: 'Gilded Plunder Crown',
    description: 'Increases Gold dropped by all monsters, mimics, and bosses.',
    icon: '👑',
    color: '#f59e0b',
    maxLevel: 0,
    effectType: 'goldBonus',
    effectPerLevel: 0.3,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(Math.pow(lvl, 1.55))),
    formatEffect: (lvl) => `+${Math.round(lvl * 30)}% Gold Dropped`,
  },
  {
    id: 'dragons_eye',
    name: "Crimson Dragon's Eye",
    description: 'Raises Critical Slash Chance and Critical Multiplier.',
    icon: '🐉',
    color: '#ef4444',
    maxLevel: 25,
    effectType: 'critChance',
    effectPerLevel: 0.015,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.5 * Math.pow(lvl, 1.65))),
    formatEffect: (lvl) => `+${(lvl * 1.5).toFixed(1)}% Crit Chance`,
  },
  {
    id: 'executioners_fang',
    name: "Executioner's Fang",
    description: 'Amplifies Critical Slash Damage dealt to monsters.',
    icon: '🦷',
    color: '#fb7185',
    maxLevel: 0,
    effectType: 'critDamage',
    effectPerLevel: 0.45,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(Math.pow(lvl, 1.5))),
    formatEffect: (lvl) => `+${Math.round(lvl * 45)}% Crit Damage`,
  },
  {
    id: 'serrated_cloak',
    name: 'Godslayer Sigil',
    description: 'Weakens Bosses directly, reducing all Boss Max HP.',
    icon: '💀',
    color: '#a855f7',
    maxLevel: 25,
    effectType: 'bossHpReduction',
    effectPerLevel: 0.02,
    allDamagePerLevel: 0.25,
    costFormula: (lvl) => Math.max(2, Math.ceil(2 * Math.pow(lvl, 1.75))),
    formatEffect: (lvl) => `-${Math.round(lvl * 2)}% Boss Max HP`,
  },
  {
    id: 'hourglass_of_dread',
    name: 'Hourglass of the Hunt',
    description: 'Extends the Boss Fight countdown timer.',
    icon: '⌛',
    color: '#2dd4bf',
    maxLevel: 30,
    effectType: 'bossTimer',
    effectPerLevel: 2,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.6))),
    formatEffect: (lvl) => `+${lvl * 2}s Boss Timer`,
  },
  {
    id: 'hunters_horn',
    name: 'Worldly Hunter Horn',
    description: 'Reduces lesser monsters required per stage before the Boss appears.',
    icon: '📯',
    color: '#fbbf24',
    maxLevel: 3,
    effectType: 'stageMonsterReduction',
    effectPerLevel: 1,
    allDamagePerLevel: 0.5,
    costFormula: (lvl) => Math.ceil(4 * Math.pow(lvl, 2.2)),
    formatEffect: (lvl) => `-${lvl} Monsters per Stage`,
  },
  {
    id: 'soul_prism',
    name: 'Astral Soul Prism',
    description: 'Multiplies Boss Relics earned when you Ascend (Prestige).',
    icon: '💎',
    color: '#818cf8',
    maxLevel: 0,
    effectType: 'relicBonus',
    effectPerLevel: 0.2,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(2, Math.ceil(2 * Math.pow(lvl, 1.7))),
    formatEffect: (lvl) => `+${Math.round(lvl * 20)}% Prestige Relics`,
  },
  {
    id: 'mimic_lure',
    name: 'Golden Mimic Lure',
    description: 'Attracts rare Treasure Mimics stuffed with 10× Gold.',
    icon: '🧰',
    color: '#eab308',
    maxLevel: 20,
    effectType: 'mimicChance',
    effectPerLevel: 0.015,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.3 * Math.pow(lvl, 1.6))),
    formatEffect: (lvl) => `+${(lvl * 1.5).toFixed(1)}% Mimic Chance`,
  },
  {
    id: 'bloodthirst_lens',
    name: 'Seeker Ruby Lens',
    description: 'Increases Weak Spot precision multiplier when slashing reticles.',
    icon: '🔮',
    color: '#ec4899',
    maxLevel: 0,
    effectType: 'weakSpotBonus',
    effectPerLevel: 0.35,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(Math.pow(lvl, 1.55))),
    formatEffect: (lvl) => `+${Math.round(lvl * 35)}% Weak Spot Damage`,
  },
  {
    id: 'chronos_hilt',
    name: 'Chronos Pommel',
    description: 'Reduces cooldowns of all 6 Active Blade Skills.',
    icon: '⚙️',
    color: '#06b6d4',
    maxLevel: 25,
    effectType: 'cooldownReduction',
    effectPerLevel: 0.02,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(2, Math.ceil(1.8 * Math.pow(lvl, 1.7))),
    formatEffect: (lvl) => `-${Math.round(lvl * 2)}% Skill Cooldowns`,
  },
  {
    id: 'phantom_scabbard',
    name: 'Sovereign Talisman',
    description: 'Amplifies All Damage across both Click Slashes and Spirit Blades.',
    icon: '🛡️',
    color: '#10b981',
    maxLevel: 0,
    effectType: 'allDamage',
    effectPerLevel: 0.4,
    allDamagePerLevel: 0.1,
    costFormula: (lvl) => Math.max(1, Math.ceil(Math.pow(lvl, 1.5))),
    formatEffect: (lvl) => `+${Math.round(lvl * 40)}% All Damage`,
  },
];

export const BIOMES: BiomeDef[] = [
  {
    id: 'whispering_woods',
    name: 'Whispering Wilds',
    skyTop: '#081c24',
    skyMid: '#0f3338',
    skyBottom: '#194a45',
    groundTop: '#16382b',
    groundBottom: '#091914',
    accentGlow: '#34d399',
    fogColor: 'rgba(52, 211, 153, 0.10)',
    particleColor: '#6ee7b7',
    archetypes: ['golem', 'arachne', 'wyvern'],
    bossArchetype: 'golem',
  },
  {
    id: 'sunken_crypt',
    name: 'Sunken Catacombs',
    skyTop: '#0f0b1e',
    skyMid: '#1d1536',
    skyBottom: '#2b1e4a',
    groundTop: '#201833',
    groundBottom: '#0b0814',
    accentGlow: '#a855f7',
    fogColor: 'rgba(168, 85, 247, 0.12)',
    particleColor: '#d8b4fe',
    archetypes: ['lich', 'arachne', 'golem'],
    bossArchetype: 'lich',
  },
  {
    id: 'molten_caldera',
    name: 'Cinderjaw Caldera',
    skyTop: '#1c0808',
    skyMid: '#3b1010',
    skyBottom: '#631d11',
    groundTop: '#36130d',
    groundBottom: '#140604',
    accentGlow: '#f97316',
    fogColor: 'rgba(249, 115, 22, 0.14)',
    particleColor: '#fdba74',
    archetypes: ['wyvern', 'golem', 'colossus'],
    bossArchetype: 'wyvern',
  },
  {
    id: 'frostpeak',
    name: 'Rimecrown Citadel',
    skyTop: '#071526',
    skyMid: '#0e2a47',
    skyBottom: '#1c496e',
    groundTop: '#173752',
    groundBottom: '#091826',
    accentGlow: '#38bdf8',
    fogColor: 'rgba(56, 189, 248, 0.13)',
    particleColor: '#bae6fd',
    archetypes: ['frostgiant', 'wyvern', 'golem'],
    bossArchetype: 'frostgiant',
  },
  {
    id: 'abyssal_trench',
    name: 'Maelstrom Trench',
    skyTop: '#04101f',
    skyMid: '#07243d',
    skyBottom: '#0d3b59',
    groundTop: '#0a293d',
    groundBottom: '#030f1a',
    accentGlow: '#06b6d4',
    fogColor: 'rgba(6, 182, 212, 0.14)',
    particleColor: '#67e8f9',
    archetypes: ['kraken', 'arachne', 'lich'],
    bossArchetype: 'kraken',
  },
  {
    id: 'brass_foundry',
    name: 'Clockwork Bastion',
    skyTop: '#17120a',
    skyMid: '#2e2212',
    skyBottom: '#4a3519',
    groundTop: '#2e2216',
    groundBottom: '#120d08',
    accentGlow: '#f59e0b',
    fogColor: 'rgba(245, 158, 11, 0.12)',
    particleColor: '#fde047',
    archetypes: ['colossus', 'golem', 'wyvern'],
    bossArchetype: 'colossus',
  },
  {
    id: 'astral_sanctum',
    name: 'Astral Rift Sanctum',
    skyTop: '#07061a',
    skyMid: '#151242',
    skyBottom: '#291e6b',
    groundTop: '#1c154a',
    groundBottom: '#08061c',
    accentGlow: '#818cf8',
    fogColor: 'rgba(129, 140, 248, 0.14)',
    particleColor: '#c7d2fe',
    archetypes: ['seraph', 'lich', 'colossus', 'kraken'],
    bossArchetype: 'seraph',
  },
];

const ARCHETYPE_NAMES: Record<
  BossArchetype,
  { wardens: string[]; bosses: string[]; epithets: string[]; colors: Array<[string, string, string]> }
> = {
  golem: {
    wardens: ['Mossback Hulker', 'Granite Sentinel', 'Runestone Brute', 'BasaltCrusher'],
    bosses: ['Kraghorn the Earthshaker', 'olith, Ancient Monolith', 'Gorath the Ruin Core'],
    epithets: ['Titan of Living Stone', 'Warden of the Shattered Crag', 'Colossus of Elder Roots'],
    colors: [
      ['#475569', '#334155', '#34d399'],
      ['#57534e', '#292524', '#f59e0b'],
      ['#3f6212', '#1a2e05', '#a3e635'],
    ],
  },
  arachne: {
    wardens: ['Gloomweaver Stalker', 'Venomfang Lurker', 'Chitin Skitterer', 'Duskspinner'],
    bosses: ['Arachne, Brood Sovereign', 'Vespera of the Silk Abyss', 'Nyxia, Eight-Eyed Terror'],
    epithets: ['Matriarch of Poison Silk', 'Fanged Nightmare', 'Empress of the Web'],
    colors: [
      ['#4c1d95', '#2e1065', '#a3e635'],
      ['#1e293b', '#0f172a', '#f43f5e'],
      ['#365314', '#1a2e05', '#fde047'],
    ],
  },
  wyvern: {
    wardens: ['Cinderwing Drake', 'Ashscale Hellion', 'Scorchmaw Wyrmling', 'Magmawing'],
    bosses: ['Ignisrex the Worldburner', 'Pyraxia, Dread Hellkite', 'Vulcanos of the Red Sky'],
    epithets: ['Scourge of Molten Skies', 'Sovereign of Cinders', 'Apex Flame Tyrant'],
    colors: [
      ['#b91c1c', '#7f1d1d', '#fde047'],
      ['#c2410c', '#7c2d12', '#38bdf8'],
      ['#6d28d9', '#3b0764', '#fb7185'],
    ],
  },
  lich: {
    wardens: ['Barrow Wraithlord', 'Soulcage Necrolyte', 'Grimward Archon', 'Dread Cantor'],
    bosses: ['Malakor the Undying King', 'Xylarion, Lich Patriarch', 'Mordecai of the Pale Crown'],
    epithets: ['Harvester of Forgotten Souls', 'Lord of the Ashen Throne', 'Archlich of Eternity'],
    colors: [
      ['#581c87', '#3b0764', '#2dd4bf'],
      ['#1e1b4b', '#090d16', '#a855f7'],
      ['#134e4a', '#042f2e', '#fde047'],
    ],
  },
  kraken: {
    wardens: ['Trench Mindflayer', 'Riptide Leviathan', 'Coral Tentaculor', 'Brine Stalker'],
    bosses: ['Charybdis of the Maelstrom', 'Cthulor, Deep Overlord', 'Thalassor the Tide Maw'],
    epithets: ['Terror of the Hadal Dark', 'Drowned Emperor', 'Devourer of Armadas'],
    colors: [
      ['#0e7490', '#164e63', '#fde047'],
      ['#1d4ed8', '#1e3a8a', '#f43f5e'],
      ['#0f766e', '#134e4a', '#e879f9'],
    ],
  },
  frostgiant: {
    wardens: ['Glacier Berserker', 'Hoarfrost Jarl', 'Blizzard Mauler', 'Permafrost Brute'],
    bosses: ['Ymir, Rimecrown Warlord', 'Skadias the Eternal Winter', 'Borealis Titan'],
    epithets: ['Herald of Absolute Zero', 'Breaker of Frozen Peaks', 'King of the Whiteout'],
    colors: [
      ['#0284c7', '#0c4a6e', '#e0f2fe'],
      ['#3b82f6', '#1e3a8a', '#67e8f9'],
      ['#475569', '#1e293b', '#38bdf8'],
    ],
  },
  colossus: {
    wardens: ['Aether Automaton', 'Brass Juggernaut', 'Furnace Warden', 'Clockwork Enforcer'],
    bosses: ['Omega-IX Forge Titan', 'Chrono-Colossus Prime', 'Vulcan Engine Sovereign'],
    epithets: ['Unstoppable Brass God', 'Heart of the Iron Citadel', 'Grand Mechanized Dreadnought'],
    colors: [
      ['#b45309', '#78350f', '#38bdf8'],
      ['#64748b', '#334155', '#f97316'],
      ['#a16207', '#422006', '#ef4444'],
    ],
  },
  seraph: {
    wardens: ['Astral Ophanim', 'Starfall Arbiter', 'Voidwing Herald', 'Eclipse Watcher'],
    bosses: ['Seraphiel of Six Halos', 'Azrael, Cosmic Sovereign', 'Hyperion the Star Eater'],
    epithets: ['Judge of the Astral Horizon', 'Singularity Incarnate', 'Final Celestial Trial'],
    colors: [
      ['#4f46e5', '#312e81', '#fde047'],
      ['#9333ea', '#581c87', '#67e8f9'],
      ['#e11d48', '#881337', '#f8fafc'],
    ],
  },
  mimic: {
    wardens: ['Gilded Treasure Mimic'],
    bosses: ['Grand Hoard Mimic'],
    epithets: ['Overflowing with Plunder!'],
    colors: [['#d97706', '#78350f', '#fde047']],
  },
};

export function getBiomeForStage(stage: number): BiomeDef {
  // Change biome every 5 stages!
  const index = Math.floor((stage - 1) / 5) % BIOMES.length;
  return BIOMES[index];
}

export function pickMonsterIdentity(
  stage: number,
  waveInStage: number,
  isBoss: boolean,
  isMimic: boolean
): {
  name: string;
  epithet: string;
  archetype: BossArchetype;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  seed: number;
} {
  const seed = stage * 97 + waveInStage * 31;
  if (isMimic) {
    return {
      name: 'Gilded Treasure Mimic',
      epithet: '10× Bonus Gold Bounty!',
      archetype: 'mimic',
      primaryColor: '#d97706',
      secondaryColor: '#78350f',
      eyeColor: '#fef08a',
      seed,
    };
  }

  const biome = getBiomeForStage(stage);
  const archetype = isBoss
    ? stage % 5 === 0
      ? biome.bossArchetype
      : biome.archetypes[stage % biome.archetypes.length]
    : biome.archetypes[(stage + waveInStage) % biome.archetypes.length];

  const pool = ARCHETYPE_NAMES[archetype];
  const palette = pool.colors[seed % pool.colors.length];

  if (isBoss) {
    const rawBossName = pool.bosses[(stage + Math.floor(stage / 5)) % pool.bosses.length];
    const fixedName = rawBossName.startsWith('olith') ? 'Megalith, Ancient Monolith' : rawBossName;
    const epithet =
      stage % 5 === 0
        ? `★ WORLD BOSS · ${pool.epithets[stage % pool.epithets.length]}`
        : pool.epithets[stage % pool.epithets.length];
    return {
      name: fixedName,
      epithet,
      archetype,
      primaryColor: palette[0],
      secondaryColor: palette[1],
      eyeColor: palette[2],
      seed,
    };
  }

  const wardenName = pool.wardens[seed % pool.wardens.length];
  return {
    name: wardenName,
    epithet: `${biome.name} Lv.${stage}`,
    archetype,
    primaryColor: palette[0],
    secondaryColor: palette[1],
    eyeColor: palette[2],
    seed,
  };
}

// Sword Mastery milestone multiplier (like Tap Titans' x2 / x3 every 25 sword levels!)
export function getSwordMasteryMultiplier(swordLevel: number): number {
  let mult = 1;
  const tiers25 = Math.floor(swordLevel / 25);
  for (let i = 1; i <= tiers25; i++) {
    if (i % 4 === 0) {
      mult *= 3; // Level 100, 200, 300... gives 3x!
    } else {
      mult *= 2; // Level 25, 50, 75... gives 2x!
    }
  }
  return mult;
}

export function getNextSwordMasteryInfo(swordLevel: number): { nextLevel: number; mult: number } {
  const nextLevel = (Math.floor(swordLevel / 25) + 1) * 25;
  const tier = nextLevel / 25;
  return {
    nextLevel,
    mult: tier % 4 === 0 ? 3 : 2,
  };
}

export function getSwordUpgradeCost(level: number): number {
  // Smooth Tap Titans sword cost curve
  return Math.max(5, Math.floor(5 * Math.pow(1.072, level - 1) * (1 + (level - 1) * 0.12)));
}

export function getBaseSwordSlashDamage(level: number): number {
  const base = level * Math.pow(1.05, Math.max(0, level - 1));
  return base * getSwordMasteryMultiplier(level);
}

export function getSpiritUpgradeCost(spirit: SpiritBladeDef, currentLevel: number): number {
  return Math.max(
    spirit.baseCost,
    Math.floor(spirit.baseCost * Math.pow(1.082, currentLevel))
  );
}

export function getSpiritPerkCost(spirit: SpiritBladeDef, perk: SpiritPerkDef): number {
  return Math.floor(getSpiritUpgradeCost(spirit, perk.unlockLevel) * 4.5);
}

export function getMonsterBaseHp(stage: number): number {
  // Balanced Tap Titans exponential monster HP curve
  if (stage <= 1) return 22;
  const earlyCurve = 22 * Math.pow(1.39, Math.min(stage - 1, 25));
  if (stage <= 26) return Math.round(earlyCurve);
  return Math.round(earlyCurve * Math.pow(1.29, stage - 26));
}

export function getBossHpMultiplier(stage: number): number {
  if (stage % 10 === 0) return 7.5;
  if (stage % 5 === 0) return 5.5;
  return 3.4;
}

export function getMonsterBaseGold(hp: number, stage: number): number {
  return Math.max(1, Math.ceil((hp * 0.095 + stage * 0.6) * Math.pow(1.015, Math.min(stage, 80))));
}
