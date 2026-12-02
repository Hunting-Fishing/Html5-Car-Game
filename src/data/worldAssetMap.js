import { publicAsset } from './assetUrl.js';

export const WORLD_ASSET_BASE = publicAsset('assets/World');

export const WORLD_ASSETS = {
  terrain: {
    grassTile: `${WORLD_ASSET_BASE}/terrain/grass-tile.svg`,
    roadHorizontal: `${WORLD_ASSET_BASE}/terrain/road-horizontal.svg`,
    roadVertical: `${WORLD_ASSET_BASE}/terrain/road-vertical.svg`,
    roadIntersection: `${WORLD_ASSET_BASE}/terrain/road-intersection.svg`,
    sidewalk: `${WORLD_ASSET_BASE}/terrain/sidewalk.svg`,
    crosswalk: `${WORLD_ASSET_BASE}/terrain/crosswalk.svg`,
    buildPad: `${WORLD_ASSET_BASE}/terrain/build-pad.svg`
  },
  buildings: {
    streetKiosk: publicAsset('/assets/Buildings/365-ac-tuning-shop.png'),
    tireRepair: publicAsset('/assets/Buildings/365-tire-repair.png'),
    privateShop: publicAsset('/assets/Buildings/365-auto-repair.png'),
    partsWarehouse: publicAsset('/assets/Buildings/365-parts-warehouse.png'),
    dealerShowroom: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
    salvageBlock: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    garage: publicAsset('/assets/Buildings/365-service-2bay.png'),
    testTrack: publicAsset('/assets/Buildings/365-raceway-complex.png'),
    partsHub: publicAsset('/assets/Buildings/365-parts-counter.png'),
    towDispatch: publicAsset('/assets/Buildings/365-tow-dispatch.png')
  },
  people: {
    residentBlue: `${WORLD_ASSET_BASE}/people/resident-blue.svg`,
    residentGreen: `${WORLD_ASSET_BASE}/people/resident-green.svg`,
    residentOrange: `${WORLD_ASSET_BASE}/people/resident-orange.svg`,
    residentPurple: `${WORLD_ASSET_BASE}/people/resident-purple.svg`,
    mechanic: `${WORLD_ASSET_BASE}/people/mechanic.svg`,
    driver: `${WORLD_ASSET_BASE}/people/driver.svg`,
    courier: `${WORLD_ASSET_BASE}/people/courier.svg`,
    towOperator: `${WORLD_ASSET_BASE}/people/tow-operator.svg`,
    salesRep: `${WORLD_ASSET_BASE}/people/sales-rep.svg`,
    tuner: `${WORLD_ASSET_BASE}/people/tuner.svg`,
    racer: `${WORLD_ASSET_BASE}/people/racer.svg`,
    customer: `${WORLD_ASSET_BASE}/people/customer.svg`
  },
  vehicles: {
    compactCar: publicAsset('/assets/vehicles/v2/hatchback/iso.png'),
    blueCar: publicAsset('/assets/vehicles/v2/gtrR34Blue/iso.png'),
    yellowCar: publicAsset('/assets/vehicles/v2/f1Monaco/iso.png'),
    rallyCar: publicAsset('/assets/vehicles/v2/rallyLite/iso.png'),
    jdmGtCoupe: publicAsset('/assets/vehicles/v2/greenCompact/iso.png'),
    greenTruck: publicAsset('/assets/vehicles/v2/offroad/iso.png'),
    naMuscle: publicAsset('/assets/vehicles/v2/rx7Fd/iso.png'),
    bajaSuv: publicAsset('/assets/vehicles/v2/desertRunner/iso.png'),
    towTruck: publicAsset('/assets/vehicles/industry/tow-wrecker.png'),
    deliveryVan: publicAsset('/assets/vehicles/industry/uv-express-van.png'),
    superCar: publicAsset('/assets/vehicles/v2/superCoupe/iso.png'),
    jeepneyRed: publicAsset('/assets/vehicles/industry/jeepney-red.png'),
    jeepneyYellow: publicAsset('/assets/vehicles/industry/jeepney-yellow.png'),
    tricycle: publicAsset('/assets/vehicles/industry/tricycle.png'),
    multicab: publicAsset('/assets/vehicles/industry/multicab.png'),
    boxTruck: publicAsset('/assets/vehicles/industry/box-truck.png'),
    puvMinibus: publicAsset('/assets/vehicles/industry/puv-minibus.png'),
    cityTaxi: publicAsset('/assets/vehicles/industry/city-taxi.png'),
    carHauler: publicAsset('/assets/vehicles/industry/car-hauler.png'),
    fuelTanker: publicAsset('/assets/vehicles/industry/fuel-tanker.png'),
    policeSuv: publicAsset('/assets/vehicles/industry/police-suv.png'),
    wheelSport: publicAsset('/assets/vehicles/rims/nismo-lmgt4.png'),
    wheelGold: publicAsset('/assets/vehicles/rims/te37-gold.png'),
    wheelTruck: publicAsset('/assets/vehicles/v2/pickup/wheel.png')
  },
  ui: {
    panelFrame: `${WORLD_ASSET_BASE}/ui/panel-frame.svg`,
    buildButton: `${WORLD_ASSET_BASE}/ui/build-button.svg`,
    upgradeButton: `${WORLD_ASSET_BASE}/ui/upgrade-button.svg`,
    restockButton: `${WORLD_ASSET_BASE}/ui/restock-button.svg`,
    moveButton: `${WORLD_ASSET_BASE}/ui/move-button.svg`,
    happyBadge: `${WORLD_ASSET_BASE}/ui/happy-badge.svg`,
    wantBubble: `${WORLD_ASSET_BASE}/ui/want-bubble.svg`,
    placementGood: `${WORLD_ASSET_BASE}/ui/placement-good.svg`,
    placementBlocked: `${WORLD_ASSET_BASE}/ui/placement-blocked.svg`,
    collectReady: `${WORLD_ASSET_BASE}/ui/collect-ready.svg`,
    collectTimer: `${WORLD_ASSET_BASE}/ui/collect-timer.svg`,
    upgradeReady: `${WORLD_ASSET_BASE}/ui/upgrade-ready.svg`,
    requirementBadge: `${WORLD_ASSET_BASE}/ui/requirement-badge.svg`,
    bonusBadge: `${WORLD_ASSET_BASE}/ui/bonus-badge.svg`,
    levelBadge: `${WORLD_ASSET_BASE}/ui/level-badge.svg`
  },
  props: {
    tree: `${WORLD_ASSET_BASE}/props/tree.svg`,
    streetlight: `${WORLD_ASSET_BASE}/props/streetlight.svg`,
    parkingSign: `${WORLD_ASSET_BASE}/props/parking-sign.svg`,
    roadCone: `${WORLD_ASSET_BASE}/props/road-cone.svg`,
    potholeCrater: `${WORLD_ASSET_BASE}/props/pothole-crater.svg`,
    brokenCar: `${WORLD_ASSET_BASE}/props/broken-car.svg`
  }
};

const PERSON_ANIMATION_SLUGS = {
  residentBlue: 'resident-blue',
  residentGreen: 'resident-green',
  residentOrange: 'resident-orange',
  residentPurple: 'resident-purple',
  mechanic: 'mechanic',
  driver: 'driver',
  courier: 'courier',
  towOperator: 'tow-operator',
  salesRep: 'sales-rep',
  tuner: 'tuner',
  racer: 'racer',
  customer: 'customer'
};

export const WORLD_PERSON_ANIMATION_FRAMES = Object.fromEntries(
  Object.entries(PERSON_ANIMATION_SLUGS).map(([key, slug]) => [
    key,
    Array.from({ length: 6 }, (_, index) => `${WORLD_ASSET_BASE}/people/animated/${slug}/walk-0${index + 1}.svg`)
  ])
);

export const WORLD_BUILDING_LEVEL_ASSETS = {
  streetKiosk: {
    level1: publicAsset('/assets/Buildings/365-car-wash.png'),
    level2: publicAsset('/assets/Buildings/365-fuel-station.png'),
    level3: publicAsset('/assets/Buildings/365-ac-tuning-shop.png')
  },
  tireRepair: {
    level1: publicAsset('/assets/Buildings/365-tire-repair.png'),
    level2: publicAsset('/assets/Buildings/365-tire-repair.png'),
    level3: publicAsset('/assets/Buildings/365-tire-repair.png')
  },
  privateShop: {
    level1: publicAsset('/assets/Buildings/365-lift-garage.png'),
    level2: publicAsset('/assets/Buildings/365-auto-repair.png'),
    level3: publicAsset('/assets/Buildings/365-custom-garage.png')
  },
  partsWarehouse: {
    level1: publicAsset('/assets/Buildings/365-parts-hub.png'),
    level2: publicAsset('/assets/Buildings/365-parts-counter.png'),
    level3: publicAsset('/assets/Buildings/365-parts-warehouse.png')
  },
  dealerShowroom: {
    level1: publicAsset('/assets/Buildings/365-showroom-garage.png'),
    level2: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
    level3: publicAsset('/assets/Buildings/365-dealership-3bay.png')
  },
  salvageBlock: {
    level1: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    level2: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    level3: publicAsset('/assets/Buildings/365-salvage-crusher.png')
  },
  towDispatch: {
    level1: publicAsset('/assets/Buildings/365-tow-dispatch.png'),
    level2: publicAsset('/assets/Buildings/365-tow-dispatch.png'),
    level3: publicAsset('/assets/Buildings/365-tow-dispatch.png')
  },
  testTrack: {
    level1: publicAsset('/assets/Buildings/365-raceway-complex.png'),
    level2: publicAsset('/assets/Buildings/365-raceway-complex.png'),
    level3: publicAsset('/assets/Buildings/365-raceway-complex.png')
  },
  garage: {
    level1: publicAsset('/assets/Buildings/365-brick-workshop.png'),
    level2: publicAsset('/assets/Buildings/365-service-2bay.png'),
    level3: publicAsset('/assets/Buildings/365-dealership-3bay.png')
  },
  partsHub: {
    level1: publicAsset('/assets/Buildings/365-parts-hub.png'),
    level2: publicAsset('/assets/Buildings/365-parts-counter.png'),
    level3: publicAsset('/assets/Buildings/365-parts-warehouse.png')
  }
};

export const WORLD_FIXED_BUILDING_KEYS = {
  'Dealer Row': 'dealerShowroom',
  'Dealer Showcase': 'dealerShowroom',
  'Sales Lot': 'dealerShowroom',
  '365 Garage': 'garage',
  'Parts Hub': 'partsHub',
  'Parts Delivery': 'streetKiosk',
  'Repair Shops': 'privateShop',
  'Mobile Mechanic': 'privateShop',
  'Salvage Yard': 'salvageBlock',
  'Towing Yard': 'salvageBlock',
  'Tow Dispatch': 'towDispatch',
  Showcase: 'dealerShowroom',
  'Test Track': 'testTrack',
  'Fuel Run': 'testTrack',
  'Fuel Stop': 'tireRepair',
  Breakdown: 'tireRepair',
  'Breakdown Center': 'tireRepair'
};

export const WORLD_FIXED_BUILDING_ASSETS = {
  'Dealer Row': WORLD_ASSETS.buildings.dealerShowroom,
  'Dealer Showcase': WORLD_ASSETS.buildings.dealerShowroom,
  'Sales Lot': WORLD_ASSETS.buildings.dealerShowroom,
  '365 Garage': WORLD_ASSETS.buildings.garage,
  'Parts Hub': WORLD_ASSETS.buildings.partsHub,
  'Parts Delivery': WORLD_ASSETS.buildings.streetKiosk,
  'Repair Shops': WORLD_ASSETS.buildings.privateShop,
  'Mobile Mechanic': WORLD_ASSETS.buildings.privateShop,
  'Salvage Yard': WORLD_ASSETS.buildings.salvageBlock,
  'Towing Yard': WORLD_ASSETS.buildings.salvageBlock,
  'Tow Dispatch': WORLD_ASSETS.buildings.towDispatch,
  Showcase: WORLD_ASSETS.buildings.dealerShowroom,
  'Test Track': WORLD_ASSETS.buildings.testTrack,
  'Fuel Run': WORLD_ASSETS.buildings.testTrack,
  'Fuel Stop': WORLD_ASSETS.buildings.tireRepair,
  Breakdown: WORLD_ASSETS.buildings.tireRepair,
  'Breakdown Center': WORLD_ASSETS.buildings.tireRepair
};

export const WORLD_ASSET_LIST = [
  ...Object.entries(WORLD_ASSETS).flatMap(([category, entries]) =>
    Object.entries(entries).map(([key, src]) => ({ category, key, src }))
  ),
  ...Object.entries(WORLD_PERSON_ANIMATION_FRAMES).flatMap(([personKey, frames]) =>
    frames.map((src, index) => ({ category: 'peopleWalk', key: `${personKey}:walk-${index + 1}`, src }))
  ),
  ...Object.entries(WORLD_BUILDING_LEVEL_ASSETS).flatMap(([buildingKey, entries]) =>
    Object.entries(entries).map(([levelKey, src]) => ({ category: 'buildingLevels', key: `${buildingKey}:${levelKey}`, src }))
  )
];

export function buildingLevelTier(level = 1) {
  const value = Math.max(1, Number(level) || 1);
  if (value >= 7) return 'level3';
  if (value >= 4) return 'level2';
  return 'level1';
}

export function buildingAssetForKey(key, label = '', level = 1) {
  const assetKey = WORLD_FIXED_BUILDING_KEYS[label] || key;
  const tier = buildingLevelTier(level);
  return WORLD_BUILDING_LEVEL_ASSETS[assetKey]?.[tier] || WORLD_FIXED_BUILDING_ASSETS[label] || WORLD_ASSETS.buildings[key] || '';
}

export function personAssetForKey(key) {
  return WORLD_ASSETS.people[key] || WORLD_ASSETS.people.residentBlue;
}

export function personAnimationFramesForKey(key) {
  return WORLD_PERSON_ANIMATION_FRAMES[key] || WORLD_PERSON_ANIMATION_FRAMES.residentBlue || [personAssetForKey(key)];
}

export function vehicleAssetForKey(key) {
  return WORLD_ASSETS.vehicles[key] || WORLD_ASSETS.vehicles.compactCar;
}
