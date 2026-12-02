import { publicAsset } from './assetUrl.js';
import { WORLD_ASSETS } from './worldAssetMap.js';

const UI_ICON_BASE = 'assets/ui/icons';
const LINE_ICON_BASE = 'assets/Lines/icons';
const ROAD_RUNNER_ICON_BASE = 'assets/road-runner';
const iconPath = (base, file) => publicAsset(`${base}/${file}`);

export const AUTO_WORLD_LOCATIONS = [
  {
    key: 'mainGarage',
    name: '365 Main Garage',
    icon: publicAsset('/assets/Buildings/365-service-2bay.png'),
    fallbackIcon: '\u{1F3E2}',
    type: 'garage',
    x: 46,
    y: 46,
    screen: 'garage',
    lineKey: 'mobileMechanic',
    description: 'Your central shop. Upgrade bays, parts storage, staff, and service capacity.'
  },
  {
    key: 'dealerRow',
    name: 'Dealer Row',
    icon: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
    fallbackIcon: '\u{1F698}',
    type: 'dealer',
    x: 18,
    y: 26,
    screen: 'lines',
    lineKey: 'dealerShowcase',
    description: 'Vehicle showcase area. Builds reputation and future listing activity.'
  },
  {
    key: 'partsHub',
    name: 'Parts Hub',
    icon: publicAsset('/assets/Buildings/365-parts-counter.png'),
    fallbackIcon: '\u{1F4E6}',
    type: 'parts',
    x: 72,
    y: 25,
    screen: 'merge',
    lineKey: 'partsDelivery',
    description: 'Supplier and parts flow. Feeds the merge bay and repair jobs.'
  },
  {
    key: 'privateRepair',
    name: 'Private Repair Shops',
    icon: publicAsset('/assets/Buildings/365-auto-repair.png'),
    fallbackIcon: '\u{1F527}',
    type: 'repair',
    x: 24,
    y: 68,
    screen: 'lines',
    lineKey: 'mobileMechanic',
    description: 'Local private shops. They create repair jobs, toolkits, and service demand.'
  },
  {
    key: 'salvageYard',
    name: 'Auto Salvage Yard',
    icon: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    fallbackIcon: '\u{1F9F2}',
    type: 'salvage',
    x: 78,
    y: 70,
    screen: 'garage',
    lineKey: 'towingJob',
    description: 'Scrap, recovery, dismantling, and tow-truck work live here.'
  },
  {
    key: 'roadsideBreakdown',
    name: 'Roadside Breakdown',
    icon: iconPath(ROAD_RUNNER_ICON_BASE, 'wrecked-car.svg'),
    fallbackIcon: '\u26A0\uFE0F',
    asset: publicAsset('/assets/vehicles/iso-broken-red.svg'),
    type: 'event',
    x: 52,
    y: 78,
    action: 'towEvent',
    lineKey: 'towingJob',
    description: 'A generic car is stuck on the road. Dispatch tow support for coins and scrap.'
  }
];

export const WORLD_TRAFFIC = [
  { key: 'greenCompactA', asset: WORLD_ASSETS.vehicles.compactCar, lane: 'horizontalA', delay: 0, speedClass: 'normal' },
  { key: 'whiteVanA', asset: WORLD_ASSETS.vehicles.deliveryVan, lane: 'horizontalB', delay: -3.1, speedClass: 'slow' },
  { key: 'orangePickupA', asset: WORLD_ASSETS.vehicles.yellowCar, lane: 'verticalA', delay: -1.7, speedClass: 'normal' },
  { key: 'tealDeliveryA', asset: WORLD_ASSETS.vehicles.greenTruck, lane: 'verticalB', delay: -5.4, speedClass: 'slow' },
  { key: 'yellowTowA', asset: WORLD_ASSETS.vehicles.towTruck, lane: 'horizontalC', delay: -6.3, speedClass: 'normal' },
  { key: 'blueCompactB', asset: WORLD_ASSETS.vehicles.blueCar, lane: 'horizontalA', delay: -7.8, speedClass: 'slow' },
  { key: 'yellowSedanB', asset: WORLD_ASSETS.vehicles.yellowCar, lane: 'horizontalC', delay: -2.8, speedClass: 'slow' },
  { key: 'greenCompactC', asset: WORLD_ASSETS.vehicles.compactCar, lane: 'roadLoopA', delay: -4.2, speedClass: 'normal' }
];

export const WORLD_PEOPLE = [
  { key: 'buyer', asset: WORLD_ASSETS.people.residentBlue, x: 20, y: 35, label: 'buyer' },
  { key: 'mechanic', asset: WORLD_ASSETS.people.mechanic, x: 38, y: 56, label: 'mechanic' },
  { key: 'yardWorker', asset: WORLD_ASSETS.people.residentOrange, x: 82, y: 78, label: 'yard' },
  { key: 'driver', asset: WORLD_ASSETS.people.driver, x: 56, y: 82, label: 'driver' },
  { key: 'residentGreen', asset: WORLD_ASSETS.people.residentGreen, x: 68, y: 28, label: 'shopper' },
  { key: 'residentPurple', asset: WORLD_ASSETS.people.residentPurple, x: 14, y: 72, label: 'neighbor' }
];

export const AUTO_SHOP_ROOMS = [
  {
    key: 'frontLot',
    name: '365 Dealership & Lot',
    icon: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
    fallbackIcon: '\u{1F697}',
    asset: publicAsset('/assets/Buildings/365-dealership-3bay.png'),
    buildingKey: null,
    description: 'Customer cars arrive here at the 365 Motor Sales Showroom & Service Lot.',
    lineKey: 'streetRoute'
  },
  {
    key: 'partsCounter',
    name: 'Parts & Tool Counter',
    icon: publicAsset('/assets/Buildings/365-parts-counter.png'),
    fallbackIcon: '\u{1F4E6}',
    asset: publicAsset('/assets/Buildings/365-parts-counter.png'),
    buildingKey: 'partsStorage',
    description: 'OEM & JDM parts depot for bolts, filters, turbos, and merge supplies.',
    lineKey: 'partsDelivery'
  },
  {
    key: 'serviceBay',
    name: '365 2-Bay Service',
    icon: publicAsset('/assets/Buildings/365-service-2bay.png'),
    fallbackIcon: '\u{1F9D1}\u200D\u{1F527}',
    asset: publicAsset('/assets/Buildings/365-service-2bay.png'),
    buildingKey: 'partsStorage',
    description: 'Dual hydraulic lift service bays powering Mobile Mechanic & repair income.',
    lineKey: 'mobileMechanic'
  },
  {
    key: 'towYard',
    name: 'Salvage & Crusher Yard',
    icon: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    fallbackIcon: '\u{1FA9D}',
    asset: publicAsset('/assets/Buildings/365-salvage-crusher.png'),
    buildingKey: 'companionHub',
    description: 'Hydraulic car crusher, salvage recovery, dismantling, and tow-truck dispatch.',
    lineKey: 'towingJob'
  },
  {
    key: 'tuningCorner',
    name: 'A/C & Dyno Tuning Shop',
    icon: publicAsset('/assets/Buildings/365-ac-tuning-shop.png'),
    fallbackIcon: '\u2699\uFE0F',
    asset: publicAsset('/assets/Buildings/365-ac-tuning-shop.png'),
    buildingKey: 'tuningCorner',
    description: 'Performance dyno, A/C service, and JDM aero/ECU tuning bay.',
    lineKey: 'performanceBay'
  },
  {
    key: 'testTrack',
    name: '365 Raceway Complex',
    icon: publicAsset('/assets/Buildings/365-raceway-complex.png'),
    fallbackIcon: '\u{1F3C1}',
    asset: publicAsset('/assets/Buildings/365-raceway-complex.png'),
    buildingKey: 'testTrack',
    description: '365 Motor Sales Raceway with pit lane, grandstands, control tower, and track loop.',
    lineKey: 'raceEvent'
  }
];

export const ASSET_SOURCE_RULES = [
  {
    source: 'Original 365 assets',
    allowed: 'Best choice for brand-critical UI, shop rooms, vehicles, and icons.',
    caution: 'Keep all vehicles generic. Do not use manufacturer marks.'
  },
  {
    source: 'Kenney',
    allowed: 'Useful for CC0 placeholder UI, icons, sounds, and simple game props.',
    caution: 'Still organize downloaded packs under /public/assets/vendor/kenney with a license note.'
  },
  {
    source: 'Game-icons.net',
    allowed: 'Useful for SVG repair, fuel, tool, warning, and racing icons.',
    caution: 'Requires attribution because the icon set uses CC BY licensing.'
  },
  {
    source: 'OpenGameArt',
    allowed: 'Useful for optional sounds and small props.',
    caution: 'Check every individual asset license before using it commercially.'
  }
];
