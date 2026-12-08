import './style.css';
import { sound } from './audio';
import {
  ACTIVE_SKILLS,
  ARTIFACTS,
  BESTIARY_SPECIES,
  BLADE_RUNES,
  HUNTER_MILESTONES,
  SPIRIT_BLADES,
  SWORD_SKINS,
  getBiomeForStage,
  getNextSwordMasteryInfo,
  getSpiritPerkCost,
  getSwordMasteryMultiplier,
} from './data';
import { GameEngine } from './engine';
import { formatNumber, formatPercent, formatTime } from './format';
import { GameRenderer } from './renderer';
import {
  getArtifactPixelIconUrl,
  getBestiaryPortraitDataUrl,
  getKnightIdleWebpUrl,
  getPixelUiIconUrl,
  getSpiritPixelIconUrl,
  getSwordPreviewDataUrl,
  getTitanIdleWebpUrl,
} from './sprites';
import { BuyMode, SkillId, TabId } from './types';

const engine = new GameEngine();

const arenaCanvas = document.getElementById('arena-canvas') as HTMLCanvasElement;
const cursorCanvas = document.getElementById('cursor-canvas') as HTMLCanvasElement;
const scanlineOverlayEl = document.getElementById('scanline-overlay')!;
const renderer = new GameRenderer(engine, arenaCanvas, cursorCanvas);

// Top-left Forged Iron utility buttons
const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
const iconSoundOn = document.getElementById('icon-sound-on')!;
const iconSoundOff = document.getElementById('icon-sound-off')!;
const settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
const statsBtn = document.getElementById('stats-btn') as HTMLButtonElement;
const homeBtn = document.getElementById('home-btn') as HTMLButtonElement;

// Stage & Boss HUD
const biomeLabelEl = document.getElementById('biome-label')!;
const stageCurrEl = document.getElementById('stage-curr')!;
const bossToggleBtn = document.getElementById('boss-toggle-btn') as HTMLButtonElement;
const bossToggleLabelEl = document.getElementById('boss-toggle-label')!;

const monsterNameEl = document.getElementById('monster-name')!;
const monsterEpithetEl = document.getElementById('monster-epithet')!;
const activeBoonsRowEl = document.getElementById('active-boons-row')!;
const waveBadgeEl = document.getElementById('wave-badge')!;
const hpBarOuterEl = document.getElementById('hp-bar-outer')!;
const hpBarFillEl = document.getElementById('hp-bar-fill')!;
const hpBarTextEl = document.getElementById('hp-bar-text')!;
const bossTimerWrapEl = document.getElementById('boss-timer-wrap')!;
const bossTimerFillEl = document.getElementById('boss-timer-fill')!;
const bossTimerLabelEl = document.getElementById('boss-timer-label')!;
const comboPillEl = document.getElementById('combo-pill')!;

// Skill Dock & Forge Panel
const skillDockEl = document.getElementById('skill-dock')!;
const goldValueEl = document.getElementById('gold-value')!;
const relicValueEl = document.getElementById('relic-value')!;
const slashDmgValueEl = document.getElementById('slash-dmg-value')!;
const spiritDpsValueEl = document.getElementById('spirit-dps-value')!;
const critChanceValueEl = document.getElementById('crit-chance-value')!;

const buyModeBarEl = document.getElementById('buy-mode-bar')!;
const upgradeListEl = document.getElementById('upgrade-list')!;

// Home & Modals
const homeScreenEl = document.getElementById('home-screen')!;
const btnStartHunt = document.getElementById('btn-start-hunt')!;
const modalBackdropEl = document.getElementById('modal-backdrop')!;
const modalCardEl = document.getElementById('modal-card')!;

// Hydrate static pixel UI icons
(document.getElementById('top-trophy-icon') as HTMLImageElement).src = getPixelUiIconUrl('trophy');
(document.getElementById('gold-pixel-icon') as HTMLImageElement).src = getPixelUiIconUrl('coin');
(document.getElementById('relic-pixel-icon') as HTMLImageElement).src = getPixelUiIconUrl('relic');
(document.getElementById('tab-icon-blade') as HTMLImageElement).src = getPixelUiIconUrl('blade');
(document.getElementById('tab-icon-spirits') as HTMLImageElement).src = getPixelUiIconUrl('spirits');
(document.getElementById('tab-icon-armory') as HTMLImageElement).src = getPixelUiIconUrl('armory');
(document.getElementById('tab-icon-relics') as HTMLImageElement).src = getPixelUiIconUrl('trophy');

type IronState = 'state-ready' | 'state-accent' | 'state-muted' | 'state-danger';

let activeTab: TabId = 'blade';
let buyMode: BuyMode = 1;
let resetConfirmArmed = false;

function applyThemeAndScanlines(): void {
  document.documentElement.dataset.theme = engine.state.themeMode || 'dark';
  scanlineOverlayEl.classList.toggle('hidden', !engine.state.crtScanlines);
}
applyThemeAndScanlines();

if (engine.state.stats.totalSlashes === 0) {
  openHomeScreen();
} else {
  sound.startMusic();
}

function openHomeScreen(): void {
  homeScreenEl.classList.remove('hidden');
}

function closeHomeScreen(): void {
  homeScreenEl.classList.add('hidden');
  sound.startMusic();
}

btnStartHunt.addEventListener('click', () => {
  sound.startMusic();
  engine.triggerCursorSwing(true);
  closeHomeScreen();
});

homeBtn.addEventListener('click', () => {
  openHomeScreen();
});

// ============================================================================
// POINTER / PIXEL SWORD INPUT (CLICK + HOLD-WHIP SWIPE SLASHING!)
// ============================================================================

let isArenaBladeHeld = false;
let isSpaceBladeHeld = false;

window.addEventListener(
  'pointermove',
  (e) => {
    const overlaysClosed =
      homeScreenEl.classList.contains('hidden') && modalBackdropEl.classList.contains('hidden');
    engine.updateCursor(
      e.clientX,
      e.clientY,
      (isArenaBladeHeld || isSpaceBladeHeld) && overlaysClosed
    );
  },
  { passive: true }
);

window.addEventListener('pointerup', (e) => {
  if (!isArenaBladeHeld) return;
  isArenaBladeHeld = false;
  if (!isSpaceBladeHeld) {
    engine.endBladeHold(e.clientX, e.clientY);
  }
});

window.addEventListener('pointercancel', () => {
  isArenaBladeHeld = false;
  if (!isSpaceBladeHeld) {
    engine.endBladeHold();
  }
});

window.addEventListener('blur', () => {
  isArenaBladeHeld = false;
  isSpaceBladeHeld = false;
  engine.endBladeHold();
});

window.addEventListener('pointerdown', (e) => {
  sound.startMusic();
  const target = e.target as HTMLElement | null;
  if (target === arenaCanvas) return;
  engine.updateCursor(e.clientX, e.clientY, false);
  if (target) {
    engine.triggerCursorSwing(false);
  }
});

arenaCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

arenaCanvas.addEventListener('pointerdown', (e) => {
  sound.startMusic();
  if (e.button !== 0 && e.button !== 2) return;
  if (!homeScreenEl.classList.contains('hidden') || !modalBackdropEl.classList.contains('hidden')) {
    return;
  }
  e.preventDefault();
  isArenaBladeHeld = true;
  engine.beginBladeHold(e.clientX, e.clientY);
  engine.updateCursor(e.clientX, e.clientY, true);
  engine.performClickSlash(e.clientX, e.clientY);
});

const SECRET_DEV_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'Enter',
] as const;
let secretKeyBuffer: string[] = [];

window.addEventListener(
  'keydown',
  (e) => {
    const isFormField =
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement;
    if (e.repeat || isFormField) return;

    const normalizedKey = e.key === 'NumpadEnter' ? 'Enter' : e.key;
    secretKeyBuffer.push(normalizedKey);
    if (secretKeyBuffer.length > SECRET_DEV_SEQ.length) {
      secretKeyBuffer.shift();
    }
    if (
      secretKeyBuffer.length === SECRET_DEV_SEQ.length &&
      SECRET_DEV_SEQ.every((k, idx) => secretKeyBuffer[idx] === k)
    ) {
      e.preventDefault();
      e.stopPropagation();
      secretKeyBuffer = [];
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (!homeScreenEl.classList.contains('hidden')) {
        closeHomeScreen();
      }
      sound.startMusic();
      sound.playPrestige();
      openDevModal();
    }
  },
  { capture: true }
);

window.addEventListener('keydown', (e) => {
  sound.startMusic();

  if (!modalBackdropEl.classList.contains('hidden')) {
    if (e.key === 'Escape') closeModal();
    return;
  }

  if (!homeScreenEl.classList.contains('hidden')) {
    if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      closeHomeScreen();
    }
    return;
  }

  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    return;
  }

  if (e.code === 'Space') {
    const isFormField =
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement;
    if (isFormField) return;
    e.preventDefault();
    // Ignore OS key-repeat while Space is held so Space works identically to holding the mouse button!
    if (e.repeat || isSpaceBladeHeld) return;

    isSpaceBladeHeld = true;
    const ax = engine.cursorVisible ? engine.cursorX : engine.monster.x;
    const ay = engine.cursorVisible ? engine.cursorY : engine.monster.y;
    if (!isArenaBladeHeld) {
      engine.beginBladeHold(ax, ay);
    }
    engine.updateCursor(ax, ay, true);
    engine.performClickSlash(ax, ay);
    return;
  }

  const skillByKey = ACTIVE_SKILLS.find((s) => s.hotkey === e.key);
  if (skillByKey) {
    if (engine.activateSkill(skillByKey.id)) {
      updateSkillDock();
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code !== 'Space') return;
  if (!isSpaceBladeHeld) return;
  e.preventDefault();
  isSpaceBladeHeld = false;
  if (!isArenaBladeHeld) {
    const rx = engine.cursorVisible ? engine.cursorX : undefined;
    const ry = engine.cursorVisible ? engine.cursorY : undefined;
    engine.endBladeHold(rx, ry);
  }
});

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('beforeunload', () => engine.saveState());

// ============================================================================
// TOP CONTROLS, FORGED TABS & MULTIPLIER CHIPS
// ============================================================================

bossToggleBtn.addEventListener('click', () => {
  if (engine.isBossEncounter()) {
    engine.leaveBoss();
  } else {
    engine.challengeBoss();
  }
});

function syncMuteButton(): void {
  const muted = engine.state.muted;
  iconSoundOn.classList.toggle('hidden', muted);
  iconSoundOff.classList.toggle('hidden', !muted);
  muteBtn.classList.toggle('is-muted', muted);
}
syncMuteButton();

function toggleMute(): void {
  engine.state.muted = !engine.state.muted;
  sound.setMuted(engine.state.muted);
  syncMuteButton();
  engine.saveState();
}

muteBtn.addEventListener('click', toggleMute);
settingsBtn.addEventListener('click', openSettingsModal);
statsBtn.addEventListener('click', () => openStatsModal('milestones'));

modalBackdropEl.addEventListener('click', (e) => {
  if (e.target === modalBackdropEl) closeModal();
});

document.querySelectorAll<HTMLButtonElement>('.forge-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab as TabId;
    if (!tab || tab === activeTab) return;
    activeTab = tab;

    document.querySelectorAll<HTMLButtonElement>('.forge-tab').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });

    buyModeBarEl.classList.toggle('hidden', activeTab === 'armory' || activeTab === 'relics');
    rebuildUpgradeList();
  });
});

document.querySelectorAll<HTMLButtonElement>('.mult-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const raw = btn.dataset.mult;
    buyMode = raw === 'max' ? 'max' : (Number(raw) as 1 | 10 | 100);
    document.querySelectorAll<HTMLButtonElement>('.mult-chip').forEach((b) => {
      const sel = b === btn;
      b.classList.toggle('active', sel);
      b.classList.toggle('state-ready', sel);
      b.classList.toggle('state-muted', !sel);
    });
    refreshLiveUpgradeValues();
  });
});

// ============================================================================
// PERSISTENT 6-SKILL FORGED IRON RACK
// ============================================================================

const skillSlotEls = new Map<SkillId, { btn: HTMLButtonElement; status: HTMLSpanElement }>();

function initSkillDock(): void {
  skillDockEl.innerHTML = '';
  for (const sk of ACTIVE_SKILLS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'iron-btn skill-slot state-muted';
    btn.title = `${sk.name} [${sk.hotkey}]`;

    const hk = document.createElement('span');
    hk.className = 'skill-hotkey-cap';
    hk.textContent = sk.hotkey;

    const iconImg = document.createElement('img');
    iconImg.className = 'pixel-icon-sm monochrome-icon';
    iconImg.src = getPixelUiIconUrl(sk.id);
    iconImg.alt = '';

    const status = document.createElement('span');
    status.className = 'skill-status-tag';
    status.textContent = `L.${sk.unlockSwordLevel}`;

    btn.append(hk, iconImg, status);
    btn.addEventListener('click', () => {
      if (engine.activateSkill(sk.id)) {
        updateSkillDock();
      }
    });

    skillDockEl.appendChild(btn);
    skillSlotEls.set(sk.id, { btn, status });
  }
}

function updateSkillDock(): void {
  for (const sk of ACTIVE_SKILLS) {
    const refs = skillSlotEls.get(sk.id);
    if (!refs) continue;
    const st = engine.state.skills[sk.id];

    refs.btn.classList.remove('state-ready', 'state-accent', 'state-muted', 'active-buff');
    if (st.level <= 0) {
      refs.btn.classList.add('state-muted');
      refs.btn.disabled = true;
      refs.status.textContent =
        engine.state.swordLevel >= sk.unlockSwordLevel ? 'BUY' : `L.${sk.unlockSwordLevel}`;
    } else if (st.activeRemaining > 0) {
      refs.btn.classList.add('active-buff');
      refs.btn.disabled = false;
      refs.status.textContent = `${Math.ceil(st.activeRemaining)}S`;
    } else if (st.cooldownRemaining > 0) {
      refs.btn.classList.add('state-muted');
      refs.btn.disabled = true;
      refs.status.textContent = formatTime(st.cooldownRemaining);
    } else {
      refs.btn.disabled = false;
      refs.status.textContent = 'AUTO';
    }
  }
}

// ============================================================================
// PERSISTENT UPGRADE CARDS WITH FORGED IRON BUTTONS
// ============================================================================

type DynamicUpdater = () => void;
let liveCardUpdaters: DynamicUpdater[] = [];
let lastRenderedVisibleSpiritCount = -1;

function makeIronBuyButton(): {
  btn: HTMLButtonElement;
  top: HTMLSpanElement;
  cost: HTMLSpanElement;
} {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'iron-btn buy-iron-btn state-ready';

  const top = document.createElement('span');
  top.className = 'btn-top';

  const cost = document.createElement('span');
  cost.className = 'btn-cost';

  btn.append(top, cost);
  return { btn, top, cost };
}

function setIronButtonState(btn: HTMLButtonElement, activeState: IronState, enabled: boolean): void {
  btn.classList.remove('state-ready', 'state-accent', 'state-muted', 'state-danger');
  btn.classList.add(enabled ? activeState : 'state-muted');
  btn.disabled = !enabled;
}

function getVisibleSpiritsCount(): number {
  let highestOwnedIdx = -1;
  for (let i = 0; i < SPIRIT_BLADES.length; i++) {
    if ((engine.state.spiritLevels[SPIRIT_BLADES[i].id] ?? 0) > 0) {
      highestOwnedIdx = i;
    }
  }
  return Math.min(SPIRIT_BLADES.length, Math.max(4, highestOwnedIdx + 3));
}

function rebuildUpgradeList(): void {
  liveCardUpdaters = [];
  upgradeListEl.innerHTML = '';

  if (activeTab === 'blade') {
    buildBladeTab();
  } else if (activeTab === 'spirits') {
    buildSpiritsTab();
  } else if (activeTab === 'armory') {
    buildArmoryTab();
  } else if (activeTab === 'relics') {
    buildRelicsTab();
  }

  refreshLiveUpgradeValues();
}

function buildBladeTab(): void {
  // 1. Primary Mouse Sword Upgrade Card
  const swordCard = document.createElement('div');
  swordCard.className = 'upgrade-card highlight-card';

  const left = document.createElement('div');
  left.className = 'card-left';

  const preview = document.createElement('img');
  preview.className = 'sword-pixel-preview';
  preview.alt = '';

  const info = document.createElement('div');
  info.className = 'card-info';
  const titleRow = document.createElement('div');
  titleRow.className = 'card-title-row';
  const titleEl = document.createElement('span');
  titleEl.className = 'card-title';
  const lvlEl = document.createElement('span');
  lvlEl.className = 'card-lvl';
  titleRow.append(titleEl, lvlEl);

  const subEl = document.createElement('div');
  subEl.className = 'card-sub';
  info.append(titleRow, subEl);
  left.append(preview, info);

  const { btn: buyBtn, top: btnTop, cost: btnCost } = makeIronBuyButton();
  buyBtn.addEventListener('click', () => {
    if (engine.upgradeSword(buyMode)) {
      rebuildUpgradeList();
    }
  });

  swordCard.append(left, buyBtn);
  upgradeListEl.appendChild(swordCard);

  let renderedSkinId = '';
  liveCardUpdaters.push(() => {
    const skin = engine.getEquippedSwordSkin();
    if (renderedSkinId !== skin.id) {
      renderedSkinId = skin.id;
      preview.src = getSwordPreviewDataUrl(skin);
    }

    const mastery = getNextSwordMasteryInfo(engine.state.swordLevel);
    const curMult = getSwordMasteryMultiplier(engine.state.swordLevel);
    titleEl.textContent = skin.name;
    lvlEl.textContent = `LV.${engine.state.swordLevel}`;
    subEl.textContent = `Slash ${formatNumber(Math.round(engine.getSlashDamage()))} / Mastery x${formatNumber(curMult, 1)} (x${mastery.mult} @ Lv.${mastery.nextLevel})`;

    const quote = engine.getSwordBulkBuyQuote(buyMode);
    const canAfford = engine.state.gold >= quote.cost;
    btnTop.textContent = `LVL +${quote.count}`;
    btnCost.textContent = `${formatNumber(quote.cost)} G`;
    setIronButtonState(buyBtn, 'state-ready', canAfford);
  });

  // 2. Elemental Blade Runes (Passive Combat Enchantments!)
  const runeHeading = document.createElement('div');
  runeHeading.className = 'section-heading';
  runeHeading.textContent = 'ELEMENTAL BLADE RUNES (ON-SLASH ENCHANTMENTS)';
  upgradeListEl.appendChild(runeHeading);

  for (const rune of BLADE_RUNES) {
    const rCard = document.createElement('div');
    rCard.className = 'upgrade-card';

    const rLeft = document.createElement('div');
    rLeft.className = 'card-left';

    const rBadge = document.createElement('div');
    rBadge.className = 'card-badge';
    const rIcon = document.createElement('img');
    rIcon.className = 'pixel-icon-md';
    rIcon.src = getPixelUiIconUrl(rune.id);
    rIcon.alt = '';
    rBadge.appendChild(rIcon);

    const rInfo = document.createElement('div');
    rInfo.className = 'card-info';
    const rTitleRow = document.createElement('div');
    rTitleRow.className = 'card-title-row';
    const rTitle = document.createElement('span');
    rTitle.className = 'card-title';
    rTitle.textContent = rune.name;
    const rLvl = document.createElement('span');
    rLvl.className = 'card-lvl';
    rTitleRow.append(rTitle, rLvl);

    const rSub = document.createElement('div');
    rSub.className = 'card-sub';
    rInfo.append(rTitleRow, rSub);
    rLeft.append(rBadge, rInfo);

    const { btn: rBtn, top: rBtnTop, cost: rBtnCost } = makeIronBuyButton();
    rBtn.addEventListener('click', () => {
      if (engine.buyOrUpgradeRune(rune.id)) {
        refreshLiveUpgradeValues();
      }
    });

    rCard.append(rLeft, rBtn);
    upgradeListEl.appendChild(rCard);

    liveCardUpdaters.push(() => {
      const curLvl = engine.state.runeLevels?.[rune.id] ?? 0;
      const unlockedBySword = engine.state.swordLevel >= rune.unlockSwordLevel;
      const isMax = curLvl >= rune.maxLevel;
      const cost = engine.getRuneCost(rune);

      rIcon.style.opacity = curLvl > 0 ? '1' : unlockedBySword ? '0.8' : '0.38';
      rLvl.textContent =
        curLvl > 0
          ? isMax
            ? `RANK ${curLvl} MAX`
            : `RANK ${curLvl}/${rune.maxLevel}`
          : `REQ LV.${rune.unlockSwordLevel}`;
      rSub.textContent = rune.getDescription(Math.max(1, curLvl));

      if (isMax) {
        rBtnTop.textContent = 'MAXED';
        rBtnCost.textContent = '-';
        setIronButtonState(rBtn, 'state-muted', false);
      } else if (!unlockedBySword) {
        rBtnTop.textContent = 'LOCKED';
        rBtnCost.textContent = `LV.${rune.unlockSwordLevel}`;
        setIronButtonState(rBtn, 'state-muted', false);
      } else {
        const can = engine.state.gold >= cost;
        rBtnTop.textContent = curLvl === 0 ? 'INSCRIBE' : 'RANK +1';
        rBtnCost.textContent = `${formatNumber(cost)} G`;
        setIronButtonState(rBtn, 'state-ready', can);
      }
    });
  }

  // 3. Auto-Firing Blade Skills
  const heading = document.createElement('div');
  heading.className = 'section-heading';
  heading.textContent = 'AUTO-FIRING BLADE SKILLS';
  upgradeListEl.appendChild(heading);

  for (const sk of ACTIVE_SKILLS) {
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const sLeft = document.createElement('div');
    sLeft.className = 'card-left';

    const badge = document.createElement('div');
    badge.className = 'card-badge';
    const iconImg = document.createElement('img');
    iconImg.className = 'pixel-icon-md monochrome-icon';
    iconImg.src = getPixelUiIconUrl(sk.id);
    iconImg.alt = '';
    badge.appendChild(iconImg);

    const sInfo = document.createElement('div');
    sInfo.className = 'card-info';
    const sTitleRow = document.createElement('div');
    sTitleRow.className = 'card-title-row';
    const sTitle = document.createElement('span');
    sTitle.className = 'card-title';
    sTitle.textContent = sk.name;
    const sLvl = document.createElement('span');
    sLvl.className = 'card-lvl';
    sTitleRow.append(sTitle, sLvl);

    const sSub = document.createElement('div');
    sSub.className = 'card-sub';
    sInfo.append(sTitleRow, sSub);
    sLeft.append(badge, sInfo);

    const { btn: sBtn, top: sBtnTop, cost: sBtnCost } = makeIronBuyButton();
    sBtn.addEventListener('click', () => {
      if (engine.buyOrUpgradeSkill(sk.id)) {
        refreshLiveUpgradeValues();
        updateSkillDock();
      }
    });

    card.append(sLeft, sBtn);
    upgradeListEl.appendChild(card);

    liveCardUpdaters.push(() => {
      const st = engine.state.skills[sk.id];
      const unlockedBySword = engine.state.swordLevel >= sk.unlockSwordLevel;
      const cost = engine.getSkillUpgradeCost(sk);

      sLvl.textContent = st.level > 0 ? `RANK ${st.level}` : `REQ LV.${sk.unlockSwordLevel}`;
      sSub.textContent = `${sk.getDescription(Math.max(1, st.level))} (${engine.getSkillCooldownSeconds(sk)}s CD)`;

      if (!unlockedBySword) {
        sBtnTop.textContent = 'LOCKED';
        sBtnCost.textContent = `LV.${sk.unlockSwordLevel}`;
        setIronButtonState(sBtn, 'state-muted', false);
      } else {
        const can = engine.state.gold >= cost;
        sBtnTop.textContent = st.level === 0 ? 'UNLOCK' : 'RANK +1';
        sBtnCost.textContent = `${formatNumber(cost)} G`;
        setIronButtonState(sBtn, 'state-ready', can);
      }
    });
  }
}

function buildSpiritsTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = 'SPIRIT BLADES (PASSIVE AUTO-SLASH)';
  upgradeListEl.appendChild(note);

  const visibleCount = getVisibleSpiritsCount();
  lastRenderedVisibleSpiritCount = visibleCount;

  for (let i = 0; i < visibleCount; i++) {
    const sp = SPIRIT_BLADES[i];
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const left = document.createElement('div');
    left.className = 'card-left';

    const badge = document.createElement('div');
    badge.className = 'card-badge';
    const spIcon = document.createElement('img');
    spIcon.className = 'pixel-icon-md monochrome-icon';
    spIcon.src = getSpiritPixelIconUrl(sp.id, sp.accentColor, sp.glowColor, i);
    spIcon.alt = '';
    badge.appendChild(spIcon);

    const info = document.createElement('div');
    info.className = 'card-info';
    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';
    const titleEl = document.createElement('span');
    titleEl.className = 'card-title';
    titleEl.textContent = sp.name;
    const lvlEl = document.createElement('span');
    lvlEl.className = 'card-lvl';
    titleRow.append(titleEl, lvlEl);

    const subEl = document.createElement('div');
    subEl.className = 'card-sub';

    const perkRow = document.createElement('div');
    perkRow.className = 'perk-row';
    const perkBtns: HTMLButtonElement[] = [];

    sp.perks.forEach((perk, pIdx) => {
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'perk-chip';
      pBtn.title = `Lv.${perk.unlockLevel}: ${perk.label}`;
      pBtn.addEventListener('click', () => {
        if (engine.buySpiritPerk(sp.id, pIdx)) {
          refreshLiveUpgradeValues();
        }
      });
      perkBtns.push(pBtn);
      perkRow.appendChild(pBtn);
    });

    info.append(titleRow, subEl, perkRow);
    left.append(badge, info);

    const { btn: buyBtn, top: btnTop, cost: btnCost } = makeIronBuyButton();
    buyBtn.addEventListener('click', () => {
      if (engine.upgradeSpirit(sp.id, buyMode)) {
        if (getVisibleSpiritsCount() !== lastRenderedVisibleSpiritCount) {
          rebuildUpgradeList();
        } else {
          refreshLiveUpgradeValues();
        }
      }
    });

    card.append(left, buyBtn);
    upgradeListEl.appendChild(card);

    liveCardUpdaters.push(() => {
      const curLvl = engine.state.spiritLevels[sp.id] ?? 0;
      const dps = engine.getSingleSpiritDps(sp);
      lvlEl.textContent = curLvl > 0 ? `LV.${curLvl}` : 'LOCKED';
      subEl.textContent =
        curLvl > 0
          ? `${sp.title} / ${formatNumber(dps, 1)} DPS`
          : `${sp.title} / Base ${formatNumber(sp.baseDps * engine.getAllDamageMultiplier(), 1)} DPS`;

      const unlockedPerks = engine.state.unlockedPerks[sp.id] ?? [];
      sp.perks.forEach((perk, pIdx) => {
        const pBtn = perkBtns[pIdx];
        const isOwned = unlockedPerks.includes(pIdx);
        const canUnlock = curLvl >= perk.unlockLevel && !isOwned;
        const pCost = getSpiritPerkCost(sp, perk);

        pBtn.classList.remove('owned', 'buyable');
        if (isOwned) {
          pBtn.classList.add('owned');
          pBtn.textContent = `OK L.${perk.unlockLevel}`;
          pBtn.disabled = true;
        } else if (canUnlock) {
          pBtn.classList.add('buyable');
          pBtn.textContent = `${perk.label} (${formatNumber(pCost)}G)`;
          pBtn.disabled = engine.state.gold < pCost;
        } else {
          pBtn.textContent = `L.${perk.unlockLevel}`;
          pBtn.disabled = true;
        }
      });

      const quote = engine.getSpiritBulkBuyQuote(sp, buyMode);
      const can = engine.state.gold >= quote.cost;
      btnTop.textContent = curLvl === 0 && quote.count === 1 ? 'FORGE' : `LVL +${quote.count}`;
      btnCost.textContent = `${formatNumber(quote.cost)} G`;
      setIronButtonState(buyBtn, 'state-ready', can);
    });
  }
}

function buildArmoryTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = `${SWORD_SKINS.length} PIXEL SWORD CURSORS (UNLOCKED BONUSES STACK)`;
  upgradeListEl.appendChild(note);

  for (const skin of SWORD_SKINS) {
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const left = document.createElement('div');
    left.className = 'card-left';

    const preview = document.createElement('img');
    preview.className = 'sword-pixel-preview';
    preview.src = getSwordPreviewDataUrl(skin);
    preview.alt = skin.name;

    const info = document.createElement('div');
    info.className = 'card-info';
    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';
    const titleEl = document.createElement('span');
    titleEl.className = 'card-title';
    titleEl.textContent = skin.name;
    const bonusEl = document.createElement('span');
    bonusEl.className = 'card-lvl';
    bonusEl.textContent = skin.bonusLabel;
    titleRow.append(titleEl, bonusEl);

    const subEl = document.createElement('div');
    subEl.className = 'card-sub';
    info.append(titleRow, subEl);
    left.append(preview, info);

    const { btn: actionBtn, top: btnTop, cost: btnSub } = makeIronBuyButton();
    actionBtn.addEventListener('click', () => {
      if (engine.equipSwordSkin(skin.id)) {
        refreshLiveUpgradeValues();
      }
    });

    card.append(left, actionBtn);
    upgradeListEl.appendChild(card);

    liveCardUpdaters.push(() => {
      const unlocked = engine.state.unlockedSwordIds.includes(skin.id);
      const equipped = engine.state.equippedSwordId === skin.id;

      preview.style.opacity = unlocked ? '1' : '0.32';
      subEl.textContent = unlocked
        ? skin.subtitle
        : skin.unlockSwordLevel > 0
          ? `Unlock at Sword Lv.${skin.unlockSwordLevel} or Stage ${skin.unlockStage}`
          : `Unlock at Stage ${skin.unlockStage}`;

      if (!unlocked) {
        actionBtn.style.opacity = '';
        btnTop.textContent = 'LOCKED';
        btnSub.textContent = `STG ${skin.unlockStage}`;
        setIronButtonState(actionBtn, 'state-muted', false);
      } else if (equipped) {
        btnTop.textContent = 'EQUIPPED';
        btnSub.textContent = 'ACTIVE';
        setIronButtonState(actionBtn, 'state-accent', true);
        actionBtn.disabled = true;
        actionBtn.style.opacity = '1';
      } else {
        actionBtn.style.opacity = '';
        btnTop.textContent = 'EQUIP';
        btnSub.textContent = 'CURSOR';
        setIronButtonState(actionBtn, 'state-ready', true);
      }
    });
  }
}

function buildRelicsTab(): void {
  // 1. Hunt Ascension Card
  const prestigeCard = document.createElement('div');
  prestigeCard.className = 'upgrade-card highlight-card';

  const pLeft = document.createElement('div');
  pLeft.className = 'card-left';
  const pBadge = document.createElement('div');
  pBadge.className = 'card-badge';
  const pIcon = document.createElement('img');
  pIcon.className = 'pixel-icon-md monochrome-icon';
  pIcon.src = getPixelUiIconUrl('relic');
  pIcon.alt = '';
  pBadge.appendChild(pIcon);

  const pInfo = document.createElement('div');
  pInfo.className = 'card-info';
  const pTitle = document.createElement('div');
  pTitle.className = 'card-title';
  pTitle.textContent = 'Hunt Ascension (Prestige)';
  const pSub = document.createElement('div');
  pSub.className = 'card-sub';
  pInfo.append(pTitle, pSub);
  pLeft.append(pBadge, pInfo);

  const { btn: pBtn, top: pBtnTop, cost: pBtnVal } = makeIronBuyButton();
  pBtn.addEventListener('click', () => {
    if (!engine.canPrestige()) return;
    openPrestigeModal();
  });

  prestigeCard.append(pLeft, pBtn);
  upgradeListEl.appendChild(prestigeCard);

  liveCardUpdaters.push(() => {
    const can = engine.canPrestige();
    const pending = engine.getPendingPrestigeRelics();
    pSub.textContent = can
      ? `Reset stage & gold to forge +${formatNumber(pending)} Boss Relics. Swords & Artifacts stay.`
      : 'Reach Sword Lv. 80 or Stage 10 to unlock Hunt Ascension.';
    pBtnTop.textContent = can ? 'ASCEND' : 'LOCKED';
    pBtnVal.textContent = can ? `+${formatNumber(pending)} REL` : 'STG 10';
    setIronButtonState(pBtn, 'state-accent', can);
  });

  // 2. Summon Artifact Card
  const unowned = engine.getUnownedArtifacts();
  if (unowned.length > 0) {
    const sumCard = document.createElement('div');
    sumCard.className = 'upgrade-card';

    const sLeft = document.createElement('div');
    sLeft.className = 'card-left';
    const sBadge = document.createElement('div');
    sBadge.className = 'card-badge';
    const sIcon = document.createElement('img');
    sIcon.className = 'pixel-icon-md monochrome-icon';
    sIcon.src = getPixelUiIconUrl('trophy');
    sIcon.alt = '';
    sBadge.appendChild(sIcon);

    const sInfo = document.createElement('div');
    sInfo.className = 'card-info';
    const sTitle = document.createElement('div');
    sTitle.className = 'card-title';
    sTitle.textContent = `Summon Artifact (${engine.getOwnedArtifactCount()}/${ARTIFACTS.length})`;
    const sSub = document.createElement('div');
    sSub.className = 'card-sub';
    sSub.textContent = 'Every Artifact also grants permanent +All Damage %.';
    sInfo.append(sTitle, sSub);
    sLeft.append(sBadge, sInfo);

    const { btn: sBtn, top: sBtnTop, cost: sBtnCost } = makeIronBuyButton();
    sBtnTop.textContent = 'SUMMON';
    sBtn.addEventListener('click', () => {
      if (engine.summonArtifact()) {
        rebuildUpgradeList();
      }
    });

    sumCard.append(sLeft, sBtn);
    upgradeListEl.appendChild(sumCard);

    liveCardUpdaters.push(() => {
      const cost = engine.getNextArtifactSummonCost();
      const can = engine.state.relics >= cost;
      sBtnCost.textContent = `${formatNumber(cost)} REL`;
      setIronButtonState(sBtn, 'state-accent', can);
    });
  }

  // 3. Owned Artifacts
  const heading = document.createElement('div');
  heading.className = 'section-heading';
  heading.textContent = `ANCIENT ARTIFACTS (+${Math.round(engine.getArtifactAllDamageBonus() * 100)}% ALL DMG)`;
  upgradeListEl.appendChild(heading);

  const ownedList = ARTIFACTS.filter((a) => (engine.state.artifacts[a.id] ?? 0) > 0);
  if (ownedList.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card-sub';
    empty.style.padding = '8px 4px';
    empty.textContent =
      'Slay Stage 5+ World Bosses or Ascend at Stage 10 to claim Boss Relics.';
    upgradeListEl.appendChild(empty);
    return;
  }

  for (const art of ownedList) {
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const left = document.createElement('div');
    left.className = 'card-left';
    const badge = document.createElement('div');
    badge.className = 'card-badge';
    const artIcon = document.createElement('img');
    artIcon.className = 'pixel-icon-md monochrome-icon';
    artIcon.src = getArtifactPixelIconUrl(art.id);
    artIcon.alt = '';
    badge.appendChild(artIcon);

    const info = document.createElement('div');
    info.className = 'card-info';
    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';
    const titleEl = document.createElement('span');
    titleEl.className = 'card-title';
    titleEl.textContent = art.name;
    const lvlEl = document.createElement('span');
    lvlEl.className = 'card-lvl';
    titleRow.append(titleEl, lvlEl);

    const subEl = document.createElement('div');
    subEl.className = 'card-sub';
    info.append(titleRow, subEl);
    left.append(badge, info);

    const { btn, top: btnTop, cost: btnCost } = makeIronBuyButton();
    btn.addEventListener('click', () => {
      if (engine.upgradeArtifact(art.id)) {
        heading.textContent = `ANCIENT ARTIFACTS (+${Math.round(engine.getArtifactAllDamageBonus() * 100)}% ALL DMG)`;
        refreshLiveUpgradeValues();
      }
    });

    card.append(left, btn);
    upgradeListEl.appendChild(card);

    liveCardUpdaters.push(() => {
      const lvl = engine.state.artifacts[art.id] ?? 0;
      const isMax = art.maxLevel > 0 && lvl >= art.maxLevel;
      lvlEl.textContent = isMax ? `LV.${lvl} MAX` : `LV.${lvl}`;
      subEl.textContent = `${art.formatEffect(lvl)} / +${Math.round(lvl * art.allDamagePerLevel * 100)}% All DMG`;

      if (isMax) {
        btnTop.textContent = 'MAXED';
        btnCost.textContent = '-';
        setIronButtonState(btn, 'state-muted', false);
      } else {
        const nextCost = art.costFormula(lvl + 1);
        const can = engine.state.relics >= nextCost;
        btnTop.textContent = 'LVL +1';
        btnCost.textContent = `${formatNumber(nextCost)} REL`;
        setIronButtonState(btn, 'state-ready', can);
      }
    });
  }
}

function refreshLiveUpgradeValues(): void {
  for (const fn of liveCardUpdaters) {
    fn();
  }
}

// ============================================================================
// FORGED IRON MODALS (SETTINGS, STATS, PRESTIGE & OFFLINE)
// ============================================================================

function closeModal(): void {
  modalBackdropEl.classList.add('hidden');
  modalCardEl.classList.remove('ledger-modal');
  resetConfirmArmed = false;
}

const X_ICON_SVG = `
  <svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true">
    <path d="M18 18L46 46M46 18L18 46" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="square"/>
  </svg>
`;

function openSettingsModal(): void {
  const bgmPct = Math.round((engine.state.bgmVolume ?? 0.5) * 100);
  const pct = Math.round((engine.state.sfxVolume ?? 0.8) * 100);
  const isDark = (engine.state.themeMode || 'dark') === 'dark';

  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="iron-tag">SYSTEM</span>
        <h2 class="plate-heading">SETTINGS</h2>
      </div>
      <button type="button" class="iron-btn iron-icon-btn" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">UI Theme</span>
        <div class="toggle-duo">
          <button type="button" id="theme-dark-btn" class="iron-btn iron-btn-sm ${isDark ? 'state-ready' : 'state-muted'}">
            DARK IRON
          </button>
          <button type="button" id="theme-light-btn" class="iron-btn iron-btn-sm ${!isDark ? 'state-ready' : 'state-muted'}">
            LIGHT STONE
          </button>
        </div>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">CRT Pixel Scanlines</span>
        <button type="button" id="scanline-toggle-btn" class="iron-btn iron-btn-sm ${engine.state.crtScanlines ? 'state-ready' : 'state-muted'}">
          ${engine.state.crtScanlines ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">Spirit Slash VFX</span>
        <button type="button" id="spirit-vfx-btn" class="iron-btn iron-btn-sm ${engine.state.showSpiritSlashes ? 'state-ready' : 'state-muted'}">
          ${engine.state.showSpiritSlashes ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">Music Volume</span>
        <span id="bgm-badge" class="iron-tag">${bgmPct}%</span>
      </div>
      <input id="bgm-slider" class="iron-slider" type="range" min="0" max="100" step="5" value="${bgmPct}" />
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">SFX Volume</span>
        <span id="vol-badge" class="iron-tag">${pct}%</span>
      </div>
      <input id="vol-slider" class="iron-slider" type="range" min="0" max="100" step="5" value="${pct}" />
    </div>

    <div class="modal-footer-row">
      <button type="button" class="iron-btn iron-btn-sm state-danger" id="hard-reset-btn">RESET SAVE</button>
      <button type="button" class="iron-btn iron-btn-sm state-ready" id="settings-done-btn">DONE</button>
    </div>
  `;

  modalBackdropEl.classList.remove('hidden');

  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('settings-done-btn')?.addEventListener('click', closeModal);

  document.getElementById('theme-dark-btn')?.addEventListener('click', () => {
    engine.state.themeMode = 'dark';
    applyThemeAndScanlines();
    engine.saveState();
    openSettingsModal();
  });

  document.getElementById('theme-light-btn')?.addEventListener('click', () => {
    engine.state.themeMode = 'light';
    applyThemeAndScanlines();
    engine.saveState();
    openSettingsModal();
  });

  document.getElementById('scanline-toggle-btn')?.addEventListener('click', () => {
    engine.state.crtScanlines = !engine.state.crtScanlines;
    applyThemeAndScanlines();
    engine.saveState();
    openSettingsModal();
  });

  document.getElementById('spirit-vfx-btn')?.addEventListener('click', () => {
    engine.state.showSpiritSlashes = !engine.state.showSpiritSlashes;
    engine.saveState();
    openSettingsModal();
  });

  const bgmSlider = document.getElementById('bgm-slider') as HTMLInputElement;
  const bgmBadge = document.getElementById('bgm-badge')!;
  bgmSlider.addEventListener('input', () => {
    const v = Number(bgmSlider.value) / 100;
    engine.state.bgmVolume = v;
    sound.setBgmVolume(v);
    bgmBadge.textContent = `${bgmSlider.value}%`;
    engine.saveState();
  });

  const volSlider = document.getElementById('vol-slider') as HTMLInputElement;
  const volBadge = document.getElementById('vol-badge')!;
  volSlider.addEventListener('input', () => {
    const v = Number(volSlider.value) / 100;
    engine.state.sfxVolume = v;
    sound.setVolume(v);
    volBadge.textContent = `${volSlider.value}%`;
    engine.saveState();
  });

  const resetBtn = document.getElementById('hard-reset-btn')!;
  resetBtn.addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      resetBtn.textContent = 'CONFIRM WIPE?';
      return;
    }
    engine.hardReset();
    applyThemeAndScanlines();
    syncMuteButton();
    closeModal();
    rebuildUpgradeList();
    updateSkillDock();
  });
}

function openDevModal(): void {
  modalCardEl.classList.add('ledger-modal');
  const swordOptions = SWORD_SKINS.map(
    (sk) =>
      `<option value="${sk.id}" ${sk.id === engine.state.equippedSwordId ? 'selected' : ''}>${sk.name} (${sk.bonusLabel})</option>`
  ).join('');

  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="iron-tag dev-tag">SECRET DEV CONSOLE</span>
        <h2 class="plate-heading">DEVELOPER FORGE</h2>
      </div>
      <button type="button" class="iron-btn iron-icon-btn" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="settings-box">
      <div class="section-heading" style="padding:0 0 6px;">STAGE TELEPORT &amp; ENCOUNTER</div>
      <div class="dev-input-row">
        <input
          id="dev-stage-input"
          class="dev-number-input"
          type="number"
          min="1"
          max="99999"
          value="${engine.state.stage}"
        />
        <button type="button" id="dev-warp-btn" class="iron-btn iron-btn-sm state-ready">
          GO TO STAGE
        </button>
        <button type="button" id="dev-warp-boss-btn" class="iron-btn iron-btn-sm state-danger">
          STAGE BOSS
        </button>
      </div>
      <div class="dev-chip-row">
        <button type="button" class="iron-btn iron-btn-xs state-muted dev-stage-preset" data-stg="1">STAGE 1</button>
        <button type="button" class="iron-btn iron-btn-xs state-muted dev-stage-preset" data-stg="50">STAGE 50</button>
        <button type="button" class="iron-btn iron-btn-xs state-muted dev-stage-preset" data-stg="115">STAGE 115</button>
        <button type="button" class="iron-btn iron-btn-xs state-accent dev-stage-preset" data-stg="500">STAGE 500 (ZENITH)</button>
      </div>
    </div>

    <div class="settings-box">
      <div class="section-heading" style="padding:0 0 6px;">SWORDS, LEVEL &amp; ONE-SHOT MODE</div>
      <div class="dev-btn-grid" style="margin-bottom:7px;">
        <button type="button" id="dev-unlock-swords-btn" class="iron-btn iron-btn-sm state-ready">
          UNLOCK ALL 13 SWORDS
        </button>
        <button type="button" id="dev-equip-zenith-btn" class="iron-btn iron-btn-sm state-accent">
          UNLOCK &amp; EQUIP ZENITH
        </button>
      </div>
      <div class="dev-input-row" style="margin-bottom:7px;">
        <select id="dev-sword-select" class="dev-select-input">${swordOptions}</select>
        <button type="button" id="dev-equip-select-btn" class="iron-btn iron-btn-sm state-ready">
          EQUIP SWORD
        </button>
      </div>
      <div class="dev-input-row">
        <input
          id="dev-sword-lvl-input"
          class="dev-number-input"
          type="number"
          min="1"
          max="999999"
          value="${engine.state.swordLevel}"
        />
        <button type="button" id="dev-sword-lvl-btn" class="iron-btn iron-btn-sm state-ready">
          SET SWORD LVL
        </button>
        <button type="button" id="dev-god-btn" class="iron-btn iron-btn-sm ${engine.devGodMode ? 'state-accent' : 'state-muted'}">
          GOD DMG: ${engine.devGodMode ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="section-heading" style="padding:0 0 6px;">INSTANT UPGRADES, LOOT &amp; ARENA</div>
      <div class="dev-btn-grid">
        <button type="button" id="dev-max-runes-btn" class="iron-btn iron-btn-sm state-ready">
          MAX RUNES &amp; SKILLS
        </button>
        <button type="button" id="dev-max-artifacts-btn" class="iron-btn iron-btn-sm state-ready">
          UNLOCK ALL ARTIFACTS
        </button>
        <button type="button" id="dev-gold-btn" class="iron-btn iron-btn-sm state-ready">
          +1.00QA GOLD
        </button>
        <button type="button" id="dev-relics-btn" class="iron-btn iron-btn-sm state-ready">
          +1,000 RELICS
        </button>
        <button type="button" id="dev-boons-btn" class="iron-btn iron-btn-sm state-ready">
          STARFALL + ALL BOONS
        </button>
        <button type="button" id="dev-slay-btn" class="iron-btn iron-btn-sm state-danger">
          INSTA-SLAY WAVE
        </button>
      </div>
    </div>

    <div class="modal-footer-row" style="justify-content:space-between;">
      <span class="card-sub">Status: Stage ${engine.state.stage} / ${engine.state.unlockedSwordIds.length} Swords Unlocked</span>
      <button type="button" class="iron-btn iron-btn-sm state-ready" id="dev-done-btn">CLOSE</button>
    </div>
  `;

  modalBackdropEl.classList.remove('hidden');

  const syncAllUi = (reopenDev = true) => {
    rebuildUpgradeList();
    updateSkillDock();
    updateFastHud();
    if (reopenDev) {
      openDevModal();
    }
  };

  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('dev-done-btn')?.addEventListener('click', closeModal);

  const stageInput = document.getElementById('dev-stage-input') as HTMLInputElement;
  stageInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      engine.devSetStage(Number(stageInput.value), false);
      syncAllUi(true);
    }
  });

  document.getElementById('dev-warp-btn')?.addEventListener('click', () => {
    engine.devSetStage(Number(stageInput.value), false);
    syncAllUi(true);
  });

  document.getElementById('dev-warp-boss-btn')?.addEventListener('click', () => {
    engine.devSetStage(Number(stageInput.value), true);
    syncAllUi(true);
  });

  modalCardEl.querySelectorAll<HTMLButtonElement>('.dev-stage-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const stg = Number(btn.dataset.stg || '1');
      engine.devSetStage(stg, false);
      syncAllUi(true);
    });
  });

  document.getElementById('dev-unlock-swords-btn')?.addEventListener('click', () => {
    engine.devUnlockAllSwords();
    syncAllUi(true);
  });

  document.getElementById('dev-equip-zenith-btn')?.addEventListener('click', () => {
    engine.devUnlockAllSwords('zenith');
    syncAllUi(true);
  });

  document.getElementById('dev-equip-select-btn')?.addEventListener('click', () => {
    const sel = (document.getElementById('dev-sword-select') as HTMLSelectElement).value;
    if (!engine.state.unlockedSwordIds.includes(sel)) {
      engine.state.unlockedSwordIds.push(sel);
    }
    engine.equipSwordSkin(sel);
    engine.saveState();
    syncAllUi(true);
  });

  const swordLvlInput = document.getElementById('dev-sword-lvl-input') as HTMLInputElement;
  document.getElementById('dev-sword-lvl-btn')?.addEventListener('click', () => {
    engine.devSetSwordLevel(Number(swordLvlInput.value));
    syncAllUi(true);
  });

  document.getElementById('dev-god-btn')?.addEventListener('click', () => {
    engine.devGodMode = !engine.devGodMode;
    engine.markUiDirty();
    syncAllUi(true);
  });

  document.getElementById('dev-max-runes-btn')?.addEventListener('click', () => {
    engine.devMaxRunesAndSkills();
    syncAllUi(true);
  });

  document.getElementById('dev-max-artifacts-btn')?.addEventListener('click', () => {
    engine.devUnlockAllArtifacts();
    syncAllUi(true);
  });

  document.getElementById('dev-gold-btn')?.addEventListener('click', () => {
    engine.devGrantResources(1e15, 0);
    syncAllUi(true);
  });

  document.getElementById('dev-relics-btn')?.addEventListener('click', () => {
    engine.devGrantResources(0, 1000);
    syncAllUi(true);
  });

  document.getElementById('dev-boons-btn')?.addEventListener('click', () => {
    engine.devTriggerAllBoonsAndStarfall();
    syncAllUi(true);
  });

  document.getElementById('dev-slay-btn')?.addEventListener('click', () => {
    engine.devSlayCurrentEncounter();
    syncAllUi(true);
  });
}

function openStatsModal(section: 'milestones' | 'bestiary' = 'milestones'): void {
  const s = engine.state.stats;
  modalCardEl.classList.add('ledger-modal');

  const unlockedCount = engine.state.unlockedMilestones.length;
  const bestiaryBonusPct = Math.round(engine.getBestiaryAllDamageBonus() * 100);

  let bodyHtml = '';
  if (section === 'milestones') {
    const cardsHtml = HUNTER_MILESTONES.map((ms) => {
      const isDone = engine.state.unlockedMilestones.includes(ms.id);
      const prog = ms.getProgress(engine.state);
      const pct = Math.max(0, Math.min(100, (prog.cur / Math.max(1, prog.target)) * 100));
      return `
        <div class="milestone-card ${isDone ? 'is-unlocked' : ''}">
          <div class="milestone-top">
            <span class="milestone-name">${ms.name}</span>
            <span class="milestone-reward">${ms.bonusLabel} / +${ms.relicReward} REL</span>
          </div>
          <div class="milestone-desc">${ms.description}</div>
          <div class="milestone-bar-row">
            <div class="milestone-bar">
              <div class="milestone-bar-fill" style="width:${isDone ? 100 : pct}%"></div>
            </div>
            <span class="milestone-prog-text">${
              isDone ? 'CLAIMED' : `${formatNumber(prog.cur)} / ${formatNumber(prog.target)}`
            }</span>
          </div>
        </div>
      `;
    }).join('');

    bodyHtml = `
      <div class="section-heading" style="margin-bottom:6px;">
        PERMANENT HUNT TROPHIES (${unlockedCount} / ${HUNTER_MILESTONES.length} UNLOCKED)
      </div>
      <div class="milestone-list">${cardsHtml}</div>
    `;
  } else {
    const speciesHtml = BESTIARY_SPECIES.map((sp) => {
      const kills = engine.state.bestiaryKills?.[sp.archetype] ?? 0;
      const mastery = engine.getSpeciesMasteryTier(kills);
      const portraitUrl = getBestiaryPortraitDataUrl(
        sp.archetype,
        sp.primaryColor,
        sp.secondaryColor,
        sp.eyeColor
      );
      return `
        <div class="bestiary-card ${kills > 0 ? 'discovered' : 'undiscovered'}">
          <img class="bestiary-portrait" src="${portraitUrl}" alt="" />
          <div class="bestiary-meta">
            <div class="bestiary-title">${kills > 0 ? sp.title : 'UNKNOWN TITAN'}</div>
            <div class="bestiary-sub">${sp.habitat} / ${formatNumber(kills)} Slain</div>
            <div class="bestiary-tier tier-${mastery.tier}">${mastery.label}</div>
          </div>
        </div>
      `;
    }).join('');

    const titanKills = engine.state.bestiaryKills?.roaring_titan ?? 0;
    const secretTitanHtml =
      titanKills > 0
        ? `
        <div class="bestiary-card discovered">
          <img class="bestiary-portrait" src="${getTitanIdleWebpUrl()}" alt="" />
          <div class="bestiary-meta">
            <div class="bestiary-title">The Titan</div>
            <div class="bestiary-sub">Dark Fountain / ${formatNumber(titanKills)} Banished</div>
            <div class="bestiary-tier tier-3">SECRET ANOMALY</div>
          </div>
        </div>
      `
        : '';

    const knightKills = engine.state.bestiaryKills?.roaring_knight ?? 0;
    const secretKnightHtml =
      knightKills > 0
        ? `
        <div class="bestiary-card discovered">
          <img class="bestiary-portrait" src="${getKnightIdleWebpUrl()}" alt="" />
          <div class="bestiary-meta">
            <div class="bestiary-title">The Roaring Knight</div>
            <div class="bestiary-sub">Black Knife / ${formatNumber(knightKills)} Defeated</div>
            <div class="bestiary-tier tier-3">SECRET ANOMALY</div>
          </div>
        </div>
      `
        : '';

    bodyHtml = `
      <div class="section-heading" style="margin-bottom:6px;">
        MONSTER BESTIARY (MASTERY BONUS: +${bestiaryBonusPct}% ALL DMG)
      </div>
      <div class="bestiary-grid">${speciesHtml}${secretTitanHtml}${secretKnightHtml}</div>

      <div class="section-heading" style="margin:10px 0 6px;">COMBAT RECORDS</div>
      <div class="stats-grid">
        <div class="stats-item"><span>Highest Stage</span><strong>STAGE ${engine.state.highestStage}</strong></div>
        <div class="stats-item"><span>Best Slash Combo</span><strong>${formatNumber(s.bestCombo ?? 0)} HIT</strong></div>
        <div class="stats-item"><span>Boss Orbs Parried</span><strong>${formatNumber(s.orbsParried ?? 0)}</strong></div>
        <div class="stats-item"><span>Starfalls Sliced</span><strong>${formatNumber(s.meteorsSliced ?? 0)}</strong></div>
        <div class="stats-item"><span>Total Sword Slashes</span><strong>${formatNumber(s.totalSlashes)}</strong></div>
        <div class="stats-item"><span>Weak Spots Shattered</span><strong>${formatNumber(s.weakSpotsHit)}</strong></div>
        <div class="stats-item"><span>Monsters Slain</span><strong>${formatNumber(s.monstersSlain)}</strong></div>
        <div class="stats-item"><span>Bosses Slain</span><strong>${formatNumber(s.bossesSlain)}</strong></div>
        <div class="stats-item"><span>Hunt Ascensions</span><strong>${engine.state.prestiges}</strong></div>
        <div class="stats-item"><span>Crit Multiplier</span><strong>x${engine.getCritMultiplier().toFixed(2)}</strong></div>
      </div>
    `;
  }

  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="iron-tag">HUNTER LEDGER</span>
        <h2 class="plate-heading">${section === 'milestones' ? 'MILESTONES' : 'BESTIARY'}</h2>
      </div>
      <button type="button" class="iron-btn iron-icon-btn" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="ledger-tabs">
      <button type="button" id="ledger-tab-milestones" class="forge-tab ${section === 'milestones' ? 'active' : ''}">
        MILESTONES (${unlockedCount}/${HUNTER_MILESTONES.length})
      </button>
      <button type="button" id="ledger-tab-bestiary" class="forge-tab ${section === 'bestiary' ? 'active' : ''}">
        BESTIARY &amp; RECORDS
      </button>
    </div>

    ${bodyHtml}

    <div class="modal-footer-row" style="justify-content:flex-end;">
      <button type="button" class="iron-btn iron-btn-sm state-ready" id="stats-ok-btn">CLOSE</button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');
  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('stats-ok-btn')?.addEventListener('click', closeModal);
  document
    .getElementById('ledger-tab-milestones')
    ?.addEventListener('click', () => openStatsModal('milestones'));
  document
    .getElementById('ledger-tab-bestiary')
    ?.addEventListener('click', () => openStatsModal('bestiary'));
}

function openPrestigeModal(): void {
  const pending = engine.getPendingPrestigeRelics();
  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="iron-tag">PRESTIGE</span>
        <h2 class="plate-heading">ASCEND HUNT</h2>
      </div>
      <button type="button" class="iron-btn iron-icon-btn" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="settings-box">
      <p class="card-sub" style="font-size:13px;">
        Reset Stage, Gold, Sword Level, and Spirit Blades to claim
        <strong class="relic-text">+${formatNumber(pending)} Boss Relics</strong>.
      </p>
      <p class="card-sub" style="margin-top:8px;">
        + Unlocked Pixel Sword Cursors stay forever.<br/>
        + Ancient Artifacts, Relics, Milestones &amp; Bestiary Mastery stay forever.
      </p>
    </div>

    <div class="modal-footer-row">
      <button type="button" class="iron-btn iron-btn-sm state-muted" id="cancel-prestige-btn">CANCEL</button>
      <button type="button" class="iron-btn iron-btn-sm state-accent" id="confirm-prestige-btn">
        ASCEND (+${formatNumber(pending)})
      </button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');

  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('cancel-prestige-btn')?.addEventListener('click', closeModal);
  document.getElementById('confirm-prestige-btn')?.addEventListener('click', () => {
    engine.prestige();
    closeModal();
    rebuildUpgradeList();
    updateSkillDock();
  });
}

function checkOfflineModal(): void {
  if (!engine.offlineReport) return;
  const rep = engine.offlineReport;
  engine.offlineReport = null;

  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="iron-tag">IDLE LOOT</span>
        <h2 class="plate-heading">WELCOME BACK</h2>
      </div>
    </div>
    <div class="settings-box" style="text-align:center;">
      <p class="card-sub" style="font-size:13px;">
        While away for <b>${formatTime(rep.seconds)}</b>, your Spirit Blades collected:
      </p>
      <div class="gold-text" style="margin-top:10px;font-family:'Silkscreen',monospace;font-size:18px;">
        +${formatNumber(rep.gold)} GOLD
      </div>
    </div>
    <div class="modal-footer-row" style="justify-content:center;">
      <button type="button" class="iron-btn iron-btn-sm state-ready" id="claim-offline-btn">CLAIM</button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');
  document.getElementById('claim-offline-btn')?.addEventListener('click', closeModal);
}

// ============================================================================
// FAST HUD SYNC & MAIN ANIMATION LOOP
// ============================================================================

function updateFastHud(): void {
  const m = engine.monster;
  const stage = engine.state.stage;
  const biome = getBiomeForStage(stage);

  const knightActive = engine.isRoaringKnightActive();
  const knightIntro = engine.isRoaringKnightIntroPlaying();
  const knightRevealed = engine.isRoaringKnightRevealed();
  biomeLabelEl.textContent = engine.darkFountain.active
    ? 'THE ROARING'
    : knightActive
      ? 'BLACK KNIFE'
      : biome.name;
  stageCurrEl.textContent = `STAGE ${stage}`;

  monsterNameEl.textContent = knightIntro && !knightRevealed ? '???' : m.name;
  monsterEpithetEl.textContent =
    knightIntro && !knightRevealed ? 'A Black Knife tears through reality...' : m.epithet;

  const waves = engine.getWavesPerStage();
  if (m.isBoss) {
    waveBadgeEl.textContent = m.isRoaringTitan
      ? 'DARK FOUNTAIN'
      : m.isRoaringKnight
        ? 'ROARING KNIGHT'
        : m.isMajorBoss
          ? 'WORLD BOSS'
          : 'BOSS';
    waveBadgeEl.classList.add('boss-mode');

    if (knightIntro && !knightRevealed) {
      hpBarOuterEl.classList.add('hidden');
      hpBarTextEl.textContent = '';
    } else {
      hpBarOuterEl.classList.remove('hidden');
      hpBarOuterEl.classList.add('boss-hp');

      const introFillScale =
        knightIntro && knightRevealed
          ? Math.max(
              0.05,
              Math.min(
                1,
                (engine.roaringKnightIntro.age - GameEngine.ROARING_KNIGHT_EXPLOSION_SEC) /
                  (GameEngine.ROARING_KNIGHT_INTRO_SEC - GameEngine.ROARING_KNIGHT_EXPLOSION_SEC)
              )
            )
          : 1;
      const hpPct =
        m.maxHp > 0 ? Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100 * introFillScale)) : 0;
      hpBarFillEl.style.width = `${hpPct}%`;
      hpBarTextEl.textContent = `${formatNumber(m.hp)} / ${formatNumber(m.maxHp)} HP`;
    }

    if (m.isRoaringTitan || m.isRoaringKnight) {
      // You must defeat The Titan or The Roaring Knight — no timer escape or fleeing!
      bossTimerWrapEl.classList.add('hidden');
      bossToggleBtn.classList.add('hidden');
    } else {
      bossTimerWrapEl.classList.remove('hidden');
      const ratio = Math.max(0, Math.min(1, engine.bossTimer / engine.bossTimerMax));
      bossTimerFillEl.style.width = `${ratio * 100}%`;
      bossTimerLabelEl.textContent = `${engine.bossTimer.toFixed(1)}S`;

      bossToggleBtn.classList.remove('hidden', 'state-danger');
      bossToggleBtn.classList.add('state-muted');
      bossToggleLabelEl.textContent = 'LEAVE BOSS';
    }
  } else {
    waveBadgeEl.textContent = m.isMimic
      ? 'MIMIC'
      : `${Math.min(waves, engine.state.waveInStage)} / ${waves}`;
    waveBadgeEl.classList.remove('boss-mode');
    // Hide HP completely for the 2-6 little bosses!
    hpBarOuterEl.classList.add('hidden');
    hpBarOuterEl.classList.remove('boss-hp');
    hpBarTextEl.textContent = '';
    bossTimerWrapEl.classList.add('hidden');

    if (engine.state.farmingMode) {
      bossToggleBtn.classList.remove('hidden', 'state-muted');
      bossToggleBtn.classList.add('state-danger');
      bossToggleLabelEl.textContent = 'FIGHT BOSS';
    } else {
      bossToggleBtn.classList.add('hidden');
    }
  }

  if (engine.comboCount >= 2) {
    const bonusPct = Math.min(25, Math.floor(engine.comboCount * 0.5));
    comboPillEl.textContent = bonusPct > 0 ? `${engine.comboCount} HIT +${bonusPct}%` : `${engine.comboCount} HIT`;
    comboPillEl.classList.add('hot-combo');
  } else {
    comboPillEl.textContent = `${engine.comboCount} HIT`;
    comboPillEl.classList.remove('hot-combo');
  }

  // Active Starfall Boon countdown chips!
  const gBoon = Math.ceil(engine.activeBoons.gold_frenzy);
  const sBoon = Math.ceil(engine.activeBoons.shadow_clone);
  const oBoon = Math.ceil(engine.activeBoons.overcharge);
  if (gBoon > 0 || sBoon > 0 || oBoon > 0) {
    activeBoonsRowEl.classList.remove('hidden');
    const chips: string[] = [];
    if (gBoon > 0) {
      chips.push(`<span class="boon-chip boon-gold">GOLD X3 ${gBoon}S</span>`);
    }
    if (sBoon > 0) {
      chips.push(`<span class="boon-chip boon-twin">SHADOW TWIN ${sBoon}S</span>`);
    }
    if (oBoon > 0) {
      chips.push(`<span class="boon-chip boon-overcharge">OVERCHARGE ${oBoon}S</span>`);
    }
    const nextHtml = chips.join('');
    if (activeBoonsRowEl.innerHTML !== nextHtml) {
      activeBoonsRowEl.innerHTML = nextHtml;
    }
  } else if (!activeBoonsRowEl.classList.contains('hidden')) {
    activeBoonsRowEl.classList.add('hidden');
    activeBoonsRowEl.innerHTML = '';
  }

  if (engine.justCollectedGold) {
    engine.justCollectedGold = false;
    goldValueEl.classList.remove('pop-bump');
    void goldValueEl.offsetWidth;
    goldValueEl.classList.add('pop-bump');
  }

  if (engine.consumeUiDirty()) {
    goldValueEl.textContent = formatNumber(engine.state.gold);
    relicValueEl.textContent = formatNumber(engine.state.relics);
    slashDmgValueEl.textContent = formatNumber(Math.round(engine.getSlashDamage()));
    spiritDpsValueEl.textContent = formatNumber(engine.getTotalSpiritDps(), 1);
    critChanceValueEl.textContent = formatPercent(engine.getCritChance(), 0);
    updateSkillDock();
    refreshLiveUpgradeValues();
  }
}

initSkillDock();
rebuildUpgradeList();
updateSkillDock();
checkOfflineModal();

let lastFrameTime = performance.now();
function gameLoop(now: number): void {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  engine.update(dt);
  updateFastHud();
  renderer.render(dt);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
