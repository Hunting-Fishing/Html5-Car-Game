import { CHAINS, CUSTOMER_TEMPLATES } from '../../data/gameData.js';
import { mergeAssetForName } from '../../data/mergeAssetMap.js';
import { chainIconForKey } from '../../data/uiIconMap.js';
import { renderDataIcon } from '../components/GamePanel.js';
import { publicAsset } from '../../data/assetUrl.js';
import {
  activeBoardCount,
  boardLimit,
  itemDisplayName,
  normalizeMergeState,
  shelfCapacity,
  unlockedChainKeys,
  getTutorialHint
} from '../../systems/mergeSystem.js';

function renderChainIcon(key, label, className = 'chainIconAsset') {
  const chain = CHAINS[key];
  return renderDataIcon(chain || { icon: chainIconForKey(key) }, `${label} icon`, className);
}

function renderChainLabel(key, chain) {
  return `<span class="chainLabel">${renderChainIcon(key, chain.label, 'chainLabelIcon')}<span>${chain.label}</span></span>`;
}

function renderCongrats(delivery) {
  if (!delivery) return '';
  const rewardLines = Object.entries(delivery.rewards || {}).map(([k, v]) => `${k}: +${v}`).join(' · ');
  return `<div class="congratsOverlay" style="position:fixed;inset:0;background:rgba(4,10,20,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:200;">
    <div style="background:linear-gradient(180deg,#0f172a,#090f1d);border:2px solid #facc15;box-shadow:0 16px 40px rgba(0,0,0,0.8);padding:20px 24px;border-radius:18px;text-align:center;max-width:290px;color:#f8fafc;">
      <div style="font-size:2.2em;">⭐</div>
      <h3 style="margin:6px 0;color:#fef08a;letter-spacing:0.04em;">ORDER COMPLETE!</h3>
      <p style="margin:4px 0;font-weight:800;color:#e2e8f0;">${delivery.title}</p>
      <p style="font-size:0.9em;color:#35e58a;font-weight:800;margin:8px 0;">${rewardLines} · ⚡ +${delivery.energy}</p>
      <button class="btn small gold" data-action="clearLastDelivery" style="margin-top:10px;width:100%;">Collect Rewards</button>
    </div>
  </div>`;
}

function renderSpinResult(state) {
  const result = state.merge.lastSpinResult;
  if (!result) return '';
  return `<div class="congratsOverlay" style="position:fixed;inset:0;background:rgba(4,10,20,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:200;">
    <div style="background:linear-gradient(180deg,#0f172a,#090f1d);border:2px solid #38bdf8;box-shadow:0 16px 40px rgba(0,0,0,0.8);padding:20px 24px;border-radius:18px;text-align:center;max-width:250px;color:#f8fafc;">
      <div style="font-size:2.4em;">🎡</div>
      <h3 style="margin:6px 0;color:#7dd3fc;">DAILY SPIN BONUS!</h3>
      <p style="font-size:1.3em;font-weight:900;color:#fef08a;margin:8px 0;">+${result} ⚡ Energy</p>
      <button class="btn small primary" data-action="clearSpinResult" style="margin-top:10px;width:100%;">Collect</button>
    </div>
  </div>`;
}

function selectedItemInfo(state) {
  const idx = state.merge.selectedIndex;
  const item = idx != null ? state.merge.board[idx] : null;
  if (!item || item.type === 'cobweb') return '';
  const name = itemDisplayName(item);
  let next = 'Top item';
  if (item.type === 'generator') {
    next = `Produces L${Math.min(item.level || 1, 3)} items. Merge two to upgrade.`;
  } else if (item.level < (CHAINS[item.chain]?.items.length || 1)) {
    next = `Merge to become ${itemDisplayName({ ...item, level: item.level + 1 })}`;
  }
  return `<div class="mergeSelectedInfo">
    <div class="mergeSelectedArt">${renderItem(item)}</div>
    <div class="mergeSelectedCopy">
      <b>${name}</b>
      <span>${next}</span>
    </div>
  </div>`;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function renderShop(state) {
  const upgrades = state.merge.energyUpgrades || 0;
  const capCost = 150 + upgrades * 80;
  const dailyReady = state.merge.lastDailyEnergy !== todayKey();
  const spinReady = state.merge.lastDailySpin !== todayKey();
  return `<div class="mergeShopPanel">
    <div class="mergeShopTitle">Energy Shop</div>
    <div class="mergeShopGrid">
      <button class="btn small gold" data-action="buyEnergyPack" data-size="small">Small<br>+10 ⚡<br>50 coins</button>
      <button class="btn small gold" data-action="buyEnergyPack" data-size="medium">Medium<br>+30 ⚡<br>120 coins</button>
      <button class="btn small gold" data-action="buyEnergyPack" data-size="large">Large<br>+75 ⚡<br>250 coins</button>
    </div>
    <div class="mergeShopExtras">
      <button class="btn small" data-action="upgradeEnergyCap" ${upgrades >= 5 ? 'disabled' : ''}>Raise Cap +10 (${capCost})</button>
      <button class="btn small primary" data-action="freeEnergyRefill" ${dailyReady ? '' : 'disabled'}>Daily +25 ⚡</button>
      <button class="btn small gold" data-action="dailySpin" ${spinReady ? '' : 'disabled'}>Spin Wheel</button>
    </div>
  </div>`;
}

function renderRecipes(state, active, limit) {
  return `<div class="mergeRecipePanel">
    ${renderMergeTips(state, active, limit)}
    <div class="mergeChainCompactList">
      ${Object.entries(CHAINS).map(([key, chain]) => renderMergeChainCompact(state, key, chain, selectedMergeChainKey(state))).join('')}
    </div>
  </div>`;
}

export function renderMergeScreen(state) {
  normalizeMergeState(state);
  const active = activeBoardCount(state);
  const limit = boardLimit(state);
  const firstPair = firstMatchingPairIndexes(state);
  const pairSet = new Set(firstPair);
  const guideNeedsPair = !state.objectives?.firstMerge;
  const energy = Math.floor(state.merge.energy || 0);
  const maxEnergy = state.merge.maxEnergy || 50;
  const hint = getTutorialHint(state);
  const delivery = state.merge.lastDelivery;
  const visualSlots = 42;
  const tab = state.merge.activeTab === 'shop' || state.merge.activeTab === 'recipes' ? state.merge.activeTab : 'board';
  const activeCar = (typeof window !== 'undefined' && window.__active365Vehicle) || {
    label: 'Skyline GT-R R32 Group-A',
    pr: 485,
    iso: publicAsset('/assets/vehicles/v2/gtrR32Gunmetal/iso.png')
  };

  return `
    ${renderCongrats(delivery)}
    ${renderSpinResult(state)}
    <section class="mergeLazadaScreen">
      <div class="mergeTabs">
        <button class="${tab === 'board' ? 'active' : ''}" data-action="mergeTab" data-tab="board">Board</button>
        <button class="${tab === 'shop' ? 'active' : ''}" data-action="mergeTab" data-tab="shop">Shop</button>
        <button class="${tab === 'recipes' ? 'active' : ''}" data-action="mergeTab" data-tab="recipes">Recipes</button>
      </div>

      ${tab === 'shop' ? `<div class="mergePanel">${renderShop(state)}</div>` : ''}
      ${tab === 'recipes' ? `<div class="mergePanel">${renderRecipes(state, active, limit)}</div>` : ''}

      ${tab === 'board' ? `
      <div class="mergePanel">
        <div class="mergeTopBar">
          <div class="mergeEnergyPill">⚡ ${energy}/${maxEnergy}</div>
          <div class="mergeActiveCarPill" title="Active Vehicle receiving crafted parts">
            <img data-active-365-vehicle-img src="${activeCar.iso}" alt="${activeCar.label}" draggable="false">
            <span data-active-365-vehicle-label>${activeCar.label}</span>
            <b data-active-365-vehicle-pr>PR ${activeCar.pr || 485}</b>
          </div>
          <div class="mergeBoardMeta">${active}/${limit} open</div>
        </div>

        ${renderCustomers(state)}

        ${hint ? `<div class="mergeHint">${hint}</div>` : ''}

        ${selectedItemInfo(state)}

        <div class="mergeBoardArea">
          <div class="board mergeBoardGrid lazadaBoard" ${guideNeedsPair && !pairSet.size ? 'data-guide-target="mergeBoard"' : ''}>
            ${Array.from({ length: visualSlots }, (_, index) => {
              if (index >= limit) {
                return `<button class="cell locked crate" type="button" disabled aria-label="Locked crate"><span class="crateIcon"></span></button>`;
              }
              const item = state.merge.board[index] || null;
              return renderBoardCell(state, item, index, pairSet);
            }).join('')}
          </div>
        </div>

        <div class="mergeBottomActions">
          <button class="btn small primary" data-action="placeAll">Place</button>
          <button class="btn small" data-action="autoMerge">Merge</button>
          <button class="btn small red" data-action="sellSelected">Sell</button>
        </div>
      </div>
      ` : ''}
    </section>
  `;
}

function hasMatchingItem(state, customer) {
  return (state.merge.board || []).some(item =>
    item && item.type === 'product' && item.chain === customer.chain && item.level >= customer.level
  );
}

function renderCustomers(state) {
  const customers = (state.merge.customers || []).slice(0, 6);
  if (!customers.length) return '<div class="mergeCustomersEmpty">Waiting for customers…</div>';
  return `<div class="mergeCustomerStrip">
    ${customers.map(c => {
      const chain = CHAINS[c.chain];
      const needName = chain?.items[(c.level || 1) - 1] || 'Item';
      const asset = mergeAssetForName(needName);
      const art = asset ? `<img class="customerNeedArt" src="${asset}" alt="${needName}">` : renderChainIcon(c.chain, chain?.label || needName, 'customerNeedArt');
      const coins = c.reward?.coins || 0;
      const ready = hasMatchingItem(state, c);
      return `<div class="customerCard ${ready ? 'ready' : ''}">
        <div class="customerNeed">${art}</div>
        <div class="customerTitle">${c.title}</div>
        <div class="customerMeta">L${c.level || 1} · ${coins}</div>
        <button class="btn small primary" data-action="deliverCustomer" data-customer="${c.id}"${ready ? '' : ' disabled'}>Deliver</button>
      </div>`;
    }).join('')}
  </div>`;
}

function selectedMergeChainKey(state) {
  const keys = Object.keys(CHAINS);
  const saved = state.merge.selectedChain;
  if (saved && keys.includes(saved)) return saved;
  const unlocked = unlockedChainKeys(state).find((key) => keys.includes(key));
  return unlocked || keys[0];
}

function firstMatchingPairIndexes(state) {
  const board = state.merge.board || [];
  for (let i = 0; i < board.length; i += 1) {
    const source = board[i];
    if (!source || source.type === 'cobweb') continue;
    for (let j = i + 1; j < board.length; j += 1) {
      const target = board[j];
      if (target && target.type !== 'cobweb' && source.chain === target.chain && source.level === target.level) return [i, j];
    }
  }
  return [];
}

function renderBoardCell(state, item, index, pairSet = new Set()) {
  if (!item) return `<button class="cell" data-action="cell" data-index="${index}" aria-label="Empty slot"></button>`;
  if (item.type === 'cobweb') {
    return `<button class="cell cobweb" data-action="clearCobweb" data-index="${index}" aria-label="Clear cobweb"><span class="cobwebIcon">🕸</span></button>`;
  }
  const selected = state.merge.selectedIndex === index ? 'selected' : '';
  const guideTarget = !state.objectives?.firstMerge && pairSet.has(index) ? 'data-guide-target="mergePair"' : '';
  const isGen = item.type === 'generator';
  const action = isGen ? 'tapGenerator' : 'cell';
  return `<button class="cell chain-${item.chain} ${selected} ${isGen ? 'generator' : ''}" data-action="${action}" data-index="${index}" ${guideTarget}>${renderItem(item)}</button>`;
}

function renderItem(item) {
  const chain = CHAINS[item.chain];
  const name = itemDisplayName(item);
  const asset = mergeAssetForName(name);
  const icon = asset
    ? `<img class="mergeItemArt" src="${asset}" alt="${name}" draggable="false">`
    : renderChainIcon(item.chain, chain?.label || name, 'mergeItemArt chainFallbackArt');
  const tag = item.type === 'generator' ? 'GEN' : '';
  return `<div class="itemInner"><span class="lvl">L${item.level}</span><div class="itemIcon">${icon}</div>${tag ? `<span class="chainTag">${tag}</span>` : ''}</div>`;
}

function mergeChainRequirement(state, key) {
  if (key === 'performance') {
    const level = state.buildings?.tuningCorner || 0;
    return { met: level > 0, text: `Build Tuning Corner (${level}/1)` };
  }
  if (key === 'racing') {
    const level = state.buildings?.testTrack || 0;
    return { met: level > 0, text: `Build Test Track (${level}/1)` };
  }
  return { met: true, text: 'Unlocked' };
}

function renderMergeChainCompact(state, key, chain, selectedChain) {
  const unlocked = unlockedChainKeys(state).includes(key);
  const req = mergeChainRequirement(state, key);
  const preview = (chain.items || []).slice(0, 4).map((name, i) => `L${i + 1} ${name}`).join(' · ');
  return `<div class="mergeChainCompact ${unlocked ? 'unlocked' : 'locked'}">
    <b>${renderChainLabel(key, chain)}</b>
    <span>${unlocked ? `${chain.items.length} items · 2 matching → next` : req.text}</span>
    <em>${preview}</em>
  </div>`;
}

function renderMergeTips(state, active, limit) {
  return `<div class="mergeTips">Board ${active}/${limit} · Merge generators · Fill customer orders · Daily energy & spin</div>`;
}
