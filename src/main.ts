import './style.css';
import { sound } from './audio';
import {
  ACTIVE_SKILLS,
  ARTIFACTS,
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
  getPixelUiIconUrl,
  getSpiritPixelIconUrl,
  getSwordPreviewDataUrl,
} from './sprites';
import { BuyMode, SkillId, TabId } from './types';

const engine = new GameEngine();

const arenaCanvas = document.getElementById('arena-canvas') as HTMLCanvasElement;
const cursorCanvas = document.getElementById('cursor-canvas') as HTMLCanvasElement;
const scanlineOverlayEl = document.getElementById('scanline-overlay')!;
const renderer = new GameRenderer(engine, arenaCanvas, cursorCanvas);

// Top-left Rhythm jelly buttons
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
const waveBadgeEl = document.getElementById('wave-badge')!;
const hpBarOuterEl = document.getElementById('hp-bar-outer')!;
const hpBarFillEl = document.getElementById('hp-bar-fill')!;
const hpBarTextEl = document.getElementById('hp-bar-text')!;
const bossTimerWrapEl = document.getElementById('boss-timer-wrap')!;
const bossTimerFillEl = document.getElementById('boss-timer-fill')!;
const bossTimerLabelEl = document.getElementById('boss-timer-label')!;
const feverTagEl = document.getElementById('fever-tag')!;
const feverWellEl = document.getElementById('fever-well')!;
const feverFillEl = document.getElementById('fever-fill')!;
const comboPillEl = document.getElementById('combo-pill')!;

// Skill Dock & Forge Shell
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
const homeRecordTagEl = document.getElementById('home-record-tag')!;
const btnSettingsHome = document.getElementById('btn-settings-home')!;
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

const SKILL_CANDY_THEMES: Record<SkillId, string> = {
  heavenly_cleave: 'theme-cyan',
  phantom_flurry: 'theme-violet',
  keen_edge: 'theme-green',
  golden_plunder: 'theme-gold',
  berserker_blade: 'theme-crimson',
  weakpoint_radar: 'theme-berry',
};

let activeTab: TabId = 'blade';
let buyMode: BuyMode = 1;
let resetConfirmArmed = false;

function applyThemeAndScanlines(): void {
  document.documentElement.dataset.theme = engine.state.themeMode || 'dark';
  scanlineOverlayEl.classList.toggle('hidden', !engine.state.crtScanlines);
}
applyThemeAndScanlines();

// Show Rhythm-style Home Screen on brand-new launch!
if (engine.state.stats.totalSlashes === 0) {
  openHomeScreen();
}

function openHomeScreen(): void {
  homeRecordTagEl.textContent = `Best: Stage ${engine.state.highestStage}`;
  homeScreenEl.classList.remove('hidden');
}

function closeHomeScreen(): void {
  homeScreenEl.classList.add('hidden');
}

btnStartHunt.addEventListener('click', () => {
  engine.triggerCursorSwing(true);
  closeHomeScreen();
});

btnSettingsHome.addEventListener('click', () => {
  openSettingsModal();
});

homeBtn.addEventListener('click', () => {
  openHomeScreen();
});

// ============================================================================
// POINTER / PIXEL SWORD INPUT (CLICK + HOLD-WHIP SWIPE SLASHING!)
// ============================================================================

let isArenaBladeHeld = false;

window.addEventListener(
  'pointermove',
  (e) => {
    const overlaysClosed =
      homeScreenEl.classList.contains('hidden') && modalBackdropEl.classList.contains('hidden');
    engine.updateCursor(e.clientX, e.clientY, isArenaBladeHeld && overlaysClosed);
  },
  { passive: true }
);

window.addEventListener('pointerup', () => {
  isArenaBladeHeld = false;
});

window.addEventListener('pointercancel', () => {
  isArenaBladeHeld = false;
});

window.addEventListener('pointerdown', (e) => {
  engine.updateCursor(e.clientX, e.clientY, false);
  const target = e.target as HTMLElement | null;
  if (target && target !== arenaCanvas) {
    engine.triggerCursorSwing(false);
  }
});

arenaCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

arenaCanvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.button !== 2) return;
  if (!homeScreenEl.classList.contains('hidden') || !modalBackdropEl.classList.contains('hidden')) {
    return;
  }
  e.preventDefault();
  isArenaBladeHeld = true;
  engine.updateCursor(e.clientX, e.clientY, false);
  engine.performClickSlash(e.clientX, e.clientY);
});

window.addEventListener('keydown', (e) => {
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
    e.preventDefault();
    const ax = engine.cursorVisible ? engine.cursorX : engine.monster.x;
    const ay = engine.cursorVisible ? engine.cursorY : engine.monster.y;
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

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('beforeunload', () => engine.saveState());

// ============================================================================
// TOP CONTROLS, CANDY TABS & MULTIPLIER CHIPS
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
  muteBtn.classList.toggle('theme-green', !muted);
  muteBtn.classList.toggle('theme-berry', muted);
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
statsBtn.addEventListener('click', openStatsModal);

modalBackdropEl.addEventListener('click', (e) => {
  if (e.target === modalBackdropEl) closeModal();
});

document.querySelectorAll<HTMLButtonElement>('.candy-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab as TabId;
    if (!tab || tab === activeTab) return;
    activeTab = tab;

    document.querySelectorAll<HTMLButtonElement>('.candy-tab').forEach((b) => {
      const col = b.dataset.themeCol || 'theme-cyan';
      const isSelected = b === btn;
      b.classList.toggle('active', isSelected);
      b.classList.remove(col, 'theme-slate');
      b.classList.add(isSelected ? col : 'theme-slate');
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
      b.classList.toggle('theme-gold', sel);
      b.classList.toggle('theme-slate', !sel);
    });
    refreshLiveUpgradeValues();
  });
});

// ============================================================================
// PERSISTENT 6-SKILL RHYTHM KEYCAP TRAY
// ============================================================================

const skillSlotEls = new Map<
  SkillId,
  { btn: HTMLButtonElement; status: HTMLSpanElement; theme: string }
>();

function initSkillDock(): void {
  skillDockEl.innerHTML = '';
  for (const sk of ACTIVE_SKILLS) {
    const theme = SKILL_CANDY_THEMES[sk.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'jelly-btn skill-slot theme-slate';
    btn.title = `${sk.name} [${sk.hotkey}]`;

    const shine = document.createElement('span');
    shine.className = 'shine-dots mini';

    const hk = document.createElement('span');
    hk.className = 'skill-hotkey-cap';
    hk.textContent = sk.hotkey;

    const iconImg = document.createElement('img');
    iconImg.className = 'pixel-icon-sm';
    iconImg.src = getPixelUiIconUrl(sk.id);
    iconImg.alt = '';

    const status = document.createElement('span');
    status.className = 'skill-status-tag';
    status.textContent = `LV.${sk.unlockSwordLevel}`;

    btn.append(shine, hk, iconImg, status);
    btn.addEventListener('click', () => {
      if (engine.activateSkill(sk.id)) {
        updateSkillDock();
      }
    });

    skillDockEl.appendChild(btn);
    skillSlotEls.set(sk.id, { btn, status, theme });
  }
}

function updateSkillDock(): void {
  for (const sk of ACTIVE_SKILLS) {
    const refs = skillSlotEls.get(sk.id);
    if (!refs) continue;
    const st = engine.state.skills[sk.id];

    refs.btn.classList.remove(refs.theme, 'theme-slate', 'active-buff');
    if (st.level <= 0) {
      refs.btn.classList.add('theme-slate');
      refs.btn.disabled = true;
      refs.status.textContent =
        engine.state.swordLevel >= sk.unlockSwordLevel ? 'BUY' : `L.${sk.unlockSwordLevel}`;
    } else if (st.activeRemaining > 0) {
      refs.btn.classList.add(refs.theme, 'active-buff');
      refs.btn.disabled = false;
      refs.status.textContent = `${Math.ceil(st.activeRemaining)}S`;
    } else if (st.cooldownRemaining > 0) {
      refs.btn.classList.add('theme-slate');
      refs.btn.disabled = true;
      refs.status.textContent = formatTime(st.cooldownRemaining);
    } else {
      refs.btn.classList.add(refs.theme);
      refs.btn.disabled = false;
      refs.status.textContent = 'AUTO';
    }
  }
}

// ============================================================================
// PERSISTENT UPGRADE CARDS WITH 3D JELLY BUTTONS
// ============================================================================

type DynamicUpdater = () => void;
let liveCardUpdaters: DynamicUpdater[] = [];
let lastRenderedVisibleSpiritCount = -1;

function makeJellyBuyButton(): {
  btn: HTMLButtonElement;
  top: HTMLSpanElement;
  cost: HTMLSpanElement;
} {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'jelly-btn buy-jelly-btn theme-green';

  const shine = document.createElement('span');
  shine.className = 'shine-dots mini';

  const top = document.createElement('span');
  top.className = 'btn-top';

  const cost = document.createElement('span');
  cost.className = 'btn-cost';

  btn.append(shine, top, cost);
  return { btn, top, cost };
}

function setJellyButtonTheme(btn: HTMLButtonElement, activeTheme: string, enabled: boolean): void {
  btn.classList.remove(
    'theme-green',
    'theme-cyan',
    'theme-gold',
    'theme-berry',
    'theme-violet',
    'theme-crimson',
    'theme-slate'
  );
  btn.classList.add(enabled ? activeTheme : 'theme-slate');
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

  const { btn: buyBtn, top: btnTop, cost: btnCost } = makeJellyBuyButton();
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
    subEl.textContent = `Slash ${formatNumber(engine.getSlashDamage())} / Mastery x${formatNumber(curMult)} (x${mastery.mult} @ Lv.${mastery.nextLevel})`;

    const quote = engine.getSwordBulkBuyQuote(buyMode);
    const canAfford = engine.state.gold >= quote.cost;
    btnTop.textContent = `LVL +${quote.count}`;
    btnCost.textContent = `${formatNumber(quote.cost)} G`;
    setJellyButtonTheme(buyBtn, 'theme-green', canAfford);
  });

  // 2. Auto-Firing Blade Skills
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
    iconImg.className = 'pixel-icon-md';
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

    const { btn: sBtn, top: sBtnTop, cost: sBtnCost } = makeJellyBuyButton();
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
        setJellyButtonTheme(sBtn, 'theme-slate', false);
      } else {
        const can = engine.state.gold >= cost;
        sBtnTop.textContent = st.level === 0 ? 'UNLOCK' : 'RANK +1';
        sBtnCost.textContent = `${formatNumber(cost)} G`;
        setJellyButtonTheme(sBtn, SKILL_CANDY_THEMES[sk.id], can);
      }
    });
  }
}

function buildSpiritsTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = 'ENCHANTED SPIRIT BLADES (PASSIVE AUTO-SLASH)';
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
    badge.style.borderColor = sp.accentColor;
    const spIcon = document.createElement('img');
    spIcon.className = 'pixel-icon-md';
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

    const { btn: buyBtn, top: btnTop, cost: btnCost } = makeJellyBuyButton();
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
      lvlEl.textContent = curLvl > 0 ? `LV.${curLvl}` : 'NEW';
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
      setJellyButtonTheme(buyBtn, 'theme-violet', can);
    });
  }
}

function buildArmoryTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = '12 PIXEL SWORD CURSORS (ALL UNLOCKED BONUSES STACK!)';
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

    const { btn: actionBtn, top: btnTop, cost: btnSub } = makeJellyBuyButton();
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
        : `Unlock at Sword Lv.${skin.unlockSwordLevel} or Stage ${skin.unlockStage}`;

      if (!unlocked) {
        btnTop.textContent = 'LOCKED';
        btnSub.textContent = `STG ${skin.unlockStage}`;
        setJellyButtonTheme(actionBtn, 'theme-slate', false);
      } else if (equipped) {
        btnTop.textContent = 'EQUIPPED';
        btnSub.textContent = 'ACTIVE';
        setJellyButtonTheme(actionBtn, 'theme-green', true);
        actionBtn.disabled = true;
        actionBtn.style.opacity = '1';
        actionBtn.style.filter = 'none';
      } else {
        actionBtn.style.opacity = '';
        actionBtn.style.filter = '';
        btnTop.textContent = 'EQUIP';
        btnSub.textContent = 'CURSOR';
        setJellyButtonTheme(actionBtn, 'theme-cyan', true);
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
  pIcon.className = 'pixel-icon-md';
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

  const { btn: pBtn, top: pBtnTop, cost: pBtnVal } = makeJellyBuyButton();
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
      ? `Reset stage & gold to forge +${formatNumber(pending)} Boss Relics! Swords & Artifacts stay.`
      : 'Reach Sword Lv. 80 or Stage 10 to unlock Hunt Ascension.';
    pBtnTop.textContent = can ? 'ASCEND!' : 'LOCKED';
    pBtnVal.textContent = can ? `+${formatNumber(pending)} REL` : 'STG 10';
    setJellyButtonTheme(pBtn, 'theme-berry', can);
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
    sIcon.className = 'pixel-icon-md';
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
    sSub.textContent = 'Every Artifact also grants permanent +All Damage %!';
    sInfo.append(sTitle, sSub);
    sLeft.append(sBadge, sInfo);

    const { btn: sBtn, top: sBtnTop, cost: sBtnCost } = makeJellyBuyButton();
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
      setJellyButtonTheme(sBtn, 'theme-gold', can);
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
    empty.style.padding = '8px 6px';
    empty.textContent =
      'Slay Stage 5+ World Bosses or Ascend at Stage 10 to claim your first Boss Relics!';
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
    badge.style.borderColor = art.color;
    const artIcon = document.createElement('img');
    artIcon.className = 'pixel-icon-md';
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

    const { btn, top: btnTop, cost: btnCost } = makeJellyBuyButton();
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
        setJellyButtonTheme(btn, 'theme-slate', false);
      } else {
        const nextCost = art.costFormula(lvl + 1);
        const can = engine.state.relics >= nextCost;
        btnTop.textContent = 'LVL +1';
        btnCost.textContent = `${formatNumber(nextCost)} REL`;
        setJellyButtonTheme(btn, 'theme-violet', can);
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
// RHYTHM-STYLE SETTINGS, STATS, PRESTIGE & OFFLINE MODALS
// ============================================================================

function closeModal(): void {
  modalBackdropEl.classList.add('hidden');
  resetConfirmArmed = false;
}

const X_ICON_SVG = `
  <span class="shine-dots mini"></span>
  <svg viewBox="0 0 64 64" width="20" height="20" aria-hidden="true">
    <path d="M20 20L44 44M44 20L20 44" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/>
  </svg>
`;

function openSettingsModal(): void {
  const pct = Math.round((engine.state.sfxVolume ?? 0.8) * 100);
  const isDark = (engine.state.themeMode || 'dark') === 'dark';

  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="pill-tag">CUSTOMIZE</span>
        <h2 class="bubble-heading">Settings</h2>
      </div>
      <button type="button" class="jelly-btn jelly-sm-icon theme-berry" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">UI Theme</span>
        <div class="toggle-duo">
          <button type="button" id="theme-dark-btn" class="jelly-pill-sm ${isDark ? 'theme-green' : 'theme-slate'}">
            Dark Slate
          </button>
          <button type="button" id="theme-light-btn" class="jelly-pill-sm ${!isDark ? 'theme-cyan' : 'theme-slate'}">
            Light Cloud
          </button>
        </div>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">Impact Frames</span>
        <button type="button" id="impact-frames-btn" class="jelly-pill-sm ${engine.state.impactFrames !== false ? 'theme-gold' : 'theme-slate'}">
          ${engine.state.impactFrames !== false ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">CRT Pixel Scanlines</span>
        <button type="button" id="scanline-toggle-btn" class="jelly-pill-sm ${engine.state.crtScanlines ? 'theme-green' : 'theme-slate'}">
          ${engine.state.crtScanlines ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">Spirit Slash VFX</span>
        <button type="button" id="spirit-vfx-btn" class="jelly-pill-sm ${engine.state.showSpiritSlashes ? 'theme-violet' : 'theme-slate'}">
          ${engine.state.showSpiritSlashes ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="settings-box">
      <div class="settings-row">
        <span class="settings-label">SFX Volume</span>
        <span id="vol-badge" class="pill-tag">${pct}%</span>
      </div>
      <input id="vol-slider" class="jelly-slider" type="range" min="0" max="100" step="5" value="${pct}" />
    </div>

    <div class="modal-footer-row">
      <button type="button" class="jelly-pill-sm theme-crimson" id="hard-reset-btn">Reset Save</button>
      <button type="button" class="jelly-btn theme-green" id="settings-done-btn" style="height:48px;padding:0 28px;border-radius:18px;">
        <span class="shine-dots mini"></span>
        <span class="btn-label" style="font-size:22px;">Done</span>
      </button>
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

  document.getElementById('impact-frames-btn')?.addEventListener('click', () => {
    engine.state.impactFrames = engine.state.impactFrames === false ? true : false;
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
      resetBtn.textContent = 'Confirm Wipe?';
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

function openStatsModal(): void {
  const s = engine.state.stats;
  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="pill-tag">HUNTER LEDGER</span>
        <h2 class="bubble-heading">Records</h2>
      </div>
      <button type="button" class="jelly-btn jelly-sm-icon theme-berry" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="stats-grid">
      <div class="stats-item"><span>Highest Stage</span><strong>STAGE ${engine.state.highestStage}</strong></div>
      <div class="stats-item"><span>Total Sword Slashes</span><strong>${formatNumber(s.totalSlashes)}</strong></div>
      <div class="stats-item"><span>Critical Slashes</span><strong>${formatNumber(s.totalCrits)}</strong></div>
      <div class="stats-item"><span>Weak Spots Shattered</span><strong>${formatNumber(s.weakSpotsHit)}</strong></div>
      <div class="stats-item"><span>Monsters Slain</span><strong>${formatNumber(s.monstersSlain)}</strong></div>
      <div class="stats-item"><span>Bosses Slain</span><strong>${formatNumber(s.bossesSlain)}</strong></div>
      <div class="stats-item"><span>Hunt Ascensions</span><strong>${engine.state.prestiges}</strong></div>
      <div class="stats-item"><span>Crit Multiplier</span><strong>x${engine.getCritMultiplier().toFixed(2)}</strong></div>
    </div>

    <div class="modal-footer-row" style="justify-content:flex-end;">
      <button type="button" class="jelly-btn theme-green" id="stats-ok-btn" style="height:46px;padding:0 26px;border-radius:17px;">
        <span class="shine-dots mini"></span>
        <span class="btn-label" style="font-size:21px;">Nice!</span>
      </button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');
  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('stats-ok-btn')?.addEventListener('click', closeModal);
}

function openPrestigeModal(): void {
  const pending = engine.getPendingPrestigeRelics();
  modalCardEl.innerHTML = `
    <div class="modal-head-row">
      <div>
        <span class="pill-tag">PRESTIGE</span>
        <h2 class="bubble-heading">Ascend Hunt?</h2>
      </div>
      <button type="button" class="jelly-btn jelly-sm-icon theme-berry" id="modal-close-x" aria-label="Close">
        ${X_ICON_SVG}
      </button>
    </div>

    <div class="settings-box">
      <p class="card-sub" style="font-size:13.5px;">
        Reset your Stage, Gold, Sword Level, and Spirit Blades to claim
        <strong style="color:#c77dff;">+${formatNumber(pending)} Boss Relics</strong>!
      </p>
      <p class="card-sub" style="margin-top:8px;">
        + All <b>Unlocked Pixel Sword Cursors</b> stay forever.<br/>
        + All <b>Ancient Artifacts</b> &amp; Relics stay forever.
      </p>
    </div>

    <div class="modal-footer-row">
      <button type="button" class="jelly-pill-sm theme-slate" id="cancel-prestige-btn">Keep Hunting</button>
      <button type="button" class="jelly-btn theme-berry" id="confirm-prestige-btn" style="height:50px;padding:0 24px;border-radius:18px;">
        <span class="shine-dots mini"></span>
        <span class="btn-label" style="font-size:21px;">Ascend (+${formatNumber(pending)})</span>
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
        <span class="pill-tag">IDLE LOOT</span>
        <h2 class="bubble-heading">Welcome Back!</h2>
      </div>
    </div>
    <div class="settings-box" style="text-align:center;">
      <p class="card-sub" style="font-size:13.5px;">
        While away for <b>${formatTime(rep.seconds)}</b>, your Spirit Blades cleaved monsters for:
      </p>
      <div style="margin-top:10px;font-family:'Silkscreen',monospace;font-size:20px;color:#ffe44d;">
        +${formatNumber(rep.gold)} GOLD
      </div>
    </div>
    <div class="modal-footer-row" style="justify-content:center;">
      <button type="button" class="jelly-btn theme-green" id="claim-offline-btn" style="height:50px;padding:0 30px;border-radius:18px;">
        <span class="shine-dots mini"></span>
        <span class="btn-label" style="font-size:22px;">Claim!</span>
      </button>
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

  biomeLabelEl.textContent = biome.name;
  stageCurrEl.textContent = `STAGE ${stage}`;

  monsterNameEl.textContent = m.name;
  monsterEpithetEl.textContent = m.epithet;

  const waves = engine.getWavesPerStage();
  if (m.isBoss) {
    waveBadgeEl.textContent = m.isMajorBoss ? 'WORLD BOSS' : 'BOSS';
    waveBadgeEl.classList.add('boss-mode');
    hpBarOuterEl.classList.add('boss-hp');

    bossTimerWrapEl.classList.remove('hidden');
    const ratio = Math.max(0, Math.min(1, engine.bossTimer / engine.bossTimerMax));
    bossTimerFillEl.style.width = `${ratio * 100}%`;
    bossTimerLabelEl.textContent = `${engine.bossTimer.toFixed(1)}S`;

    bossToggleBtn.classList.remove('hidden', 'theme-crimson');
    bossToggleBtn.classList.add('theme-slate');
    bossToggleLabelEl.textContent = 'LEAVE BOSS';
  } else {
    waveBadgeEl.textContent = m.isMimic
      ? 'MIMIC!'
      : `${Math.min(waves, engine.state.waveInStage)} / ${waves}`;
    waveBadgeEl.classList.remove('boss-mode');
    hpBarOuterEl.classList.remove('boss-hp');
    bossTimerWrapEl.classList.add('hidden');

    if (engine.state.farmingMode) {
      bossToggleBtn.classList.remove('hidden', 'theme-slate');
      bossToggleBtn.classList.add('theme-crimson');
      bossToggleLabelEl.textContent = 'FIGHT BOSS!';
    } else {
      bossToggleBtn.classList.add('hidden');
    }
  }

  const hpPct = m.maxHp > 0 ? Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100)) : 0;
  hpBarFillEl.style.width = `${hpPct}%`;
  hpBarTextEl.textContent = `${formatNumber(m.hp)} / ${formatNumber(m.maxHp)} HP`;

  // Live Blade Fever Overdrive Gauge & Slash Combo Pill!
  if (engine.isFeverActive()) {
    feverTagEl.textContent = 'FEVER 2X!';
    feverTagEl.classList.add('fever-active');
    feverWellEl.classList.add('fever-active');
    const fPct = Math.max(0, Math.min(100, (engine.feverRemaining / engine.feverMaxDuration) * 100));
    feverFillEl.style.width = `${fPct}%`;
  } else {
    feverTagEl.textContent = 'FEVER';
    feverTagEl.classList.remove('fever-active');
    feverWellEl.classList.remove('fever-active');
    feverFillEl.style.width = `${Math.max(0, Math.min(100, engine.feverCharge))}%`;
  }

  if (engine.comboCount >= 2) {
    const bonusPct = Math.min(50, engine.comboCount);
    comboPillEl.textContent = `${engine.comboCount} HIT +${bonusPct}%`;
    comboPillEl.classList.add('hot-combo');
  } else {
    comboPillEl.textContent = `${engine.comboCount} HIT`;
    comboPillEl.classList.remove('hot-combo');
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
    slashDmgValueEl.textContent = formatNumber(engine.getSlashDamage());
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
