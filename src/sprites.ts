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
  dirk: [
    '.OO.........................',
    'OWPOO.......................',
    'OHWPSO......................',
    '.OPMPSO.....................',
    '.OWPMPSO....................',
    '..OWPMPSO...................',
    '...OWPMPSO..................',
    '....OHPMPSO...O.............',
    '.....OHPMPSO.ODO............',
    '......OHPMPSOGDO............',
    '.......OHPMOGDO.............',
    '........OHOCKO..............',
    '.........OGKLKO.............',
    '........OWGOKKKO............',
    '.......OGGO.OKLKO...........',
    '.......OGO...OKKKO..........',
    '........OGOOOOOKLGO.........',
    '.........ODDDDGGWGDO........',
    '..........OOOOOOOGO.........',
    '.................O..........',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  knight: [
    '.OOO........................',
    'OWHSO.......................',
    'OWWPSO......................',
    'OWPMPSO.....................',
    '.OWPMPSO....................',
    '..OWPMPSO...................',
    '...OWPMPSO..................',
    '....OHPMPSO.................',
    '.....OHPMPSO................',
    '......OHPMPSO......O........',
    '.......OHPMPSO....ODO.......',
    '........OHPMPSO..ODDO.......',
    '.........OHPMPSOODGO........',
    '..........OHPMPSDGO.........',
    '...........OHPMGGO..........',
    '............OHGCKO..........',
    '............OGGKLKO.........',
    '...........OGWOOKKKO........',
    '..........OGGO..OKLKOO......',
    '.........OGWO....OKKGDO.....',
    '..........OO......OWGDO.....',
    '..................OGGDO.....',
    '...................OOO......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  rapier: [
    '.OO.........................',
    'OWSO........................',
    'OHWSO.......................',
    '.OHWSO......................',
    '..OHWSO.....................',
    '...OHWSO....................',
    '....OHHSO...................',
    '.....OPHSO..................',
    '......OPHSO.................',
    '.......OPHSO................',
    '........OPHSO..OOO..........',
    '.........OPHSOOGDGO.........',
    '..........OPHSDOOODO........',
    '...........OPHGO.ODO........',
    '...........OGWHGOODO........',
    '..........OWOOGCCDO.........',
    '..........OGO.OCGKO.........',
    '..........OWOOOGKKKO........',
    '...........OGGGOOKLKO.......',
    '............OOO..OKKKO......',
    '..................OKLGO.....',
    '...................OWCDO....',
    '....................OGO.....',
    '.....................O......',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  katana: [
    '.OO.........................',
    'OWPO........................',
    'OWWPO.......................',
    '.OWSPO......................',
    '..OWSPO.....................',
    '...OWSPO....................',
    '....OWSPO...................',
    '.....OWSPO..................',
    '......OWSPO.................',
    '.......OHSPO................',
    '........OHSPO...............',
    '.........OHSPO..............',
    '..........OHSPOOO...........',
    '...........OHSPGDO..........',
    '............OHGNNDO.........',
    '............OWNNKO..........',
    '............OGNKSKO.........',
    '.............OGOLKKO........',
    '..............O.OKSKO.......',
    '.................OLKKO......',
    '..................OKSKO.....',
    '...................OLKKO....',
    '....................OKSDO...',
    '.....................OGGO...',
    '......................OO....',
    '............................',
    '............................',
    '............................',
  ],
  crystal: [
    '.OO.........................',
    'OWCOOO......................',
    'OHWCSSO.....................',
    '.OHCCCO.....................',
    '.OWHCCO.....................',
    '.OWCHCCOOO..................',
    '..OOOHCCCSO.................',
    '.....OHCCSO.................',
    '.....OCHCCOOO...............',
    '.....OWWHCCSSO..............',
    '......OOOHCCCO.....O........',
    '........OWHCCSO...ODO.......',
    '........OWCHOCSO.OGO........',
    '.........OOWHOCOOGO.........',
    '...........OWHCCGO..........',
    '............OOCWKO..........',
    '.............OCKCKO.........',
    '............OWOOKKKO........',
    '...........OCO..OKCKO.......',
    '..........OWO....OKKGO......',
    '...........O......OCWGO.....',
    '...................OCCO.....',
    '....................OO......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  falchion: [
    '.OOOO.......................',
    'OCSSSO......................',
    'OWCMPSO.....................',
    'OWPWMPSO....................',
    'OWHPCMPSO...................',
    '.OWHPCMPSO..................',
    '..OWHPWMPO..................',
    '...OWHPCMSO.................',
    '....OWHPCMO.................',
    '.....OOWPWSO................',
    '.......OOWCSO..OO...........',
    '.........OWCSOOGDO..........',
    '..........OWWSOOGDO.........',
    '...........OWCSOGDO.........',
    '...........OOWCGOO..........',
    '..........OWOOGWKO..........',
    '..........ODWWOKLKO.........',
    '...........OGGOOKKKO........',
    '............OO..OKLKO.......',
    '.................OKKDO......',
    '..................OGWDO.....',
    '...................OGO......',
    '....................O.......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  greatsword: [
    '.OOOO.......................',
    'OHHNSO......................',
    'OWWNNSO.....................',
    'ONNPNSSO....................',
    'OWNNWPNSO...................',
    '.OWPWPNNSO..................',
    '..OWNNWPSSO.................',
    '...OWNWPNNSO................',
    '....OHPNWNNSO...............',
    '.....OHNNPNNSO..O...........',
    '......OHNNWNSSOOPOO.........',
    '.......OHNNPPNSOOPDO........',
    '........OHPWWNNSODDO........',
    '.........OHNNPNNGDO.........',
    '..........OHNNWPDO..........',
    '..........OOHNPWKO..........',
    '.........OWOOGGKLKO.........',
    '..........OWGDOOKKKO........',
    '..........OGDO..OKLKO.......',
    '...........OO....OKKKO......',
    '..................OKLDO.....',
    '...................OGPDO....',
    '....................OGO.....',
    '.....................O......',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  scimitar: [
    '.OO.........................',
    'OHSOO.......................',
    'OWHSSO......................',
    '.OWHSSO.....................',
    '.OWPHSSOO...................',
    '..OWPHSPSOO.................',
    '...OWPHSPPSO................',
    '....OHPPSOO.................',
    '....OWHPPSO.................',
    '.....OHOWPSO................',
    '.....OWOOWPSO.....OO........',
    '......O..OWPSO...OGCO.......',
    '..........OWPSO.ODODO.......',
    '...........OWPSOGO.O........',
    '............OWPGDO..........',
    '.............OGCKO..........',
    '............OGGKLKO.........',
    '...........OGOOOKKKO........',
    '..........OCO...OKLKO.......',
    '..........OWGO...OKKDO......',
    '...........OO.....OGCDO.....',
    '...................OGO......',
    '....................O.......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  sunblade: [
    '.OO.........................',
    'OWHOO.......................',
    'OWWHSOO.....................',
    '.OWWHPSO....................',
    '.OHWWHSO....................',
    '..OWWWHOOO..................',
    '..OSHWWHSSO.................',
    '...OOOWWHPO.................',
    '.....OHWWHOO................',
    '.....OSWWWHSOO..............',
    '......OOOWWHPSO..O..........',
    '........OHWWHGO.ODO.........',
    '.........OWWWHGOGDO.........',
    '.........OSWWWGGDO..........',
    '..........OOGWWCDO..........',
    '............OWCWKO..........',
    '...........OWGGKLKO.........',
    '..........OGGOOOKKKO........',
    '...........OO...OKLKO.......',
    '.................OKKGO......',
    '..................OWWDO.....',
    '...................OGO......',
    '....................O.......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  voidreaver: [
    '...OO.......................',
    '..OSPO......................',
    '.O.OSPO.....................',
    'OPO.OSPO....................',
    'OWPO.OSPO...................',
    '.OWPO.OSPO..................',
    '..OWPO.OSPO.................',
    '...OWPO.OSPO................',
    '....OWPO.OSPO...............',
    '.....OWPO.OSPO..............',
    '......OWPO.OSPO..O..........',
    '.......OWPO.OSPOOCO.........',
    '........OWPO.OSPGDO.........',
    '.........OWPO.ODSO..........',
    '..........OWPOOGSO..........',
    '...........OWGGWCDO.........',
    '...........OCSSCWKO.........',
    '..........OWGOOGKKKO........',
    '...........OO..OOKLKO.......',
    '.................OKKKO......',
    '..................OKLSO.....',
    '...................OCWSO....',
    '....................OCO.....',
    '.....................O......',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  dragonbone: [
    '.OO.........................',
    'OWSOO.......................',
    'OWMSPOO.....................',
    '.OSMSPPO....................',
    '.OHSMSPO....................',
    '..OHSMSPOO..................',
    '..OWHSMSPPO.................',
    '...OOHSMSPO.................',
    '.....OHSMSPOO...............',
    '.....OWHSMSPPO..............',
    '......OOHSMSPO.O............',
    '........OHSMSPOPOO..........',
    '........OWHSMSPOPDO.........',
    '.........OOHSMSPPDO.........',
    '...........OHSMSDO..........',
    '..........OWOHSWKO..........',
    '...........OWWGKLKO.........',
    '...........OGGOOKKKO........',
    '............OO..OKLKO.......',
    '.................OKKDO......',
    '..................OGWDO.....',
    '...................OSO......',
    '....................O.......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  excalibur: [
    '.OOO........................',
    'OWPSO.......................',
    'OHWPSO......................',
    'OWHCPSO.....................',
    '.OWHCPSO....................',
    '..OWHCPSOO..................',
    '...OWHCPSGO.................',
    '....OWHCPSGO................',
    '.....OWHCPSO................',
    '.....OWWHCPSOOO.............',
    '......OWWHCPSGDO............',
    '.......OOWHOPSGDO...........',
    '.........OWHOPSGDO..........',
    '.........OWWHCPGGO..........',
    '.........OGWWHCGDO..........',
    '..........OGWWGWKO..........',
    '...........OGGGKLKO.........',
    '............OOOOKKKO........',
    '................OKLKO.......',
    '.................OKKGO......',
    '..................OWWGO.....',
    '...................OCWO.....',
    '....................OO......',
    '............................',
    '............................',
    '............................',
    '............................',
    '............................',
  ],
  zenith: [
    'bbbbb.......................',
    'bWppqz......................',
    'bWpuqqz.....................',
    'bpuqvqpz....................',
    'buuvvvmqz...................',
    '.buuvqqpmz..................',
    '..bWpuWpqqz.................',
    '...buWpqvqpzzz..............',
    '....bpuvvvmqumz.............',
    '.....buuvqqpmumz............',
    '......bWpuWpqqum............',
    '.......buWpqvqpmz...........',
    '.......bmpuvvvmqz...zzz.....',
    '.......bmmuuvqqpmz.zzctz....',
    '........bmmWpuWpqqtcytz.....',
    '.........bmmuWpqpyyctz......',
    '...........bbpuWWrctz.......',
    '.............buyrrrtz.......',
    '..............tWyrctz.......',
    '.............tyytctuvz......',
    '............ztytzzzqqvz.....',
    '............tycz...zquvzzz..',
    '............tcz.....zqqvtcz.',
    '.............z.......zqtctz.',
    '.....................tcyytz.',
    '.....................zyyctz.',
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
  const out = makePixelCanvas(36, 36);
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, 4, 4);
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

    case 'roaring_titan': {
      // Deltarune Titan Bestiary Bust (48x48): broad humanoid shoulders, muscular neck,
      // sculpted humanoid head & jaw, temple head-wings, and blazing 4-pointed SAVE-Star face!
      const wingLift = frame === 1 ? -1 : 0;

      // Subtle monochrome back-wings framing behind shoulders
      for (const side of [-1, 1]) {
        back.drawLine(cx + side * 10, 24, cx + side * 21, 11 + wingLift, '#94A3B8', 2);
        back.drawLine(cx + side * 11, 25, cx + side * 20, 13 + wingLift, '#05050A', 2);
        back.drawLine(cx + side * 14, 31, cx + side * 23, 23 - wingLift, '#64748B', 2);
      }
      back.applyOutline();

      // Broad humanoid shoulders, traps, neck & upper chest poking up from bottom of frame
      for (let y = 24; y <= 47; y++) {
        let hw: number;
        if (y < 29) {
          hw = 4; // Neck
        } else if (y < 35) {
          hw = Math.round(4 + ((y - 29) / 6) * 14); // Trapezius slope
        } else {
          hw = Math.min(21, Math.round(18 + Math.sin(((y - 35) / 12) * Math.PI * 0.7) * 3)); // Deltoids
        }
        body.fillRect(cx - hw, y + bob, hw * 2 + 1, 1, '#040408');
        body.set(cx - hw, y + bob, y < 38 ? '#FFFFFF' : '#CBD5E1');
        body.set(cx + hw, y + bob, y < 38 ? '#FFFFFF' : '#CBD5E1');
      }

      // Sculpted humanoid head & jaw (y = 8..24)
      for (let y = 8; y <= 24; y++) {
        const hw =
          y < 13
            ? Math.max(2, Math.round(Math.sqrt(1 - Math.pow((13 - y) / 5, 2)) * 6))
            : y < 19
              ? 6
              : Math.max(2, Math.round(6 - ((y - 19) / 5) * 4));
        body.fillRect(cx - hw, y + bob, hw * 2 + 1, 1, '#040408');
        body.set(cx - hw, y + bob, '#FFFFFF');
        body.set(cx + hw, y + bob, '#FFFFFF');
      }
      // Winged head-crests at temples
      for (const side of [-1, 1]) {
        body.drawLine(cx + side * 6, 13 + bob, cx + side * 13, 6 + bob + wingLift, '#FFFFFF', 2);
        body.drawLine(cx + side * 6, 16 + bob, cx + side * 12, 12 + bob + wingLift, '#CBD5E1', 1);
        // Watching white shoulder eye
        body.fillRect(cx + side * 12 - 1, 37 + bob, 3, 1, '#FFFFFF');
      }
      body.applyOutline();

      // Blazing 4-Pointed SAVE-Star face shield
      const sy = 16 + bob;
      front.fillRect(cx - 2, sy - 2, 5, 5, '#94A3B8');
      front.fillRect(cx, sy - 7, 1, 15, '#FFFFFF');
      front.fillRect(cx - 7, sy, 15, 1, '#FFFFFF');
      front.fillRect(cx - 1, sy - 3, 3, 7, '#FFFFFF');
      front.fillRect(cx - 3, sy - 1, 7, 3, '#FFFFFF');
      if (isHurt) {
        front.fillRect(cx - 1, sy - 1, 3, 3, '#040408');
        front.set(cx, sy, '#38BDF8');
      }
      break;
    }

    case 'roaring_knight': {
      // Deltarune Chapter 3 Roaring Knight 48x48 fallback: antlered black knight + drawn Black Knife!
      body.drawLine(cx - 1, 12 + bob, cx + 6, 4 + bob, '#030307', 2);
      body.drawLine(cx + 3, 13 + bob, cx + 10, 6 + bob, '#030307', 2);
      body.fillEllipse(cx + 1, 15 + bob, 4, 4, '#030307');
      body.fillRect(cx - 4, 19 + bob, 10, 10, '#030307');
      body.drawLine(cx + 4, 20 + bob, cx + 14, 15 + bob, '#030307', 2);
      body.drawLine(cx - 21, 25 + bob, cx + 10, 27 + bob, '#030307', 3);
      body.drawLine(cx - 1, 29 + bob, cx - 5, 36 + bob, '#030307', 2);
      body.drawLine(cx + 2, 29 + bob, cx + 2, 43 + bob, '#030307', 2);
      body.applyOutline('#FFFFFF');
      front.fillRect(cx - 3, 15 + bob, 3, 1, '#FFFFFF');
      break;
    }
  }

  base.mergeFrom(back);
  base.mergeFrom(body);
  base.mergeFrom(front);

  // Pixel Boss Crown Topper (skip on the stark monochrome Deltarune Titan & Roaring Knight)!
  if (isBoss && archetype !== 'roaring_titan' && archetype !== 'roaring_knight') {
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

// ============================================================================
// COLOSSAL HORIZON TITAN UPPER-BODY BUST (216x144 NATIVE PIXEL-CANVAS SPRITE)
// Giant humanoid head, neck, collarbones & broad deltoid shoulders poking out
// from behind the background horizon!
// ============================================================================

function buildTitanColossusBust(frame: 0 | 1 | 'hurt'): HTMLCanvasElement {
  const W = 216;
  const H = 144;
  const cx = Math.floor(W / 2); // 108
  const isHurt = frame === 'hurt';
  const breath = frame === 1 ? -1 : 0;
  const wingLift = frame === 1 ? -2 : 0;

  const base = new PixelGridBuffer(W, H);
  const back = new PixelGridBuffer(W, H);
  const body = new PixelGridBuffer(W, H);
  const front = new PixelGridBuffer(W, H);

  // 1. Subtle low-slung monochrome Titan wings tucked behind the massive humanoid shoulders
  for (const side of [-1, 1]) {
    // Upper outer halo-wing arch behind traps/deltoids
    back.drawLine(cx + side * 34, 78 + breath, cx + side * 96, 46 + wingLift, '#CBD5E1', 3);
    back.drawLine(cx + side * 36, 81 + breath, cx + side * 94, 50 + wingLift, '#05050A', 4);
    for (let f = 0; f < 5; f++) {
      const fx0 = cx + side * (50 + f * 10);
      const fy0 = 68 - f * 4 + wingLift;
      back.drawLine(fx0, fy0, fx0 + side * 4, fy0 + 22, f % 2 === 0 ? '#94A3B8' : '#475569', 2);
      back.drawLine(fx0 + side * 2, fy0 + 2, fx0 + side * 5, fy0 + 22, '#05050A', 2);
    }
    // Lower sweeping wing-mantle behind outer deltoids
    back.drawLine(cx + side * 66, 98 + breath, cx + side * 103, 82 - wingLift, '#94A3B8', 2);
    back.drawLine(cx + side * 68, 101 + breath, cx + side * 101, 86 - wingLift, '#05050A', 3);
  }
  back.applyOutline('#020205');

  // 2. Sculpted Muscular Humanoid Neck, Trapezius, Collarbone & Massive Broad Shoulders (y = 58..143)
  for (let y = 58; y < H; y++) {
    const yy = y + breath;
    if (yy < 56 || yy >= H) continue;
    let hw: number;
    if (y < 73) {
      // Muscular humanoid neck widening slightly into trapezius root
      const u = (y - 58) / 15;
      hw = Math.round(13 + u * 4);
    } else if (y < 89) {
      // Anatomical humanoid trapezius slope sweeping out to shoulder acromion!
      const u = (y - 73) / 16;
      hw = Math.round(17 + Math.pow(u, 0.82) * 51); // 17 -> 68
    } else if (y < 114) {
      // Broad rounded humanoid deltoid shoulder caps!
      const u = (y - 89) / 25;
      hw = Math.round(68 + Math.sin(u * Math.PI * 0.72) * 18); // swells to 86px half-width (172px = 516 CSS px!)
    } else {
      // Upper arm / deltoid base & broad torso sinking behind the horizon
      const u = (y - 114) / 30;
      hw = Math.round(83 + u * 3);
    }

    body.fillRect(cx - hw, yy, hw * 2 + 1, 1, '#040408');

    // Subtle dark obsidian anatomical shading on deltoid caps
    if (y >= 90 && y <= 116) {
      const deltSpan = Math.max(4, Math.round(14 * Math.sin(((y - 90) / 26) * Math.PI)));
      body.fillRect(cx - hw + 3, yy, deltSpan, 1, '#080B16');
      body.fillRect(cx + hw - 2 - deltSpan, yy, deltSpan, 1, '#080B16');
    }

    // Stark white & silver chiaroscuro silhouette rim along neck, traps & broad shoulders!
    const rimOuter = y < 116 ? '#FFFFFF' : '#CBD5E1';
    const rimInner = y < 116 ? '#CBD5E1' : '#64748B';
    body.set(cx - hw, yy, rimOuter);
    body.set(cx - hw + 1, yy, y < 104 ? '#FFFFFF' : rimInner);
    if (y >= 74 && y <= 96) {
      body.set(cx - hw + 2, yy, '#94A3B8');
      body.set(cx + hw - 2, yy, '#94A3B8');
    }
    body.set(cx + hw, yy, rimOuter);
    body.set(cx + hw - 1, yy, y < 104 ? '#FFFFFF' : rimInner);

    // Distinct humanoid deltopectoral / armpit separation groove where upper arms meet chest!
    if (y >= 112) {
      const armSeam = 54 + Math.floor((y - 112) * 0.15);
      for (const side of [-1, 1]) {
        body.set(cx + side * armSeam, yy, '#475569');
        body.set(cx + side * (armSeam + 1), yy, '#020204');
        body.set(cx + side * (armSeam + 2), yy, '#020204');
        if (y < 128) {
          body.set(cx + side * (armSeam - 1), yy, '#94A3B8');
        }
      }
    }
  }

  // Sculpted humanoid clavicles (collarbones), sternal notch & neck tendons!
  for (const side of [-1, 1]) {
    // Sternocleidomastoid neck tendon lines
    body.drawLine(cx + side * 12, 63 + breath, cx + side * 5, 86 + breath, '#64748B', 1);
    // Sweeping humanoid collarbone ridge from throat hollow out to shoulder cap
    body.drawLine(cx + side * 5, 88 + breath, cx + side * 28, 85 + breath, '#CBD5E1', 2);
    body.drawLine(cx + side * 28, 85 + breath, cx + side * 54, 88 + breath, '#94A3B8', 1);
    // Sternal chest centerline hint
    body.drawLine(cx + side * 2, 93 + breath, cx + side * 2, 126 + breath, '#1E293B', 1);
  }

  // Watching white Deltarune Titan eyes embedded across both massive shoulders!
  for (const side of [-1, 1]) {
    const e1x = cx + side * 44;
    const e1y = 103 + breath;
    body.fillRect(e1x - 4, e1y, 9, 1, '#CBD5E1');
    body.fillRect(e1x - 3, e1y - 1, 7, 3, '#FFFFFF');
    body.fillRect(e1x - 1, e1y - 1, 2, 3, '#040408');

    const e2x = cx + side * 68;
    const e2y = 110 + breath;
    if (frame === 1 && !isHurt) {
      // Outer shoulder-eye blinks ominously on alternate breath frame
      body.fillRect(e2x - 3, e2y, 7, 1, '#94A3B8');
    } else {
      body.fillRect(e2x - 3, e2y, 7, 1, '#CBD5E1');
      body.fillRect(e2x - 2, e2y - 1, 5, 3, '#FFFFFF');
      body.set(e2x, e2y, '#040408');
    }
  }

  // 3. Sculpted Proportional Humanoid Head, Cranium, Cheekbones & Jawline (y = 14..67)
  for (let y = 14; y <= 67; y++) {
    const yy = y + breath;
    let hw: number;
    if (y < 31) {
      // Rounded human cranium dome
      const u = (31 - y) / 17;
      hw = Math.max(4, Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 21));
    } else if (y < 46) {
      // Temples & cheekbones
      hw = 21;
    } else if (y < 61) {
      // Tapered angular humanoid jaw
      const u = (y - 46) / 15;
      hw = Math.round(21 - u * 12); // 21 -> 9
    } else {
      // Sculpted human chin
      const u = (y - 61) / 6;
      hw = Math.max(3, Math.round(9 * (1 - u * 0.72)));
    }

    body.fillRect(cx - hw, yy, hw * 2 + 1, 1, '#040408');
    // Stark 2px white rim-light framing the entire humanoid skull & jawline!
    const jawCol = y > 54 ? '#CBD5E1' : '#FFFFFF';
    body.set(cx - hw, yy, jawCol);
    body.set(cx + hw, yy, jawCol);
    if (y <= 56) {
      body.set(cx - hw + 1, yy, y < 22 ? '#FFFFFF' : '#94A3B8');
      body.set(cx + hw - 1, yy, y < 22 ? '#FFFFFF' : '#94A3B8');
    }
  }
  // Top cranium & chin highlight seal
  body.fillRect(cx - 6, 14 + breath, 13, 2, '#FFFFFF');
  body.fillRect(cx - 4, 66 + breath, 9, 2, '#CBD5E1');

  // Winged Temple Head-Crests framing the humanoid head (like Deltarune Chapter 4 Titan!)
  for (const side of [-1, 1]) {
    body.drawLine(cx + side * 20, 30 + breath, cx + side * 44, 12 + breath + wingLift, '#FFFFFF', 2);
    body.drawLine(cx + side * 21, 33 + breath, cx + side * 42, 16 + breath + wingLift, '#040408', 2);
    body.drawLine(cx + side * 21, 36 + breath, cx + side * 46, 24 + breath + wingLift, '#CBD5E1', 2);
    body.drawLine(cx + side * 21, 39 + breath, cx + side * 43, 28 + breath + wingLift, '#040408', 2);
    body.drawLine(cx + side * 20, 42 + breath, cx + side * 39, 36 + breath + wingLift, '#94A3B8', 2);
  }

  body.applyOutline('#020205');

  // 4. Iconic Blazing 4-Pointed White SAVE-Star Face Shield centered on the humanoid face!
  const sy = 41 + breath;
  // Subtle silver-cyan outer glow cross
  for (let r = -9; r <= 9; r++) {
    for (let c = -9; c <= 9; c++) {
      const manhattan = Math.abs(r) + Math.abs(c);
      if (manhattan <= 10 && manhattan >= 8) {
        front.set(cx + c, sy + r, '#94A3B8');
      } else if (manhattan < 8) {
        front.set(cx + c, sy + r, '#FFFFFF');
      }
    }
  }
  // Long razor-sharp vertical & horizontal 4-pointed star spikes
  front.fillRect(cx - 1, sy - 21, 3, 43, '#FFFFFF');
  front.fillRect(cx, sy - 27, 1, 55, '#FFFFFF');
  front.fillRect(cx - 21, sy - 1, 43, 3, '#FFFFFF');
  front.fillRect(cx - 27, sy, 55, 1, '#FFFFFF');
  // Tapered star-beam shoulders
  front.fillRect(cx - 2, sy - 13, 5, 27, '#FFFFFF');
  front.fillRect(cx - 13, sy - 2, 27, 5, '#FFFFFF');

  if (isHurt) {
    // When slashed, the Star-shield splits open in the center to expose a piercing Dark-World eye!
    front.fillRect(cx - 4, sy - 2, 9, 5, '#040408');
    front.fillRect(cx - 1, sy - 2, 3, 5, '#38BDF8');
    front.set(cx, sy, '#FFFFFF');
  }

  base.mergeFrom(back);
  base.mergeFrom(body);
  base.mergeFrom(front);
  return base.toCanvas();
}

let titanColossusCache: {
  frames: [HTMLCanvasElement, HTMLCanvasElement];
  hurt: HTMLCanvasElement;
  flash: [HTMLCanvasElement, HTMLCanvasElement];
} | null = null;

export function getTitanColossusSprites(): {
  frames: [HTMLCanvasElement, HTMLCanvasElement];
  hurt: HTMLCanvasElement;
  flash: [HTMLCanvasElement, HTMLCanvasElement];
} {
  if (titanColossusCache) return titanColossusCache;
  const f0 = buildTitanColossusBust(0);
  const f1 = buildTitanColossusBust(1);
  const hurt = buildTitanColossusBust('hurt');
  titanColossusCache = {
    frames: [f0, f1],
    hurt,
    flash: [makeFlashSprite(f0), makeFlashSprite(f1)],
  };
  return titanColossusCache;
}

// ============================================================================
// AUTHENTIC ANIMATED Titan_Battle_Idle.webp LOADER (7 FRAMES @ 160ms/FRAME)
// ============================================================================

const TITAN_WEBP_W = 296; // Exact 1x pixel grid of 592x396 Titan_Battle_Idle.webp!
const TITAN_WEBP_H = 198;

let titanWebpInitStarted = false;
let titanWebpFrames: HTMLCanvasElement[] = [];
let titanWebpFlashFrames: HTMLCanvasElement[] = [];
let titanWebpFrameDurationsSec: number[] = [];
let titanWebpTotalDurationSec = 0;

let titanFallbackImg: HTMLImageElement | null = null;
let titanFallbackReady = false;
let titanFallbackCanvas: HTMLCanvasElement | null = null;
let titanFallbackFlashCanvas: HTMLCanvasElement | null = null;

export function getTitanIdleWebpUrl(): string {
  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  return `${baseUrl}Titan_Battle_Idle.webp`;
}

function ensureTitanIdleWebpLoaded(): void {
  if (titanWebpInitStarted || typeof window === 'undefined') return;
  titanWebpInitStarted = true;

  const url = getTitanIdleWebpUrl();
  const ImgDecoder = (
    window as unknown as {
      ImageDecoder?: new (init: { data: BufferSource; type: string }) => {
        tracks: { ready: Promise<void>; selectedTrack?: { frameCount: number } };
        decode: (opts: { frameIndex: number }) => Promise<{
          image: CanvasImageSource & { duration?: number; close: () => void };
        }>;
        close?: () => void;
      };
    }
  ).ImageDecoder;

  if (ImgDecoder) {
    void (async () => {
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const decoder = new ImgDecoder({ data: buf, type: 'image/webp' });
        await decoder.tracks.ready;
        const count = Math.max(1, decoder.tracks.selectedTrack?.frameCount ?? 7);

        const decodedFrames: HTMLCanvasElement[] = [];
        const decodedFlashes: HTMLCanvasElement[] = [];
        const durations: number[] = [];
        let totalSec = 0;

        for (let i = 0; i < count; i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          const c = makePixelCanvas(TITAN_WEBP_W, TITAN_WEBP_H);
          const ctx = c.getContext('2d')!;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(image, 0, 0, TITAN_WEBP_W, TITAN_WEBP_H);
          const durSec = image.duration && image.duration > 0 ? image.duration / 1_000_000 : 0.16;
          image.close();

          decodedFrames.push(c);
          decodedFlashes.push(makeFlashSprite(c, '#FFFFFF'));
          durations.push(durSec);
          totalSec += durSec;
        }
        decoder.close?.();

        if (decodedFrames.length > 0) {
          titanWebpFrames = decodedFrames;
          titanWebpFlashFrames = decodedFlashes;
          titanWebpFrameDurationsSec = durations;
          titanWebpTotalDurationSec = totalSec > 0 ? totalSec : decodedFrames.length * 0.16;
          return;
        }
      } catch {
        // Fall back to live HTMLImageElement animated WebP below if ImageDecoder fails
      }
      setupFallbackDomWebp(url);
    })();
  } else {
    setupFallbackDomWebp(url);
  }
}

function setupFallbackDomWebp(url: string): void {
  if (titanFallbackImg || typeof document === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.style.position = 'fixed';
  img.style.left = '-16px';
  img.style.top = '-16px';
  img.style.width = '1px';
  img.style.height = '1px';
  img.style.opacity = '0.001';
  img.style.pointerEvents = 'none';
  img.onload = () => {
    titanFallbackReady = true;
  };
  img.src = url;
  document.body?.appendChild(img);
  titanFallbackImg = img;
}

if (typeof window !== 'undefined') {
  ensureTitanIdleWebpLoaded();
}

export function getTitanBattleIdleSprite(
  clockSec: number,
  isFlashing: boolean,
  isFrozen = false
): HTMLCanvasElement {
  ensureTitanIdleWebpLoaded();

  if (titanWebpFrames.length > 0) {
    let idx = 0;
    if (!isFrozen && titanWebpTotalDurationSec > 0) {
      const t = ((clockSec % titanWebpTotalDurationSec) + titanWebpTotalDurationSec) % titanWebpTotalDurationSec;
      let acc = 0;
      for (let i = 0; i < titanWebpFrameDurationsSec.length; i++) {
        acc += titanWebpFrameDurationsSec[i];
        if (t < acc) {
          idx = i;
          break;
        }
      }
    }
    return isFlashing ? titanWebpFlashFrames[idx] : titanWebpFrames[idx];
  }

  if (titanFallbackReady && titanFallbackImg) {
    if (!titanFallbackCanvas) {
      titanFallbackCanvas = makePixelCanvas(TITAN_WEBP_W, TITAN_WEBP_H);
    }
    const cctx = titanFallbackCanvas.getContext('2d')!;
    cctx.imageSmoothingEnabled = false;
    cctx.clearRect(0, 0, TITAN_WEBP_W, TITAN_WEBP_H);
    cctx.drawImage(titanFallbackImg, 0, 0, TITAN_WEBP_W, TITAN_WEBP_H);

    if (!isFlashing) return titanFallbackCanvas;

    if (!titanFallbackFlashCanvas) {
      titanFallbackFlashCanvas = makePixelCanvas(TITAN_WEBP_W, TITAN_WEBP_H);
    }
    const fctx = titanFallbackFlashCanvas.getContext('2d')!;
    fctx.imageSmoothingEnabled = false;
    fctx.clearRect(0, 0, TITAN_WEBP_W, TITAN_WEBP_H);
    fctx.drawImage(titanFallbackCanvas, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#FFFFFF';
    fctx.fillRect(0, 0, TITAN_WEBP_W, TITAN_WEBP_H);
    fctx.globalCompositeOperation = 'source-over';
    return titanFallbackFlashCanvas;
  }

  // Synchronous fallback before async WebP decode completes
  const fallback = getTitanColossusSprites();
  return isFlashing ? fallback.flash[0] : fallback.frames[0];
}

// ============================================================================
// DELTARUNE CHAPTER 3 ROARING KNIGHT (Knight_Battle_Idle.webp + DARK CLONES)
// ============================================================================

const KNIGHT_WEBP_SIZE = 300;
let knightWebpStarted = false;
let knightSpritesCache: {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  darkClone: HTMLCanvasElement;
  darkCloneDeep: HTMLCanvasElement;
} | null = null;
let knightFallbackCache: {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  darkClone: HTMLCanvasElement;
  darkCloneDeep: HTMLCanvasElement;
} | null = null;

export function getKnightIdleWebpUrl(): string {
  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  return `${baseUrl}Knight_Battle_Idle.webp`;
}

function buildRecoloredKnightCanvas(
  cleanNormal: HTMLCanvasElement,
  bodyRgb: readonly [number, number, number],
  rimRgb: readonly [number, number, number]
): HTMLCanvasElement {
  const c = makePixelCanvas(cleanNormal.width, cleanNormal.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(cleanNormal, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 64) {
      d[i + 3] = 0;
      continue;
    }
    const isRim = d[i] > 128;
    if (isRim) {
      d[i] = rimRgb[0];
      d[i + 1] = rimRgb[1];
      d[i + 2] = rimRgb[2];
    } else {
      d[i] = bodyRgb[0];
      d[i + 1] = bodyRgb[1];
      d[i + 2] = bodyRgb[2];
    }
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

export function ensureKnightIdleWebpLoaded(): void {
  if (knightWebpStarted || typeof window === 'undefined' || typeof Image === 'undefined') return;
  knightWebpStarted = true;

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const w = img.naturalWidth || KNIGHT_WEBP_SIZE;
    const h = img.naturalHeight || KNIGHT_WEBP_SIZE;
    const normal = makePixelCanvas(w, h);
    const nctx = normal.getContext('2d')!;
    nctx.imageSmoothingEnabled = false;
    nctx.drawImage(img, 0, 0, w, h);

    // Binary-quantize lossy WebP edge pixels so every Deltarune pixel edge is razor-sharp!
    const imgData = nctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 105) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
      } else {
        const luma = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (luma >= 132) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
        } else {
          d[i] = 3;
          d[i + 1] = 3;
          d[i + 2] = 7;
        }
        d[i + 3] = 255;
      }
    }
    nctx.putImageData(imgData, 0, 0);

    knightSpritesCache = {
      normal,
      flash: makeFlashSprite(normal, '#FFFFFF'),
      darkClone: buildRecoloredKnightCanvas(normal, [2, 2, 6], [148, 163, 184]),
      darkCloneDeep: buildRecoloredKnightCanvas(normal, [1, 1, 4], [71, 85, 105]),
    };
  };
  img.src = getKnightIdleWebpUrl();
}

if (typeof window !== 'undefined') {
  ensureKnightIdleWebpLoaded();
}

export function getKnightBattleIdleSprites(): {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  darkClone: HTMLCanvasElement;
  darkCloneDeep: HTMLCanvasElement;
} {
  ensureKnightIdleWebpLoaded();
  if (knightSpritesCache) return knightSpritesCache;

  if (!knightFallbackCache) {
    const fb = buildMonsterPixelGrid(
      'roaring_knight',
      '#030307',
      '#94a3b8',
      '#ffffff',
      true,
      true,
      0
    );
    knightFallbackCache = {
      normal: fb,
      flash: makeFlashSprite(fb, '#FFFFFF'),
      darkClone: buildRecoloredKnightCanvas(fb, [2, 2, 6], [148, 163, 184]),
      darkCloneDeep: buildRecoloredKnightCanvas(fb, [1, 1, 4], [71, 85, 105]),
    };
  }
  return knightFallbackCache;
}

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

// ============================================================================
// TERRARIA 1.4 STARDUST GUARDIAN (44x52 ASTRAL STAND + 18x11 ENERGY FISTS)
// ============================================================================

function buildStardustGuardianSprite(
  isBarrage: boolean,
  altFrame: boolean
): HTMLCanvasElement {
  const W = 44;
  const H = 52;
  const cx = 21 + (isBarrage ? 1 : 0); // Native sprite faces RIGHT (+X)
  const bob = altFrame && !isBarrage ? -1 : 0;
  const tailShift = altFrame ? 2 : -1;

  const base = new PixelGridBuffer(W, H);
  const back = new PixelGridBuffer(W, H);
  const body = new PixelGridBuffer(W, H);
  const front = new PixelGridBuffer(W, H);

  // 1. Slender floating astral ribbon / Stardust scarf wisps behind shoulders
  back.drawLine(cx - 3, 17 + bob, cx - 10, 12 + bob, '#38BDF8', 1);
  back.drawLine(cx - 4, 19 + bob, cx - 11, 16 + bob - (altFrame ? 1 : 0), '#0284C7', 2);
  back.set(cx - 11, 11 + bob, '#FACC15');
  back.applyOutline('#0B132B');

  // 2. Slender, graceful spectral Stardust genie tail (y = 30..47, tapering to 1px tip)
  for (let y = 30; y <= 47; y++) {
    const u = (y - 30) / 17;
    const waveX = Math.round(
      cx - u * 6 + Math.sin(u * Math.PI * 1.4 + (altFrame ? 1.5 : 0)) * (1.8 + tailShift * 0.35)
    );
    const hw = u < 0.25 ? 3 : u < 0.62 ? 2 : 1;
    const col = u < 0.38 ? '#38BDF8' : u < 0.72 ? '#0284C7' : '#1D4ED8';
    body.fillRect(waveX - hw, y + bob, hw * 2 + 1, 1, col);
    if (hw >= 2) {
      body.set(waveX + hw - 1, y + bob, '#7DD3FC');
    }
  }

  // 3. Lithe, Lean Celestial Torso & Slim Golden Waist Trim (y = 17..30 — not overly buff!)
  for (let y = 17; y <= 29; y++) {
    // Slim 11px upper torso tapering cleanly to a 7px waist
    const hw = y < 22 ? 5 : y < 26 ? 4 : 3;
    const fill = y < 21 ? '#38BDF8' : y < 26 ? '#0284C7' : '#1D4ED8';
    body.fillRect(cx - hw, y + bob, hw * 2 + 1, 1, fill);
    body.fillRect(cx + 1, y + bob, Math.max(1, hw - 1), 1, y < 23 ? '#7DD3FC' : '#38BDF8');
  }
  // Slim golden Stardust waist sash
  body.fillRect(cx - 3, 29 + bob, 7, 2, '#EAB308');
  body.fillRect(cx - 1, 30 + bob, 4, 1, '#FEF08A');

  // Compact contoured golden shoulder trim (sleek, hugging the shoulders!)
  body.fillRect(cx - 7, 17 + bob, 3, 3, '#CA8A04');
  body.fillRect(cx - 7, 16 + bob, 3, 1, '#FACC15');
  body.fillRect(cx + 3, 17 + bob, 4, 3, '#EAB308');
  body.fillRect(cx + 3, 16 + bob, 4, 1, '#FEF08A');

  // Small glowing Stardust star core on chest
  body.set(cx + 1, 21 + bob, '#FFFFFF');
  body.set(cx, 21 + bob, '#FEF08A');
  body.set(cx + 2, 21 + bob, '#FEF08A');
  body.set(cx + 1, 20 + bob, '#FEF08A');

  // 4. Stardust Hooded Helm with Gleaming Yellow/Gold Faceplate (y = 5..16)
  for (let y = 6; y <= 16; y++) {
    const hw = y < 8 ? 3 : y < 15 ? 4 : 3;
    body.fillRect(cx - hw, y + bob, hw * 2 + 1, 1, y < 10 ? '#38BDF8' : '#0284C7');
    body.set(cx - hw, y + bob, '#1D4ED8');
  }
  // Sleek golden helm crest fin
  body.drawLine(cx - 2, 7 + bob, cx - 6, 4 + bob, '#FACC15', 1);
  body.fillRect(cx - 1, 5 + bob, 3, 2, '#FEF08A');

  // Iconic Yellow/Gold Faceplate covering the front (+X) of the Guardian's face!
  body.fillRect(cx, 8 + bob, 4, 7, '#FACC15');
  body.fillRect(cx + 1, 8 + bob, 3, 4, '#FEF08A');
  body.fillRect(cx + 1, 14 + bob, 2, 2, '#EAB308');
  // Subtle vertical golden visor seam / glint on the yellow faceplate
  body.fillRect(cx + 3, 9 + bob, 1, 5, '#FFFFFF');

  body.applyOutline('#0B132B');

  // 5. Sleek Slender Arms: Crossed in Idle/Guard vs Rapid-Punch Extension in Barrage!
  if (!isBarrage) {
    front.fillRect(cx - 3, 22 + bob, 9, 3, '#38BDF8');
    front.fillRect(cx - 2, 22 + bob, 7, 1, '#BAE6FD');
    front.fillRect(cx - 1, 23 + bob, 2, 2, '#FACC15');
    front.fillRect(cx + 3, 23 + bob, 2, 2, '#FACC15');
  } else {
    const upperOut = altFrame ? 14 : 9;
    const lowerOut = altFrame ? 9 : 14;
    // Upper sleek punching arm + golden cuff
    front.fillRect(cx + 3, 18, upperOut - 3, 3, '#38BDF8');
    front.fillRect(cx + upperOut - 2, 18, 2, 3, '#FACC15');
    front.fillRect(cx + upperOut, 17, 3, 4, '#BAE6FD');
    front.fillRect(cx + upperOut + 1, 18, 2, 2, '#FFFFFF');

    // Lower sleek punching arm + golden cuff
    front.fillRect(cx + 2, 24, lowerOut - 2, 3, '#0284C7');
    front.fillRect(cx + lowerOut - 2, 24, 2, 3, '#EAB308');
    front.fillRect(cx + lowerOut, 23, 3, 4, '#67E8F9');
    front.fillRect(cx + lowerOut + 1, 24, 2, 2, '#FFFFFF');
  }
  front.applyOutline('#0B132B');

  base.mergeFrom(back);
  base.mergeFrom(body);
  base.mergeFrom(front);
  return base.toCanvas();
}

function buildStardustFistSprite(isGoldAccent: boolean): HTMLCanvasElement {
  const W = 16;
  const H = 9;
  const buf = new PixelGridBuffer(W, H);
  const trailCol = isGoldAccent ? '#FACC15' : '#0284C7';
  const bodyCol = isGoldAccent ? '#FEF08A' : '#38BDF8';

  buf.fillRect(1, 3, 5, 3, trailCol);
  buf.fillRect(3, 2, 4, 1, trailCol);
  buf.fillRect(3, 6, 4, 1, trailCol);

  buf.fillRect(6, 2, 2, 5, '#FACC15');
  buf.fillRect(8, 2, 5, 5, bodyCol);
  buf.fillRect(11, 3, 3, 3, '#FFFFFF');
  buf.applyOutline('#0B132B');
  return buf.toCanvas();
}

let stardustGuardianCache: {
  idle: [HTMLCanvasElement, HTMLCanvasElement];
  barrage: [HTMLCanvasElement, HTMLCanvasElement];
  fists: [HTMLCanvasElement, HTMLCanvasElement];
} | null = null;

export function getStardustGuardianSprites(): {
  idle: [HTMLCanvasElement, HTMLCanvasElement];
  barrage: [HTMLCanvasElement, HTMLCanvasElement];
  fists: [HTMLCanvasElement, HTMLCanvasElement];
} {
  if (stardustGuardianCache) return stardustGuardianCache;
  stardustGuardianCache = {
    idle: [buildStardustGuardianSprite(false, false), buildStardustGuardianSprite(false, true)],
    barrage: [buildStardustGuardianSprite(true, false), buildStardustGuardianSprite(true, true)],
    fists: [buildStardustFistSprite(false), buildStardustFistSprite(true)],
  };
  return stardustGuardianCache;
}
