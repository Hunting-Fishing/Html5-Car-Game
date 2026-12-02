import { renderIconImage, renderFlatDataIcon } from '../components/GamePanel.js';
import { UI_NAV_ICONS } from '../../data/uiIconMap.js';
import { publicAsset } from '../../data/assetUrl.js';
import { ScreenFrame } from '../components/ScreenFrame.js';
import { meterLine } from '../components/StatMeter.js';
import { fmt } from '../../systems/economySystem.js';
import { getObjectiveList } from '../../systems/objectiveSystem.js';
import { DAILY_ORDERS } from '../../data/gameData.js';
import { soundEnabled } from '../sfx.js';

const MENU_TABS = [
  { id: 'today', label: 'Today', icon: UI_NAV_ICONS.menu },
  { id: 'driver', label: 'Driver', icon: UI_NAV_ICONS.driver },
  { id: 'go', label: 'Race', icon: UI_NAV_ICONS.race },
  { id: 'settings', label: 'Settings', icon: UI_NAV_ICONS.settings }
];

let menuTab = 'today';
let resetArmed = false;

export function setMenuTab(tab) {
  menuTab = MENU_TABS.some((item) => item.id === tab) ? tab : 'today';
  if (menuTab !== 'settings') resetArmed = false;
}

export function armMenuReset() {
  resetArmed = true;
}

export function disarmMenuReset() {
  resetArmed = false;
}

export function isMenuResetArmed() {
  return resetArmed;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderObjectiveStatusIcon(done) {
  const icon = done ? '/assets/ui/icons/rep.png' : '/assets/ui/icons/menu.png';
  return renderIconImage(icon, done ? 'Objective complete' : 'Objective open', 'checkIconImg', done ? 'OK' : '--');
}

function compactStat(value, label, tone = '') {
  return `<div class="menuStat ${tone}"><b>${escapeHtml(value)}</b><span>${escapeHtml(label)}</span></div>`;
}

function todayPane(state) {
  return `<section class="menuPaneCard">
    <div class="menuProfileHead"><div><h3>Today</h3><p>Finish an order, then claim it here.</p></div></div>
    ${DAILY_ORDERS.map((order) => {
      const done = order.check(state);
      const claimed = Boolean(state.daily?.claimed?.[order.key]);
      const status = claimed ? 'Paid' : done ? 'Ready' : 'Open';
      const claim = done && !claimed ? `<button class="btn small gold" data-action="claimDaily" data-key="${order.key}">Claim</button>` : '';
      return `<div class="rewardTicker menuRouteRow"><button type="button" data-action="screen" data-screen="${order.screen}" ${order.raceTab ? `data-rr-tab="${order.raceTab}"` : ''}><b>${escapeHtml(order.title)}</b><span>${status}</span><small>Go</small></button>${claim}</div>`;
    }).join('')}
  </section>`;
}

function driverPane(state, garageValue, objectives, nextObjective, doneCount) {
  const activeCar = (typeof window !== 'undefined' && window.__active365Vehicle) || {
    label: 'Skyline GT-R R32 Group-A',
    cls: 'race',
    modelCode: 'BNR32',
    pr: 485,
    iso: publicAsset('/assets/vehicles/v2/gtrR32Gunmetal/iso.png')
  };
  return `<section class="menuPaneCard">
    <div class="menuProfileHead">
      <span class="gameIconBadge">${renderIconImage('/assets/ui/icons/profile.png', 'Profile icon', 'gameIconBadgeImg', 'P')}</span>
      <div>
        <h3>${escapeHtml(state.playerName)}</h3>
        <p>365 Motor Sales Licensed Driver · Saved locally</p>
      </div>
      <span class="pill">Stage ${state.stage}</span>
    </div>
    <div class="hubActiveCarCard profileActiveCarCard">
      <img class="hubActiveCarThumb" data-active-365-vehicle-img src="${activeCar.iso}" alt="${escapeHtml(activeCar.label)}" draggable="false">
      <div class="hubActiveCarCopy">
        <span data-active-365-vehicle-code>${escapeHtml((activeCar.cls || 'race').toUpperCase())} · ${escapeHtml(activeCar.modelCode || '365')}</span>
        <b data-active-365-vehicle-label>${escapeHtml(activeCar.label)}</b>
        <small data-active-365-vehicle-pr>⚡ PR ${activeCar.pr || 485}</small>
      </div>
      <button type="button" class="btn small primary" data-action="screen" data-screen="race" data-rr-tab="vehicles">🏎️ Cars</button>
    </div>
    ${meterLine('XP', state.xp, state.level * 80, '')}
    <div class="menuStatGrid">
      ${compactStat(fmt(garageValue), 'Garage Value', 'good')}
      ${compactStat(fmt(state.race.lifetimeMeters), 'Meters')}
      ${compactStat(String(state.merge.totalMerges), 'Merges')}
      ${compactStat(fmt(state.idleLines.lifetimeCollections), 'Supplies')}
    </div>
    <button class="menuObjectiveRow" type="button" data-action="screen" data-screen="${nextObjective?.screen || 'hub'}" ${nextObjective?.raceTab ? `data-rr-tab="${nextObjective.raceTab}"` : ''}>
      <span class="checkIcon">${renderObjectiveStatusIcon(!nextObjective)}</span>
      <span><b>${nextObjective ? escapeHtml(nextObjective.title) : 'Set complete'}</b><small>${nextObjective ? escapeHtml(nextObjective.body) : 'Keep racing, merging, and building.'}</small></span>
      <em>${doneCount}/${objectives.length}</em>
    </button>
  </section>`;
}

function goPane() {
  const spots = [
    ['race', 'drive', '🏁 Raceway', '3D Showroom & Track'],
    ['world', '', '🏙️ 3D World', 'City & Dealership'],
    ['staff', '', '👔 Elite Crew', '4-Desk Managers'],
    ['lines', '', '📦 Supplies', '24/7 Idle Income'],
    ['merge', '', '⚙️ Parts Bay', 'Merge & Orders'],
    ['garage', '', '🏗️ Service Bays', 'Build 3D Rooms'],
    ['hub', '', '🏢 365 HQ', 'Campus & Wheel'],
    ['vip', '', '👑 VIP Club', 'Toolboxes & Perks']
  ];
  return `<section class="menuGoGrid">${spots.map(([screen, raceTab, label, sub]) => `<button type="button" data-action="screen" data-screen="${screen}" ${raceTab ? `data-rr-tab="${raceTab}"` : ''}><b>${label}</b><small>${sub}</small></button>`).join('')}</section>`;
}

function settingsPane() {
  const soundOn = soundEnabled();
  const fullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenElement);
  const reset = resetArmed
    ? `<div class="setupWarn">
        <b>Erase this save?</b>
        <p>Coins, garage, lines, and menu progress on this device will be deleted. This cannot be undone.</p>
        <div>
          <button type="button" data-action="menuResetCancel">Cancel</button>
          <button type="button" class="danger" data-action="resetConfirm">Erase save</button>
        </div>
      </div>`
    : `<button type="button" class="setupRow danger" data-action="menuResetArm"><b>Reset save</b><span>Asks again before anything is deleted</span><em>Locked</em></button>`;
  return `<section class="menuSetup">
    <button type="button" class="setupRow" data-action="menuSound"><b>Sound</b><span>Engine, tires, and rewards</span><em class="${soundOn ? 'on' : ''}">${soundOn ? 'On' : 'Off'}</em></button>
    <button type="button" class="setupRow" data-action="screenToggle"><b>Fullscreen</b><span>Use the whole screen</span><em class="${fullscreen ? 'on' : ''}">${fullscreen ? 'On' : 'Off'}</em></button>
    <div class="setupRow"><b>Save</b><span>Stored on this device only</span><em>Local</em></div>
    ${reset}
  </section>`;
}

export function renderProfileScreen(state) {
  const objectives = getObjectiveList(state);
  const nextObjective = objectives.find((item) => !item.done);
  const doneCount = objectives.filter((item) => item.done).length;
  const readyOrders = DAILY_ORDERS.filter((order) => order.check(state) && !state.daily?.claimed?.[order.key]).length;
  const garageValue = Math.round(
    state.currencies.coins +
    state.stage * 100 +
    state.merge.totalMerges * 18 +
    Object.values(state.buildings).reduce((a, b) => a + b, 0) * 500 +
    state.idleLines.lifetimeCollections * 12
  );
  const panes = {
    today: todayPane(state),
    driver: driverPane(state, garageValue, objectives, nextObjective, doneCount),
    go: goPane(),
    settings: settingsPane()
  };

  return ScreenFrame({
    title: 'Menu',
    badge: `Lv ${state.level}`,
    className: 'menuCompactFrame',
    body: `
      <div class="gameMenu">
        <nav class="gameMenuTabs" role="tablist">
          ${MENU_TABS.map((tab) => `<button type="button" role="tab" class="${menuTab === tab.id ? 'active' : ''}" data-action="menuTab" data-tab="${tab.id}" aria-selected="${menuTab === tab.id}">${renderFlatDataIcon(tab.icon, tab.label, 'menuTabIcon')}<span>${tab.label}</span>${tab.id === 'today' && readyOrders ? `<i>${readyOrders}</i>` : ''}</button>`).join('')}
          <button type="button" data-action="screen" data-screen="staff">${renderFlatDataIcon(UI_NAV_ICONS.staff, 'Staff', 'menuTabIcon')}<span>Staff</span></button>
        </nav>
        <div class="gameMenuPane">${panes[menuTab] || panes.today}</div>
      </div>
    `
  });
}
