import { publicAsset } from './assetUrl.js';

const V2_CAR_KEYS = [
  'hatchback',
  'greenCompact',
  'cityTaxi',
  'pickup',
  'rallyLite',
  'serviceVan',
  'desertRunner',
  'offroad',
  'exportVan',
  'race',
  'mountainCourier',
  'superCoupe',
  'f1Monaco',
  'rx7Fd',
  'gtrR34Blue',
  'gtrR32Gunmetal',
  'evoTme',
  'z33Orange',
  'rx7Fc',
  'quattroB2',
  'deltaIntegrale',
  'celicaGt4',
  'focusWrc',
  'mr2Sw20'
];

const V2_PREFIX = ['', 'assets', 'vehicles', 'v2'].join('/');

export const RACER_VEHICLE_MULTIVIEW_ASSETS = Object.fromEntries(
  V2_CAR_KEYS.map((key) => [
    key,
    {
      iso: publicAsset([V2_PREFIX, key, 'iso.png'].join('/')),
      side: publicAsset([V2_PREFIX, key, 'side.png'].join('/')),
      front: publicAsset([V2_PREFIX, key, 'front.png'].join('/')),
      rear: publicAsset([V2_PREFIX, key, 'rear.png'].join('/')),
      top: publicAsset([V2_PREFIX, key, 'top.png'].join('/')),
      wheel: publicAsset([V2_PREFIX, key, 'wheel.png'].join('/')),
      wheelOrtho: publicAsset([V2_PREFIX, key, 'wheel_ortho.png'].join('/'))
    }
  ])
);

export const RACER_VEHICLE_ASSETS = {
  hatchback: publicAsset('/assets/vehicles/v2/hatchback/side.png'),
  greenCompact: publicAsset('/assets/vehicles/v2/greenCompact/side.png'),
  cityTaxi: publicAsset('/assets/vehicles/v2/cityTaxi/side.png'),
  pickup: publicAsset('/assets/vehicles/v2/pickup/side.png'),
  rallyLite: publicAsset('/assets/vehicles/v2/rallyLite/side.png'),
  serviceVan: publicAsset('/assets/vehicles/v2/serviceVan/side.png'),
  desertRunner: publicAsset('/assets/vehicles/v2/desertRunner/side.png'),
  offroad: publicAsset('/assets/vehicles/v2/offroad/side.png'),
  exportVan: publicAsset('/assets/vehicles/v2/exportVan/side.png'),
  race: publicAsset('/assets/vehicles/v2/race/side.png'),
  mountainCourier: publicAsset('/assets/vehicles/v2/mountainCourier/side.png'),
  superCoupe: publicAsset('/assets/vehicles/v2/superCoupe/side.png'),
  f1Monaco: publicAsset('/assets/vehicles/v2/f1Monaco/side.png'),
  rx7Fd: publicAsset('/assets/vehicles/v2/rx7Fd/side.png'),
  gtrR34Blue: publicAsset('/assets/vehicles/v2/gtrR34Blue/side.png'),
  gtrR32Gunmetal: publicAsset('/assets/vehicles/v2/gtrR32Gunmetal/side.png'),
  evoTme: publicAsset('/assets/vehicles/v2/evoTme/side.png'),
  z33Orange: publicAsset('/assets/vehicles/v2/z33Orange/side.png'),
  rx7Fc: publicAsset('/assets/vehicles/v2/rx7Fc/side.png'),
  quattroB2: publicAsset('/assets/vehicles/v2/quattroB2/side.png'),
  deltaIntegrale: publicAsset('/assets/vehicles/v2/deltaIntegrale/side.png'),
  celicaGt4: publicAsset('/assets/vehicles/v2/celicaGt4/side.png'),
  focusWrc: publicAsset('/assets/vehicles/v2/focusWrc/side.png'),
  mr2Sw20: publicAsset('/assets/vehicles/v2/mr2Sw20/side.png'),
  naMuscle: publicAsset('/assets/vehicles/v2/rx7Fd/side.png'),
  jdmCoupe: publicAsset('/assets/vehicles/v2/gtrR34Blue/side.png')
};

export const RACER_VEHICLE_WHEEL_META = {
  celicaGt4: { rearX: 0.2471, frontX: 0.7471, wheelY: 0.7545, radiusH: 0.1485, aspect: 3.152 },
  cityTaxi: { rearX: 0.2317, frontX: 0.7913, wheelY: 0.7515, radiusH: 0.1497, aspect: 3.114 },
  deltaIntegrale: { rearX: 0.2587, frontX: 0.7471, wheelY: 0.7527, radiusH: 0.1495, aspect: 2.826 },
  desertRunner: { rearX: 0.2471, frontX: 0.7471, wheelY: 0.7626, radiusH: 0.1518, aspect: 2.374 },
  evoTme: { rearX: 0.2163, frontX: 0.801, wheelY: 0.7514, radiusH: 0.1517, aspect: 3.006 },
  exportVan: { rearX: 0.25, frontX: 0.8673, wheelY: 0.8192, radiusH: 0.1159, aspect: 2.524 },
  f1Monaco: { rearX: 0.2087, frontX: 0.7875, wheelY: 0.75, radiusH: 0.1516, aspect: 3.25 },
  focusWrc: { rearX: 0.2471, frontX: 0.7471, wheelY: 0.7554, radiusH: 0.1481, aspect: 2.826 },
  greenCompact: { rearX: 0.224, frontX: 0.7779, wheelY: 0.7421, radiusH: 0.1479, aspect: 3.291 },
  gtrR32Gunmetal: { rearX: 0.2202, frontX: 0.7933, wheelY: 0.7542, radiusH: 0.1496, aspect: 2.921 },
  gtrR34Blue: { rearX: 0.2221, frontX: 0.801, wheelY: 0.7528, radiusH: 0.1528, aspect: 2.889 },
  hatchback: { rearX: 0.2471, frontX: 0.7471, wheelY: 0.7529, radiusH: 0.1469, aspect: 3.041 },
  mountainCourier: { rearX: 0.2587, frontX: 0.8692, wheelY: 0.7956, radiusH: 0.1275, aspect: 2.562 },
  mr2Sw20: { rearX: 0.2236, frontX: 0.8135, wheelY: 0.7485, radiusH: 0.1488, aspect: 3.141 },
  offroad: { rearX: 0.2481, frontX: 0.8423, wheelY: 0.7913, radiusH: 0.1311, aspect: 2.524 },
  pickup: { rearX: 0.2452, frontX: 0.8375, wheelY: 0.8216, radiusH: 0.1181, aspect: 2.613 },
  quattroB2: { rearX: 0.2375, frontX: 0.774, wheelY: 0.757, radiusH: 0.1508, aspect: 2.905 },
  race: { rearX: 0.2221, frontX: 0.7913, wheelY: 0.75, radiusH: 0.1511, aspect: 2.857 },
  rallyLite: { rearX: 0.226, frontX: 0.7971, wheelY: 0.7591, radiusH: 0.1503, aspect: 2.694 },
  rx7Fc: { rearX: 0.2279, frontX: 0.7952, wheelY: 0.7485, radiusH: 0.1481, aspect: 3.095 },
  rx7Fd: { rearX: 0.2356, frontX: 0.7913, wheelY: 0.744, radiusH: 0.1506, aspect: 3.133 },
  serviceVan: { rearX: 0.2519, frontX: 0.8413, wheelY: 0.815, radiusH: 0.1256, aspect: 2.6 },
  superCoupe: { rearX: 0.1913, frontX: 0.7856, wheelY: 0.7547, radiusH: 0.1508, aspect: 3.25 },
  z33Orange: { rearX: 0.199, frontX: 0.8337, wheelY: 0.7582, radiusH: 0.1495, aspect: 2.826 },
  naMuscle: { rearX: 0.2356, frontX: 0.7913, wheelY: 0.744, radiusH: 0.1506, aspect: 3.133 },
  jdmCoupe: { rearX: 0.2221, frontX: 0.801, wheelY: 0.7528, radiusH: 0.1528, aspect: 2.889 }
};

export const JDM_RIM_CATALOG = [
  { key: 'te37Gold', label: 'Volk TE37 Gold', ortho: publicAsset('/assets/vehicles/rims-ortho/volk-te37-gold.png'), iso: publicAsset('/assets/vehicles/rims/te37-gold.png') },
  { key: 'bbsLmSilver', label: 'BBS LM Mesh', ortho: publicAsset('/assets/vehicles/rims-ortho/bbs-lm-silver.png'), iso: publicAsset('/assets/vehicles/rims/bbs-rs-silver.png') },
  { key: 'bbsRsGold', label: 'BBS RSII Gold', ortho: publicAsset('/assets/vehicles/rims-ortho/bbs-rs2-gold.png'), iso: publicAsset('/assets/vehicles/rims/ssr-sp1-gold.png') },
  { key: 'nismoLmgt4', label: 'Nismo LM GT4', ortho: publicAsset('/assets/vehicles/rims-ortho/nismo-lmgt4-silver.png'), iso: publicAsset('/assets/vehicles/rims/nismo-lmgt4.png') },
  { key: 'ze40Bronze', label: 'Volk ZE40 Bronze', ortho: publicAsset('/assets/vehicles/rims-ortho/volk-ze40-bronze.png'), iso: publicAsset('/assets/vehicles/rims/ce28n-bronze.png') },
  { key: 'meisterS1', label: 'Work Meister S1', ortho: publicAsset('/assets/vehicles/rims-ortho/work-meister-s1.png'), iso: publicAsset('/assets/vehicles/rims/meister-s1.png') },
  { key: 'enkeiRpf1', label: 'Enkei RPF1 Track', ortho: publicAsset('/assets/vehicles/rims-ortho/enkei-rpf1-grey.png'), iso: publicAsset('/assets/vehicles/rims/enkei-rpf1.png') },
  { key: 'advanGtBlack', label: 'Advan GT Black', ortho: publicAsset('/assets/vehicles/rims-ortho/advan-gt-black.png'), iso: publicAsset('/assets/vehicles/rims/advan-gt-black.png') },
  { key: 'gramlights57', label: 'Gram Lights 57CR', ortho: publicAsset('/assets/vehicles/rims-ortho/gramlights-57cr-bronze.png'), iso: publicAsset('/assets/vehicles/rims/gramlights-57.png') },
  { key: 'workKiwami', label: 'Work CR Kiwami', ortho: publicAsset('/assets/vehicles/rims-ortho/work-kiwami-bronze.png'), iso: publicAsset('/assets/vehicles/rims/work-kiwami.png') },
  { key: 'ssrSp1Gold', label: 'SSR Professor SP1', ortho: publicAsset('/assets/vehicles/rims-ortho/ssr-sp1-gold.png'), iso: publicAsset('/assets/vehicles/rims/oz-rally-white.png') }
];

export const INDUSTRY_FLEET_ASSETS = {
  jeepneyRed: publicAsset('/assets/vehicles/industry/jeepney-red.png'),
  jeepneyYellow: publicAsset('/assets/vehicles/industry/jeepney-yellow.png'),
  tricycle: publicAsset('/assets/vehicles/industry/tricycle.png'),
  deliveryMoto: publicAsset('/assets/vehicles/industry/delivery-moto.png'),
  multicab: publicAsset('/assets/vehicles/industry/multicab.png'),
  boxTruck: publicAsset('/assets/vehicles/industry/box-truck.png'),
  uvExpressVan: publicAsset('/assets/vehicles/industry/uv-express-van.png'),
  puvMinibus: publicAsset('/assets/vehicles/industry/puv-minibus.png'),
  pickupBlue: publicAsset('/assets/vehicles/industry/pickup-blue.png'),
  cityTaxi: publicAsset('/assets/vehicles/industry/city-taxi.png'),
  flatbedTruck: publicAsset('/assets/vehicles/industry/flatbed-truck.png'),
  towWrecker: publicAsset('/assets/vehicles/industry/tow-wrecker.png'),
  fuelTanker: publicAsset('/assets/vehicles/industry/fuel-tanker.png'),
  carHauler: publicAsset('/assets/vehicles/industry/car-hauler.png'),
  garbageTruck: publicAsset('/assets/vehicles/industry/garbage-truck.png'),
  ambulance: publicAsset('/assets/vehicles/industry/ambulance.png'),
  policeSuv: publicAsset('/assets/vehicles/industry/police-suv.png'),
  fireTruck: publicAsset('/assets/vehicles/industry/fire-truck.png')
};
