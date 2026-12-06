import { BossArchetype, MonsterInstance, SkillId, SwordBladeShape, SwordSkinDef } from './types';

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
// 1. 12 PIXEL-ART MOUSE SWORD CURSORS (24x24 NATIVE GRID, TIP AT (1, 1))
//    Legend: O=Outline, H=EdgeHighlight, P=BladePrimary, S=BladeSecondary,
//            G=Guard, D=GuardDark, K=Grip, C=Gem/SlashColor
// ============================================================================

const SWORD_GRIDS: Record<SwordBladeShape, readonly string[]> = {
  dirk: [
    'OO......................',
    'OHOO....................',
    '.OHPOO..................',
    '..OHPPOO................',
    '...OHPSPOO..............',
    '....OHPSPOO.............',
    '.....OHPSPOO............',
    '......OHPSPOO...........',
    '.......OHPSPOO..........',
    '........OHPSPOO.........',
    '.........OHPSPOO........',
    '..........OHPSOOGOO.....',
    '...........OHPOGGDO.....',
    '...........OOGGCOGDO....',
    '..........OGGDOKKOO.....',
    '..........OGDO.OKKOO....',
    '...........OO...OKKOO...',
    '.................OKGOO..',
    '..................OGGO..',
    '...................OO...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  knight: [
    'OO......................',
    'OHHO....................',
    'OHHPOO..................',
    '.OHHPPOO................',
    '..OHHPSPOO..............',
    '...OHHPSPOO.............',
    '....OHHPSPOO............',
    '.....OHHPSPOO...........',
    '......OHHPSPOO..........',
    '.......OHHPSPOO.........',
    '........OHHPSPOO........',
    '.........OHHPSPOO..OO...',
    '..........OHHPSOOGGGO...',
    '...........OHHPOGGDO....',
    '............OOGGCOGDO...',
    '...........OGGDOKKOO....',
    '..........OGGDO.OKKOO...',
    '..........OOO....OKKOO..',
    '..................OKKOO.',
    '...................OGGOO',
    '....................OGGO',
    '.....................OO.',
    '........................',
    '........................',
  ],
  rapier: [
    'OO......................',
    'OHO.....................',
    '.OHOO...................',
    '..OHPO..................',
    '...OHPO.................',
    '....OHPO................',
    '.....OHPO...............',
    '......OHPO..............',
    '.......OHPO.............',
    '........OHPO............',
    '.........OHPO...........',
    '..........OHPO..OOOO....',
    '...........OHPOOGGGGO...',
    '............OHPOG..GO...',
    '...........OOGGCOGGO....',
    '..........OG..GOKKOO....',
    '..........OGGGDO.OKKO...',
    '...........OOOO...OKKO..',
    '...................OGGO.',
    '....................OO..',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  katana: [
    'OOO.....................',
    'OHHO....................',
    '.OHHPO..................',
    '..OHHPO.................',
    '...OHHPOO...............',
    '....OHHPSO..............',
    '.....OHHPSOO............',
    '......OHHPSO............',
    '.......OHHPSOO..........',
    '........OHHPSO..........',
    '.........OHHPSOO........',
    '..........OHHPSO........',
    '...........OHHPSOOOO....',
    '............OHPOGGGGO...',
    '............OOGGCOGGDO..',
    '............OGGGDOKKOO..',
    '.............OOOO.OKKOO.',
    '...................OKKOO',
    '....................OKGO',
    '.....................OOO',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  crystal: [
    'OOO.....................',
    'OHHO....................',
    'OHCHOO..................',
    '.OHCPPOO................',
    '..OHHPSOO...............',
    '...OOCHPSOO.............',
    '....OHHPSPOO............',
    '.....OHCPSOO............',
    '......OOCHPSOO..........',
    '.......OHHPSPOO.........',
    '........OHCPSPOO........',
    '.........OHHPSOO..OOO...',
    '..........OHCSOOGGCGGO..',
    '...........OHPOGGCCDO...',
    '...........OOGGCCGGDO...',
    '..........OGCCDOKKOO....',
    '..........OGGDO.OKKOO...',
    '...........OOO...OKCOO..',
    '..................OCCOO.',
    '...................OOO..',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  falchion: [
    'OOOO....................',
    'OHHHO...................',
    'OHHPPOO.................',
    '.OHHPSPOO...............',
    '.OHHHPSPOO..............',
    '..OHHHPSPOO.............',
    '...OHHHPSPOO............',
    '....OHHHPSPOO...........',
    '.....OHHPSPOO...........',
    '......OHHPSPOO..........',
    '.......OHHPSPOO.........',
    '........OHHPSOO...OO....',
    '.........OHHPSOOGGGO....',
    '..........OHHPOGGDO.....',
    '...........OOGGCOGDO....',
    '..........OGGDOKKOO.....',
    '.........OGGDO.OKKOO....',
    '.........OOO....OKKOO...',
    '.................OGGOO..',
    '..................OGGO..',
    '...................OO...',
    '........................',
    '........................',
    '........................',
  ],
  greatsword: [
    'OOOO....................',
    'OHHHOO..................',
    'OHHHPPOO................',
    'OHHHPSPOO...............',
    '.OHHHPSPOO..............',
    '..OHHHPSPOO.............',
    '...OHHHPSPOO............',
    '....OHHHPSPOO...........',
    '.....OHHHPSPOO..........',
    '......OHHHPSPOO.........',
    '.......OHHHPSPOO........',
    '........OHHHPSO..OOOO...',
    '.........OHHPSOGGGGGG0..'.replace('0', 'O'),
    '..........OHHPOGGCCDO...',
    '..........OOGGGCCGGDO...',
    '.........OGGGDOKKKOO....',
    '........OGGGDO.OKKKOO...',
    '........OOOO....OKKKOO..',
    '.................OKGGOO.',
    '..................OGGGO.',
    '...................OOO..',
    '........................',
    '........................',
    '........................',
  ],
  scimitar: [
    '..OOO...................',
    '.OHHHO..................',
    '.OHHPPO.................',
    '.OHHPSPO................',
    '..OHHPSPOO..............',
    '...OHHHPSPO.............',
    '....OHHHPSPOO...........',
    '.....OHHHPSPO...........',
    '......OHHPSPOO..........',
    '.......OHHPSPOO.........',
    '........OHHPSPO.........',
    '.........OHHPSOO..OO....',
    '..........OHHPSOGGGO....',
    '...........OHPOGGDO.....',
    '...........OOGGCOGDO....',
    '..........OGGDOKKOO.....',
    '..........OGDO.OKKOO....',
    '...........OO...OKCOO...',
    '.................OGGO...',
    '..................OO....',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  sunblade: [
    'OOO.....................',
    'OHHO....................',
    'OHCHOO..................',
    '.OHHPPOO................',
    '..OOHPSOO...............',
    '...OHHCPSOO.............',
    '....OHHPSPOO............',
    '.....OOHPSOO............',
    '......OHHCPSOO..........',
    '.......OHHPSPOO.........',
    '........OOHPSOO..OOOO...',
    '.........OHHCPSOGGGGGGO.',
    '..........OHHPOGGCCDOO..',
    '..........OOGGGCCGGDO...',
    '........OOGGGDOKKOO.....',
    '........OGGGDO.OKKOO....',
    '.........OOO....OKKOO...',
    '.................OGCOO..',
    '..................OGGO..',
    '...................OO...',
    '........................',
    '........................',
    '........................',
  ],
  voidreaver: [
    'OO..OO..................',
    'OHOOHHO.................',
    '.OHPOHPO................',
    '..OHP.OHPO..............',
    '...OHPO.OHPO............',
    '....OHPOOOHPO...........',
    '.....OHHCCSPOO..........',
    '......OHHCPSPOO.........',
    '.......OHHCPSPOO........',
    '........OHHCPSPOO.......',
    '.........OHHCPSO..OOO...',
    '..........OHCPSOOGGGGO..',
    '...........OHPOGGCCDO...',
    '...........OOGGCCGGDO...',
    '..........OGCCDOKKOO....',
    '.........OGGDO..OKKOO...',
    '.........OOO.....OKCOO..',
    '..................OCCOO.',
    '...................OOO..',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  dragonbone: [
    'OOO.....................',
    'OHHO....................',
    'OHHPPOO.................',
    '.OHHPSOO................',
    '..OHHPPSPOO.............',
    '...OHHPSOO..............',
    '....OHHPPSPOO...........',
    '.....OHHPSOO............',
    '......OHHPPSPOO.........',
    '.......OHHPSOO..........',
    '........OHHPPSPO..OOO...',
    '.........OHHPSOOGGGGGO..',
    '..........OHHPOGGCCDO...',
    '..........OOGGGCCGGDO...',
    '.........OGGGDOKKOO.....',
    '........OGGDO..OKKOO....',
    '........OOO.....OKKOO...',
    '.................OGCOO..',
    '..................OGGO..',
    '...................OO...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  excalibur: [
    'OOOO....................',
    'OHHHO...................',
    'OHCHPOO.................',
    '.OHCHPPOO...............',
    '..OHCHPSPOO.............',
    '...OHCHPSPOO............',
    '....OHCHPSPOO...........',
    '.....OHCHPSPOO..........',
    '......OHCHPSPOO.........',
    '.......OHCHPSPOO........',
    '........OHCHPSPO.OOOOO..',
    '.........OHCHPSOGGGGGGO.',
    '..........OHCHOGGGCCGDO.',
    '.........OOGGGGGCCGGDO..',
    '........OGGGGDOOKKKOO...',
    '........OGGDOO..OKKKOO..',
    '.........OO......OKKKOO.',
    '..................OGCCOO',
    '...................OGGGO',
    '....................OOO.',
    '........................',
    '........................',
    '........................',
    '........................',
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
    H: skin.edgeHighlight,
    P: skin.bladePrimary,
    S: skin.bladeSecondary,
    G: skin.guardColor,
    D: shadeHex(skin.guardColor, 0.65),
    K: skin.gripColor,
    C: skin.slashColor,
  };
  const sprite = compileGridSprite(SWORD_GRIDS[skin.shape], pal, 1);
  swordSpriteCache.set(key, sprite);
  return sprite;
}

export function getSwordPreviewDataUrl(skin: SwordSkinDef): string {
  const cached = swordDataUrlCache.get(skin.id);
  if (cached) return cached;
  const src = getSwordPixelSprite(skin);
  const out = makePixelCanvas(48, 48);
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, 2, 2, 44, 44);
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
  | SkillId;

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
// 3. LIVE 72x72 ARTICULATED 16-BIT PIXEL-RIG BOSS & MONSTER ENGINE
//    Zero-allocation Uint32Array multi-layer pixel rasterizer with 2-bone IK
//    limbs, tapered shaded capsules, polygon armor plates, and 1px outlines!
// ============================================================================

const RIG_SIZE = 72;
const RIG_CX = 36;
const GROUND_PY = 60;

const abgrCache = new Map<string, number>();

function hexToAbgr(hex: string): number {
  const cached = abgrCache.get(hex);
  if (cached !== undefined) return cached;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return 0xffffffff;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const abgr = ((0xff000000 | (b << 16) | (g << 8) | r) >>> 0);
  abgrCache.set(hex, abgr);
  return abgr;
}

const OUTLINE_ABGR = hexToAbgr(OUTLINE);
const WHITE_ABGR = 0xffffffff;

class FastPixelLayer {
  public readonly w: number;
  public readonly h: number;
  public readonly buf: ArrayBuffer;
  public readonly u32: Uint32Array;
  private readonly outlineScratch: Uint16Array;

  constructor(w = RIG_SIZE, h = RIG_SIZE) {
    this.w = w;
    this.h = h;
    this.buf = new ArrayBuffer(w * h * 4);
    this.u32 = new Uint32Array(this.buf);
    this.outlineScratch = new Uint16Array(w * h);
  }

  public clear(): void {
    this.u32.fill(0);
  }

  public set(x: number, y: number, abgr: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.u32[iy * this.w + ix] = abgr;
  }

  public mirrorSet(cx: number, dx: number, y: number, abgr: number): void {
    this.set(cx - dx, y, abgr);
    this.set(cx + dx, y, abgr);
  }

  public fillRect(
    x0: number,
    y0: number,
    rw: number,
    rh: number,
    col: number,
    ditherCol?: number
  ): void {
    const sx = Math.round(x0);
    const sy = Math.round(y0);
    const ex = sx + Math.round(rw);
    const ey = sy + Math.round(rh);
    for (let y = sy; y < ey; y++) {
      if (y < 0 || y >= this.h) continue;
      const rowOff = y * this.w;
      for (let x = sx; x < ex; x++) {
        if (x < 0 || x >= this.w) continue;
        const useCol =
          ditherCol !== undefined && ((x + y) & 1) === 0 && y > sy + rh * 0.45 ? ditherCol : col;
        this.u32[rowOff + x] = useCol;
      }
    }
  }

  public drawLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    col: number,
    thickness = 1
  ): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const half = (thickness - 1) >> 1;

    while (true) {
      for (let oy = -half; oy < thickness - half; oy++) {
        for (let ox = -half; ox < thickness - half; ox++) {
          this.set(ix0 + ox, iy0 + oy, col);
        }
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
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

  public drawLimb(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    primary: number,
    secondary: number,
    highlight: number,
    dark: number
  ): void {
    const maxR = Math.max(r0, r1) + 0.5;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - maxR));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x0, x1) + maxR));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - maxR));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y0, y1) + maxR));

    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy;

    for (let y = minY; y <= maxY; y++) {
      const rowOff = y * this.w;
      for (let x = minX; x <= maxX; x++) {
        const t =
          len2 > 0.01
            ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2))
            : 0;
        const px = x0 + t * dx;
        const py = y0 + t * dy;
        const r = r0 + (r1 - r0) * t;
        const ox = x - px;
        const oy = y - py;
        const d2 = ox * ox + oy * oy;
        if (d2 <= r * r) {
          const shade = (ox * 0.65 + oy * 0.75) / Math.max(1, r);
          let col = primary;
          if (shade < -0.42) {
            col = highlight;
          } else if (shade > 0.56) {
            col = dark;
          } else if (shade > 0.14 && ((x + y) & 1) === 0) {
            col = secondary;
          }
          this.u32[rowOff + x] = col;
        }
      }
    }
  }

  public fillPoly(
    pts: ReadonlyArray<readonly [number, number]>,
    primary: number,
    secondary?: number,
    highlight?: number,
    dark?: number
  ): void {
    if (pts.length < 3) return;
    let minY = this.h - 1;
    let maxY = 0;
    let minX = this.w - 1;
    let maxX = 0;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const py = pts[i][1];
      if (py < minY) minY = Math.floor(py);
      if (py > maxY) maxY = Math.ceil(py);
      if (px < minX) minX = Math.floor(px);
      if (px > maxX) maxX = Math.ceil(px);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.h - 1, maxY);
    const spanY = Math.max(1, maxY - minY);
    const spanX = Math.max(1, maxX - minX);

    const nodes: number[] = [];
    for (let y = minY; y <= maxY; y++) {
      nodes.length = 0;
      const sy = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0];
        const yi = pts[i][1];
        const xj = pts[j][0];
        const yj = pts[j][1];
        if ((yi < sy && yj >= sy) || (yj < sy && yi >= sy)) {
          nodes.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
        }
      }
      nodes.sort((a, b) => a - b);
      const rowOff = y * this.w;
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const xStart = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const xEnd = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let x = xStart; x <= xEnd; x++) {
          const u = (x - minX) / spanX;
          const v = (y - minY) / spanY;
          const lightMetric = u * 0.42 + v * 0.58;
          let col = primary;
          if (highlight !== undefined && (y === minY || lightMetric < 0.24)) {
            col = highlight;
          } else if (dark !== undefined && lightMetric > 0.82) {
            col = dark;
          } else if (
            secondary !== undefined &&
            (lightMetric > 0.58 || (lightMetric > 0.42 && ((x + y) & 1) === 0))
          ) {
            col = secondary;
          }
          this.u32[rowOff + x] = col;
        }
      }
    }
  }

  public fillSymProfile(
    cx: number,
    profile: ReadonlyArray<readonly [number, number]>,
    primary: number,
    secondary?: number,
    highlight?: number,
    dark?: number,
    topLeanX = 0
  ): void {
    if (profile.length < 2) return;
    const topY = profile[0][1];
    const botY = profile[profile.length - 1][1];
    const span = Math.max(1, botY - topY);
    const pts: Array<readonly [number, number]> = [];
    for (let i = 0; i < profile.length; i++) {
      const [hw, py] = profile[i];
      const shift = topLeanX * (1 - (py - topY) / span);
      pts.push([cx + shift - hw, py]);
    }
    for (let i = profile.length - 1; i >= 0; i--) {
      const [hw, py] = profile[i];
      const shift = topLeanX * (1 - (py - topY) / span);
      pts.push([cx + shift + hw, py]);
    }
    this.fillPoly(pts, primary, secondary, highlight, dark);
  }

  public applyOutline(outlineAbgr = OUTLINE_ABGR): void {
    const w = this.w;
    const h = this.h;
    const u32 = this.u32;
    const scratch = this.outlineScratch;
    let count = 0;

    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        if (u32[idx] !== 0) continue;
        const l = u32[idx - 1];
        const r = u32[idx + 1];
        const u = u32[idx - w];
        const d = u32[idx + w];
        if (
          (l !== 0 && l !== outlineAbgr) ||
          (r !== 0 && r !== outlineAbgr) ||
          (u !== 0 && u !== outlineAbgr) ||
          (d !== 0 && d !== outlineAbgr)
        ) {
          scratch[count++] = idx;
        }
      }
    }
    for (let i = 0; i < count; i++) {
      u32[scratch[i]] = outlineAbgr;
    }
  }

  public mergeFrom(layer: FastPixelLayer): void {
    const src = layer.u32;
    const dst = this.u32;
    const len = dst.length;
    for (let i = 0; i < len; i++) {
      const c = src[i];
      if (c !== 0) dst[i] = c;
    }
  }

  public tintAllSolid(abgr: number): void {
    const u32 = this.u32;
    for (let i = 0; i < u32.length; i++) {
      if (u32[i] !== 0) u32[i] = abgr;
    }
  }
}

// Persistent zero-allocation scratch layers + live output canvas!
const rigBase = new FastPixelLayer();
const rigBack = new FastPixelLayer();
const rigBody = new FastPixelLayer();
const rigFront = new FastPixelLayer();
const rigFx = new FastPixelLayer();

let liveRigCanvas: HTMLCanvasElement | null = null;
let liveRigCtx: CanvasRenderingContext2D | null = null;
let liveRigImgData: ImageData | null = null;

function ensureLiveRigCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData } {
  if (!liveRigCanvas || !liveRigCtx || !liveRigImgData) {
    liveRigCanvas = makePixelCanvas(RIG_SIZE, RIG_SIZE);
    liveRigCtx = liveRigCanvas.getContext('2d')!;
    liveRigImgData = new ImageData(new Uint8ClampedArray(rigBase.buf), RIG_SIZE, RIG_SIZE);
  }
  return { canvas: liveRigCanvas, ctx: liveRigCtx, img: liveRigImgData };
}

function solve2BoneIK(
  x0: number,
  y0: number,
  targetX: number,
  targetY: number,
  l1: number,
  l2: number,
  bendSign: number
): [number, number, number, number] {
  let dx = targetX - x0;
  let dy = targetY - y0;
  let dist = Math.hypot(dx, dy);
  const maxReach = Math.max(0.5, l1 + l2 - 0.15);
  const minReach = Math.abs(l1 - l2) + 0.15;

  if (dist < 0.001) {
    dx = 0;
    dy = minReach;
    dist = minReach;
  } else if (dist > maxReach) {
    const s = maxReach / dist;
    dx *= s;
    dy *= s;
    dist = maxReach;
  } else if (dist < minReach) {
    const s = minReach / dist;
    dx *= s;
    dy *= s;
    dist = minReach;
  }

  const endX = x0 + dx;
  const endY = y0 + dy;
  const cosA = Math.max(-1, Math.min(1, (dist * dist + l1 * l1 - l2 * l2) / (2 * dist * l1)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA)) * bendSign;

  const ux = dx / dist;
  const uy = dy / dist;
  const kx = x0 + l1 * (ux * cosA - uy * sinA);
  const ky = y0 + l1 * (uy * cosA + ux * sinA);
  return [kx, ky, endX, endY];
}

interface MonsterPose {
  phase: number;
  breath: number;
  sway: number;
  crouch: number; // 0..1 deep knee-bend / landing squat
  air: number; // 0 on ground, 1 in air
  vxNorm: number; // -1..1
  vyNorm: number; // -1 (rising fast) .. +1 (falling fast)
  hurt: boolean;
  stun: boolean;
  flash: boolean;
}

function drawRigSlantEyes(
  buf: FastPixelLayer,
  cx: number,
  y: number,
  span: number,
  eyeCol: number,
  hurt: boolean
): void {
  for (const side of [-1, 1]) {
    const ex = Math.round(cx + side * span);
    const ey = Math.round(y);
    if (hurt) {
      buf.set(ex - side * 2, ey - 1, WHITE_ABGR);
      buf.set(ex - side, ey, WHITE_ABGR);
      buf.set(ex - side * 2, ey + 1, WHITE_ABGR);
      buf.set(ex, ey, eyeCol);
    } else {
      buf.set(ex - side, ey + 1, WHITE_ABGR);
      buf.set(ex, ey, WHITE_ABGR);
      buf.set(ex + side, ey, eyeCol);
      buf.set(ex + side * 2, ey - 1, eyeCol);
      buf.set(ex, ey - 1, OUTLINE_ABGR);
      buf.set(ex - side, ey, eyeCol);
    }
  }
}

function rasterizeArticulatedMonster(
  archetype: BossArchetype,
  primaryHex: string,
  secondaryHex: string,
  eyeHex: string,
  isBoss: boolean,
  isMajorBoss: boolean,
  pose: MonsterPose
): void {
  const pri = hexToAbgr(primaryHex);
  const sec = hexToAbgr(secondaryHex);
  const eye = hexToAbgr(eyeHex);
  const hi = hexToAbgr(shadeHex(primaryHex, 1.32));
  const dark = hexToAbgr(shadeHex(secondaryHex, 0.62));
  const abyss = hexToAbgr(shadeHex(secondaryHex, 0.38));
  const ivory = hexToAbgr('#FDE68A');
  const ivoryDark = hexToAbgr('#D97706');
  const bone = hexToAbgr('#F1F5F9');
  const boneMid = hexToAbgr('#94A3B8');
  const boneDark = hexToAbgr('#475569');
  const iceHi = hexToAbgr('#E0F2FE');
  const iceMid = hexToAbgr('#7DD3FC');
  const iceDeep = hexToAbgr('#0284C7');
  const goldHi = hexToAbgr('#FEF08A');
  const goldMid = hexToAbgr('#FACC15');
  const goldDark = hexToAbgr('#B45309');
  const crimson = hexToAbgr('#FF3366');

  rigBase.clear();
  rigBack.clear();
  rigBody.clear();
  rigFront.clear();
  rigFx.clear();

  const cx = RIG_CX;
  const sink = pose.crouch * 5.5 + (!pose.air ? pose.breath * 1.1 : 0);
  const leanX = pose.air ? pose.vxNorm * 3.2 : pose.sway * 0.8;
  const headX = cx + leanX;
  const flail = pose.stun ? Math.sin(pose.phase * 2.2) * 5 : 0;

  switch (archetype) {
    case 'wyvern': {
      // Dynamic Wing Kinematics: powerful downstroke on launch, wide glide at apex, high upstroke when diving!
      const flapCycle = pose.air
        ? pose.vyNorm * -11 + Math.sin(pose.phase * 1.7) * 5
        : Math.sin(pose.phase) * 6.5 - pose.crouch * 5;
      const bodyY = 30 + sink * 0.75;

      for (const side of [-1, 1]) {
        const shX = cx + leanX * 0.6 + side * 6;
        const shY = bodyY - 3;
        const elbX = shX + side * (12 + pose.crouch * 2);
        const elbY = shY - 7 - flapCycle * 0.65 + flail * side;
        const tipX = shX + side * (27 - Math.abs(flapCycle) * 0.25);
        const tipY = elbY - 4 - flapCycle * 0.9;
        const f1X = shX + side * 23;
        const f1Y = tipY + 12 + Math.max(0, flapCycle * 0.35);
        const f2X = shX + side * 14;
        const f2Y = shY + 11 + Math.max(0, flapCycle * 0.25);

        // Scalloped wing membrane polygon
        rigBack.fillPoly(
          [
            [shX, shY],
            [elbX, elbY],
            [tipX, tipY],
            [f1X, f1Y],
            [(f1X + f2X) * 0.5, f1Y - 3],
            [f2X, f2Y],
            [shX, shY + 7],
          ],
          sec,
          dark,
          pri,
          abyss
        );
        // Articulated wing-bones & ivory thumb-claw
        rigBack.drawLimb(shX, shY, elbX, elbY, 2.0, 1.5, pri, sec, hi, dark);
        rigBack.drawLimb(elbX, elbY, tipX, tipY, 1.5, 1.0, hi, pri, WHITE_ABGR, sec);
        rigBack.drawLine(elbX, elbY, elbX + side * 2, elbY - 5, ivory, 1);
        rigBack.drawLine(elbX, elbY, f1X, f1Y, pri, 1);
        rigBack.drawLine(elbX, elbY, f2X, f2Y, pri, 1);
      }

      // Multi-jointed S-wave Dragon Tail trailing dynamically opposite velocity!
      const tailDragX = -pose.vxNorm * 10 + Math.sin(pose.phase * 1.1) * 5;
      const tailDragY = pose.air ? -pose.vyNorm * 6 : 0;
      const t0X = cx - leanX * 0.3;
      const t0Y = bodyY + 11;
      const t1X = t0X + 8 + tailDragX * 0.5;
      const t1Y = t0Y + 7 + tailDragY * 0.5;
      const t2X = t1X + 9 + tailDragX * 0.7;
      const t2Y = t1Y + 5 + tailDragY * 0.5;
      rigBack.drawLimb(t0X, t0Y, t1X, t1Y, 3.0, 2.1, sec, dark, pri, abyss);
      rigBack.drawLimb(t1X, t1Y, t2X, t2Y, 2.1, 1.2, sec, dark, pri, abyss);
      rigBack.fillPoly(
        [
          [t2X - 2, t2Y - 2],
          [t2X + 5, t2Y - 1],
          [t2X + 2, t2Y + 5],
          [t2X - 3, t2Y + 2],
        ],
        eye,
        pri,
        WHITE_ABGR
      );
      rigBack.applyOutline();

      // V-tapered Armored Dragon Torso & Head
      rigBody.fillSymProfile(
        cx,
        [
          [4, bodyY - 13],
          [7, bodyY - 9],
          [5, bodyY - 6],
          [10, bodyY - 3],
          [8, bodyY + 3],
          [4.5, bodyY + 10],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX
      );
      // Swept-back curved devil horns
      for (const side of [-1, 1]) {
        rigBody.drawLimb(
          headX + side * 4,
          bodyY - 13,
          headX + side * 12,
          bodyY - 22,
          2.0,
          0.9,
          ivory,
          ivoryDark,
          WHITE_ABGR,
          ivoryDark
        );
      }
      rigBody.applyOutline();

      // 2-Bone IK Raptor Hind-Legs (bend outward on crouch/land, tuck & trail in air!)
      for (const side of [-1, 1]) {
        const hipX = cx + side * 5;
        const hipY = bodyY + 9;
        const isLead = side * (pose.vxNorm >= 0 ? 1 : -1) > 0;
        let ankleX = cx + side * (10 + pose.crouch * 4);
        let ankleY = GROUND_PY - 2;
        if (pose.air) {
          ankleX = hipX + side * 6 - pose.vxNorm * 3 + (isLead ? side * 3 : -side * 1);
          ankleY = hipY + (isLead ? 9 : 14) - Math.max(0, -pose.vyNorm * 3) + flail * 0.5;
        } else {
          ankleX += Math.sin(pose.phase + side) * 1.4;
        }
        const [kx, ky, ex, ey] = solve2BoneIK(hipX, hipY, ankleX, ankleY, 8.5, 8.5, -side);
        rigFront.drawLimb(hipX, hipY, kx, ky, 3.2, 2.2, pri, sec, hi, dark);
        rigFront.drawLimb(kx, ky, ex, ey, 2.2, 1.4, sec, dark, pri, abyss);
        // 3 sharp dragon talons
        rigFront.drawLine(ex, ey, ex + side * 4, ey + 2, ivory, 1);
        rigFront.drawLine(ex, ey, ex + side * 1, ey + 3, ivory, 1);
      }
      rigFront.applyOutline();

      // Furnace sternum, eyes & hinged roaring dragon jaw!
      const roar = pose.hurt || (pose.air && pose.vyNorm < -0.2) ? 2 : 0;
      for (let py = Math.round(bodyY - 2); py <= Math.round(bodyY + 6); py += 3) {
        const sx = Math.round(cx + leanX * 0.4);
        rigFx.fillRect(sx - 2, py, 5, 1, eye);
      }
      drawRigSlantEyes(rigFx, headX, bodyY - 10, 3, eye, pose.hurt);
      rigFx.fillRect(headX - 3, bodyY - 7, 7, 2 + roar, OUTLINE_ABGR);
      rigFx.mirrorSet(Math.round(headX), 3, Math.round(bodyY - 7), WHITE_ABGR);
      rigFx.mirrorSet(Math.round(headX), 1, Math.round(bodyY - 7), WHITE_ABGR);
      if (roar > 0) {
        rigFx.fillRect(headX - 1, bodyY - 6, 3, 2, eye);
      } else {
        rigFx.set(headX, bodyY - 6, eye);
      }
      break;
    }

    case 'golem': {
      const hipY = 43 + sink;
      const chestY = 27 + sink * 0.9;
      const dir = pose.vxNorm >= 0 ? 1 : -1;

      // 1. Rear Leg + Rear Rune-Arm + Shoulder Crystal Spires on Back Layer!
      for (const side of [-1, 1]) {
        const shX = cx + leanX * 0.7 + side * 12;
        const shY = chestY - 5 - pose.crouch * 1.5;
        rigBack.fillPoly(
          [
            [shX - side * 3, shY + 2],
            [shX + side * 5, shY - 10],
            [shX + side * 8, shY - 2],
            [shX + side * 2, shY + 5],
          ],
          eye,
          pri,
          WHITE_ABGR,
          sec
        );
      }

      // Solve both 2-bone IK Titan Legs (rear leg drawn on back, front leg drawn on front!)
      for (const side of [-1, 1]) {
        const isLead = side === dir;
        const targetLayer = isLead ? rigFront : rigBack;
        const hX = cx + side * 6 + (!pose.air ? pose.sway * 1.5 : 0);
        const stepLift = !pose.air && pose.crouch < 0.2 ? Math.max(0, Math.sin(pose.phase + (side > 0 ? 0 : Math.PI))) * 2.2 : 0;
        let footX = cx + side * (11 + pose.crouch * 4);
        let footY = GROUND_PY - stepLift;
        if (pose.air) {
          footX = hX + side * 5 + (isLead ? dir * 5 : -dir * 4);
          footY = hipY + (isLead ? 9 : 15) + pose.vyNorm * 2;
        }
        const [kx, ky, fx, fy] = solve2BoneIK(hX, hipY, footX, footY, 9.2, 9.2, -side);
        targetLayer.drawLimb(hX, hipY, kx, ky, 3.8, 3.0, pri, sec, hi, dark);
        targetLayer.drawLimb(kx, ky, fx, fy, 3.4, 2.8, sec, dark, pri, abyss);
        targetLayer.fillRect(fx - 3, fy - 2, 7, 3, dark);
      }

      // Solve both 2-bone IK Stone Arms + Giant Spiked Rune-Gauntlets!
      for (const side of [-1, 1]) {
        const isFrontArm = side === dir;
        const armLayer = isFrontArm ? rigFront : rigBack;
        const shX = cx + leanX * 0.7 + side * 15;
        const shY = chestY - 3;

        let fistX = cx + side * (22 + pose.crouch * 4) + Math.sin(pose.phase + side * 1.4) * 2.2;
        let fistY = chestY + 8 + Math.cos(pose.phase + side) * 3.5 + pose.crouch * 6;
        if (pose.air) {
          if (pose.vyNorm < 0) {
            // Launching upward: uppercut / skyward thrust!
            fistX = shX + side * 8 + pose.vxNorm * 3;
            fistY = shY - 7 + (isFrontArm ? -3 : 4);
          } else {
            // Falling meteor-slam: gauntlets raised high & wide ready to smash!
            fistX = shX + side * 10;
            fistY = shY - 9 + flail * side;
          }
        }

        const [ex, ey, gx, gy] = solve2BoneIK(shX, shY, fistX, fistY, 9, 9.5, -side);
        armLayer.drawLimb(shX, shY, ex, ey, 3.2, 2.3, pri, sec, hi, dark);
        armLayer.drawLimb(ex, ey, gx, gy, 3.8, 4.4, sec, dark, pri, abyss);
        armLayer.fillRect(gx - 1, gy - 1, 3, 3, eye);
        armLayer.set(gx, gy, WHITE_ABGR);
      }
      rigBack.applyOutline();

      // 2. Broad V-Tapered Obsidian Torso + Sunken Knight Helm!
      rigBody.fillSymProfile(
        cx,
        [
          [6, chestY - 10],
          [16, chestY - 5],
          [14, chestY + 2],
          [9, chestY + 9],
          [6, hipY - 1],
          [8, hipY + 2],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX
      );
      rigBody.applyOutline();
      rigFront.applyOutline();

      // 3. Diamond Chest Reactor & Dark Recessed Knight Visor!
      const coreX = Math.round(cx + leanX * 0.5);
      rigFx.fillSymProfile(
        coreX,
        [
          [1, chestY - 1],
          [4, chestY + 3],
          [1, chestY + 7],
        ],
        eye,
        pri,
        WHITE_ABGR
      );
      rigFx.set(coreX, chestY + 3, WHITE_ABGR);
      rigFx.fillRect(headX - 6, chestY - 7, 13, 3, OUTLINE_ABGR);
      drawRigSlantEyes(rigFx, headX, chestY - 6, 3, eye, pose.hurt);
      break;
    }

    case 'arachne': {
      const thoraxY = 34 + sink * 0.95;
      const abTiltX = -pose.vxNorm * 4;
      const abLiftY = pose.air ? pose.vyNorm * 4 : -pose.crouch * 2 + pose.breath;

      // 1. 6 Articulated 2-Bone IK Spider Walking Legs (Tetrapod Scuttle + Crouch Splay + Pounce!)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const coxaX = cx + side * 6;
          const coxaY = thoraxY - 3 + i * 3;
          // Alternating tetrapod spider gait on ground!
          const gaitPhase = pose.phase * 1.8 + i * 2.1 + (side > 0 ? Math.PI : 0);
          const stepLift = !pose.air && pose.crouch < 0.2 ? Math.max(0, Math.sin(gaitPhase)) * 3.5 : 0;
          const stepStride = !pose.air ? Math.cos(gaitPhase) * 2.5 : 0;

          let tipX = cx + side * (28 - i * 3 + pose.crouch * 4) + stepStride;
          let tipY = GROUND_PY - (2 - i) * 2 - stepLift;
          if (pose.air) {
            tipX = cx + side * (25 - i * 2) - pose.vxNorm * 3;
            tipY = thoraxY + 12 + i * 4 - pose.vyNorm * 6 + flail * side * 0.5;
          }

          // Spider legs bend HIGH upward above the body (-side bendSign)!
          const [kx, ky, ex, ey] = solve2BoneIK(coxaX, coxaY, tipX, tipY, 15, 18, -side);
          rigBack.drawLimb(coxaX, coxaY, kx, ky, 2.1, 1.5, pri, sec, hi, dark);
          rigBack.drawLimb(kx, ky, ex, ey, 1.5, 0.9, sec, dark, pri, abyss);
          rigBack.set(ex, ey, hi);
        }
      }

      // Faceted Diamond Stinger Abdomen tilting dynamically behind thorax!
      const abX = cx + abTiltX;
      const abY = thoraxY - 14 + abLiftY;
      rigBack.fillSymProfile(
        abX,
        [
          [1, abY - 9],
          [7, abY - 3],
          [10, abY + 4],
          [5, abY + 10],
        ],
        sec,
        dark,
        pri,
        abyss,
        abTiltX * 0.5
      );
      rigBack.applyOutline();

      // 2. Sleek Armored Cephalothorax
      rigBody.fillSymProfile(
        cx,
        [
          [5, thoraxY - 6],
          [8, thoraxY - 1],
          [6, thoraxY + 6],
          [3, thoraxY + 10],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX * 0.6
      );
      rigBody.applyOutline();

      // 3. 2 Articulated Raptorial Mantis Scythe-Forearms (Scissor in idle, rear up on jump, cleave on land!)
      for (const side of [-1, 1]) {
        const shX = cx + leanX * 0.5 + side * 6;
        const shY = thoraxY + 1;
        const scissor = Math.sin(pose.phase * 1.4 + side * 1.5) * 4;
        let elbX = shX + side * (11 + pose.crouch * 3);
        let elbY = shY - 4 - pose.crouch * 4 + scissor * 0.5;
        let bladeTipX = cx + side * (14 - pose.crouch * 2);
        let bladeTipY = shY + 14 + scissor;

        if (pose.air) {
          if (pose.vyNorm < 0) {
            elbY = shY - 9;
            bladeTipX = cx + side * 19;
            bladeTipY = shY + 5;
          } else {
            elbY = shY - 11;
            bladeTipX = cx + side * 11;
            bladeTipY = shY + 17;
          }
        }

        rigFront.drawLimb(shX, shY, elbX, elbY, 2.0, 1.6, sec, dark, pri, abyss);
        rigFront.fillPoly(
          [
            [elbX, elbY],
            [elbX + side * 6, elbY + 8],
            [bladeTipX, bladeTipY],
            [elbX + side * 1, elbY + 7],
          ],
          bone,
          eye,
          WHITE_ABGR,
          pri
        );
      }
      rigFront.applyOutline();

      // Hourglass sigil, snapping venom mandibles & 6 predator eyes!
      rigFx.mirrorSet(Math.round(abX), 2, Math.round(abY - 2), eye);
      rigFx.set(abX, abY, WHITE_ABGR);
      rigFx.mirrorSet(Math.round(abX), 2, Math.round(abY + 2), eye);

      const fangSpread = pose.hurt || pose.air ? 2 : 0;
      for (const side of [-1, 1]) {
        rigFx.drawLine(
          headX + side * 3,
          thoraxY + 8,
          headX + side * (4 + fangSpread),
          thoraxY + 14,
          WHITE_ABGR,
          2
        );
        rigFx.set(headX + side * (4 + fangSpread), thoraxY + 15, eye);
      }
      drawRigSlantEyes(rigFx, headX, thoraxY + 1, 3, eye, pose.hurt);
      rigFx.mirrorSet(Math.round(headX), 5, Math.round(thoraxY - 1), eye);
      break;
    }

    case 'lich': {
      const floatBob = !pose.air ? Math.sin(pose.phase) * 2.0 : 0;
      const chestY = 27 + sink * 0.7 + floatBob;
      const robeDragX = -pose.vxNorm * 8 + Math.sin(pose.phase * 0.9) * 2.5;
      const robeFlare = pose.crouch * 5 + (pose.air && pose.vyNorm > 0 ? 5 : 0);

      // 1. High Gothic Spiked Mantle + 4 Individually Billowing Spectral Robe Tails!
      for (const side of [-1, 1]) {
        rigBack.fillPoly(
          [
            [headX + side * 4, chestY - 7],
            [headX + side * 18, chestY - 13 - pose.crouch * 2],
            [headX + side * 14, chestY - 1],
            [headX + side * 5, chestY + 1],
          ],
          sec,
          dark,
          pri,
          abyss
        );
      }
      rigBack.fillPoly(
        [
          [cx - 5, chestY + 8],
          [cx + 5, chestY + 8],
          [cx + 16 + robeFlare + robeDragX, GROUND_PY - 2],
          [cx + 9 + robeDragX * 0.8, GROUND_PY - 9],
          [cx + 4 + robeDragX * 0.9, GROUND_PY],
          [cx + robeDragX * 0.7, GROUND_PY - 8],
          [cx - 5 + robeDragX * 0.9, GROUND_PY],
          [cx - 10 + robeDragX * 0.8, GROUND_PY - 9],
          [cx - 16 - robeFlare + robeDragX, GROUND_PY - 2],
        ],
        sec,
        dark,
        pri,
        abyss
      );
      rigBack.applyOutline();

      // 2. Horned Skull + Exposed Bone Ribcage & Narrow Spine!
      rigBody.fillSymProfile(
        headX,
        [
          [5, chestY - 12],
          [7, chestY - 8],
          [5, chestY - 3],
          [3, chestY],
        ],
        bone,
        boneMid,
        WHITE_ABGR,
        boneDark
      );
      for (const side of [-1, 1]) {
        rigBody.drawLimb(
          headX + side * 4,
          chestY - 11,
          headX + side * 11,
          chestY - 19,
          1.8,
          0.8,
          pri,
          sec,
          hi,
          dark
        );
      }
      rigBody.fillSymProfile(
        cx,
        [
          [9, chestY - 1],
          [7, chestY + 4],
          [4, chestY + 9],
          [6, chestY + 12],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX * 0.6
      );
      rigBody.applyOutline();

      // 3. Articulated 2-Bone IK Skeletal Casting Arms + Clawed Bony Hands + Orbiting Soulfire!
      for (const side of [-1, 1]) {
        const shX = cx + leanX * 0.6 + side * 9;
        const shY = chestY;
        const spellArc = Math.sin(pose.phase * 1.3 + side * 1.6) * 4.5;
        let handX = cx + side * (21 + pose.crouch * 3);
        let handY = chestY + 4 + spellArc;
        if (pose.air) {
          handX = cx + side * 23 - pose.vxNorm * 3;
          handY = chestY - 6 - pose.vyNorm * 5 + flail * side * 0.5;
        }
        const [ex, ey, hx, hy] = solve2BoneIK(shX, shY, handX, handY, 8, 8, -side);
        rigFront.drawLimb(shX, shY, ex, ey, 1.8, 1.3, sec, dark, pri, abyss);
        rigFront.drawLimb(ex, ey, hx, hy, 1.3, 1.1, boneMid, boneDark, bone, boneDark);
        // Bony fingers
        rigFront.drawLine(hx - 2, hy, hx - 2, hy + 4, bone, 1);
        rigFront.drawLine(hx, hy, hx, hy + 5, WHITE_ABGR, 1);
        rigFront.drawLine(hx + 2, hy, hx + 2, hy + 4, bone, 1);

        // Swirling Soulfire Orb hovering above each skeletal hand!
        const fy = hy - 7 + Math.cos(pose.phase * 2 + side) * 1.5;
        rigFront.fillSymProfile(
          hx,
          [
            [0, fy - 4],
            [3, fy],
            [1.5, fy + 3],
          ],
          eye,
          pri,
          WHITE_ABGR
        );
      }
      rigFront.applyOutline();

      for (const ry of [chestY + 1, chestY + 4, chestY + 7]) {
        rigFx.mirrorSet(Math.round(cx + leanX * 0.4), 3, Math.round(ry), bone);
        rigFx.mirrorSet(Math.round(cx + leanX * 0.4), 1, Math.round(ry), WHITE_ABGR);
      }
      drawRigSlantEyes(rigFx, headX, chestY - 7, 3, eye, pose.hurt);
      break;
    }

    case 'kraken': {
      const mantleY = 24 + sink * 0.85;
      // Streamline tentacles straight down on jet-launch; flare wide like a parachute when falling/crouching!
      const spreadScale = pose.air
        ? pose.vyNorm < -0.1
          ? 0.52
          : 1.25
        : 1.0 + pose.crouch * 0.45;
      const dragX = -pose.vxNorm * 8;

      // 1. 6 Multi-Jointed Wave-Propagating Barbed Tentacles!
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const w1 = Math.sin(pose.phase * 1.4 + i * 1.3 + side) * 3.5;
          const w2 = Math.cos(pose.phase * 1.4 + i * 1.3 + side) * 4.5;
          const rX = cx + side * (2 + i * 3);
          const rY = mantleY + 10;
          const m1X = cx + side * (7 + i * 6) * spreadScale + w1 + dragX * 0.4;
          const m1Y = rY + 9 - pose.crouch * 3;
          const m2X = cx + side * (10 + i * 8) * spreadScale - w2 + dragX * 0.8;
          const m2Y = GROUND_PY - i * 2 - (pose.air ? Math.max(0, -pose.vyNorm * 4) : 0);

          const target = i === 0 ? rigFront : rigBack;
          target.drawLimb(rX, rY, m1X, m1Y, 2.5 - i * 0.3, 1.8, pri, sec, hi, dark);
          target.drawLimb(m1X, m1Y, m2X, m2Y, 1.8, 1.0, sec, dark, pri, abyss);
          target.drawLine(m2X, m2Y, m2X + side * 3, m2Y + 2, eye, 1);
        }
      }

      // Articulated Lateral Mantle Scythe-Fins flapping with vertical thrust!
      const finFlap = pose.air ? -pose.vyNorm * 6 : Math.sin(pose.phase) * 4 - pose.crouch * 3;
      for (const side of [-1, 1]) {
        rigBack.fillPoly(
          [
            [headX + side * 7, mantleY - 5],
            [headX + side * 23, mantleY - 1 + finFlap],
            [headX + side * 12, mantleY + 5],
          ],
          sec,
          dark,
          hi,
          abyss
        );
      }
      rigBack.applyOutline();

      // 2. Aggressive Spearhead Cephalopod Mantle + Snapping Beak!
      rigBody.fillSymProfile(
        cx,
        [
          [1, mantleY - 16],
          [6, mantleY - 9],
          [12, mantleY - 2],
          [9, mantleY + 5],
          [6, mantleY + 10],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX
      );
      const beakOpen = pose.hurt || pose.air ? 2.5 : 0.5;
      for (const side of [-1, 1]) {
        rigBody.fillPoly(
          [
            [cx + side * 2, mantleY + 10],
            [cx + side * (5 + beakOpen), mantleY + 14],
            [cx + side * (1 + beakOpen), mantleY + 17],
          ],
          bone,
          boneMid,
          WHITE_ABGR
        );
      }
      rigBody.applyOutline();
      rigFront.applyOutline();

      // 3. Dorsal Bioluminescence & Giant Vertical-Slit Eldritch Eye!
      const eyeX = Math.round(cx + leanX * 0.5);
      rigFx.drawLine(headX, mantleY - 12, eyeX, mantleY - 5, eye, 1);
      rigFx.fillSymProfile(
        eyeX,
        [
          [2, mantleY],
          [6, mantleY + 3],
          [2, mantleY + 6],
        ],
        eye,
        pri,
        WHITE_ABGR
      );
      rigFx.fillRect(eyeX - 1, mantleY + 1, 2, 5, OUTLINE_ABGR);
      rigFx.set(eyeX - 2, mantleY + 2, WHITE_ABGR);
      break;
    }

    case 'frostgiant': {
      const hipY = 43 + sink;
      const chestY = 27 + sink * 0.9;
      const dir = pose.vxNorm >= 0 ? 1 : -1;

      // 1. Towering Glacier Shoulder Shards + 2-Bone IK Jotunn Legs & Frost-Armored Arms!
      for (const side of [-1, 1]) {
        const shX = cx + leanX * 0.7 + side * 13;
        const shY = chestY - 4 - pose.crouch * 1.5;
        rigBack.fillPoly(
          [
            [shX - side * 3, shY + 3],
            [shX + side * 7, shY - 13],
            [shX + side * 12, shY - 4],
            [shX + side * 15, shY - 7],
            [shX + side * 9, shY + 5],
          ],
          iceMid,
          iceDeep,
          WHITE_ABGR,
          iceDeep
        );
      }

      for (const side of [-1, 1]) {
        const isLead = side === dir;
        const legLayer = isLead ? rigFront : rigBack;
        const hX = cx + side * 6 + (!pose.air ? pose.sway * 1.5 : 0);
        const stepLift = !pose.air && pose.crouch < 0.2 ? Math.max(0, Math.sin(pose.phase + (side > 0 ? 0 : Math.PI))) * 2.2 : 0;
        let footX = cx + side * (11 + pose.crouch * 4);
        let footY = GROUND_PY - stepLift;
        if (pose.air) {
          footX = hX + side * 5 + (isLead ? dir * 5 : -dir * 4);
          footY = hipY + (isLead ? 9 : 15) + pose.vyNorm * 2;
        }
        const [kx, ky, fx, fy] = solve2BoneIK(hX, hipY, footX, footY, 9.2, 9.2, -side);
        legLayer.drawLimb(hX, hipY, kx, ky, 3.6, 2.8, pri, sec, hi, dark);
        legLayer.drawLimb(kx, ky, fx, fy, 3.2, 2.6, sec, dark, pri, abyss);
        legLayer.fillRect(fx - 3, fy - 2, 7, 3, dark);

        // Connected Muscular Frost-Gauntlet Arms!
        const armLayer = isLead ? rigFront : rigBack;
        const shX = cx + leanX * 0.7 + side * 14;
        const shY = chestY - 3;
        const swing = Math.sin(pose.phase + side * Math.PI) * 3.8;
        let fistX = cx + side * (22 + pose.crouch * 4);
        let fistY = chestY + 9 + swing + pose.crouch * 5;
        if (pose.air) {
          fistX = shX + side * 9;
          fistY = pose.vyNorm < 0 ? shY - 8 : shY - 10 + flail * side;
        }
        const [ex, ey, gx, gy] = solve2BoneIK(shX, shY, fistX, fistY, 8.5, 9, -side);
        armLayer.drawLimb(shX, shY, ex, ey, 3.2, 2.5, pri, sec, hi, dark);
        armLayer.drawLimb(ex, ey, gx, gy, 3.0, 3.8, iceMid, pri, WHITE_ABGR, sec);
      }
      rigBack.applyOutline();

      // 2. Heroic V-Tapered Jotunn Torso + Winged Viking Helm + Swaying Icicle Beard!
      rigBody.fillSymProfile(
        cx,
        [
          [6, chestY - 11],
          [14, chestY - 3],
          [10, chestY + 6],
          [6, hipY - 1],
          [8, hipY + 2],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX
      );
      for (const side of [-1, 1]) {
        rigBody.fillPoly(
          [
            [headX + side * 5, chestY - 10],
            [headX + side * 14, chestY - 18],
            [headX + side * 11, chestY - 9],
          ],
          bone,
          boneMid,
          WHITE_ABGR
        );
      }
      rigBody.fillSymProfile(
        headX,
        [
          [6, chestY - 2],
          [7, chestY + 2],
          [4, chestY + 7],
          [1, chestY + 12],
        ],
        iceHi,
        iceMid,
        WHITE_ABGR,
        iceDeep,
        -pose.vxNorm * 2
      );
      rigBody.applyOutline();
      rigFront.applyOutline();

      rigFx.fillRect(cx - 2, hipY - 2, 5, 3, eye);
      rigFx.set(cx, hipY - 1, WHITE_ABGR);
      drawRigSlantEyes(rigFx, headX, chestY - 5, 3, eye, pose.hurt);
      break;
    }

    case 'colossus': {
      const hipY = 43 + sink;
      const chestY = 26 + sink * 0.9;
      const dir = pose.vxNorm >= 0 ? 1 : -1;

      // 1. Articulated Winged Back-Thrusters (flare wide & ignite jet flames in midair!)
      const wingSpread = pose.air ? 5 : -pose.crouch * 2 + Math.sin(pose.phase) * 1.5;
      for (const side of [-1, 1]) {
        const bx = cx + leanX * 0.7 + side * 8;
        const by = chestY - 4;
        rigBack.fillPoly(
          [
            [bx, by],
            [bx + side * (17 + wingSpread), by - 9 - wingSpread * 0.6],
            [bx + side * (21 + wingSpread), by],
            [bx + side * 10, by + 8],
          ],
          sec,
          dark,
          pri,
          abyss
        );
        if (pose.air) {
          // Thruster afterburner jet!
          rigBack.fillPoly(
            [
              [bx + side * 13, by + 6],
              [bx + side * 18, by + 5],
              [bx + side * 17, by + 14],
            ],
            eye,
            goldMid,
            WHITE_ABGR
          );
        }
      }

      // 2-Bone IK Mecha Legs + 2-Bone IK Forearm Plasma Katar Blades!
      for (const side of [-1, 1]) {
        const isLead = side === dir;
        const legLayer = isLead ? rigFront : rigBack;
        const hX = cx + side * 6 + (!pose.air ? pose.sway * 1.5 : 0);
        const stepLift = !pose.air && pose.crouch < 0.2 ? Math.max(0, Math.sin(pose.phase + (side > 0 ? 0 : Math.PI))) * 2.2 : 0;
        let footX = cx + side * (11 + pose.crouch * 4);
        let footY = GROUND_PY - stepLift;
        if (pose.air) {
          footX = hX + side * 5 + (isLead ? dir * 6 : -dir * 4);
          footY = hipY + (isLead ? 9 : 15) + pose.vyNorm * 2;
        }
        const [kx, ky, fx, fy] = solve2BoneIK(hX, hipY, footX, footY, 9.2, 9.5, -side);
        legLayer.drawLimb(hX, hipY, kx, ky, 3.4, 2.6, pri, sec, hi, dark);
        legLayer.drawLimb(kx, ky, fx, fy, 3.2, 2.4, pri, sec, hi, dark);
        legLayer.fillRect(fx - 3, fy - 2, 7, 3, dark);

        const armLayer = isLead ? rigFront : rigBack;
        const shX = cx + leanX * 0.7 + side * 14;
        const shY = chestY - 2;
        const guardSway = Math.sin(pose.phase * 1.2 + side * Math.PI) * 3.8;
        let wristX = cx + side * (21 + pose.crouch * 4);
        let wristY = chestY + 8 + guardSway + pose.crouch * 4;
        if (pose.air) {
          wristX = shX + side * 9 + pose.vxNorm * 3;
          wristY = pose.vyNorm < 0 ? shY - 5 : shY + 6 + flail * side * 0.5;
        }
        const [ex, ey, wx, wy] = solve2BoneIK(shX, shY, wristX, wristY, 8, 8.5, -side);
        armLayer.drawLimb(shX, shY, ex, ey, 2.8, 2.2, sec, dark, pri, abyss);
        armLayer.drawLimb(ex, ey, wx, wy, 3.0, 2.5, pri, sec, hi, dark);
        // Glowing plasma Katar blade extending from forearm vector!
        const bdx = wx - ex;
        const bdy = wy - ey;
        const blen = Math.max(1, Math.hypot(bdx, bdy));
        const tipX = wx + (bdx / blen) * 11;
        const tipY = wy + (bdy / blen) * 11;
        armLayer.drawLimb(wx, wy, tipX, tipY, 2.0, 0.7, eye, pri, WHITE_ABGR, sec);
      }
      rigBack.applyOutline();

      // 2. Mecha-Knight V-Tapered Chassis + Golden V-Fin Paladin Crest!
      rigBody.fillSymProfile(
        cx,
        [
          [5, chestY - 10],
          [7, chestY - 4],
          [14, chestY - 1],
          [11, chestY + 6],
          [5, hipY - 2],
          [7, hipY + 2],
        ],
        pri,
        sec,
        hi,
        dark,
        leanX
      );
      for (const side of [-1, 1]) {
        rigBody.fillPoly(
          [
            [headX + side * 1, chestY - 9],
            [headX + side * 12, chestY - 16],
            [headX + side * 8, chestY - 10],
          ],
          goldMid,
          goldDark,
          WHITE_ABGR
        );
      }
      rigBody.applyOutline();
      rigFront.applyOutline();

      // 3. Recessed Knight T-Visor & Hexagonal Reactor Core!
      rigFx.fillRect(headX - 5, chestY - 7, 11, 3, OUTLINE_ABGR);
      rigFx.fillRect(headX - 1, chestY - 5, 3, 4, OUTLINE_ABGR);
      drawRigSlantEyes(rigFx, headX, chestY - 6, 3, eye, pose.hurt);
      const coreX = Math.round(cx + leanX * 0.5);
      rigFx.fillSymProfile(
        coreX,
        [
          [3, chestY + 1],
          [5, chestY + 4],
          [2, chestY + 8],
        ],
        eye,
        sec,
        WHITE_ABGR
      );
      rigFx.set(coreX, chestY + 4, WHITE_ABGR);
      break;
    }

    case 'seraph': {
      const floatY = !pose.air ? Math.sin(pose.phase) * 2.2 : 0;
      const coreY = 32 + sink * 0.65 + floatY;
      const baseThrust = pose.air ? -pose.vyNorm * 9 : -pose.crouch * 5;

      // 1. 6 Phase-Lagged Articulated Sword-Wings (Upper leads, Mid follows, Lower trails!)
      const w1 = baseThrust + Math.sin(pose.phase * 1.5) * 6;
      const w2 = baseThrust * 0.8 + Math.sin(pose.phase * 1.5 - 0.8) * 5.5;
      const w3 = baseThrust * 0.6 + Math.sin(pose.phase * 1.5 - 1.6) * 5;

      for (const side of [-1, 1]) {
        // Upper great-wings
        rigBack.fillPoly(
          [
            [cx + side * 4, coreY - 6],
            [cx + side * 20, coreY - 21 - w1],
            [cx + side * 32, coreY - 18 - w1 * 1.2],
            [cx + side * 24, coreY - 9 - w1 * 0.7],
            [cx + side * 7, coreY - 2],
          ],
          pri,
          sec,
          WHITE_ABGR,
          dark
        );
        // Middle blade-wings
        rigBack.fillPoly(
          [
            [cx + side * 5, coreY],
            [cx + side * 31, coreY - 4 - w2],
            [cx + side * 25, coreY + 5 - w2 * 0.6],
            [cx + side * 7, coreY + 4],
          ],
          sec,
          dark,
          hi,
          abyss
        );
        // Lower lance-wings
        rigBack.fillPoly(
          [
            [cx + side * 4, coreY + 6],
            [cx + side * 24, coreY + 19 - w3],
            [cx + side * 16, coreY + 25 - w3 * 0.7],
            [cx + side * 4, coreY + 12],
          ],
          pri,
          sec,
          hi,
          dark
        );
      }
      rigBack.applyOutline();

      // 2. Slender Celestial Spear-Knight Core + Articulated Lance-Tassets!
      const tailDrag = -pose.vxNorm * 5;
      rigBody.fillSymProfile(
        cx,
        [
          [1, coreY - 18],
          [5, coreY - 9],
          [7, coreY - 2],
          [4, coreY + 7],
          [6, coreY + 13],
        ],
        bone,
        pri,
        WHITE_ABGR,
        sec,
        leanX
      );
      rigBody.drawLimb(cx, coreY + 12, cx + tailDrag, coreY + 25, 3.2, 0.8, bone, pri, WHITE_ABGR, sec);
      rigBody.applyOutline();

      // 3. Continuously Precessing 3D Golden Ophanim Ring + Vertical Astral Eye!
      const tilt = Math.sin(pose.phase * 0.8) * 3.5;
      for (let a = 0; a < 36; a++) {
        const ang = (a / 36) * Math.PI * 2 + pose.phase * 0.7;
        const rx = cx + Math.cos(ang) * 16;
        const ry = coreY + Math.sin(ang) * 5.5 + Math.cos(ang) * tilt * 0.4;
        const inFront = Math.sin(ang) >= 0;
        if (inFront) {
          rigFront.set(rx, ry, (a & 1) === 0 ? goldHi : goldMid);
        }
      }
      rigFront.applyOutline();

      const eyeX = Math.round(cx + leanX * 0.4);
      rigFx.fillSymProfile(
        eyeX,
        [
          [1, coreY - 5],
          [4, coreY - 1],
          [1, coreY + 3],
        ],
        eye,
        pri,
        WHITE_ABGR
      );
      rigFx.fillRect(eyeX, coreY - 4, 1, 7, OUTLINE_ABGR);
      break;
    }

    case 'mimic': {
      const baseY = 44 + sink * 0.9;
      // Hinged Demon-Chest Jaw: clamps tight on crouch coil, SNAPS WIDE OPEN in midair pounce!
      const jawOpen = pose.air
        ? 7.5 - Math.max(0, pose.vyNorm * 2.5)
        : pose.crouch > 0.25
          ? 0.5
          : 2.5 + Math.abs(Math.sin(pose.phase * 1.7)) * 3.5;

      // 1. 4 Scuttling 2-Bone IK Spider-Chest Legs!
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const hipX = cx + side * (6 + i * 4);
          const hipY = baseY + 2;
          const gait = pose.phase * 2.2 + i * Math.PI + (side > 0 ? 1.5 : 0);
          const lift = !pose.air && pose.crouch < 0.2 ? Math.max(0, Math.sin(gait)) * 3 : 0;
          const stride = !pose.air ? Math.cos(gait) * 2.5 : 0;

          let clawX = cx + side * (14 + i * 9 + pose.crouch * 4) + stride;
          let clawY = GROUND_PY - lift;
          if (pose.air) {
            clawX = cx + side * (15 + i * 8) - pose.vxNorm * 3;
            clawY = baseY + 11 + i * 2 - pose.vyNorm * 4 + flail * side * 0.5;
          }
          const [kx, ky, ex, ey] = solve2BoneIK(hipX, hipY, clawX, clawY, 8.5, 9, -side);
          const layer = i === 0 ? rigFront : rigBack;
          layer.drawLimb(hipX, hipY, kx, ky, 2.2, 1.7, sec, dark, pri, abyss);
          layer.drawLimb(kx, ky, ex, ey, 1.7, 1.1, dark, abyss, sec, abyss);
        }
      }
      rigBack.applyOutline();

      // 2. Cavernous Abyssal Throat + Hinged Arched Horned Lid + Tapered Lower Jaw!
      const lidLift = Math.round(jawOpen);
      rigBody.fillSymProfile(
        cx,
        [
          [14, baseY - 16 - lidLift],
          [16, baseY - 9],
          [11, baseY - 1],
        ],
        hexToAbgr('#2A0610'),
        hexToAbgr('#140308'),
        undefined,
        undefined,
        leanX
      );
      // Upper hinged lid rotating open!
      rigBody.fillSymProfile(
        headX,
        [
          [11, baseY - 25 - lidLift],
          [17, baseY - 20 - lidLift],
          [19, baseY - 14 - lidLift],
          [14, baseY - 13 - lidLift],
        ],
        pri,
        sec,
        goldHi,
        dark
      );
      for (const side of [-1, 1]) {
        rigBody.fillPoly(
          [
            [headX + side * 16, baseY - 20 - lidLift],
            [headX + side * 24, baseY - 27 - lidLift],
            [headX + side * 19, baseY - 16 - lidLift],
          ],
          goldMid,
          goldDark,
          WHITE_ABGR
        );
      }
      // Lower iron-bound jaw box
      rigBody.fillSymProfile(
        cx,
        [
          [16, baseY - 8],
          [13, baseY],
          [9, baseY + 4],
        ],
        sec,
        dark,
        pri,
        abyss
      );
      rigBody.applyOutline();
      rigFront.applyOutline();

      // 3. Interlocking Sawtooth Shark-Fangs, Lockplate & Whipping Multi-Joint Tongue!
      for (const dx of [-12, -7, -2, 3, 8, 13]) {
        const fx = Math.round(headX + dx);
        const fy = baseY - 14 - lidLift;
        rigFx.fillPoly(
          [
            [fx - 2, fy],
            [fx + 2, fy],
            [fx, fy + 5],
          ],
          WHITE_ABGR,
          boneMid
        );
      }
      for (const dx of [-10, -5, 0, 5, 10]) {
        rigFx.fillPoly(
          [
            [cx + dx - 2, baseY - 7],
            [cx + dx + 2, baseY - 7],
            [cx + dx, baseY - 12],
          ],
          bone,
          boneMid
        );
      }
      rigFx.fillRect(cx - 3, baseY - 6, 7, 5, boneMid, boneDark);
      rigFx.set(cx, baseY - 4, OUTLINE_ABGR);

      if (jawOpen > 1.5) {
        const tSway = Math.sin(pose.phase * 2.1) * 5 - pose.vxNorm * 5;
        const tx1 = cx + tSway;
        const ty1 = baseY - 4;
        const tx2 = tx1 + tSway * 0.9;
        const ty2 = ty1 + 7;
        rigFx.drawLimb(cx, baseY - 10, tx1, ty1, 2.0, 1.4, crimson, dark, WHITE_ABGR, dark);
        rigFx.drawLine(tx1, ty1, tx2 + 3, ty2, crimson, 1);
        rigFx.drawLine(tx1, ty1, tx2 - 3, ty2 + 1, crimson, 1);
      }
      drawRigSlantEyes(rigFx, headX, baseY - 19 - lidLift, 6, eye, pose.hurt);
      break;
    }
  }

  rigBase.mergeFrom(rigBack);
  rigBase.mergeFrom(rigBody);
  rigBase.mergeFrom(rigFront);
  rigBase.mergeFrom(rigFx);

  // Floating Spiked Boss / World-Boss War-Crest bobbing dynamically above head!
  if (isBoss) {
    rigFx.clear();
    const crestCol = isMajorBoss ? crimson : goldMid;
    const crestDark = isMajorBoss ? hexToAbgr('#9F1239') : goldDark;
    const crownY = Math.max(2, Math.round(5 + sink * 0.5 + Math.sin(pose.phase * 1.3) * 1.2));
    const crownX = Math.round(headX);

    rigFx.fillSymProfile(
      crownX,
      [
        [0, crownY],
        [2, crownY + 4],
        [1, crownY + 8],
      ],
      crestCol,
      crestDark,
      WHITE_ABGR
    );
    for (const side of [-1, 1]) {
      rigFx.fillPoly(
        [
          [crownX + side * 3, crownY + 6],
          [crownX + side * 10, crownY + 1],
          [crownX + side * 7, crownY + 8],
        ],
        crestCol,
        crestDark,
        WHITE_ABGR
      );
    }
    rigFx.set(crownX, crownY + 5, WHITE_ABGR);
    rigFx.applyOutline();
    rigBase.mergeFrom(rigFx);
  }

  if (pose.flash) {
    rigBase.tintAllSolid(WHITE_ABGR);
  }
}

export function renderLiveMonsterSprite(m: MonsterInstance, clock: number): HTMLCanvasElement {
  const pose: MonsterPose = {
    phase: m.stunTimer > 0 ? clock * 18 : clock * 5.6 + m.seed * 0.13,
    breath: Math.sin(clock * 4.2 + m.seed),
    sway: Math.cos(clock * 2.8 + m.seed),
    crouch: !m.inAir
      ? Math.max(0, Math.min(1, (m.crouchTimer > 0 ? 0.92 : 0) + Math.max(0, m.squash * 2.5)))
      : 0,
    air: m.inAir ? 1 : 0,
    vxNorm: Math.max(-1, Math.min(1, m.vx / 260)),
    vyNorm: m.inAir ? Math.max(-1, Math.min(1, m.vy / 460)) : 0,
    hurt: m.hurtTimer > 0,
    stun: m.stunTimer > 0,
    flash: m.hitFlash > 0,
  };

  rasterizeArticulatedMonster(
    m.archetype,
    m.primaryColor,
    m.secondaryColor,
    m.eyeColor,
    m.isBoss,
    m.isMajorBoss,
    pose
  );

  const { canvas, ctx, img } = ensureLiveRigCanvas();
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function snapshotStaticPose(
  m: Pick<
    MonsterInstance,
    'archetype' | 'primaryColor' | 'secondaryColor' | 'eyeColor' | 'isBoss' | 'isMajorBoss'
  >,
  pose: MonsterPose
): HTMLCanvasElement {
  rasterizeArticulatedMonster(
    m.archetype,
    m.primaryColor,
    m.secondaryColor,
    m.eyeColor,
    m.isBoss,
    m.isMajorBoss,
    pose
  );
  const out = makePixelCanvas(RIG_SIZE, RIG_SIZE);
  const ctx = out.getContext('2d')!;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rigBase.buf.slice(0)), RIG_SIZE, RIG_SIZE), 0, 0);
  return out;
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

  const f0 = snapshotStaticPose(m, {
    phase: 0.4,
    breath: -0.6,
    sway: 0.4,
    crouch: 0,
    air: 0,
    vxNorm: 0,
    vyNorm: 0,
    hurt: false,
    stun: false,
    flash: false,
  });
  const f1 = snapshotStaticPose(m, {
    phase: 2.6,
    breath: 0.8,
    sway: -0.5,
    crouch: 0,
    air: 1,
    vxNorm: 0.65,
    vyNorm: -0.55,
    hurt: false,
    stun: false,
    flash: false,
  });
  const hurt = snapshotStaticPose(m, {
    phase: 1.2,
    breath: 0,
    sway: 0,
    crouch: 0.3,
    air: 0,
    vxNorm: -0.3,
    vyNorm: 0,
    hurt: true,
    stun: false,
    flash: false,
  });
  const pack = {
    frames: [f0, f1] as [HTMLCanvasElement, HTMLCanvasElement],
    hurt,
    flash: [makeFlashSprite(f0), makeFlashSprite(f1)] as [HTMLCanvasElement, HTMLCanvasElement],
    dark: makeFlashSprite(f0, '#090710'),
  };
  monsterSpriteCache.set(key, pack);
  return pack;
}
