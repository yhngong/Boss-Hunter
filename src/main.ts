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
import { drawSwordShape, GameRenderer } from './renderer';
import { BuyMode, SkillId, TabId } from './types';

const engine = new GameEngine();

const arenaCanvas = document.getElementById('arena-canvas') as HTMLCanvasElement;
const cursorCanvas = document.getElementById('cursor-canvas') as HTMLCanvasElement;
const renderer = new GameRenderer(engine, arenaCanvas, cursorCanvas);

// Cached HUD Elements
const biomeLabelEl = document.getElementById('biome-label')!;
const stagePrevEl = document.getElementById('stage-prev')!;
const stageCurrEl = document.getElementById('stage-curr')!;
const stageNextEl = document.getElementById('stage-next')!;
const bossToggleBtn = document.getElementById('boss-toggle-btn') as HTMLButtonElement;
const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
const statsBtn = document.getElementById('stats-btn') as HTMLButtonElement;

const monsterNameEl = document.getElementById('monster-name')!;
const monsterEpithetEl = document.getElementById('monster-epithet')!;
const waveBadgeEl = document.getElementById('wave-badge')!;
const hpBarOuterEl = document.getElementById('hp-bar-outer')!;
const hpBarFillEl = document.getElementById('hp-bar-fill')!;
const hpBarTextEl = document.getElementById('hp-bar-text')!;
const bossTimerWrapEl = document.getElementById('boss-timer-wrap')!;
const bossTimerFillEl = document.getElementById('boss-timer-fill')!;
const bossTimerLabelEl = document.getElementById('boss-timer-label')!;

const skillDockEl = document.getElementById('skill-dock')!;
const goldValueEl = document.getElementById('gold-value')!;
const relicValueEl = document.getElementById('relic-value')!;
const slashDmgValueEl = document.getElementById('slash-dmg-value')!;
const spiritDpsValueEl = document.getElementById('spirit-dps-value')!;
const critChanceValueEl = document.getElementById('crit-chance-value')!;

const buyModeBarEl = document.getElementById('buy-mode-bar')!;
const upgradeListEl = document.getElementById('upgrade-list')!;
const modalBackdropEl = document.getElementById('modal-backdrop')!;
const modalCardEl = document.getElementById('modal-card')!;

let activeTab: TabId = 'blade';
let buyMode: BuyMode = 1;
let resetConfirmArmed = false;

// ============================================================================
// POINTER / MOUSE SWORD INPUT & KEYBOARD SHORTCUTS
// ============================================================================

window.addEventListener(
  'pointermove',
  (e) => {
    engine.updateCursor(e.clientX, e.clientY);
  },
  { passive: true }
);

window.addEventListener('pointerdown', (e) => {
  engine.updateCursor(e.clientX, e.clientY);
});

arenaCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

arenaCanvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.button !== 2) return;
  e.preventDefault();
  const rect = arenaCanvas.getBoundingClientRect();
  const ax = e.clientX - rect.left;
  const ay = e.clientY - rect.top;
  engine.updateCursor(e.clientX, e.clientY);
  engine.performClickSlash(ax, ay);
});

// Subtle cursor flick even when clicking UI buttons outside the arena!
document.querySelector('.panel-section')?.addEventListener('pointerdown', () => {
  engine.triggerCursorSwing(false);
});

window.addEventListener('keydown', (e) => {
  if (!modalBackdropEl.classList.contains('hidden')) {
    if (e.key === 'Escape') closeModal();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    const rect = arenaCanvas.getBoundingClientRect();
    let ax = engine.arena.monsterX + (Math.random() - 0.5) * 40;
    let ay = engine.arena.monsterY + (Math.random() - 0.5) * 40;
    if (
      engine.cursorVisible &&
      engine.cursorX >= rect.left &&
      engine.cursorX <= rect.right &&
      engine.cursorY >= rect.top &&
      engine.cursorY <= rect.bottom
    ) {
      ax = engine.cursorX - rect.left;
      ay = engine.cursorY - rect.top;
    }
    engine.performClickSlash(ax, ay);
    return;
  }

  const skillByKey = ACTIVE_SKILLS.find((s) => s.hotkey === e.key);
  if (skillByKey) {
    if (engine.activateSkill(skillByKey.id)) {
      rebuildUpgradeList();
    }
  }
});

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('beforeunload', () => engine.saveState());

// ============================================================================
// TOP BUTTONS, TABS & BUY MULTIPLIER CONTROLS
// ============================================================================

bossToggleBtn.addEventListener('click', () => {
  if (engine.isBossEncounter()) {
    engine.leaveBoss();
  } else {
    engine.challengeBoss();
  }
});

function syncMuteButton(): void {
  muteBtn.textContent = engine.state.muted ? '🔇' : '🔊';
}
syncMuteButton();

muteBtn.addEventListener('click', () => {
  engine.state.muted = !engine.state.muted;
  sound.setMuted(engine.state.muted);
  syncMuteButton();
  engine.saveState();
});

statsBtn.addEventListener('click', () => openStatsModal());
modalBackdropEl.addEventListener('click', (e) => {
  if (e.target === modalBackdropEl) closeModal();
});

document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab as TabId;
    if (!tab || tab === activeTab) return;
    activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    buyModeBarEl.classList.toggle('hidden', activeTab === 'armory' || activeTab === 'relics');
    rebuildUpgradeList();
  });
});

document.querySelectorAll<HTMLButtonElement>('.mult-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const raw = btn.dataset.mult;
    buyMode = raw === 'max' ? 'max' : (Number(raw) as 1 | 10 | 100);
    document.querySelectorAll('.mult-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    refreshLiveUpgradeValues();
  });
});

// ============================================================================
// PERSISTENT SKILL DOCK
// ============================================================================

const skillSlotEls = new Map<
  SkillId,
  { btn: HTMLButtonElement; status: HTMLSpanElement }
>();

function initSkillDock(): void {
  skillDockEl.innerHTML = '';
  for (const sk of ACTIVE_SKILLS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-slot locked';
    btn.title = `${sk.name} [${sk.hotkey}]`;

    const hk = document.createElement('span');
    hk.className = 'skill-hotkey';
    hk.textContent = sk.hotkey;

    const icon = document.createElement('span');
    icon.className = 'skill-icon';
    icon.textContent = sk.icon;

    const status = document.createElement('span');
    status.className = 'skill-status';
    status.textContent = `Lv.${sk.unlockSwordLevel}`;

    btn.append(hk, icon, status);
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

    refs.btn.classList.remove('locked', 'ready', 'active-buff');
    if (st.level <= 0) {
      refs.btn.classList.add('locked');
      refs.status.textContent =
        engine.state.swordLevel >= sk.unlockSwordLevel ? 'Unlock' : `Lv.${sk.unlockSwordLevel}`;
    } else if (st.activeRemaining > 0) {
      refs.btn.classList.add('active-buff');
      refs.status.textContent = `${Math.ceil(st.activeRemaining)}s`;
    } else if (st.cooldownRemaining > 0) {
      refs.status.textContent = formatTime(st.cooldownRemaining);
    } else {
      refs.btn.classList.add('ready');
      refs.status.textContent = 'READY';
    }
  }
}

// ============================================================================
// PERSISTENT UPGRADE CARDS (ZERO DOM DESTRUCTION MID-CLICK!)
// ============================================================================

type DynamicUpdater = () => void;
let liveCardUpdaters: DynamicUpdater[] = [];
let lastRenderedVisibleSpiritCount = -1;

function getVisibleSpiritsCount(): number {
  let highestOwnedIdx = -1;
  for (let i = 0; i < SPIRIT_BLADES.length; i++) {
    if ((engine.state.spiritLevels[SPIRIT_BLADES[i].id] ?? 0) > 0) {
      highestOwnedIdx = i;
    }
  }
  // Always show unlocked spirits + next 2 upcoming spirits (minimum 4)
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

  const preview = document.createElement('canvas');
  preview.className = 'sword-preview-canvas';
  preview.width = 96;
  preview.height = 96;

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

  const buyBtn = document.createElement('button');
  buyBtn.type = 'button';
  buyBtn.className = 'buy-btn';
  const btnTop = document.createElement('span');
  btnTop.className = 'btn-top';
  const btnCost = document.createElement('span');
  btnCost.className = 'btn-cost';
  buyBtn.append(btnTop, btnCost);

  buyBtn.addEventListener('click', () => {
    if (engine.upgradeSword(buyMode)) {
      rebuildUpgradeList();
    }
  });

  swordCard.append(left, buyBtn);
  upgradeListEl.appendChild(swordCard);

  const pCtx = preview.getContext('2d')!;
  let renderedSkinId = '';

  liveCardUpdaters.push(() => {
    const skin = engine.getEquippedSwordSkin();
    if (renderedSkinId !== skin.id) {
      renderedSkinId = skin.id;
      pCtx.clearRect(0, 0, 96, 96);
      pCtx.save();
      pCtx.translate(48, 50);
      drawSwordShape(pCtx, skin, 1.38, true);
      pCtx.restore();
    }

    const mastery = getNextSwordMasteryInfo(engine.state.swordLevel);
    const curMult = getSwordMasteryMultiplier(engine.state.swordLevel);
    titleEl.textContent = skin.name;
    lvlEl.textContent = `Lv. ${engine.state.swordLevel}`;
    subEl.textContent = `Slash: ${formatNumber(engine.getSlashDamage())} · Mastery ×${formatNumber(curMult)} (Next ×${mastery.mult} at Lv.${mastery.nextLevel})`;

    const quote = engine.getSwordBulkBuyQuote(buyMode);
    btnTop.textContent = `LVL +${quote.count}`;
    btnCost.textContent = `${formatNumber(quote.cost)} G`;
    buyBtn.disabled = engine.state.gold < quote.cost;
  });

  // 2. Active Hunter Skills Heading & Cards
  const heading = document.createElement('div');
  heading.className = 'section-heading';
  heading.textContent = 'Active Blade Skills (Hotkeys 1–6)';
  upgradeListEl.appendChild(heading);

  for (const sk of ACTIVE_SKILLS) {
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const sLeft = document.createElement('div');
    sLeft.className = 'card-left';

    const badge = document.createElement('div');
    badge.className = 'card-badge';
    badge.style.borderColor = sk.color + '66';
    badge.textContent = sk.icon;

    const sInfo = document.createElement('div');
    sInfo.className = 'card-info';

    const sTitleRow = document.createElement('div');
    sTitleRow.className = 'card-title-row';
    const sTitle = document.createElement('span');
    sTitle.className = 'card-title';
    sTitle.textContent = `${sk.name} [${sk.hotkey}]`;
    const sLvl = document.createElement('span');
    sLvl.className = 'card-lvl';
    sTitleRow.append(sTitle, sLvl);

    const sSub = document.createElement('div');
    sSub.className = 'card-sub';
    sInfo.append(sTitleRow, sSub);
    sLeft.append(badge, sInfo);

    const sBtn = document.createElement('button');
    sBtn.type = 'button';
    sBtn.className = 'buy-btn';
    const sBtnTop = document.createElement('span');
    sBtnTop.className = 'btn-top';
    const sBtnCost = document.createElement('span');
    sBtnCost.className = 'btn-cost';
    sBtn.append(sBtnTop, sBtnCost);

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

      sLvl.textContent = st.level > 0 ? `Rank ${st.level}` : `Req. Sword Lv.${sk.unlockSwordLevel}`;
      sSub.textContent = `${sk.getDescription(Math.max(1, st.level))} (CD: ${engine.getSkillCooldownSeconds(sk)}s)`;

      if (!unlockedBySword) {
        sBtnTop.textContent = 'LOCKED';
        sBtnCost.textContent = `Lv.${sk.unlockSwordLevel}`;
        sBtn.disabled = true;
      } else {
        sBtnTop.textContent = st.level === 0 ? 'UNLOCK' : 'RANK +1';
        sBtnCost.textContent = `${formatNumber(cost)} G`;
        sBtn.disabled = engine.state.gold < cost;
      }
    });
  }
}

function buildSpiritsTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = 'Autonomous Enchanted Spirit Blades (Passive Slashes)';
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
    badge.style.borderColor = sp.accentColor + '77';
    badge.style.color = sp.accentColor;
    badge.textContent = sp.runeSymbol;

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

    // Milestone Perk Chips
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

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'buy-btn';
    const btnTop = document.createElement('span');
    btnTop.className = 'btn-top';
    const btnCost = document.createElement('span');
    btnCost.className = 'btn-cost';
    buyBtn.append(btnTop, btnCost);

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
      lvlEl.textContent = curLvl > 0 ? `Lv. ${curLvl}` : 'Unforged';
      subEl.textContent =
        curLvl > 0
          ? `${sp.title} · ${formatNumber(dps, 1)} DPS`
          : `${sp.title} · Base ${formatNumber(sp.baseDps * engine.getAllDamageMultiplier(), 1)} DPS`;

      const unlockedPerks = engine.state.unlockedPerks[sp.id] ?? [];
      sp.perks.forEach((perk, pIdx) => {
        const pBtn = perkBtns[pIdx];
        const isOwned = unlockedPerks.includes(pIdx);
        const canUnlock = curLvl >= perk.unlockLevel && !isOwned;
        const pCost = getSpiritPerkCost(sp, perk);

        pBtn.classList.remove('owned', 'buyable');
        if (isOwned) {
          pBtn.classList.add('owned');
          pBtn.textContent = `✓ Lv.${perk.unlockLevel}`;
          pBtn.disabled = true;
        } else if (canUnlock) {
          pBtn.classList.add('buyable');
          pBtn.textContent = `${perk.label} (${formatNumber(pCost)} G)`;
          pBtn.disabled = engine.state.gold < pCost;
        } else {
          pBtn.textContent = `Lv.${perk.unlockLevel}`;
          pBtn.disabled = true;
        }
      });

      const quote = engine.getSpiritBulkBuyQuote(sp, buyMode);
      btnTop.textContent = curLvl === 0 && quote.count === 1 ? 'FORGE' : `LVL +${quote.count}`;
      btnCost.textContent = `${formatNumber(quote.cost)} G`;
      buyBtn.disabled = engine.state.gold < quote.cost;
    });
  }
}

function buildArmoryTab(): void {
  const note = document.createElement('div');
  note.className = 'section-heading';
  note.textContent = 'Mouse Sword Cursors (All Unlocked Bonuses Stack!)';
  upgradeListEl.appendChild(note);

  for (const skin of SWORD_SKINS) {
    const card = document.createElement('div');
    card.className = 'upgrade-card';

    const left = document.createElement('div');
    left.className = 'card-left';

    const preview = document.createElement('canvas');
    preview.className = 'sword-preview-canvas';
    preview.width = 96;
    preview.height = 96;
    const pCtx = preview.getContext('2d')!;
    pCtx.save();
    pCtx.translate(48, 50);
    drawSwordShape(pCtx, skin, 1.35, true);
    pCtx.restore();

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

    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'buy-btn equip-btn';
    const btnTop = document.createElement('span');
    btnTop.className = 'btn-top';
    const btnSub = document.createElement('span');
    btnSub.className = 'btn-cost';
    actionBtn.append(btnTop, btnSub);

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

      preview.style.opacity = unlocked ? '1' : '0.35';
      subEl.textContent = unlocked
        ? skin.subtitle
        : `Unlock at Sword Lv.${skin.unlockSwordLevel} or Stage ${skin.unlockStage}`;

      actionBtn.classList.remove('equip-btn', 'equipped-btn');
      if (!unlocked) {
        actionBtn.disabled = true;
        btnTop.textContent = 'LOCKED';
        btnSub.textContent = `Stage ${skin.unlockStage}`;
      } else if (equipped) {
        actionBtn.classList.add('equipped-btn');
        actionBtn.disabled = true;
        btnTop.textContent = 'EQUIPPED';
        btnSub.textContent = '✓ Active';
      } else {
        actionBtn.classList.add('equip-btn');
        actionBtn.disabled = false;
        btnTop.textContent = 'EQUIP';
        btnSub.textContent = 'Use Cursor';
      }
    });
  }
}

function buildRelicsTab(): void {
  // 1. Hunt Ascension (Prestige) Card
  const prestigeCard = document.createElement('div');
  prestigeCard.className = 'upgrade-card highlight-card';

  const pLeft = document.createElement('div');
  pLeft.className = 'card-left';
  const pBadge = document.createElement('div');
  pBadge.className = 'card-badge';
  pBadge.textContent = '🌌';

  const pInfo = document.createElement('div');
  pInfo.className = 'card-info';
  const pTitle = document.createElement('div');
  pTitle.className = 'card-title';
  pTitle.textContent = 'Hunt Ascension (Prestige)';
  const pSub = document.createElement('div');
  pSub.className = 'card-sub';
  pInfo.append(pTitle, pSub);
  pLeft.append(pBadge, pInfo);

  const pBtn = document.createElement('button');
  pBtn.type = 'button';
  pBtn.className = 'buy-btn relic-btn';
  const pBtnTop = document.createElement('span');
  pBtnTop.className = 'btn-top';
  const pBtnVal = document.createElement('span');
  pBtnVal.className = 'btn-cost';
  pBtn.append(pBtnTop, pBtnVal);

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
      ? `Reset stage & gold to claim +${formatNumber(pending)} Boss Relics! Swords & Artifacts stay forever.`
      : 'Reach Sword Lv. 80 or Stage 10 to unlock Hunt Ascension.';
    pBtn.disabled = !can;
    pBtnTop.textContent = can ? 'ASCEND' : 'LOCKED';
    pBtnVal.textContent = can ? `+${formatNumber(pending)} 🔮` : 'Stage 10';
  });

  // 2. Summon New Artifact Card
  const unowned = engine.getUnownedArtifacts();
  if (unowned.length > 0) {
    const sumCard = document.createElement('div');
    sumCard.className = 'upgrade-card';

    const sLeft = document.createElement('div');
    sLeft.className = 'card-left';
    const sBadge = document.createElement('div');
    sBadge.className = 'card-badge';
    sBadge.textContent = '🏺';

    const sInfo = document.createElement('div');
    sInfo.className = 'card-info';
    const sTitle = document.createElement('div');
    sTitle.className = 'card-title';
    sTitle.textContent = `Summon Ancient Artifact (${engine.getOwnedArtifactCount()}/${ARTIFACTS.length})`;
    const sSub = document.createElement('div');
    sSub.className = 'card-sub';
    sSub.textContent = `All Artifacts also grant permanent +All Damage %!`;
    sInfo.append(sTitle, sSub);
    sLeft.append(sBadge, sInfo);

    const sBtn = document.createElement('button');
    sBtn.type = 'button';
    sBtn.className = 'buy-btn relic-btn';
    const sBtnTop = document.createElement('span');
    sBtnTop.className = 'btn-top';
    sBtnTop.textContent = 'SUMMON';
    const sBtnCost = document.createElement('span');
    sBtnCost.className = 'btn-cost';
    sBtn.append(sBtnTop, sBtnCost);

    sBtn.addEventListener('click', () => {
      if (engine.summonArtifact()) {
        rebuildUpgradeList();
      }
    });

    sumCard.append(sLeft, sBtn);
    upgradeListEl.appendChild(sumCard);

    liveCardUpdaters.push(() => {
      const cost = engine.getNextArtifactSummonCost();
      sBtnCost.textContent = `🔮 ${formatNumber(cost)}`;
      sBtn.disabled = engine.state.relics < cost;
    });
  }

  // 3. Owned Artifacts List
  const heading = document.createElement('div');
  heading.className = 'section-heading';
  heading.textContent = `Discovered Artifacts (+${Math.round(engine.getArtifactAllDamageBonus() * 100)}% All Damage)`;
  upgradeListEl.appendChild(heading);

  const ownedList = ARTIFACTS.filter((a) => (engine.state.artifacts[a.id] ?? 0) > 0);
  if (ownedList.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card-sub';
    empty.style.padding = '8px 4px';
    empty.textContent =
      'Slay Stage 5+ World Bosses or Ascend at Stage 10 to earn your first Boss Relics!';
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
    badge.style.borderColor = art.color + '66';
    badge.textContent = art.icon;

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

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'buy-btn relic-btn';
    const btnTop = document.createElement('span');
    btnTop.className = 'btn-top';
    const btnCost = document.createElement('span');
    btnCost.className = 'btn-cost';
    btn.append(btnTop, btnCost);

    btn.addEventListener('click', () => {
      if (engine.upgradeArtifact(art.id)) {
        heading.textContent = `Discovered Artifacts (+${Math.round(engine.getArtifactAllDamageBonus() * 100)}% All Damage)`;
        refreshLiveUpgradeValues();
      }
    });

    card.append(left, btn);
    upgradeListEl.appendChild(card);

    liveCardUpdaters.push(() => {
      const lvl = engine.state.artifacts[art.id] ?? 0;
      const isMax = art.maxLevel > 0 && lvl >= art.maxLevel;
      lvlEl.textContent = isMax ? `Lv.${lvl} (MAX)` : `Lv.${lvl}`;
      subEl.textContent = `${art.formatEffect(lvl)} · +${Math.round(lvl * art.allDamagePerLevel * 100)}% All DMG`;

      if (isMax) {
        btnTop.textContent = 'MAXED';
        btnCost.textContent = '—';
        btn.disabled = true;
      } else {
        const nextCost = art.costFormula(lvl + 1);
        btnTop.textContent = 'LVL +1';
        btnCost.textContent = `🔮 ${formatNumber(nextCost)}`;
        btn.disabled = engine.state.relics < nextCost;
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
// MODALS (PRESTIGE CONFIRM, STATS/OPTIONS & OFFLINE REPORT)
// ============================================================================

function closeModal(): void {
  modalBackdropEl.classList.add('hidden');
  resetConfirmArmed = false;
}

function openPrestigeModal(): void {
  const pending = engine.getPendingPrestigeRelics();
  modalCardEl.innerHTML = `
    <h2>🌌 Ascend the Hunt?</h2>
    <p class="card-sub" style="font-size:0.84rem;">
      Ascending resets your current Stage, Gold, Sword Level, and Spirit Blades in exchange for
      <strong style="color:#c084fc;">+${formatNumber(pending)} Boss Relics</strong>.
    </p>
    <p class="card-sub" style="font-size:0.8rem;margin-top:8px;">
      ✓ All <b>Unlocked Sword Cursors</b> &amp; their bonuses are kept forever.<br/>
      ✓ All <b>Ancient Artifacts</b> &amp; Boss Relics are kept forever.
    </p>
    <div class="modal-actions">
      <button type="button" class="secondary-btn" id="cancel-prestige-btn">Keep Hunting</button>
      <button type="button" class="buy-btn relic-btn" id="confirm-prestige-btn" style="min-width:150px;">
        <span class="btn-top">ASCEND NOW</span>
        <span class="btn-cost">+${formatNumber(pending)} 🔮</span>
      </button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');

  document.getElementById('cancel-prestige-btn')?.addEventListener('click', closeModal);
  document.getElementById('confirm-prestige-btn')?.addEventListener('click', () => {
    engine.prestige();
    closeModal();
    rebuildUpgradeList();
    updateSkillDock();
  });
}

function openStatsModal(): void {
  resetConfirmArmed = false;
  const s = engine.state.stats;
  modalCardEl.innerHTML = `
    <h2>📊 Hunter Ledger &amp; Options</h2>
    <div class="stats-grid">
      <div class="stats-item"><span>Highest Stage</span><strong>Stage ${engine.state.highestStage}</strong></div>
      <div class="stats-item"><span>Total Sword Slashes</span><strong>${formatNumber(s.totalSlashes)}</strong></div>
      <div class="stats-item"><span>Critical Slashes</span><strong>${formatNumber(s.totalCrits)}</strong></div>
      <div class="stats-item"><span>Weak Spots Shattered</span><strong>${formatNumber(s.weakSpotsHit)}</strong></div>
      <div class="stats-item"><span>Monsters Slain</span><strong>${formatNumber(s.monstersSlain)}</strong></div>
      <div class="stats-item"><span>Bosses Slain</span><strong>${formatNumber(s.bossesSlain)}</strong></div>
      <div class="stats-item"><span>Hunt Ascensions</span><strong>${engine.state.prestiges}</strong></div>
      <div class="stats-item"><span>Crit Multiplier</span><strong>×${engine.getCritMultiplier().toFixed(2)}</strong></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
      <button type="button" class="secondary-btn" id="toggle-spirit-vfx-btn">
        Spirit Slash VFX: ${engine.state.showSpiritSlashes ? 'ON' : 'OFF'}
      </button>
    </div>
    <div class="modal-actions">
      <button type="button" class="danger-btn" id="hard-reset-btn">Reset Save</button>
      <button type="button" class="secondary-btn" id="close-stats-btn">Close</button>
    </div>
  `;
  modalBackdropEl.classList.remove('hidden');

  const vfxBtn = document.getElementById('toggle-spirit-vfx-btn')!;
  vfxBtn.addEventListener('click', () => {
    engine.state.showSpiritSlashes = !engine.state.showSpiritSlashes;
    vfxBtn.textContent = `Spirit Slash VFX: ${engine.state.showSpiritSlashes ? 'ON' : 'OFF'}`;
    engine.saveState();
  });

  const resetBtn = document.getElementById('hard-reset-btn')!;
  resetBtn.addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      resetBtn.textContent = 'Click Again to Wipe Save';
      return;
    }
    engine.hardReset();
    syncMuteButton();
    closeModal();
    rebuildUpgradeList();
    updateSkillDock();
  });

  document.getElementById('close-stats-btn')?.addEventListener('click', closeModal);
}

function checkOfflineModal(): void {
  if (!engine.offlineReport) return;
  const rep = engine.offlineReport;
  engine.offlineReport = null;

  modalCardEl.innerHTML = `
    <h2>✨ Welcome Back, Boss Hunter!</h2>
    <p class="card-sub" style="font-size:0.86rem;">
      While you were away for <b>${formatTime(rep.seconds)}</b>, your Enchanted Spirit Blades kept slashing monsters and gathered:
    </p>
    <div style="margin:16px 0;padding:12px;border-radius:12px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.4);text-align:center;">
      <div style="font-size:1.35rem;font-weight:900;color:#fbbf24;">🪙 +${formatNumber(rep.gold)} Gold</div>
    </div>
    <div class="modal-actions" style="justify-content:flex-end;">
      <button type="button" class="buy-btn" id="claim-offline-btn"><span class="btn-cost">CLAIM BOUNTY</span></button>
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
  stagePrevEl.textContent = stage > 1 ? String(stage - 1) : '—';
  stageCurrEl.textContent = `STAGE ${stage}`;
  stageNextEl.textContent = String(stage + 1);

  monsterNameEl.textContent = m.name;
  monsterEpithetEl.textContent = m.epithet;

  const waves = engine.getWavesPerStage();
  if (m.isBoss) {
    waveBadgeEl.textContent = m.isMajorBoss ? '★ WORLD BOSS' : '⚔️ BOSS';
    waveBadgeEl.classList.add('boss-mode');
    hpBarOuterEl.classList.add('boss-hp');

    bossTimerWrapEl.classList.remove('hidden');
    const ratio = Math.max(0, Math.min(1, engine.bossTimer / engine.bossTimerMax));
    bossTimerFillEl.style.width = `${ratio * 100}%`;
    bossTimerLabelEl.textContent = `${engine.bossTimer.toFixed(1)}s`;

    bossToggleBtn.classList.remove('hidden');
    bossToggleBtn.classList.add('leave-mode');
    bossToggleBtn.textContent = '↩ LEAVE BOSS';
  } else {
    waveBadgeEl.textContent = m.isMimic
      ? '🧰 MIMIC!'
      : `${Math.min(waves, engine.state.waveInStage)} / ${waves}`;
    waveBadgeEl.classList.remove('boss-mode');
    hpBarOuterEl.classList.remove('boss-hp');
    bossTimerWrapEl.classList.add('hidden');

    if (engine.state.farmingMode) {
      bossToggleBtn.classList.remove('hidden', 'leave-mode');
      bossToggleBtn.textContent = '⚔️ FIGHT BOSS';
    } else {
      bossToggleBtn.classList.add('hidden');
    }
  }

  const hpPct = m.maxHp > 0 ? Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100)) : 0;
  hpBarFillEl.style.width = `${hpPct}%`;
  hpBarTextEl.textContent = `${formatNumber(m.hp)} / ${formatNumber(m.maxHp)} HP`;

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
