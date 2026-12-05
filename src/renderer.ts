import { getBiomeForStage } from './data';
import { GameEngine, ImpactFrameEvent } from './engine';
import { getMonsterPixelSprites, getSwordPixelSprite } from './sprites';
import { MonsterInstance, SlashArc } from './types';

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

    if (this.engine.monster && this.engine.monster.spawnAnim === 0) {
      this.engine.monster.x = Math.floor(stageWidth * 0.5);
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
    this.renderPixelArena(dt);
    this.renderPixelSwordCursor();
  }

  // =========================================================================
  // 16-BIT PIXEL ARENA RENDERER
  // =========================================================================

  private renderPixelArena(dt: number): void {
    const ctx = this.arenaCtx;
    ctx.imageSmoothingEnabled = false;

    const pw = this.arenaCanvas.width;
    const ph = this.arenaCanvas.height;
    const groundPy = Math.floor(this.engine.arena.groundY / PIXEL_SCALE);
    const stagePw = Math.floor(this.engine.arena.width / PIXEL_SCALE);
    const stageCenterPx = Math.round(this.engine.arena.monsterX / PIXEL_SCALE);
    const mr = Math.round(this.engine.arena.monsterRadius / PIXEL_SCALE);

    // Check for an active Sakuga Impact Frame!
    const impact = this.engine.getActiveImpactFrame();
    if (impact && impact.heavy) {
      this.renderHeavySakugaImpactFrame(ctx, pw, ph, stagePw, groundPy, mr, impact);
      this.engine.stepRenderedImpactFrame(dt);
      return;
    }

    const biome = getBiomeForStage(this.engine.state.stage);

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

    // Pixel Moon / Arcane Rift Orb behind battle stage
    this.drawPixelMoon(ctx, stageCenterPx, Math.floor(groundPy * 0.32), 18, biome.accentGlow);

    // 2. Stepped Pixel Mountain / Citadel Silhouettes
    this.drawPixelMountains(ctx, pw, groundPy, biome.skyTop, biome.groundBottom);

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

    // 4. Dying Split-in-Two Pixel Monster Ghosts!
    for (const ghost of this.engine.dyingGhosts) {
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

    // 5. Current Live Jumping 48x48 Pixel Monster / Boss!
    const m = this.engine.monster;
    if (m && m.hp > 0) {
      const frame: 0 | 1 = Math.floor(this.clock * 3.2) % 2 === 0 ? 0 : 1;
      const pop = 0.75 + 0.25 * Math.min(1, m.spawnAnim);
      const drawPx = Math.round((m.x + m.recoilX) / PIXEL_SCALE);
      const drawPy = Math.round((m.y + m.recoilY) / PIXEL_SCALE);
      const spriteSize = Math.round(mr * 2.1 * m.scale * pop);

      // Dynamic height-scaled ground shadow tracking the jumping monster!
      const restPy = Math.round(
        (this.engine.arena.groundY - this.engine.arena.monsterRadius * m.scale * 0.75) / PIXEL_SCALE
      );
      const airHeight = Math.max(0, restPy - drawPy);
      const shadowScale = Math.max(0.36, 1 - airHeight / 95);
      this.drawPixelShadow(
        ctx,
        drawPx,
        groundPy + 2,
        Math.round(spriteSize * 0.36 * shadowScale),
        Math.max(2, Math.round(4 * shadowScale))
      );

      const pack = getMonsterPixelSprites(m);
      const sprite =
        m.hitFlash > 0.45
          ? pack.flash[frame]
          : m.hurtTimer > 0
            ? pack.hurt
            : pack.frames[frame];

      const w = Math.round(spriteSize * (1 + m.squash));
      const h = Math.round(spriteSize * (1 - m.squash * 0.8));
      const airLean = m.inAir ? Math.max(-0.14, Math.min(0.14, m.vx * 0.00038)) : 0;

      ctx.save();
      ctx.translate(drawPx, drawPy);
      if (airLean !== 0) ctx.rotate(airLean);
      ctx.drawImage(sprite, Math.round(-w / 2), Math.round(-h / 2), w, h);
      ctx.restore();

      // Sizzling glowing sword cut scars across the monster's hide (quick smooth fade!)
      for (const wd of m.wounds) {
        const wt = wd.life / wd.maxLife;
        if (wt >= 1) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.pow(1 - wt, 1.25));
        const wx = Math.round(drawPx + wd.offsetX * mr);
        const wy = Math.round(drawPy + wd.offsetY * mr);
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
        const wx = Math.round(drawPx + ws.offsetX * mr);
        const wy = Math.round(drawPy + ws.offsetY * mr);
        const blinkOn = Math.floor(this.clock * 12) % 4 !== 0;
        if (blinkOn) {
          this.drawPixelWeakSpot(ctx, wx, wy, Math.max(6, Math.round(ws.radius / PIXEL_SCALE)));
        }
      }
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

    // 8b. Live Held Wide-Curve Charge Ribbon (shows your wide curve building up!)
    if (
      this.engine.isBladeHeld &&
      this.engine.curveChargeProgress > 0.14 &&
      this.engine.heldCurvePoints.length >= 3
    ) {
      this.drawHeldCurveChargeRibbon(ctx);
    }

    // 9. Pixel-Snapped Crescent Slash Arcs!
    for (const arc of this.engine.slashArcs) {
      this.drawPixelSlashArc(ctx, arc);
    }

    // Tactical contrast impact overlay on normal slashes!
    if (impact && !impact.heavy) {
      this.renderNormalImpactOverlay(ctx, pw, ph, mr, impact);
      this.engine.stepRenderedImpactFrame(dt);
    }

    // 10. Retro Pixel Boss / Unlock Banner
    if (this.engine.bannerTimer > 0) {
      const bx = Math.floor(stagePw * 0.5);
      const by = Math.max(48, Math.floor(ph * 0.265));
      const bw = Math.min(stagePw - 16, 210);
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

  private renderHeavySakugaImpactFrame(
    ctx: CanvasRenderingContext2D,
    pw: number,
    ph: number,
    stagePw: number,
    groundPy: number,
    mr: number,
    impact: ImpactFrameEvent
  ): void {
    ctx.save();
    // Classic 2-beat Anime Sakuga Impact Frame:
    // Beat 1 (opening flash): Stark White background + Pitch-Black silhouette!
    // Beat 2 (main hold): Pitch-Black void + Stark White silhouette & expanding speed-rays!
    const progress = Math.max(0, Math.min(1, impact.elapsed / Math.max(0.001, impact.duration)));
    const invertWhite = progress < 0.22;
    const bgCol = invertWhite ? '#F8FAFC' : '#090710';
    const fgCol = invertWhite ? '#090710' : '#FFFFFF';

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, pw, ph);

    ctx.fillStyle = fgCol;
    ctx.fillRect(2, groundPy, stagePw - 4, 2);
    ctx.fillRect(2, 2, stagePw - 4, 2);
    ctx.fillRect(2, ph - 4, stagePw - 4, 2);

    const ix = Math.round(impact.x / PIXEL_SCALE);
    const iy = Math.round(impact.y / PIXEL_SCALE);
    const mx = Math.round(impact.monster.x / PIXEL_SCALE);
    const my = Math.round(impact.monster.y / PIXEL_SCALE);
    const spriteSize = Math.round(mr * 2.15 * impact.monster.scale);

    // 16 stark pixel speed-rays shooting radially outward across the multi-frame hold!
    const rayPush = Math.round(progress * 14);
    ctx.fillStyle = fgCol;
    for (let r = 0; r < 16; r++) {
      const ang = (r / 16) * Math.PI * 2 + impact.angle * 0.35;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const startDist = (r % 2 === 0 ? 14 : 26) + rayPush;
      const endDist = r % 2 === 0 ? 220 : 165;
      const thick = r % 4 === 0 ? 2 : 1;
      for (let d = startDist; d <= endDist; d += 2) {
        const rx = Math.round(ix + ca * d);
        const ry = Math.round(iy + sa * d);
        if (rx < 0 || rx >= stagePw) continue;
        ctx.fillRect(rx, ry, thick, thick);
      }
    }

    // High-contrast Boss silhouette!
    const pack = getMonsterPixelSprites(impact.monster);
    ctx.drawImage(
      invertWhite ? pack.dark : pack.flash[0],
      Math.round(mx - spriteSize / 2),
      Math.round(my - spriteSize / 2),
      spriteSize,
      spriteSize
    );

    // Razor slash gap carved cleanly across the Boss silhouette!
    const ca = Math.cos(impact.angle);
    const sa = Math.sin(impact.angle);
    const cutHalf = Math.round(spriteSize * 0.62);
    ctx.fillStyle = bgCol;
    for (let d = -cutHalf; d <= cutHalf; d++) {
      ctx.fillRect(Math.round(ix + ca * d) - 2, Math.round(iy + sa * d) - 2, 5, 5);
    }
    ctx.fillStyle = fgCol;
    for (let d = -cutHalf - 8; d <= cutHalf + 8; d++) {
      ctx.fillRect(Math.round(ix + ca * d), Math.round(iy + sa * d), 2, 2);
    }

    // Cross impact star at sword contact point
    ctx.fillRect(ix - 9, iy - 1, 19, 3);
    ctx.fillRect(ix - 1, iy - 9, 3, 19);

    ctx.restore();
  }

  private renderNormalImpactOverlay(
    ctx: CanvasRenderingContext2D,
    pw: number,
    ph: number,
    mr: number,
    impact: ImpactFrameEvent
  ): void {
    const ix = Math.round(impact.x / PIXEL_SCALE);
    const iy = Math.round(impact.y / PIXEL_SCALE);
    const mx = Math.round(impact.monster.x / PIXEL_SCALE);
    const my = Math.round(impact.monster.y / PIXEL_SCALE);
    const spriteSize = Math.round(mr * 2.1 * impact.monster.scale);

    // Subtle 1-frame dark contrast snap + stark white Boss silhouette + black cut seam + 8 impact spikes!
    ctx.fillStyle = 'rgba(9, 7, 16, 0.42)';
    ctx.fillRect(-6, -6, pw + 12, ph + 12);

    const pack = getMonsterPixelSprites(impact.monster);
    ctx.drawImage(
      pack.flash[0],
      Math.round(mx - spriteSize / 2),
      Math.round(my - spriteSize / 2),
      spriteSize,
      spriteSize
    );

    const ca = Math.cos(impact.angle);
    const sa = Math.sin(impact.angle);
    ctx.fillStyle = '#090710';
    for (let d = -48; d <= 48; d++) {
      ctx.fillRect(Math.round(ix + ca * d) - 1, Math.round(iy + sa * d) - 1, 3, 3);
    }

    ctx.fillStyle = '#FFFFFF';
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2 + impact.angle;
      const rca = Math.cos(ang);
      const rsa = Math.sin(ang);
      for (let d = 8; d <= 30; d += 2) {
        ctx.fillRect(Math.round(ix + rca * d), Math.round(iy + rsa * d), 2, 2);
      }
    }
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
    const pack = getMonsterPixelSprites(monster);
    const sprite = progress < 0.25 ? pack.flash[0] : pack.frames[0];
    const size = Math.round(pr * 2.1 * monster.scale);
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

    ctx.save();
    ctx.globalAlpha = Math.min(0.9, 0.25 + prog * 0.65);
    const maxThick = prog > 0.72 ? 3 : prog > 0.4 ? 2 : 1;

    for (let i = 1; i < pts.length; i++) {
      const u = i / (pts.length - 1);
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const x0 = p0.x / PIXEL_SCALE;
      const y0 = p0.y / PIXEL_SCALE;
      const x1 = p1.x / PIXEL_SCALE;
      const y1 = p1.y / PIXEL_SCALE;
      const segSteps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      const sz = Math.max(1, Math.round(maxThick * u));

      for (let s = 0; s <= segSteps; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / segSteps);
        const py = Math.round(y0 + ((y1 - y0) * s) / segSteps);
        ctx.fillStyle = u > 0.78 && prog > 0.55 ? '#FFFFFF' : u > 0.4 ? skin.slashColor : skin.slashGlow;
        ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
      }
    }
    ctx.restore();
  }

  private drawPixelSlashArc(ctx: CanvasRenderingContext2D, arc: SlashArc): void {
    const t = arc.life / arc.maxLife;
    if (t >= 1) return;

    const alpha = Math.max(0, Math.pow(1 - t, 1.35));
    if (alpha <= 0.02) return;

    const cx = Math.round(arc.x / PIXEL_SCALE);
    const cy = Math.round(arc.y / PIXEL_SCALE);
    const halfLen = Math.round((arc.length / PIXEL_SCALE) * 0.5);
    const bow = Math.round(
      (arc.isHeavenly ? 10 : arc.isGrandCurve ? arc.length * 0.34 : arc.length * 0.2) / PIXEL_SCALE
    );
    const maxThick = Math.max(1, Math.round((arc.thickness / PIXEL_SCALE) * (1 - t * 0.68)));

    // Sweeping tail erosion + forward wave surge as the slash fades out!
    const tailCut = -1 + Math.max(0, (t - 0.1) / 0.9) * (arc.isGrandCurve ? 0.85 : 1.1);
    const forwardDrift = t * (arc.isGrandCurve ? 6.5 : 2.2);

    const cos = Math.cos(arc.angle);
    const sin = Math.sin(arc.angle);
    const steps = Math.max(16, halfLen * 2);

    ctx.save();
    ctx.globalAlpha = alpha;

    for (let pass = 0; pass < 4; pass++) {
      if (pass === 0 && t > 0.65) continue;
      if (pass === 3 && t > 0.38) continue;

      ctx.fillStyle =
        pass === 0
          ? OUTLINE
          : pass === 1
            ? arc.glow
            : pass === 2
              ? arc.color
              : '#FFFFFF';

      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * 2 - 1; // -1 .. +1
        if (u < tailCut) continue;
        if (pass === 3 && Math.abs(u) > 0.75) continue;
        if (t > 0.58 && pass <= 1 && i % 2 === 1) continue;

        const taper = Math.max(0, 1 - u * u);
        const tailFade = Math.min(1, (u - tailCut) / Math.max(0.18, 1 - tailCut));
        const effTaper = taper * tailFade;
        if (effTaper <= 0.04) continue;

        const lx = u * halfLen;
        const ly = -taper * bow - forwardDrift;

        const wx = Math.round(cx + lx * cos - ly * sin);
        const wy = Math.round(cy + lx * sin + ly * cos);
        const sz =
          pass === 0
            ? Math.max(1, Math.ceil(maxThick * effTaper) + 2)
            : pass === 1
              ? Math.max(1, Math.ceil(maxThick * effTaper) + 1)
              : pass === 2
                ? Math.max(1, Math.ceil(maxThick * effTaper))
                : Math.max(1, Math.floor(maxThick * effTaper * 0.55));
        const off = Math.floor(sz / 2);
        ctx.fillRect(wx - off, wy - off, sz, sz);
      }
    }

    ctx.restore();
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
    const fever = this.engine.isFeverActive();
    const trail = this.engine.cursorTrail;
    for (let i = 0; i < trail.length; i++) {
      const pt = trail[i];
      if (pt.age > 0.1) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - pt.age / 0.1);
      const tx = Math.round(pt.x / PIXEL_SCALE);
      const ty = Math.round(pt.y / PIXEL_SCALE);
      const sz = pt.age < 0.04 ? (fever ? 3 : 2) : 1;
      ctx.fillStyle = pt.age < 0.03 ? '#FFFFFF' : skin.slashColor;
      ctx.fillRect(tx, ty, sz, sz);
      ctx.restore();
    }

    // 2. Render 24x24 Pixel Sword Sprite + Afterimage Ghosts!
    const sp = this.engine.swingProgress;
    ctx.save();
    ctx.translate(tipPx, tipPy);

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

      // Wide pixel crescent smear around cursor during swing (always matches equipped sword)!
      ctx.fillStyle = skin.slashColor;
      for (let a = -6; a <= 6; a++) {
        const ang = -Math.PI * 0.75 + swingAngleOffset * 0.55 + a * 0.14;
        const sx = Math.round(12 + Math.cos(ang) * 15);
        const sy = Math.round(12 + Math.sin(ang) * 15);
        ctx.fillRect(sx, sy, 2, 2);
      }

      // 2 Ghost Afterimage Swords fanning behind the blade!
      for (const lag of [0.55, 0.28]) {
        ctx.save();
        ctx.globalAlpha = lag === 0.55 ? 0.28 : 0.48;
        ctx.translate(15, 15);
        ctx.rotate(swingAngleOffset * (1 - lag));
        ctx.translate(-15, -15);
        ctx.drawImage(sprite, -1, -1);
        ctx.restore();
      }

      // Main blade pivoted around hilt at (15, 15)
      ctx.translate(15, 15);
      ctx.rotate(swingAngleOffset);
      ctx.translate(-15, -15);
    }

    // Offset (-1, -1) puts the exact pixel sword tip (1, 1) right on (tipPx, tipPy)!
    ctx.drawImage(sprite, -1, -1);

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
