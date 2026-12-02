import { personAssetForKey } from '../../data/worldAssetMap.js';
import { CHARACTERS, characterById, characterForLine } from '../../data/characterRoster.js';
import { publicAsset } from '../../data/assetUrl.js';
import { ScreenFrame } from '../components/ScreenFrame.js';
import { costToText, canAfford } from '../../systems/economySystem.js';
import { characterView, ensureCrewEmployment, taskInfo, perkList, courseList, treeFor } from '../../systems/characterSystem.js';

const MANAGERS = [
  { id: 'streetRoute', avatar: 'driver', name: 'Route Driver', role: 'Manager', phone: '365-010', place: 'Bay 1 sidewalk', desk: 'Street Route' },
  { id: 'partsDelivery', avatar: 'residentGreen', name: 'Parts Courier', role: 'Manager', phone: '365-020', place: 'Warehouse dock', desk: 'Parts Delivery' },
  { id: 'mobileMechanic', avatar: 'mechanic', name: 'Mobile Tech', role: 'Manager', phone: '365-030', place: 'Service van', desk: 'Mobile Mechanic' },
  { id: 'fuelRun', avatar: 'residentBlue', name: 'Fuel Runner', role: 'Manager', phone: '365-040', place: 'Fuel bay', desk: 'Fuel Run' },
  { id: 'towingJob', avatar: 'residentOrange', name: 'Tow Operator', role: 'Manager', phone: '365-050', place: 'Tow yard', desk: 'Towing Job' },
  { id: 'dealerShowcase', avatar: 'residentPurple', name: 'Sales Rep', role: 'Manager', phone: '365-060', place: 'Showroom floor', desk: 'Dealer Showcase' },
  { id: 'performanceBay', avatar: 'mechanic', name: 'Tuner', role: 'Manager', phone: '365-070', place: 'Dyno bay', desk: 'Performance Bay' },
  { id: 'raceEvent', avatar: 'driver', name: 'Crew Chief', role: 'Manager', phone: '365-080', place: 'Pit lane', desk: 'Race Event' }
];

const EMPLOYEES = [
  { id: 'residentBlue', avatar: 'residentBlue', name: 'Mia', role: 'Employee', job: 'Tires', phone: '365-101', place: 'Tire shop sidewalk', desk: 'Tire Repair' },
  { id: 'residentGreen', avatar: 'residentGreen', name: 'Jay', role: 'Employee', job: 'Parts', phone: '365-102', place: 'Parts warehouse', desk: 'Parts Desk' },
  { id: 'residentOrange', avatar: 'residentOrange', name: 'Nico', role: 'Employee', job: 'Traffic', phone: '365-103', place: 'Avenue corner', desk: 'Street Watch' },
  { id: 'residentPurple', avatar: 'residentPurple', name: 'Ari', role: 'Employee', job: 'Sales', phone: '365-104', place: 'Dealer sidewalk', desk: 'Showroom' },
  { id: 'mechanic', avatar: 'mechanic', name: 'Rae', role: 'Employee', job: 'Tools', phone: '365-105', place: 'Mechanic bay', desk: 'Tool Crib' },
  { id: 'driver', avatar: 'driver', name: 'Sol', role: 'Employee', job: 'Tow', phone: '365-106', place: 'Dispatch curb', desk: 'Tow Desk' }
];

let selectedStaff = 'crew-001';
let staffDesk = 'sales';
let fireArmed = '';
let pickingManager = false;
let personOpen = false;
let staffPane = 'overview';
let growPane = 'train';
let crewFilterMode = 'all';
let deskPageMap = { sales: 0, service: 0, parts: 0, drive: 0 };

const DESKS = [
  { id: 'sales', label: 'Sales Floor', short: '🏢 Sales', roles: ['Sales'] },
  { id: 'service', label: 'Service Bay', short: '🔧 Service', roles: ['Mechanic', 'Tuner', 'Pit Crew'] },
  { id: 'parts', label: 'Parts Desk', short: '📦 Parts', roles: ['Courier', 'Fuel Hand'] },
  { id: 'drive', label: 'Drive Crew', short: '🏎️ Drive', roles: ['Driver', 'Tow Hand'] }
];

export function setSelectedStaff(id) {
  const byLine = characterForLine(id);
  const resolvedId = byLine ? byLine.id : id;
  const charObj = characterById(resolvedId);
  const known = [...MANAGERS, ...EMPLOYEES].some((person) => person.id === resolvedId) || Boolean(charObj);
  if (known) selectedStaff = resolvedId;
  if (charObj) {
    const matchingDesk = DESKS.find((d) => d.roles.includes(charObj.role));
    if (matchingDesk) {
      staffDesk = matchingDesk.id;
      const deskChars = CHARACTERS.filter((c) => matchingDesk.roles.includes(c.role));
      const idx = deskChars.findIndex((c) => c.id === charObj.id);
      if (idx >= 0) deskPageMap[matchingDesk.id] = Math.floor(idx / 4);
    }
  }
  personOpen = Boolean(charObj);
  staffPane = 'overview';
  growPane = 'train';
}

export function setStaffPane(pane) {
  if (pane === 'work' || pane === 'grow' || pane === 'overview') staffPane = pane;
}

export function setGrowPane(pane) {
  if (pane === 'train' || pane === 'perk' || pane === 'course' || pane === 'tree') growPane = pane;
}

export function closeStaffSheet() {
  personOpen = false;
  fireArmed = '';
}

export function setCrewFilter(action = '') {
  if (action === 'all' || action === 'hired') {
    crewFilterMode = action;
    deskPageMap[staffDesk] = 0;
    return;
  }
  if (action === 'prev') {
    deskPageMap[staffDesk] = Math.max(0, (deskPageMap[staffDesk] || 0) - 1);
    return;
  }
  if (action === 'next') {
    deskPageMap[staffDesk] = (deskPageMap[staffDesk] || 0) + 1;
  }
}

export function setStaffTab(tab) {
  if (DESKS.some((desk) => desk.id === tab)) {
    staffDesk = tab;
    fireArmed = '';
    pickingManager = false;
  }
}

export function isPickingManager() {
  return pickingManager;
}

export function beginManagerChange(deskId) {
  const desk = DESKS.find((item) => item.id === deskId);
  if (!desk) return;
  staffDesk = desk.id;
  pickingManager = !pickingManager;
}

export function cancelManagerChange() {
  pickingManager = false;
}

function managerIdFor(state, desk, roster) {
  const saved = state.assignments?.[desk.id];
  if (saved && roster.some((item) => item.id === saved && item.hired)) return saved;
  return roster.find((item) => item.hired)?.id || '';
}

export function assignDeskManager(state, characterId) {
  const desk = deskOf(staffDesk);
  const roster = viewsForDesk(state, desk);
  if (!roster.some((item) => item.id === characterId && item.hired)) return { ok: false, message: 'Hire them before making them manager.' };
  if (!state.assignments) state.assignments = {};
  state.assignments[desk.id] = characterId;
  selectedStaff = characterId;
  pickingManager = false;
  personOpen = false;
  const character = characterById(characterId);
  return { ok: true, message: `${character?.name || 'Crew'} now manages ${desk.label}.` };
}

export function changeDeskManager(state) {
  const desk = deskOf(staffDesk);
  const roster = viewsForDesk(state, desk);
  if (!roster.length) return { ok: false, message: 'Nobody is on this desk.' };
  const current = managerIdFor(state, desk, roster);
  if (selectedStaff && selectedStaff !== current && roster.some((item) => item.id === selectedStaff)) {
    return assignDeskManager(state, selectedStaff);
  }
  const index = Math.max(0, roster.findIndex((item) => item.id === current));
  const next = roster[(index + 1) % roster.length];
  return assignDeskManager(state, next.id);
}

export function armStaffFire(id) {
  fireArmed = id || '';
}

export function clearStaffFire() {
  fireArmed = '';
}

function starsFor(level) {
  if (level >= 35) return 5;
  if (level >= 20) return 4;
  if (level >= 10) return 3;
  if (level >= 5) return 2;
  return 1;
}

function rarityFor(level) {
  const stars = starsFor(level);
  if (stars >= 5) return 'epic';
  if (stars >= 3) return 'rare';
  return 'common';
}

function richdomTierFor(level, promotions = 0) {
  const score = (level || 1) + (promotions || 0) * 8;
  if (score >= 18) return { code: 'SSR', cls: 'ssr' };
  if (score >= 6) return { code: 'SR', cls: 'sr' };
  return { code: 'R', cls: 'r' };
}

function richdomTycoonBuffs(view) {
  const lvl = view?.level || 1;
  const promo = view?.promotions || 0;
  const primarySkill = view?.skills?.[0]?.value || 5;
  const cycleReduction = Math.min(35, +(2.5 + lvl * 0.65 + promo * 2.0).toFixed(1));
  const upgradeDiscount = Math.min(25, +(1.0 + lvl * 0.4 + promo * 1.5).toFixed(1));
  const incomeBoost = Math.min(120, +(8.0 + primarySkill * 0.6 + lvl * 1.4 + promo * 5.0).toFixed(1));
  return { cycleReduction, upgradeDiscount, incomeBoost };
}

function renderRichdomBuffBox(view) {
  if (!view) return '';
  const stars = starsFor(view.level);
  const tier = richdomTierFor(view.level, view.promotions);
  const buffs = richdomTycoonBuffs(view);
  return `
    <div class="richdomManagerBuffBox">
      <div class="richdomManagerBuffHead">
        <span class="richdomTierBadge ${tier.cls}">${tier.code}</span>
        <span class="richdomStarRow" aria-label="${stars} stars">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</span>
        <span class="richdomBuffCategory">Building · Business</span>
      </div>
      <div class="richdomBuffRows">
        <div><span>Income cycle reduced</span><b>-${buffs.cycleReduction}%</b></div>
        <div><span>Building upgrade cost reduced</span><b>-${buffs.upgradeDiscount}%</b></div>
        <div><span>Business income increased</span><b>+${buffs.incomeBoost}%</b></div>
      </div>
    </div>
  `;
}

function formatPct(value) {
  return `${Number(value).toFixed(2)}%`;
}

function barWidth(value) {
  const amount = Math.max(0, Math.min(100, Number(value) || 0));
  if (amount <= 0) return 0;
  return Math.max(8, Math.round(100 * Math.pow(amount / 100, 0.45)));
}

function renderBars(view, compact = false) {
  const energyPct = Math.max(0, Math.min(100, (view.energy / Math.max(1, view.energyMax)) * 100));
  const energy = `<div class="statBar energy"><span>Energy</span><i><b style="width:${energyPct}%"></b></i>${compact ? '' : `<em>${Math.round(view.energy)}</em>`}</div>`;
  const skills = view.skills.slice(0, compact ? 2 : 3).map((skill) => {
    const width = barWidth(skill.value);
    return `<div class="statBar ${skill.key}"><span>${skill.label}</span><i><b style="width:${width}%"></b></i>${compact ? '' : `<em>${formatPct(skill.value)}</em>`}</div>`;
  }).join('');
  return `<div class="statBars${compact ? ' compact' : ''}">${energy}${skills}</div>`;
}

function deskOf(id) {
  return DESKS.find((desk) => desk.id === id) || DESKS[0];
}

function viewsForDesk(state, desk) {
  const roles = new Set(desk.roles);
  return CHARACTERS.filter((character) => roles.has(character.role)).map((character) => characterView(state, character));
}

function renderAvatar(person, className = 'staffAvatar') {
  const src = person.sprite || personAssetForKey(person.avatar);
  return `<img class="${className}" src="${src}" alt="" loading="lazy">`;
}

function paneIcon(kind) {
  const paths = {
    overview: '<circle cx="12" cy="8" r="3"/><path d="M5 19c1.2-3 2.8-4.5 7-4.5S17.8 16 19 19"/>',
    work: '<path d="M8 7V5h8v2"/><path d="M4 7h16v12H4z"/><path d="M4 12h16"/>',
    grow: '<path d="M5 16l4-4 3 3 6-7"/><path d="M14 8h5v5"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[kind] || ''}</svg>`;
}

function renderPaneNav() {
  return ['overview', 'work', 'grow'].map((pane) => {
    const label = pane === 'overview' ? 'Overview' : pane === 'work' ? 'Work' : 'Grow';
    return `<button type="button" class="paneBtn ${pane} ${staffPane === pane ? 'on' : ''}" data-action="staffPane" data-pane="${pane}">${paneIcon(pane)}<b>${label}</b></button>`;
  }).join('');
}

function renderTasks(view) {
  if (!view?.hired) return '<p class="taskNote">Hire them to equip a task.</p>';
  const current = taskInfo(view.task);
  const buttons = view.skills.map((skill) => {
    const info = taskInfo(skill.key);
    if (!info) return '';
    const on = view.task === skill.key ? 'on' : '';
    const bonus = Math.round(Math.min(35, skill.value * 0.35));
    return `<button type="button" class="taskBtn ${on}" data-action="equipTask" data-staff="${view.id}" data-task="${skill.key}">${info.label}<small>+${bonus}% · ${info.where}</small></button>`;
  }).join('');
  const clear = view.task ? `<button type="button" class="taskBtn" data-action="equipTask" data-staff="${view.id}" data-task="">Unequip</button>` : '';
  return `<div class="taskRow"><span>Task</span>${buttons}${clear}<small>${current ? current.blurb : 'Pick a task that matches a talent.'}</small></div>`;
}

function renderTraining(state, view) {
  if (!view?.hired) return '';
  const ready = canAfford(state, view.trainCost) && view.energy >= view.trainEnergy;
  const buttons = view.skills.map((skill) => `<button type="button" class="taskBtn" data-action="trainSkill" data-staff="${view.id}" data-skill="${skill.key}" ${ready ? '' : 'disabled'}>Train ${skill.label} · ${costToText(view.trainCost)}</button>`).join('');
  const rest = `<button type="button" class="taskBtn" data-action="restCrew" data-staff="${view.id}" ${canAfford(state, { coins: 10 }) ? '' : 'disabled'}>Rest · 10 coins</button>`;
  return `<div class="taskRow"><span>Training · ${view.trains} done</span>${buttons}${rest}</div>`;
}

function renderTrees(state, view) {
  if (!view?.hired || !view.skills.length) return '';
  const lines = view.skills.map((skill) => {
    const owned = view.trees?.[skill.key] || [];
    const nodes = treeFor(skill.key);
    const buttons = nodes.map((node, index) => {
      const has = owned.includes(node.id);
      const previous = index === 0 || owned.includes(nodes[index - 1].id);
      const ready = !has && previous && (skill.base ?? skill.value) >= node.need && canAfford(state, node.cost);
      const note = has ? `+${node.power}%` : !previous ? nodes[index - 1].label : (skill.base ?? skill.value) < node.need ? `${node.need}%` : costToText(node.cost);
      return `<button type="button" class="taskBtn treeNode ${has ? 'on' : ''}" data-action="buyTree" data-staff="${view.id}" data-stat="${skill.key}" data-node="${node.id}" ${has || !ready ? 'disabled' : ''}>${node.label}<small>${note}</small></button>`;
    }).join('');
    const bonus = nodes.reduce((sum, node) => (owned.includes(node.id) ? sum + node.power : sum), 0);
    return `<div class="treeLine"><b>${skill.label} ${formatPct(skill.base ?? skill.value)} · bonus ${bonus}/50%</b><div class="treeNodes">${buttons}</div></div>`;
  }).join('');
  return `<div class="taskRow"><span>Skill trees</span>${lines}</div>`;
}

function renderCourses(state, view) {
  if (!view?.hired) return '';
  const open = view.skills.length < view.slots;
  const note = view.skills.length >= 4
    ? 'All 4 stats are filled. Re-Training rerolls them.'
    : open
      ? `Stat slot ${view.skills.length + 1} of ${view.slots} is open.`
      : `Stats ${view.skills.length}/${view.slots}. Upgrade to open the next slot.`;
  const buttons = courseList().map((course) => `<button type="button" class="taskBtn" data-action="sendCourse" data-staff="${view.id}" data-course="${course.id}" ${canAfford(state, course.cost) ? '' : 'disabled'}>${course.label}<small>${costToText(course.cost)}</small></button>`).join('');
  return `<div class="taskRow"><span>Courses</span><small>${note}</small>${buttons}</div>`;
}

function renderPerks(view) {
  if (!view?.hired) return '';
  if (view.trains < 1) return '<p class="taskNote">Train once to unlock a perk.</p>';
  const buttons = perkList().map((perk) => `<button type="button" class="taskBtn ${view.perk === perk.key ? 'on' : ''}" data-action="equipPerk" data-staff="${view.id}" data-perk="${perk.key}">${perk.label}<small>${perk.blurb}</small></button>`).join('');
  const clear = view.perk ? `<button type="button" class="taskBtn" data-action="equipPerk" data-staff="${view.id}" data-perk="">Clear perk</button>` : '';
  return `<div class="taskRow"><span>Perk</span>${buttons}${clear}</div>`;
}

function renderSalary(view) {
  if (!view?.hired) return '';
  const percent = Math.round(view.payRate * 100);
  const mood = view.payRate < 1 ? 'Underpaid. Energy drops on payday.' : view.payRate > 1 ? 'Raise. Energy recovers on payday.' : 'Fair pay.';
  return `<label class="salarySlide">
    <span>Salary <b data-salary-readout>${percent}% · ${view.pay.coins} coins</b></span>
    <input type="range" min="50" max="200" step="5" value="${percent}" data-salary data-staff="${view.id}" data-base="${view.basePay}" aria-label="Salary for ${view.name}">
    <small data-salary-mood>${mood}</small>
  </label>`;
}

function renderAssignCard(view, managerId) {
  const selected = view.id === selectedStaff ? 'selected' : '';
  const lead = view.id === managerId ? 'manager' : '';
  const first = view.name.split(' ')[0];
  const stars = starsFor(view.level);
  const tier = richdomTierFor(view.level, view.promotions);
  const badge = lead
    ? '<span class="assignRole workingRibbon">Working</span>'
    : view.hired
      ? '<span class="assignRole hired">Hired</span>'
      : '';
  return `<div class="assignCard ${rarityFor(view.level)} ${selected} ${lead} ${view.hired ? '' : 'open'}" role="button" tabindex="0" data-action="selectStaff" data-staff="${view.id}">
    <span class="richdomCardTier ${tier.cls}">${tier.code}</span>
    ${renderAvatar(view, 'assignFace')}
    <span class="assignName">${first} <small>Lv.${view.level}</small></span>
    <span class="richdomCardStars">${'★'.repeat(stars)}</span>
    ${badge}
    <span class="assignFoot">${renderBars(view, true)}</span>
  </div>`;
}

function renderDock(state, view, managerId) {
  if (!view) return '';
  const armed = fireArmed === view.id;
  const isLead = view.id === managerId;
  const hire = view.hired
    ? ''
    : `<button class="btn small primary" data-action="hireCrew" data-staff="${view.id}" ${canAfford(state, view.hireCost) ? '' : 'disabled'}>Hire ${costToText(view.hireCost)}</button>`;
  const fire = !view.hired
    ? ''
    : armed
      ? `<button class="btn small ghost" data-action="fireCrewCancel">Cancel</button><button class="btn small red" data-action="fireCrew" data-staff="${view.id}">Confirm fire</button>`
      : `<button class="btn small red" data-action="fireCrewArm" data-staff="${view.id}">Fire</button>`;
  const makeManager = !view.hired || isLead
    ? ''
    : `<button class="btn small primary" data-action="assignManager" data-staff="${view.id}">Set Desk Lead</button>`;
  const grade = view.promotions ? view.promoTitle : '';
  const card = view.cardActive
    ? `${view.cardLabel}: ${costToText({ [view.cardKey]: view.pay[view.cardKey] })} each payday`
    : `${view.cardLabel} starts after a promotion`;
  const upgrade = view.hired ? `<button class="btn small primary" data-action="upgradeCrew" data-staff="${view.id}" ${canAfford(state, view.upgradeCost) ? '' : 'disabled'}>Upgrade ${costToText(view.upgradeCost)}</button>` : '';
  const promote = view.hired ? `<button class="btn small promote" data-action="promoteCrew" data-staff="${view.id}" ${view.promoCost && canAfford(state, view.promoCost) ? '' : 'disabled'}>${view.promoCost ? `Promote ${costToText(view.promoCost)}` : 'Partner'}</button>` : '';
  const panes = view.hired ? `<nav class="staffPanes">${renderPaneNav()}</nav>` : '';
  const overview = staffPane === 'overview' || !view.hired
    ? `<div class="paneBody">${renderRichdomBuffBox(view)}${renderBars(view)}
      ${view.lastChange ? `<em class="staffDelta">${view.lastChange}</em>` : ''}
      ${renderSalary(view)}
      <p class="payNote">${card}</p>
      <div class="assignDockActions">${hire}${fire}${makeManager}</div></div>`
    : '';
  const work = staffPane === 'work' && view.hired ? `<div class="paneBody">${renderTasks(view)}</div>` : '';
  const growSwitch = ['train', 'perk', 'course', 'tree'].map((pane) => {
    const label = pane === 'train' ? 'Train' : pane === 'perk' ? 'Perk' : pane === 'course' ? 'Course' : 'Tree';
    return `<button type="button" class="${growPane === pane ? 'on' : ''}" data-action="growPane" data-grow="${pane}">${label}</button>`;
  }).join('');
  const growPanel = growPane === 'perk'
    ? renderPerks(view)
    : growPane === 'course'
      ? renderCourses(state, view)
      : growPane === 'tree'
        ? renderTrees(state, view)
        : renderTraining(state, view);
  const grow = staffPane === 'grow' && view.hired
    ? `<div class="paneBody"><div class="growSwitch">${growSwitch}</div>${growPanel}<div class="assignDockActions">${upgrade}${promote}</div></div>`
    : '';
  return `<div class="staffPop">
    <button type="button" class="staffPopBack" data-action="closeStaffSheet" aria-label="Close"></button>
    <div class="staffPopCard">
      <button type="button" class="staffPopX" data-action="closeStaffSheet" aria-label="Close">×</button>
      <div class="staffPopHead">
        ${renderAvatar(view, 'assignDockFace')}
        <div><b>${view.name}</b><span>${view.role} · Lv ${view.level} ${view.rank}${view.promotions ? ` · ${grade}` : ''}${view.hired ? '' : ' · Not hired'}${isLead ? ' · Working Manager' : ''}</span></div>
      </div>
      ${panes}
      ${overview}
      ${work}
      ${grow}
    </div>
  </div>`;
}

function renderActiveDeskWorkspace(state, desk) {
  const fullRoster = viewsForDesk(state, desk);
  const hiredRoster = fullRoster.filter((item) => item.hired);
  const managerId = managerIdFor(state, desk, fullRoster);
  const lead = fullRoster.find((item) => item.id === managerId) || null;
  const filtered = crewFilterMode === 'hired' ? hiredRoster : fullRoster;
  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(totalPages - 1, Math.max(0, deskPageMap[desk.id] || 0));
  deskPageMap[desk.id] = currentPage;
  const pageItems = filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  const buffs = lead ? richdomTycoonBuffs(lead) : null;
  const tier = lead ? richdomTierFor(lead.level, lead.promotions) : null;

  const head = lead
    ? `<div class="assignLead ${lead.id === selectedStaff ? 'selected' : ''}" role="button" tabindex="0" data-action="selectStaff" data-staff="${lead.id}" data-desk="${desk.id}">
        ${renderAvatar(lead, 'assignDockFace')}
        <span>
          <b>${desk.label} · <span class="richdomTierBadge ${tier.cls}">${tier.code}</span> ${lead.name} (Lv.${lead.level})</b>
          <small class="assignBonus">⚡ Cycle -${buffs.cycleReduction}% · Cost -${buffs.upgradeDiscount}% · Income +${buffs.incomeBoost}%</small>
          ${renderBars(lead, true)}
        </span>
      </div>`
    : `<div class="assignLead vacant">
        <span><b>${desk.label}</b><small>Open seat — tap a crew card below to hire &amp; assign lead</small></span>
      </div>`;

  return `
    <section class="assignDesk ${desk.id}">
      ${head}
      ${lead ? `<button type="button" class="assignChange" data-action="selectStaff" data-staff="${lead.id}">Inspect</button>` : ''}
      ${lead ? renderSalary(lead) : ''}
    </section>
    <div class="staffRosterToolbar">
      <div class="staffFilterGroup">
        <button type="button" class="staffFilterBtn ${crewFilterMode === 'all' ? 'active' : ''}" data-action="crewFilter" data-crew="all">All (${fullRoster.length})</button>
        <button type="button" class="staffFilterBtn ${crewFilterMode === 'hired' ? 'active' : ''}" data-action="crewFilter" data-crew="hired">Hired (${hiredRoster.length})</button>
      </div>
      <div class="staffPagerGroup">
        <button type="button" class="staffPageBtn" data-action="crewFilter" data-crew="prev" ${currentPage <= 0 ? 'disabled' : ''}>◀</button>
        <span>Page ${currentPage + 1}/${totalPages}</span>
        <button type="button" class="staffPageBtn" data-action="crewFilter" data-crew="next" ${currentPage >= totalPages - 1 ? 'disabled' : ''}>▶</button>
      </div>
    </div>
    <div class="assignGrid">
      ${pageItems.length ? pageItems.map((item) => renderAssignCard(item, managerId)).join('') : '<div class="staffEmpty">No hired crew on this desk yet. Switch to All to hire!</div>'}
    </div>
  `;
}

export function renderStaffScreen(state) {
  ensureCrewEmployment(state);
  const hiredCount = CHARACTERS.filter((character) => characterView(state, character).hired).length;
  const activeDesk = deskOf(staffDesk);
  const allPicked = DESKS.map((desk) => {
    const roster = viewsForDesk(state, desk);
    return roster.find((item) => item.id === selectedStaff) || null;
  }).find(Boolean);
  const view = allPicked || viewsForDesk(state, activeDesk)[0] || null;
  const activeRoster = viewsForDesk(state, activeDesk);
  const managerId = managerIdFor(state, activeDesk, activeRoster);
  const activeCar = (typeof window !== 'undefined' && window.__active365Vehicle) || {
    label: 'Skyline GT-R R32 Group-A',
    pr: 485,
    iso: publicAsset('/assets/vehicles/v2/gtrR32Gunmetal/iso.png')
  };

  return ScreenFrame({
    title: '365 Elite Crew',
    subtitle: `${hiredCount} Hired · Tap a Desk tab or Crew card to train & assign`,
    badge: `${hiredCount} Crew`,
    className: 'staffFrame',
    body: `
      <div class="staffTopBar">
        <div class="mergeActiveCarPill" title="Active 3D Fleet Vehicle">
          <img data-active-365-vehicle-img src="${activeCar.iso}" alt="${activeCar.label}" draggable="false">
          <span data-active-365-vehicle-label>${activeCar.label}</span>
          <b data-active-365-vehicle-pr>⚡ PR ${activeCar.pr || 485}</b>
        </div>
        <div class="staffTopActions">
          <button type="button" class="btn small gold" data-action="screen" data-screen="lines">📦 Supplies</button>
          <button type="button" class="btn small primary" data-action="screen" data-screen="world">🏙️ 3D World</button>
        </div>
      </div>
      <div class="rrSubTabNav staffDeskTabs" role="tablist" aria-label="Crew Desks">
        ${DESKS.map((d) => {
          const dHired = viewsForDesk(state, d).filter((c) => c.hired).length;
          return `<button type="button" class="rrSubTabBtn ${staffDesk === d.id ? 'active' : ''}" data-action="staffTab" data-tab="${d.id}">${d.short} (${dHired})</button>`;
        }).join('')}
      </div>
      ${renderActiveDeskWorkspace(state, activeDesk)}
      ${personOpen ? renderDock(state, view, managerId) : ''}
    `
  });
}
