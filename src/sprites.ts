import {
  BladeRuneId,
  BossArchetype,
  MonsterInstance,
  SkillId,
  SwordBladeShape,
  SwordSkinDef,
} from './types';

const OUTLINE = '#141020';

function makePixelCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return c;
}

export function compileGridSprite(
  rows: readonly string[],
  palette: Record<string, string>,
  scale = 1
): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 1;
  const c = makePixelCanvas(w * scale, h * scale);
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

export function makeFlashSprite(src: HTMLCanvasElement, flashColor = '#FFFFFF'): HTMLCanvasElement {
  const c = makePixelCanvas(src.width, src.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = flashColor;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// ============================================================================
// 1. 13 UNIQUE PIXEL-ART MOUSE SWORD CURSORS (28x28 NATIVE GRID, TIP AT (1, 1))
//    Each weapon has a distinct silhouette, blade geometry, guard & pommel!
// ============================================================================

const SWORD_GRIDS: Record<SwordBladeShape, readonly string[]> = {
  // 1. Compact Bowie Hunting Dirk (short stout clip-point blade + single-side brass knuckle bow)
  dirk: [
    'OOO.........................',
    'OWHPO.......................',
    'OHPSPOO.....................',
    '.OHPSMSOO...................',
    '..OHPSMSOO..................',
    '...OHPSMSOO.................',
    '....OHPSMSOO................',
    '.....OHPSMSOO...............',
    '......OHPSMSOO..............',
    '.......OHPSMO..OO...........',
    '........OHPSOGGGDO..........',
    '........OOHGGGDDO...........',
    '.......OGGDDOKKLOO..........',
    '......OGDO..OKLKOO..........',
    '......OGDO...OKLKOO.........',
    '.......OGDO...OKGOO.........',
    '........OGGDOOOGGDO.........',
    '.........OOOOOOO.OO.........',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 2. Classic Cruciform Knight Broadsword (straight blade, deep central fuller, wide square-quillon crossguard, wheel pommel)
  knight: [
    'OOO.........................',
    'OWHO........................',
    'OWHPPO......................',
    '.OHPMPSO....................',
    '..OHPMPSOO..................',
    '...OHPMPSOO.................',
    '....OHPMPSOO................',
    '.....OHPMPSOO...............',
    '......OHPMPSOO..............',
    '.......OHPMPSOO.............',
    '........OHPMPSOO............',
    '.........OHPMPSOO....OOO....',
    '..........OHPMPSO..OOGGGO...',
    '...........OHPMPOOGGGDDGO...',
    '............OOHPGGGCGDDO....',
    '...........OGGGDDDKKLOO.....',
    '.........OOGGDO..OKLKOO.....',
    '........OGGGDO....OKLKOO....',
    '........OGGDO......OKLKOO...',
    '.........OOO........OGGGOO..',
    '....................OGWDGO..',
    '....................OGGDGO..',
    '.....................OOOO...',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 3. Viperfang Dueling Rapier (razor-thin 2px needle estoc + large ornate swept-cup & hollow loop basket hilt)
  rapier: [
    'OO..........................',
    'OWO.........................',
    '.OWHO.......................',
    '..OWPO......................',
    '...OHPO.....................',
    '....OHPO....................',
    '.....OHPO...................',
    '......OHPO..................',
    '.......OHPO.................',
    '........OHPO................',
    '.........OHPO...............',
    '..........OHPO...OOOOOO.....',
    '...........OHPO.OGGGGGGO....',
    '............OHPOGDO..OGDO...',
    '...........OOGGGGGCO..OGDO..',
    '..........OGDO.OGGGDO.OGDO..',
    '.........OGDO..OGCCDOOGDO...',
    '.........OGDO...OKLKOGGDO...',
    '..........OGDO...OKLKOOO....',
    '...........OGGDO..OKLKOO....',
    '............OOOO...OGGGOO...',
    '....................OGCGO...',
    '.....................OOO....',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 4. Crimson Moon Katana (gracefully curved single-edged blade, wavy crimson hamon, gold-rimmed black tsuba disc, long tsuka)
  katana: [
    '.OOOO.......................',
    'OWWHHO......................',
    '.OWWHHPO....................',
    '..OOWHHPPO..................',
    '....OOWHHPSO................',
    '......OOWHPSOO..............',
    '.......OOWHMPSO.............',
    '.........OOHMPSOO...........',
    '..........OOHMPSOO..........',
    '...........OOHMPSOO.........',
    '............OOHMPSOO........',
    '.............OOHMPSO........',
    '..............OOHMPSOO......',
    '...............OOHGGSO......',
    '..............OOGGNNDGGO....',
    '..............OGDNNNNGDO....',
    '...............OOGDDKLOO....',
    '.................OOKSLKOO...',
    '..................OKLSKOO...',
    '...................OKSLKOO..',
    '....................OKLSKOO.',
    '.....................OKSLKOO',
    '......................OKGGOO',
    '.......................OOOO.',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 5. Frostbite Prism Saber (jagged crystalline shard-blade with protruding ice spikes & hollow diamond prism core)
  crystal: [
    'OOO.........................',
    'OWWO........................',
    'OWCHOO..OO..................',
    '.OHCPPOOWHO.................',
    '..OHCPSWHPOO................',
    '..OOWHCPSOO.................',
    '.OWHCHCPO..OO...............',
    '.OHPPOHCPOWWHO..............',
    '..OO..OHCWWHPOO.............',
    '......OOWHCPSOO.............',
    '.....OWHCHCPO..OO...........',
    '.....OHPOOHCPOWWHOO.........',
    '......OO..OHCWWHCPO...OOO...',
    '...........OOHC..HCPOOGCGO..',
    '............OHC..HCPOGCWGO..',
    '...........OOGGCCGGDDGCDO...',
    '..........OGCWDOKKLOOOOO....',
    '.........OGCGDO.OKCKOO......',
    '.........OOOO....OKCKOO.....',
    '..................OGCWOO....',
    '...................OCWCO....',
    '....................OOO.....',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 6. Stormcaller Falchion (heavy tip-flared lightning khopesh/cleaver with jagged mid-blade bolt step & hooked tip)
  falchion: [
    '.OOOOOO.....................',
    'OWWWWWHO....................',
    'OWWHHHPPPO..................',
    'OWHHPSMSPOO.................',
    '.OWHHPSMSPO.................',
    '..OWHHPSMSO.................',
    '...OOOOOHPSOO...............',
    '......OWWHPSOO..............',
    '.....OWHHPSPOO..............',
    '......OOHPSOO...............',
    '.......OWHPSOO..............',
    '........OHPSOO......OO......',
    '.........OHPSOO...OOGGO.....',
    '..........OHPSOO.OGGWWGO....',
    '...........OHPSOOGGDDDGO....',
    '...........OOGGGGCGDDOO.....',
    '.........OOGGWWDDKKLOO......',
    '........OGGDDDDO.OKLKOO.....',
    '........OOOOO.....OKLKOO....',
    '...................OGWGOO...',
    '....................OGGO....',
    '.....................OO.....',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 7. Volcanic Cleaver (colossal blunt-chisel obsidian slab greatsword veined with glowing molten magma cracks)
  greatsword: [
    '.OOOOOOO....................',
    'OWWWWHHPO...................',
    'OWPNNWNNPO..................',
    'OHPNWWNNNSO.................',
    'OPNNNWPSNNSO................',
    '.ONNWWPNNNSOO...............',
    '..ONNNWPWNNNSO..............',
    '...ONNWNNWPNNSO.............',
    '....ONNPWWNNNNSO............',
    '.....ONNNWPNNNNSO...........',
    '......ONNWPNWNNNSO..OOOO....',
    '.......ONNPWWNNNSOOGGGGGGO..',
    '........ONNNWPNSOOGGDDDDGO..',
    '.........ONNWWPOOGGDWWDDGO..',
    '.........OOGGGGGGGDDPPDDO...',
    '........OGGDDDDDDKKKLOOO....',
    '.......OGGDWWDDO.OKKLKOO....',
    '.......OGGDDDDO...OKKLKOO...',
    '........OOOOOO.....OKKLKOO..',
    '....................OGGGGOO.',
    '....................OGDWDGO.',
    '.....................OOOOO..',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 8. Abyssal Fang Scimitar (deeply curved wicked crescent sickle-scimitar with curled hook tip & kraken-claw guard)
  scimitar: [
    '...OOOOO....................',
    '..OWWWWHO...................',
    '.OWWWHHPPO..................',
    'OWWHPSOOOPO.................',
    'OWHPSO...OO.................',
    'OWHPSO......................',
    '.OWHPSOO....................',
    '.OOWHHPSOO..................',
    '..OOWHHPSPOO................',
    '...OOWHHPSPOO...............',
    '.....OOWHHPSPOO.............',
    '.......OOWHHPSOO...OOO......',
    '.........OOWHPSO..OGGGO.....',
    '...........OOHPO.OGGDDGO....',
    '............OOGGOGGDCDGO....',
    '...........OGGDGGGGDDOO.....',
    '..........OGGDCDOKKLOO......',
    '.........OGGDDO..OKLKOO.....',
    '.........OGDO.....OKLKOO....',
    '..........OO.......OGCGOO...',
    '....................OGGGO...',
    '.....................OOO....',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 9. Solaris Dawnblade (true sinusoidal wavy Flamberge flame-blade + radiant 6-ray sunburst halo crossguard)
  sunblade: [
    '.OOO........................',
    'OWWHO.......................',
    'OWWHPO......................',
    '.OWHCPO.....................',
    '..OOWHCPO...................',
    '....OWWHPO..................',
    '...OWWHCPOO.................',
    '..OWWHCPOO..................',
    '...OOWWHCPO.................',
    '.....OWWHCPO................',
    '....OWWHCPOO................',
    '...OWWHCPOO.....OO..OO......',
    '....OOWWHCPO...OGGOOGGO.....',
    '......OWWHCPO.OOGGWWGGOO....',
    '.......OOWHPOOGGGWWWWGGGO...',
    '........OOOGGGGWWCCCCWWDGO..',
    '........OGGWWGGDDKKKKOOOO...',
    '.......OGGWWDDO..OKKLKOO....',
    '........OGGOOO....OKKLKOO...',
    '........OOO........OGWWGOO..',
    '....................OGWGGO..',
    '.....................OOOO...',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 10. Nether Riftblade (twin-pronged split energy fork with open rift channel & suspended Void Eye core)
  voidreaver: [
    '...OOO......................',
    '..OWWHO.....................',
    '..OWHPO.....................',
    'OO.OWHPO....................',
    'OWO.OWHPO...................',
    'OWHO.OWHPO..................',
    '.OWHO.OWHPO.................',
    '..OWHO.OWHPO................',
    '...OWHO.OWHPO...............',
    '....OWHO.OWHPO..............',
    '.....OWHO.OWHPO.............',
    '......OWHO.OWHPO...OOOO.....',
    '.......OWHO.OWHPO.OGGGGO....',
    '........OWHO.OOHPOGGDDDGO...',
    '.........OOHPOOOOGGDWWDDGO..',
    '..........OOGGGGGGDDWWCDGO..',
    '.........OGGDDWWDDGGGGDOO...',
    '........OGGDDWWCDDOKKLOO....',
    '........OGGDDDDDO..OKLKOO...',
    '.........OOOOOOO....OKCKOO..',
    '.....................OCWCOO.',
    '......................OOOO..',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 11. Elder Dragonspine (curved ivory monster-jaw greatsword with 4 huge protruding dragon-fang teeth & horned skull guard)
  dragonbone: [
    'OOOO........................',
    'OWWHO..OO...................',
    'OWHPPOOWHO..................',
    '.OHPSWWHPO..................',
    '..OHPSMSOO..OO..............',
    '...OHPSMSOOWWHO.............',
    '....OHPSMSWWHPO.............',
    '.....OHPSMSOO..OO...........',
    '......OHPSMSOOWWHO..........',
    '.......OHPSMSWWHPO..........',
    '........OHPSMSOO..OO........',
    '.........OHPSMSOOWWHO.OOO...',
    '..........OHPSMSWHPOOGGGGO..',
    '...........OHPSMSOOOGGWWGGO.',
    '...........OOGGGGGGGGDSSDGO.',
    '.........OOGGWWGGDDDKKLOOO..',
    '........OGGGDSSDDO..OKLKOO..',
    '........OGGDDDDO.....OKLKOO.',
    '.........OOOOO........OGWGOO',
    '.......................OGGGO',
    '........................OOO.',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 12. Astral Godslayer (sacred winged claymore with twin ricasso side-flukes, open astral window & grand feathered angel-wing guard)
  excalibur: [
    '.OOOO.......................',
    'OWWWHO......................',
    'OWWCHPOO....................',
    '.OWHCHPPOO..................',
    '..OWHCHPSPOO................',
    '...OWHCHPSPOO..OO...........',
    '....OWHCHPSPOOGWGO..........',
    '.....OWHCHPSOGWWGO....OOO...',
    '.....OGWWCHPSPOOO...OGWWGO..',
    '.....OGWWGOHCHPSO..OGWWWWGO.',
    '......OOO..OWHG.GPOGWWGGDO..',
    '............OOGCCGGGGWDDO...',
    '........OOOOOGGCCGGGGDOO....',
    '.......OGWWWWGGGGDDKKLOO....',
    '......OGWWWWGDOO..OKLKOO....',
    '......OGWWDDO......OKLKOO...',
    '.......OOOO.........OKLKOO..',
    '.....................OGWGOO.',
    '...................OOGWCCWGO',
    '...................OGWWCCWGO',
    '....................OOGWWGO.',
    '......................OOOO..',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],

  // 13. Zenith (100% symmetric 45-deg cosmic broadsword modeled directly after Terraria's Zenith:
  //     5x5 chiseled bevel tip, 3 void-purple diamond eyes + pink-white crystalline bridges,
  //     stepped mint-green flared shoulders, swept turquoise-teal & butter-gold crescent guard + magenta heart gem,
  //     royal purple grip, and symmetrical flared teal-and-gold pommel!)
  zenith: [
    'bbbbb.......................',
    'bWWpub......................',
    'bppuuub.....................',
    'bpuqvuWb....................',
    'bqqvvvpub...................',
    '.zqqvquWpb..................',
    '..zpmqWpuub.................',
    '...zqppqvuWbbb..............',
    '....zmqvvvpummb.............',
    '.....zqqvquWpmmb............',
    '......zpmqWpuumm............',
    '.......zqppqvuWmb....zz.....',
    '.......zumqvvvpub...tytz....',
    '.......zmuqqvquWpb.tyycz....',
    '........zmupmqWpuutyyctz....',
    '.........zmmqppqWyWyctz.....',
    '...........zzmqpWryctz......',
    '............zttqyrrrcz......',
    '............zttycrctz.......',
    '............zcyctttuqz......',
    '............zcyyzzzvqqz.....',
    '............zctz...zvuqztz..',
    '............zzz.....zvqqcyz.',
    '.....................zvtyyz.',
    '.....................ztcycz.',
    '.....................zctttz.',
    '......................zzzz..',
    '............................',
  ],
};

const swordSpriteCache = new Map<string, HTMLCanvasElement>();
const swordDataUrlCache = new Map<string, string>();

export function getSwordPixelSprite(skin: SwordSkinDef): HTMLCanvasElement {
  const key = skin.id;
  const cached = swordSpriteCache.get(key);
  if (cached) return cached;

  const pal: Record<string, string> = {
    O: OUTLINE,
    W: '#ffffff',
    H: skin.edgeHighlight,
    P: skin.bladePrimary,
    S: skin.bladeSecondary,
    M: shadeHex(skin.bladeSecondary, 0.56),
    N: '#1c1917',
    G: skin.guardColor,
    D: shadeHex(skin.guardColor, 0.62),
    K: skin.gripColor,
    L: shadeHex(skin.gripColor, 1.48),
    C: skin.slashColor,
    E: skin.slashGlow,
    // Terraria Zenith authentic cosmic diamond-lattice & teal-gold-magenta hilt palette:
    z: '#24193c',
    v: '#111024',
    u: '#6d4aff',
    q: '#4b389e',
    b: '#4a62b8',
    p: '#ffd6eb',
    m: '#b0f7d4',
    t: '#0f8a8f',
    c: '#5eead4',
    y: '#fef08a',
    r: '#d93883',
  };
  const sprite = compileGridSprite(SWORD_GRIDS[skin.shape], pal, 1);
  swordSpriteCache.set(key, sprite);
  return sprite;
}

export function getSwordPreviewDataUrl(skin: SwordSkinDef): string {
  const cached = swordDataUrlCache.get(skin.id);
  if (cached) return cached;
  const src = getSwordPixelSprite(skin);
  const out = makePixelCanvas(56, 56);
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, 0, 0, 56, 56);
  const url = out.toDataURL();
  swordDataUrlCache.set(skin.id, url);
  return url;
}

// ============================================================================
// 2. PIXEL UI ICONS (16x16 NATIVE GRIDS -> CRISP NEAREST-NEIGHBOR DATA URLS)
// ============================================================================

export type PixelUiIconId =
  | 'coin'
  | 'relic'
  | 'blade'
  | 'spirits'
  | 'armory'
  | 'trophy'
  | 'crit'
  | 'boss_skull'
  | SkillId
  | BladeRuneId;

const UI_ICON_DEFS: Record<PixelUiIconId, { pal: Record<string, string>; rows: string[] }> = {
  coin: {
    pal: { O: OUTLINE, H: '#FFF9C4', Y: '#FFD54F', M: '#FFB300', D: '#E65100' },
    rows: [
      '.....OOOOOO.....',
      '...OOYYYYYYOO...',
      '..OYHHYYYYMMYO..',
      '.OYHHYYOOYYMMYO.',
      '.OYYYYOHOYYYMYO.',
      'OYYYYYOHOYYYYMMO',
      'OYYYYYOHOYYYYMMO',
      'OYYYYYOHOYYYYMMO',
      'OYYYYYOHOYYYYMMO',
      'OYYYYYOHOYYYYMMO',
      '.OYYYYOOOYYYMMO.',
      '.OYYYYYYYYYMMDO.',
      '..OYYYYYYYMMDO..',
      '...OOMMMMMDOO...',
      '.....OOOOOO.....',
      '................',
    ],
  },
  relic: {
    pal: { O: OUTLINE, H: '#FFFFFF', L: '#F3E8FF', P: '#C084FC', M: '#9333EA', D: '#581C87' },
    rows: [
      '.......OO.......',
      '......OLLO......',
      '.....OLHHPO.....',
      '....OLHHPPPO....',
      '...OLHPPPMMPO...',
      '..OLHPPPMMMMDO..',
      '.OLHPPPPMMMMMDO.',
      '.OPPPPPPMMMMMDO.',
      '.OPPMMMMDMMMMDO.',
      '..OPMMMMDMMMDO..',
      '...OPMMMDMMDO...',
      '....OPMMDMD0....'.replace('0', 'O'),
      '.....OPMDDO.....',
      '......ODDO......',
      '.......OO.......',
      '................',
    ],
  },
  blade: {
    pal: { O: OUTLINE, H: '#FFFFFF', S: '#93C5FD', B: '#3B82F6', G: '#FBBF24', K: '#78350F' },
    rows: [
      'OO..........OO..',
      'OHHO......OOHHO.',
      '.OHHSO..OOSHHO..',
      '..OHHSOBSHHO....',
      '...OHHSHHSO.....',
      '....OHHHSO......',
      '....OSHHSBO.....',
      '..OOGSOOSGOO....',
      '.OGGO....OGGO...',
      'OKKO......OKKO..',
      'OO..........OO..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  spirits: {
    pal: { O: OUTLINE, H: '#FFFFFF', C: '#67E8F9', B: '#06B6D4', P: '#A855F7' },
    rows: [
      '.......OO.......',
      '......OHHO......',
      '.....OHCCBO.....',
      '..OO.OHCCBO.OO..',
      '.OPO.OHCCBO.OPO.',
      '..OO.OHCCBO.OO..',
      '.....OHCCBO.....',
      '....OOHCCBOO....',
      '...OCCCCCCCCO...',
      '....OOOHHOOO....',
      '......OPPO......',
      '......OPPO......',
      '.......OO.......',
      '................',
      '................',
      '................',
    ],
  },
  armory: {
    pal: { O: OUTLINE, H: '#FFFFFF', L: '#E2E8F0', S: '#94A3B8', G: '#FBBF24', B: '#2563EB' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OGGGGGGGGGGGGO.',
      '.OGHBBBBBBBBGGO.',
      '.OGHBBHLLBBBGGO.',
      '.OGHBBHLLBBBGGO.',
      '.OGBBBBLLBBBBGO.',
      '..OGBBBLLBBBGO..',
      '..OGBBGGGGGBGO..',
      '...OGBBBBBBGO...',
      '....OGBBBBGO....',
      '.....OGBBGO.....',
      '......OGGO......',
      '.......OO.......',
      '................',
      '................',
      '................',
    ],
  },
  trophy: {
    pal: { O: OUTLINE, H: '#FEF08A', Y: '#FACC15', D: '#CA8A04', R: '#EF4444' },
    rows: [
      '..OOOOOOOOOOOO..',
      'OOYYYYYYYYYYYYOO',
      'OYOOHHYYYYYYDOYO',
      'OYOOHHYYRRYYDOYO',
      '.OOOHHYYRRYYDOO.',
      '...OYYYYYYYYDO..',
      '....OYYYYYYDO...',
      '.....OOYYDOO....',
      '......OYYDO.....',
      '......OYYDO.....',
      '....OOOYYDOOO...',
      '...OYYYYYYYYDO..',
      '...OOOOOOOOOOO..',
      '................',
      '................',
      '................',
    ],
  },
  crit: {
    pal: { O: OUTLINE, W: '#FFFFFF', R: '#FF3366', Y: '#FFE44D' },
    rows: [
      '.......OO.......',
      '......ORRO......',
      '....OORWWROO....',
      '...ORROOOORRO...',
      '..ORWO....OWRO..',
      '..ORO..YY..ORO..',
      '.ORWO.YYYY.OWRO.',
      'ORWWO.YYYY.OWWRO',
      '.ORWO..YY..OWRO.',
      '..ORO......ORO..',
      '..ORWO....OWRO..',
      '...ORROOOORRO...',
      '....OORWWROO....',
      '......ORRO......',
      '.......OO.......',
      '................',
    ],
  },
  boss_skull: {
    pal: { O: OUTLINE, W: '#F8FAFC', S: '#CBD5E1', R: '#FF3366', G: '#FACC15' },
    rows: [
      '..OO...OO...OO..',
      '..OGO.OGGO.OGO..',
      '..OGGGGGGGGGGO..',
      '..OOOOOOOOOOOO..',
      '.OWWWWWWWWWWWWO.',
      'OWWWWWWWWWWWWWWO',
      'OWWOOOWWWOOOWWWO',
      'OWORROWWWORROWWO',
      'OWWOOOWOWOOOWWWO',
      '.OWWWWWWWWWWWWO.',
      '..OOOWWWWWWWOOO.',
      '....OWOWOWOWO...',
      '....OOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  heavenly_cleave: {
    pal: { O: OUTLINE, W: '#FFFFFF', C: '#63F0FF', B: '#0593DE', Y: '#FFE44D' },
    rows: [
      '......OOOO......',
      '.....OWWWCO.....',
      '.....OWWWCO.....',
      '.....OWWWCO.....',
      '.....OWWWCO.....',
      '.....OWWWCO.....',
      '...OOOWWWCOOO...',
      '..OYYYYYYYYYYO..',
      '...OOOBBBBOOO...',
      '....OCWWWWCO....',
      '...OCWWOOwwCO...'.replace('ww', 'WW'),
      '..OCWWO..OWWCO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  phantom_flurry: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#E9D5FF', P: '#A855F7', D: '#6B21A8' },
    rows: [
      '....OOOOOO......',
      '..OOLLLLLLOO....',
      '.OLWWPPPPPPDO...',
      'OLWPPDOOOOPPDO..',
      'OLPDO.....OPDO..',
      'OLPO..OOO..OPO..',
      'OLPO.OWWLO.OPO..',
      'OLPO..OOO..OPO..',
      '.OPDO.....OLLWO.',
      '..OPPDOOOOLWWLO.',
      '...OOPPPPPPLLO..',
      '.....OOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  keen_edge: {
    pal: { O: OUTLINE, W: '#FFFFFF', G: '#72FF1D', M: '#1EB806', Y: '#FFE44D' },
    rows: [
      '.......OO.......',
      '......OGGO......',
      '......OGGO......',
      '...OOOGWWGOOO...',
      '..OGGGWWWWGGGO..',
      '.OGGWOYYYYOWGGO.',
      'OGGGWOYYYYOWGGGO',
      'OGGGWOYYYYOWGGGO',
      '.OGGWOYYYYOWGGO.',
      '..OMMGWWWWGMMO..',
      '...OOOMWWMO0O...'.replace('0', 'O'),
      '......OMMO......',
      '......OMMO......',
      '.......OO.......',
      '................',
      '................',
    ],
  },
  golden_plunder: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FFE44D', G: '#FFB30F', D: '#B45309' },
    rows: [
      '.....OOOOOO.....',
      '....OYYYYYYO....',
      '.....OOYYOO.....',
      '....OOYYYYOO....',
      '..OOYYWWWWYYOO..',
      '.OYYYYWYYWYYYYO.',
      'OYYYYYWYYWYYYYYO',
      'OYYYYYYYYYYYYGGO',
      'OYYYYYYYYYYGGGDO',
      '.OYYYYYYYYGGGDO.',
      '..OOGGGGGGGGDO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  berserker_blade: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FFE44D', F: '#FF6B00', R: '#E60026' },
    rows: [
      '.......OO.......',
      '......ORRO......',
      '.....ORFFRO.....',
      '....ORFFYFRO....',
      '...ORFYWWYFRO...',
      '..ORFFYWWYFFRO..',
      '..ORFYWWWWYFRO..',
      '.ORFFYWWWWYFFRO.',
      '.ORFFYYYYYYFFRO.',
      '..ORFFFFFFFFRO..',
      '...ORRFFFFRRO...',
      '....OORRRROO....',
      '......OOOO......',
      '................',
      '................',
      '................',
    ],
  },
  weakpoint_radar: {
    pal: { O: OUTLINE, W: '#FFFFFF', P: '#FF7597', B: '#D91147', Y: '#FFE44D' },
    rows: [
      '................',
      '....OOOOOOOO....',
      '..OOPPPPPPPPOO..',
      '.OPPWWWWWWWWPPO.',
      'OPPWWOOBBOOWWPPO',
      'OPPWOBYYYYBOWPPO',
      'OPPWOBYWWYBOWPPO',
      'OPPWOBYYYYBOWPPO',
      'OPPWWOOBBOOWWPPO',
      '.OPPWWWWWWWWPPO.',
      '..OOBBBBBBBBOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  chain_lightning: {
    pal: { O: OUTLINE, W: '#FFFFFF', C: '#67E8F9', B: '#0284C7' },
    rows: [
      '.......OOOOO....',
      '......OCCWWCO...',
      '.....OCCWWBCO...',
      '....OCCWWBCO....',
      '...OCCWWBOOO....',
      '..OCCWWWWWWCO...',
      '..OOOOOWWWBCO...',
      '.....OCWWBCO....',
      '....OCWWBCO.....',
      '...OCWWBO.......',
      '..OCWBO.........',
      '..OCBO..........',
      '..OOO...........',
      '................',
      '................',
      '................',
    ],
  },
  cinderburn: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FDE047', F: '#FB923C', R: '#EA580C' },
    rows: [
      '.......OO.......',
      '......OFFO......',
      '.....OFFYFO.....',
      '....OFFYYFFO....',
      '...OFFYWWYFFO...',
      '..ORFFYWWYFFRO..',
      '.ORFFYYWWYYFFRO.',
      '.ORFFYYYYYYFFRO.',
      '.ORRFFFFFFFFRRO.',
      '..ORRRRRRRRRRO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  frostshatter: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#BAE6FD', C: '#38BDF8', D: '#0369A1' },
    rows: [
      '.......OO.......',
      '......OWWO......',
      '..OO..OLL0..OO..'.replace('0', 'O'),
      '.OLLO.OCCO.OLLO.',
      '..OLLOOWWOOLLO..',
      '...OOLWWWWLOO...',
      '.OOLLWWWWWWLLOO.',
      '...OOLWWWWLOO...',
      '..OLLOOWWOOLLO..',
      '.OCCO.OCCO.OCCO.',
      '..OO..ODDO..OO..',
      '......ODDO......',
      '.......OO.......',
      '................',
      '................',
      '................',
    ],
  },
  echo_slash: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#E9D5FF', P: '#A855F7', D: '#6B21A8' },
    rows: [
      '....OOOOO.......',
      '..OOLWWWLOO.....',
      '.OLWWPPPPLOO....',
      'OLWPPDOOOOOOO...',
      'OLPDO..OOLWWLOO.',
      'OLPO..OLWWPPPPLO',
      '.OO..OLWPPDOOOOP',
      '.....OLPDO....OO',
      '.....OLPO.......',
      '......OO........',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
};

const uiIconUrlCache = new Map<PixelUiIconId, string>();

export function getPixelUiIconUrl(id: PixelUiIconId): string {
  const cached = uiIconUrlCache.get(id);
  if (cached) return cached;
  const def = UI_ICON_DEFS[id];
  const c = compileGridSprite(def.rows, def.pal, 3);
  const url = c.toDataURL();
  uiIconUrlCache.set(id, url);
  return url;
}

// ============================================================================
// 2B. 16 SPIRIT BLADE PIXEL SPRITES & 12 ANCIENT ARTIFACT PIXEL SPRITES
//     (ZERO EMOJI SPRITES ANYWHERE!)
// ============================================================================

const SPIRIT_TEMPLATES: readonly (readonly string[])[] = [
  // 0: Floating Stiletto + Aura Orbs
  [
    '.......OO.......',
    '......OHHO......',
    '..OO..OHPO..OO..',
    '.OGGO.OHPO.OGGO.',
    '..OO..OHPO..OO..',
    '......OHPO......',
    '......OHPO......',
    '....OOOHPOOO....',
    '...OGGGGGGGGO...',
    '.....OOHHOO.....',
    '......OPPO......',
    '......OPPO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  // 1: Curved Spirit Wakizashi
  [
    '.........OOO....',
    '........OHHHO...',
    '.......OHHPO....',
    '......OHHPO.....',
    '.....OHHGO......',
    '....OHHPO.......',
    '...OHHPO........',
    '...OHHPO........',
    '..OOGGGGOO......',
    '..OGHHHHGO......',
    '...OOPPOO.......',
    '..OPPO..........',
    '..OOO...........',
    '................',
    '................',
    '................',
  ],
  // 2: Crescent Chakram / Kukri
  [
    '....OOOOOOOO....',
    '..OOPPPPPPPHOO..',
    '.OPPHHHHHHHHPHO.',
    'OPPHO......OHPPO',
    'OPPO..OOOO..OPPO',
    'OPPO.OGGGGO.OPPO',
    'OPPO.OGHHGO.OPPO',
    'OPPO..OOOO..OPPO',
    'OPPHO......OHPPO',
    '.OPPHGGGGGGHPPO.',
    '..OOPPPPPPPPOO..',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  // 3: Twin Phantom Blades
  [
    '.OO..........OO.',
    'OHHO........OHHO',
    '.OHPO......OPHO.',
    '..OHPO....OPHO..',
    '...OHPO..OPHO...',
    '....OHPOOPHO....',
    '.....OHHHHO.....',
    '....OOGGGGOO....',
    '...OGGO..OGGO...',
    '..OPPO....OPPO..',
    '..OOO......OOO..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  // 4: Serrated Rune Greatsword
  [
    '......OOOO......',
    '.....OHHHPO.....',
    '....OHHGHPPO....',
    '.....OHHPPO.....',
    '....OHHGHPPO....',
    '.....OHHPPO.....',
    '....OHHGHPPO....',
    '..OOOHHHHPOOO...',
    '.OGGGGGGGGGGGGO.',
    '..OOOOPPPPOOOO..',
    '......OPPO......',
    '......OGGO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  // 5: Scythe / Sickle Spirit Edge
  [
    '....OOOOOOOOO...',
    '..OOPPPPPPPPPHO.',
    '.OPPHHHHHHHHPPO.',
    'OPPHO....OOOPPO.',
    'OPPO.......OHPO.',
    'OO.........OHPO.',
    '..........OHPO..',
    '.........OHPO...',
    '........OHPO....',
    '.......OHGO.....',
    '......OHPO......',
    '.....OGGO.......',
    '.....OOO........',
    '................',
    '................',
    '................',
  ],
];

const spiritIconCache = new Map<string, string>();

export function getSpiritPixelIconUrl(
  spiritId: string,
  accentColor: string,
  glowColor: string,
  index: number
): string {
  const cached = spiritIconCache.get(spiritId);
  if (cached) return cached;
  const tpl = SPIRIT_TEMPLATES[index % SPIRIT_TEMPLATES.length];
  const pal: Record<string, string> = {
    O: OUTLINE,
    H: '#FFFFFF',
    P: accentColor,
    G: glowColor,
  };
  const c = compileGridSprite(tpl, pal, 3);
  const url = c.toDataURL();
  spiritIconCache.set(spiritId, url);
  return url;
}

const ARTIFACT_ICON_GRIDS: Record<string, { pal: Record<string, string>; rows: string[] }> = {
  whetstone_of_ruin: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#BAE6FD', B: '#38BDF8', D: '#0284C7' },
    rows: [
      '.......OOOO.....',
      '.....OOLWWLOO...',
      '....OLWWBBBBDO..',
      '...OLWBBBBBBDO..',
      '..OLWBBBBBBDO...',
      '.OLWBBBBBBDO....',
      '.OBBBBBBBDO.....',
      '.OBBBBBDOO......',
      '..ODDDDO........',
      '...OOOO.........',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  crown_of_greed: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FFE44D', G: '#FFB30F', R: '#FF3366' },
    rows: [
      '................',
      '.OO....OO....OO.',
      'OYYO..OYYO..OYYO',
      'OYYYO.OYYO.OYYYO',
      'OYYYYOOYYOOYYYYO',
      'OYYYYYYYYYYYYYYO',
      'OYYWRRYYYYRRWYYO',
      'OYYRRRYYYYRRRYYO',
      'OGGGGGGGGGGGGGGO',
      '.OOOOOOOOOOOOOO.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  dragons_eye: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FFE44D', R: '#EF4444', D: '#991B1B' },
    rows: [
      '....OOOOOOOO....',
      '..OORRRRRRRROO..',
      '.ORRWYYYYYYWRRO.',
      'ORRYYYYOOYYYYRRO',
      'ORYYYYOooOYYYYRO'.replace('oo', 'OO'),
      'ORYYYYOooOYYYYRO'.replace('oo', 'OO'),
      'ORRYYYYOOYYYYRRO',
      '.ODDWYYYYYYWDDO.',
      '..OODDDDDDDDOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  executioners_fang: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#FFE4E6', P: '#FB7185', R: '#E11D48' },
    rows: [
      '....OOOOOOO.....',
      '...OWWWWWWW0....'.replace('0', 'O'),
      '..OWWWLLLLWWO...',
      '..OWWLLLLLLWO...',
      '...OWWLLLLWWO...',
      '...OWWWLLWWWO...',
      '....OWWWWWWO....',
      '.....OWWWPO.....',
      '......OWPPO.....',
      '.......OPRO.....',
      '........ORO.....',
      '........OO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  serrated_cloak: {
    pal: { O: OUTLINE, W: '#F8FAFC', S: '#CBD5E1', P: '#C084FC', D: '#7E22CE' },
    rows: [
      '....OOOOOOOO....',
      '..OOWWWWWWWWOO..',
      '.OWWWWWWWWWWWWO.',
      'OWWOOOWWWOOOWWWO',
      'OWOPPOWWWOPPOWWO',
      'OWWOOOWOWOOOWWWO',
      '.OWWWWWWWWWWWWO.',
      '..OOOWWWWWWWOOO.',
      '...ODOWOWOWODO..',
      '...OOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  hourglass_of_dread: {
    pal: { O: OUTLINE, W: '#FFFFFF', G: '#FFB30F', C: '#67E8F9', T: '#14B8A6' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OGGGGGGGGGGGGO.',
      '..OOWCCCCCCWOO..',
      '...OWCCCCCTWO...',
      '....OWCCCTWO....',
      '.....OOTTOO.....',
      '.....OOWWOO.....',
      '....OWWTTWWO....',
      '...OWTTTTTTWO...',
      '..OOWTTTTTTWOO..',
      '.OGGGGGGGGGGGGO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  hunters_horn: {
    pal: { O: OUTLINE, W: '#FEF08A', Y: '#FBBF24', D: '#B45309', R: '#EF4444' },
    rows: [
      '..........OOOO..',
      '.........OYYYYO.',
      '........OYWYYYO.',
      '..OO....OYYYYDO.',
      '.OYYO..OYYYYDO..',
      'OYWYYOOYYYYDO...',
      'OYYYYYRRYYDO....',
      '.OYYYYRRYDO.....',
      '..OOYYYYDO......',
      '....OOOOO.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  soul_prism: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#C7D2FE', B: '#818CF8', D: '#4F46E5' },
    rows: [
      '.......OO.......',
      '......OWWO......',
      '.....OWLLBO.....',
      '....OWLLBBBO....',
      '...OWLLBBBBDO...',
      '..OWLLBBBBBBDO..',
      '..OBBBBBBBBBDO..',
      '...OBBBBBBBDO...',
      '....OBBBBBDO....',
      '.....OBBBDO.....',
      '......ODDO......',
      '.......OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  mimic_lure: {
    pal: { O: OUTLINE, W: '#FFFFFF', Y: '#FFE44D', G: '#D97706', K: '#78350F', R: '#FF3366' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OYYYYYYYYYYYYO.',
      '.OGGGGGGGGGGGGO.',
      '.OOOWOWOWOWOWOO.',
      '.OKKRRRRRRRRKKO.',
      '.OGGGGGGGGGGGGO.',
      '.OGKKKKYYKKKKGO.',
      '.OGKKKKKKKKKKGO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  bloodthirst_lens: {
    pal: { O: OUTLINE, W: '#FFFFFF', P: '#F472B6', R: '#EC4899', Y: '#FFE44D' },
    rows: [
      '....OOOOOOOO....',
      '..OOYYYYYYYYOO..',
      '.OYYOOPPPPOOYYO.',
      'OYYOPPWWRRPPOPYO',
      'OYOPPWWRRRRPPOPO',
      'OYOPPRRRRRRPPOPO',
      'OYYOPPRRRRPPOPYO',
      '.OYYOOPPPPOOYYO.',
      '..OOYYYYYYYYOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  chronos_hilt: {
    pal: { O: OUTLINE, W: '#FFFFFF', C: '#67E8F9', B: '#0891B2', Y: '#FBBF24' },
    rows: [
      '.....OO..OO.....',
      '....OCCOOCCO....',
      '..OOCCCCCCCCOO..',
      '.OCCWCCCCCCBCCO.',
      'OCCWCCOOOOCCBCCO',
      'OCCCCOYYYYOCCBCO',
      'OCCCCOYYYYOCCBCO',
      'OCCCCCOOOOCCBBCO',
      '.OCCCCBBBBBBCCO.',
      '..OOCCCCCCCCOO..',
      '....OCCOOCCO....',
      '.....OO..OO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  phantom_scabbard: {
    pal: { O: OUTLINE, W: '#FFFFFF', L: '#6EE7B7', G: '#10B981', D: '#047857', Y: '#FACC15' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OYYYYYYYYYYYYO.',
      '.OYWLLLLLLLLGYO.',
      '.OYWLGGWWGGDGYO.',
      '.OYWLGGWWGGDGYO.',
      '..OYLGGWWGGDYO..',
      '..OYLGGGGGGDYO..',
      '...OYGGGGGDYO...',
      '....OYGGGDYO....',
      '.....OYGDYO.....',
      '......OYYO......',
      '.......OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
};

const artifactIconCache = new Map<string, string>();

export function getArtifactPixelIconUrl(artifactId: string): string {
  const cached = artifactIconCache.get(artifactId);
  if (cached) return cached;
  const def = ARTIFACT_ICON_GRIDS[artifactId] ?? ARTIFACT_ICON_GRIDS.whetstone_of_ruin;
  const c = compileGridSprite(def.rows, def.pal, 3);
  const url = c.toDataURL();
  artifactIconCache.set(artifactId, url);
  return url;
}

// ============================================================================
// 3. 9 ANIMATED 48x48 PIXEL-ART BOSS & MONSTER SPRITE GENERATOR
//    Draws onto a 48x48 integer pixel buffer with 1px pixel-art outlines
//    and ordered dithering, cached per monster identity & frame (0 / 1)!
// ============================================================================

class PixelGridBuffer {
  public readonly w: number;
  public readonly h: number;
  private cells: (string | null)[];

  constructor(w = 48, h = 48) {
    this.w = w;
    this.h = h;
    this.cells = new Array(w * h).fill(null);
  }

  public set(x: number, y: number, col: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.cells[iy * this.w + ix] = col;
  }

  public get(x: number, y: number): string | null {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return null;
    return this.cells[y * this.w + x];
  }

  public mirrorSet(cx: number, dx: number, y: number, col: string): void {
    this.set(cx - dx, y, col);
    this.set(cx + dx, y, col);
  }

  public fillRect(x0: number, y0: number, w: number, h: number, col: string, ditherCol?: string): void {
    const sx = Math.round(x0);
    const sy = Math.round(y0);
    for (let y = sy; y < sy + Math.round(h); y++) {
      for (let x = sx; x < sx + Math.round(w); x++) {
        const useCol = ditherCol && (x + y) % 2 === 0 && y > sy + h * 0.45 ? ditherCol : col;
        this.set(x, y, useCol);
      }
    }
  }

  public fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    primary: string,
    secondary?: string,
    highlight?: string
  ): void {
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minY = Math.floor(cy - ry);
    const maxY = Math.ceil(cy + ry);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1) {
          let col = primary;
          if (highlight && nx + ny < -0.55 && d2 < 0.72) {
            col = highlight;
          } else if (secondary && (ny > 0.38 || (ny > 0.12 && (x + y) % 2 === 0))) {
            col = secondary;
          }
          this.set(x, y, col);
        }
      }
    }
  }

  public drawLine(x0: number, y0: number, x1: number, y1: number, col: string, thickness = 1): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      for (let oy = 0; oy < thickness; oy++) {
        for (let ox = 0; ox < thickness; ox++) {
          this.set(ix0 + ox, iy0 + oy, col);
        }
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  public applyOutline(outlineColor = OUTLINE): void {
    const toOutline: Array<[number, number]> = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== null) continue;
        for (const [dx, dy] of dirs) {
          const n = this.get(x + dx, y + dy);
          if (n !== null && n !== outlineColor) {
            toOutline.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.set(x, y, outlineColor);
    }
  }

  public mergeFrom(layer: PixelGridBuffer): void {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = layer.get(x, y);
        if (c !== null) this.set(x, y, c);
      }
    }
  }

  public toCanvas(): HTMLCanvasElement {
    const c = makePixelCanvas(this.w, this.h);
    const ctx = c.getContext('2d')!;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const col = this.get(x, y);
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
}

function drawPixelEyes(
  buf: PixelGridBuffer,
  cx: number,
  y: number,
  span: number,
  eyeCol: string,
  hurt = false
): void {
  for (const side of [-1, 1]) {
    const ex = cx + side * span;
    if (hurt) {
      // Wide wincing '> <' pixel pain eyes when slashed!
      buf.set(ex - side * 2, y - 1, '#FFFFFF');
      buf.set(ex - side, y, '#FFFFFF');
      buf.set(ex - side * 2, y + 1, '#FFFFFF');
      buf.set(ex, y, eyeCol);
    } else {
      buf.set(ex - side * 2, y, eyeCol);
      buf.set(ex - side, y, '#FFFFFF');
      buf.set(ex, y, eyeCol);
      buf.set(ex + side, y - 1, eyeCol);
      buf.set(ex, y + 1, eyeCol);
      buf.set(ex - side, y - 1, OUTLINE);
    }
  }
}

function buildMonsterPixelGrid(
  archetype: BossArchetype,
  primary: string,
  secondary: string,
  eyeColor: string,
  isBoss: boolean,
  isMajorBoss: boolean,
  frame: 0 | 1 | 'hurt'
): HTMLCanvasElement {
  const hi = shadeHex(primary, 1.28);
  const dark = shadeHex(secondary, 0.72);
  const cx = 24;
  const base = new PixelGridBuffer(48, 48);
  const back = new PixelGridBuffer(48, 48);
  const body = new PixelGridBuffer(48, 48);
  const front = new PixelGridBuffer(48, 48);

  const isHurt = frame === 'hurt';
  const fNum = frame === 1 ? 1 : 0;
  const bob = frame === 1 ? -1 : isHurt ? 1 : 0;

  switch (archetype) {
    case 'golem': {
      const fistY = 23 + (frame === 1 ? -2 : 1);
      // Floating pixel stone gauntlets
      for (const side of [-1, 1]) {
        back.fillEllipse(cx + side * 17, fistY, 5, 7, secondary, dark, primary);
        back.set(cx + side * 17, fistY, eyeColor);
        back.set(cx + side * 17, fistY + 1, eyeColor);
      }
      back.applyOutline();

      // Craggy octagonal rock titan body
      body.fillEllipse(cx, 25 + bob, 13, 15, primary, secondary, hi);
      body.fillRect(cx - 9, 34 + bob, 6, 6, secondary, dark);
      body.fillRect(cx + 4, 34 + bob, 6, 6, secondary, dark);
      body.applyOutline();

      // Glowing diamond rune core + visor
      for (let dy = -4; dy <= 4; dy++) {
        const span = 4 - Math.abs(dy);
        for (let dx = -span; dx <= span; dx++) {
          front.set(cx + dx, 27 + bob + dy, Math.abs(dx) + Math.abs(dy) <= 1 ? '#FFFFFF' : eyeColor);
        }
      }
      drawPixelEyes(front, cx, 18 + bob, 5, eyeColor, isHurt);
      break;
    }

    case 'arachne': {
      // 8 jointed pixel spider legs
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const step = (i + fNum) % 2 === 0 ? -2 : 2;
          const sy = 20 + i * 4;
          const kx = cx + side * (16 + (i % 2) * 3);
          const ky = sy - 5 + step;
          const fx = cx + side * (21 - i);
          const fy = sy + 6 + step;
          back.drawLine(cx + side * 7, sy, kx, ky, primary, 2);
          back.drawLine(kx, ky, fx, fy, secondary, 2);
        }
      }
      back.applyOutline();

      // Abdomen + hourglass
      body.fillEllipse(cx, 18 + bob, 12, 10, secondary, dark, primary);
      body.mirrorSet(cx, 1, 15 + bob, eyeColor);
      body.set(cx, 16 + bob, eyeColor);
      body.mirrorSet(cx, 1, 17 + bob, eyeColor);
      // Carapace head
      body.fillEllipse(cx, 28 + bob, 10, 8, primary, secondary, hi);
      body.applyOutline();

      // White pixel fangs + 6 spider eyes
      for (const side of [-1, 1]) {
        front.fillRect(cx + side * 4 - (side > 0 ? 1 : 0), 35 + bob, 2, 5, '#FFFFFF');
        front.set(cx + side * 4, 40 + bob, eyeColor);
      }
      for (const [dx, dy] of [
        [-4, 27],
        [4, 27],
        [-7, 25],
        [7, 25],
        [-2, 24],
        [2, 24],
      ]) {
        front.set(cx + dx, dy + bob, eyeColor);
        front.set(cx + dx, dy + 1 + bob, '#FFFFFF');
      }
      break;
    }

    case 'wyvern': {
      const wingTipY = frame === 1 ? 9 : 17;
      for (const side of [-1, 1]) {
        back.drawLine(cx + side * 6, 22, cx + side * 21, wingTipY, primary, 2);
        back.drawLine(cx + side * 21, wingTipY, cx + side * 19, wingTipY + 13, secondary, 2);
        back.drawLine(cx + side * 13, wingTipY + 4, cx + side * 12, 28, secondary, 3);
        back.fillEllipse(cx + side * 14, wingTipY + 8, 5, 5, secondary, dark);
      }
      back.applyOutline();

      // Dragon body + horns
      body.fillEllipse(cx, 28 + bob, 10, 11, primary, secondary, hi);
      for (const side of [-1, 1]) {
        body.drawLine(cx + side * 4, 15 + bob, cx + side * 10, 7 + bob, '#FDE68A', 2);
      }
      body.fillEllipse(cx, 18 + bob, 8, 7, primary, secondary, hi);
      body.applyOutline();

      // Belly scales & blazing maw
      for (let sy = 27; sy <= 34; sy += 3) {
        front.fillRect(cx - 4, sy + bob, 9, 1, eyeColor);
      }
      drawPixelEyes(front, cx, 17 + bob, 4, eyeColor, isHurt);
      front.fillRect(cx - 3, 21 + bob, 7, 2, eyeColor);
      break;
    }

    case 'lich': {
      // Tattered cloak & soul orbs
      back.fillEllipse(cx, 29 + bob, 13, 12, secondary, dark);
      for (const dx of [-11, -4, 4, 11]) {
        back.fillRect(cx + dx, 37 + bob, 3, 4, dark);
      }
      back.applyOutline();

      // Collar + skull
      body.fillEllipse(cx, 22 + bob, 12, 6, primary, secondary, hi);
      body.fillEllipse(cx, 19 + bob, 7, 7, '#E2E8F0', '#94A3B8', '#FFFFFF');
      body.fillRect(cx - 4, 24 + bob, 9, 4, '#CBD5E1');
      body.applyOutline();

      // Skull teeth & blazing sockets + floating soul orbs
      for (let tx = -3; tx <= 3; tx += 2) {
        front.set(cx + tx, 27 + bob, OUTLINE);
      }
      drawPixelEyes(front, cx, 19 + bob, 3, eyeColor, isHurt);
      const orbY = frame === 1 ? 14 : 16;
      for (const side of [-1, 1]) {
        front.fillEllipse(cx + side * 17, orbY, 2.5, 2.5, eyeColor, primary, '#FFFFFF');
      }
      front.applyOutline();
      break;
    }

    case 'kraken': {
      // Writhing pixel tentacles
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        const sway = (i + fNum) % 2 === 0 ? 3 : -3;
        back.drawLine(cx + i * 3, 28, cx + i * 5 + sway, 36, primary, 2);
        back.drawLine(cx + i * 5 + sway, 36, cx + i * 4 - sway, 42, secondary, 2);
      }
      back.applyOutline();

      // Bulbous mantle dome
      body.fillEllipse(cx, 21 + bob, 13, 12, primary, secondary, hi);
      body.applyOutline();

      // Giant Cyclops Abyssal Eye
      front.fillEllipse(cx, 22 + bob, 6, 4.5, eyeColor, eyeColor, '#FFFFFF');
      front.fillRect(cx - 1, 19 + bob, 2, 7, OUTLINE);
      break;
    }

    case 'frostgiant': {
      // Jagged glacier shoulder spires
      for (const side of [-1, 1]) {
        back.drawLine(cx + side * 9, 24 + bob, cx + side * 18, 11 + bob, '#BAE6FD', 3);
        back.drawLine(cx + side * 12, 27 + bob, cx + side * 19, 20 + bob, '#7DD3FC', 3);
      }
      back.applyOutline();

      body.fillEllipse(cx, 25 + bob, 12, 13, primary, secondary, hi);
      // Pixel braided ice beard
      body.fillEllipse(cx, 31 + bob, 8, 8, '#E0F2FE', '#BAE6FD', '#FFFFFF');
      body.applyOutline();

      drawPixelEyes(front, cx, 20 + bob, 5, eyeColor, isHurt);
      break;
    }

    case 'colossus': {
      // Rotating brass gear teeth behind torso
      const rotOffset = frame === 1 ? 0.4 : 0;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + rotOffset;
        const gx = cx + Math.cos(ang) * 16;
        const gy = 25 + Math.sin(ang) * 16;
        back.fillRect(gx - 2, gy - 2, 5, 5, secondary, dark);
      }
      back.fillEllipse(cx, 25, 14, 14, secondary, dark);
      back.applyOutline();

      // Armored chassis
      body.fillRect(cx - 10, 14 + bob, 21, 23, primary, secondary);
      body.applyOutline();

      // Glowing visor bar & furnace grate
      front.fillRect(cx - 6, 18 + bob, 13, 3, eyeColor);
      front.fillRect(cx - 4, 19 + bob, 9, 1, '#FFFFFF');
      front.fillEllipse(cx, 29 + bob, 5, 5, eyeColor, secondary, '#FFFFFF');
      break;
    }

    case 'seraph': {
      // 6 pixel astral wings + halo ring
      const wingShift = frame === 1 ? -2 : 1;
      for (const side of [-1, 1]) {
        back.drawLine(cx, 24, cx + side * 21, 12 + wingShift, primary, 3);
        back.drawLine(cx, 24, cx + side * 21, 24, secondary, 3);
        back.drawLine(cx, 24, cx + side * 19, 36 - wingShift, primary, 3);
      }
      back.applyOutline();

      // Golden pixel Ophanim ring
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const rx = cx + Math.cos(ang) * 13;
        const ry = 24 + Math.sin(ang) * 8;
        body.fillRect(rx - 1, ry - 1, 2, 2, '#FDE047');
      }
      body.fillEllipse(cx, 24 + bob, 7, 7, OUTLINE, OUTLINE);
      body.applyOutline();

      front.fillEllipse(cx, 24 + bob, 4.5, 4.5, eyeColor, primary, '#FFFFFF');
      front.fillRect(cx - 1, 22 + bob, 2, 5, OUTLINE);
      break;
    }

    case 'mimic': {
      const open = frame === 1 ? 3 : 1;
      // Lower wooden/gold chest
      body.fillRect(cx - 13, 25, 27, 13, secondary, dark);
      body.fillRect(cx - 12, 22 - open, 25, 4 + open, '#450A0A');
      // Upper golden lid
      body.fillRect(cx - 14, 13 - open, 29, 9, primary, secondary);
      body.fillRect(cx - 14, 13 - open, 29, 2, '#FEF08A');
      body.applyOutline();

      // Jagged white pixel teeth + red tongue
      for (let tx = -10; tx <= 10; tx += 4) {
        front.fillRect(cx + tx, 22 - open, 2, 2, '#FFFFFF');
      }
      front.fillRect(cx - 2, 25, 5, 4, '#FF3366');
      drawPixelEyes(front, cx, 17 - open, 5, eyeColor, isHurt);
      break;
    }
  }

  base.mergeFrom(back);
  base.mergeFrom(body);
  base.mergeFrom(front);

  // Pixel Boss Crown Topper!
  if (isBoss) {
    const crown = new PixelGridBuffer(48, 48);
    const crownCol = isMajorBoss ? '#FF3366' : '#FFE44D';
    const crownDark = isMajorBoss ? '#9E0018' : '#EA7E00';
    crown.fillRect(cx - 7, 5, 15, 4, crownCol, crownDark);
    crown.fillRect(cx - 7, 2, 2, 3, crownCol);
    crown.fillRect(cx - 1, 1, 3, 4, crownCol);
    crown.fillRect(cx + 6, 2, 2, 3, crownCol);
    crown.set(cx, 6, '#FFFFFF');
    crown.applyOutline();
    base.mergeFrom(crown);
  }

  return base.toCanvas();
}

const monsterSpriteCache = new Map<
  string,
  {
    frames: [HTMLCanvasElement, HTMLCanvasElement];
    hurt: HTMLCanvasElement;
    flash: [HTMLCanvasElement, HTMLCanvasElement];
    dark: HTMLCanvasElement;
  }
>();

export function getMonsterPixelSprites(m: MonsterInstance): {
  frames: [HTMLCanvasElement, HTMLCanvasElement];
  hurt: HTMLCanvasElement;
  flash: [HTMLCanvasElement, HTMLCanvasElement];
  dark: HTMLCanvasElement;
} {
  const key = `${m.archetype}|${m.primaryColor}|${m.secondaryColor}|${m.eyeColor}|${m.isBoss ? 1 : 0}|${m.isMajorBoss ? 1 : 0}`;
  const cached = monsterSpriteCache.get(key);
  if (cached) return cached;

  const f0 = buildMonsterPixelGrid(
    m.archetype,
    m.primaryColor,
    m.secondaryColor,
    m.eyeColor,
    m.isBoss,
    m.isMajorBoss,
    0
  );
  const f1 = buildMonsterPixelGrid(
    m.archetype,
    m.primaryColor,
    m.secondaryColor,
    m.eyeColor,
    m.isBoss,
    m.isMajorBoss,
    1
  );
  const hurt = buildMonsterPixelGrid(
    m.archetype,
    m.primaryColor,
    m.secondaryColor,
    m.eyeColor,
    m.isBoss,
    m.isMajorBoss,
    'hurt'
  );
  const pack = {
    frames: [f0, f1] as [HTMLCanvasElement, HTMLCanvasElement],
    hurt,
    flash: [makeFlashSprite(f0), makeFlashSprite(f1)] as [HTMLCanvasElement, HTMLCanvasElement],
    dark: makeFlashSprite(f0, '#090710'),
  };
  monsterSpriteCache.set(key, pack);
  return pack;
}

const bestiaryUrlCache = new Map<string, string>();

export function getBestiaryPortraitDataUrl(
  archetype: BossArchetype,
  primaryColor: string,
  secondaryColor: string,
  eyeColor: string
): string {
  const key = `${archetype}|${primaryColor}|${secondaryColor}|${eyeColor}`;
  const cached = bestiaryUrlCache.get(key);
  if (cached) return cached;
  const c = buildMonsterPixelGrid(archetype, primaryColor, secondaryColor, eyeColor, true, false, 0);
  const url = c.toDataURL();
  bestiaryUrlCache.set(key, url);
  return url;
}
