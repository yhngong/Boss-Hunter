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
// 3. 9 ANIMATED 64x64 PIXEL-ART BOSS & MONSTER SPRITE GENERATOR
//    Sculpts sharp V-tapered, armored 16-bit silhouettes via shaded polygons,
//    tapered limbs, 1px pixel-art outlines, and ordered dithering!
// ============================================================================

class PixelGridBuffer {
  public readonly w: number;
  public readonly h: number;
  private cells: (string | null)[];

  constructor(w = 64, h = 64) {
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

  public fillPoly(
    pts: ReadonlyArray<readonly [number, number]>,
    primary: string,
    secondary?: string,
    highlight?: string,
    dark?: string
  ): void {
    if (pts.length < 3) return;
    let minY = this.h - 1;
    let maxY = 0;
    let minX = this.w - 1;
    let maxX = 0;
    for (const [px, py] of pts) {
      if (py < minY) minY = Math.floor(py);
      if (py > maxY) maxY = Math.ceil(py);
      if (px < minX) minX = Math.floor(px);
      if (px > maxX) maxX = Math.ceil(px);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.h - 1, maxY);
    const spanY = Math.max(1, maxY - minY);
    const spanX = Math.max(1, maxX - minX);

    for (let y = minY; y <= maxY; y++) {
      const nodes: number[] = [];
      const sy = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi < sy && yj >= sy) || (yj < sy && yi >= sy)) {
          nodes.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const xStart = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const xEnd = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let x = xStart; x <= xEnd; x++) {
          const u = (x - minX) / spanX;
          const v = (y - minY) / spanY;
          const lightMetric = u * 0.42 + v * 0.58;
          let col = primary;
          if (highlight && (y === minY || lightMetric < 0.24)) {
            col = highlight;
          } else if (dark && lightMetric > 0.82) {
            col = dark;
          } else if (secondary && (lightMetric > 0.58 || (lightMetric > 0.42 && (x + y) % 2 === 0))) {
            col = secondary;
          }
          this.set(x, y, col);
        }
      }
    }
  }

  public mirrorPoly(
    cx: number,
    offsets: ReadonlyArray<readonly [number, number]>,
    primary: string,
    secondary?: string,
    highlight?: string,
    dark?: string
  ): void {
    const leftPts = offsets.map(([dx, y]) => [cx - dx, y] as const);
    const rightPts = offsets.map(([dx, y]) => [cx + dx, y] as const);
    this.fillPoly(leftPts, primary, secondary, highlight, dark);
    this.fillPoly(rightPts, primary, secondary, highlight, dark);
  }

  public fillSymProfile(
    cx: number,
    profile: ReadonlyArray<readonly [number, number]>,
    primary: string,
    secondary?: string,
    highlight?: string,
    dark?: string
  ): void {
    if (profile.length < 2) return;
    const pts: Array<readonly [number, number]> = [];
    for (let i = 0; i < profile.length; i++) {
      pts.push([cx - profile[i][0], profile[i][1]]);
    }
    for (let i = profile.length - 1; i >= 0; i--) {
      pts.push([cx + profile[i][0], profile[i][1]]);
    }
    this.fillPoly(pts, primary, secondary, highlight, dark);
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

    const half = Math.floor((thickness - 1) / 2);
    while (true) {
      for (let oy = -half; oy < thickness - half; oy++) {
        for (let ox = -half; ox < thickness - half; ox++) {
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

function drawFierceSlantEyes(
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
      buf.set(ex - side * 2, y - 1, '#FFFFFF');
      buf.set(ex - side, y, '#FFFFFF');
      buf.set(ex - side * 2, y + 1, '#FFFFFF');
      buf.set(ex, y, eyeCol);
    } else {
      // Sharp angled raptor/knight glare!
      buf.set(ex - side, y + 1, '#FFFFFF');
      buf.set(ex, y, '#FFFFFF');
      buf.set(ex + side, y, eyeCol);
      buf.set(ex + side * 2, y - 1, eyeCol);
      buf.set(ex, y - 1, OUTLINE);
      buf.set(ex - side, y, eyeCol);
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
  const hi = shadeHex(primary, 1.32);
  const dark = shadeHex(secondary, 0.62);
  const abyss = shadeHex(secondary, 0.38);
  const cx = 32;
  const base = new PixelGridBuffer(64, 64);
  const back = new PixelGridBuffer(64, 64);
  const body = new PixelGridBuffer(64, 64);
  const front = new PixelGridBuffer(64, 64);

  const isHurt = frame === 'hurt';
  const fNum = frame === 1 ? 1 : 0;
  const bob = frame === 1 ? -1 : isHurt ? 1 : 0;

  switch (archetype) {
    case 'wyvern': {
      // 1. Huge sweeping razor-scalloped Hellkite Wings + Wing-Thumb Claws!
      const up = frame === 1;
      const elbowY = up ? 12 : 20;
      const tipY = up ? 6 : 26;
      const midFinY = up ? 24 : 35;
      const innerFinY = up ? 31 : 38;

      back.mirrorPoly(
        cx,
        [
          [5, 24 + bob],
          [17, elbowY],
          [30, tipY],
          [26, midFinY],
          [18, midFinY - 3],
          [15, innerFinY],
          [6, 32 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      for (const side of [-1, 1]) {
        // Armored leading wing-spar + ivory wing-claw + finger ribs
        back.drawLine(cx + side * 5, 24 + bob, cx + side * 17, elbowY, primary, 2);
        back.drawLine(cx + side * 17, elbowY, cx + side * 30, tipY, hi, 2);
        back.drawLine(cx + side * 17, elbowY, cx + side * 19, elbowY - 5, '#FEF08A', 1);
        back.drawLine(cx + side * 17, elbowY, cx + side * 26, midFinY, primary, 1);
        back.drawLine(cx + side * 17, elbowY, cx + side * 15, innerFinY, primary, 1);
      }
      // S-curved whipping barbed dragon tail behind legs!
      const tailSwing = frame === 1 ? 3 : -2;
      back.fillPoly(
        [
          [cx - 3, 39 + bob],
          [cx + 3, 39 + bob],
          [cx + 11 + tailSwing, 47 + bob],
          [cx + 19 + tailSwing, 54],
          [cx + 14 + tailSwing, 56],
          [cx + 6 + tailSwing, 49 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      // Spade blade at tail tip
      back.fillPoly(
        [
          [cx + 16 + tailSwing, 52],
          [cx + 23 + tailSwing, 53],
          [cx + 19 + tailSwing, 59],
          [cx + 14 + tailSwing, 56],
        ],
        eyeColor,
        primary,
        '#FFFFFF'
      );
      back.applyOutline();

      // 2. Lean, V-tapered armored drake torso + clawed raptor legs (NO fat oval belly!)
      body.fillSymProfile(
        cx,
        [
          [4, 15 + bob],
          [7, 19 + bob],
          [5, 22 + bob],
          [10, 25 + bob], // broad armored shoulders
          [8, 31 + bob],
          [5, 37 + bob], // narrow reptilian waist!
          [3, 41 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Swept-back curved devil horns & cheek spikes
      body.mirrorPoly(
        cx,
        [
          [4, 15 + bob],
          [7, 15 + bob],
          [13, 6 + bob],
          [10, 5 + bob],
        ],
        '#FDE68A',
        '#D97706',
        '#FFFFFF'
      );
      body.mirrorPoly(
        cx,
        [
          [6, 19 + bob],
          [11, 17 + bob],
          [8, 22 + bob],
        ],
        hi,
        primary
      );
      // Muscular hind-thighs & sharp 3-talon dragon claws
      body.mirrorPoly(
        cx,
        [
          [4, 36 + bob],
          [10, 39 + bob],
          [12, 47 + bob],
          [8, 52 + bob],
          [5, 46 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      for (const side of [-1, 1]) {
        body.drawLine(cx + side * 8, 52 + bob, cx + side * 12, 55 + bob, '#FEF08A', 1);
        body.drawLine(cx + side * 8, 52 + bob, cx + side * 8, 56 + bob, '#FEF08A', 1);
      }
      body.applyOutline();

      // 3. Armored dark sternum, fierce dragon eyes & jagged fanged Hellkite jaws!
      front.fillSymProfile(
        cx,
        [
          [4, 25 + bob],
          [3, 31 + bob],
          [1, 36 + bob],
        ],
        dark,
        abyss
      );
      for (let py = 26; py <= 34; py += 3) {
        const hw = Math.max(1, Math.round(3 - (py - 26) * 0.22));
        front.fillRect(cx - hw, py + bob, hw * 2 + 1, 1, eyeColor);
      }
      drawFierceSlantEyes(front, cx, 18 + bob, 3, eyeColor, isHurt);
      // Dark open dragon maw with sharp white fangs & core ember!
      front.fillRect(cx - 3, 21 + bob, 7, 2, OUTLINE);
      front.mirrorSet(cx, 3, 21 + bob, '#FFFFFF');
      front.mirrorSet(cx, 1, 21 + bob, '#FFFFFF');
      front.set(cx, 22 + bob, eyeColor);
      break;
    }

    case 'golem': {
      // 1. Towering shoulder crystal spires + massive floating spiked rune-gauntlets!
      const fistY = 30 + (frame === 1 ? -3 : 2);
      back.mirrorPoly(
        cx,
        [
          [9, 17 + bob],
          [16, 7 + bob],
          [19, 14 + bob],
          [14, 21 + bob],
        ],
        eyeColor,
        primary,
        '#FFFFFF',
        secondary
      );
      // Floating war-fists with jagged knuckles
      back.mirrorPoly(
        cx,
        [
          [19, fistY - 6],
          [26, fistY - 4],
          [28, fistY + 4],
          [23, fistY + 10],
          [18, fistY + 6],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      for (const side of [-1, 1]) {
        back.fillRect(cx + side * 22 - 1, fistY - 1, 3, 3, eyeColor);
        back.set(cx + side * 22, fistY, '#FFFFFF');
      }
      back.applyOutline();

      // 2. Heroic V-Tapered Obsidian War-Titan Torso + Narrow Waist + Heavy Greaves!
      body.mirrorPoly(
        cx,
        [
          [8, 15 + bob],
          [20, 17 + bob],
          [22, 24 + bob],
          [13, 27 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      body.fillSymProfile(
        cx,
        [
          [6, 12 + bob], // helmet crown
          [8, 17 + bob],
          [14, 21 + bob], // broad chest
          [11, 29 + bob],
          [6, 36 + bob], // narrow armored waist!
          [8, 40 + bob], // waist tasset
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Planted angular stone greaves
      body.mirrorPoly(
        cx,
        [
          [4, 39 + bob],
          [10, 39 + bob],
          [13, 54],
          [6, 55],
          [4, 46 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      body.applyOutline();

      // 3. Blazing Diamond Rune Reactor & Recessed Knight-Titan Slit Eyes!
      front.fillSymProfile(
        cx,
        [
          [1, 23 + bob],
          [4, 27 + bob],
          [1, 32 + bob],
        ],
        eyeColor,
        primary,
        '#FFFFFF'
      );
      front.set(cx, 27 + bob, '#FFFFFF');
      // Dark recessed helm visor slot + fierce twin angled eye slits!
      front.fillRect(cx - 6, 16 + bob, 13, 3, OUTLINE);
      drawFierceSlantEyes(front, cx, 17 + bob, 3, eyeColor, isHurt);
      break;
    }

    case 'arachne': {
      // 1. 6 Long Razor-Sharp Arching Spider Legs + Faceted Diamond Stinger Abdomen!
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const step = (i + fNum) % 2 === 0 ? -2 : 2;
          const rootY = 25 + i * 4 + bob;
          const kneeX = cx + side * (17 + i * 3);
          const kneeY = 12 + i * 6 + step;
          const tipX = cx + side * (29 - i * 2);
          const tipY = 38 + i * 8 - step;
          back.drawLine(cx + side * 6, rootY, kneeX, kneeY, primary, 2);
          back.drawLine(kneeX, kneeY, tipX, tipY, secondary, 2);
          back.set(tipX, tipY + 1, hi);
        }
      }
      // Sharp diamond-faceted spiked abdomen behind thorax (NOT a fat round ball!)
      back.fillSymProfile(
        cx,
        [
          [1, 6 + bob],
          [7, 12 + bob],
          [10, 19 + bob],
          [5, 25 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      // Lateral abdomen spikes + glowing crimson/eye hourglass sigil
      back.mirrorPoly(
        cx,
        [
          [9, 16 + bob],
          [14, 13 + bob],
          [10, 20 + bob],
        ],
        primary,
        secondary,
        hi
      );
      back.applyOutline();

      // 2. Sleek Armored Cephalothorax + 2 Scythe-Like Raptorial Mantis Foreblades!
      body.fillSymProfile(
        cx,
        [
          [5, 21 + bob],
          [8, 26 + bob],
          [6, 33 + bob],
          [3, 37 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      const slashShift = frame === 1 ? -4 : 1;
      for (const side of [-1, 1]) {
        // Forearm + curved gleaming scythe blade!
        body.drawLine(cx + side * 6, 29 + bob, cx + side * 16, 26 + slashShift, secondary, 2);
        body.fillPoly(
          [
            [cx + side * 16, 25 + slashShift],
            [cx + side * 22, 34 + slashShift],
            [cx + side * 14, 44 + slashShift],
            [cx + side * 15, 33 + slashShift],
          ],
          '#F8FAFC',
          eyeColor,
          '#FFFFFF',
          primary
        );
      }
      body.applyOutline();

      // 3. Hourglass rune, curved venom mandibles & 6 predator eyes!
      front.mirrorSet(cx, 2, 13 + bob, eyeColor);
      front.mirrorSet(cx, 1, 14 + bob, eyeColor);
      front.set(cx, 15 + bob, '#FFFFFF');
      front.mirrorSet(cx, 1, 16 + bob, eyeColor);
      front.mirrorSet(cx, 2, 17 + bob, eyeColor);

      for (const side of [-1, 1]) {
        front.drawLine(cx + side * 3, 35 + bob, cx + side * 5, 41 + bob, '#FFFFFF', 2);
        front.set(cx + side * 4, 42 + bob, eyeColor);
      }
      drawFierceSlantEyes(front, cx, 28 + bob, 3, eyeColor, isHurt);
      front.mirrorSet(cx, 5, 26 + bob, eyeColor);
      front.mirrorSet(cx, 2, 25 + bob, '#FFFFFF');
      break;
    }

    case 'lich': {
      // 1. Sweeping Gothic High-Collared Mantle + Tattered Wisp-Tails (Gaunt & Regal!)
      const sway = frame === 1 ? 2 : -2;
      back.mirrorPoly(
        cx,
        [
          [5, 16 + bob],
          [18, 11 + bob], // sharp vampire/necromancer high shoulder spikes
          [15, 24 + bob],
          [6, 26 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      // Narrow waist flaring into razor-shredded spectral robe tails!
      back.fillPoly(
        [
          [cx - 5, 31 + bob],
          [cx + 5, 31 + bob],
          [cx + 15 + sway, 52],
          [cx + 9 + sway, 46],
          [cx + 4 + sway, 57],
          [cx + sway, 48],
          [cx - 5 + sway, 57],
          [cx - 10 + sway, 46],
          [cx - 16 + sway, 53],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      back.applyOutline();

      // 2. Horned Arch-Lich Skull + Exposed Bone Ribcage & Narrow Spine Waist!
      body.fillSymProfile(
        cx,
        [
          [5, 13 + bob],
          [7, 17 + bob],
          [5, 22 + bob],
          [3, 25 + bob],
        ],
        '#F1F5F9',
        '#94A3B8',
        '#FFFFFF',
        '#475569'
      );
      // Iron lich horns on skull
      body.mirrorPoly(
        cx,
        [
          [4, 14 + bob],
          [10, 6 + bob],
          [7, 15 + bob],
        ],
        primary,
        secondary,
        hi
      );
      // Gaunt armored ribcage tapering to a 4px spine waist!
      body.fillSymProfile(
        cx,
        [
          [9, 24 + bob],
          [7, 28 + bob],
          [4, 33 + bob],
          [6, 36 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Floating skeletal clawed hands at sides
      const handY = 27 + (frame === 1 ? -2 : 1);
      for (const side of [-1, 1]) {
        body.fillRect(cx + side * 19 - 2, handY, 4, 3, '#E2E8F0');
        body.drawLine(cx + side * 19 - 2, handY + 3, cx + side * 19 - 2, handY + 6, '#CBD5E1', 1);
        body.drawLine(cx + side * 19, handY + 3, cx + side * 19, handY + 7, '#CBD5E1', 1);
        body.drawLine(cx + side * 19 + 2, handY + 3, cx + side * 19 + 2, handY + 6, '#CBD5E1', 1);
      }
      body.applyOutline();

      // 3. Exposed bone ribs, blazing eye sockets & twin swirling soulfire flames!
      for (const ry of [26, 29, 32]) {
        front.mirrorSet(cx, 3, ry + bob, '#E2E8F0');
        front.mirrorSet(cx, 2, ry + bob, '#FFFFFF');
      }
      for (let tx = -2; tx <= 2; tx += 2) {
        front.set(cx + tx, 24 + bob, OUTLINE);
      }
      drawFierceSlantEyes(front, cx, 18 + bob, 3, eyeColor, isHurt);

      // Twin soulfire wisps above skeletal hands
      const flameY = handY - 6;
      for (const side of [-1, 1]) {
        const fx = cx + side * 19;
        front.fillSymProfile(
          fx,
          [
            [0, flameY - 5],
            [3, flameY - 1],
            [2, flameY + 2],
          ],
          eyeColor,
          primary,
          '#FFFFFF'
        );
      }
      front.applyOutline();
      break;
    }

    case 'kraken': {
      // 1. 6 Coiling S-Curved Barbed Abyssal Whip-Tentacles!
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const wave = (i + fNum) % 2 === 0 ? 4 : -3;
          const x0 = cx + side * (3 + i * 3);
          const x1 = cx + side * (9 + i * 6) + wave * side;
          const x2 = cx + side * (6 + i * 8) - wave * side;
          const y2 = 54 - i * 3;
          back.drawLine(x0, 31 + bob, x1, 42 + bob, primary, 3 - (i > 1 ? 1 : 0));
          back.drawLine(x1, 42 + bob, x2, y2, secondary, 2);
          back.drawLine(x2, y2, x2 + side * 3, y2 + 3, eyeColor, 1);
        }
      }
      back.applyOutline();

      // 2. Aggressive Spearhead Cephalopod Mantle + Lateral Scythe-Fins (Zero round blob!)
      body.mirrorPoly(
        cx,
        [
          [8, 15 + bob],
          [21, 19 + bob],
          [12, 24 + bob],
        ],
        secondary,
        dark,
        hi
      );
      body.fillSymProfile(
        cx,
        [
          [1, 6 + bob], // razor spearhead apex!
          [6, 12 + bob],
          [12, 19 + bob],
          [9, 26 + bob],
          [6, 31 + bob], // narrow armored collar!
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Jagged obsidian Leviathan beak at collar
      body.mirrorPoly(
        cx,
        [
          [2, 31 + bob],
          [6, 35 + bob],
          [1, 37 + bob],
        ],
        '#F8FAFC',
        '#94A3B8'
      );
      body.applyOutline();

      // 3. Bioluminescent dorsal runes & Giant Slit Eldritch Eye!
      front.drawLine(cx, 10 + bob, cx, 17 + bob, eyeColor, 1);
      front.fillSymProfile(
        cx,
        [
          [2, 21 + bob],
          [6, 24 + bob],
          [2, 27 + bob],
        ],
        eyeColor,
        primary,
        '#FFFFFF'
      );
      front.fillRect(cx - 1, 22 + bob, 2, 5, OUTLINE);
      front.set(cx - 2, 23 + bob, '#FFFFFF');
      break;
    }

    case 'frostgiant': {
      // 1. Towering Jagged Glacier Shoulder Shards + Frost-Gauntlet Fists!
      const fistY = 32 + (frame === 1 ? -2 : 2);
      back.mirrorPoly(
        cx,
        [
          [9, 19 + bob],
          [19, 6 + bob],
          [24, 15 + bob],
          [27, 12 + bob],
          [22, 24 + bob],
        ],
        '#BAE6FD',
        '#38BDF8',
        '#FFFFFF',
        '#0284C7'
      );
      back.mirrorPoly(
        cx,
        [
          [18, fistY - 4],
          [25, fistY - 2],
          [24, fistY + 7],
          [17, fistY + 5],
        ],
        primary,
        secondary,
        '#E0F2FE',
        dark
      );
      back.applyOutline();

      // 2. Winged/Horned Jotunn War-Helm + Heroic V-Tapered Chest + Icicle Beard!
      body.fillSymProfile(
        cx,
        [
          [6, 12 + bob],
          [14, 21 + bob], // broad warrior chest
          [10, 29 + bob],
          [6, 36 + bob], // narrow runic war-belt!
          [8, 40 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Sweeping horned Viking war-helm
      body.mirrorPoly(
        cx,
        [
          [5, 13 + bob],
          [13, 6 + bob],
          [11, 14 + bob],
        ],
        '#E2E8F0',
        '#94A3B8',
        '#FFFFFF'
      );
      // Sharp jagged icicle war-beard tapering to a point!
      body.fillSymProfile(
        cx,
        [
          [6, 21 + bob],
          [7, 25 + bob],
          [4, 30 + bob],
          [1, 35 + bob],
        ],
        '#E0F2FE',
        '#7DD3FC',
        '#FFFFFF'
      );
      // Armored Jotunn war-boots
      body.mirrorPoly(
        cx,
        [
          [4, 39 + bob],
          [10, 39 + bob],
          [12, 54],
          [6, 54],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      body.applyOutline();

      // 3. Glowing frost-belt buckle & fierce Jotunn eyes!
      front.fillRect(cx - 2, 35 + bob, 5, 3, eyeColor);
      front.set(cx, 36 + bob, '#FFFFFF');
      drawFierceSlantEyes(front, cx, 18 + bob, 3, eyeColor, isHurt);
      break;
    }

    case 'colossus': {
      // 1. Winged Dreadnought Back-Thrusters / Shoulder Cannons + Forearm Plasma Blades!
      const thrustShift = frame === 1 ? -2 : 1;
      back.mirrorPoly(
        cx,
        [
          [8, 17 + bob],
          [24, 9 + thrustShift],
          [28, 18 + thrustShift],
          [18, 26 + bob],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      // Twin forearm mecha-gauntlets with glowing plasma Katar blades!
      back.mirrorPoly(
        cx,
        [
          [18, 27 + bob],
          [24, 29 + bob],
          [23, 38 + bob],
          [17, 36 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      back.mirrorPoly(
        cx,
        [
          [20, 37 + bob],
          [24, 38 + bob],
          [22, 50 + bob],
        ],
        eyeColor,
        primary,
        '#FFFFFF'
      );
      back.applyOutline();

      // 2. Sleek Mecha-Knight V-Tapered Chassis + Narrow Hydraulic Waist + Armored Greaves!
      body.fillSymProfile(
        cx,
        [
          [5, 12 + bob], // mecha helm
          [7, 18 + bob],
          [14, 21 + bob], // angled chest armor
          [11, 28 + bob],
          [5, 34 + bob], // narrow hydraulic waist!
          [7, 38 + bob], // pelvic guard
        ],
        primary,
        secondary,
        hi,
        dark
      );
      // Gundam/Paladin V-Fin Crest on Helm!
      body.mirrorPoly(
        cx,
        [
          [1, 13 + bob],
          [11, 7 + bob],
          [8, 12 + bob],
        ],
        '#FDE047',
        '#CA8A04',
        '#FFFFFF'
      );
      // Angular mecha thigh & shin thrusters
      body.mirrorPoly(
        cx,
        [
          [4, 38 + bob],
          [10, 39 + bob],
          [13, 55],
          [7, 55],
          [5, 45 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      body.applyOutline();

      // 3. Dark Recessed Knight T-Visor & Hexagonal Chest Reactor Core!
      front.fillRect(cx - 5, 15 + bob, 11, 3, OUTLINE);
      front.fillRect(cx - 1, 17 + bob, 3, 4, OUTLINE);
      drawFierceSlantEyes(front, cx, 16 + bob, 3, eyeColor, isHurt);
      front.fillSymProfile(
        cx,
        [
          [3, 23 + bob],
          [5, 26 + bob],
          [2, 30 + bob],
        ],
        eyeColor,
        secondary,
        '#FFFFFF'
      );
      front.set(cx, 26 + bob, '#FFFFFF');
      break;
    }

    case 'seraph': {
      // 1. Six Sweeping Feathered Sword-Wings (Upper, Mid, Lower) + Golden Ophanim Halo!
      const flap = frame === 1 ? -3 : 2;
      // Upper great-wings
      back.mirrorPoly(
        cx,
        [
          [4, 21 + bob],
          [19, 6 + flap],
          [30, 8 + flap],
          [23, 17 + flap],
          [8, 24 + bob],
        ],
        primary,
        secondary,
        '#FFFFFF',
        dark
      );
      // Middle blade-wings
      back.mirrorPoly(
        cx,
        [
          [5, 26 + bob],
          [29, 23 - flap],
          [24, 31 - flap],
          [7, 30 + bob],
        ],
        secondary,
        dark,
        hi,
        abyss
      );
      // Lower lance-wings
      back.mirrorPoly(
        cx,
        [
          [4, 32 + bob],
          [22, 46 + flap],
          [15, 52 + flap],
          [4, 38 + bob],
        ],
        primary,
        secondary,
        hi,
        dark
      );
      back.applyOutline();

      // 2. Intersecting Golden Ophanim Ring + Slender Celestial Spear-Knight Core!
      for (let a = 0; a < 32; a++) {
        const ang = (a / 32) * Math.PI * 2;
        const rx = cx + Math.cos(ang) * 15;
        const ry = 27 + bob + Math.sin(ang) * 6;
        body.set(rx, ry, a % 2 === 0 ? '#FEF08A' : '#F59E0B');
      }
      body.fillSymProfile(
        cx,
        [
          [1, 9 + bob], // tall spire crown
          [5, 18 + bob],
          [7, 25 + bob],
          [4, 34 + bob], // slender waist
          [6, 40 + bob],
          [1, 51 + bob], // floating lance tail
        ],
        '#F8FAFC',
        primary,
        '#FFFFFF',
        secondary
      );
      body.applyOutline();

      // 3. Blazing Vertical Astral Eye!
      front.fillSymProfile(
        cx,
        [
          [1, 22 + bob],
          [4, 26 + bob],
          [1, 30 + bob],
        ],
        eyeColor,
        primary,
        '#FFFFFF'
      );
      front.fillRect(cx, 23 + bob, 1, 7, OUTLINE);
      break;
    }

    case 'mimic': {
      // 1. Spider-Claw Iron Chest Legs + Whipping Forked Demon Tongue!
      const snap = frame === 1 ? 3 : 0;
      for (const side of [-1, 1]) {
        back.drawLine(cx + side * 9, 43, cx + side * 18, 47 - snap, secondary, 2);
        back.drawLine(cx + side * 18, 47 - snap, cx + side * 21, 54, dark, 2);
        back.drawLine(cx + side * 5, 45, cx + side * 11, 55, secondary, 2);
      }
      back.applyOutline();

      // 2. Splayed Gothic Demon-Chest (Wide Horned Lid + Narrow Pinched Base + Cavernous Maw!)
      // Cavernous abyssal throat
      body.fillSymProfile(
        cx,
        [
          [14, 19 - snap],
          [16, 28],
          [11, 38],
        ],
        '#2A0610',
        '#140308'
      );
      // Thrown-back arched iron-bound upper lid with corner spikes!
      body.fillSymProfile(
        cx,
        [
          [11, 10 - snap],
          [17, 15 - snap],
          [19, 21 - snap],
          [14, 22 - snap],
        ],
        primary,
        secondary,
        '#FEF08A',
        dark
      );
      body.mirrorPoly(
        cx,
        [
          [16, 15 - snap],
          [23, 9 - snap],
          [19, 19 - snap],
        ],
        '#FDE047',
        '#B45309',
        '#FFFFFF'
      );
      // Tapered lower iron-bound jaw/chest (narrower at bottom — NOT a boxy rectangle!)
      body.fillSymProfile(
        cx,
        [
          [16, 33],
          [13, 41],
          [9, 46],
        ],
        secondary,
        dark,
        primary,
        abyss
      );
      body.applyOutline();

      // 3. Sharp Triangular Sawtooth Fangs, Iron Lockplate, Lashing Forked Tongue & Abyss Eyes!
      for (const dx of [-12, -7, -2, 3, 8, 13]) {
        // Upper triangular shark-fangs stabbing down
        front.fillPoly(
          [
            [cx + dx - 2, 21 - snap],
            [cx + dx + 2, 21 - snap],
            [cx + dx, 27 - snap],
          ],
          '#FFFFFF',
          '#CBD5E1'
        );
      }
      for (const dx of [-10, -5, 0, 5, 10]) {
        // Lower triangular shark-fangs stabbing up
        front.fillPoly(
          [
            [cx + dx - 2, 34],
            [cx + dx + 2, 34],
            [cx + dx, 28],
          ],
          '#F8FAFC',
          '#94A3B8'
        );
      }
      // Forged iron chest lockplate on lower jaw
      front.fillRect(cx - 3, 35, 7, 5, '#94A3B8', '#475569');
      front.set(cx, 37, OUTLINE);
      // Lashing forked crimson tongue
      const tSway = frame === 1 ? 4 : -3;
      front.drawLine(cx, 30, cx + tSway * 2, 38, '#FF3366', 2);
      front.drawLine(cx + tSway * 2, 38, cx + tSway * 3 + 4, 43, '#FF3366', 1);
      front.drawLine(cx + tSway * 2, 38, cx + tSway * 3 - 2, 44, '#FF3366', 1);

      drawFierceSlantEyes(front, cx, 16 - snap, 6, eyeColor, isHurt);
      break;
    }
  }

  base.mergeFrom(back);
  base.mergeFrom(body);
  base.mergeFrom(front);

  // Fierce Spiked Dark-Iron / Crimson Boss War-Crest & Shoulder Power Sparks (NO flat box hat!)
  if (isBoss) {
    const crown = new PixelGridBuffer(64, 64);
    const crestCol = isMajorBoss ? '#FF3366' : '#FACC15';
    const crestDark = isMajorBoss ? '#9F1239' : '#B45309';
    // Center spear-spire + swept twin war-horns
    crown.fillSymProfile(
      cx,
      [
        [0, 1],
        [2, 5],
        [1, 9],
      ],
      crestCol,
      crestDark,
      '#FFFFFF'
    );
    crown.mirrorPoly(
      cx,
      [
        [2, 7],
        [9, 2],
        [6, 9],
      ],
      crestCol,
      crestDark,
      '#FFFFFF'
    );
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
