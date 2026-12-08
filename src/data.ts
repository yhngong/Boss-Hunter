import {
  ActiveSkillDef,
  ArtifactDef,
  BiomeDef,
  BladeRuneDef,
  BossArchetype,
  MilestoneDef,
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
    bonusValue: 0.05,
    bonusLabel: '+5% Slash Damage',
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
    guardColor: '#eab308',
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
  {
    id: 'zenith',
    name: 'Zenith',
    subtitle:
      'Twelve blades converged — all sword boosts, rainbow boomerang arcs & Stardust Guardian',
    shape: 'zenith',
    unlockSwordLevel: 0, // Stage 500 milestone exclusive!
    unlockStage: 500,
    bladePrimary: '#b0f7d4',
    bladeSecondary: '#6d4aff',
    edgeHighlight: '#ffd6eb',
    guardColor: '#149b9b',
    gripColor: '#4b389e',
    slashColor: '#aef7cf',
    slashGlow: '#7c3aed',
    bonusType: 'allSwords',
    bonusValue: 1,
    bonusLabel: 'All Sword Boosts',
  },
];

export const ACTIVE_SKILLS: ActiveSkillDef[] = [
  {
    id: 'heavenly_cleave',
    name: 'Heavenly Cleave',
    hotkey: '1',
    unlockSwordLevel: 10,
    baseCost: 160,
    costMult: 6.4,
    cooldown: 28,
    duration: 0,
    color: '#cbd5e1',
    getEffectValue: (lvl) => 24 + (lvl - 1) * 12,
    getDescription: (lvl) =>
      `Auto-calls a colossal sky-blade dealing ${24 + (Math.max(1, lvl) - 1) * 12}x Slash Damage.`,
  },
  {
    id: 'phantom_flurry',
    name: 'Phantom Flurry',
    hotkey: '2',
    unlockSwordLevel: 25,
    baseCost: 1100,
    costMult: 6.8,
    cooldown: 46,
    duration: 14,
    color: '#cbd5e1',
    getEffectValue: (lvl) => 4 + (lvl - 1) * 1.5,
    getDescription: (lvl) =>
      `Auto-unleashes ${4 + (Math.max(1, lvl) - 1) * 1.5} phantom slashes/sec for 14s.`,
  },
  {
    id: 'keen_edge',
    name: 'Keen Edge',
    hotkey: '3',
    unlockSwordLevel: 50,
    baseCost: 8500,
    costMult: 7.2,
    cooldown: 52,
    duration: 18,
    color: '#cbd5e1',
    getEffectValue: (lvl) => Math.min(0.65, 0.25 + (lvl - 1) * 0.05),
    getDescription: (lvl) =>
      `Auto-grants +${Math.round(Math.min(0.65, 0.25 + (Math.max(1, lvl) - 1) * 0.05) * 100)}% Crit Slash Chance for 18s.`,
  },
  {
    id: 'golden_plunder',
    name: 'Golden Plunder',
    hotkey: '4',
    unlockSwordLevel: 85,
    baseCost: 75000,
    costMult: 7.5,
    cooldown: 60,
    duration: 18,
    color: '#d4be8d',
    getEffectValue: (lvl) => 0.1 + (lvl - 1) * 0.04,
    getDescription: (lvl) =>
      `Every slash shakes loose +${Math.round((0.1 + (Math.max(1, lvl) - 1) * 0.04) * 100)}% monster gold for 18s.`,
  },
  {
    id: 'berserker_blade',
    name: 'Iron Overdrive',
    hotkey: '5',
    unlockSwordLevel: 130,
    baseCost: 720000,
    costMult: 7.8,
    cooldown: 68,
    duration: 16,
    color: '#cbd5e1',
    getEffectValue: (lvl) => 0.85 + (lvl - 1) * 0.35,
    getDescription: (lvl) =>
      `Auto-boosts Slash Damage by +${Math.round((0.85 + (Math.max(1, lvl) - 1) * 0.35) * 100)}% for 16s.`,
  },
  {
    id: 'weakpoint_radar',
    name: "Hunter's Mark",
    hotkey: '6',
    unlockSwordLevel: 190,
    baseCost: 7500000,
    costMult: 8.2,
    cooldown: 72,
    duration: 15,
    color: '#cbd5e1',
    getEffectValue: (lvl) => 1.5 + (lvl - 1) * 0.3,
    getDescription: (lvl) =>
      `Auto-exposes Weak Spots and amplifies Weak Spot damage by x${(1.5 + (Math.max(1, lvl) - 1) * 0.3).toFixed(1)} for 15s.`,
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
}> = [
  {
    id: 'whisper_needle',
    name: 'Whispering Needle',
    title: 'Spectral Iron Stiletto',
    accentColor: '#94a3b8',
    glowColor: '#38bdf8',
  },
  {
    id: 'cinder_brand',
    name: 'Cinderbrand Sigil',
    title: 'Floating Ember Wakizashi',
    accentColor: '#fb923c',
    glowColor: '#ef4444',
  },
  {
    id: 'gale_kukri',
    name: 'Zephyr Kukri',
    title: 'Wind-Bound Crescent',
    accentColor: '#34d399',
    glowColor: '#10b981',
  },
  {
    id: 'frost_shard',
    name: 'Rimeheart Gladius',
    title: 'Crystalline Ice Blade',
    accentColor: '#67e8f9',
    glowColor: '#06b6d4',
  },
  {
    id: 'storm_rapier',
    name: 'Voltspike Estoc',
    title: 'Arc-Charged Foil',
    accentColor: '#fde047',
    glowColor: '#eab308',
  },
  {
    id: 'venom_kris',
    name: 'Nightshade Kris',
    title: 'Serpentine Spirit Dagger',
    accentColor: '#a3e635',
    glowColor: '#65a30d',
  },
  {
    id: 'blood_nodachi',
    name: 'Sanguine Nodachi',
    title: 'Cursed Crimson Arc',
    accentColor: '#fb7185',
    glowColor: '#e11d48',
  },
  {
    id: 'solar_chakram',
    name: 'Helios Edge',
    title: 'Radiant Sunfire Saber',
    accentColor: '#fbbf24',
    glowColor: '#f97316',
  },
  {
    id: 'phantom_zweihander',
    name: 'Wraith Zweihander',
    title: 'Ethereal Relic Greatsword',
    accentColor: '#c084fc',
    glowColor: '#9333ea',
  },
  {
    id: 'abyss_harpe',
    name: 'Tidebreaker Harpe',
    title: 'Deep-Trench Sickle Sword',
    accentColor: '#38bdf8',
    glowColor: '#2563eb',
  },
  {
    id: 'magma_executioner',
    name: 'Pyroclasm Cleaver',
    title: 'Molten Core Broadblade',
    accentColor: '#f97316',
    glowColor: '#dc2626',
  },
  {
    id: 'chrono_katana',
    name: 'Chronos Tachi',
    title: 'Time-Splitting Spirit Edge',
    accentColor: '#2dd4bf',
    glowColor: '#0d9488',
  },
  {
    id: 'dragon_fang',
    name: 'Bahamut Talon',
    title: 'Draconic Spirit Claymore',
    accentColor: '#f87171',
    glowColor: '#b91c1c',
  },
  {
    id: 'starlight_lance',
    name: 'Nebula Sabre',
    title: 'Comet-Forged Phantasm',
    accentColor: '#818cf8',
    glowColor: '#4f46e5',
  },
  {
    id: 'eclipse_reaver',
    name: 'Eclipse Scytheblade',
    title: 'Umbral Horizon Cutter',
    accentColor: '#e879f9',
    glowColor: '#a21caf',
  },
  {
    id: 'singularity_edge',
    name: 'Omega Singularity',
    title: 'Genesis Spirit Sword',
    accentColor: '#f0abfc',
    glowColor: '#6366f1',
  },
];

export const SPIRIT_BLADES: SpiritBladeDef[] = RAW_SPIRITS.map((raw, idx) => {
  // Steep exponential Tap Titans cost scaling across 16 tiers!
  const baseCost = Math.round(55 * Math.pow(8.4, idx));
  const baseDps = Math.max(3, Math.round(3.6 * Math.pow(4.85, idx)));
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
    color: '#38bdf8',
    maxLevel: 0,
    effectType: 'slashDamage',
    effectPerLevel: 0.35,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.95))),
    formatEffect: (lvl) => `+${Math.round(lvl * 35)}% Slash Damage`,
  },
  {
    id: 'crown_of_greed',
    name: 'Gilded Plunder Crown',
    description: 'Increases Gold dropped by all monsters, mimics, and bosses.',
    color: '#f59e0b',
    maxLevel: 0,
    effectType: 'goldBonus',
    effectPerLevel: 0.3,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.95))),
    formatEffect: (lvl) => `+${Math.round(lvl * 30)}% Gold Dropped`,
  },
  {
    id: 'dragons_eye',
    name: "Crimson Dragon's Eye",
    description: 'Raises Critical Slash Chance and Critical Multiplier.',
    color: '#ef4444',
    maxLevel: 25,
    effectType: 'critChance',
    effectPerLevel: 0.015,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(2, Math.ceil(2.0 * Math.pow(lvl, 2.05))),
    formatEffect: (lvl) => `+${(lvl * 1.5).toFixed(1)}% Crit Chance`,
  },
  {
    id: 'executioners_fang',
    name: "Executioner's Fang",
    description: 'Amplifies Critical Slash Damage dealt to monsters.',
    color: '#fb7185',
    maxLevel: 0,
    effectType: 'critDamage',
    effectPerLevel: 0.45,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.9))),
    formatEffect: (lvl) => `+${Math.round(lvl * 45)}% Crit Damage`,
  },
  {
    id: 'serrated_cloak',
    name: 'Godslayer Sigil',
    description: 'Weakens Bosses directly, reducing all Boss Max HP.',
    color: '#a855f7',
    maxLevel: 25,
    effectType: 'bossHpReduction',
    effectPerLevel: 0.02,
    allDamagePerLevel: 0.25,
    costFormula: (lvl) => Math.max(2, Math.ceil(2.6 * Math.pow(lvl, 2.15))),
    formatEffect: (lvl) => `-${Math.round(lvl * 2)}% Boss Max HP`,
  },
  {
    id: 'hourglass_of_dread',
    name: 'Hourglass of the Hunt',
    description: 'Extends the Boss Fight countdown timer.',
    color: '#2dd4bf',
    maxLevel: 30,
    effectType: 'bossTimer',
    effectPerLevel: 2,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(2, Math.ceil(1.8 * Math.pow(lvl, 2.0))),
    formatEffect: (lvl) => `+${lvl * 2}s Boss Timer`,
  },
  {
    id: 'hunters_horn',
    name: 'Worldly Hunter Horn',
    description: 'Reduces lesser monsters required per stage before the Boss appears.',
    color: '#fbbf24',
    maxLevel: 3,
    effectType: 'stageMonsterReduction',
    effectPerLevel: 1,
    allDamagePerLevel: 0.5,
    costFormula: (lvl) => Math.ceil(6 * Math.pow(lvl, 2.6)),
    formatEffect: (lvl) => `-${lvl} Monsters per Stage`,
  },
  {
    id: 'soul_prism',
    name: 'Astral Soul Prism',
    description: 'Multiplies Boss Relics earned when you Ascend (Prestige).',
    color: '#818cf8',
    maxLevel: 0,
    effectType: 'relicBonus',
    effectPerLevel: 0.2,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(2, Math.ceil(2.5 * Math.pow(lvl, 2.1))),
    formatEffect: (lvl) => `+${Math.round(lvl * 20)}% Prestige Relics`,
  },
  {
    id: 'mimic_lure',
    name: 'Golden Mimic Lure',
    description: 'Attracts rare Treasure Mimics stuffed with 10x Gold.',
    color: '#eab308',
    maxLevel: 20,
    effectType: 'mimicChance',
    effectPerLevel: 0.015,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(2, Math.ceil(1.8 * Math.pow(lvl, 2.0))),
    formatEffect: (lvl) => `+${(lvl * 1.5).toFixed(1)}% Mimic Chance`,
  },
  {
    id: 'bloodthirst_lens',
    name: 'Seeker Ruby Lens',
    description: 'Increases Weak Spot precision multiplier when slashing reticles.',
    color: '#ec4899',
    maxLevel: 0,
    effectType: 'weakSpotBonus',
    effectPerLevel: 0.35,
    allDamagePerLevel: 0.15,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.95))),
    formatEffect: (lvl) => `+${Math.round(lvl * 35)}% Weak Spot Damage`,
  },
  {
    id: 'chronos_hilt',
    name: 'Chronos Pommel',
    description: 'Reduces cooldowns of all 6 Active Blade Skills.',
    color: '#06b6d4',
    maxLevel: 25,
    effectType: 'cooldownReduction',
    effectPerLevel: 0.02,
    allDamagePerLevel: 0.2,
    costFormula: (lvl) => Math.max(2, Math.ceil(2.2 * Math.pow(lvl, 2.1))),
    formatEffect: (lvl) => `-${Math.round(lvl * 2)}% Skill Cooldowns`,
  },
  {
    id: 'phantom_scabbard',
    name: 'Sovereign Talisman',
    description: 'Amplifies All Damage across both Click Slashes and Spirit Blades.',
    color: '#10b981',
    maxLevel: 0,
    effectType: 'allDamage',
    effectPerLevel: 0.4,
    allDamagePerLevel: 0.1,
    costFormula: (lvl) => Math.max(1, Math.ceil(1.4 * Math.pow(lvl, 1.9))),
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
  roaring_titan: {
    wardens: ['Titan Spawn'],
    bosses: ['The Titan'],
    epithets: ['Harbinger of the Dark Fountain'],
    colors: [['#07070d', '#cbd5e1', '#ffffff']],
  },
  roaring_knight: {
    wardens: ['Knight Phantom'],
    bosses: ['The Roaring Knight'],
    epithets: ['Sovereign of the Black Knife'],
    colors: [['#040408', '#94a3b8', '#ffffff']],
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
      epithet: '10x Bonus Gold Bounty!',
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
        ? `WORLD BOSS - ${pool.epithets[stage % pool.epithets.length]}`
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

// Sword Mastery milestone multiplier (tempered every 25 sword levels!)
export function getSwordMasteryMultiplier(swordLevel: number): number {
  let mult = 1;
  const tiers25 = Math.floor(swordLevel / 25);
  for (let i = 1; i <= tiers25; i++) {
    if (i % 4 === 0) {
      mult *= 2; // Level 100, 200, 300... gives 2x!
    } else {
      mult *= 1.5; // Level 25, 50, 75... gives 1.5x!
    }
  }
  return mult;
}

export function getNextSwordMasteryInfo(swordLevel: number): { nextLevel: number; mult: number } {
  const nextLevel = (Math.floor(swordLevel / 25) + 1) * 25;
  const tier = nextLevel / 25;
  return {
    nextLevel,
    mult: tier % 4 === 0 ? 2 : 1.5,
  };
}

export function getSwordUpgradeCost(level: number): number {
  // Steep Tap Titans sword upgrade cost curve!
  return Math.max(
    10,
    Math.floor(10 * Math.pow(1.158, level - 1) * (1 + (level - 1) * 0.2))
  );
}

export function getBaseSwordSlashDamage(level: number): number {
  const base = (1.425 + level * 0.975) * Math.pow(1.038, Math.max(0, level - 1));
  return base * getSwordMasteryMultiplier(level);
}

export function getSpiritUpgradeCost(spirit: SpiritBladeDef, currentLevel: number): number {
  return Math.max(
    spirit.baseCost,
    Math.floor(
      spirit.baseCost * Math.pow(1.17, currentLevel) * (1 + currentLevel * 0.08)
    )
  );
}

export function getSpiritPerkCost(spirit: SpiritBladeDef, perk: SpiritPerkDef): number {
  return Math.floor(getSpiritUpgradeCost(spirit, perk.unlockLevel) * 6.5);
}

export function getMonsterBaseHp(stage: number): number {
  // Steep Tap Titans exponential monster HP scaling!
  if (stage <= 1) return 45;
  const tier1 = 45 * Math.pow(1.64, Math.min(stage - 1, 19));
  if (stage <= 20) return Math.round(tier1);
  const tier2 = tier1 * Math.pow(1.56, Math.min(stage - 20, 30));
  if (stage <= 50) return Math.round(tier2);
  return Math.round(tier2 * Math.pow(1.49, stage - 50));
}

export function getBossHpMultiplier(stage: number): number {
  const escalation = Math.min(3.0, Math.floor(stage / 4) * 0.25);
  if (stage % 10 === 0) return 13.0 + escalation;
  if (stage % 5 === 0) return 9.5 + escalation;
  return 6.2 + escalation;
}

export function getMonsterBaseGold(hp: number, stage: number): number {
  return Math.max(2, Math.ceil(Math.pow(hp, 0.9) * 0.22 + stage * 1.4));
}

export const BLADE_RUNES: BladeRuneDef[] = [
  {
    id: 'chain_lightning',
    name: 'Stormchain Rune',
    unlockSwordLevel: 15,
    baseCost: 320,
    costMult: 5.8,
    maxLevel: 25,
    color: '#38bdf8',
    getEffectValue: (lvl) => 0.35 + Math.max(0, lvl - 1) * 0.16,
    getDescription: (lvl) =>
      `Manual slashes arc pixel lightning across up to 4 enemies for ${Math.round((0.35 + Math.max(0, lvl - 1) * 0.16) * 100)}% Slash Damage.`,
  },
  {
    id: 'cinderburn',
    name: 'Cinderbrand Rune',
    unlockSwordLevel: 40,
    baseCost: 4800,
    costMult: 6.2,
    maxLevel: 25,
    color: '#fb923c',
    getEffectValue: (lvl) => 0.45 + Math.max(0, lvl - 1) * 0.2,
    getDescription: (lvl) =>
      `Ignites slashed foes for ${Math.round((0.45 + Math.max(0, lvl - 1) * 0.2) * 100)}% Slash DPS over 3s & blasts nearby foes on kill.`,
  },
  {
    id: 'frostshatter',
    name: 'Rimeshatter Rune',
    unlockSwordLevel: 75,
    baseCost: 68000,
    costMult: 6.6,
    maxLevel: 20,
    color: '#67e8f9',
    getEffectValue: (lvl) => 0.3 + Math.max(0, lvl - 1) * 0.14,
    getDescription: (lvl) =>
      `Crits chill foes (-35% speed) and deal +${Math.round((0.3 + Math.max(0, lvl - 1) * 0.14) * 100)}% shatter damage to chilled or stunned foes.`,
  },
  {
    id: 'echo_slash',
    name: 'Phantom Echo Rune',
    unlockSwordLevel: 120,
    baseCost: 950000,
    costMult: 7.4,
    maxLevel: 15,
    color: '#c084fc',
    getEffectValue: (lvl) => Math.min(0.65, 0.18 + Math.max(0, lvl - 1) * 0.035),
    getDescription: (lvl) =>
      `${Math.round(Math.min(0.65, 0.18 + Math.max(0, lvl - 1) * 0.035) * 100)}% chance on manual slashes & Big Slashes to unleash a 75%-power twin Echo Slash.`,
  },
];

export function getRuneUpgradeCost(rune: BladeRuneDef, currentLevel: number): number {
  return Math.floor(rune.baseCost * Math.pow(rune.costMult, currentLevel));
}

export const BESTIARY_SPECIES: Array<{
  archetype: BossArchetype;
  title: string;
  habitat: string;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
}> = [
  {
    archetype: 'golem',
    title: 'Runestone Golem',
    habitat: 'Whispering Wilds',
    primaryColor: '#475569',
    secondaryColor: '#334155',
    eyeColor: '#34d399',
  },
  {
    archetype: 'arachne',
    title: 'Gloomweaver Arachne',
    habitat: 'Sunken Catacombs',
    primaryColor: '#4c1d95',
    secondaryColor: '#2e1065',
    eyeColor: '#a3e635',
  },
  {
    archetype: 'wyvern',
    title: 'Cinderwing Hellkite',
    habitat: 'Cinderjaw Caldera',
    primaryColor: '#b91c1c',
    secondaryColor: '#7f1d1d',
    eyeColor: '#fde047',
  },
  {
    archetype: 'lich',
    title: 'Undying Archlich',
    habitat: 'Sunken Catacombs',
    primaryColor: '#581c87',
    secondaryColor: '#3b0764',
    eyeColor: '#2dd4bf',
  },
  {
    archetype: 'frostgiant',
    title: 'Rimecrown Jotunn',
    habitat: 'Rimecrown Citadel',
    primaryColor: '#0284c7',
    secondaryColor: '#0c4a6e',
    eyeColor: '#e0f2fe',
  },
  {
    archetype: 'kraken',
    title: 'Maelstrom Kraken',
    habitat: 'Maelstrom Trench',
    primaryColor: '#0e7490',
    secondaryColor: '#164e63',
    eyeColor: '#fde047',
  },
  {
    archetype: 'colossus',
    title: 'Clockwork Colossus',
    habitat: 'Clockwork Bastion',
    primaryColor: '#b45309',
    secondaryColor: '#78350f',
    eyeColor: '#38bdf8',
  },
  {
    archetype: 'seraph',
    title: 'Astral Ophanim',
    habitat: 'Astral Rift Sanctum',
    primaryColor: '#4f46e5',
    secondaryColor: '#312e81',
    eyeColor: '#fde047',
  },
  {
    archetype: 'mimic',
    title: 'Gilded Treasure Mimic',
    habitat: 'All Hunting Grounds',
    primaryColor: '#d97706',
    secondaryColor: '#78350f',
    eyeColor: '#fde047',
  },
];

export const HUNTER_MILESTONES: MilestoneDef[] = [
  {
    id: 'slay_50',
    name: 'Bloodied Edge',
    description: 'Slay 50 Monsters across the realms.',
    bonusType: 'allDmg',
    bonusValue: 0.15,
    bonusLabel: '+15% All Damage',
    relicReward: 1,
    getProgress: (s) => ({ cur: s.stats.monstersSlain, target: 50 }),
  },
  {
    id: 'slashes_500',
    name: 'Relentless Steel',
    description: 'Perform 500 manual sword slashes.',
    bonusType: 'slashDmg',
    bonusValue: 0.25,
    bonusLabel: '+25% Slash Damage',
    relicReward: 1,
    getProgress: (s) => ({ cur: s.stats.totalSlashes, target: 500 }),
  },
  {
    id: 'combo_30',
    name: 'Whirlwind Tempo',
    description: 'Reach a 30-Hit Slash Combo.',
    bonusType: 'critChance',
    bonusValue: 0.04,
    bonusLabel: '+4% Crit Chance',
    relicReward: 2,
    getProgress: (s) => ({ cur: s.stats.bestCombo ?? 0, target: 30 }),
  },
  {
    id: 'weakspot_20',
    name: 'Heartseeker',
    description: 'Shatter 20 Weak Spot reticles.',
    bonusType: 'weakSpot',
    bonusValue: 0.3,
    bonusLabel: '+30% Weak Spot Damage',
    relicReward: 2,
    getProgress: (s) => ({ cur: s.stats.weakSpotsHit, target: 20 }),
  },
  {
    id: 'parry_5',
    name: 'Spellbreaker Parry',
    description: 'Deflect 5 Boss Orbs back into Bosses.',
    bonusType: 'critMult',
    bonusValue: 0.5,
    bonusLabel: '+50% Crit Damage',
    relicReward: 3,
    getProgress: (s) => ({ cur: s.stats.orbsParried ?? 0, target: 5 }),
  },
  {
    id: 'meteor_3',
    name: 'Starfall Harvester',
    description: 'Slice open 3 Falling Star Caches in midair.',
    bonusType: 'goldMult',
    bonusValue: 0.3,
    bonusLabel: '+30% Gold Dropped',
    relicReward: 3,
    getProgress: (s) => ({ cur: s.stats.meteorsSliced ?? 0, target: 3 }),
  },
  {
    id: 'stage_15',
    name: 'Catacomb Vanguard',
    description: 'Conquer Stage 15.',
    bonusType: 'allDmg',
    bonusValue: 0.3,
    bonusLabel: '+30% All Damage',
    relicReward: 4,
    getProgress: (s) => ({ cur: s.highestStage, target: 15 }),
  },
  {
    id: 'bosses_25',
    name: 'Titan Executioner',
    description: 'Slay 25 Stage Final Bosses.',
    bonusType: 'slashDmg',
    bonusValue: 0.45,
    bonusLabel: '+45% Slash Damage',
    relicReward: 5,
    getProgress: (s) => ({ cur: s.stats.bossesSlain, target: 25 }),
  },
  {
    id: 'combo_75',
    name: 'Unbroken Tempest',
    description: 'Reach a 75-Hit Slash Combo.',
    bonusType: 'critChance',
    bonusValue: 0.06,
    bonusLabel: '+6% Crit Chance',
    relicReward: 6,
    getProgress: (s) => ({ cur: s.stats.bestCombo ?? 0, target: 75 }),
  },
  {
    id: 'parry_25',
    name: 'Aegis Sovereign',
    description: 'Deflect 25 Boss Orbs back into Bosses.',
    bonusType: 'critMult',
    bonusValue: 1.0,
    bonusLabel: '+100% Crit Damage',
    relicReward: 8,
    getProgress: (s) => ({ cur: s.stats.orbsParried ?? 0, target: 25 }),
  },
  {
    id: 'stage_100',
    name: 'Hundredth Horizon',
    description: 'Conquer Stage 100.',
    bonusType: 'allDmg',
    bonusValue: 0.75,
    bonusLabel: '+75% All Damage',
    relicReward: 15,
    getProgress: (s) => ({ cur: s.highestStage, target: 100 }),
  },
  {
    id: 'stage_500',
    name: 'Zenith Ascendant',
    description: 'Reach Stage 500 and claim the Zenith.',
    bonusType: 'allDmg',
    bonusValue: 2.0,
    bonusLabel: '+200% All Damage',
    relicReward: 50,
    getProgress: (s) => ({ cur: s.highestStage, target: 500 }),
  },
];
