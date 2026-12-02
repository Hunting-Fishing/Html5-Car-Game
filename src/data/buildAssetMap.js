import { publicAsset } from './assetUrl.js';
export const BUILD_ASSET_BASE = publicAsset('/assets/Build');

// Build/Garage replacement art belongs under public/assets/Buildings & public/assets/Build.
// Room art is for shop-floor visuals; system art is for upgrade cards.
export const BUILD_ROOM_ASSETS = {
  frontLot: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
  partsCounter: publicAsset('/assets/Buildings/365-parts-counter.png'),
  serviceBay: publicAsset('/assets/Buildings/365-service-2bay.png'),
  towYard: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
  tuningCorner: publicAsset('/assets/Buildings/365-ac-tuning-shop.png'),
  testTrack: publicAsset('/assets/Buildings/365-raceway-complex.png')
};

export const BUILD_SYSTEM_ASSETS = {
  partsStorage: publicAsset('/assets/Buildings/365-parts-warehouse.png'),
  tuningCorner: publicAsset('/assets/Buildings/365-custom-garage.png'),
  testTrack: publicAsset('/assets/Buildings/365-raceway-complex.png'),
  companionHub: publicAsset('/assets/Buildings/365-tow-dispatch.png')
};

export const BUILD_GUI_ASSETS = {
  panelFrame: `${BUILD_ASSET_BASE}/ui/panel-frame.svg`,
  roomCard: `${BUILD_ASSET_BASE}/ui/room-card.svg`,
  buildButton: `${BUILD_ASSET_BASE}/ui/build-button.svg`,
  upgradeButton: `${BUILD_ASSET_BASE}/ui/upgrade-button.svg`,
  worldButton: `${BUILD_ASSET_BASE}/ui/world-button.svg`,
  linesButton: `${BUILD_ASSET_BASE}/ui/lines-button.svg`,
  lockedBadge: `${BUILD_ASSET_BASE}/ui/locked-badge.svg`,
  levelBadge: `${BUILD_ASSET_BASE}/ui/level-badge.svg`,
  syncBadge: `${BUILD_ASSET_BASE}/ui/sync-badge.svg`,
  progressTrack: `${BUILD_ASSET_BASE}/ui/progress-track.svg`,
  progressFill: `${BUILD_ASSET_BASE}/ui/progress-fill.svg`
};

export const BUILD_ICON_ASSETS = {
  buildMode: `${BUILD_ASSET_BASE}/icons/build-mode.svg`,
  worldSync: `${BUILD_ASSET_BASE}/icons/world-sync.svg`,
  lineSync: `${BUILD_ASSET_BASE}/icons/line-sync.svg`,
  restock: `${BUILD_ASSET_BASE}/icons/restock.svg`,
  routeLink: `${BUILD_ASSET_BASE}/icons/route-link.svg`
};

export const BUILD_ASSET_LIST = [
  ...Object.entries(BUILD_ROOM_ASSETS).map(([key, src]) => ({ category: 'rooms', key, src })),
  ...Object.entries(BUILD_SYSTEM_ASSETS).map(([key, src]) => ({ category: 'systems', key, src })),
  ...Object.entries(BUILD_GUI_ASSETS).map(([key, src]) => ({ category: 'ui', key, src })),
  ...Object.entries(BUILD_ICON_ASSETS).map(([key, src]) => ({ category: 'icons', key, src }))
];

export function buildRoomAssetForKey(key) {
  return BUILD_ROOM_ASSETS[key] || '';
}

export function buildSystemAssetForKey(key) {
  return BUILD_SYSTEM_ASSETS[key] || BUILD_ROOM_ASSETS[key] || '';
}
