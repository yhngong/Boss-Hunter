import { SWORD_SKINS, getBiomeForStage } from './data';
import { GameEngine } from './engine';
import {
  getKnightBattleIdleSprites,
  getMonsterPixelSprites,
  getStardustGuardianSprites,
  getSwordPixelSprite,
  getTitanBattleIdleSprite,
} from './sprites';
import {
  BossOrb,
  LightningBolt,
  MonsterInstance,
  SkyCacheMeteor,
  SlashArc,
  ZenithBoomerangWave,
} from './types';

const PIXEL_SCALE = 3; // Every 1 game pixel = 3x3 crisp screen pixels!
const OUTLINE = '#141020';

// Crisp 5x7 Pixel Bitmap Font for 100% authentic 8-bit damage numbers & banners!
const TINY_FONT: Record<string, readonly string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00010', '00100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00001', '00001', '00001', '00001', '10001', '10001', '01110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

function drawPixelBitmapText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  cx: number,
  cy: number,
  color: string,
  scale = 1
): void {
  const text = rawText.toUpperCase();
  const charW = 6 * scale;
  const totalW = text.length * charW - scale;
  const startX = Math.round(cx - totalW / 2);
  const startY = Math.round(cy - (7 * scale) / 2);

  // 1px dark pixel outline pass, then foreground pass
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass === 0 ? OUTLINE : color;
    for (let i = 0; i < text.length; i++) {
      const glyph = TINY_FONT[text[i]] ?? TINY_FONT[' '];
      const gx = startX + i * charW;
      for (let row = 0; row < 7; row++) {
        const line = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (line[col] !== '1') continue;
          const px = gx + col * scale;
          const py = startY + row * scale;
          if (pass === 0) {
            ctx.fillRect(px - 1, py, scale + 2, scale);
            ctx.fillRect(px, py - 1, scale, scale + 2);
          } else {
            ctx.fillRect(px, py, scale, scale);
          }
        }
      }
    }
  }
}

export class GameRenderer {
  private engine: GameEngine;
  private arenaCanvas: HTMLCanvasElement;
  private arenaCtx: CanvasRenderingContext2D;
  private cursorCanvas: HTMLCanvasElement;
  private cursorCtx: CanvasRenderingContext2D;
  private slashBufCanvas: HTMLCanvasElement;
  private slashBufCtx: CanvasRenderingContext2D;
  private clock = 0;
  private stars: Array<{ x: number; y: number; phase: number; big: boolean }> = [];

  constructor(
    engine: GameEngine,
    arenaCanvas: HTMLCanvasElement,
    cursorCanvas: HTMLCanvasElement
  ) {
    this.engine = engine;
    this.arenaCanvas = arenaCanvas;
    this.cursorCanvas = cursorCanvas;
    this.arenaCtx = arenaCanvas.getContext('2d')!;
    this.cursorCtx = cursorCanvas.getContext('2d')!;
    this.slashBufCanvas = document.createElement('canvas');
    this.slashBufCtx = this.slashBufCanvas.getContext('2d')!;
    this.seedStars();
    this.resize();
  }

  private seedStars(): void {
    this.stars = [];
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        big: i % 6 === 0,
      });
    }
  }

  public resize(): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Fullscreen backdrop canvas, with battle stage centered in the open arena area!
    const isDesktopSplit = vw > 980;
    const stageWidth = isDesktopSplit ? vw - 456 : vw;
    const stageHeight = isDesktopSplit ? vh : Math.floor(vh * 0.5);

    this.arenaCanvas.width = Math.max(120, Math.floor(vw / PIXEL_SCALE));
    this.arenaCanvas.height = Math.max(100, Math.floor(vh / PIXEL_SCALE));
    this.arenaCtx.imageSmoothingEnabled = false;

    this.slashBufCanvas.width = this.arenaCanvas.width;
    this.slashBufCanvas.height = this.arenaCanvas.height;
    this.slashBufCtx.imageSmoothingEnabled = false;

    const groundY = Math.floor(stageHeight * 0.77);
    const monsterRadius = Math.max(
      76,
      Math.min(156, Math.floor(Math.min(stageWidth * 0.23, stageHeight * 0.28)))
    );

    this.engine.arena = {
      width: stageWidth,
      height: stageHeight,
      monsterX: Math.floor(stageWidth * 0.5),
      monsterY: Math.floor(groundY - monsterRadius * 0.78),
      monsterRadius,
      groundY,
    };

    if (this.engine.monsters.length > 0 && this.engine.monsters.every((u) => u.spawnAnim === 0)) {
      const n = this.engine.monsters.length;
      const span = Math.min(520, Math.max(200, stageWidth * 0.62));
      this.engine.monsters.forEach((u, idx) => {
        if (n === 1) {
          u.x = Math.floor(stageWidth * 0.5);
        } else {
          const slotU = idx / (n - 1) - 0.5;
          u.x = Math.floor(stageWidth * 0.5 + slotU * span);
        }
        const r = monsterRadius * u.scale;
        const restY = groundY - r * 0.75;
        if (u.archetype === 'wyvern') {
          const ceilingY = Math.max(145, stageHeight * 0.25 + r * 0.35);
          const skyLowY = Math.max(ceilingY + 42, restY - (u.isBoss ? 58 : 78));
          u.y = ceilingY + 24 + ((idx * 37) % Math.max(20, Math.floor(skyLowY - ceilingY - 24)));
        } else {
          u.y = restY - (30 + (idx % 3) * 14);
        }
      });
    }

    if (this.engine.groundCrack) {
      this.engine.groundCrack.y = groundY;
      this.engine.groundCrack.x = Math.max(
        90,
        Math.min(stageWidth - 90, this.engine.groundCrack.x)
      );
    }
    if (this.engine.darkFountain.active) {
      this.engine.darkFountain.y = groundY;
      this.engine.darkFountain.x = Math.max(
        90,
        Math.min(stageWidth - 90, this.engine.darkFountain.x)
      );
    }

    if (!this.engine.cursorVisible) {
      this.engine.cursorX = Math.floor(stageWidth * 0.57);
      this.engine.cursorY = Math.floor(groundY - monsterRadius * 0.68);
      this.engine.cursorVisible = true;
    }

    this.cursorCanvas.width = Math.max(120, Math.floor(vw / PIXEL_SCALE));
    this.cursorCanvas.height = Math.max(100, Math.floor(vh / PIXEL_SCALE));
    this.cursorCtx.imageSmoothingEnabled = false;
  }

  public render(dt: number): void {
    this.clock += dt;
    this.renderPixelArena();
    this.renderPixelSwordCursor();
  }

  // =========================================================================
  // 16-BIT PIXEL ARENA RENDERER
  // =========================================================================

  private renderPixelArena(): void {
    const ctx = this.arenaCtx;
    ctx.imageSmoothingEnabled = false;

    const pw = this.arenaCanvas.width;
    const ph = this.arenaCanvas.height;
    const groundPy = Math.floor(this.engine.arena.groundY / PIXEL_SCALE);
    const stagePw = Math.floor(this.engine.arena.width / PIXEL_SCALE);
    const stageCenterPx = Math.round(this.engine.arena.monsterX / PIXEL_SCALE);
    const mr = Math.round(this.engine.arena.monsterRadius / PIXEL_SCALE);

    const rawBiome = getBiomeForStage(this.engine.state.stage);
    const fountainActive = this.engine.darkFountain.active;
    const knightActive = this.engine.isRoaringKnightActive();
    const biome = fountainActive
      ? {
          ...rawBiome,
          skyTop: '#020206',
          skyMid: '#050712',
          skyBottom: '#0a1022',
          groundTop: '#0d1324',
          groundBottom: '#04050a',
          accentGlow: '#ffffff',
          particleColor: '#cbd5e1',
        }
      : knightActive
        ? {
            ...rawBiome,
            skyTop: '#090b12',
            skyMid: '#121624',
            skyBottom: '#1a2033',
            groundTop: '#161b2a',
            groundBottom: '#0a0c14',
            accentGlow: '#94a3b8',
            particleColor: '#94a3b8',
          }
        : rawBiome;

    ctx.save();
    if (this.engine.shakeIntensity > 0.4) {
      const s = Math.ceil(this.engine.shakeIntensity / PIXEL_SCALE);
      ctx.translate(
        Math.round((Math.random() - 0.5) * s * 2),
        Math.round((Math.random() - 0.5) * s * 2)
      );
    }

    // 1. Stepped 16-bit Pixel Sky Bands + Ordered Checkerboard Dither Seams!
    const band1H = Math.floor(groundPy * 0.36);
    const band2H = Math.floor(groundPy * 0.7);
    ctx.fillStyle = biome.skyTop;
    ctx.fillRect(-6, -6, pw + 12, band1H + 8);
    this.drawDitherSeam(ctx, pw, band1H - 3, 6, biome.skyMid);

    ctx.fillStyle = biome.skyMid;
    ctx.fillRect(-6, band1H + 3, pw + 12, band2H - band1H);
    this.drawDitherSeam(ctx, pw, band2H - 3, 6, biome.skyBottom);

    ctx.fillStyle = biome.skyBottom;
    ctx.fillRect(-6, band2H + 3, pw + 12, groundPy - band2H + 4);

    // Twinkling pixel stars
    for (const st of this.stars) {
      const sx = Math.floor(st.x * pw);
      const sy = Math.floor(st.y * groundPy);
      const blink = Math.sin(this.clock * 2.5 + st.phase);
      if (blink < -0.25) continue;
      ctx.fillStyle = blink > 0.55 ? '#FFFFFF' : biome.particleColor;
      ctx.fillRect(sx, sy, 1, 1);
      if (st.big && blink > 0.3) {
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }

    // Pixel Moon / Arcane Rift Orb behind battle stage (or ominous Dark Fountain sky!)
    if (!fountainActive) {
      this.drawPixelMoon(ctx, stageCenterPx, Math.floor(groundPy * 0.32), 18, biome.accentGlow);
      this.drawShootingStar(ctx, stagePw, groundPy, biome.particleColor);
    }

    // 2. Stepped Pixel Mountain / Citadel Silhouettes + Biome Landmarks
    this.drawPixelMountains(ctx, pw, groundPy, biome.skyTop, biome.groundBottom);
    if (!fountainActive) {
      this.drawBiomeLandmarks(ctx, pw, groundPy, biome.id, biome.accentGlow);
    }

    // 2b. Ominous Dark-World clouds + Colossal Horizon Titan (shoulders & head poking out behind ground!)
    //     + Massive Dark Fountain aligned to DarkFountainTobyFox.mp3!
    if (
      (fountainActive && this.engine.darkFountain.age >= GameEngine.FOUNTAIN_RIP_OPEN_SEC) ||
      knightActive
    ) {
      this.drawRoaringSkyClouds(ctx, stagePw, knightActive);
    }

    for (const ghost of this.engine.dyingGhosts) {
      if (!ghost.monster.isRoaringTitan) continue;
      this.drawSplitHorizonTitanGhost(
        ctx,
        Math.round(ghost.x / PIXEL_SCALE),
        groundPy,
        stagePw,
        ghost.progress,
        ghost.slashAngle
      );
    }

    for (const m of this.engine.monsters) {
      if (!m || m.hp <= 0 || !m.isRoaringTitan) continue;
      this.drawBackgroundHorizonTitan(ctx, m, groundPy, stagePw);
    }

    if (fountainActive) {
      this.drawDarkFountain(
        ctx,
        Math.round(this.engine.darkFountain.x / PIXEL_SCALE),
        groundPy,
        stagePw
      );
    }

    // Ambient floating 1x1 / 2x2 pixel embers
    ctx.fillStyle = biome.particleColor;
    for (const ap of this.engine.ambientParticles) {
      const px = Math.round(ap.x / PIXEL_SCALE);
      const py = Math.round(ap.y / PIXEL_SCALE);
      ctx.fillRect(px, py, ap.size > 2.6 ? 2 : 1, ap.size > 2.6 ? 2 : 1);
    }

    // 3. Pixel Ground & Wide Stone Battleground Courtyard (ZERO humanoid characters!)
    ctx.fillStyle = biome.groundTop;
    ctx.fillRect(-6, groundPy, pw + 12, 8);
    this.drawDitherSeam(ctx, pw, groundPy + 6, 6, biome.groundBottom);
    ctx.fillStyle = biome.groundBottom;
    ctx.fillRect(-6, groundPy + 12, pw + 12, ph - groundPy + 12);

    // Crisp 1px horizon border
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-6, groundPy, pw + 12, 1);

    this.drawPixelPedestal(
      ctx,
      stageCenterPx,
      groundPy + 3,
      Math.max(55, Math.round(stagePw * 0.42)),
      biome.accentGlow
    );

    // 3b. Small Zenith Floor Crack (waiting for Hunter's Iron Dirk strike!)
    if (this.engine.groundCrack && !fountainActive) {
      this.drawGroundCrack(
        ctx,
        Math.round(this.engine.groundCrack.x / PIXEL_SCALE),
        groundPy + 2
      );
    }

    // 4. Dying Split-in-Two Pixel Monster Ghosts!
    for (const ghost of this.engine.dyingGhosts) {
      if (ghost.monster.isRoaringTitan) continue;
      this.drawSplitPixelGhost(
        ctx,
        ghost.monster,
        Math.round(ghost.x / PIXEL_SCALE),
        Math.round(ghost.y / PIXEL_SCALE),
        Math.round(ghost.radius / PIXEL_SCALE),
        ghost.progress,
        ghost.slashAngle
      );
    }

    // 5. Current Live Jumping 48x48 Round Pixel Monsters (2-6 Small Bosses or 1 Big Final Boss!)
    const activeMonsters = this.engine.monsters
      .filter((u) => u && u.hp > 0)
      .sort((a, b) => a.y - b.y);

    // Draw all ground shadows first so overlapping jumps layer cleanly!
    for (const m of activeMonsters) {
      if (m.isRoaringTitan) continue;
      if (m.isRoaringKnight && !this.engine.isRoaringKnightRevealed()) continue;
      const pop = 0.75 + 0.25 * Math.min(1, m.spawnAnim);
      const drawPx = Math.round((m.x + m.recoilX) / PIXEL_SCALE);
      const drawPy = Math.round((m.y + m.recoilY) / PIXEL_SCALE);
      const spriteSize = Math.round(mr * 2.1 * m.scale * pop);
      const restPy = Math.round(
        (this.engine.arena.groundY - this.engine.arena.monsterRadius * m.scale * 0.75) / PIXEL_SCALE
      );
      const airHeight = Math.max(0, restPy - drawPy);
      const shadowScale = Math.max(0.36, 1 - airHeight / 95);
      this.drawPixelShadow(
        ctx,
        drawPx,
        groundPy + 2,
        Math.max(4, Math.round(spriteSize * 0.36 * shadowScale)),
        Math.max(2, Math.round(4 * shadowScale * Math.min(1, m.scale + 0.35)))
      );
    }

    // 5a. 5-Second Roaring Knight Cinematic Entrance Rift & Singularity, Dark Clone Trail, and Black Explosion!
    if (this.engine.roaringKnightIntro.active) {
      this.drawRoaringKnightIntroSequence(ctx, mr);
    }
    if (this.engine.roaringKnightClones.length > 0) {
      this.drawRoaringKnightClones(ctx, mr);
    }

    // Early Black Explosion core behind Knight, plus foreground black blast clouds parting to reveal the Knight!
    if (this.engine.blackExplosion.active) {
      this.drawRoaringKnightBlackExplosion(ctx, false);
    }

    for (const m of activeMonsters) {
      const animRate = m.archetype === 'wyvern' ? (m.vy < 15 ? 6.2 : 4.2) : 3.2;
      const frame: 0 | 1 =
        m.stunTimer > 0 ? 0 : Math.floor((this.clock + m.seed * 0.13) * animRate) % 2 === 0 ? 0 : 1;
      const pop = 0.75 + 0.25 * Math.min(1, m.spawnAnim);
      const drawPx = Math.round((m.x + m.recoilX) / PIXEL_SCALE);
      const drawPy = Math.round((m.y + m.recoilY) / PIXEL_SCALE);
      const spriteSize = Math.max(12, Math.round(mr * 2.1 * m.scale * pop));
      const scaledMr = mr * m.scale;

      const w = Math.max(10, Math.round(spriteSize * (1 + m.squash)));
      const h = Math.max(10, Math.round(spriteSize * (1 - m.squash * 0.8)));

      // The Titan is drawn colossally behind the ground horizon in Step 2b; skip 48x48 foreground draw!
      if (m.isRoaringKnight) {
        if (!this.engine.isRoaringKnightRevealed()) {
          continue;
        }
        const revealPop = 0.55 + 0.45 * Math.min(1, m.spawnAnim);
        const kw = Math.max(10, Math.round(mr * 2.1 * m.scale * revealPop * (1 + m.squash)));
        const kh = Math.max(10, Math.round(mr * 2.1 * m.scale * revealPop * (1 - m.squash * 0.8)));
        const knightPack = getKnightBattleIdleSprites();
        const sprite = m.hitFlash > 0 ? knightPack.flash : knightPack.normal;
        const airLean = Math.max(-0.14, Math.min(0.14, m.vx * 0.00028));

        ctx.save();
        ctx.translate(drawPx, drawPy);
        if (airLean !== 0) ctx.rotate(airLean);
        ctx.drawImage(sprite, Math.round(-kw / 2), Math.round(-kh / 2), kw, kh);
        ctx.restore();

        // Dark void wisps curling off the Roaring Knight's armor & Black Knife
        for (let ki = 0; ki < 5; ki++) {
          const phase = this.clock * 3.6 + ki * 1.26;
          const kx = Math.round(drawPx + Math.cos(phase) * (kw * 0.36) + 4);
          const ky = Math.round(drawPy + Math.sin(phase * 1.35) * (kh * 0.3));
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(kx - 1, ky - 1, 3, 3);
          ctx.fillStyle = '#020205';
          ctx.fillRect(kx, ky, 1, 1);
        }
      } else if (!m.isRoaringTitan) {
        const pack = getMonsterPixelSprites(m);
        const sprite =
          m.hitFlash > 0
            ? pack.flash[frame]
            : m.hurtTimer > 0
              ? pack.hurt
              : pack.frames[frame];

        const leanFactor = m.archetype === 'wyvern' ? 0.00052 : 0.00038;
        const airLean = m.inAir ? Math.max(-0.18, Math.min(0.18, m.vx * leanFactor)) : 0;

        ctx.save();
        ctx.translate(drawPx, drawPy);
        if (airLean !== 0) ctx.rotate(airLean);
        ctx.drawImage(sprite, Math.round(-w / 2), Math.round(-h / 2), w, h);
        ctx.restore();
      }

      // Sizzling glowing sword cut scars across the monster's hide (quick smooth fade!)
      for (const wd of m.wounds) {
        const wt = wd.life / wd.maxLife;
        if (wt >= 1) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.pow(1 - wt, 1.25));
        const wx = Math.round(drawPx + wd.offsetX * scaledMr);
        const wy = Math.round(drawPy + wd.offsetY * scaledMr);
        const half = Math.max(2, Math.round(((wd.length / PIXEL_SCALE) * (1 - wt * 0.45)) / 2));
        const ca = Math.cos(wd.angle);
        const sa = Math.sin(wd.angle);
        for (let s = -half; s <= half; s++) {
          const sx = Math.round(wx + s * ca);
          const sy = Math.round(wy + s * sa);
          ctx.fillStyle = Math.abs(s) < half * 0.45 && wt < 0.35 ? '#FFFFFF' : wd.color;
          ctx.fillRect(sx, sy, 1, 1);
        }
        ctx.restore();
      }

      // 6. Pixel Weak-Spot Crosshair Reticle!
      if (m.weakSpot) {
        const ws = m.weakSpot;
        const wx = Math.round(drawPx + ws.offsetX * scaledMr);
        const wy = Math.round(drawPy + ws.offsetY * scaledMr);
        const blinkOn = Math.floor(this.clock * 12) % 4 !== 0;
        if (blinkOn) {
          this.drawPixelWeakSpot(ctx, wx, wy, Math.max(4, Math.round(ws.radius / PIXEL_SCALE)));
        }
      }

      // 6b. Elite Gilded Champion Sparkles, Titan Darkness Flakes + Elemental Status Visuals!
      if (m.isRoaringTitan && this.engine.getTitanRiseProgress() > 0.35) {
        for (let ti = 0; ti < 7; ti++) {
          const phase = this.clock * 2.4 + ti * 1.15;
          const tx = Math.round(drawPx + Math.cos(phase) * 78);
          const ty = Math.min(groundPy - 5, Math.round(groundPy - 48 + Math.sin(phase * 1.3) * 38));
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(tx - 1, ty - 1, 3, 3);
          ctx.fillStyle = '#05050A';
          ctx.fillRect(tx, ty, 1, 1);
        }
      }

      if (m.isChampion) {
        const sparkCount = 4;
        for (let spIdx = 0; spIdx < sparkCount; spIdx++) {
          const ang = this.clock * 2.8 + (spIdx * Math.PI * 2) / sparkCount;
          const sx = Math.round(drawPx + Math.cos(ang) * (w * 0.56));
          const sy = Math.round(drawPy + Math.sin(ang) * (h * 0.48));
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
          ctx.fillStyle = spIdx % 2 === 0 ? '#FEF08A' : '#FACC15';
          ctx.fillRect(sx, sy, 1, 1);
          if (Math.floor(this.clock * 8 + spIdx) % 2 === 0) {
            ctx.fillRect(sx - 1, sy, 3, 1);
            ctx.fillRect(sx, sy - 1, 1, 3);
          }
        }
      }

      if ((m.chillTimer ?? 0) > 0) {
        const shardOffsets = [
          [-0.42, 0.22],
          [0.42, 0.18],
          [-0.26, -0.34],
          [0.28, -0.3],
        ];
        for (let ci = 0; ci < shardOffsets.length; ci++) {
          const cx = Math.round(drawPx + shardOffsets[ci][0] * w);
          const cy = Math.round(drawPy + shardOffsets[ci][1] * h);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(cx - 1, cy - 2, 3, 5);
          ctx.fillStyle = ci % 2 === 0 ? '#67E8F9' : '#BAE6FD';
          ctx.fillRect(cx, cy - 1, 1, 3);
        }
      }

      if ((m.burnTimer ?? 0) > 0) {
        for (let bi = 0; bi < 3; bi++) {
          const phase = this.clock * 9 + bi * 2.1 + m.seed;
          const bx = Math.round(drawPx + Math.sin(phase) * (w * 0.34));
          const by = Math.round(drawPy + h * 0.22 - ((phase * 2.2) % Math.max(4, h * 0.55)));
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(bx - 1, by - 1, 3, 3);
          ctx.fillStyle = bi % 2 === 0 ? '#FB923C' : '#FDE047';
          ctx.fillRect(bx, by, 1, 2);
        }
      }

      // 6c. Orbiting 16-Bit Pixel Stun Stars when stunned!
      if (m.stunTimer > 0) {
        const crownY = Math.round(drawPy - h * 0.5 - 4);
        const orbitRx = Math.max(7, Math.round(w * 0.34));
        for (let st = 0; st < 3; st++) {
          const ang = this.clock * 6.5 + (st * Math.PI * 2) / 3;
          const sx = Math.round(drawPx + Math.cos(ang) * orbitRx);
          const sy = Math.round(crownY + Math.sin(ang) * 3.5);
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(sx - 2, sy - 2, 5, 5);
          ctx.fillStyle = st % 2 === 0 ? '#FFE44D' : '#FFFFFF';
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);
        }
      }
    }

    // Foreground parting black-explosion smoke clouds & shockwaves right as The Roaring Knight emerges!
    if (this.engine.blackExplosion.active) {
      this.drawRoaringKnightBlackExplosion(ctx, true);
    }

    // 7. Bouncing Pixel Gold Coins & Gems
    for (const c of this.engine.coins) {
      this.drawPixelCoin(
        ctx,
        Math.round(c.x / PIXEL_SCALE),
        Math.round(c.y / PIXEL_SCALE),
        Math.round(c.groundY / PIXEL_SCALE),
        c.isGem,
        c.collected
      );
    }

    // 8. Chunky Square Pixel Sparks & Pixel Shockwave Rings
    for (const p of this.engine.particles) {
      if (p.life < 0) continue;
      const t = p.life / p.maxLife;
      if (t >= 1) continue;
      const px = Math.round(p.x / PIXEL_SCALE);
      const py = Math.round(p.y / PIXEL_SCALE);
      if (p.shape === 'ring') {
        this.drawPixelCircleOutline(ctx, px, py, Math.round(p.size / PIXEL_SCALE), p.color);
      } else {
        const sz = t < 0.5 ? Math.max(2, Math.round(p.size / 2)) : 1;
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(px - 1, py - 1, sz + 2, sz + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, sz, sz);
      }
    }

    // 8b. Falling Star Caches & Deflectable Boss Orbs!
    for (const meteor of this.engine.skyMeteors) {
      this.drawPixelSkyMeteor(ctx, meteor);
    }
    for (const orb of this.engine.bossOrbs) {
      this.drawPixelBossOrb(ctx, orb);
    }

    // 8c. Jagged Pixel Chain Lightning Arcs & Terraria-style Additive Zenith Elliptical Boomerangs!
    for (const bolt of this.engine.lightningBolts) {
      this.drawPixelLightningBolt(ctx, bolt);
    }
    if (this.engine.zenithWaves.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const wave of this.engine.zenithWaves) {
        this.drawZenithBoomerangWave(ctx, wave);
      }
      ctx.restore();
    }

    if (this.engine.stardustGuardian.active) {
      this.drawStardustGuardian(ctx);
    }

    // 8d. Live Held Big-Slash Drag Ribbon (shows your slash path building up!)
    if (
      this.engine.isBladeHeld &&
      this.engine.curveChargeProgress > 0.12 &&
      this.engine.heldCurvePoints.length >= 2
    ) {
      this.drawHeldCurveChargeRibbon(ctx);
    }

    // 9. Pixel-Snapped Crescent Slash Arcs!
    for (const arc of this.engine.slashArcs) {
      this.drawPixelSlashArc(ctx, arc);
    }

    // 10. Retro Pixel Boss / Unlock Banner
    if (this.engine.bannerTimer > 0) {
      const bx = Math.floor(stagePw * 0.5);
      const by = Math.max(48, Math.floor(ph * 0.265));
      const maxChars = Math.max(this.engine.bannerText.length, this.engine.bannerSubtext.length);
      const bw = Math.min(stagePw - 12, Math.max(210, maxChars * 6 + 18));
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(bx - Math.floor(bw / 2) - 2, by - 13, bw + 4, 26);
      ctx.fillStyle = '#1E2433';
      ctx.fillRect(bx - Math.floor(bw / 2), by - 11, bw, 22);
      ctx.fillStyle = this.engine.bannerColor;
      ctx.fillRect(bx - Math.floor(bw / 2), by - 11, bw, 2);
      ctx.fillRect(bx - Math.floor(bw / 2), by + 9, bw, 2);

      drawPixelBitmapText(ctx, this.engine.bannerText, bx, by - 4, this.engine.bannerColor, 1);
      drawPixelBitmapText(ctx, this.engine.bannerSubtext, bx, by + 5, '#FFFFFF', 1);
    }

    ctx.restore();
  }

  private drawDitherSeam(
    ctx: CanvasRenderingContext2D,
    pw: number,
    yStart: number,
    height: number,
    nextColor: string
  ): void {
    ctx.fillStyle = nextColor;
    for (let dy = 0; dy < height; dy++) {
      const density = dy / height;
      for (let x = 0; x < pw; x++) {
        const checker =
          density < 0.34
            ? (x + dy) % 4 === 0
            : density < 0.67
              ? (x + dy) % 2 === 0
              : (x + dy) % 4 !== 0;
        if (checker) {
          ctx.fillRect(x, yStart + dy, 1, 1);
        }
      }
    }
  }

  private drawPixelMoon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    glowCol: string
  ): void {
    for (let y = -r - 4; y <= r + 4; y++) {
      for (let x = -r - 4; x <= r + 4; x++) {
        const d = Math.hypot(x, y);
        if (d <= r * 0.72) {
          ctx.fillStyle = (x + y) % 2 === 0 ? glowCol : '#FFFFFF';
          if (d < r * 0.5) ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(cx + x, cy + y, 1, 1);
        } else if (d <= r && (x + y) % 2 === 0) {
          ctx.fillStyle = glowCol;
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  }

  private drawGroundCrack(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number
  ): void {
    // Jagged small stone fracture opened by Zenith's spin attack into the ground!
    const segs: Array<[number, number, number]> = [
      [-12, -1, 4],
      [-8, 0, 5],
      [-4, 1, 5],
      [0, 0, 5],
      [4, -1, 5],
      [8, 1, 4],
      [11, 2, 3],
      [-6, 3, 3],
      [2, 2, 4],
    ];
    // Rim highlight on fractured stone lips
    ctx.fillStyle = '#CBD5E1';
    for (const [dx, dy, len] of segs) {
      ctx.fillRect(cx + dx, cy + dy - 1, len, 1);
    }
    // Deep pitch-black abyssal crack interior
    ctx.fillStyle = '#020206';
    for (const [dx, dy, len] of segs) {
      ctx.fillRect(cx + dx, cy + dy, len, 3);
    }
    // Pulsing white/cyan subterranean Fountain Determination glint inside the crack!
    const pulse = Math.floor(this.clock * 6) % 2 === 0;
    ctx.fillStyle = pulse ? '#FFFFFF' : '#67E8F9';
    ctx.fillRect(cx - 3, cy, 6, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(cx - 7, cy + 1, 3, 1);
    ctx.fillRect(cx + 4, cy, 3, 1);

    // Subtle rising dark/white pixel wisps seeping out of the crack
    for (let i = 0; i < 4; i++) {
      const lift = ((this.clock * 11 + i * 3.1) % 12);
      const wx = cx + Math.round(Math.sin(this.clock * 4 + i * 2) * 5);
      const wy = Math.round(cy - 2 - lift);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#05050A';
      ctx.fillRect(wx, wy, 1, 2);
    }
  }

  private drawRoaringSkyClouds(
    ctx: CanvasRenderingContext2D,
    stagePw: number,
    isKnightGray = false
  ): void {
    for (let x = 0; x < stagePw; x += 2) {
      const cloudH =
        11 +
        Math.floor(
          Math.abs(
            Math.sin(x * 0.055 + this.clock * 2.0) * 8 +
              Math.cos(x * 0.12 - this.clock * 1.5) * 4
          )
        );
      ctx.fillStyle = '#030308';
      ctx.fillRect(x, 0, 2, cloudH);
      if ((x + Math.floor(this.clock * 8)) % 6 === 0) {
        ctx.fillStyle = isKnightGray ? '#94A3B8' : '#38BDF8';
        ctx.fillRect(x, cloudH, 2, 1);
      }
    }
  }

  private drawRoaringKnightIntroSequence(
    ctx: CanvasRenderingContext2D,
    mr: number
  ): void {
    const intro = this.engine.roaringKnightIntro;
    if (!intro.active) return;

    const age = intro.age;
    const explodeAt = GameEngine.ROARING_KNIGHT_EXPLOSION_SEC;
    const cx = Math.round(intro.x / PIXEL_SCALE);
    const cy = Math.round(intro.y / PIXEL_SCALE);

    ctx.save();

    // 1. Criss-crossing monochrome dimensional Black-Knife slash scars across the sky!
    for (const ln of intro.slashLines) {
      const lt = ln.age / Math.max(0.01, ln.maxAge);
      if (lt >= 1) continue;
      const x0 = ln.x0 / PIXEL_SCALE;
      const y0 = ln.y0 / PIXEL_SCALE;
      const x1 = ln.x1 / PIXEL_SCALE;
      const y1 = ln.y1 / PIXEL_SCALE;
      const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));

      ctx.globalAlpha = Math.min(1, (1 - lt) * 1.35);
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const taper = Math.sin(u * Math.PI);
        if (taper < 0.06) continue;
        const px = Math.round(x0 + (x1 - x0) * u);
        const py = Math.round(y0 + (y1 - y0) * u);
        const thick = lt < 0.55 && taper > 0.38 ? 3 : taper > 0.2 ? 2 : 1;
        const off = Math.floor(thick / 2);

        // Silver-slate fracture lip around pitch-black dimensional gash
        ctx.fillStyle = lt < 0.16 ? '#FFFFFF' : '#94A3B8';
        ctx.fillRect(px - off - 1, py - off - 1, thick + 2, thick + 2);
        ctx.fillStyle = '#020205';
        ctx.fillRect(px - off, py - off, thick, thick);
      }
    }

    // Stop drawing pre-explosion singularity once the 4.25s Black Explosion detonates!
    if (age >= explodeAt) {
      ctx.restore();
      return;
    }

    ctx.globalAlpha = 1;
    const preProg = Math.max(0, Math.min(1, age / explodeAt));
    const isPinching = age >= explodeAt - 0.16;
    const pinchFactor = isPinching
      ? Math.max(0.08, 1 - (age - (explodeAt - 0.16)) / 0.16)
      : 1;

    // 2. Jagged vertical Black-Knife reality fissure tearing open the sky (0.00s..4.10s)
    const riftHalfH = Math.round(
      Math.min(44, (14 + Math.min(1, age / 0.55) * 30) * pinchFactor)
    );
    const riftMaxW = Math.max(1, Math.round((3 + preProg * 7) * pinchFactor));
    const jitterX = age > 2.8 ? Math.round((Math.random() - 0.5) * 3) : 0;

    for (let dy = -riftHalfH; dy <= riftHalfH; dy++) {
      const vFrac = 1 - Math.abs(dy) / Math.max(1, riftHalfH);
      const zig = Math.round(Math.sin(dy * 0.42 + this.clock * 14) * 1.4 * vFrac);
      const hw = Math.max(0, Math.round(riftMaxW * Math.pow(vFrac, 0.72)));
      const rx = cx + jitterX + zig;
      const ry = cy + dy;
      ctx.fillStyle = (dy + Math.floor(this.clock * 18)) % 3 === 0 ? '#FFFFFF' : '#94A3B8';
      ctx.fillRect(rx - hw - 1, ry, hw * 2 + 3, 1);
      ctx.fillStyle = '#010104';
      ctx.fillRect(rx - hw, ry, hw * 2 + 1, 1);
    }

    // 3. Swelling unstable Void Singularity + orbiting monochrome dark-matter rings + snapping black lightning!
    const baseOrbR = age < 0.45 ? (age / 0.45) * 7 : 7 + Math.pow((age - 0.45) / 3.65, 1.15) * 23;
    const pulse = Math.sin(this.clock * (12 + preProg * 22)) * (1.2 + preProg * 1.6);
    const orbR = Math.max(2, Math.round((baseOrbR + pulse) * pinchFactor));

    // Orbiting dark-matter rings compressing inward
    for (let ring = 0; ring < 2; ring++) {
      const ringR = Math.round(orbR + (6 + ring * 7) * pinchFactor);
      if (ringR > 3) {
        const segs = 14 + ring * 6;
        for (let k = 0; k < segs; k++) {
          if ((k + ring) % 2 !== 0) continue;
          const ang =
            (k / segs) * Math.PI * 2 +
            this.clock * (ring === 0 ? 4.8 : -3.6) * (1 + preProg);
          const ox = Math.round(cx + jitterX + Math.cos(ang) * ringR * 1.22);
          const oy = Math.round(cy + Math.sin(ang) * ringR * 0.72);
          ctx.fillStyle = '#020206';
          ctx.fillRect(ox - 1, oy - 1, 3, 3);
          ctx.fillStyle = k % 4 === 0 ? '#CBD5E1' : '#64748B';
          ctx.fillRect(ox, oy, 1, 1);
        }
      }
    }

    // Crackling dark lightning tendrils snapping from the unstable void sphere (1.4s..4.1s)
    if (age >= 1.4 && !isPinching) {
      const boltCount = age >= 3.1 ? 6 : 4;
      for (let b = 0; b < boltCount; b++) {
        const baseAng =
          (b / boltCount) * Math.PI * 2 + Math.floor(this.clock * 16) * 0.77;
        let bx = cx + jitterX + Math.cos(baseAng) * (orbR * 0.8);
        let by = cy + Math.sin(baseAng) * (orbR * 0.8);
        const reach = 10 + preProg * 18;
        for (let step = 1; step <= 4; step++) {
          const jitterAng = baseAng + Math.sin(step * 2.7 + this.clock * 28 + b) * 0.48;
          const nx = bx + Math.cos(jitterAng) * (reach / 4);
          const ny = by + Math.sin(jitterAng) * (reach / 4);
          const ix = Math.round(nx);
          const iy = Math.round(ny);
          ctx.fillStyle = '#020205';
          ctx.fillRect(ix - 1, iy - 1, 3, 3);
          ctx.fillStyle = step === 4 ? '#FFFFFF' : '#94A3B8';
          ctx.fillRect(ix, iy, 1, 1);
          bx = nx;
          by = ny;
        }
      }
    }

    // Pitch-black abyssal singularity sphere
    for (let dy = -orbR - 1; dy <= orbR + 1; dy++) {
      for (let dx = -orbR - 1; dx <= orbR + 1; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > orbR + 0.9) continue;
        ctx.fillStyle =
          d >= orbR - 0.85
            ? (dx + dy + Math.floor(this.clock * 16)) % 2 === 0
              ? '#CBD5E1'
              : '#64748B'
            : '#020205';
        ctx.fillRect(cx + jitterX + dx, cy + dy, 1, 1);
      }
    }

    // 4. Act III (3.20s..4.15s): Ominous lurking Knight shadow & razor-white visor/blade gleam inside the darkness!
    if (age >= 3.2) {
      const glintAlpha = Math.min(1, (age - 3.2) / 0.35);
      const knightPack = getKnightBattleIdleSprites();
      const shadowSize = Math.max(16, Math.round(mr * 2.1 * 0.72 * pinchFactor));
      ctx.save();
      ctx.globalAlpha = glintAlpha * 0.72;
      ctx.drawImage(
        knightPack.darkCloneDeep,
        Math.round(cx + jitterX - shadowSize / 2),
        Math.round(cy - shadowSize / 2),
        shadowSize,
        shadowSize
      );
      ctx.restore();

      // Piercing white horizontal Deltarune visor eye-slit + cross-star flash right before detonation!
      const gx = cx + jitterX - 2;
      const gy = cy - Math.round(orbR * 0.28);
      const flareSpan = isPinching ? 18 : Math.round(6 + glintAlpha * 7);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(gx - flareSpan - 1, gy, flareSpan * 2 + 3, 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx - flareSpan + 2, gy, flareSpan * 2 - 3, 1);
      ctx.fillRect(gx - 2, gy - 1, 5, 3);
      if (isPinching) {
        ctx.fillRect(cx + jitterX, cy - 15, 1, 31);
        ctx.fillRect(cx + jitterX - 15, cy, 31, 1);
      }
    }

    ctx.restore();
  }

  private drawRoaringKnightBlackExplosion(
    ctx: CanvasRenderingContext2D,
    foregroundPass: boolean
  ): void {
    const exp = this.engine.blackExplosion;
    if (!exp.active) return;
    const t = Math.max(0, Math.min(1, exp.age / Math.max(0.01, exp.duration)));
    const bx = Math.round(exp.x / PIXEL_SCALE);
    const by = Math.round(exp.y / PIXEL_SCALE);

    ctx.save();
    if (!foregroundPass) {
      // Background pass: colossal pitch-black void sphere & jagged black slash spikes!
      if (t < 0.72) {
        const spikeFade = 1 - t / 0.72;
        ctx.globalAlpha = Math.min(1, spikeFade * 1.15);
        const spikeCount = 12;
        for (let i = 0; i < spikeCount; i++) {
          const ang = (i / spikeCount) * Math.PI * 2 + 0.22;
          const inner = Math.round(t * 18);
          const len = Math.round((24 + (i % 3) * 12) * Math.pow(t, 0.42));
          for (let s = inner; s <= inner + len; s++) {
            const sx = Math.round(bx + Math.cos(ang) * s);
            const sy = Math.round(by + Math.sin(ang) * s);
            const thick = s < inner + len * 0.55 ? 3 : 2;
            const off = Math.floor(thick / 2);
            ctx.fillStyle = '#64748B';
            ctx.fillRect(sx - off - 1, sy - off - 1, thick + 2, thick + 2);
            ctx.fillStyle = '#020205';
            ctx.fillRect(sx - off, sy - off, thick, thick);
          }
        }
      }

      const coreR =
        t < 0.28
          ? Math.round(12 + (t / 0.28) * 44)
          : Math.max(0, Math.round(56 * (1 - (t - 0.28) / 0.72)));
      if (coreR > 1) {
        ctx.globalAlpha = t < 0.45 ? 0.97 : Math.max(0, 0.97 * (1 - (t - 0.45) / 0.55));
        for (let dy = -coreR - 1; dy <= coreR + 1; dy++) {
          for (let dx = -coreR - 1; dx <= coreR + 1; dx++) {
            const d = Math.hypot(dx, dy);
            if (d > coreR + 1) continue;
            if (t > 0.52 && ((dx + dy) & 1) !== 0 && d > coreR * 0.55) continue;
            ctx.fillStyle = d >= coreR - 0.9 ? '#94A3B8' : '#020205';
            ctx.fillRect(bx + dx, by + dy, 1, 1);
          }
        }
      }
      ctx.restore();
      return;
    }

    // Foreground pass: expanding monochrome shockwave rim + parting black smoke clouds revealing The Roaring Knight!
    const outerR = Math.round(12 + Math.pow(t, 0.58) * 72);
    if (t < 0.88) {
      this.drawPixelCircleOutline(ctx, bx, by, outerR + 1, '#020205');
      this.drawPixelCircleOutline(ctx, bx, by, outerR, t < 0.42 ? '#CBD5E1' : '#64748B');
    }

    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + t * 0.75;
      const dist = Math.round(4 + Math.pow(t, 0.58) * 54);
      const puffR = Math.max(2, Math.round((1 - t * 0.72) * (11 + (k % 2) * 3)));
      const px = Math.round(bx + Math.cos(ang) * dist);
      const py = Math.round(by + Math.sin(ang) * dist * 0.85);
      ctx.globalAlpha = Math.max(0, Math.pow(1 - t, 1.15) * 0.92);
      for (let dy = -puffR; dy <= puffR; dy++) {
        const span = Math.round(Math.sqrt(Math.max(0, puffR * puffR - dy * dy)));
        ctx.fillStyle = '#475569';
        ctx.fillRect(px - span - 1, py + dy, span * 2 + 3, 1);
        ctx.fillStyle = '#020206';
        ctx.fillRect(px - span, py + dy, span * 2 + 1, 1);
      }
    }
    ctx.restore();
  }

  private drawRoaringKnightClones(ctx: CanvasRenderingContext2D, mr: number): void {
    const clones = this.engine.roaringKnightClones;
    if (clones.length === 0) return;
    const knightPack = getKnightBattleIdleSprites();

    // Draw oldest -> newest so closer dark clones layer cleanly behind The Roaring Knight!
    for (let i = clones.length - 1; i >= 0; i--) {
      const cl = clones[i];
      const u = cl.age / Math.max(0.01, cl.maxAge);
      if (u >= 1) continue;
      const alpha = Math.pow(1 - u, 1.2) * 0.68;
      if (alpha <= 0.03) continue;

      const sprite = u > 0.46 ? knightPack.darkCloneDeep : knightPack.darkClone;
      const baseSize = Math.max(12, Math.round(mr * 2.1 * cl.scale));
      const w = Math.max(10, Math.round(baseSize * (1 + cl.squash)));
      const h = Math.max(10, Math.round(baseSize * (1 - cl.squash * 0.8)));
      const px = Math.round(cl.x / PIXEL_SCALE);
      const py = Math.round(cl.y / PIXEL_SCALE);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      if (cl.lean !== 0) ctx.rotate(cl.lean);
      ctx.drawImage(sprite, Math.round(-w / 2), Math.round(-h / 2), w, h);
      ctx.restore();
    }
  }

  private drawBackgroundHorizonTitan(
    ctx: CanvasRenderingContext2D,
    m: MonsterInstance,
    groundPy: number,
    stagePw: number
  ): void {
    const rise = this.engine.getTitanRiseProgress();
    if (rise <= 0.005) return;

    const sprite = getTitanBattleIdleSprite(this.clock, m.hitFlash > 0, m.stunTimer > 0);

    const fitScale = Math.min(
      1,
      Math.max(0.55, Math.min((stagePw - 8) / sprite.width, (groundPy - 24) / sprite.height))
    );
    const drawW = Math.round(sprite.width * fitScale * (1 + m.squash));
    const drawH = Math.round(sprite.height * fitScale * (1 - m.squash * 0.6));

    const cx = Math.round((m.x + m.recoilX) / PIXEL_SCALE);
    const bobPy = Math.round(Math.sin(this.clock * 1.65) * 1.5);
    const recoilPy = Math.round((m.recoilY * 0.5) / PIXEL_SCALE);
    // Anchor flat-cut shoulders 5 rows below groundPy so Titan_Battle_Idle.webp emerges seamlessly behind the horizon!
    const risenBottomPy = groundPy + Math.round(5 * fitScale) + bobPy + recoilPy;
    const hiddenOffsetPy = Math.round((1 - rise) * (drawH + 6));
    const bottomPy = risenBottomPy + hiddenOffsetPy;

    ctx.save();
    ctx.globalAlpha = Math.min(1, rise * 1.35);
    ctx.drawImage(sprite, Math.round(cx - drawW / 2), bottomPy - drawH, drawW, drawH);
    ctx.restore();
  }

  private drawSplitHorizonTitanGhost(
    ctx: CanvasRenderingContext2D,
    cx: number,
    groundPy: number,
    stagePw: number,
    progress: number,
    slashAngle: number
  ): void {
    if (progress > 0.78 && Math.floor(progress * 24) % 2 === 0) return;
    const sprite = getTitanBattleIdleSprite(this.clock, progress < 0.22, true);
    const fitScale = Math.min(
      1,
      Math.max(0.55, Math.min((stagePw - 8) / sprite.width, (groundPy - 24) / sprite.height))
    );
    const drawW = Math.round(sprite.width * fitScale);
    const drawH = Math.round(sprite.height * fitScale);
    const sinkPy = Math.round(progress * 42);
    const bottomPy = groundPy + Math.round(5 * fitScale) + sinkPy;
    const topPy = bottomPy - drawH;
    const sep = Math.round(progress * 22);
    const nx = Math.round(-Math.sin(slashAngle) * sep);

    const halfSw = Math.floor(sprite.width / 2);
    const halfDw = Math.floor(drawW / 2);

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.95);
    ctx.drawImage(
      sprite,
      0,
      0,
      halfSw,
      sprite.height,
      Math.round(cx - halfDw - Math.abs(nx) - 2),
      topPy,
      halfDw,
      drawH
    );
    ctx.drawImage(
      sprite,
      halfSw,
      0,
      sprite.width - halfSw,
      sprite.height,
      Math.round(cx + Math.abs(nx) + 2),
      topPy,
      drawW - halfDw,
      drawH
    );
    ctx.restore();
  }

  private drawDarkFountain(
    ctx: CanvasRenderingContext2D,
    fx: number,
    groundPy: number,
    stagePw: number
  ): void {
    const age = this.engine.darkFountain.age;
    const ripSec = GameEngine.FOUNTAIN_RIP_OPEN_SEC; // 0.73s exact transient in DarkFountainTobyFox.mp3!

    // Phase A (0.00s .. 0.73s): Pre-rip glowing Determination seam & piercing light-needles in the floor!
    if (age < ripSec) {
      const charge = Math.max(0, Math.min(1, age / ripSec));
      // Brief inward tension pinch right at 0.69s..0.725s matching the quiet breath before the 0.73s blast!
      const pinch = age > 0.68 ? Math.max(0.28, 1 - (age - 0.68) / 0.06) : 1;
      const seamHw = Math.max(2, Math.round((4 + charge * 16) * pinch));
      const jitter = Math.round(Math.sin(this.clock * 55) * 1.5 * charge);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(fx - seamHw - 3 + jitter, groundPy - 1, (seamHw + 3) * 2 + 1, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(fx - seamHw + jitter, groundPy - 2, seamHw * 2 + 1, 3);

      // Razor-thin vertical Determination light-needles straining upward before ripping open!
      const needleOffsets = [-9, -4, 0, 5, 10];
      for (let ni = 0; ni < needleOffsets.length; ni++) {
        const nx = fx + Math.round(needleOffsets[ni] * charge * pinch) + jitter;
        const maxNeedleH = ni === 2 ? 42 : ni === 1 || ni === 3 ? 26 : 15;
        const pulse = 0.65 + 0.35 * Math.sin(this.clock * 32 + ni * 1.9);
        const nh = Math.max(3, Math.round(maxNeedleH * charge * pulse * pinch));
        ctx.fillStyle = ni === 2 ? '#FFFFFF' : '#67E8F9';
        ctx.fillRect(nx, groundPy - nh, ni === 2 ? 2 : 1, nh);
      }
      return;
    }

    // Phase B (0.73s .. 6.85s): VIOLENT RIP-OPEN -> Colossal Roaring Dark Fountain -> Fade to Summon The Titan!
    const fountainAlpha = this.engine.getDarkFountainFadeAlpha();
    if (fountainAlpha <= 0.01) return;

    const sinceRip = age - ripSec;
    // Vertical beam blasts from groundPy to y=0 in 0.11s (0.73s -> 0.84s)!
    const verticalReach = Math.min(1, sinceRip / 0.11);
    const topPy = Math.max(0, Math.round(groundPy * (1 - verticalReach)));

    // Horizontal width rips open fast at 0.73s..0.95s, hitting full colossal width on the 1.45s audio peak!
    const fastTear = Math.min(1, sinceRip / 0.22);
    const fullCrescendo = Math.min(1, sinceRip / 0.72);
    const eruptionScale = 0.06 + 0.72 * Math.pow(fastTear, 0.55) + 0.22 * fullCrescendo;

    // Subtle breathing surge aligned with the MP3's roaring geyser waves
    const audioPulse = 1 + 0.05 * Math.sin(sinceRip * 8.4);
    const condenseScale = 0.68 + 0.32 * fountainAlpha;
    const maxHalfW = Math.max(
      4,
      Math.round(stagePw * 0.25 * eruptionScale * condenseScale * audioPulse)
    );

    ctx.save();
    ctx.globalAlpha = fountainAlpha;

    // 1. Colossal Surging Deltarune Dark Fountain Pillar (groundPy -> topPy)!
    for (let y = topPy; y <= groundPy + 1; y++) {
      const v = 1 - y / Math.max(1, groundPy); // 0 at ground, 1 at top of sky
      const wave1 = Math.sin(y * 0.11 - this.clock * 14) * 5.5 * fastTear;
      const wave2 = Math.cos(y * 0.065 - this.clock * 9.5) * 4.0 * fastTear;
      const flare = 0.82 + v * 0.58 + (y > groundPy - 12 ? (12 - (groundPy - y)) * 0.05 : 0);
      const hw = Math.max(
        3,
        Math.round(maxHalfW * flare + Math.sin(y * 0.16 - this.clock * 12) * 3 * fastTear)
      );
      const cx = Math.round(fx + (wave1 + wave2) * 0.6);

      // Outer billowing pitch-black shadow smoke & deep violet rim
      ctx.fillStyle = '#030308';
      ctx.fillRect(cx - hw - 6, y, hw * 2 + 13, 1);
      ctx.fillStyle = (y + Math.floor(this.clock * 18)) % 3 === 0 ? '#4C1D95' : '#1E1B4B';
      ctx.fillRect(cx - hw - 2, y, hw * 2 + 5, 1);

      // Broad iridescent Dark-Fountain cobalt / teal / deep-cyan curtains
      ctx.fillStyle = (y + Math.floor(this.clock * 22)) % 4 < 2 ? '#0284C7' : '#0D9488';
      ctx.fillRect(cx - hw + 4, y, Math.max(2, hw * 2 - 7), 1);

      const innerHw = Math.max(2, Math.round(hw * 0.62));
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(cx - innerHw, y, innerHw * 2 + 1, 1);

      const brightHw = Math.max(2, Math.round(hw * 0.44));
      ctx.fillStyle = '#67E8F9';
      ctx.fillRect(cx - brightHw, y, brightHw * 2 + 1, 1);

      // Blinding white Determination Fountain core (flashes extra wide right on the 0.73s rip-open)!
      const coreRatio = sinceRip < 0.35 ? 0.52 - sinceRip * 0.6 : 0.28 * fountainAlpha;
      const coreHw = Math.max(2, Math.round(hw * coreRatio));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - coreHw, y, coreHw * 2 + 1, 1);
    }

    // 2. Massive ground fissure light-spill & rising Dark-Fountain sparkles!
    const baseGlowHw = Math.round(maxHalfW * 0.92);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fx - Math.round(baseGlowHw * 0.7), groundPy - 1, Math.round(baseGlowHw * 1.4), 2);
    ctx.fillStyle = '#67E8F9';
    ctx.fillRect(fx - baseGlowHw, groundPy, baseGlowHw * 2, 1);

    for (let i = 0; i < 36; i++) {
      const u = (this.clock * 0.58 + i * 0.137) % 1;
      const py = Math.round(groundPy * (1 - u));
      if (py < topPy) continue;
      const spread = maxHalfW * (0.75 + u * 0.65);
      const px = Math.round(fx + Math.sin(this.clock * 3.1 + i * 2.17) * spread);
      const sz = i % 3 === 0 ? 3 : 2;
      ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#67E8F9' : '#030308';
      ctx.fillRect(px, py, sz, sz);
    }

    ctx.restore();
  }

  private drawShootingStar(
    ctx: CanvasRenderingContext2D,
    stagePw: number,
    groundPy: number,
    trailCol: string
  ): void {
    const cycle = (this.clock * 0.14) % 1;
    if (cycle > 0.11) return;
    const u = cycle / 0.11;
    const sx = Math.round(stagePw * (0.14 + u * 0.68));
    const sy = Math.round(groundPy * (0.12 + u * 0.22));
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i < 2 ? '#FFFFFF' : trailCol;
      if (i > 5 && i % 2 === 1) continue;
      ctx.fillRect(sx - i * 2, sy - i, i === 0 ? 2 : 1, 1);
    }
  }

  private drawBiomeLandmarks(
    ctx: CanvasRenderingContext2D,
    pw: number,
    groundPy: number,
    biomeId: string,
    accentCol: string
  ): void {
    if (biomeId === 'whispering_woods') {
      // Towering pixel pines along the woodland horizon
      ctx.fillStyle = '#071510';
      for (let tx = 14; tx < pw; tx += 26) {
        const th = 14 + ((tx * 7) % 12);
        ctx.fillRect(tx, groundPy - th, 2, th);
        for (let tier = 0; tier < 3; tier++) {
          const tw = 8 - tier * 2;
          const ty = groundPy - th + tier * 4;
          ctx.fillRect(tx + 1 - Math.floor(tw / 2), ty, tw, 3);
        }
      }
    } else if (biomeId === 'sunken_crypt') {
      // Ruined catacomb pillars & Gothic arches
      ctx.fillStyle = '#120C22';
      for (let px = 22; px < pw; px += 44) {
        const ph = 18 + ((px * 3) % 8);
        ctx.fillRect(px, groundPy - ph, 4, ph);
        ctx.fillRect(px + 14, groundPy - ph + 3, 4, ph - 3);
        ctx.fillRect(px - 1, groundPy - ph - 2, 20, 3);
        if (Math.floor(this.clock * 3 + px) % 2 === 0) {
          ctx.fillStyle = accentCol;
          ctx.fillRect(px + 8, groundPy - ph + 3, 2, 2);
          ctx.fillStyle = '#120C22';
        }
      }
    } else if (biomeId === 'molten_caldera') {
      // Glowing molten lava veins pulsing down volcanic ridges
      const glow = Math.floor(this.clock * 4) % 2 === 0 ? '#F97316' : '#FACC15';
      ctx.fillStyle = glow;
      for (let vx = 28; vx < pw; vx += 48) {
        for (let s = 0; s < 9; s++) {
          const ox = Math.round(Math.sin(s * 0.9 + vx) * 2);
          ctx.fillRect(vx + ox, groundPy - 11 + s, 2, 1);
        }
      }
    } else if (biomeId === 'frostpeak') {
      // Crystalline rime spires catching icy highlights
      for (let ix = 20; ix < pw; ix += 36) {
        const ih = 15 + ((ix * 5) % 11);
        ctx.fillStyle = '#0B2239';
        for (let y = 0; y < ih; y++) {
          const w = Math.max(1, Math.ceil(((ih - y) / ih) * 6));
          ctx.fillRect(ix - Math.floor(w / 2), groundPy - y - 1, w, 1);
        }
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(ix, groundPy - ih, 1, Math.floor(ih * 0.65));
      }
    } else if (biomeId === 'abyssal_trench') {
      // Deep-sea trench spires with bioluminescent nodes
      for (let kx = 18; kx < pw; kx += 34) {
        const kh = 12 + ((kx * 11) % 12);
        ctx.fillStyle = '#041524';
        ctx.fillRect(kx, groundPy - kh, 3, kh);
        ctx.fillRect(kx - 3, groundPy - Math.floor(kh * 0.65), 3, 2);
        ctx.fillStyle = accentCol;
        ctx.fillRect(kx + 1, groundPy - kh, 1, 2);
      }
    } else if (biomeId === 'brass_foundry') {
      // Clockwork bastion towers & toothed gear silhouettes
      ctx.fillStyle = '#1A1209';
      for (let bx = 26; bx < pw; bx += 52) {
        ctx.fillRect(bx, groundPy - 20, 10, 20);
        ctx.fillRect(bx - 2, groundPy - 22, 3, 3);
        ctx.fillRect(bx + 4, groundPy - 22, 3, 3);
        ctx.fillRect(bx + 9, groundPy - 22, 3, 3);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(bx + 4, groundPy - 14, 2, 3);
        ctx.fillStyle = '#1A1209';
      }
    } else if (biomeId === 'astral_sanctum') {
      // Levitating Astral Monoliths gently bobbing in the rift sky
      for (let mx = 30; mx < pw; mx += 54) {
        const bob = Math.round(Math.sin(this.clock * 2 + mx) * 2);
        const my = groundPy - 28 + bob;
        ctx.fillStyle = '#140F38';
        ctx.fillRect(mx - 2, my - 5, 5, 10);
        ctx.fillRect(mx - 1, my - 7, 3, 14);
        ctx.fillStyle = accentCol;
        ctx.fillRect(mx, my - 2, 1, 4);
      }
    }
  }

  private drawPixelSkyMeteor(ctx: CanvasRenderingContext2D, meteor: SkyCacheMeteor): void {
    const px = Math.round(meteor.x / PIXEL_SCALE);
    const py = Math.round(meteor.y / PIXEL_SCALE);
    const dir = meteor.vx >= 0 ? 1 : -1;
    const pulse = Math.floor(this.clock * 10) % 2;

    // Sparkling comet tail
    for (let t = 1; t <= 6; t++) {
      const tx = px - dir * t * 3;
      const ty = py - Math.round((meteor.vy / Math.max(1, Math.abs(meteor.vx))) * t * 3);
      ctx.fillStyle = t <= 2 ? '#FFFFFF' : meteor.color;
      ctx.fillRect(tx, ty + ((t + pulse) % 2 === 0 ? 0 : -1), t <= 3 ? 2 : 1, t <= 3 ? 2 : 1);
    }

    // Faceted 16-bit Star-Crystal Cache
    const r = 6 + pulse;
    ctx.fillStyle = OUTLINE;
    for (let dy = -r - 1; dy <= r + 1; dy++) {
      const span = r + 1 - Math.abs(dy);
      ctx.fillRect(px - span, py + dy, span * 2 + 1, 1);
    }
    ctx.fillStyle = meteor.color;
    for (let dy = -r; dy <= r; dy++) {
      const span = r - Math.abs(dy);
      ctx.fillRect(px - span, py + dy, span * 2 + 1, 1);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillRect(px - r + 1, py, r * 2 - 1, 1);
    ctx.fillRect(px, py - r + 1, 1, r * 2 - 1);
  }

  private drawPixelBossOrb(ctx: CanvasRenderingContext2D, orb: BossOrb): void {
    const px = Math.round(orb.x / PIXEL_SCALE);
    const py = Math.round(orb.y / PIXEL_SCALE);
    const r = Math.max(4, Math.round(orb.radius / PIXEL_SCALE));

    if (orb.parried) {
      // Blazing deflected speed streak back toward the Boss!
      const speed = Math.max(1, Math.hypot(orb.vx, orb.vy));
      const ux = orb.vx / speed;
      const uy = orb.vy / speed;
      for (let s = 1; s <= 5; s++) {
        const tx = Math.round(px - ux * s * 3);
        const ty = Math.round(py - uy * s * 3);
        ctx.fillStyle = orb.isGrayKnightProjectile
          ? s <= 2
            ? '#E2E8F0'
            : '#94A3B8'
          : s <= 2
            ? '#FEF08A'
            : '#38BDF8';
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
      }
    } else if (orb.isDarkProjectile) {
      // Trailing dark-flame motes behind The Titan's & Roaring Knight's projectiles!
      const speed = Math.max(1, Math.hypot(orb.vx, orb.vy));
      const ux = orb.vx / speed;
      const uy = orb.vy / speed;
      for (let s = 1; s <= 3; s++) {
        const tx = Math.round(px - ux * s * 3);
        const ty = Math.round(py - uy * s * 3);
        ctx.fillStyle = orb.isGrayKnightProjectile
          ? s % 2 === 1
            ? '#CBD5E1'
            : '#64748B'
          : s % 2 === 1
            ? '#FFFFFF'
            : '#38BDF8';
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
        ctx.fillStyle = '#030308';
        ctx.fillRect(tx, ty, 1, 1);
      }
    }

    const pulse = Math.floor(this.clock * 14 + orb.age * 10) % 2;
    const rad = r + pulse;

    if (orb.isDarkProjectile && !orb.parried) {
      // Deltarune Dark-Star spike thorns rotating around the abyssal core!
      ctx.fillStyle = orb.color;
      if (pulse === 0) {
        ctx.fillRect(px - rad - 2, py, rad * 2 + 5, 1);
        ctx.fillRect(px, py - rad - 2, 1, rad * 2 + 5);
      } else {
        for (let k = -rad - 1; k <= rad + 1; k++) {
          ctx.fillRect(px + k, py + k, 1, 1);
          ctx.fillRect(px + k, py - k, 1, 1);
        }
      }
    }

    for (let y = -rad - 1; y <= rad + 1; y++) {
      for (let x = -rad - 1; x <= rad + 1; x++) {
        const d = Math.hypot(x, y);
        if (d <= rad * 0.52) {
          ctx.fillStyle = orb.coreColor;
          ctx.fillRect(px + x, py + y, 1, 1);
        } else if (d <= rad - 0.25) {
          ctx.fillStyle = orb.color;
          ctx.fillRect(px + x, py + y, 1, 1);
        } else if (d <= rad + 0.9) {
          ctx.fillStyle = orb.isDarkProjectile ? '#020205' : OUTLINE;
          ctx.fillRect(px + x, py + y, 1, 1);
        }
      }
    }
  }

  private drawZenithBoomerangWave(
    ctx: CanvasRenderingContext2D,
    wave: ZenithBoomerangWave
  ): void {
    // Ported directly from /Terraria/src/entities/projectiles.ts (zenith_arc),
    // scaled cleanly to our PIXEL_SCALE = 3 arena canvas with 'lighter' additive glow!
    const sx = wave.x / PIXEL_SCALE;
    const sy = wave.y / PIXEL_SCALE;

    // 1. Draw glowing 12-point elliptical motion ribbon trail (outer color ribbon + bright accent core)
    if (wave.history.length > 1) {
      ctx.beginPath();
      ctx.moveTo(wave.history[0].x / PIXEL_SCALE, wave.history[0].y / PIXEL_SCALE);
      for (let k = 1; k < wave.history.length; k++) {
        ctx.lineTo(wave.history[k].x / PIXEL_SCALE, wave.history[k].y / PIXEL_SCALE);
      }
      ctx.lineTo(sx, sy);

      ctx.strokeStyle = wave.color;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.45;
      ctx.stroke();

      ctx.strokeStyle = wave.accentColor;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
    }

    // 2. Glowing legendary sword blade silhouette at the leading head!
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(wave.headingAngle);
    ctx.fillStyle = wave.color;
    ctx.fillRect(-5.5, -1.5, 11, 3);
    ctx.fillStyle = wave.accentColor;
    ctx.fillRect(-4, -0.75, 8.5, 1.5);
    ctx.restore();
  }

  private drawStardustGuardian(ctx: CanvasRenderingContext2D): void {
    const g = this.engine.stardustGuardian;
    if (!g.active || g.spawnAlpha <= 0.02) return;

    const pack = getStardustGuardianSprites();
    const isBarrage = g.mode === 'barrage';
    const animRate = isBarrage ? 18 : 3.4;
    const frameIdx: 0 | 1 = Math.floor(this.clock * animRate) % 2 === 0 ? 0 : 1;
    const mainSprite = isBarrage ? pack.barrage[frameIdx] : pack.idle[frameIdx];

    const gx = Math.round(g.x / PIXEL_SCALE);
    const gy = Math.round(g.y / PIXEL_SCALE);
    const halfW = Math.floor(mainSprite.width / 2);
    const halfH = Math.floor(mainSprite.height / 2);

    // 1. Translucent Stand dash afterimages when rushing toward an enemy!
    for (const aft of g.afterimages) {
      const aAlpha = Math.max(0, (1 - aft.age / 0.18) * 0.34 * g.spawnAlpha);
      if (aAlpha <= 0.02) continue;
      const spr = aft.isBarrage ? pack.barrage[0] : pack.idle[0];
      ctx.save();
      ctx.globalAlpha = aAlpha;
      ctx.translate(Math.round(aft.x / PIXEL_SCALE), Math.round(aft.y / PIXEL_SCALE));
      if (aft.facingDir < 0) ctx.scale(-1, 1);
      ctx.drawImage(spr, -halfW, -halfH);
      ctx.restore();
    }

    // 2. Soft celestial cyan/gold Stardust aura motes orbiting the Guardian
    ctx.save();
    ctx.globalAlpha = 0.72 * g.spawnAlpha;
    for (let i = 0; i < 4; i++) {
      const ang = this.clock * 3.1 + i * (Math.PI * 0.5);
      const mx = gx + Math.round(Math.cos(ang) * 15);
      const my = gy + Math.round(Math.sin(ang * 1.3) * 19);
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#67E8F9';
      ctx.fillRect(mx, my, 1, 1);
      if ((i + Math.floor(this.clock * 8)) % 2 === 0) {
        ctx.fillRect(mx - 1, my, 3, 1);
        ctx.fillRect(mx, my - 1, 1, 3);
      }
    }
    ctx.restore();

    // 3. Main spectral Stardust Guardian body (arms folded in guard, rapid punch thrusts in barrage!)
    ctx.save();
    ctx.globalAlpha = 0.86 * g.spawnAlpha;
    ctx.translate(gx, gy);
    if (g.facingDir < 0) ctx.scale(-1, 1);
    ctx.drawImage(mainSprite, -halfW, -halfH);
    ctx.restore();

    // 4. Rapid-fire ORA-ORA translucent astral energy fists (additive 'lighter' glow!)
    if (g.fists.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const f of g.fists) {
        const t = f.life / f.maxLife;
        if (t >= 1) continue;
        const fistSpr = f.isGoldAccent ? pack.fists[1] : pack.fists[0];
        ctx.save();
        ctx.globalAlpha = (1 - t * 0.75) * 0.78 * g.spawnAlpha;
        ctx.translate(Math.round(f.x / PIXEL_SCALE), Math.round(f.y / PIXEL_SCALE));
        ctx.rotate(f.angle);
        ctx.drawImage(fistSpr, -9, -5);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  private drawPixelLightningBolt(ctx: CanvasRenderingContext2D, bolt: LightningBolt): void {
    const t = bolt.life / bolt.maxLife;
    if (t >= 1 || bolt.points.length < 2) return;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * 0.85);
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? OUTLINE : pass === 1 ? bolt.color : '#FFFFFF';
      const sz = pass === 0 ? 3 : pass === 1 ? 2 : 1;
      const off = Math.floor(sz / 2);

      for (let i = 0; i < bolt.points.length - 1; i++) {
        const x0 = bolt.points[i].x / PIXEL_SCALE;
        const y0 = bolt.points[i].y / PIXEL_SCALE;
        const x1 = bolt.points[i + 1].x / PIXEL_SCALE;
        const y1 = bolt.points[i + 1].y / PIXEL_SCALE;
        const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let s = 0; s <= steps; s++) {
          const px = Math.round(x0 + ((x1 - x0) * s) / steps);
          const py = Math.round(y0 + ((y1 - y0) * s) / steps);
          ctx.fillRect(px - off, py - off, sz, sz);
        }
      }
    }
    ctx.restore();
  }

  private drawPixelMountains(
    ctx: CanvasRenderingContext2D,
    pw: number,
    groundPy: number,
    farCol: string,
    nearCol: string
  ): void {
    ctx.fillStyle = farCol;
    for (let x = 0; x < pw; x += 2) {
      const h =
        16 +
        Math.floor(Math.abs(Math.sin(x * 0.035) * 24 + Math.cos(x * 0.08) * 10));
      ctx.fillRect(x, groundPy - h, 2, h);
    }
    ctx.fillStyle = nearCol;
    for (let x = 0; x < pw; x += 2) {
      const h =
        8 +
        Math.floor(Math.abs(Math.cos(x * 0.05 + 1.2) * 15 + Math.sin(x * 0.11) * 6));
      ctx.fillRect(x, groundPy - h, 2, h);
    }
  }

  private drawPixelPedestal(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    runeCol: string
  ): void {
    // Stepped stone altar slabs
    const w1 = rx * 2;
    const w2 = Math.round(rx * 1.65);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - rx - 1, cy + 1, w1 + 2, 9);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx - rx, cy + 2, w1, 7);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - rx, cy + 2, w1, 2);

    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - Math.floor(w2 / 2) - 1, cy - 3, w2 + 2, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - Math.floor(w2 / 2), cy - 2, w2, 4);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(cx - Math.floor(w2 / 2), cy - 2, w2, 1);

    // Pulsing pixel rune dashes on pedestal top!
    const pulse = Math.floor(this.clock * 4) % 2 === 0;
    ctx.fillStyle = pulse ? '#FFFFFF' : runeCol;
    for (let dx = -Math.floor(w2 * 0.38); dx <= Math.floor(w2 * 0.38); dx += 5) {
      ctx.fillRect(cx + dx, cy - 1, 3, 1);
    }
  }

  private drawPixelShadow(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number
  ): void {
    ctx.fillStyle = OUTLINE;
    for (let y = -ry; y <= ry; y++) {
      const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5))));
      for (let x = -span; x <= span; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  }

  private drawSplitPixelGhost(
    ctx: CanvasRenderingContext2D,
    monster: MonsterInstance,
    px: number,
    py: number,
    pr: number,
    progress: number,
    slashAngle: number
  ): void {
    if (progress > 0.7 && Math.floor(progress * 24) % 2 === 0) return;
    let sprite: HTMLCanvasElement;
    if (monster.isRoaringKnight) {
      const kPack = getKnightBattleIdleSprites();
      sprite = monster.hitFlash > 0 && progress < 0.25 ? kPack.flash : kPack.normal;
    } else {
      const pack = getMonsterPixelSprites(monster);
      sprite = monster.hitFlash > 0 && progress < 0.25 ? pack.flash[0] : pack.frames[0];
    }
    const size = Math.max(12, Math.round(pr * 2.1 * monster.scale));
    const sep = Math.round(progress * 16);
    const nx = Math.round(-Math.sin(slashAngle) * sep);
    const ny = Math.round(Math.cos(slashAngle) * sep);

    // Top half & bottom half cleaved apart cleanly!
    const halfH = Math.floor(sprite.height / 2);
    const drawHalfH = Math.floor(size / 2);

    ctx.drawImage(
      sprite,
      0,
      0,
      sprite.width,
      halfH,
      Math.round(px - size / 2 + nx),
      Math.round(py - size / 2 - Math.abs(ny)),
      size,
      drawHalfH
    );
    ctx.drawImage(
      sprite,
      0,
      halfH,
      sprite.width,
      sprite.height - halfH,
      Math.round(px - size / 2 - nx),
      Math.round(py - size / 2 + drawHalfH + Math.abs(ny)),
      size,
      size - drawHalfH
    );
  }

  private drawPixelWeakSpot(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number
  ): void {
    const expand = Math.floor(this.clock * 6) % 2;
    const rad = r + expand;
    this.drawPixelCircleOutline(ctx, cx, cy, rad + 1, OUTLINE);
    this.drawPixelCircleOutline(ctx, cx, cy, rad, '#FF3366');

    // Corner pixel brackets + yellow bullseye pixel!
    ctx.fillStyle = '#FFE44D';
    ctx.fillRect(cx - rad - 2, cy, 3, 1);
    ctx.fillRect(cx + rad, cy, 3, 1);
    ctx.fillRect(cx, cy - rad - 2, 1, 3);
    ctx.fillRect(cx, cy + rad, 1, 3);
    ctx.fillRect(cx - 1, cy - 1, 3, 3);
  }

  private drawPixelCircleOutline(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    color: string
  ): void {
    if (r <= 0) return;
    ctx.fillStyle = color;
    let x = r;
    let y = 0;
    let err = 1 - x;
    while (x >= y) {
      ctx.fillRect(cx + x, cy + y, 1, 1);
      ctx.fillRect(cx + y, cy + x, 1, 1);
      ctx.fillRect(cx - y, cy + x, 1, 1);
      ctx.fillRect(cx - x, cy + y, 1, 1);
      ctx.fillRect(cx - x, cy - y, 1, 1);
      ctx.fillRect(cx - y, cy - x, 1, 1);
      ctx.fillRect(cx + y, cy - x, 1, 1);
      ctx.fillRect(cx + x, cy - y, 1, 1);
      y++;
      if (err < 0) {
        err += 2 * y + 1;
      } else {
        x--;
        err += 2 * (y - x + 1);
      }
    }
  }

  private drawHeldCurveChargeRibbon(ctx: CanvasRenderingContext2D): void {
    const pts = this.engine.heldCurvePoints;
    const prog = this.engine.curveChargeProgress;
    const skin = this.engine.getEquippedSwordSkin();
    const ready = prog >= 1;

    ctx.save();
    ctx.globalAlpha = ready ? 0.92 : Math.min(0.8, 0.25 + prog * 0.55);
    const maxThick = ready ? 3 : prog > 0.5 ? 2 : 1;

    for (let i = 1; i < pts.length; i++) {
      const u = i / (pts.length - 1);
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const x0 = p0.x / PIXEL_SCALE;
      const y0 = p0.y / PIXEL_SCALE;
      const x1 = p1.x / PIXEL_SCALE;
      const y1 = p1.y / PIXEL_SCALE;
      const segSteps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      const sz = Math.max(1, Math.round(maxThick * (0.4 + 0.6 * u)));

      for (let s = 0; s <= segSteps; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / segSteps);
        const py = Math.round(y0 + ((y1 - y0) * s) / segSteps);
        ctx.fillStyle =
          ready && u > 0.35
            ? '#FFFFFF'
            : u > 0.35
              ? skin.slashColor
              : skin.slashGlow;
        ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
      }
    }
    ctx.restore();
  }

  private drawPixelSlashArc(ctx: CanvasRenderingContext2D, arc: SlashArc): void {
    const t = arc.life / arc.maxLife;
    if (t >= 1) return;

    const fadeT = Math.max(0, (t - 0.12) / 0.88);
    const alpha = Math.max(0, Math.pow(1 - fadeT, 1.15));
    if (alpha <= 0.02) return;

    const bw = this.slashBufCanvas.width;
    const bh = this.slashBufCanvas.height;
    const bctx = this.slashBufCtx;
    bctx.clearRect(0, 0, bw, bh);

    if (arc.isGrandCurve && arc.curvePoints && arc.curvePoints.length >= 4) {
      this.drawCustomCurveSlash(bctx, arc, t);
    } else {
      const cx = Math.round(arc.x / PIXEL_SCALE);
      const cy = Math.round(arc.y / PIXEL_SCALE);
      const halfLen = Math.round((arc.length / PIXEL_SCALE) * 0.5);
      const bow = Math.round(
        (arc.isHeavenly ? 10 : arc.isGrandCurve ? arc.length * 0.34 : arc.length * 0.2) / PIXEL_SCALE
      );
      const maxThick = Math.max(1, Math.round((arc.thickness / PIXEL_SCALE) * (1 - t * 0.35)));
      const forwardDrift = t * (arc.isGrandCurve ? 4.5 : 2.0);

      const cos = Math.cos(arc.angle);
      const sin = Math.sin(arc.angle);
      const steps = Math.max(16, halfLen * 2);

      for (let pass = 0; pass < 4; pass++) {
        bctx.fillStyle =
          pass === 0
            ? OUTLINE
            : pass === 1
              ? arc.glow
              : pass === 2
                ? arc.color
                : '#FFFFFF';

        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * 2 - 1; // -1 .. +1
          if (pass === 3 && Math.abs(u) > 0.75) continue;

          const taper = Math.max(0, 1 - u * u);
          if (taper <= 0.04) continue;

          const lx = u * halfLen;
          const ly = -taper * bow - forwardDrift;

          const wx = Math.round(cx + lx * cos - ly * sin);
          const wy = Math.round(cy + lx * sin + ly * cos);
          const sz =
            pass === 0
              ? Math.max(1, Math.ceil(maxThick * taper) + 2)
              : pass === 1
                ? Math.max(1, Math.ceil(maxThick * taper) + 1)
                : pass === 2
                  ? Math.max(1, Math.ceil(maxThick * taper))
                  : Math.max(1, Math.floor(maxThick * taper * 0.55));
          const off = Math.floor(sz / 2);
          bctx.fillRect(wx - off, wy - off, sz, sz);
        }
      }
    }

    // Composite the flat pixel slash layer ONCE with true smooth alpha fade!
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.slashBufCanvas, 0, 0);
    ctx.restore();
  }

  private drawCustomCurveSlash(
    bctx: CanvasRenderingContext2D,
    arc: SlashArc,
    t: number
  ): void {
    const pts = arc.curvePoints!;
    const maxHalfW = Math.max(0.8, ((arc.thickness / PIXEL_SCALE) * 0.5) * (1 - t * 0.35));

    // Convert to pixel-canvas coordinates & compute centroid for outward wave drift
    const pxPts = pts.map((p) => ({ x: p.x / PIXEL_SCALE, y: p.y / PIXEL_SCALE }));
    let cx = 0;
    let cy = 0;
    for (const p of pxPts) {
      cx += p.x;
      cy += p.y;
    }
    cx /= pxPts.length;
    cy /= pxPts.length;

    const samples: Array<{ x: number; y: number; nx: number; ny: number; u: number }> = [];
    let totalLen = 0;
    const segLens: number[] = [];
    for (let i = 0; i < pxPts.length - 1; i++) {
      const l = Math.hypot(pxPts[i + 1].x - pxPts[i].x, pxPts[i + 1].y - pxPts[i].y);
      segLens.push(l);
      totalLen += l;
    }
    if (totalLen < 2) return;

    let outwardVote = 0;
    for (let i = 0; i < pxPts.length - 1; i++) {
      const p0 = pxPts[i];
      const p1 = pxPts[i + 1];
      const segLen = segLens[i];
      if (segLen < 0.01) continue;
      const tx = (p1.x - p0.x) / segLen;
      const ty = (p1.y - p0.y) / segLen;
      const midX = (p0.x + p1.x) * 0.5;
      const midY = (p0.y + p1.y) * 0.5;
      outwardVote += -ty * (midX - cx) + tx * (midY - cy);
    }
    const normalSign = outwardVote >= 0 ? 1 : -1;

    let distSoFar = 0;
    for (let i = 0; i < pxPts.length - 1; i++) {
      const p0 = pxPts[i];
      const p1 = pxPts[i + 1];
      const segLen = segLens[i];
      if (segLen < 0.01) continue;

      const tx = (p1.x - p0.x) / segLen;
      const ty = (p1.y - p0.y) / segLen;
      const nx = -ty * normalSign;
      const ny = tx * normalSign;

      const subSteps = Math.max(1, Math.ceil(segLen / 0.6));
      for (let s = 0; s < subSteps; s++) {
        const frac = s / subSteps;
        const u = (distSoFar + segLen * frac) / totalLen;
        const drift = t * 2.0;
        samples.push({
          x: p0.x + (p1.x - p0.x) * frac + nx * drift,
          y: p0.y + (p1.y - p0.y) * frac + ny * drift,
          nx,
          ny,
          u,
        });
      }
      distSoFar += segLen;
    }

    for (let pass = 0; pass < 4; pass++) {
      bctx.fillStyle =
        pass === 0
          ? OUTLINE
          : pass === 1
            ? arc.glow
            : pass === 2
              ? arc.color
              : '#FFFFFF';

      for (let i = 0; i < samples.length; i++) {
        const smp = samples[i];
        const taper = Math.pow(Math.sin(Math.min(1, Math.max(0, smp.u)) * Math.PI), 0.72);
        if (taper <= 0.04) continue;
        if (pass === 3 && taper < 0.35) continue;

        const hw =
          pass === 0
            ? maxHalfW * taper + 1.2
            : pass === 1
              ? maxHalfW * taper + 0.55
              : pass === 2
                ? Math.max(0.35, maxHalfW * taper - 0.15)
                : Math.max(0.2, maxHalfW * taper * 0.42);

        const ribSteps = Math.max(1, Math.ceil(hw * 2.4));
        for (let r = -ribSteps; r <= ribSteps; r++) {
          const offset = (r / ribSteps) * hw;
          const rx = Math.round(smp.x + smp.nx * offset);
          const ry = Math.round(smp.y + smp.ny * offset);
          bctx.fillRect(rx, ry, 1, 1);
        }
      }
    }
  }

  private drawPixelCoin(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    groundPy: number,
    isGem: boolean,
    collected: boolean
  ): void {
    if (!collected) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(px - 2, groundPy + 1, 5, 1);
    }

    const spinFrame = Math.floor(this.clock * 10 + px) % 4;
    const w = spinFrame === 1 || spinFrame === 3 ? 3 : spinFrame === 2 ? 2 : 5;
    const h = 5;
    const x0 = px - Math.floor(w / 2);
    const y0 = py - 2;

    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
    ctx.fillStyle = isGem ? '#17C8FF' : '#FFB30F';
    ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = isGem ? '#FFFFFF' : '#FFE44D';
    ctx.fillRect(x0, y0, Math.max(1, w - 1), 2);
  }

  // =========================================================================
  // 16-BIT PIXEL LITTLE SWORD MOUSE CURSOR OVERLAY
  // =========================================================================

  private renderPixelSwordCursor(): void {
    const ctx = this.cursorCtx;
    ctx.imageSmoothingEnabled = false;
    const pw = this.cursorCanvas.width;
    const ph = this.cursorCanvas.height;
    ctx.clearRect(0, 0, pw, ph);

    if (!this.engine.cursorVisible) return;

    const skin = this.engine.getEquippedSwordSkin();
    const sprite = getSwordPixelSprite(skin);
    const tipPx = Math.round(this.engine.cursorX / PIXEL_SCALE);
    const tipPy = Math.round(this.engine.cursorY / PIXEL_SCALE);

    // 1. Pixel-Block Ribbon Trail following the sword tip (with smooth quick fade)!
    const trail = this.engine.cursorTrail;
    for (let i = 0; i < trail.length; i++) {
      const pt = trail[i];
      if (pt.age > 0.1) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - pt.age / 0.1);
      const tx = Math.round(pt.x / PIXEL_SCALE);
      const ty = Math.round(pt.y / PIXEL_SCALE);
      const sz = pt.age < 0.04 ? 2 : 1;
      ctx.fillStyle = pt.age < 0.03 ? '#FFFFFF' : skin.slashColor;
      ctx.fillRect(tx, ty, sz, sz);
      ctx.restore();
    }

    // 2. Render 28x28 Pixel Sword Sprite + Spinning Cyclone / Swing Afterimages!
    const sp = this.engine.swingProgress;
    const half = Math.floor(sprite.width / 2);
    const pivot = skin.shape === 'dirk' ? 14 : 18;
    const isZenith = skin.shape === 'zenith';
    const componentSkins = isZenith ? SWORD_SKINS.filter((s) => s.shape !== 'zenith') : [];

    ctx.save();
    ctx.translate(tipPx, tipPy);

    if (this.engine.swordSpinActive) {
      const spinAng = this.engine.swordSpinAngle;
      const dir = this.engine.swordSpinDir;

      // Pixel cyclone slash ring whirling around cursor!
      for (let b = 0; b < 2; b++) {
        const base = spinAng + b * Math.PI;
        for (let s = 0; s < 14; s++) {
          const u = s / 13;
          const a = base - dir * u * 1.9;
          const rx = Math.round(Math.cos(a) * 15);
          const ry = Math.round(Math.sin(a) * 15);
          ctx.fillStyle = u < 0.22 ? '#FFFFFF' : u < 0.65 ? skin.slashColor : skin.slashGlow;
          const sz = u < 0.45 ? 2 : 1;
          ctx.fillRect(rx - Math.floor(sz / 2), ry - Math.floor(sz / 2), sz, sz);
        }
      }

      // 3 spinning afterimage swords around center (Zenith flings its 12 component swords!)
      const lags = [0.95, 0.6, 0.3];
      for (let li = 0; li < lags.length; li++) {
        const lag = lags[li];
        const ghostSprite =
          isZenith && componentSkins.length > 0
            ? getSwordPixelSprite(
                componentSkins[(Math.floor(this.clock * 16) + li * 4) % componentSkins.length]
              )
            : sprite;
        ctx.save();
        ctx.globalAlpha = lag === 0.95 ? 0.32 : lag === 0.6 ? 0.48 : 0.65;
        ctx.rotate(spinAng - dir * lag);
        ctx.drawImage(ghostSprite, -half, -half);
        ctx.restore();
      }

      ctx.rotate(spinAng);
      ctx.drawImage(sprite, -half, -half);
      ctx.restore();
      return;
    }

    if (sp < 1) {
      let swingAngleOffset = 0;
      if (this.engine.swingIsFinisher) {
        // Full 360-degree whirlwind sword spin on every 5th-hit Finisher!
        swingAngleOffset = sp * Math.PI * 2 * this.engine.swingDir;
      } else {
        const arcSpan = this.engine.swingIsCrit ? 1.65 : 1.35;
        const slashCurve =
          sp < 0.58
            ? -0.65 + (sp / 0.58) * 1.55
            : 0.9 * (1 - (sp - 0.58) / 0.42);
        swingAngleOffset = slashCurve * arcSpan * this.engine.swingDir;
      }

      // Wide pixel crescent smear around cursor during swing (fades smoothly with swing)!
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - sp);
      ctx.fillStyle = skin.slashColor;
      for (let a = -6; a <= 6; a++) {
        const ang = -Math.PI * 0.75 + swingAngleOffset * 0.55 + a * 0.14;
        const sx = Math.round(14 + Math.cos(ang) * 17);
        const sy = Math.round(14 + Math.sin(ang) * 17);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();

      // Ghost Afterimage Swords fanning behind the blade (Zenith summons component swords!)
      const swingLags = isZenith ? [0.72, 0.48, 0.24] : [0.55, 0.28];
      for (let li = 0; li < swingLags.length; li++) {
        const lag = swingLags[li];
        const ghostSprite =
          isZenith && componentSkins.length > 0
            ? getSwordPixelSprite(
                componentSkins[
                  (this.engine.state.stats.totalSlashes * 3 + li * 4) % componentSkins.length
                ]
              )
            : sprite;
        ctx.save();
        ctx.globalAlpha = isZenith
          ? 0.34 + (swingLags.length - li) * 0.16
          : lag === 0.55
            ? 0.28
            : 0.48;
        ctx.translate(pivot, pivot);
        ctx.rotate(swingAngleOffset * (1 - lag));
        ctx.translate(-pivot, -pivot);
        ctx.drawImage(ghostSprite, -1, -1);
        ctx.restore();
      }

      // Main blade pivoted around hilt
      ctx.translate(pivot, pivot);
      ctx.rotate(swingAngleOffset);
      ctx.translate(-pivot, -pivot);
    }

    // Shadow Twin spectral blade trailing behind cursor when Shadow Twin boon is active!
    if (this.engine.activeBoons.shadow_clone > 0) {
      ctx.save();
      ctx.globalAlpha = 0.48;
      ctx.drawImage(sprite, 4, -5);
      ctx.restore();
    }

    // Offset (-1, -1) puts the exact pixel sword tip (1, 1) right on (tipPx, tipPy)!
    ctx.drawImage(sprite, -1, -1);

    // High-combo or Overcharge crackling pixel sparks along the blade!
    if (this.engine.comboCount >= 15 || this.engine.activeBoons.overcharge > 0) {
      const sparkStep = Math.floor(this.clock * 16) % 10;
      const sparkCol =
        this.engine.activeBoons.overcharge > 0 ? '#38BDF8' : skin.slashColor;
      ctx.fillStyle = sparkStep % 2 === 0 ? '#FFFFFF' : sparkCol;
      ctx.fillRect(sparkStep, sparkStep + 2, 2, 1);
      ctx.fillRect(sparkStep + 2, sparkStep, 1, 2);
    }

    // Animated 1-pixel specular glint sweeping up the sword blade!
    const glintPhase = (this.clock * 1.6) % 2.4;
    if (sp >= 1 && glintPhase < 0.55) {
      const gStep = Math.floor((1 - glintPhase / 0.55) * 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gStep - 1, gStep, 3, 1);
      ctx.fillRect(gStep, gStep - 1, 1, 3);
    }

    ctx.restore();
  }
}
