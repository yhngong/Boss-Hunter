import { getBiomeForStage } from './data';
import { GameEngine } from './engine';
import { MonsterInstance, SlashArc, SwordSkinDef } from './types';

/**
 * Draws any of the 12 handcrafted Sword Skins centered with its TIP at (0, 0)
 * and the blade extending down-right along +Y (in local space before rotation),
 * or centered for Armory preview cards when `centered = true`.
 */
export function drawSwordShape(
  ctx: CanvasRenderingContext2D,
  skin: SwordSkinDef,
  scale = 1,
  centered = false
): void {
  ctx.save();
  ctx.scale(scale, scale);

  // In local coords: Tip is at (0, 0), Hilt is around (0, 52)
  if (centered) {
    ctx.rotate(-Math.PI * 0.25);
    ctx.translate(0, -28);
  }

  // Outer aura glow
  ctx.shadowColor = skin.slashGlow;
  ctx.shadowBlur = 10;

  const bladeGrad = ctx.createLinearGradient(-8, 4, 8, 40);
  bladeGrad.addColorStop(0, skin.edgeHighlight);
  bladeGrad.addColorStop(0.45, skin.bladePrimary);
  bladeGrad.addColorStop(1, skin.bladeSecondary);

  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = skin.edgeHighlight;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';

  // 1. BLADE SILHOUETTE BY SHAPE
  ctx.beginPath();
  switch (skin.shape) {
    case 'rapier': {
      ctx.moveTo(0, 0);
      ctx.lineTo(2.6, 38);
      ctx.lineTo(-2.6, 38);
      ctx.closePath();
      break;
    }
    case 'katana': {
      // Gently curved single-edged katana
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(5.8, 18, 3.6, 39);
      ctx.lineTo(-2.2, 39);
      ctx.quadraticCurveTo(0.2, 18, 0, 0);
      ctx.closePath();
      break;
    }
    case 'scimitar': {
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(10.5, 15, 4.2, 38);
      ctx.lineTo(-3.2, 38);
      ctx.quadraticCurveTo(1.5, 18, -2, 0);
      ctx.closePath();
      break;
    }
    case 'falchion': {
      ctx.moveTo(0, 0);
      ctx.lineTo(7.5, 11);
      ctx.lineTo(4.8, 38);
      ctx.lineTo(-3.8, 38);
      ctx.lineTo(-3.2, 10);
      ctx.closePath();
      break;
    }
    case 'greatsword': {
      ctx.moveTo(0, 0);
      ctx.lineTo(7.8, 9);
      ctx.lineTo(6.8, 38);
      ctx.lineTo(-6.8, 38);
      ctx.lineTo(-7.8, 9);
      ctx.closePath();
      break;
    }
    case 'crystal': {
      ctx.moveTo(0, 0);
      ctx.lineTo(6.5, 12);
      ctx.lineTo(4.2, 24);
      ctx.lineTo(6.2, 38);
      ctx.lineTo(-6.2, 38);
      ctx.lineTo(-4.2, 24);
      ctx.lineTo(-6.5, 12);
      ctx.closePath();
      break;
    }
    case 'sunblade': {
      // Flamberge wavy solar blade
      ctx.moveTo(0, 0);
      ctx.lineTo(5.5, 9);
      ctx.lineTo(3.5, 16);
      ctx.lineTo(6.2, 23);
      ctx.lineTo(3.8, 30);
      ctx.lineTo(5.8, 38);
      ctx.lineTo(-5.8, 38);
      ctx.lineTo(-3.8, 30);
      ctx.lineTo(-6.2, 23);
      ctx.lineTo(-3.5, 16);
      ctx.lineTo(-5.5, 9);
      ctx.closePath();
      break;
    }
    case 'voidreaver': {
      // Split twin-fang rift blade
      ctx.moveTo(-2.8, 1);
      ctx.lineTo(0, 11);
      ctx.lineTo(2.8, 1);
      ctx.lineTo(6.8, 14);
      ctx.lineTo(5.0, 38);
      ctx.lineTo(-5.0, 38);
      ctx.lineTo(-6.8, 14);
      ctx.closePath();
      break;
    }
    case 'dragonbone': {
      // Serrated dragon-tooth edge
      ctx.moveTo(0, 0);
      ctx.lineTo(6.5, 10);
      ctx.lineTo(3.5, 14);
      ctx.lineTo(7.2, 21);
      ctx.lineTo(3.8, 25);
      ctx.lineTo(7.0, 32);
      ctx.lineTo(4.8, 38);
      ctx.lineTo(-5.2, 38);
      ctx.lineTo(-4.2, 10);
      ctx.closePath();
      break;
    }
    case 'excalibur': {
      ctx.moveTo(0, 0);
      ctx.lineTo(6.4, 10);
      ctx.lineTo(5.2, 34);
      ctx.lineTo(7.6, 38);
      ctx.lineTo(-7.6, 38);
      ctx.lineTo(-5.2, 34);
      ctx.lineTo(-6.4, 10);
      ctx.closePath();
      break;
    }
    case 'dirk': {
      ctx.moveTo(0, 0);
      ctx.lineTo(4.5, 11);
      ctx.lineTo(3.8, 35);
      ctx.lineTo(-3.8, 35);
      ctx.lineTo(-4.5, 11);
      ctx.closePath();
      break;
    }
    case 'knight':
    default: {
      ctx.moveTo(0, 0);
      ctx.lineTo(5.4, 9);
      ctx.lineTo(4.6, 38);
      ctx.lineTo(-4.6, 38);
      ctx.lineTo(-5.4, 9);
      ctx.closePath();
      break;
    }
  }
  ctx.fill();
  ctx.stroke();

  // Center fuller / ridge line
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, skin.shape === 'dirk' ? 32 : 35);
  ctx.strokeStyle = skin.edgeHighlight;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.globalAlpha = 1;

  const guardY = skin.shape === 'dirk' ? 35 : 38;

  // 2. CROSSGUARD
  ctx.fillStyle = skin.guardColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (skin.shape === 'katana') {
    // Round tsuba guard
    ctx.ellipse(0.5, guardY, 7.5, 2.8, 0, 0, Math.PI * 2);
  } else if (skin.shape === 'rapier') {
    // Swept basket-cup guard
    ctx.arc(0, guardY + 2, 7.5, Math.PI, 0, false);
    ctx.closePath();
  } else if (skin.shape === 'excalibur' || skin.shape === 'sunblade') {
    // Winged royal guard
    ctx.moveTo(-13, guardY - 3);
    ctx.lineTo(0, guardY - 0.5);
    ctx.lineTo(13, guardY - 3);
    ctx.lineTo(10, guardY + 3.5);
    ctx.lineTo(0, guardY + 4.5);
    ctx.lineTo(-10, guardY + 3.5);
    ctx.closePath();
  } else {
    ctx.roundRect(-10.5, guardY - 2, 21, 4.8, 2);
  }
  ctx.fill();
  ctx.stroke();

  // Guard center gem
  ctx.fillStyle = skin.slashColor;
  ctx.beginPath();
  ctx.arc(0, guardY + 0.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 3. GRIP & POMMEL
  ctx.fillStyle = skin.gripColor;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-2.6, guardY + 2.5, 5.2, 11, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin.guardColor;
  ctx.beginPath();
  ctx.arc(0, guardY + 15, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export class GameRenderer {
  private engine: GameEngine;
  private arenaCanvas: HTMLCanvasElement;
  private arenaCtx: CanvasRenderingContext2D;
  private cursorCanvas: HTMLCanvasElement;
  private cursorCtx: CanvasRenderingContext2D;
  private dpr = 1;
  private clock = 0;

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
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    // Arena canvas fills its parent stage container
    const rect = this.arenaCanvas.parentElement?.getBoundingClientRect();
    const aw = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    const ah = Math.max(260, Math.floor(rect?.height || window.innerHeight * 0.54));

    this.arenaCanvas.width = Math.floor(aw * this.dpr);
    this.arenaCanvas.height = Math.floor(ah * this.dpr);

    const groundY = Math.floor(ah * 0.79);
    const monsterRadius = Math.max(82, Math.min(168, Math.floor(Math.min(aw * 0.24, ah * 0.29))));
    this.engine.arena = {
      width: aw,
      height: ah,
      monsterX: Math.floor(aw * 0.5),
      monsterY: Math.floor(groundY - monsterRadius * 0.8),
      monsterRadius,
      groundY,
    };
    if (!this.engine.cursorVisible) {
      const rect = this.arenaCanvas.getBoundingClientRect();
      this.engine.cursorX = rect.left + aw * 0.57;
      this.engine.cursorY = rect.top + groundY - monsterRadius * 0.72;
      this.engine.cursorVisible = true;
    }

    // Full-viewport zero-latency sword cursor canvas
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    this.cursorCanvas.width = Math.floor(vw * this.dpr);
    this.cursorCanvas.height = Math.floor(vh * this.dpr);
  }

  public render(dt: number): void {
    this.clock += dt;
    this.renderArena();
    this.renderSwordCursor();
  }

  // =========================================================================
  // ARENA RENDERING (BIOME, BOSSES, SLASH ARCS, COINS, NUMBERS)
  // =========================================================================

  private renderArena(): void {
    const ctx = this.arenaCtx;
    const { width, height, monsterX, monsterY, monsterRadius, groundY } = this.engine.arena;
    const biome = getBiomeForStage(this.engine.state.stage);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Screen shake offset
    if (this.engine.shakeIntensity > 0.2) {
      const s = this.engine.shakeIntensity;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    // 1. Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, biome.skyTop);
    sky.addColorStop(0.55, biome.skyMid);
    sky.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, width + 40, groundY + 25);

    // Subtle atmospheric moon / rift orb behind monster
    const orbGrad = ctx.createRadialGradient(
      monsterX,
      groundY * 0.44,
      10,
      monsterX,
      groundY * 0.44,
      monsterRadius * 2.3
    );
    orbGrad.addColorStop(0, biome.fogColor.replace(/0\.\d+/, '0.28'));
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.fillRect(0, 0, width, groundY);

    // Distant jagged mountains / citadel silhouettes
    this.drawDistantSilhouettes(ctx, width, groundY, biome.groundBottom, biome.skyMid);

    // Ambient floating spores / embers
    for (const ap of this.engine.ambientParticles) {
      ctx.save();
      ctx.globalAlpha = ap.alpha * Math.sin((ap.life / ap.maxLife) * Math.PI);
      ctx.fillStyle = ap.color;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, ap.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Arena Ground & Ancient Boss Summoning Pedestal (NO humanoid characters!)
    const groundGrad = ctx.createLinearGradient(0, groundY - 8, 0, height);
    groundGrad.addColorStop(0, biome.groundTop);
    groundGrad.addColorStop(1, biome.groundBottom);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(-20, groundY - 6, width + 40, height - groundY + 30);

    // Stone dais & glowing hunter rune circle under the Boss
    this.drawSummoningDais(ctx, monsterX, groundY + 4, monsterRadius * 1.35, biome.accentGlow);

    // 3. Dying split-in-two monster ghosts!
    for (const ghost of this.engine.dyingGhosts) {
      this.drawSplitDyingMonster(ctx, ghost.monster, ghost.x, ghost.y, ghost.radius, ghost.progress, ghost.slashAngle);
    }

    // 4. Current Live Monster / Boss
    const m = this.engine.monster;
    if (m && m.hp > 0) {
      const pop = 0.72 + 0.28 * Math.sin(Math.min(1, m.spawnAnim) * Math.PI * 0.5);
      const breath = Math.sin(this.clock * 3.1) * 4;
      const drawX = monsterX + m.recoilX;
      const drawY = monsterY + m.recoilY + breath;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(
        drawX,
        groundY + 5,
        monsterRadius * 0.85 * m.scale * pop,
        monsterRadius * 0.18 * m.scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(
        m.scale * pop * (1 + m.squash),
        m.scale * pop * (1 - m.squash * 0.85)
      );
      this.drawMonsterBody(ctx, m, monsterRadius);
      ctx.restore();

      // 5. Weak Spot Precision Target Reticle!
      if (m.weakSpot) {
        const ws = m.weakSpot;
        const wx = drawX + ws.offsetX * monsterRadius;
        const wy = drawY + ws.offsetY * monsterRadius;
        const fadeIn = Math.min(1, ws.life * 6);
        const fadeOut = Math.min(1, (ws.maxLife - ws.life) * 3);
        const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
        this.drawWeakSpotReticle(ctx, wx, wy, ws.radius, ws.pulse, alpha);
      }
    }

    // 6.Dropped Gold Coins & Gems
    for (const c of this.engine.coins) {
      this.drawCoin(ctx, c.x, c.y, c.radius, c.isGem, c.groundY, c.collected);
    }

    // 7. Hit Sparks, Armor Shards & Shockwave Rings
    for (const p of this.engine.particles) {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.65);
        ctx.lineTo(-p.size * 0.75, p.size * 0.65);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 1.4, -p.size * 0.45, p.size * 2.8, p.size * 0.9);
      }
      ctx.restore();
    }

    // 8. Razor Crescent Slash Arcs!
    for (const arc of this.engine.slashArcs) {
      this.drawSlashArc(ctx, arc);
    }

    // 9. Floating Damage Numbers
    for (const dn of this.engine.damageNumbers) {
      const t = dn.life / dn.maxLife;
      const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
      const popScale = t < 0.14 ? 0.7 + (t / 0.14) * 0.45 : 1.15 - t * 0.15;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(dn.x, dn.y);
      ctx.scale(dn.scale * popScale, dn.scale * popScale);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';

      if (dn.subtext) {
        ctx.font = '800 11px "Inter", system-ui, sans-serif';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 3.5;
        ctx.strokeText(dn.subtext, 0, -19);
        ctx.fillStyle = dn.color;
        ctx.fillText(dn.subtext, 0, -19);
      }

      ctx.font = dn.isCrit
        ? '900 24px "Inter", system-ui, sans-serif'
        : '800 19px "Inter", system-ui, sans-serif';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4.5;
      ctx.strokeText(dn.text, 0, 0);
      ctx.fillStyle = dn.color;
      ctx.fillText(dn.text, 0, 0);
      ctx.restore();
    }

    // 10. Dramatic Boss / Unlock Banner
    if (this.engine.bannerTimer > 0) {
      const a = Math.min(1, this.engine.bannerTimer * 2.5);
      ctx.save();
      ctx.globalAlpha = a;
      const by = Math.max(66, height * 0.17);
      const grad = ctx.createLinearGradient(width * 0.15, by, width * 0.85, by);
      grad.addColorStop(0, 'rgba(9, 13, 22, 0)');
      grad.addColorStop(0.25, 'rgba(9, 13, 22, 0.86)');
      grad.addColorStop(0.75, 'rgba(9, 13, 22, 0.86)');
      grad.addColorStop(1, 'rgba(9, 13, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(width * 0.1, by - 26, width * 0.8, 54);

      ctx.strokeStyle = this.engine.bannerColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width * 0.22, by - 26);
      ctx.lineTo(width * 0.78, by - 26);
      ctx.moveTo(width * 0.22, by + 28);
      ctx.lineTo(width * 0.78, by + 28);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 15px "Inter", system-ui, sans-serif';
      ctx.fillStyle = this.engine.bannerColor;
      ctx.fillText(this.engine.bannerText, width * 0.5, by - 4);

      ctx.font = '700 13px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(this.engine.bannerSubtext, width * 0.5, by + 16);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawDistantSilhouettes(
    ctx: CanvasRenderingContext2D,
    width: number,
    groundY: number,
    darkTone: string,
    midTone: string
  ): void {
    ctx.save();
    ctx.fillStyle = midTone;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    const peaks1 = [0, 0.12, 0.24, 0.37, 0.5, 0.64, 0.79, 0.9, 1.0];
    const heights1 = [55, 115, 72, 138, 64, 142, 85, 120, 65];
    for (let i = 0; i < peaks1.length; i++) {
      ctx.lineTo(peaks1[i] * width, groundY - heights1[i]);
    }
    ctx.lineTo(width, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = darkTone;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    const peaks2 = [0, 0.16, 0.31, 0.44, 0.58, 0.73, 0.88, 1.0];
    const heights2 = [35, 78, 42, 62, 48, 84, 44, 38];
    for (let i = 0; i < peaks2.length; i++) {
      ctx.lineTo(peaks2[i] * width, groundY - heights2[i]);
    }
    ctx.lineTo(width, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawSummoningDais(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    glowColor: string
  ): void {
    ctx.save();
    // Stone platform
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, rx * 1.06, rx * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing arcane boss ring
    const pulse = 0.45 + 0.25 * Math.sin(this.clock * 2.6);
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx * 0.86, rx * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx * 0.62, rx * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawSplitDyingMonster(
    ctx: CanvasRenderingContext2D,
    monster: MonsterInstance,
    x: number,
    y: number,
    radius: number,
    progress: number,
    slashAngle: number
  ): void {
    const alpha = Math.max(0, 1 - progress);
    const sep = progress * 46;
    const nx = -Math.sin(slashAngle);
    const ny = Math.cos(slashAngle);

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x + nx * sep * side, y + ny * sep * side + progress * 16);
      ctx.rotate(side * progress * 0.18);

      // Clip half-plane along the killing sword slash!
      ctx.beginPath();
      ctx.save();
      ctx.rotate(slashAngle);
      if (side < 0) {
        ctx.rect(-radius * 2.5, -radius * 2.5, radius * 5, radius * 2.5);
      } else {
        ctx.rect(-radius * 2.5, 0, radius * 5, radius * 2.5);
      }
      ctx.restore();
      ctx.clip();

      ctx.scale(monster.scale, monster.scale);
      this.drawMonsterBody(ctx, monster, radius);
      ctx.restore();
    }
  }

  private drawMonsterBody(
    ctx: CanvasRenderingContext2D,
    m: MonsterInstance,
    r: number
  ): void {
    const t = this.clock;
    // Boss aura halo
    if (m.isBoss) {
      ctx.save();
      const auraGrad = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.35);
      auraGrad.addColorStop(0, m.auraColor + '55');
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (m.archetype) {
      case 'golem':
        this.drawGolem(ctx, m, r, t);
        break;
      case 'arachne':
        this.drawArachne(ctx, m, r, t);
        break;
      case 'wyvern':
        this.drawWyvern(ctx, m, r, t);
        break;
      case 'lich':
        this.drawLich(ctx, m, r, t);
        break;
      case 'kraken':
        this.drawKraken(ctx, m, r, t);
        break;
      case 'frostgiant':
        this.drawFrostGiant(ctx, m, r, t);
        break;
      case 'colossus':
        this.drawColossus(ctx, m, r, t);
        break;
      case 'seraph':
        this.drawSeraph(ctx, m, r, t);
        break;
      case 'mimic':
        this.drawMimic(ctx, m, r, t);
        break;
    }

    // Major Boss Crown Emblem
    if (m.isBoss) {
      ctx.save();
      ctx.translate(0, -r * 0.96);
      ctx.fillStyle = m.isMajorBoss ? '#f43f5e' : '#fbbf24';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.lineTo(-22, -10);
      ctx.lineTo(-9, -2);
      ctx.lineTo(0, -16);
      ctx.lineTo(9, -2);
      ctx.lineTo(22, -10);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Crisp white impact flash overlay when slashed
    if (m.hitFlash > 0.05) {
      ctx.save();
      ctx.globalAlpha = m.hitFlash * 0.52;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private bodyGrad(
    ctx: CanvasRenderingContext2D,
    r: number,
    primary: string,
    secondary: string
  ): CanvasGradient {
    const g = ctx.createRadialGradient(-r * 0.22, -r * 0.32, r * 0.08, 0, r * 0.1, r * 0.95);
    g.addColorStop(0, primary);
    g.addColorStop(0.7, primary);
    g.addColorStop(1, secondary);
    return g;
  }

  private drawGolem(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    const sway = Math.sin(t * 2.5) * 5;
    // Floating boulder fists & gauntlets
    for (const side of [-1, 1]) {
      ctx.fillStyle = m.secondaryColor;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.62, -r * 0.45 + sway * side);
      ctx.lineTo(side * r * 1.12, -r * 0.18 + sway * side);
      ctx.lineTo(side * r * 1.04, r * 0.52 + sway * side);
      ctx.lineTo(side * r * 0.64, r * 0.62 + sway * side);
      ctx.lineTo(side * r * 0.52, r * 0.22 + sway * side);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing rune crack on fist
      ctx.strokeStyle = m.eyeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.88, -r * 0.02 + sway * side);
      ctx.lineTo(side * r * 0.78, r * 0.28 + sway * side);
      ctx.stroke();
    }

    // Craggy monolith torso
    ctx.fillStyle = this.bodyGrad(ctx, r, m.primaryColor, m.secondaryColor);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.86);
    ctx.lineTo(r * 0.44, -r * 0.72);
    ctx.lineTo(r * 0.72, -r * 0.36);
    ctx.lineTo(r * 0.76, r * 0.38);
    ctx.lineTo(r * 0.44, r * 0.82);
    ctx.lineTo(-r * 0.44, r * 0.82);
    ctx.lineTo(-r * 0.76, r * 0.38);
    ctx.lineTo(-r * 0.72, -r * 0.36);
    ctx.lineTo(-r * 0.44, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stone armor brow & chest fissure lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.46);
    ctx.lineTo(0, -r * 0.32);
    ctx.lineTo(r * 0.48, -r * 0.46);
    ctx.stroke();

    // Glowing rune core in chest
    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.08);
    ctx.lineTo(r * 0.22, r * 0.22);
    ctx.lineTo(0, r * 0.52);
    ctx.lineTo(-r * 0.22, r * 0.22);
    ctx.closePath();
    ctx.fill();

    this.drawFierceEyes(ctx, -r * 0.34, r * 0.24, m.eyeColor);
    ctx.shadowBlur = 0;
  }

  private drawArachne(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    // 8 articulated armoured spider legs!
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const legWave = Math.sin(t * 5 + i * 1.1 + side) * 7;
        const yOff = -r * 0.26 + i * (r * 0.22);
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.35, yOff);
        ctx.lineTo(side * r * (0.95 + i * 0.05), yOff - r * 0.3 + legWave);
        ctx.lineTo(side * r * (1.18 - i * 0.04), yOff + r * 0.38 + legWave);
        ctx.stroke();

        ctx.strokeStyle = m.primaryColor;
        ctx.lineWidth = 5.5;
        ctx.stroke();
      }
    }

    // Venom abdomen behind with hourglass mark
    ctx.fillStyle = m.secondaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.28, r * 0.68, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = m.eyeColor;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.62);
    ctx.lineTo(r * 0.16, -r * 0.62);
    ctx.lineTo(-r * 0.14, -r * 0.34);
    ctx.lineTo(r * 0.14, -r * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Chitin head & carapace
    ctx.fillStyle = this.bodyGrad(ctx, r * 0.7, m.primaryColor, m.secondaryColor);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.54, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dripping fangs
    ctx.fillStyle = '#f8fafc';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.13, r * 0.48);
      ctx.lineTo(side * r * 0.34, r * 0.46);
      ctx.lineTo(side * r * 0.2, r * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Cluster of 6 glowing spider eyes!
    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 12;
    const eyeCoords = [
      [-0.18, 0.12, 8],
      [0.18, 0.12, 8],
      [-0.33, 0.02, 5],
      [0.33, 0.02, 5],
      [-0.1, -0.03, 4.5],
      [0.1, -0.03, 4.5],
    ];
    for (const [ex, ey, er] of eyeCoords) {
      ctx.beginPath();
      ctx.arc(ex * r, ey * r, er, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  private drawWyvern(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    const flap = Math.sin(t * 4.5) * r * 0.16;
    // Ribbed dragon wings!
    for (const side of [-1, 1]) {
      ctx.fillStyle = m.secondaryColor;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.28, -r * 0.14);
      ctx.lineTo(side * r * 0.85, -r * 0.72 + flap * 0.7);
      ctx.lineTo(side * r * 1.28, -r * 0.56 + flap);
      ctx.lineTo(side * r * 1.18, r * 0.16 + flap * 0.6);
      ctx.quadraticCurveTo(side * r * 0.84, r * 0.02, side * r * 0.72, r * 0.34);
      ctx.quadraticCurveTo(side * r * 0.45, r * 0.15, side * r * 0.3, r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wing membrane rib strut
      ctx.strokeStyle = m.primaryColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.85, -r * 0.72 + flap * 0.7);
      ctx.lineTo(side * r * 0.72, r * 0.32);
      ctx.stroke();
    }

    // Armored drake torso & belly plates
    ctx.fillStyle = this.bodyGrad(ctx, r, m.primaryColor, m.secondaryColor);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 0.58, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing magma/draconic belly scales
    ctx.strokeStyle = m.eyeColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.5;
    for (let s = 0; s < 3; s++) {
      const sy = r * (0.28 + s * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * (0.28 - s * 0.04), sy);
      ctx.quadraticCurveTo(0, sy + 10, r * (0.28 - s * 0.04), sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Swept Elder Dragon horns
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.22, -r * 0.44);
      ctx.quadraticCurveTo(side * r * 0.68, -r * 0.92, side * r * 0.56, -r * 1.02);
      ctx.lineTo(side * r * 0.08, -r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Armored Dragon Skull
    ctx.fillStyle = this.bodyGrad(ctx, r * 0.6, m.primaryColor, m.secondaryColor);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.lineTo(r * 0.46, -r * 0.26);
    ctx.lineTo(r * 0.32, r * 0.22);
    ctx.lineTo(0, r * 0.36);
    ctx.lineTo(-r * 0.32, r * 0.22);
    ctx.lineTo(-r * 0.46, -r * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing furnace maw + fangs + fierce eyes
    this.drawFierceEyes(ctx, -r * 0.24, r * 0.21, m.eyeColor);
    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.1);
    ctx.lineTo(0, r * 0.25);
    ctx.lineTo(r * 0.2, r * 0.1);
    ctx.lineTo(0, r * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  private drawLich(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    // Tattered spectral robe
    ctx.fillStyle = m.secondaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.35);
    ctx.lineTo(r * 0.45, -r * 0.35);
    ctx.lineTo(r * 0.72, r * 0.75);
    ctx.lineTo(r * 0.35, r * 0.55);
    ctx.lineTo(0, r * 0.82);
    ctx.lineTo(-r * 0.35, r * 0.55);
    ctx.lineTo(-r * 0.72, r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // High collar mantle
    ctx.fillStyle = m.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, -r * 0.55);
    ctx.lineTo(0, -r * 0.1);
    ctx.lineTo(r * 0.68, -r * 0.55);
    ctx.lineTo(r * 0.52, r * 0.15);
    ctx.lineTo(-r * 0.52, r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pale skull cranium
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.38, Math.PI * 0.85, Math.PI * 0.15, false);
    ctx.lineTo(r * 0.22, r * 0.18);
    ctx.lineTo(-r * 0.22, r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Orbiting necrotic soul orbs
    for (let i = 0; i < 3; i++) {
      const ang = t * 2.4 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(ang) * r * 0.85;
      const oy = Math.sin(ang) * r * 0.32;
      ctx.fillStyle = m.eyeColor;
      ctx.shadowColor = m.eyeColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(ox, oy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blazing eye sockets
    this.drawFierceEyes(ctx, -r * 0.22, r * 0.15, m.eyeColor);
    ctx.shadowBlur = 0;
  }

  private drawKraken(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    // Writhing tentacles!
    ctx.strokeStyle = m.secondaryColor;
    ctx.lineWidth = 12;
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const wave = Math.sin(t * 3.8 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(i * r * 0.14, r * 0.2);
      ctx.quadraticCurveTo(i * r * 0.34 + wave, r * 0.55, i * r * 0.28 - wave * 0.6, r * 0.85);
      ctx.stroke();
    }

    // bulbous abyssal mantle head
    ctx.fillStyle = m.primaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.bezierCurveTo(r * 0.82, -r * 0.5, r * 0.68, r * 0.28, r * 0.45, r * 0.36);
    ctx.lineTo(-r * 0.45, r * 0.36);
    ctx.bezierCurveTo(-r * 0.68, r * 0.28, -r * 0.82, -r * 0.5, 0, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giant Cyclopean Abyssal Eye!
    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.12, r * 0.32, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.12, r * 0.07, r * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFrostGiant(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    const breath = Math.sin(t * 2.2) * 3;
    // Jagged ice shoulder spires
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.4, -r * 0.3);
      ctx.lineTo(side * r * 1.02, -r * 0.72 + breath);
      ctx.lineTo(side * r * 0.95, r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Broad armored torso
    ctx.fillStyle = m.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.52, r * 1.24, r * 1.18, 22);
    ctx.fill();
    ctx.stroke();

    // Braided frost beard
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.05);
    ctx.lineTo(r * 0.42, -r * 0.05);
    ctx.lineTo(r * 0.22, r * 0.78);
    ctx.lineTo(0, r * 0.62);
    ctx.lineTo(-r * 0.22, r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    this.drawFierceEyes(ctx, -r * 0.24, r * 0.22, m.eyeColor);
  }

  private drawColossus(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    // Spinning brass cogwheel behind torso!
    ctx.save();
    ctx.rotate(t * 1.1);
    ctx.fillStyle = m.secondaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3;
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r * 0.96 : r * 0.78;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Heavy octagonal chassis
    ctx.fillStyle = m.primaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, -r * 0.62, r * 1.16, r * 1.28, 16);
    ctx.fill();
    ctx.stroke();

    // Blazing visor & furnace core
    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 14;
    ctx.fillRect(-r * 0.36, -r * 0.34, r * 0.72, r * 0.14);
    ctx.beginPath();
    ctx.arc(0, r * 0.22, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  private drawSeraph(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    // Six radiant astral energy wings
    for (const side of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        ctx.save();
        ctx.rotate(side * (-0.35 + w * 0.38 + Math.sin(t * 3 + w) * 0.06));
        ctx.fillStyle = w === 1 ? m.primaryColor : m.secondaryColor;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * r * 1.18, -r * 0.26);
        ctx.lineTo(side * r * 0.95, r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Counter-rotating golden Ophanim rings!
    for (let ring = 0; ring < 2; ring++) {
      ctx.save();
      ctx.rotate(t * (ring === 0 ? 1.4 : -1.8));
      ctx.strokeStyle = ring === 0 ? '#fde047' : m.eyeColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (0.72 - ring * 0.16), r * (0.34 + ring * 0.24), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Singularity core eye
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = m.eyeColor;
    ctx.shadowColor = m.eyeColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  private drawMimic(ctx: CanvasRenderingContext2D, m: MonsterInstance, r: number, t: number): void {
    const chomp = Math.abs(Math.sin(t * 6)) * r * 0.12;
    // Lower treasure chest box
    ctx.fillStyle = m.secondaryColor;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.68, -r * 0.05, r * 1.36, r * 0.72, 10);
    ctx.fill();
    ctx.stroke();

    // Dark mouth cavity + gold coins + lolling tongue
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-r * 0.58, -r * 0.22 - chomp, r * 1.16, r * 0.26 + chomp);

    // Jagged white mimic teeth
    ctx.fillStyle = '#f8fafc';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.15 - 7, -r * 0.2 - chomp);
      ctx.lineTo(i * r * 0.15 + 7, -r * 0.2 - chomp);
      ctx.lineTo(i * r * 0.15, -r * 0.04 - chomp * 0.5);
      ctx.closePath();
      ctx.fill();
    }

    // Upper ornate golden chest lid
    ctx.fillStyle = m.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-r * 0.7, -r * 0.58 - chomp, r * 1.4, r * 0.4, [18, 18, 4, 4]);
    ctx.fill();
    ctx.stroke();

    // Glowing greedy eyes
    this.drawFierceEyes(ctx, -r * 0.36 - chomp, r * 0.22, m.eyeColor);
  }

  private drawFierceEyes(
    ctx: CanvasRenderingContext2D,
    y: number,
    halfSpan: number,
    color: string
  ): void {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * (halfSpan - 12), y - 4);
      ctx.lineTo(side * (halfSpan + 14), y - 9);
      ctx.lineTo(side * (halfSpan + 10), y + 6);
      ctx.lineTo(side * (halfSpan - 10), y + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWeakSpotReticle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    pulse: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    const scale = 1 + Math.sin(pulse) * 0.12;
    ctx.scale(scale, scale);

    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(pulse * 0.35);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    // Crosshair diamond ticks
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -radius - 6);
      ctx.lineTo(0, -radius + 5);
      ctx.stroke();
    }

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSlashArc(ctx: CanvasRenderingContext2D, arc: SlashArc): void {
    const t = arc.life / arc.maxLife;
    const alpha = Math.max(0, 1 - Math.pow(t, 1.45));
    const sweepScale = 0.78 + 0.32 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);

    ctx.save();
    ctx.globalAlpha = alpha * (arc.isSpirit ? 0.68 : 1);
    ctx.translate(arc.x, arc.y);
    ctx.rotate(arc.angle);
    ctx.scale(sweepScale, sweepScale);

    ctx.shadowColor = arc.glow;
    ctx.shadowBlur = arc.isHeavenly ? 28 : arc.isCrit ? 18 : 11;

    const halfLen = arc.length * 0.5;
    const bow = arc.isHeavenly ? 28 : arc.length * 0.22;
    const thick = arc.thickness * (1 - t * 0.55);

    // Outer colored crescent wave
    ctx.fillStyle = arc.color;
    ctx.beginPath();
    ctx.moveTo(-halfLen, 0);
    ctx.quadraticCurveTo(0, -bow - thick, halfLen, 0);
    ctx.quadraticCurveTo(0, -bow + thick * 0.65, -halfLen, 0);
    ctx.closePath();
    ctx.fill();

    // White-hot razor core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.85, 0);
    ctx.quadraticCurveTo(0, -bow - thick * 0.35, halfLen * 0.85, 0);
    ctx.quadraticCurveTo(0, -bow + thick * 0.2, -halfLen * 0.85, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawCoin(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    isGem: boolean,
    groundY: number,
    collected: boolean
  ): void {
    ctx.save();
    if (!collected) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(x, groundY + 4, r * 0.9, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const spinWidth = Math.max(0.38, Math.abs(Math.cos(this.clock * 7 + x * 0.05)));
    ctx.translate(x, y);
    ctx.scale(spinWidth, 1);

    if (isGem) {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d97706';
      ctx.fillRect(-1.5, -r * 0.45, 3, r * 0.9);
    }
    ctx.restore();
  }

  // =========================================================================
  // LITTLE SWORD MOUSE CURSOR OVERLAY
  // =========================================================================

  private renderSwordCursor(): void {
    const ctx = this.cursorCtx;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, vw, vh);

    if (!this.engine.cursorVisible) {
      ctx.restore();
      return;
    }

    const skin = this.engine.getEquippedSwordSkin();
    const trail = this.engine.cursorTrail;

    // 1. Gleaming blade tip ribbon trail
    if (trail.length >= 2) {
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const curr = trail[i];
        const alpha = Math.max(0, (1 - curr.age / 0.14) * 0.48);
        ctx.strokeStyle = skin.slashColor;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / trail.length) * 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 2. Compute sword angle & pivot swing animation!
    // Base cursor angle: -42 deg so the sword points cleanly up-left like a classic cursor
    // with the sharp tip right at (cursorX, cursorY).
    const velTilt = Math.max(-0.22, Math.min(0.22, this.engine.cursorVx * 0.012));
    const baseAngle = -Math.PI * 0.24 + velTilt;

    let swingAngleOffset = 0;
    const sp = this.engine.swingProgress;

    ctx.translate(this.engine.cursorX, this.engine.cursorY);

    if (sp < 1) {
      // Snappy whip arc around the hilt!
      // Ease-out slash from -65 deg through +65 deg and spring back smoothly
      const arcSpan = this.engine.swingIsCrit ? 1.55 : 1.25;
      const slashCurve =
        sp < 0.62
          ? -0.6 + (sp / 0.62) * 1.45
          : 0.85 * (1 - (sp - 0.62) / 0.38);
      swingAngleOffset = slashCurve * arcSpan * this.engine.swingDir;

      // Motion-smear crescent right around the cursor sword during active click swing!
      ctx.save();
      ctx.globalAlpha = (1 - sp) * 0.72;
      ctx.rotate(baseAngle + swingAngleOffset * 0.5);
      ctx.strokeStyle = this.engine.swingIsCrit ? '#fde047' : skin.slashColor;
      ctx.shadowColor = skin.slashGlow;
      ctx.shadowBlur = 12;
      ctx.lineWidth = this.engine.swingIsCrit ? 8 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(14, 18, 34, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.restore();
    }

    // Pivot around the hilt slightly when swinging so the blade sweeps across the click spot!
    ctx.rotate(baseAngle);
    if (sp < 1) {
      const hiltPivotY = 42;
      ctx.translate(0, hiltPivotY);
      ctx.rotate(swingAngleOffset);
      ctx.translate(0, -hiltPivotY);
    }

    drawSwordShape(ctx, skin, this.engine.swingIsCrit && sp < 0.7 ? 1.12 : 1.0, false);

    ctx.restore();
  }
}
