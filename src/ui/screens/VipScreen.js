import { ScreenFrame } from '../components/ScreenFrame.js';
import { publicAsset } from '../../data/assetUrl.js';
import { VIP_OFFERS } from '../../systems/vipSystem.js';

function grantLine(grant) {
  return Object.entries(grant).map(([key, amount]) => `+${amount} ${key}`).join(' · ');
}

export function renderVipScreen(state) {
  const rank = state.vipLevel || 0;
  const activeCar = (typeof window !== 'undefined' && window.__active365Vehicle) || {
    label: 'Skyline GT-R R32 Group-A',
    pr: 485,
    iso: publicAsset('/assets/vehicles/v2/gtrR32Gunmetal/iso.png')
  };
  const cards = VIP_OFFERS.map((offer) => {
    const owned = rank >= offer.level;
    return `<article class="vipCard vip${offer.level}">
      <div class="toolbox" aria-hidden="true"><b>${offer.level}</b></div>
      <h3>${offer.name}</h3>
      <small>VIP ${offer.level}</small>
      <p>${offer.bonus}</p>
      <em>${offer.box}<br>${grantLine(offer.grant)}</em>
      <button type="button" class="vipBuy" data-action="buyVip" data-level="${offer.level}" ${owned ? 'disabled' : ''}>${owned ? 'Owned' : offer.price}</button>
    </article>`;
  }).join('');
  return ScreenFrame({
    title: 'VIP Shop',
    subtitle: `Current rank VIP ${rank}. Unlock mechanic toolboxes & permanent Empire multipliers.`,
    badge: `VIP ${rank}`,
    className: 'vipFrame',
    body: `
      <div class="vipTopRow">
        <button type="button" class="vipBack" data-action="closeVip">◀ Back</button>
        <div class="mergeActiveCarPill" title="Active Fleet Vehicle">
          <img data-active-365-vehicle-img src="${activeCar.iso}" alt="${activeCar.label}" draggable="false">
          <span data-active-365-vehicle-label>${activeCar.label}</span>
          <b data-active-365-vehicle-pr>⚡ PR ${activeCar.pr || 485}</b>
        </div>
      </div>
      <div class="vipRibbon">365 Executive Mechanic Toolboxes</div>
      <div class="vipGrid">${cards}</div>
    `
  });
}
