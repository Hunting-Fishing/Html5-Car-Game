import { publicAsset } from '../data/assetUrl.js';
import { PH_LAND } from '../data/phLand.js';
import { setEngineSound, stopEngineSound, setTireScreech, stopTireScreech } from './sfx.js';
import {
  mountLobby3dGarage,
  stopLobby3dGarage,
  drawAreaTrackMapCanvas,
  ensure3dCircuitRaceMounted,
  render3dCircuitFrame,
  SHOWROOM_LIVERIES,
  SHOWROOM_CAM_PRESETS,
  getTrueVehicleSpec
} from './roadRunner3dTrack.js';
import {
  DAMAGE_SPEED_KMH,
  calculateHazardEffect,
  computeVehicleTelemetry,
  gearPull
} from '../game/roadRunner/physics.js';
import {
  GHOST_SAMPLE_INTERVAL_MS,
  GHOST_STORAGE_KEY,
  GHOST_SOURCES,
  createGhostFromLegacyTrail,
  createLocalBestGhost,
  getLocalBestGhost,
  loadGhostStore,
  sampleGhostAt,
  saveGhostStore,
  upsertLocalBestGhost
} from '../game/roadRunner/ghostModel.js';
import {
  RACER_VEHICLE_ASSETS,
  RACER_VEHICLE_MULTIVIEW_ASSETS,
  RACER_VEHICLE_WHEEL_META,
  JDM_RIM_CATALOG
} from '../data/racerVehicleAssetMap.js';
import { COUNTRIES, COUNTRY_CONTINENTS } from '../data/countries.js';

const SAVE_KEY = '365_canvas_road_runner_v4';
const COMPANION_SAVE_KEY = 'autoMergeGarageV10LocalOnly';

const ROUTES = {
  track: { label: '365 Test Track', profile: 'track', length: 9800, meters: 3200, reward: 1.05, difficulty: 0.70, skyA: '#7ddcff', skyB: '#d9fbff', grass: '#58b957', road: '#2d3748', seed: 4, unlock: 0, bgAsset: 'routeTrack' },
  barangay: { label: 'Barangay Route', profile: 'barangay', length: 10800, meters: 3500, reward: 1.0, difficulty: 0.95, skyA: '#8bdcff', skyB: '#e1fbff', grass: '#5fbf57', road: '#3a4555', seed: 1, unlock: 600, bgAsset: 'routeBarangay' },
  farm: { label: 'Farm Supply Run', profile: 'farm', length: 11800, meters: 3900, reward: 1.15, difficulty: 1.08, skyA: '#9ee8ff', skyB: '#e7fcff', grass: '#66bd45', road: '#554537', seed: 3, unlock: 1200, bgAsset: 'routeFarm' },
  mountain: { label: 'Mountain Parts Run', profile: 'mountain', length: 13800, meters: 4600, reward: 1.25, difficulty: 1.35, skyA: '#86d4ff', skyB: '#e0f7ff', grass: '#4f9e52', road: '#39414d', seed: 2, unlock: 1900, bgAsset: 'routeMountain' },
  port: { label: 'Port Export Route', profile: 'port', length: 15000, meters: 5000, reward: 1.35, difficulty: 1.45, skyA: '#93dfff', skyB: '#e4fbff', grass: '#49a985', road: '#36414d', seed: 5, unlock: 2700, bgAsset: 'routePort' }
};

const GARAGE_UNLOCK_LEVEL = 3;
const MAP_ART = publicAsset('/assets/race/maps/manila-map.png');
const MAP_CAR = publicAsset('/assets/race/cars/starter_compact.png');
const STAGE_WORLDS = [
  { id: '1', name: 'Caloocan', landmark: 'Monumento', routeKey: 'track', profile: 'track', theme: 'manila', seed: 4, skyA: '#8fd4ff', skyB: '#e7fbff', grass: '#5fbf57', road: '#3a4555', difficulty: 0.7, spot: { x: 58, y: 12 } },
  { id: '2', name: 'Valenzuela', landmark: 'Polo', routeKey: 'barangay', profile: 'barangay', theme: 'manila', seed: 11, skyA: '#b7e6ff', skyB: '#fff6d8', grass: '#7fbf4a', road: '#4a4038', difficulty: 0.76, spot: { x: 32, y: 23 } },
  { id: '3', name: 'Malabon', landmark: 'Concepcion', routeKey: 'barangay', profile: 'barangay', theme: 'bangkok', seed: 13, skyA: '#ffe7a8', skyB: '#fff6d8', grass: '#c4a24a', road: '#6a543c', difficulty: 0.82, spot: { x: 28, y: 33 } },
  { id: '4', name: 'Navotas', landmark: 'Fish Port', routeKey: 'port', profile: 'port', theme: 'manila', seed: 15, skyA: '#7fd4ff', skyB: '#e5fbff', grass: '#49a985', road: '#36414d', difficulty: 0.88, spot: { x: 15, y: 32 } },
  { id: '5', name: 'Quezon City', landmark: 'Quezon Memorial', routeKey: 'track', profile: 'track', theme: 'milan', seed: 7, skyA: '#9fd0ff', skyB: '#f3fbff', grass: '#67a85a', road: '#3c4654', difficulty: 0.94, spot: { x: 56, y: 34 } },
  { id: '6', name: 'Marikina', landmark: 'Riverbanks', routeKey: 'barangay', profile: 'barangay', theme: 'lyon', seed: 19, skyA: '#b9e7ff', skyB: '#eef8ff', grass: '#6eae48', road: '#5c4a38', difficulty: 1.0, spot: { x: 82, y: 40 } },
  { id: '7', name: 'Manila', landmark: 'Intramuros', routeKey: 'port', profile: 'port', theme: 'manila', seed: 17, skyA: '#7fd4ff', skyB: '#e5fbff', grass: '#49a985', road: '#36414d', difficulty: 1.06, spot: { x: 28, y: 48 } },
  { id: '8', name: 'San Juan', landmark: 'Greenhills', routeKey: 'track', profile: 'track', theme: 'singapore', seed: 21, skyA: '#d7e6f5', skyB: '#f4fbff', grass: '#218a62', road: '#2f6f9f', difficulty: 1.12, spot: { x: 54, y: 49 } },
  { id: '9', name: 'Mandaluyong', landmark: 'Shaw', routeKey: 'track', profile: 'track', theme: 'milan', seed: 18, skyA: '#9fd0ff', skyB: '#f3fbff', grass: '#67a85a', road: '#3c4654', difficulty: 1.18, spot: { x: 50, y: 56 } },
  { id: '10', name: 'Pasig', landmark: 'Ortigas', routeKey: 'barangay', profile: 'barangay', theme: 'singapore', seed: 29, skyA: '#cfe8ff', skyB: '#f7fbff', grass: '#3d9a78', road: '#3d4652', difficulty: 1.24, spot: { x: 70, y: 58 } },
  { id: '11', name: 'Makati', landmark: 'Ayala', routeKey: 'track', profile: 'track', theme: 'singapore', seed: 23, skyA: '#d7e6f5', skyB: '#f4fbff', grass: '#218a62', road: '#2f6f9f', difficulty: 1.3, spot: { x: 46, y: 63 } },
  { id: '12', name: 'Pasay', landmark: 'Mall of Asia', routeKey: 'port', profile: 'port', theme: 'manila', seed: 31, skyA: '#7fd4ff', skyB: '#e4fbff', grass: '#49a985', road: '#36414d', difficulty: 1.36, spot: { x: 34, y: 67 } },
  { id: '13', name: 'Pateros', landmark: 'Poblacion', routeKey: 'barangay', profile: 'barangay', theme: 'bangkok', seed: 33, skyA: '#ffe7a8', skyB: '#fff6d8', grass: '#c4a24a', road: '#6a543c', difficulty: 1.4, spot: { x: 64, y: 66 } },
  { id: '14', name: 'Taguig', landmark: 'BGC', routeKey: 'port', profile: 'port', theme: 'singapore', seed: 37, skyA: '#cfe8ff', skyB: '#f7fbff', grass: '#3d9a78', road: '#3d4652', difficulty: 1.46, spot: { x: 60, y: 74 } },
  { id: '15', name: 'Parañaque', landmark: 'Aseana', routeKey: 'port', profile: 'port', theme: 'dubai', seed: 39, skyA: '#ffe1a8', skyB: '#fff6df', grass: '#d2b56a', road: '#5c5348', difficulty: 1.52, spot: { x: 42, y: 80 } },
  { id: '16', name: 'Las Piñas', landmark: 'Bamboo Organ', routeKey: 'barangay', profile: 'barangay', theme: 'lyon', seed: 41, skyA: '#c6ecff', skyB: '#eef8e8', grass: '#6eae48', road: '#5c4a38', difficulty: 1.58, spot: { x: 32, y: 88 } },
  { id: '17', name: 'Muntinlupa', landmark: 'Alabang', routeKey: 'barangay', profile: 'barangay', theme: 'lyon', seed: 43, skyA: '#c6ecff', skyB: '#eef8e8', grass: '#6eae48', road: '#5c4a38', difficulty: 1.64, spot: { x: 48, y: 93 } }
];
const GARAGE_SPOT = { x: 16, y: 44 };
const METRO_PLACES = [
  { id: '1', lon: 120.97, lat: 14.65 },
  { id: '2', lon: 120.98, lat: 14.70 },
  { id: '3', lon: 120.96, lat: 14.66 },
  { id: '4', lon: 120.94, lat: 14.67 },
  { id: '5', lon: 121.04, lat: 14.68 },
  { id: '6', lon: 121.10, lat: 14.65 },
  { id: '7', lon: 120.98, lat: 14.59 },
  { id: '8', lon: 121.03, lat: 14.60 },
  { id: '9', lon: 121.03, lat: 14.58 },
  { id: '10', lon: 121.08, lat: 14.58 },
  { id: '11', lon: 121.02, lat: 14.55 },
  { id: '12', lon: 121.00, lat: 14.54 },
  { id: '13', lon: 121.07, lat: 14.54 },
  { id: '14', lon: 121.05, lat: 14.52 },
  { id: '15', lon: 121.02, lat: 14.48 },
  { id: '16', lon: 120.98, lat: 14.45 },
  { id: '17', lon: 121.04, lat: 14.38 }
];
const MANILA_FACE = {
  '1': { level: 'Easy', car: 'Starter Hatchback' },
  '2': { level: 'Easy', car: 'Starter Hatchback' },
  '3': { level: 'Easy', car: 'Utility vehicle' },
  '4': { level: 'Easy', car: 'Utility vehicle' },
  '5': { level: 'Easy', car: 'Starter Hatchback' },
  '6': { level: 'Medium', car: 'Off-road vehicle', need: { class: 'offroad' } },
  '7': { level: 'Easy', car: 'Starter Hatchback' },
  '8': { level: 'Medium', car: 'City Taxi', need: { vehicle: 'cityTaxi' } },
  '9': { level: 'Medium', car: 'Starter Hatchback' },
  '10': { level: 'Medium', car: 'Race car', need: { class: 'race' } },
  '11': { level: 'Hard', car: 'Race car', need: { class: 'race' } },
  '12': { level: 'Medium', car: 'Utility vehicle', need: { class: 'utility' } },
  '13': { level: 'Easy', car: 'Starter Hatchback' },
  '14': { level: 'Hard', car: 'Race car', need: { class: 'race' } },
  '15': { level: 'Medium', car: 'Utility vehicle', need: { class: 'utility' } },
  '16': { level: 'Medium', car: 'Starter Hatchback' },
  '17': { level: 'Hard', car: 'Endurance vehicle', need: { class: 'endurance' } }
};
const PH_MAP = publicAsset('/assets/race/maps/philippines-gis.png?v=2');
const PH_CITIES = [
  { id: 'manila', name: 'Manila', province: 'Metro Manila', spot: { x: 42.64, y: 39.46 }, local: true, difficulty: 'Easy' },
  { id: 'batangas', name: 'Batangas', province: 'Batangas', spot: { x: 43.35, y: 44.46 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Taal Volcano', 'Basilica', 'Batangas Port'] },
  { id: 'baguio', name: 'Baguio', province: 'Benguet', spot: { x: 38.90, y: 28.76 }, difficulty: 'Medium', after: 'manila', need: { class: 'offroad' }, missions: ['Session Road', 'Burnham Park', 'Mines View'] },
  { id: 'laoag', name: 'Laoag', province: 'Ilocos Norte', spot: { x: 38.88, y: 18.11 }, difficulty: 'Medium', after: 'baguio', need: { class: 'utility' }, missions: ['Sinking Bell Tower', 'Museo Ilocos Norte', 'Paoay Church'] },
  { id: 'tuguegarao', name: 'Tuguegarao', province: 'Cagayan', spot: { x: 49.78, y: 21.58 }, difficulty: 'Medium', after: 'baguio', need: { class: 'utility' }, missions: ['Callao Cave', 'Buntun Bridge', 'St. Peter Cathedral'] },
  { id: 'legazpi', name: 'Legazpi', province: 'Albay', spot: { x: 69.17, y: 48.12 }, difficulty: 'Medium', after: 'batangas', need: { class: 'offroad' }, missions: ['Mayon', 'Cagsawa', 'Embarcadero'] },
  { id: 'cebu', name: 'Cebu', province: 'Cebu', spot: { x: 70.53, y: 64.87 }, difficulty: 'Hard', after: 'batangas', need: { class: 'race' }, missions: ["Magellan's Cross", 'Santo Niño', 'Colon Street'] },
  { id: 'iloilo', name: 'Iloilo', province: 'Iloilo', spot: { x: 57.81, y: 62.47 }, difficulty: 'Hard', after: 'cebu', need: { class: 'utility' }, missions: ['Molo Church', 'Calle Real', 'Iloilo River'] },
  { id: 'bacolod', name: 'Bacolod', province: 'Negros Occidental', spot: { x: 61.55, y: 62.73 }, difficulty: 'Hard', after: 'cebu', need: { class: 'starter' }, missions: ['Lacson Street', 'The Ruins', 'Capitol Park'] },
  { id: 'tacloban', name: 'Tacloban', province: 'Leyte', spot: { x: 81.29, y: 59.36 }, difficulty: 'Hard', after: 'cebu', need: { class: 'endurance' }, missions: ['San Juanico Bridge', 'MacArthur Landing', 'Sto. Niño Church'] },
  { id: 'puerto', name: 'Puerto Princesa', province: 'Palawan', spot: { x: 21.01, y: 68.29 }, difficulty: 'Expert', after: 'legazpi', need: { vehicle: 'desertRunner' }, missions: ['Underground River', 'Baywalk', 'Honda Bay'] },
  { id: 'zamboanga', name: 'Zamboanga', province: 'Zamboanga', spot: { x: 53.16, y: 85.01 }, difficulty: 'Expert', after: 'iloilo', need: { vehicle: 'exportVan' }, missions: ['Fort Pilar', 'Paseo del Mar', 'Yakan Village'] },
  { id: 'cdo', name: 'Cagayan de Oro', province: 'Misamis Oriental', spot: { x: 77.71, y: 75.92 }, difficulty: 'Hard', after: 'tacloban', need: { class: 'offroad' }, missions: ['Whitewater', 'St. Augustine', 'Mapawa'] },
  { id: 'davao', name: 'Davao', province: 'Davao del Sur', spot: { x: 87.14, y: 84.11 }, difficulty: 'Expert', after: 'cdo', need: { vehicle: 'mountainCourier' }, missions: ['Philippine Eagle Center', "People's Park", 'Mount Apo'] },
  { id: 'gensan', name: 'General Santos', province: 'South Cotabato', spot: { x: 82.90, y: 89.79 }, difficulty: 'Expert', after: 'davao', need: { vehicle: 'superCoupe' }, missions: ['Tuna Market', 'Sarangani Bay', 'Oval Plaza'] },
  { id: 'vigan', name: 'Vigan', province: 'Ilocos Sur', spot: { x: 36.89, y: 21.81 }, difficulty: 'Medium', after: 'laoag', need: { class: 'utility' }, missions: ['Calle Crisologo', 'Syquia Mansion', 'Bantay Bell Tower'] },
  { id: 'angeles', name: 'Angeles', province: 'Pampanga', spot: { x: 38.83, y: 36.22 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Clark', 'Heritage District', 'Mount Arayat'] },
  { id: 'cabanatuan', name: 'Cabanatuan', province: 'Nueva Ecija', spot: { x: 42.46, y: 34.20 }, difficulty: 'Medium', after: 'angeles', need: { class: 'utility' }, missions: ['Freedom Park', 'Cathedral', 'Gen. Luna'] },
  { id: 'lucena', name: 'Lucena', province: 'Quezon', spot: { x: 48.72, y: 43.42 }, difficulty: 'Medium', after: 'batangas', need: { class: 'starter' }, missions: ['Perez Park', 'Quezon Capitol', 'Lucena Port'] },
  { id: 'calapan', name: 'Calapan', province: 'Oriental Mindoro', spot: { x: 44.52, y: 46.51 }, difficulty: 'Medium', after: 'batangas', need: { class: 'utility' }, missions: ['Baywalk', 'Cathedral', 'Provincial Capitol'] },
  { id: 'naga', name: 'Naga', province: 'Camarines Sur', spot: { x: 63.89, y: 45.26 }, difficulty: 'Medium', after: 'lucena', need: { class: 'offroad' }, missions: ['Peñafrancia', 'Plaza Rizal', 'Panicuason'] },
  { id: 'masbate', name: 'Masbate', province: 'Masbate', spot: { x: 67.96, y: 52.69 }, difficulty: 'Hard', after: 'naga', need: { class: 'endurance' }, missions: ['Rodeo Grounds', 'Masbate Port', 'Palani Beach'] },
  { id: 'kalibo', name: 'Kalibo', province: 'Aklan', spot: { x: 55.91, y: 56.63 }, difficulty: 'Hard', after: 'iloilo', need: { class: 'starter' }, missions: ['Ati-Atihan', 'Pastrana Park', 'Bakhawan'] },
  { id: 'dumaguete', name: 'Dumaguete', province: 'Negros Oriental', spot: { x: 64.96, y: 70.86 }, difficulty: 'Hard', after: 'bacolod', need: { class: 'utility' }, missions: ['Boulevard', 'Silliman', 'Campanario'] },
  { id: 'tagbilaran', name: 'Tagbilaran', province: 'Bohol', spot: { x: 70.41, y: 68.69 }, difficulty: 'Hard', after: 'cebu', need: { class: 'starter' }, missions: ['Blood Compact', 'Cathedral', 'Chocolate Hills'] },
  { id: 'catbalogan', name: 'Catbalogan', province: 'Samar', spot: { x: 80.15, y: 56.21 }, difficulty: 'Hard', after: 'tacloban', need: { class: 'utility' }, missions: ['Capitol', 'Baywalk', 'Ulot River'] },
  { id: 'dipolog', name: 'Dipolog', province: 'Zamboanga del Norte', spot: { x: 65.30, y: 75.12 }, difficulty: 'Hard', after: 'zamboanga', need: { class: 'offroad' }, missions: ['Boulevard', 'Cathedral', 'Linabo'] },
  { id: 'butuan', name: 'Butuan', province: 'Agusan del Norte', spot: { x: 86.45, y: 72.99 }, difficulty: 'Expert', after: 'cdo', need: { class: 'endurance' }, missions: ['Balangay Shrine', 'Bood Promontory', 'Agusan River'] },
  { id: 'surigao', name: 'Surigao', province: 'Surigao del Norte', spot: { x: 86.01, y: 68.02 }, difficulty: 'Hard', after: 'butuan', need: { class: 'utility' }, missions: ['Luneta', 'Provincial Capitol', 'Day-as'] },
  { id: 'cotabato', name: 'Cotabato', province: 'Maguindanao', spot: { x: 74.01, y: 83.33 }, difficulty: 'Expert', after: 'gensan', need: { vehicle: 'offroad' }, missions: ['PC Hill', 'Rio Grande', 'City Hall'] },
  { id: 'basco', name: 'Basco', province: 'Batanes', spot: { x: 52.12, y: 4.76 }, difficulty: 'Expert', after: 'laoag', need: { class: 'endurance' }, missions: ['Marlboro Hills', 'Valugan Boulder', 'Basco Lighthouse'] },
  { id: 'sanfernando', name: 'San Fernando', province: 'La Union', spot: { x: 36.22, y: 27.49 }, difficulty: 'Easy', after: 'vigan', need: { class: 'starter' }, missions: ['Ma-Cho Temple', 'Poro Point', 'Botanical Garden'] },
  { id: 'dagupan', name: 'Dagupan', province: 'Pangasinan', spot: { x: 36.38, y: 30.89 }, difficulty: 'Easy', after: 'sanfernando', need: { class: 'starter' }, missions: ['Tondaligan', 'Bonuan', 'Pantal River'] },
  { id: 'bangued', name: 'Bangued', province: 'Abra', spot: { x: 39.11, y: 21.68 }, difficulty: 'Medium', after: 'vigan', need: { class: 'offroad' }, missions: ['Abra Capitol', 'Victoria Park', 'Calaba Bridge'] },
  { id: 'bontoc', name: 'Bontoc', province: 'Mountain Province', spot: { x: 42.58, y: 24.68 }, difficulty: 'Hard', after: 'baguio', need: { class: 'offroad' }, missions: ['Bontoc Museum', 'Maligcong', 'Samoki'] },
  { id: 'lagawe', name: 'Lagawe', province: 'Ifugao', spot: { x: 43.96, y: 26.40 }, difficulty: 'Hard', after: 'bontoc', need: { class: 'offroad' }, missions: ['Ifugao Capitol', 'Kiangan', 'Banaue Road'] },
  { id: 'tabuk', name: 'Tabuk', province: 'Kalinga', spot: { x: 47.04, y: 22.79 }, difficulty: 'Medium', after: 'tuguegarao', need: { class: 'utility' }, missions: ['Kalinga Capitol', 'Chico River', 'Bulanao'] },
  { id: 'bayombong', name: 'Bayombong', province: 'Nueva Vizcaya', spot: { x: 44.23, y: 28.29 }, difficulty: 'Medium', after: 'lagawe', need: { class: 'utility' }, missions: ['Capitol Park', 'St. Dominic', 'People\'s Museum'] },
  { id: 'ilagan', name: 'Ilagan', province: 'Isabela', spot: { x: 51.34, y: 24.33 }, difficulty: 'Medium', after: 'tuguegarao', need: { class: 'starter' }, missions: ['Isabela Capitol', 'Fuyot Spring', 'Mammangi'] },
  { id: 'cabarroguis', name: 'Cabarroguis', province: 'Quirino', spot: { x: 47.80, y: 28.12 }, difficulty: 'Medium', after: 'ilagan', need: { class: 'offroad' }, missions: ['Quirino Capitol', 'Siitan', 'Aglipay Caves'] },
  { id: 'tarlac', name: 'Tarlac', province: 'Tarlac', spot: { x: 38.91, y: 34.26 }, difficulty: 'Easy', after: 'angeles', need: { class: 'starter' }, missions: ['Tarlac Capitol', 'Monasterio', 'Ninoy Aquino'] },
  { id: 'malolos', name: 'Malolos', province: 'Bulacan', spot: { x: 41.02, y: 37.96 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Barasoain', 'Capitol', 'Kamestisuhan'] },
  { id: 'balanga', name: 'Balanga', province: 'Bataan', spot: { x: 38.33, y: 39.00 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Plaza Mayor', 'Wetland Park', 'Mount Samat'] },
  { id: 'olongapo', name: 'Olongapo', province: 'Zambales', spot: { x: 35.91, y: 38.04 }, difficulty: 'Medium', after: 'angeles', need: { class: 'utility' }, missions: ['Subic', 'Boardwalk', 'Zoobic'] },
  { id: 'iba', name: 'Iba', province: 'Zambales', spot: { x: 32.96, y: 35.14 }, difficulty: 'Medium', after: 'olongapo', need: { class: 'utility' }, missions: ['Zambales Capitol', 'Iba Beach', 'Botolan'] },
  { id: 'baler', name: 'Baler', province: 'Aurora', spot: { x: 48.19, y: 32.58 }, difficulty: 'Medium', after: 'cabanatuan', need: { class: 'offroad' }, missions: ['Sabang Beach', 'Baler Church', 'Dicasalarin'] },
  { id: 'antipolo', name: 'Antipolo', province: 'Rizal', spot: { x: 44.47, y: 39.54 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Cathedral', 'Hinulugang Taktak', 'Pinto Art'] },
  { id: 'tagaytay', name: 'Tagaytay', province: 'Cavite', spot: { x: 42.42, y: 42.33 }, difficulty: 'Easy', after: 'batangas', need: { class: 'starter' }, missions: ['Picnic Grove', 'Taal View', 'People\'s Park'] },
  { id: 'imus', name: 'Imus', province: 'Cavite', spot: { x: 42.18, y: 40.46 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Cuartel', 'Imus Plaza', 'Cathedral'] },
  { id: 'bacoor', name: 'Bacoor', province: 'Cavite', spot: { x: 42.21, y: 40.57 }, difficulty: 'Easy', after: 'imus', need: { class: 'starter' }, missions: ['St. Michael', 'Molino', 'Striker\'s'] },
  { id: 'santarosa', name: 'Santa Rosa', province: 'Laguna', spot: { x: 43.86, y: 41.16 }, difficulty: 'Easy', after: 'manila', need: { class: 'starter' }, missions: ['Enchanted Kingdom', 'Nuvali', 'Plaza'] },
  { id: 'calamba', name: 'Calamba', province: 'Laguna', spot: { x: 44.38, y: 41.76 }, difficulty: 'Easy', after: 'santarosa', need: { class: 'starter' }, missions: ['Rizal Shrine', 'Pansol', 'Calamba River'] },
  { id: 'boac', name: 'Boac', province: 'Marinduque', spot: { x: 50.87, y: 46.30 }, difficulty: 'Medium', after: 'lucena', need: { class: 'utility' }, missions: ['Boac Cathedral', 'Plaza', 'Battle of Paye'] },
  { id: 'romblon', name: 'Romblon', province: 'Romblon', spot: { x: 55.01, y: 51.46 }, difficulty: 'Hard', after: 'boac', need: { class: 'endurance' }, missions: ['Fort San Andres', 'Marble Port', 'Bonbon Beach'] },
  { id: 'mamburao', name: 'Mamburao', province: 'Occidental Mindoro', spot: { x: 38.90, y: 47.62 }, difficulty: 'Medium', after: 'calapan', need: { class: 'offroad' }, missions: ['Mindoro Capitol', 'Mamburao Beach', 'Mount Calavite'] },
  { id: 'daet', name: 'Daet', province: 'Camarines Norte', spot: { x: 61.59, y: 42.35 }, difficulty: 'Medium', after: 'naga', need: { class: 'starter' }, missions: ['Bagasbas', 'Rizal Monument', 'Capitol'] },
  { id: 'virac', name: 'Virac', province: 'Catanduanes', spot: { x: 73.92, y: 45.48 }, difficulty: 'Hard', after: 'naga', need: { class: 'endurance' }, missions: ['Twin Rock', 'Capitol', 'Binurong Point'] },
  { id: 'sorsogon', name: 'Sorsogon', province: 'Sorsogon', spot: { x: 71.68, y: 49.10 }, difficulty: 'Medium', after: 'legazpi', need: { class: 'starter' }, missions: ['Sorsogon Capitol', 'Rompeolas', 'Bacon Beach'] },
  { id: 'roxas', name: 'Roxas', province: 'Capiz', spot: { x: 59.63, y: 57.34 }, difficulty: 'Medium', after: 'kalibo', need: { class: 'starter' }, missions: ['Roxas Cathedral', 'Baybay', 'Casanayan'] },
  { id: 'sanjose', name: 'San Jose', province: 'Antique', spot: { x: 51.84, y: 62.33 }, difficulty: 'Medium', after: 'iloilo', need: { class: 'utility' }, missions: ['Antique Capitol', 'Esplanade', 'Bugtong Bato'] },
  { id: 'jordan', name: 'Jordan', province: 'Guimaras', spot: { x: 58.13, y: 62.85 }, difficulty: 'Easy', after: 'iloilo', need: { class: 'starter' }, missions: ['Navalas', 'Guimaras Capitol', 'Ave Maria'] },
  { id: 'siquijor', name: 'Siquijor', province: 'Siquijor', spot: { x: 66.97, y: 71.41 }, difficulty: 'Hard', after: 'dumaguete', need: { class: 'endurance' }, missions: ['St. Francis', 'Salagdoong', 'Cambugahay'] },
  { id: 'lapulapu', name: 'Lapu-Lapu', province: 'Cebu', spot: { x: 71.15, y: 64.91 }, difficulty: 'Hard', after: 'cebu', need: { class: 'race' }, missions: ['Mactan Shrine', 'Mactan Beach', 'Airport'] },
  { id: 'mandaue', name: 'Mandaue', province: 'Cebu', spot: { x: 70.89, y: 64.83 }, difficulty: 'Hard', after: 'cebu', need: { class: 'race' }, missions: ['Mantawi', 'Mandaue Cathedral', 'Ouano'] },
  { id: 'ormoc', name: 'Ormoc', province: 'Leyte', spot: { x: 77.48, y: 60.78 }, difficulty: 'Hard', after: 'tacloban', need: { class: 'utility' }, missions: ['Lake Danao', 'Ormoc Port', 'Plaza'] },
  { id: 'maasin', name: 'Maasin', province: 'Southern Leyte', spot: { x: 79.85, y: 65.96 }, difficulty: 'Medium', after: 'ormoc', need: { class: 'starter' }, missions: ['Maasin Cathedral', 'Camp Danao', 'Capitol'] },
  { id: 'naval', name: 'Naval', province: 'Biliran', spot: { x: 75.44, y: 57.48 }, difficulty: 'Medium', after: 'tacloban', need: { class: 'starter' }, missions: ['Biliran Capitol', 'Naval Bay', 'Sambawan Road'] },
  { id: 'borongan', name: 'Borongan', province: 'Eastern Samar', spot: { x: 85.40, y: 57.21 }, difficulty: 'Hard', after: 'catbalogan', need: { class: 'offroad' }, missions: ['Eastern Samar Capitol', 'Surf Beach', 'Baybay'] },
  { id: 'catarman', name: 'Catarman', province: 'Northern Samar', spot: { x: 77.77, y: 51.92 }, difficulty: 'Hard', after: 'catbalogan', need: { class: 'utility' }, missions: ['Northern Samar Capitol', 'UEP', 'Catarman Bay'] },
  { id: 'iligan', name: 'Iligan', province: 'Lanao del Norte', spot: { x: 73.99, y: 77.26 }, difficulty: 'Hard', after: 'cdo', need: { class: 'utility' }, missions: ['Maria Cristina', 'Tinago Falls', 'Timoga'] },
  { id: 'ozamiz', name: 'Ozamiz', province: 'Misamis Occidental', spot: { x: 70.14, y: 77.75 }, difficulty: 'Medium', after: 'iligan', need: { class: 'starter' }, missions: ['Cotta Fort', 'Bukagan Hill', 'Ozamiz Port'] },
  { id: 'oroquieta', name: 'Oroquieta', province: 'Misamis Occidental', spot: { x: 69.76, y: 75.73 }, difficulty: 'Medium', after: 'ozamiz', need: { class: 'starter' }, missions: ['Capitol', 'Paypayan', 'Cathedral'] },
  { id: 'malaybalay', name: 'Malaybalay', province: 'Bukidnon', spot: { x: 82.48, y: 77.68 }, difficulty: 'Hard', after: 'cdo', need: { class: 'offroad' }, missions: ['Bukidnon Capitol', 'Kaamulan', 'Nasuli'] },
  { id: 'mambajao', name: 'Mambajao', province: 'Camiguin', spot: { x: 78.56, y: 71.19 }, difficulty: 'Hard', after: 'cdo', need: { class: 'endurance' }, missions: ['White Island', 'Sunken Cemetery', 'Capitol'] },
  { id: 'marawi', name: 'Marawi', province: 'Lanao del Sur', spot: { x: 74.54, y: 78.58 }, difficulty: 'Expert', after: 'iligan', need: { class: 'offroad' }, missions: ['Lake Lanao', 'Mindanao State', 'Padian'] },
  { id: 'pagadian', name: 'Pagadian', province: 'Zamboanga del Sur', spot: { x: 66.22, y: 79.65 }, difficulty: 'Hard', after: 'zamboanga', need: { class: 'utility' }, missions: ['Rotunda', 'Capitol', 'Dao'] },
  { id: 'ipil', name: 'Ipil', province: 'Zamboanga Sibugay', spot: { x: 58.04, y: 79.89 }, difficulty: 'Medium', after: 'zamboanga', need: { class: 'starter' }, missions: ['Sibugay Capitol', 'Public Market', 'Sunrise Boulevard'] },
  { id: 'tagum', name: 'Tagum', province: 'Davao del Norte', spot: { x: 89.02, y: 81.89 }, difficulty: 'Medium', after: 'davao', need: { class: 'starter' }, missions: ['Energy Park', 'Capitol', 'Christ the King'] },
  { id: 'mati', name: 'Mati', province: 'Davao Oriental', spot: { x: 92.95, y: 84.81 }, difficulty: 'Hard', after: 'davao', need: { class: 'endurance' }, missions: ['Dahican', 'Sleeping Dinosaur', 'Capitol'] },
  { id: 'digos', name: 'Digos', province: 'Davao del Sur', spot: { x: 84.68, y: 86.03 }, difficulty: 'Easy', after: 'davao', need: { class: 'starter' }, missions: ['Davao del Sur Capitol', 'Kapatagan', 'Rizal Avenue'] },
  { id: 'kidapawan', name: 'Kidapawan', province: 'Cotabato', spot: { x: 82.11, y: 84.50 }, difficulty: 'Hard', after: 'cotabato', need: { class: 'offroad' }, missions: ['City Hall', 'Lake Agco', 'Foot of Apo'] },
  { id: 'koronadal', name: 'Koronadal', province: 'South Cotabato', spot: { x: 79.77, y: 87.49 }, difficulty: 'Medium', after: 'gensan', need: { class: 'starter' }, missions: ['South Cotabato Capitol', 'Oval', 'Saravia'] },
  { id: 'isulan', name: 'Isulan', province: 'Sultan Kudarat', spot: { x: 77.45, y: 86.74 }, difficulty: 'Hard', after: 'cotabato', need: { class: 'utility' }, missions: ['Sultan Kudarat Capitol', 'Baras Bird', 'Plaza'] },
  { id: 'alabel', name: 'Alabel', province: 'Sarangani', spot: { x: 84.01, y: 89.87 }, difficulty: 'Easy', after: 'gensan', need: { class: 'starter' }, missions: ['Sarangani Capitol', 'Lun Padidu', 'Beach'] },
  { id: 'tandag', name: 'Tandag', province: 'Surigao del Sur', spot: { x: 92.77, y: 72.22 }, difficulty: 'Hard', after: 'surigao', need: { class: 'utility' }, missions: ['Capitol', 'Mabahin', 'Britania Road'] },
  { id: 'prosperidad', name: 'Prosperidad', province: 'Agusan del Sur', spot: { x: 90.05, y: 75.02 }, difficulty: 'Hard', after: 'butuan', need: { class: 'offroad' }, missions: ['Agusan Capitol', 'Binatangan', 'Marsh Road'] },
  { id: 'dinagat', name: 'San Jose', province: 'Dinagat Islands', spot: { x: 86.71, y: 65.68 }, difficulty: 'Expert', after: 'surigao', need: { class: 'endurance' }, missions: ['Dinagat Capitol', 'Lake Bababu', 'PBMA'] },
  { id: 'isabela', name: 'Isabela', province: 'Basilan', spot: { x: 52.13, y: 86.30 }, difficulty: 'Expert', after: 'zamboanga', need: { class: 'utility' }, missions: ['Isabela Port', 'Menzi', 'Cathedral'] },
  { id: 'jolo', name: 'Jolo', province: 'Sulu', spot: { x: 42.81, y: 90.17 }, difficulty: 'Expert', after: 'zamboanga', need: { class: 'endurance' }, missions: ['Jolo Plaza', 'Sulu Capitol', 'Tulay'] },
  { id: 'bongao', name: 'Bongao', province: 'Tawi-Tawi', spot: { x: 30.99, y: 96.24 }, difficulty: 'Expert', after: 'jolo', need: { vehicle: 'exportVan' }, missions: ['Bud Bongao', 'Bongao Port', 'Capitol'] }
];

const PH_REGIONS = [
  { id: 'ilocos', name: 'Ilocos', d: 'M38.2,20.4 L42.4,19.2 L43.8,24.5 L43.2,31 L41.4,36.6 L37.6,36.2 L37.8,28.5 Z', cities: ['laoag', 'vigan', 'sanfernando', 'dagupan'] },
  { id: 'car', name: 'Cordillera', d: 'M42.6,21.6 L48.6,20.8 L49.4,26.8 L47.6,32.8 L43,33 L42.4,26.5 Z', cities: ['baguio', 'bontoc', 'lagawe', 'bangued', 'tabuk'] },
  { id: 'cagayan', name: 'Cagayan Valley', d: 'M50.4,7.1 L53.8,6.7 L54.2,10.6 L50.6,10.8 Z M47.8,19.2 L55,18.5 L55.4,28 L52.6,33.8 L47.4,33 L47.2,25.2 Z', cities: ['basco', 'tuguegarao', 'ilagan', 'bayombong', 'cabarroguis'] },
  { id: 'central', name: 'Central Luzon', d: 'M36.2,35.2 L47.5,33.8 L54.2,35.6 L51.6,42.2 L45.5,44.6 L37.8,44.8 L35.4,40.2 Z', cities: ['angeles', 'tarlac', 'cabanatuan', 'malolos', 'balanga', 'olongapo', 'iba', 'baler'] },
  { id: 'calabarzon', name: 'Calabarzon', d: 'M37,45 L49.5,44.2 L53.2,49.5 L47.8,53 L39.5,52.4 L36.4,48.2 Z', cities: ['batangas', 'lucena', 'antipolo', 'tagaytay', 'imus', 'bacoor', 'santarosa', 'calamba'] },
  { id: 'mimaropa', name: 'Mimaropa', d: 'M22.5,56.5 L26.2,58.2 L23.5,70 L17.5,78.5 L14.2,73.5 L16.5,63.5 Z M29.2,49 L35.4,48.4 L35,56.6 L29.6,57 Z M44.8,52 L49.4,51.7 L49.6,58.6 L44.6,58.8 Z', cities: ['puerto', 'calapan', 'mamburao', 'boac', 'romblon'] },
  { id: 'bicol', name: 'Bicol', d: 'M52,46.6 L61.5,46 L67.8,49.2 L65.6,54.2 L59.5,57.2 L53.5,55 L51.4,50.2 Z', cities: ['naga', 'legazpi', 'daet', 'virac', 'sorsogon', 'masbate'] },
  { id: 'westvis', name: 'Western Visayas', d: 'M45.2,60.4 L52.4,60 L52.2,66.8 L47.6,67.6 L44.4,65.2 Z', cities: ['iloilo', 'kalibo', 'roxas', 'sanjose', 'jordan'] },
  { id: 'negros', name: 'Negros Island', d: 'M51.6,66.4 L56.8,66.2 L57.2,73.6 L52.2,74.2 L51.2,70 Z', cities: ['bacolod', 'dumaguete'] },
  { id: 'centralvis', name: 'Central Visayas', d: 'M57.2,64.4 L61.2,64.2 L61,71.2 L57,71.4 Z M61.4,68.2 L65.4,68 L65.2,73.2 L61.2,73.4 Z', cities: ['cebu', 'lapulapu', 'mandaue', 'tagbilaran', 'siquijor'] },
  { id: 'eastvis', name: 'Eastern Visayas', d: 'M66.2,55.4 L76.8,55.2 L76.2,63 L72.4,70.6 L66,70.2 L65.4,62 Z', cities: ['tacloban', 'catbalogan', 'ormoc', 'maasin', 'naval', 'borongan', 'catarman'] },
  { id: 'zambo', name: 'Zamboanga', d: 'M44.2,75.4 L54.8,75 L54.2,83 L48.6,89.2 L43.2,86.5 L43.4,79 Z', cities: ['zamboanga', 'dipolog', 'pagadian', 'ipil', 'isabela'] },
  { id: 'northmin', name: 'Northern Mindanao', d: 'M56.4,73.4 L68.8,73.2 L69.2,79.5 L62,81.6 L56.2,80.4 Z', cities: ['cdo', 'iligan', 'ozamiz', 'oroquieta', 'malaybalay', 'mambajao'] },
  { id: 'caraga', name: 'Caraga', d: 'M71.2,69.6 L83.6,69.4 L82.8,78.5 L76.4,81.8 L70.4,80.6 L70.6,74 Z', cities: ['butuan', 'surigao', 'tandag', 'prosperidad', 'dinagat'] },
  { id: 'davao', name: 'Davao', d: 'M72.4,78.6 L83.8,79.2 L83.4,89.6 L75.6,90.4 L72.2,86.5 Z', cities: ['davao', 'tagum', 'mati', 'digos'] },
  { id: 'soccsksargen', name: 'Soccsksargen', d: 'M60.4,83.4 L72.2,83.2 L72.4,92.6 L63.6,93.4 L60.2,89 Z', cities: ['gensan', 'koronadal', 'kidapawan', 'isulan', 'alabel'] },
  { id: 'barmm', name: 'Bangsamoro', d: 'M58.4,79.2 L65.6,79 L65.8,85.2 L58.6,85.4 Z M32.4,90.4 L46.8,89.8 L46.2,96.2 L31.6,96.4 Z', cities: ['cotabato', 'marawi', 'jolo', 'bongao'] },
  { id: 'ncr', name: 'Metro Manila', d: 'M39.2,42.5 L42.2,42.3 L42.4,45.3 L39,45.5 Z', cities: ['manila'] }
];

function mainStages() {
  const stages = [];
  const profiles = ['track', 'barangay', 'port', 'mountain'];
  PH_CITIES.forEach((city) => {
    if (city.local) {
      STAGE_WORLDS.forEach((area) => {
        const route = ROUTES[area.routeKey];
        const index = stages.length;
        const face = MANILA_FACE[area.id] || { level: 'Easy', car: 'Starter Hatchback' };
        stages.push({
          id: area.id,
          cityId: city.id,
          world: index + 1,
          step: index + 1,
          routeKey: area.routeKey,
          name: area.name,
          landmark: area.landmark,
          profile: area.profile,
          skyA: area.skyA,
          skyB: area.skyB,
          grass: area.grass,
          roadColor: area.road,
          seed: area.seed,
          difficulty: area.difficulty,
          level: face.level,
          car: face.car,
          need: face.need || null,
          theme: area.theme || area.name.toLowerCase(),
          targetM: Math.round(route.meters * (0.4 + index * 0.02)),
          spot: area.spot
        });
      });
      return;
    }
    city.missions.forEach((mission, missionIndex) => {
      const index = stages.length;
      const routeKey = profiles[index % profiles.length];
      const route = ROUTES[routeKey];
      stages.push({
        id: `${city.id}-${missionIndex + 1}`,
        cityId: city.id,
        world: index + 1,
        step: missionIndex + 1,
        routeKey,
        name: city.name,
        landmark: mission,
        profile: routeKey,
        skyA: '#8fd4ff',
        skyB: '#e7fbff',
        grass: '#5fbf57',
        roadColor: '#3a4555',
        seed: 20 + index,
        difficulty: 0.7 + index * 0.03,
        theme: 'manila',
        targetM: Math.round(route.meters * (0.45 + missionIndex * 0.08)),
        spot: city.spot
      });
    });
  });
  return stages;
}

function secretStages() {
  return [{
    id: 'garage',
    world: 0,
    step: 1,
    routeKey: 'track',
    name: 'Secret Garage',
    secret: true,
    theme: 'garage',
    targetM: 1400,
    spot: GARAGE_SPOT
  }];
}

function allStages() {
  return [...mainStages(), ...secretStages()];
}

function stageIndex(id) {
  return allStages().findIndex((stage) => stage.id === id);
}

function stageById(id) {
  return allStages().find((stage) => stage.id === id) || allStages()[0];
}

function normalizeStageProgress(progress) {
  const stars = progress?.stars && typeof progress.stars === 'object' ? progress.stars : {};
  const current = allStages().some((stage) => stage.id === progress?.current) ? progress.current : '1';
  return { current, stars };
}

function carTunedEnough() {
  const levels = saveData.upgrades || {};
  return ['engine', 'tires', 'suspension', 'transmission'].every((key) => Number(levels[key] || 1) >= GARAGE_UNLOCK_LEVEL);
}

function garageReady() {
  return mainStages().every((stage) => Number(saveData.stageProgress?.stars?.[stage.id] || 0) >= 3) && carTunedEnough();
}

function stageUnlocked(id) {
  if (id === 'garage') return garageReady();
  const stage = mainStages().find((item) => item.id === id);
  if (!stage) return false;
  const city = cityById(stage.cityId);
  if (!cityOpen(city)) return false;
  const list = stagesForCity(stage.cityId);
  const localIndex = list.findIndex((item) => item.id === id);
  if (localIndex <= 0 && !(stage.need && !ownsVehicle(stage.need))) return true;
  if (stage.need && !ownsVehicle(stage.need)) return false;
  return Number(saveData.stageProgress?.stars?.[list[localIndex - 1].id] || 0) > 0;
}

function currentStage() {
  return stageById(saveData.stageProgress?.current || '1');
}

function nextStop() {
  const stages = mainStages();
  const stars = saveData.stageProgress?.stars || {};
  const current = stages.find((stage) => stage.id === saveData.stageProgress?.current);
  if (current && stageUnlocked(current.id) && !Number(stars[current.id] || 0)) return current;
  return stages.find((stage) => stageUnlocked(stage.id) && !Number(stars[stage.id] || 0)) || current || stages[0];
}

function nextStopSpot() {
  const stage = nextStop();
  if (!stage) return null;
  if (stage.cityId === 'manila') {
    const place = METRO_PLACES.find((item) => item.id === stage.id);
    if (place) {
      const [px, py] = lonLatToPixel(place.lon, place.lat);
      return { stage, x: px / 9.2, y: py / 15.29 };
    }
  }
  const city = cityById(stage.cityId);
  return { stage, x: city.spot.x, y: city.spot.y };
}

function raceStartBadge(stars) {
  const src = ASSET_PATHS[selectedVehicle().asset] || MAP_CAR;
  return `<span class="raceStart"><i></i><img draggable="false" alt="" src="${src}"><b>${stars ? `${stars}★` : 'RACE'}</b></span>`;
}

function nextCarHtml(x, y) {
  const stage = nextStop();
  const car = selectedVehicle();
  const src = ASSET_PATHS[car.asset] || MAP_CAR;
  return `<button type="button" class="nextCar" style="left:${x}%;top:${y}%" onclick="window.rrJumpNext?.()" aria-label="Next stop ${stage?.name || ''}"><i></i><img draggable="false" alt="" src="${src}"><b>Next</b></button>`;
}

const GHOST_MODES = {
  solo: { label: 'Solo', count: 0 },
  ghost2: { label: '1 Rival', count: 1 },
  ghost3: { label: '2 Rivals', count: 2 },
  ghost4: { label: '3 Rivals', count: 3 }
};

const MAX_SELECTED_RIVALS = 3;
const PLAYER_AVATAR = publicAsset('/assets/World/people/crew/crew-001.png');
const RIVAL_LEADERBOARD_USERS = [
  { id: 'friend_mia', name: 'Mia Torque', shortName: 'MIA', group: 'Club Rival', carKey: 'greenCompact', pace: 0.96, badge: 'PR 430', pr: 430, color: '#22c55e', avatar: publicAsset('/assets/World/people/crew/crew-007.png') },
  { id: 'best_jax', name: 'Jax "Apex" Tan', shortName: 'JAX', group: 'Pro League', carKey: 'race', pace: 1.04, badge: 'PR 475', pr: 475, color: '#a855f7', avatar: publicAsset('/assets/World/people/crew/crew-008.png') },
  { id: 'friend_ken', name: 'Ken Baja', shortName: 'KEN', group: 'Crew Rival', carKey: 'pickup', pace: 0.99, badge: 'PR 445', pr: 445, color: '#f59e0b', avatar: publicAsset('/assets/World/people/crew/crew-003.png') },
  { id: 'best_luna', name: 'Luna Shift', shortName: 'LUNA', group: 'Apex Champion', carKey: 'superCoupe', pace: 1.12, badge: 'PR 520', pr: 520, color: '#f43f5e', avatar: publicAsset('/assets/World/people/crew/crew-004.png') },
  { id: 'local_scout', name: 'Jay Cruiser', shortName: 'JAY', group: 'Street Club', carKey: 'rallyLite', pace: 0.93, badge: 'PR 415', pr: 415, color: '#38bdf8', avatar: publicAsset('/assets/World/people/crew/crew-009.png') },
  { id: 'local_parts_runner', name: 'Marcus Vance', shortName: 'MARCUS', group: 'Showroom VIP', carKey: 'naMuscle', pace: 1.02, badge: 'PR 460', pr: 460, color: '#ef4444', avatar: publicAsset('/assets/World/people/crew/crew-006.png') },
  { id: 'city_rookie', name: 'Rico Metro', shortName: 'RICO', group: 'City Fleet', carKey: 'cityTaxi', pace: 0.90, badge: 'PR 395', pr: 395, color: '#eab308', avatar: publicAsset('/assets/World/people/crew/crew-002.png') },
  { id: 'garage_pro', name: 'Hank Heavy', shortName: 'HANK', group: 'Baja Division', carKey: 'mountainCourier', pace: 1.06, badge: 'PR 485', pr: 485, color: '#fb923c', avatar: publicAsset('/assets/World/people/crew/crew-005.png') }
];

const VEHICLES = {
  hatchback: { label: 'AE86 Sprinter Trueno GT-Apex', asset: 'hatchback', cls: 'starter', unlock: { coins: 0, parts: 0 }, speed: 1, accel: 1, fuel: 1, handling: 1, durability: 1, description: 'Panda two-tone 4A-GE touge hatchback with Watanabe 8-spoke rims.' },
  greenCompact: { label: 'Silvia S15 / R33 Spec-R Aero', asset: 'greenCompact', cls: 'starter', unlock: { coins: 180, parts: 1 }, speed: 1.08, accel: 1.08, fuel: 0.96, handling: 1.05, durability: 0.95, description: 'Teal JDM street & drift coupe with widebody aero and 6-spoke alloys.' },
  rx7Fc: { label: 'Savanna RX-7 FC3S Turbo II', asset: 'rx7Fc', cls: 'starter', unlock: { coins: 220, parts: 2 }, speed: 1.09, accel: 1.07, fuel: 0.96, handling: 1.08, durability: 0.96, description: 'Crystal White 13B rotary coupe with hood scoop and pop-up headlights.' },
  cityTaxi: { label: 'Fairlady 240Z S30 Classic', asset: 'cityTaxi', cls: 'utility', unlock: { coins: 260, parts: 2 }, speed: 1.04, accel: 1.03, fuel: 1.1, handling: 1.12, durability: 1.05, description: 'British Racing Green L24 straight-six classic GT coupe.' },
  mr2Sw20: { label: 'MR2 GT-S SW20 Mid-Engine', asset: 'mr2Sw20', cls: 'starter', unlock: { coins: 340, parts: 3 }, speed: 1.11, accel: 1.10, fuel: 0.98, handling: 1.14, durability: 0.97, description: 'Crimson Red 3S-GTE mid-engine turbo coupe with pop-up headlamps.' },
  pickup: { label: 'F-150 XLT 4x4 Off-Road', asset: 'pickup', cls: 'utility', unlock: { coins: 420, parts: 4 }, speed: 0.96, accel: 0.95, fuel: 1.2, handling: 1.08, durability: 1.22, description: 'Classic single-cab lifted 4x4 pickup with mud-terrain beadlocks.' },
  z33Orange: { label: 'Fairlady 350Z Z33 Track', asset: 'z33Orange', cls: 'race', unlock: { coins: 520, parts: 5 }, speed: 1.15, accel: 1.12, fuel: 0.95, handling: 1.14, durability: 1.0, description: 'Sunset Le Mans Orange VQ35DE coupe with forged 5-spoke rays.' },
  rallyLite: { label: 'Impreza WRX STI WRC Blue', asset: 'rallyLite', cls: 'offroad', unlock: { coins: 640, parts: 6 }, speed: 1.12, accel: 1.14, fuel: 1.0, handling: 1.24, durability: 1.08, description: 'World Rally Blue AWD icon with hood scoop & gold 6-spoke rally rims.' },
  serviceVan: { label: 'Silverado K1500 Fleet 4x4', asset: 'serviceVan', cls: 'endurance', unlock: { coins: 820, parts: 8 }, speed: 0.98, accel: 0.96, fuel: 1.35, handling: 1.08, durability: 1.35, description: 'Heavy-duty service & support 4x4 truck built for long-haul stages.' },
  deltaIntegrale: { label: 'Delta HF Integrale Evo II', asset: 'deltaIntegrale', cls: 'offroad', unlock: { coins: 940, parts: 9 }, speed: 1.14, accel: 1.16, fuel: 1.02, handling: 1.28, durability: 1.12, description: 'Rosso Monza box-flare WRC legend with 6-time championship heritage.' },
  desertRunner: { label: 'Tacoma TRD Pro Baja 4x4', asset: 'desertRunner', cls: 'endurance', unlock: { coins: 1050, parts: 11 }, speed: 1.12, accel: 1.08, fuel: 1.18, handling: 1.26, durability: 1.32, description: 'Long-travel desert trophy crew-cab with snorkel & skidplate.' },
  celicaGt4: { label: 'Celica GT-Four ST205 WRC', asset: 'celicaGt4', cls: 'offroad', unlock: { coins: 1180, parts: 12 }, speed: 1.16, accel: 1.15, fuel: 1.02, handling: 1.27, durability: 1.14, description: 'Homologation AWD rally coupe with quad lamps & high-rise rear wing.' },
  offroad: { label: 'Hilux RN80 Lifted 4x4 Rig', asset: 'offroad', cls: 'offroad', unlock: { coins: 1300, parts: 14 }, speed: 1.04, accel: 1.04, fuel: 1.22, handling: 1.32, durability: 1.45, description: 'Indestructible lifted 4x4 trail rig with heavy off-road tires.' },
  focusWrc: { label: 'Focus RS WRC Rally Spec', asset: 'focusWrc', cls: 'offroad', unlock: { coins: 1480, parts: 16 }, speed: 1.18, accel: 1.18, fuel: 1.04, handling: 1.30, durability: 1.16, description: 'Lime Green widebody WRC rally hatch on white OZ Racing multi-spokes.' },
  exportVan: { label: 'Ram W150 Power Wagon 4x4', asset: 'exportVan', cls: 'endurance', unlock: { coins: 1650, parts: 18 }, speed: 1.02, accel: 1.0, fuel: 1.45, handling: 1.14, durability: 1.5, description: 'Heavy-duty long-bed 4x4 hauler with high torque and massive range.' },
  evoTme: { label: 'Lancer Evo VI Tommi Mäkinen', asset: 'evoTme', cls: 'race', unlock: { coins: 1820, parts: 20 }, speed: 1.22, accel: 1.21, fuel: 0.94, handling: 1.26, durability: 1.02, description: 'Passion Red CP9A 4G63 turbo AWD icon with twin-plane WRC wing.' },
  gtrR32Gunmetal: { label: 'Skyline GT-R R32 Group-A', asset: 'gtrR32Gunmetal', cls: 'race', unlock: { coins: 1940, parts: 21 }, speed: 1.23, accel: 1.20, fuel: 0.92, handling: 1.20, durability: 0.98, description: 'Gunmetal Grey BNR32 RB26DETT Godzilla with forged 5-spoke alloys.' },
  race: { label: 'Skyline GT-R R34 Midnight', asset: 'race', cls: 'race', unlock: { coins: 2050, parts: 22 }, speed: 1.26, accel: 1.22, fuel: 0.92, handling: 1.18, durability: 0.95, description: 'Midnight Purple ATTESA E-TS Pro twin-turbo widebody legend.' },
  gtrR34Blue: { label: 'Skyline GT-R R34 Bayside Blue', asset: 'gtrR34Blue', cls: 'race', unlock: { coins: 2300, parts: 25 }, speed: 1.28, accel: 1.24, fuel: 0.92, handling: 1.22, durability: 0.96, description: 'Bayside Blue V-Spec II Nür with MFD telemetry and Nismo aero.' },
  mountainCourier: { label: 'Hardbody D21 Mountain 4x4', asset: 'mountainCourier', cls: 'offroad', unlock: { coins: 2600, parts: 28 }, speed: 1.14, accel: 1.12, fuel: 1.25, handling: 1.35, durability: 1.42, description: 'Rugged V6 4x4 mountain runner built for steep passes & hazards.' },
  quattroB2: { label: 'Sport Quattro S1 Group-B', asset: 'quattroB2', cls: 'offroad', unlock: { coins: 2950, parts: 32 }, speed: 1.30, accel: 1.28, fuel: 0.94, handling: 1.34, durability: 1.15, description: 'Short-wheelbase 5-cylinder turbo Group B rally monster.' },
  rx7Fd: { label: 'Efini RX-7 FD3S Spirit-R', asset: 'rx7Fd', cls: 'race', unlock: { coins: 3180, parts: 34 }, speed: 1.32, accel: 1.27, fuel: 0.89, handling: 1.26, durability: 0.92, description: 'Vintage Red sequential twin-turbo 13B-REW time-attack coupe.' },
  superCoupe: { label: 'NSX NA1 Type-R Formula Red', asset: 'superCoupe', cls: 'race', unlock: { coins: 3400, parts: 36 }, speed: 1.36, accel: 1.31, fuel: 0.88, handling: 1.28, durability: 0.94, description: 'All-aluminum mid-engine VTEC exotic with black canopy & pop-up lamps.' },
  f1Monaco: { label: 'Supra RZ A80 Twin-Turbo GT', asset: 'f1Monaco', cls: 'race', unlock: { coins: 4200, parts: 42 }, speed: 1.44, accel: 1.40, fuel: 0.90, handling: 1.32, durability: 0.96, description: 'Lightning Yellow 2JZ-GTE top-secret highway & circuit flagship.' }
};

const UPGRADES = {
  engine: { label: 'Engine', description: 'More acceleration.', max: 15, baseCoins: 45, baseParts: 0, growth: 1.42, partsEvery: 4 },
  tires: { label: 'Tires', description: 'Higher speed, grip, and less drag.', max: 15, baseCoins: 40, baseParts: 0, growth: 1.40, partsEvery: 3 },
  fuelTank: { label: 'Fuel Tank', description: 'More fuel range and station capacity.', max: 15, baseCoins: 55, baseParts: 0, growth: 1.45, partsEvery: 3 },
  suspension: { label: 'Suspension', description: 'Better hill movement and less hazard damage.', max: 15, baseCoins: 45, baseParts: 0, growth: 1.42, partsEvery: 3 },
  durability: { label: 'Durability', description: 'Reduces wear and tear damage.', max: 15, baseCoins: 60, baseParts: 1, growth: 1.50, partsEvery: 2 },
  transmission: { label: 'Transmission', description: 'Better hill climbing and reverse recovery.', max: 10, baseCoins: 95, baseParts: 1, growth: 1.55, partsEvery: 2 },
  brakes: { label: 'Brakes', description: 'Slows quicker and reduces hazard damage while braking.', max: 10, baseCoins: 70, baseParts: 0, growth: 1.46, partsEvery: 3 },
  repairKit: { label: 'Repair Kit', description: 'Tools repair more wear during the run.', max: 10, baseCoins: 85, baseParts: 1, growth: 1.48, partsEvery: 2 }
};

const DAILY_PICK_COUNT = 3;
const WEEKLY_PICK_COUNT = 2;
const VEHICLE_FILTERS = ['all', 'starter', 'utility', 'offroad', 'endurance', 'race'];

const PROGRESSION_MISSIONS = [
  { key: 'fuel-run', label: 'Reach Next Fuel', description: 'Reach 900m with at least 10% fuel.', target: 900, minFuelPct: 10, rewardCoins: 70, rewardParts: 0 },
  { key: 'parts-salvage', label: 'Salvage Parts', description: 'Collect 4 parts in one run.', targetParts: 4, rewardCoins: 45, rewardParts: 2 },
  { key: 'smooth-driver', label: 'Smooth Driver', description: 'Reach 1200m with less than 45% wear.', target: 1200, maxWearPct: 45, rewardCoins: 90, rewardParts: 1 },
  { key: 'repair-run', label: 'Use Repairs', description: 'Use a mechanic shop or tool pickup during a run.', needRepair: true, rewardCoins: 75, rewardParts: 1 },
  { key: 'hazard-control', label: 'Hazard Control', description: 'Clear 3 hazards while keeping wear under 60%.', targetHazards: 3, maxWearPct: 60, rewardCoins: 120, rewardParts: 1 },
  { key: 'speed-limit', label: 'Speed Limit', description: `Reach 800m without exceeding ${DAMAGE_SPEED_KMH}km/h.`, target: 800, maxKmh: DAMAGE_SPEED_KMH, rewardCoins: 130, rewardParts: 1 },
  { key: 'long-haul', label: 'Long Haul', description: 'Reach 2500m in one run.', target: 2500, rewardCoins: 160, rewardParts: 2 },
  { key: 'high-roller', label: 'High Roller', description: 'Reach 3500m in one run.', target: 3500, rewardCoins: 220, rewardParts: 3 },
  { key: 'master-driver', label: 'Master Driver', description: 'Finish a route with under 70% wear.', completedRoute: true, maxWearPct: 70, rewardCoins: 300, rewardParts: 4 }
];

const DAILY_MISSION_POOL = [
  { key: 'daily-distance', label: 'Daily Drive', description: 'Reach 800m in a run.', target: 800, rewardCoins: 40, rewardParts: 0 },
  { key: 'daily-parts', label: 'Daily Salvage', description: 'Collect 3 parts in a run.', targetParts: 3, rewardCoins: 50, rewardParts: 1 },
  { key: 'daily-repair', label: 'Daily Repair', description: 'Use a repair during a run.', needRepair: true, rewardCoins: 35, rewardParts: 0 },
  { key: 'daily-hazards', label: 'Daily Hazards', description: 'Clear 2 hazards in a run.', targetHazards: 2, rewardCoins: 45, rewardParts: 0 },
  { key: 'daily-clean', label: 'Clean Run', description: 'Reach 1000m with under 50% wear.', target: 1000, maxWearPct: 50, rewardCoins: 60, rewardParts: 0 },
  { key: 'daily-haul', label: 'Daily Haul', description: 'Reach 1500m in a run.', target: 1500, rewardCoins: 80, rewardParts: 1 }
];

const WEEKLY_MISSION_POOL = [
  { key: 'weekly-distance', label: 'Weekly Distance', description: 'Drive 6000m total this week.', lifetimeKey: 'distance', target: 6000, rewardCoins: 250, rewardParts: 3 },
  { key: 'weekly-runs', label: 'Weekly Runs', description: 'Complete 8 runs this week.', lifetimeKey: 'runs', target: 8, rewardCoins: 200, rewardParts: 2 },
  { key: 'weekly-coins', label: 'Weekly Earnings', description: 'Earn 600 coins this week.', lifetimeKey: 'coinsEarned', target: 600, rewardCoins: 180, rewardParts: 2 },
  { key: 'weekly-parts', label: 'Weekly Parts', description: 'Earn 15 parts this week.', lifetimeKey: 'partsEarned', target: 15, rewardCoins: 220, rewardParts: 0 }
];

const ASSET_PATHS = {
  ...RACER_VEHICLE_ASSETS,
  ...Object.fromEntries(
    Object.entries(RACER_VEHICLE_MULTIVIEW_ASSETS).map(([k, mv]) => [`wheelOrtho_${k}`, mv.wheelOrtho])
  ),
  ...Object.fromEntries(
    JDM_RIM_CATALOG.filter((r) => r.ortho).map((r) => [`rimOrtho_${r.key}`, r.ortho])
  ),
  hatchback: RACER_VEHICLE_ASSETS.hatchback,
  legacyStarterCompact: publicAsset('/assets/race/cars/starter_compact.png'),
  ghostA: RACER_VEHICLE_ASSETS.greenCompact,
  ghostB: RACER_VEHICLE_ASSETS.race,
  ghostC: RACER_VEHICLE_ASSETS.pickup,
  pvpSpeedwayVista: publicAsset('/assets/race/backgrounds/pvp_speedway_vista.jpg'),
  coin: publicAsset('/assets/road-runner/token-coin.svg'),
  fuel: publicAsset('/assets/road-runner/token-energy.svg'),
  parts: publicAsset('/assets/road-runner/token-parts.svg'),
  tools: publicAsset('/assets/road-runner/tool-kit.svg'),
  fuelStation: publicAsset('/assets/road-runner/fuel-station.svg'),
  partsStore: publicAsset('/assets/road-runner/parts-store.svg'),
  mechanicShop: publicAsset('/assets/road-runner/mechanic-shop.svg'),
  wreck: publicAsset('/assets/road-runner/wrecked-car.svg'),
  routeTrack: publicAsset('/assets/race/backgrounds/street_loop.png'),
  routeBarangay: publicAsset('/assets/race/backgrounds/street_loop.png'),
  routeFarm: publicAsset('/assets/race/backgrounds/parts_delivery.png'),
  routeMountain: publicAsset('/assets/race/backgrounds/rough_road.png'),
  routePort: publicAsset('/assets/race/backgrounds/dealer_showcase.png'),
  roadStrip: publicAsset('/assets/race/fx/road_strip.png'),
  speedStreaks: publicAsset('/assets/race/fx/speed_streaks.png'),
  boostRing: publicAsset('/assets/race/fx/tap_boost_ring.png'),
  checkpointFlag: publicAsset('/assets/race/fx/checkpoint_flag.png'),
  warningPanel: publicAsset('/assets/race/fx/warning_panel.png'),
  warningBadge: publicAsset('/assets/race/fx/warning_badge.png'),
  kenneySkyscraperA: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-skyscraper-a.png'),
  kenneySkyscraperB: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-skyscraper-b.png'),
  kenneySkyscraperC: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-skyscraper-c.png'),
  kenneySkyscraperD: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-skyscraper-d.png'),
  kenneySkyscraperE: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-skyscraper-e.png'),
  kenneyBuildingA: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-a.png'),
  kenneyBuildingF: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-f.png'),
  kenneyBuildingL: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Previews/building-l.png'),
  kenneyIndustrialA: publicAsset('/assets/vendor/kenney/kenney_city-kit-industrial_1.0/Previews/building-a.png'),
  kenneyIndustrialG: publicAsset('/assets/vendor/kenney/kenney_city-kit-industrial_1.0/Previews/building-g.png'),
  kenneyIndustrialP: publicAsset('/assets/vendor/kenney/kenney_city-kit-industrial_1.0/Previews/building-p.png'),
  kenneyChimney: publicAsset('/assets/vendor/kenney/kenney_city-kit-industrial_1.0/Previews/chimney-large.png'),
  kenneyCone: publicAsset('/assets/vendor/kenney/car-kit/Previews/cone.png'),
  kenneyBox: publicAsset('/assets/vendor/kenney/car-kit/Previews/box.png'),
  kenneyDebrisTire: publicAsset('/assets/vendor/kenney/car-kit/Previews/debris-tire.png'),
  kenneyWheelRacing: publicAsset('/assets/vendor/kenney/car-kit/Previews/wheel-racing.png'),
  pitCrewMechanic: publicAsset('/assets/World/people/crew/crew-012.png')
};

let canvas = null;
let ctx = null;
let frameId = 0;
let mountedScreen = null;
let activeRoute = 'track';
let activeGhostMode = 'ghost2';
let activeTab = 'drive';
let activeVehicleFilter = 'all';
let leaderboardSearch = '';
let raceFlowState = 'lobby'; // 'lobby' | 'prepare' | 'racing'
let activeRaceMode = 'circuit3d'; // 'circuit3d' | 'drag'
let racePaused = false;
let activeLivery = 'factory';
let activeShowroomCam = 'front34';
let activeRimKey = 'factory';
let activeShowroomView = 'iso'; // 'iso' | 'side' | 'front' | 'rear' | 'top' | 'wheel'
let activeLobbyBlueprintView = 'iso'; // 'iso' | '3d' | 'side' | 'front' | 'rear' | 'top' | 'wheel'
let activeLobbyDock = 'hub'; // 'hub' | 'custom' | 'dyno'
let activePrepTab = 'map'; // 'map' | 'grid'
let activePodiumTab = 'summary'; // 'summary' | 'standings' | 'telemetry'
let activeDealershipPage = 0;
let activeTuneTab = 'powertrain'; // 'powertrain' | 'chassis'
let activeQuestTab = 'career'; // 'career' | 'daily' | 'weekly'
let activeRivalTab = 'picked'; // 'picked' | 'friends' | 'pro' | 'legends'
let activeContinent = 'Asia';
let activeContinentPage = 0;
let ghostStore = loadGhostStore();
let saveData = loadSave();
let images = loadImages();
let input = { gas: false, brake: false, boost: false };
let game = null;
let lastTime = 0;
publishActiveVehicleGlobal();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function defaultUpgrades() {
  return { engine: 1, tires: 1, fuelTank: 1, suspension: 1, durability: 1, transmission: 1, brakes: 1, repairKit: 1 };
}

function normalizeUpgrades(upgrades = {}) {
  const migrated = {
    ...upgrades,
    fuelTank: upgrades.fuelTank || upgrades.energyTank || 1,
    transmission: upgrades.transmission || 1,
    brakes: upgrades.brakes || 1,
    repairKit: upgrades.repairKit || 1
  };
  const result = {};
  Object.keys(defaultUpgrades()).forEach((key) => {
    result[key] = clamp(Number(migrated[key] || 1), 1, UPGRADES[key].max);
  });
  return result;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('365_canvas_road_runner_v3') || localStorage.getItem('365_canvas_road_runner_v2') || localStorage.getItem('365_canvas_road_runner_v1') || '{}';
    const parsed = JSON.parse(raw);
    const unlockedVehicles = Array.isArray(parsed.unlockedVehicles) && parsed.unlockedVehicles.length ? parsed.unlockedVehicles : ['hatchback'];
    const selectedVehicle = unlockedVehicles.includes(parsed.selectedVehicle) ? parsed.selectedVehicle : 'hatchback';
    const rawRivals = Array.isArray(parsed.selectedRivals) && parsed.selectedRivals.length === 3
      ? parsed.selectedRivals
      : ['friend_mia', 'best_jax', 'friend_ken'];
    const result = {
      coins: parsed.coins || 0,
      parts: parsed.parts || 0,
      tools: parsed.tools || 0,
      bestDistance: parsed.bestDistance || 0,
      bestTrail: Array.isArray(parsed.bestTrail) ? parsed.bestTrail : [],
      upgrades: normalizeUpgrades(parsed.upgrades),
      unlockedVehicles,
      selectedVehicle,
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      selectedRivals: normalizeSelectedRivals(rawRivals),
      lifetimeFuel: parsed.lifetimeFuel || 0,
      lifetimeWear: parsed.lifetimeWear || 0,
      lifetimeRepairs: parsed.lifetimeRepairs || 0,
      lifetime: {
        distance: parsed.lifetime?.distance || 0,
        coinsEarned: parsed.lifetime?.coinsEarned || 0,
        partsEarned: parsed.lifetime?.partsEarned || 0,
        runs: parsed.lifetime?.runs || 0
      },
      missions: parsed.missions || null,
      stageProgress: normalizeStageProgress(parsed.stageProgress),
      upgradedPart: Boolean(parsed.upgradedPart),
      driverName: String(parsed.driverName || '').trim(),
      preferredRaceMode: parsed.preferredRaceMode === 'drag' ? 'drag' : 'circuit3d',
      selectedLivery: String(parsed.selectedLivery || 'factory'),
      selectedRim: String(parsed.selectedRim || 'factory')
    };
    activeRaceMode = result.preferredRaceMode;
    activeLivery = result.selectedLivery || 'factory';
    activeRimKey = result.selectedRim || 'factory';
    ensureMissionState(result);
    migrateLegacyBestTrail(result);
    const wallet = companionWallet();
    if (wallet) {
      result.coins = wallet.coins;
      result.parts = wallet.parts;
      result.tools = wallet.tools;
    }
    return result;
  } catch {
    const fallback = { coins: 0, parts: 0, tools: 0, bestDistance: 0, bestTrail: [], upgrades: defaultUpgrades(), unlockedVehicles: ['hatchback'], selectedVehicle: 'hatchback', completedMissions: [], selectedRivals: ['friend_mia', 'local_scout'], lifetimeFuel: 0, lifetimeWear: 0, lifetimeRepairs: 0, lifetime: { distance: 0, coinsEarned: 0, partsEarned: 0, runs: 0 }, missions: null, stageProgress: normalizeStageProgress() };
    ensureMissionState(fallback);
    return fallback;
  }
}

function companionWallet() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPANION_SAVE_KEY) || '{}');
    if (!parsed.currencies) return null;
    return {
      coins: Number(parsed.currencies.coins) || 0,
      parts: Number(parsed.currencies.parts) || 0,
      tools: Number(parsed.currencies.tools) || 0
    };
  } catch {
    return null;
  }
}

function publishActiveVehicleGlobal() {
  if (!saveData) return;
  const key = saveData.selectedVehicle || 'hatchback';
  const car = VEHICLES[key] || VEHICLES.hatchback;
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[car.asset] || RACER_VEHICLE_MULTIVIEW_ASSETS.greenCompact;
  const spec3d = getTrueVehicleSpec(key);
  const pr = computeVehiclePr(car);
  const payload = {
    key,
    label: car.label,
    cls: car.cls,
    pr,
    modelCode: spec3d.modelCode,
    origin: spec3d.origin,
    iso: mv?.iso || ASSET_PATHS[car.asset] || MAP_CAR,
    side: mv?.side || ASSET_PATHS[car.asset] || MAP_CAR,
    front: mv?.front || mv?.iso || MAP_CAR,
    rear: mv?.rear || mv?.iso || MAP_CAR,
    top: mv?.top || mv?.iso || MAP_CAR,
    wheel: mv?.wheel || mv?.iso || MAP_CAR,
    livery: activeLivery,
    rim: activeRimKey
  };
  window.__active365Vehicle = payload;
  window.get365ActiveVehicle = () => window.__active365Vehicle || payload;
  document.querySelectorAll('.bottom-nav button[data-screen="race"] .bottom-nav__icon-img, [data-active-365-vehicle-img]').forEach((img) => {
    if (img.getAttribute('src') !== payload.iso) {
      img.setAttribute('src', payload.iso);
    }
    img.setAttribute('alt', payload.label);
  });
  document.querySelectorAll('[data-active-365-vehicle-label]').forEach((el) => {
    el.textContent = payload.label;
  });
  document.querySelectorAll('[data-active-365-vehicle-pr]').forEach((el) => {
    el.textContent = `⚡ PR ${payload.pr}`;
  });
  document.querySelectorAll('[data-active-365-vehicle-code]').forEach((el) => {
    el.textContent = `${payload.cls.toUpperCase()} · ${payload.modelCode}`;
  });
  window.dispatchEvent(new CustomEvent('365VehicleChanged', { detail: payload }));
}

function saveGameData() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
  try {
    const raw = localStorage.getItem(COMPANION_SAVE_KEY);
    if (raw) {
      const state = JSON.parse(raw);
      state.currencies = state.currencies || {};
      state.currencies.coins = saveData.coins;
      state.currencies.parts = saveData.parts;
      state.currencies.tools = saveData.tools || 0;
      localStorage.setItem(COMPANION_SAVE_KEY, JSON.stringify(state));
    }
  } catch {}
  window.syncCompanionWallet?.({
    coins: saveData.coins,
    parts: saveData.parts,
    tools: saveData.tools || 0
  });
  publishActiveVehicleGlobal();
}

function companionProfile() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPANION_SAVE_KEY) || '{}');
    return {
      playerName: parsed.playerName || 'Garage Rookie',
      stage: Math.max(1, Math.floor(Number(parsed.stage) || 1))
    };
  } catch {
    return { playerName: 'Garage Rookie', stage: 1 };
  }
}

function currentGhostStage() {
  return companionProfile().stage;
}

function currentPlayerName() {
  if (saveData?.driverName && String(saveData.driverName).trim()) {
    return String(saveData.driverName).trim();
  }
  const comp = companionProfile().playerName;
  return comp && comp !== 'Garage Rookie' ? comp : 'Apex Driver #365';
}

window.rrEditDriverName = () => {
  const current = currentPlayerName();
  const next = typeof window.prompt === 'function'
    ? window.prompt('Enter your Racing Driver Callsign / Name:', current)
    : current;
  if (next && String(next).trim()) {
    saveData.driverName = String(next).trim().slice(0, 22);
    try {
      const raw = localStorage.getItem(COMPANION_SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.playerName = saveData.driverName;
        localStorage.setItem(COMPANION_SAVE_KEY, JSON.stringify(parsed));
      }
    } catch {}
    saveGameData();
    mountRoadRunner(true);
  }
};

function migrateLegacyBestTrail(data) {
  if (!Array.isArray(data.bestTrail) || data.bestTrail.length <= 5 || !data.bestDistance) return;
  if (getLocalBestGhost(ghostStore, 'track', 1)) return;
  const ghost = createGhostFromLegacyTrail({
    trail: data.bestTrail,
    route: 'track',
    stage: 1,
    distance: data.bestDistance,
    carKey: data.selectedVehicle || 'hatchback',
    playerName: currentPlayerName()
  });
  const result = upsertLocalBestGhost(ghostStore, ghost);
  ghostStore = result.store;
  if (result.changed) saveGhostStore(ghostStore);
}

function ghostsForRun(route, stage) {
  const selected = selectedRivalCandidates(activeRoute, stage);
  return selected.map((candidate) => candidate.ghost).slice(0, MAX_SELECTED_RIVALS);
}

function refreshActiveGhosts() {
  if (!game) return;
  game.activeGhosts = ghostsForRun(game.route, game.stage || currentGhostStage());
  game.liveRivals = createLiveRivals(game.route, game.stage || currentGhostStage());
}

function recordGhostSample(force = false) {
  if (!game?.telemetry) return;
  if (!force && (game.elapsed - game.lastSample) * 1000 < GHOST_SAMPLE_INTERVAL_MS) return;
  const sample = {
    t: Math.round(game.elapsed * 1000),
    x: Number(game.distancePx.toFixed(1)),
    speed: Number(game.telemetry.kmh.toFixed(1))
  };
  const previous = game.samples[game.samples.length - 1];
  if (!previous || previous.t !== sample.t || previous.x !== sample.x) game.samples.push(sample);
  game.lastSample = game.elapsed;
}

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + ((day === 0 ? -6 : 1) - day));
  return d.toISOString().slice(0, 10);
}

function pickRandom(list, count) {
  const pool = list.slice();
  const picked = [];
  while (picked.length < count && pool.length) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
}

function formatTimeRemaining(targetMs) {
  const ms = Math.max(0, targetMs - Date.now());
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  return `${hours}h ${minutes}m`;
}

function nextDailyResetAt() {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
}

function nextWeeklyResetAt() {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = ((8 - day) % 7) || 7;
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff);
}

function ensureMissionState(data) {
  const today = dayKey();
  const week = weekKey();
  let missions = data.missions && typeof data.missions === 'object' ? data.missions : null;
  if (!missions) missions = { day: '', daily: [], dailyDone: [], week: '', weekly: [], weeklyDone: [], weeklyBaseline: {} };
  if (!Array.isArray(missions.daily)) missions.daily = [];
  if (!Array.isArray(missions.dailyDone)) missions.dailyDone = [];
  if (!Array.isArray(missions.weekly)) missions.weekly = [];
  if (!Array.isArray(missions.weeklyDone)) missions.weeklyDone = [];
  if (!missions.weeklyBaseline || typeof missions.weeklyBaseline !== 'object') missions.weeklyBaseline = {};
  if (missions.day !== today) {
    missions.day = today;
    missions.daily = pickRandom(DAILY_MISSION_POOL.map((m) => m.key), DAILY_PICK_COUNT);
    missions.dailyDone = [];
  }
  if (missions.week !== week) {
    missions.week = week;
    missions.weekly = pickRandom(WEEKLY_MISSION_POOL.map((m) => m.key), WEEKLY_PICK_COUNT);
    missions.weeklyDone = [];
    missions.weeklyBaseline = {};
    WEEKLY_MISSION_POOL.forEach((m) => {
      if (missions.weekly.includes(m.key)) missions.weeklyBaseline[m.lifetimeKey] = data.lifetime[m.lifetimeKey] || 0;
    });
  }
  data.missions = missions;
  return missions;
}

function formatSmall(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return `${Math.floor(value)}`;
}

function upgradeCost(key, level) {
  const item = UPGRADES[key];
  if (!item || level >= item.max) return { coins: Infinity, parts: Infinity };
  return {
    coins: Math.round(item.baseCoins * Math.pow(item.growth, level - 1)),
    parts: item.baseParts + Math.floor(level / item.partsEvery)
  };
}

function selectedVehicle() {
  return VEHICLES[saveData.selectedVehicle] || VEHICLES.hatchback;
}

function routeUnlocked(key) {
  return (saveData.bestDistance || 0) >= (ROUTES[key].unlock || 0);
}

function getWorldTycoonRaceBuffs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPANION_SAVE_KEY) || '{}');
    const worldRuntime = window.__worldMobileRuntimeState || {};
    const stage = Math.max(1, Number(parsed.stage) || 1);
    const cityMood = clamp(Number(worldRuntime.cityHappiness) || 82, 40, 100);
    const moodBonus = Math.max(0, (cityMood - 50) / 50); // 0..1
    const speedPct = Math.round(clamp(4 + stage * 2 + moodBonus * 6, 4, 24));
    const accelPct = Math.round(clamp(5 + stage * 2.5 + moodBonus * 6, 5, 28));
    const wearResistPct = Math.round(clamp(6 + stage * 2 + moodBonus * 8, 6, 30));
    const fuelBonusPct = Math.round(clamp(5 + stage * 2 + moodBonus * 5, 5, 25));
    const coinBonusPct = Math.round(clamp(8 + stage * 3 + moodBonus * 10, 8, 35));
    return {
      speedMult: 1 + speedPct / 100,
      accelMult: 1 + accelPct / 100,
      wearMult: 1 + wearResistPct / 100,
      fuelMult: 1 + fuelBonusPct / 100,
      coinMult: 1 + coinBonusPct / 100,
      speedPct,
      accelPct,
      wearResistPct,
      fuelBonusPct,
      coinBonusPct,
      cityMood: Math.round(cityMood),
      summary: `+${speedPct}% SPD · -${wearResistPct}% Wear · +${coinBonusPct}% Loot`
    };
  } catch {
    return {
      speedMult: 1.08,
      accelMult: 1.10,
      wearMult: 1.12,
      fuelMult: 1.08,
      coinMult: 1.15,
      speedPct: 8,
      accelPct: 10,
      wearResistPct: 12,
      fuelBonusPct: 8,
      coinBonusPct: 15,
      cityMood: 84,
      summary: '+8% SPD · -12% Wear · +15% Loot'
    };
  }
}

function vehicleStats() {
  const u = normalizeUpgrades(saveData.upgrades);
  const vehicle = selectedVehicle();
  const worldBuffs = getWorldTycoonRaceBuffs();
  const engineUpgrade = u.engine - 1;
  const tireUpgrade = u.tires - 1;
  const fuelUpgrade = u.fuelTank - 1;
  const suspensionUpgrade = u.suspension - 1;
  const transmissionUpgrade = u.transmission - 1;
  return {
    vehicleClass: vehicle.cls,
    engineLevel: u.engine,
    transmissionLevel: u.transmission,
    worldBuffs,
    acceleration: (38 + engineUpgrade * 2.65 + transmissionUpgrade * 1.2 + tireUpgrade * 0.55) * vehicle.accel * worldBuffs.accelMult,
    topSpeed: (154 + tireUpgrade * 6.4 + engineUpgrade * 2.1 + transmissionUpgrade * 1.3) * vehicle.speed * worldBuffs.speedMult,
    reverseTop: 32 + transmissionUpgrade * 4.0,
    drag: Math.max(0.62, 3.15 - tireUpgrade * 0.12 - suspensionUpgrade * 0.04 - transmissionUpgrade * 0.04),
    grip: 0.84 + tireUpgrade * 0.026 + suspensionUpgrade * 0.014,
    maxFuel: (110 + fuelUpgrade * 25) * vehicle.fuel * worldBuffs.fuelMult,
    fuelUse: Math.max(1.45, 3.65 - fuelUpgrade * 0.11 + engineUpgrade * 0.042 + tireUpgrade * 0.015),
    handling: (0.11 + suspensionUpgrade * 0.018 + tireUpgrade * 0.005) * vehicle.handling,
    spring: 5.4 + suspensionUpgrade * 0.48,
    damping: 3.0 + suspensionUpgrade * 0.2,
    durability: (1 + u.durability * 0.11) * vehicle.durability * worldBuffs.wearMult,
    wearLimit: 105 + u.durability * 13,
    climb: 1.04 + transmissionUpgrade * 0.075 + engineUpgrade * 0.026 + suspensionUpgrade * 0.014,
    brakePower: 62 + u.brakes * 6.0,
    repairPower: 7 + u.repairKit * 2.2,
    launchBonus: 0.56 + engineUpgrade * 0.024 + transmissionUpgrade * 0.02,
    midRangePull: 1.02 + engineUpgrade * 0.024 + tireUpgrade * 0.012 + transmissionUpgrade * 0.014,
    topEndPull: 1.02 + engineUpgrade * 0.014 + tireUpgrade * 0.02 + transmissionUpgrade * 0.014,
    hazardSpeedResistance: clamp(tireUpgrade * 0.012 + suspensionUpgrade * 0.015, 0, 0.38)
  };
}

function routeMeters(route, pixels) {
  return Math.floor(Math.max(0, pixels) * (route.meters / route.length));
}

function terrainOffset(route, x) {
  const seed = route.seed || 1;
  if (route.profile === 'track') return Math.sin((x + seed * 90) / 430) * 14 + Math.sin((x + seed * 40) / 190) * 6 + Math.sin((x + seed * 20) / 820) * 16;
  if (route.profile === 'mountain') return Math.sin((x + seed * 160) / 180) * 42 + Math.sin((x + seed * 85) / 74) * 13 - Math.sin((x + seed * 60) / 520) * 46;
  if (route.profile === 'farm') return Math.sin((x + seed * 120) / 240) * 26 + Math.sin((x + seed * 70) / 96) * 10 - Math.sin((x + seed * 30) / 680) * 22;
  if (route.profile === 'port') return Math.sin((x + seed * 110) / 360) * 20 + Math.sin((x + seed * 55) / 155) * 7 - Math.sin((x + seed * 40) / 940) * 24;
  return Math.sin((x + seed * 120) / 175) * 24 + Math.sin((x + seed * 70) / 78) * 9 - Math.sin((x + seed * 30) / 540) * 26;
}

function makeTerrainProfile(route) {
  const step = route.profile === 'track' ? 56 : 64;
  const roughness = route.profile === 'track' ? 5 : route.profile === 'mountain' ? 18 : 11;
  const maxStep = route.profile === 'track' ? 6 : route.profile === 'mountain' ? 16 : 11;
  const maxOffset = route.profile === 'mountain' ? 92 : route.profile === 'track' ? 34 : 62;
  const points = [];
  let previous = terrainOffset(route, 0);
  for (let x = 0; x <= route.length + 360; x += step) {
    const chunkNoise = (seededNoise(x * 0.41 + 97, route.seed + 11) - 0.5) * roughness;
    const longNoise = (seededNoise(x * 0.13 + 401, route.seed + 23) - 0.5) * roughness * 1.45;
    const target = terrainOffset(route, x) + chunkNoise + longNoise;
    previous = clamp(previous + clamp(target - previous, -maxStep, maxStep), -maxOffset, maxOffset);
    points.push({ x, y: previous });
  }
  return { step, points };
}

function sampledTerrainOffset(route, x) {
  const points = route.terrain?.points;
  if (!points?.length) return terrainOffset(route, x);
  if (x <= points[0].x) return points[0].y;
  const last = points[points.length - 1];
  if (x >= last.x) return last.y;
  const step = route.terrain.step || 64;
  const index = clamp(Math.floor(x / step), 0, points.length - 2);
  const left = points[index];
  const right = points[index + 1];
  const t = clamp((x - left.x) / Math.max(1, right.x - left.x), 0, 1);
  return left.y + (right.y - left.y) * t;
}

const PVP_LANE_OFFSETS = [-54, -18, 18, 54];
const PVP_PLAYER_LANE = 2;
const PVP_RIVAL_LANES = [0, 1, 3];

function routeY(route, x, height) {
  const base = Math.max(185, Math.min(height - 76, height * 0.69));
  return clamp(base + sampledTerrainOffset(route, x) * 0.42, 168, height - 64);
}

function laneOffsetAt(laneIndex = PVP_PLAYER_LANE) {
  const clamped = clamp(Number(laneIndex) || 0, 0, 3);
  const low = Math.floor(clamped);
  const high = Math.min(3, low + 1);
  const frac = clamped - low;
  return PVP_LANE_OFFSETS[low] + (PVP_LANE_OFFSETS[high] - PVP_LANE_OFFSETS[low]) * frac;
}

function laneY(route, x, height, laneIndex = PVP_PLAYER_LANE) {
  return routeY(route, x, height) + laneOffsetAt(laneIndex);
}

function routeAngle(route, x, height) {
  const rise = routeY(route, x + 10, height) - routeY(route, x - 10, height);
  return clamp((rise / 20) * 0.42, -0.55, 0.55);
}

function loadImages() {
  const result = {};
  Object.entries(ASSET_PATHS).forEach(([key, path]) => {
    const img = new Image();
    img.onload = () => { img.ready = true; publishRoadRunnerAssetState(); };
    img.onerror = () => { img.ready = false; publishRoadRunnerAssetState(); };
    img.src = path;
    result[key] = img;
  });
  return result;
}

function normalizeSelectedRivals(ids = []) {
  const allowed = new Set(['local_best', ...RIVAL_LEADERBOARD_USERS.map((user) => user.id)]);
  return Array.from(new Set(Array.isArray(ids) ? ids : []))
    .map((id) => String(id || '').trim())
    .filter((id) => allowed.has(id))
    .slice(0, MAX_SELECTED_RIVALS);
}

function selectedRivalIds() {
  saveData.selectedRivals = normalizeSelectedRivals(saveData.selectedRivals);
  return saveData.selectedRivals;
}

function selectedRivalLabel(count = selectedRivalCandidates().length) {
  if (count <= 0) return 'Solo run';
  return `${count}/${MAX_SELECTED_RIVALS} rivals`;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value = '') {
  return escapeHtml(value);
}

function formatRaceTime(milliseconds) {
  const ms = Math.max(0, Math.round(Number(milliseconds) || 0));
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const tenths = Math.floor((ms % 1000) / 100);
  return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}` : `${seconds}.${tenths}s`;
}

function routeHash(value) {
  let hash = 2166136261;
  const text = String(value || '');
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function makeLeaderboardGhost(profile, routeKey, stage, routeLength) {
  const seed = routeHash(`${profile.id}:${routeKey}:${stage}`);
  const length = Math.max(100, Number(routeLength) || 1000);
  const pace = Math.max(0.72, Number(profile.pace || 1) + ((seed % 13) - 6) * 0.003 + stage * 0.01);
  const durationMs = Math.round((56000 / pace) + length * 0.95);
  const samples = [];
  for (let t = 0; t <= durationMs; t += GHOST_SAMPLE_INTERVAL_MS) {
    const ratio = Math.min(1, t / durationMs);
    const eased = 1 - Math.pow(1 - ratio, 1.32);
    const wobble = Math.sin((t / 1000) * (1.05 + (seed % 7) * 0.03) + seed) * length * 0.0035;
    const x = Math.min(length, Math.max(0, eased * length + wobble));
    const speed = Math.max(0, (length / Math.max(1, durationMs / 1000)) * 3.6 * (0.24 + ratio * 0.84));
    samples.push({ t, x: Number(x.toFixed(1)), speed: Number(speed.toFixed(1)) });
  }
  if (samples[samples.length - 1].x < length) samples.push({ t: durationMs, x: length, speed: 0 });

  return {
    ghostId: `leader_${profile.id}_${routeKey}_stage_${stage}`,
    playerName: profile.name,
    route: routeKey,
    stage,
    bestTimeMs: durationMs,
    carKey: profile.carKey,
    recordedAt: 0,
    source: GHOST_SOURCES.REMOTE_BEST,
    samples
  };
}

function leaderboardCandidates(routeKey = activeRoute, stage = currentGhostStage()) {
  const route = ROUTES[routeKey] || ROUTES[activeRoute] || ROUTES.track;
  const local = getLocalBestGhost(ghostStore, routeKey, stage);
  const candidates = local ? [{
    id: 'local_best',
    name: 'Your Best Run',
    shortName: 'BEST',
    group: 'You',
    badge: 'YOU',
    pr: 450,
    color: '#38bdf8',
    avatar: PLAYER_AVATAR,
    carKey: local.carKey,
    bestTimeMs: local.bestTimeMs,
    route: routeKey,
    ghost: local
  }] : [];

  RIVAL_LEADERBOARD_USERS.forEach((profile) => {
    const ghost = makeLeaderboardGhost(profile, routeKey, stage, route.length);
    candidates.push({
      id: profile.id,
      name: profile.name,
      shortName: profile.shortName || profile.name.split(' ')[0].toUpperCase(),
      group: profile.group,
      badge: profile.badge,
      pr: profile.pr || 440,
      color: profile.color || '#22c55e',
      avatar: profile.avatar || PLAYER_AVATAR,
      carKey: profile.carKey,
      pace: profile.pace || 1.0,
      bestTimeMs: ghost.bestTimeMs,
      route: routeKey,
      ghost
    });
  });

  return candidates.sort((a, b) => a.bestTimeMs - b.bestTimeMs);
}

function selectedRivalCandidates(routeKey = activeRoute, stage = currentGhostStage()) {
  const ids = selectedRivalIds();
  const candidates = leaderboardCandidates(routeKey, stage);
  return ids
    .map((id) => candidates.find((candidate) => candidate.id === id))
    .filter(Boolean)
    .slice(0, MAX_SELECTED_RIVALS);
}

function setSelectedRivals(ids) {
  saveData.selectedRivals = normalizeSelectedRivals(ids);
  activeGhostMode = Object.keys(GHOST_MODES)[Math.min(MAX_SELECTED_RIVALS, saveData.selectedRivals.length)] || 'solo';
  saveGameData();
  refreshActiveGhosts();
  refreshRaceCommand();
  updateHud();
}

function publishRoadRunnerAssetState() {
  if (!images) return;
  const vehicleAssets = Object.entries(VEHICLES).map(([key, vehicle]) => {
    const assetKey = vehicle.asset;
    const img = images[assetKey];
    return {
      key,
      asset: ASSET_PATHS[assetKey] || '',
      ready: Boolean(img?.ready && img.naturalWidth > 0)
    };
  });
  window.__rrAssetState = {
    vehicleCount: vehicleAssets.length,
    vehicleReadyCount: vehicleAssets.filter((item) => item.ready).length,
    activeVehicle: saveData.selectedVehicle,
    activeVehicleAsset: ASSET_PATHS[selectedVehicle().asset] || '',
    activeVehicleReady: Boolean(images[selectedVehicle().asset]?.ready && images[selectedVehicle().asset]?.naturalWidth > 0),
    routeBackgrounds: Object.fromEntries(Object.entries(ROUTES).map(([key, route]) => [
      key,
      {
        asset: ASSET_PATHS[route.bgAsset] || '',
        ready: Boolean(images[route.bgAsset]?.ready && images[route.bgAsset]?.naturalWidth > 0)
      }
    ])),
    sceneFx: Object.fromEntries(['roadStrip', 'speedStreaks', 'boostRing', 'checkpointFlag', 'warningPanel', 'warningBadge'].map((key) => [
      key,
      {
        asset: ASSET_PATHS[key],
        ready: Boolean(images[key]?.ready && images[key]?.naturalWidth > 0)
      }
    ])),
    missingVehicles: vehicleAssets.filter((item) => !item.asset || !item.ready)
  };
}

function seededNoise(x, seed) {
  return Math.abs(Math.sin(x * 0.013 + seed * 9.17) * 43758.5453) % 1;
}

function addCoinFormation(pickups, route, startX, formationIndex) {
  const roll = seededNoise(startX + formationIndex * 41, route.seed + 31);
  const count = 4 + Math.floor(roll * 4);
  const spacing = 36 + Math.floor(seededNoise(startX + 11, route.seed) * 12);
  const baseLane = Math.floor(seededNoise(startX + 19, route.seed + 7) * 4);
  const sweep = roll > 0.52;
  for (let i = 0; i < count; i += 1) {
    const center = (count - 1) / 2;
    const laneIndex = sweep
      ? clamp(baseLane + (i >= count / 2 ? (baseLane < 2 ? 1 : -1) : 0), 0, 3)
      : baseLane;
    const yOffset = -4;
    const value = Math.max(2, Math.round((2.5 + Math.abs(i - center) * 0.35) * route.reward));
    pickups.push({
      x: startX + i * spacing,
      laneIndex,
      yOffset,
      value,
      type: 'coin',
      formation: formationIndex,
      collected: false
    });
  }
}

function makePickups(route) {
  const pickups = [];
  const coinGap = route.profile === 'track' ? 340 : route.profile === 'mountain' ? 430 : 380;
  let formation = 0;
  for (let x = 330; x < route.length - 360; x += coinGap + seededNoise(x, route.seed + 5) * 160) {
    addCoinFormation(pickups, route, x, formation);
    formation += 1;
  }
  const specialGap = route.profile === 'track' ? 720 : route.profile === 'mountain' ? 880 : 800;
  for (let x = 580; x < route.length - 400; x += specialGap + seededNoise(x + 75, route.seed) * 240) {
    const roll = seededNoise(x, route.seed + 17);
    const type = roll > 0.86 ? 'tools' : roll > 0.62 ? 'parts' : 'fuel';
    const laneIndex = Math.floor(seededNoise(x + 53, route.seed + 29) * 4);
    pickups.push({ x, laneIndex, yOffset: -6, value: 1, type, collected: false });
  }
  return pickups.sort((a, b) => a.x - b.x);
}

function makeDirector(route) {
  const checkpoints = [];
  const hazards = [];
  let fuelX = route.profile === 'track' ? 850 : 1100;
  const baseFuelGap = route.profile === 'track' ? 1550 : route.profile === 'mountain' ? 2450 : route.profile === 'port' ? 2650 : 1900;
  while (fuelX < route.length - 620) {
    const jitter = (seededNoise(fuelX, route.seed) - 0.5) * 760 * route.difficulty;
    fuelX += baseFuelGap + jitter;
    if (fuelX < route.length - 520) checkpoints.push({ x: fuelX, type: 'fuelStation', pitLane: 0, used: false });
  }
  for (let x = 1350; x < route.length - 700; x += 2600 + seededNoise(x, route.seed) * 500) checkpoints.push({ x, type: 'partsStore', pitLane: 0, used: false });
  for (let x = 1950; x < route.length - 800; x += 3100 + seededNoise(x, route.seed) * 650) checkpoints.push({ x, type: 'mechanicShop', pitLane: 0, used: false });
  for (let x = 850; x < route.length - 600; x += 1500 + seededNoise(x, route.seed) * 600) checkpoints.push({ x, type: 'wreck', pitLane: 3, used: false });
  const hazardTypes = ['pothole', 'mud', 'gravel', 'rough'];
  const lanePairs = [
    [1, 2],
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3]
  ];
  let hIdx = 0;
  for (let x = 720; x < route.length - 500; x += 620 + seededNoise(x, route.seed) * 520) {
    const type = hazardTypes[Math.floor(seededNoise(x + 33, route.seed) * hazardTypes.length)];
    const length = type === 'rough' ? 240 : type === 'mud' ? 200 : type === 'gravel' ? 215 : 92;
    const lanes = lanePairs[Math.floor(seededNoise(x + 71, route.seed + hIdx) * lanePairs.length)] || [1, 2];
    hazards.push({ x, type, length, lanes, hit: false, resolved: false });
    hIdx += 1;
  }
  return { checkpoints: checkpoints.sort((a, b) => a.x - b.x), hazards: hazards.sort((a, b) => a.x - b.x) };
}

function currentProgressionMission() {
  return PROGRESSION_MISSIONS.find((mission) => !saveData.completedMissions.includes(mission.key)) || null;
}

function computeTelemetry(dt = 0, speed = game?.speed || 0) {
  if (!game) {
    return {
      kmh: 0,
      gear: 1,
      gearLabel: 'G1',
      rpm: 900,
      rpmPct: 0,
      topSpeedKmh: 0,
      speedometerMaxKmh: 180,
      redlineRpm: 7000
    };
  }
  const target = computeVehicleTelemetry({
    speed,
    topSpeed: game.stats.topSpeed,
    reverseTop: game.stats.reverseTop,
    route: game.route,
    vehicleClass: game.stats.vehicleClass,
    engineLevel: game.stats.engineLevel,
    transmissionLevel: game.stats.transmissionLevel,
    currentGear: Math.max(game.telemetry?.gear || 1, game.manualGear || 1),
    throttle: input.gas,
    braking: input.brake
  });
  if (input.brake || speed < 15 || (target.gear || 1) < (game.manualGear || 1) - 1) {
    game.manualGear = target.gear || 1;
  } else if ((target.gear || 1) > (game.manualGear || 1)) {
    game.manualGear = target.gear || 1;
  }
  const effectiveGear = target.gearLabel === 'R' ? 0 : Math.max(target.gear || 1, game.manualGear || 1);
  const effectiveLabel = target.gearLabel === 'R' ? 'R' : `G${effectiveGear}`;
  if (!game.telemetry || dt <= 0) {
    return {
      ...target,
      gear: effectiveGear || 1,
      gearLabel: effectiveLabel
    };
  }

  const rpmRate = target.rpm >= game.telemetry.rpm ? 1.45 : 2.35;
  const rpmAlpha = 1 - Math.exp(-rpmRate * dt);
  const rpm = Math.round(game.telemetry.rpm + (target.rpm - game.telemetry.rpm) * rpmAlpha);
  return {
    ...target,
    gear: effectiveGear || 1,
    gearLabel: effectiveLabel,
    rpm,
    rpmPct: clamp(
      (rpm - target.idleRpm) / Math.max(1, target.redlineRpm - target.idleRpm),
      0,
      1
    )
  };
}

function missionRunMatches(mission) {
  if (!game || !mission) return false;
  const wearPct = Math.floor(Math.min(100, game.wear / game.stats.wearLimit * 100));
  const fuelPct = Math.floor(Math.max(0, game.fuel / game.stats.maxFuel * 100));
  if (mission.targetParts && game.parts < mission.targetParts) return false;
  if (mission.needRepair && !game.usedRepair) return false;
  if (mission.targetHazards && game.hazardsCleared < mission.targetHazards) return false;
  if (mission.maxWearPct && wearPct > mission.maxWearPct) return false;
  if (mission.minFuelPct && fuelPct < mission.minFuelPct) return false;
  if (mission.maxKmh && game.maxKmh > mission.maxKmh) return false;
  if (mission.completedRoute && !game.finishedRoute) return false;
  if (mission.target && game.distanceM < mission.target) return false;
  return true;
}

function evaluateRunMissionsLive() {
  if (!game) return;
  if (!game.earnedProgression && game.mission && missionRunMatches(game.mission)) game.earnedProgression = true;
  saveData.missions.daily.forEach((key) => {
    if (game.earnedDaily.has(key) || saveData.missions.dailyDone.includes(key)) return;
    const mission = DAILY_MISSION_POOL.find((m) => m.key === key);
    if (mission && missionRunMatches(mission)) game.earnedDaily.add(key);
  });
}

function evaluateMissionSets() {
  const completed = [];
  const prog = game.mission;
  if (prog && !saveData.completedMissions.includes(prog.key) && (game.earnedProgression || missionRunMatches(prog))) {
    saveData.completedMissions.push(prog.key);
    saveData.coins += prog.rewardCoins;
    saveData.parts += prog.rewardParts;
    completed.push({ label: prog.label, rewardCoins: prog.rewardCoins, rewardParts: prog.rewardParts, kind: 'Progression' });
  }
  saveData.missions.daily.forEach((key) => {
    if (saveData.missions.dailyDone.includes(key)) return;
    const mission = DAILY_MISSION_POOL.find((m) => m.key === key);
    if (mission && (game.earnedDaily.has(key) || missionRunMatches(mission))) {
      saveData.missions.dailyDone.push(key);
      saveData.coins += mission.rewardCoins;
      saveData.parts += mission.rewardParts;
      completed.push({ label: mission.label, rewardCoins: mission.rewardCoins, rewardParts: mission.rewardParts, kind: 'Daily' });
    }
  });
  saveData.missions.weekly.forEach((key) => {
    if (saveData.missions.weeklyDone.includes(key)) return;
    const mission = WEEKLY_MISSION_POOL.find((m) => m.key === key);
    if (!mission) return;
    const base = saveData.missions.weeklyBaseline[mission.lifetimeKey] || 0;
    const current = saveData.lifetime[mission.lifetimeKey] || 0;
    if (current - base >= mission.target) {
      saveData.missions.weeklyDone.push(key);
      saveData.coins += mission.rewardCoins;
      saveData.parts += mission.rewardParts;
      completed.push({ label: mission.label, rewardCoins: mission.rewardCoins, rewardParts: mission.rewardParts, kind: 'Weekly' });
    }
  });
  return completed;
}

function raceUpgradeSummary() {
  const levels = normalizeUpgrades(saveData.upgrades);
  const keys = Object.keys(UPGRADES);
  const total = keys.reduce((sum, key) => sum + (levels[key] || 1), 0);
  const max = keys.reduce((sum, key) => sum + UPGRADES[key].max, 0);
  const pct = Math.round((total / Math.max(1, max)) * 100);
  return { total, max, pct };
}

function nextRouteUnlockLabel() {
  const best = saveData.bestDistance || 0;
  const next = Object.entries(ROUTES).find(([, route]) => best < (route.unlock || 0));
  if (!next) return 'All routes open';
  const [, route] = next;
  return `${formatSmall(Math.max(0, (route.unlock || 0) - best))}m to ${route.label}`;
}

function raceCommandKey() {
  const upgrades = normalizeUpgrades(saveData.upgrades);
  return [
    saveData.selectedVehicle,
    activeRoute,
    currentGhostStage(),
    selectedRivalIds().join(','),
    ghostStore.updatedAt || 0,
    Math.floor(saveData.bestDistance || 0),
    currentProgressionMission()?.key || 'done',
    Object.keys(UPGRADES).map((key) => upgrades[key] || 1).join('-')
  ].join('|');
}

function raceCommandHtml() {
  const route = ROUTES[activeRoute];
  const vehicle = selectedVehicle();
  const stats = vehicleStats();
  const mission = currentProgressionMission();
  const upgrades = raceUpgradeSummary();
  const missionText = mission ? mission.label : 'All progression done';
  return `
    <div class="rrRaceCommand RouteCard" data-component="RouteCard" data-rr-command data-rr-command-key="${raceCommandKey()}">
      <span class="gameIconBadge rrRaceCommandBadge"><img class="gameIconBadgeImg" src=publicAsset('/assets/ui/icons/race.png') alt="Race icon" loading="eager" draggable="false"></span>
      <div class="rrRaceVehicleMini">
        <div class="rrRaceVehiclePortrait"><b>${vehicle.cls}</b><span>Car</span></div>
        <div class="rrRaceVehicleCopy">
          <span>Selected Vehicle</span>
          <b>${vehicle.label}</b>
          <small>${route.label} - ${selectedRivalLabel()}</small>
        </div>
      </div>
      <div class="rrRaceCommandStats">
        <div><b>${Math.round(stats.topSpeed)}</b><span>Top km/h</span></div>
        <div><b>${formatSmall(saveData.bestDistance)}m</b><span>Best</span></div>
        <div><b>${upgrades.pct}%</b><span>Garage</span></div>
      </div>
      <div class="rrRaceMissionStrip">
        <span>Next Goal</span>
        <b>${missionText}</b>
        <small>${nextRouteUnlockLabel()}</small>
      </div>
    </div>
  `;
}

function refreshRaceCommand() {
  const command = document.querySelector('[data-rr-command]');
  if (!command) return;
  const key = raceCommandKey();
  if (command.dataset.rrCommandKey === key) return;
  command.outerHTML = raceCommandHtml();
}

function createLiveRivals(route, stage) {
  const all = leaderboardCandidates(activeRoute, stage);
  const picked = selectedRivalCandidates(activeRoute, stage);
  const roster = [...picked];
  for (const cand of all) {
    if (roster.length >= 3) break;
    if (cand.id === 'local_best') continue;
    if (!roster.some((item) => item.id === cand.id)) roster.push(cand);
  }
  const gridStartX = [184, 144, 114];
  const skillPaces = [0.97, 1.01, 0.94];
  const defaultColors = ['#22c55e', '#a855f7', '#f59e0b'];
  return roster.slice(0, 3).map((cand, idx) => {
    const startLane = PVP_RIVAL_LANES[idx] ?? idx;
    return {
      id: cand.id,
      ghostId: cand.ghost?.ghostId || `pvp_${cand.id}`,
      name: cand.name,
      shortName: cand.shortName || cand.name.split(' ')[0].toUpperCase(),
      group: cand.group || 'PvP Rival',
      badge: cand.badge || `PR ${430 + idx * 25}`,
      pr: cand.pr || (430 + idx * 25),
      color: cand.color || defaultColors[idx] || '#22c55e',
      avatar: cand.avatar || PLAYER_AVATAR,
      carKey: cand.carKey || (idx === 0 ? 'greenCompact' : idx === 1 ? 'race' : 'pickup'),
      laneIndex: startLane,
      targetLane: startLane,
      lanePos: startLane,
      laneCooldown: 1.5 + idx * 0.9,
      startX: gridStartX[idx] || 96,
      x: gridStartX[idx] || 96,
      speed: 0,
      kmh: 0,
      gear: 1,
      pitch: 0,
      skillMult: skillPaces[idx] || 0.98,
      boostActive: false,
      boostTimer: 0,
      boostCooldown: 2.2 + idx * 1.4,
      brakeActive: false
    };
  });
}

function getPvpStandings() {
  if (!game) return [];
  const car = selectedVehicle();
  const pName = currentPlayerName();
  const racers = [
    {
      id: 'player_you',
      name: `★ YOU · ${pName}`,
      shortName: `★ YOU (${pName})`,
      isPlayer: true,
      laneIndex: Math.round(game.playerLanePos ?? game.playerLane ?? PVP_PLAYER_LANE),
      lanePos: game.playerLanePos ?? game.playerLane ?? PVP_PLAYER_LANE,
      x: game.x,
      distanceM: game.distanceM,
      kmh: Math.round(game.telemetry?.kmh || 0),
      gearLabel: game.telemetry?.gearLabel || 'G1',
      carKey: saveData.selectedVehicle,
      carLabel: car.label,
      color: '#35e58a',
      avatar: PLAYER_AVATAR,
      boostActive: Boolean(game.boostActive)
    },
    ...(game.liveRivals || []).map((rival) => ({
      id: rival.id,
      name: rival.name,
      shortName: rival.shortName,
      isPlayer: false,
      laneIndex: Math.round(rival.lanePos ?? rival.laneIndex),
      lanePos: rival.lanePos ?? rival.laneIndex,
      x: rival.x,
      distanceM: routeMeters(game.route, Math.max(0, rival.x - 80)),
      kmh: Math.round(rival.kmh || 0),
      gearLabel: `G${rival.gear || 1}`,
      carKey: rival.carKey,
      carLabel: VEHICLES[rival.carKey]?.label || rival.carKey,
      color: rival.color,
      avatar: rival.avatar,
      boostActive: Boolean(rival.boostActive)
    }))
  ];
  racers.sort((a, b) => b.x - a.x);
  const leaderX = racers[0]?.x || game.x;
  return racers.map((racer, idx) => {
    const rank = idx + 1;
    const diffFromPlayerM = Math.round(routeMeters(game.route, racer.x - game.x));
    const diffFromLeaderM = Math.round(routeMeters(game.route, leaderX - racer.x));
    return {
      ...racer,
      rank,
      diffFromPlayerM,
      diffFromLeaderM,
      gapLabel: racer.isPlayer
        ? (rank === 1 ? 'LEADER' : `-${diffFromLeaderM}m`)
        : (diffFromPlayerM >= 0 ? `+${diffFromPlayerM}m` : `${diffFromPlayerM}m`)
    };
  });
}

function resetRun() {
  ensureMissionState(saveData);
  const mapStage = currentStage();
  activeRoute = mapStage.routeKey;
  const route = { ...ROUTES[activeRoute], label: mapStage.secret ? 'Garage' : `${mapStage.step} ${mapStage.name}` };
  route.label = mapStage.secret ? 'Garage' : `${mapStage.step} ${mapStage.name}`;
  route.profile = mapStage.profile || route.profile;
  route.skyA = mapStage.skyA || route.skyA;
  route.skyB = mapStage.skyB || route.skyB;
  route.grass = mapStage.grass || route.grass;
  route.road = mapStage.roadColor || route.road;
  route.seed = mapStage.seed || route.seed;
  route.difficulty = mapStage.difficulty || route.difficulty;
  route.theme = mapStage.theme || 'manila';
  route.bgAsset = ROUTES[activeRoute]?.bgAsset || 'routeTrack';
  const scale = mapStage.targetM / ROUTES[activeRoute].meters;
  route.length = Math.max(2400, Math.round(route.length * scale));
  route.meters = mapStage.targetM;
  route.terrain = makeTerrainProfile(route);
  const badge = document.querySelector('[data-rr-route]');
  if (badge) badge.textContent = route.label;
  const stats = vehicleStats();
  const director = makeDirector(route);
  const stage = currentGhostStage();
  const activeGhosts = ghostsForRun(route, stage);
  const liveRivals = createLiveRivals(route, stage);
  game = {
    route,
    routeKey: activeRoute,
    stage,
    stageCode: mapStage.id,
    stats,
    mission: currentProgressionMission(),
    x: 80,
    speed: 0,
    fuel: stats.maxFuel,
    distancePx: 0,
    distanceM: 0,
    coins: 0,
    parts: 0,
    tools: 0,
    wear: 0,
    pitch: 0,
    pitchVel: 0,
    suspensionTravel: 0,
    wheelRotation: 0,
    traction: 1,
    elapsed: 0,
    raceStarted: false,
    raceStartTime: 0,
    finished: false,
    finishedRoute: false,
    maxKmh: 0,
    earnedProgression: false,
    earnedDaily: new Set(),
    telemetry: null,
    pickups: makePickups(route),
    checkpoints: director.checkpoints,
    hazards: director.hazards,
    samples: [{ t: 0, x: 0, speed: 0 }],
    lastSample: 0,
    message: '',
    finishReason: '',
    eventText: '',
    eventTimer: 0,
    floaters: [],
    particles: [],
    boostPulse: 0,
    boostCharge: 45,
    boostActive: false,
    boostBurstTimer: 0,
    prevGear: 1,
    manualGear: 1,
    shiftBoostTimer: 0,
    shiftCooldown: 0,
    perfectShifts: 0,
    playerLane: PVP_PLAYER_LANE,
    playerLanePos: PVP_PLAYER_LANE,
    steerTilt: 0,
    draftingRival: null,
    draftCharge: 0,
    slingshotTimer: 0,
    slingshots: 0,
    laneDodges: 0,
    pitStops: 0,
    pitServiceTimer: 0,
    pitServiceLabel: '',
    crestCooldown: 0,
    cleanBrakes: 0,
    airtimeCount: 0,
    overtakenGhosts: new Set(),
    liveRank: 4,
    totalRacers: 1 + liveRivals.length,
    hazardsCleared: 0,
    usedRepair: false,
    activeGhosts,
    liveRivals,
    ghostColors: ['#22c55e', '#a855f7', '#f59e0b'],
    raceMode: activeRaceMode,
    selectedVehicleKey: saveData.selectedVehicle
  };
  game.telemetry = computeTelemetry();
  racePaused = false;
  hidePostRunPanel();
  updateHud();
  syncRaceViewportLock();
  requestAnimationFrame(() => renderLobbyAndPrepareCanvases());
}

function syncRaceViewportLock() {
  const isRaceScreen = Boolean(document.querySelector('#screen-race.active'));
  const inActiveMatch = isRaceScreen && activeTab === 'drive' && raceFlowState === 'racing' && (!game || !game.finished);
  document.documentElement.classList.toggle('rrActiveMatchLock', inActiveMatch);
  const shell = document.querySelector('.roadRunnerShell');
  if (shell) {
    shell.setAttribute('data-rr-flow-state', raceFlowState);
    shell.setAttribute('data-rr-race-mode', activeRaceMode);
  }
  const lobbyEl = document.querySelector('[data-rr-lobby-view]');
  const prepEl = document.querySelector('[data-rr-prepare-view]');
  const raceEl = document.querySelector('[data-rr-racing-view]');
  if (lobbyEl) lobbyEl.hidden = raceFlowState !== 'lobby';
  if (prepEl) prepEl.hidden = raceFlowState !== 'prepare';
  if (raceEl) raceEl.hidden = raceFlowState !== 'racing';
}

function renderLobbyAndPrepareCanvases() {
  const garageHost = document.querySelector('#rrLobby3dGarageHost');
  if (activeTab === 'drive' && raceFlowState === 'lobby' && activeLobbyBlueprintView === '3d') {
    if (garageHost) {
      garageHost.hidden = false;
      mountLobby3dGarage(garageHost, saveData.selectedVehicle, activeLivery, activeShowroomCam, activeRimKey);
    }
  } else if (garageHost) {
    stopLobby3dGarage(garageHost);
    garageHost.hidden = true;
  }
  if (activeTab === 'drive' && raceFlowState === 'prepare' && activePrepTab === 'map') {
    const mapCanvas = document.querySelector('#rrPrepareMapCanvas');
    const stg = currentStage();
    const route = ROUTES[activeRoute] || ROUTES.track;
    if (mapCanvas) {
      drawAreaTrackMapCanvas(mapCanvas, {
        routeKey: activeRoute,
        routeLabel: `${stg.step || ''} ${stg.name || route.label}`.trim(),
        stageName: stg.landmark || stg.name || 'Metro Circuit',
        playerProgress: 0.04,
        standings: getPvpStandings().map((r, idx) => ({
          ...r,
          progressRatio: r.isPlayer ? 0.04 : 0.07 + idx * 0.03
        })),
        compact: false
      });
    }
  }
}

function renderQuickTuneButtonsHtml() {
  const keys = ['engine', 'tires', 'fuelTank', 'transmission'];
  const icons = { engine: '🔥', tires: '🛞', fuelTank: '⛽', transmission: '⚙️' };
  const shortLabels = { engine: 'Engine', tires: 'Tires', fuelTank: 'Fuel', transmission: 'Gearbox' };
  return keys.map((key) => {
    const item = UPGRADES[key];
    const lv = saveData.upgrades[key] || 1;
    const maxed = lv >= item.max;
    const cost = upgradeCost(key, lv);
    const canBuy = !maxed && saveData.coins >= cost.coins && saveData.parts >= cost.parts;
    return `<button type="button" class="rrPrepTuneBtn ${canBuy ? 'can-buy' : ''}" ${canBuy ? '' : 'disabled'} onclick="window.buyRoadRunnerUpgrade?.('${key}')">
      <span>${icons[key]} <b>${shortLabels[key]} Lv.${lv}</b></span>
      <small>${maxed ? '★ MAXED' : canBuy ? `▲ Upgrade (${formatSmall(cost.coins)}C · ${cost.parts}P)` : `Need ${formatSmall(cost.coins)}C · ${cost.parts}P`}</small>
    </button>`;
  }).join('');
}

function shellHtml() {
  publishActiveVehicleGlobal();
  const tabs = [
    ['drive', 'Drive', '🏁'],
    ['routes', 'Map', '🗺️'],
    ['vehicles', 'Cars', '🏎️'],
    ['garage', 'Tune', '🔧'],
    ['leaderboard', 'Rivals', '⚔️'],
    ['missions', 'Quests', '📋']
  ];
  const car = selectedVehicle();
  const spec3d = getTrueVehicleSpec(saveData.selectedVehicle);
  const stats = vehicleStats();
  const pr = computeVehiclePr(car);
  const buffs = getWorldTycoonRaceBuffs();
  const stg = currentStage();
  const routeObj = ROUTES[activeRoute] || ROUTES.track;
  const pName = currentPlayerName();
  const carImg = ASSET_PATHS[car.asset] || MAP_CAR;
  const rivals = selectedRivalCandidates(activeRoute, currentGhostStage());
  const upgradeSum = raceUpgradeSummary();
  const spdPct = clamp(Math.round((stats.topSpeed / 260) * 100), 22, 100);
  const accPct = clamp(Math.round((stats.acceleration / 85) * 100), 22, 100);
  const grpPct = clamp(Math.round((stats.grip / 1.35) * 100), 22, 100);
  const armPct = clamp(Math.round((stats.wearLimit / 260) * 100), 22, 100);
  const liverySwatchesHtml = SHOWROOM_LIVERIES.map((liv) => `
    <button type="button" class="rrLiverySwatchBtn ${activeLivery === liv.key ? 'active' : ''}" onclick="window.rrSetCarLivery?.('${liv.key}')" title="Paint: ${escapeAttr(liv.label)}" style="--swatch-bg:${liv.swatch}">
      <i></i><span>${escapeHtml(liv.label)}</span>
    </button>
  `).join('');
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[car.asset] || RACER_VEHICLE_MULTIVIEW_ASSETS.greenCompact;
  const heroIsoImg = mv?.iso || carImg;
  const rimSwatchesHtml = [
    `<button type="button" class="rrRimSwatchBtn ${activeRimKey === 'factory' ? 'active' : ''}" onclick="window.rrSetCarRim?.('factory')" title="OEM Factory Spec Wheel">
      <img src="${mv?.wheelOrtho || mv?.wheel || heroIsoImg}" alt="OEM" draggable="false"><span>OEM Spec</span>
    </button>`,
    ...JDM_RIM_CATALOG.filter((rim) => Boolean(rim.ortho)).map((rim) => `
      <button type="button" class="rrRimSwatchBtn ${activeRimKey === rim.key ? 'active' : ''}" onclick="window.rrSetCarRim?.('${rim.key}')" title="${escapeAttr(rim.label)}">
        <img src="${rim.ortho}" alt="${escapeAttr(rim.label)}" draggable="false"><span>${escapeHtml(rim.label.replace(/^JDM\s+/i, ''))}</span>
      </button>
    `)
  ].join('');
  const blueprintViews = [
    ['3d', '🔄 3D', ''],
    ['iso', '📐 3/4', heroIsoImg],
    ['side', '🏎️ SIDE', mv?.side || carImg],
    ['front', '🚘 FRONT', mv?.front || heroIsoImg],
    ['rear', '🚨 REAR', mv?.rear || heroIsoImg],
    ['top', '🛰️ TOP', mv?.top || heroIsoImg],
    ['wheel', '🛞 WHEEL', activeRimKey !== 'factory' ? (JDM_RIM_CATALOG.find((r) => r.key === activeRimKey)?.iso || mv?.wheel) : (mv?.wheel || heroIsoImg)]
  ];
  const blueprintButtonsHtml = blueprintViews.map(([vKey, vLabel, vSrc]) => `
    <button type="button" class="rrBlueprintAngleBtn ${activeLobbyBlueprintView === vKey ? 'active' : ''}" onclick="window.rrSetLobbyBlueprintView?.('${vKey}')">
      ${vSrc ? `<img src="${vSrc}" alt="" draggable="false">` : ''}<span>${vLabel}</span>
    </button>
  `).join('');
  const activeBlueprintObj = blueprintViews.find(([k]) => k === activeLobbyBlueprintView);
  const camButtonsHtml = Object.entries(SHOWROOM_CAM_PRESETS).map(([cKey, cObj]) => `
    <button type="button" class="rrCamPresetBtn ${activeShowroomCam === cKey && activeLobbyBlueprintView === '3d' ? 'active' : ''}" onclick="window.rrSetShowroomCam?.('${cKey}')">${escapeHtml(cObj.label)}</button>
  `).join('');

  return `<section class="card roadRunnerShell GamePanel" data-component="GamePanel" data-rr-active-tab="${activeTab}" data-rr-flow-state="${raceFlowState}" data-rr-race-mode="${activeRaceMode}">
    <div class="roadRunnerHud"><div class="roadRunnerStat"><b data-rr-speed>0</b><span>KM/H</span></div><div class="tach" aria-label="RPM gauge"><svg viewBox="0 0 120 72"><path d="M14 62 A46 46 0 0 1 106 62" fill="none" stroke="#243140" stroke-width="8"/><path d="M86 24 A46 46 0 0 1 106 62" fill="none" stroke="#dc2626" stroke-width="8"/><line class="tachNeedle" data-rr-needle x1="60" y1="62" x2="60" y2="22" stroke="#f8fafc" stroke-width="2"/><circle cx="60" cy="62" r="4" fill="#e2e8f0"/></svg><b data-rr-rpm>825</b><span>RPM</span></div><div class="roadRunnerStat"><b data-rr-gear>G1</b><span>Gear</span></div><div class="roadRunnerStat"><b data-rr-distance>0m</b><span>Distance</span></div><div class="roadRunnerStat"><b data-rr-fuel>100%</b><span>Fuel</span></div></div>
    <nav class="racerInnerNav" data-rr-tabs>${tabs.map(([key, label, icon]) => `<button class="${activeTab === key ? 'active' : ''}" data-rr-tab="${key}" ${key === 'leaderboard' ? 'data-guide-target="previewGhostRace"' : ''} onclick="window.rrSetTab?.('${key}')"><i class="rrTabEmoji">${icon}</i><b>${label}</b></button>`).join('')}</nav>
    <div class="racerPages">
      <section class="racerPage ${activeTab === 'drive' ? 'active' : ''}" data-rr-page="drive">

        <!-- ================================================================== -->
        <!-- STEP 1: AAA MOBILE 3D GARAGE SHOWROOM LOBBY (ZERO SCROLL / TABS)   -->
        <!-- ================================================================== -->
        <div class="rrUnityLobbyStage" data-rr-lobby-view ${raceFlowState === 'lobby' ? '' : 'hidden'}>
          <div class="rrUnityMainGrid">
            <!-- Hero Centerpiece: Single-Renderer 3D Studio Stage -->
            <div class="rrUnityCenterBay">
              <div class="rrUnityCarHeader">
                <button type="button" class="rrCarCycleBtn" onclick="window.rrCycleOwnedCar?.(-1)" title="Previous True Car Model">◀</button>
                <div class="rrUnityCarTitle">
                  <div class="rrSunsetBadgeRow">
                    <span class="rrShowroomClassBadge">${escapeHtml(car.cls.toUpperCase())}-CLASS</span>
                    <span class="rrSunsetModelCode">${escapeHtml(spec3d.modelCode)} · ${escapeHtml(spec3d.origin)}</span>
                    <span class="rrShowroomPrBadge">⚡ PR ${pr}</span>
                    <button type="button" class="rrDriverCallsignChip" onclick="window.rrEditDriverName?.()" title="Edit Driver Callsign">★ <span data-rr-driver-name>${escapeHtml(pName)}</span> ✏️</button>
                  </div>
                  <h3>${escapeHtml(car.label)}</h3>
                </div>
                <button type="button" class="rrCarCycleBtn" onclick="window.rrCycleOwnedCar?.(1)" title="Next True Car Model">▶</button>
              </div>

              <div class="rrUnity3dTurntableWrap">
                <div id="rrLobby3dGarageHost" class="rrLobby3dGarageHost" ${activeLobbyBlueprintView === '3d' ? '' : 'hidden'}></div>
                <div class="rrStudioBlueprintOverlay" data-rr-blueprint-overlay ${activeLobbyBlueprintView === '3d' ? 'hidden' : ''}>
                  <img class="rrStudioBlueprintHeroImg" data-rr-blueprint-img src="${activeBlueprintObj?.[2] || heroIsoImg}" alt="${escapeAttr(car.label)}" draggable="false">
                  <span class="rrStudioBlueprintTag" data-rr-blueprint-tag>365 STUDIO SHOWROOM · ${escapeHtml(activeBlueprintObj?.[1] || '3/4 STUDIO')}</span>
                </div>
                <div class="rrShowroomCamBar" role="group" aria-label="3D Studio Camera Presets" ${activeLobbyBlueprintView === '3d' ? '' : 'hidden'}>
                  ${camButtonsHtml}
                </div>
              </div>

              <div class="rrStudioAngleStrip" role="group" aria-label="Multi-Angle Vehicle Turnaround Studio">
                ${blueprintButtonsHtml}
              </div>
            </div>

            <!-- Docked 3-Tab Sub-Panel ("Tabs Before Scrolling") -->
            <div class="rrLobbyDockWrap">
              <div class="rrSubTabNav" role="tablist" aria-label="Showroom Dock Tabs">
                <button type="button" class="rrSubTabBtn ${activeLobbyDock === 'hub' ? 'active' : ''}" data-rr-lobby-dock="hub" onclick="window.rrSetLobbyDock?.('hub')">🏢 365 HUB</button>
                <button type="button" class="rrSubTabBtn ${activeLobbyDock === 'custom' ? 'active' : ''}" data-rr-lobby-dock="custom" onclick="window.rrSetLobbyDock?.('custom')">🎨 PAINT &amp; RIMS</button>
                <button type="button" class="rrSubTabBtn ${activeLobbyDock === 'dyno' ? 'active' : ''}" data-rr-lobby-dock="dyno" onclick="window.rrSetLobbyDock?.('dyno')">📊 DYNO &amp; MODE</button>
              </div>

              <!-- DOCK TAB 1: 4-Panel 365 Motor Sales 3D Building Hub Grid (2x2) -->
              <div class="rrLobbyDockPane" data-rr-lobby-pane="hub" ${activeLobbyDock === 'hub' ? '' : 'hidden'}>
                <div class="rrBuildingHubGrid" role="navigation" aria-label="365 Motor Sales Campus Facilities">
                  <button type="button" class="rrUnityActionCard store rrBuildingCard" onclick="window.rrSetTab?.('vehicles')">
                    <div class="rrBuildingCardArt">
                      <img src="${publicAsset('assets/Buildings/365-dealership-3bay.png')}" alt="365 Motor Sales Dealership" loading="lazy" draggable="false">
                    </div>
                    <div class="rrBuildingCardCopy">
                      <span class="rrUnityCardTag">365 DEALERSHIP</span>
                      <b>🏎️ STORE · CARS</b>
                      <small>${saveData.unlockedVehicles.length}/${Object.keys(VEHICLES).length} Owned</small>
                    </div>
                  </button>

                  <button type="button" class="rrUnityActionCard garage rrBuildingCard" onclick="window.rrSetTab?.('garage')">
                    <div class="rrBuildingCardArt">
                      <img src="${publicAsset('assets/Buildings/365-service-2bay.png')}" alt="365 2-Bay Service & Dyno" loading="lazy" draggable="false">
                    </div>
                    <div class="rrBuildingCardCopy">
                      <span class="rrUnityCardTag">2-BAY SERVICE</span>
                      <b>🔧 SETUP MY CAR</b>
                      <small>Mastery ${upgradeSum.pct}% · Dyno</small>
                    </div>
                  </button>

                  <button type="button" class="rrUnityActionCard map rrBuildingCard" onclick="window.rrSetTab?.('routes')">
                    <div class="rrBuildingCardArt">
                      <img src="${publicAsset('assets/Buildings/365-raceway-complex.png')}" alt="365 Motor Sales Raceway" loading="lazy" draggable="false">
                    </div>
                    <div class="rrBuildingCardCopy">
                      <span class="rrUnityCardTag">365 RACEWAY</span>
                      <b>🗺️ ${escapeHtml(stg.name || routeObj.label)}</b>
                      <small>${stg.targetM || routeObj.meters}m · ${escapeHtml(stg.level || 'Pro')}</small>
                    </div>
                  </button>

                  <button type="button" class="rrUnityActionCard rivals rrBuildingCard" onclick="window.rrSetTab?.('leaderboard')">
                    <div class="rrBuildingCardArt">
                      <img src="${publicAsset('assets/Buildings/365-tow-dispatch.png')}" alt="365 Race Dispatch & Rivals" loading="lazy" draggable="false">
                    </div>
                    <div class="rrBuildingCardCopy">
                      <span class="rrUnityCardTag">MATCHMAKING GRID</span>
                      <b>⚔️ ${rivals.length} LIVE RIVALS</b>
                      <small>VS ${rivals.map((r) => escapeHtml(r.shortName)).join(', ') || 'Solo'}</small>
                    </div>
                  </button>
                </div>
              </div>

              <!-- DOCK TAB 2: Paint Liveries & Custom JDM Alloy Rims -->
              <div class="rrLobbyDockPane" data-rr-lobby-pane="custom" ${activeLobbyDock === 'custom' ? '' : 'hidden'}>
                <div class="rrShowroomCustomRow">
                  <div class="rrShowroomLiveryBar" role="group" aria-label="Showroom Clearcoat Paint Swatches">
                    <span class="rrLiveryBarLabel">🎨 PAINT:</span>
                    ${liverySwatchesHtml}
                  </div>
                  <div class="rrShowroomRimBar" role="group" aria-label="Custom JDM Alloy Rims">
                    <span class="rrLiveryBarLabel">🛞 RIMS:</span>
                    ${rimSwatchesHtml}
                  </div>
                </div>
              </div>

              <!-- DOCK TAB 3: Dyno Telemetry & Race Mode / Contracts -->
              <div class="rrLobbyDockPane" data-rr-lobby-pane="dyno" ${activeLobbyDock === 'dyno' ? '' : 'hidden'}>
                <div class="rrUnityTelemetryStrip">
                  <div><span>TOP SPEED</span><i style="--bar-w:${spdPct}%"></i><b>${Math.round(stats.topSpeed)} KM/H</b></div>
                  <div><span>0-100 ACCEL</span><i style="--bar-w:${accPct}%"></i><b>${Math.round(stats.acceleration)} PWR</b></div>
                  <div><span>AERO GRIP</span><i style="--bar-w:${grpPct}%"></i><b>${Math.round(stats.grip * 100)}% GRIP</b></div>
                  <div><span>CHASSIS HP</span><i style="--bar-w:${armPct}%"></i><b>${Math.round(stats.wearLimit)} HP</b></div>
                </div>
                <div class="rrLobbyModeQuestRow">
                  <div class="rrUnityModeCard">
                    <span class="rrUnityCardTag">RACE MODE</span>
                    <div class="rrModePickBtnRow">
                      <button type="button" class="rrModePickBtn ${activeRaceMode === 'circuit3d' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('circuit3d')">
                        <b>🏎️ 3D CIRCUIT</b>
                      </button>
                      <button type="button" class="rrModePickBtn ${activeRaceMode === 'drag' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('drag')">
                        <b>🏁 DRAG SPRINT</b>
                      </button>
                    </div>
                  </div>
                  <button type="button" class="rrUnityActionCard quests rrQuestBannerCard" onclick="window.rrSetTab?.('missions')">
                    <img class="rrQuestBannerBldg" src="${publicAsset('assets/Buildings/365-parts-counter.png')}" alt="" loading="lazy" draggable="false">
                    <div>
                      <span class="rrUnityCardTag">CONTRACTS</span>
                      <b>📋 DAILY QUESTS</b>
                      <small>${escapeHtml(currentProgressionMission()?.label || 'Active')}</small>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <footer class="rrUnityBottomBar">
            <div class="rrUnityModeQuickToggle">
              <button type="button" class="rrModeMiniPill ${activeRaceMode === 'circuit3d' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('circuit3d')" title="3D Winding Circuit Track">🏎️ 3D Circuit</button>
              <button type="button" class="rrModeMiniPill ${activeRaceMode === 'drag' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('drag')" title="4-Lane Highway Drag">🏁 Drag</button>
              <span class="rrSynergyMiniBadge" title="${escapeAttr(buffs.summary)}">⚡ ${escapeHtml(buffs.summary)}</span>
            </div>
            <div class="rrUnityStartBtnGroup">
              <button type="button" class="rrUnityQuickStartBtn" onclick="window.rrStartRaceMatch?.()" title="Skip briefing and launch race immediately">
                ⚡ INSTANT
              </button>
              <button type="button" class="rrUnityStartCta" onclick="window.rrOpenPrepareScreen?.()">
                <span>PREPARE TO RACE</span>
                <b>START ▶</b>
              </button>
            </div>
          </footer>
        </div>

        <!-- ================================================================== -->
        <!-- STEP 2: PREPARE TO RACE SCREEN (TABBED · ZERO VERTICAL SCROLL)     -->
        <!-- ================================================================== -->
        <div class="rrPrepareStage" data-rr-prepare-view ${raceFlowState === 'prepare' ? '' : 'hidden'}>
          <header class="rrPrepHeader">
            <button type="button" class="rrPrepBackBtn" onclick="window.rrReturnToLobby?.()">◀ GARAGE</button>
            <div class="rrPrepTitleBlock">
              <span>PRE-RACE TELEMETRY &amp; ROUTE BRIEFING</span>
              <h3>🗺️ ${escapeHtml(stg.step || '')} ${escapeHtml(stg.name || routeObj.label)} · ${stg.targetM || routeObj.meters}M</h3>
            </div>
            <div class="rrPrepModeSwitch">
              <button type="button" class="${activeRaceMode === 'circuit3d' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('circuit3d')">🏎️ 3D Circuit</button>
              <button type="button" class="${activeRaceMode === 'drag' ? 'active' : ''}" onclick="window.rrSetRaceMode?.('drag')">🏁 Drag</button>
            </div>
          </header>

          <div class="rrSubTabNav" role="tablist" aria-label="Pre-Race Briefing Tabs">
            <button type="button" class="rrSubTabBtn ${activePrepTab === 'map' ? 'active' : ''}" onclick="window.rrSetPrepTab?.('map')">🗺️ CIRCUIT GPS &amp; ROUTE</button>
            <button type="button" class="rrSubTabBtn ${activePrepTab === 'grid' ? 'active' : ''}" onclick="window.rrSetPrepTab?.('grid')">🏁 STARTING GRID &amp; PIT TUNE</button>
          </div>

          <div class="rrPrepGrid">
            <!-- PREP TAB 1: Regional Area Map with Winding Track Spline -->
            <div class="rrPrepMapCard" data-rr-prep-pane="map" ${activePrepTab === 'map' ? '' : 'hidden'}>
              <div class="rrPrepCardHead">
                <b>📍 AREA CIRCUIT GPS · WINDING TRACK THROUGH REGION</b>
                <button type="button" class="rrMiniLinkBtn" onclick="window.rrSetTab?.('routes')">Change Area Map ▶</button>
              </div>
              <div class="rrPrepMapCanvasWrap">
                <canvas id="rrPrepareMapCanvas" width="460" height="190"></canvas>
              </div>
              <div class="rrPrepRouteFacts">
                <div><span>DISTANCE</span><b>${stg.targetM || routeObj.meters}m</b></div>
                <div><span>DIFFICULTY</span><b>${escapeHtml(stg.level || 'Medium')}</b></div>
                <div><span>REWARD MULT</span><b>x${(routeObj.reward || 1).toFixed(2)}</b></div>
                <div><span>RACE MODE</span><b>${activeRaceMode === 'circuit3d' ? '3D Circuit' : '4-Lane Drag'}</b></div>
              </div>
            </div>

            <!-- PREP TAB 2: Starting Grid (★ YOU vs 3 Rivals) + Quick Pit Dyno -->
            <div class="rrPrepRightCol" data-rr-prep-pane="grid" ${activePrepTab === 'grid' ? '' : 'hidden'}>
              <div class="rrPrepSubCard">
                <div class="rrPrepCardHead">
                  <b>🏁 STARTING GRID · YOUR 3D VEHICLE &amp; RIVALS</b>
                  <button type="button" class="rrMiniLinkBtn" onclick="window.rrSetTab?.('leaderboard')">Edit Rivals ▶</button>
                </div>
                <div class="rrPrepGridDrivers">
                  <div class="rrPrepDriverRow is-you">
                    <span class="rrPrepGridPos">P1 · YOU</span>
                    <img src="${heroIsoImg}" alt="" draggable="false">
                    <div class="rrPrepDriverCopy">
                      <b>★ YOU: ${escapeHtml(pName)}</b>
                      <small>${escapeHtml(car.label)} · Lane 3</small>
                    </div>
                    <span class="rrShowroomPrBadge">PR ${pr}</span>
                  </div>
                  ${(game?.liveRivals || []).map((rv, idx) => {
                    const rvAsset = VEHICLES[rv.carKey]?.asset || rv.carKey;
                    const rvIso = RACER_VEHICLE_MULTIVIEW_ASSETS[rvAsset]?.iso || ASSET_PATHS[rvAsset] || rv.avatar;
                    return `
                    <div class="rrPrepDriverRow">
                      <span class="rrPrepGridPos">P${idx + 2}</span>
                      <img src="${rvIso}" alt="" draggable="false">
                      <div class="rrPrepDriverCopy">
                        <b>${escapeHtml(rv.name)}</b>
                        <small>${escapeHtml(VEHICLES[rv.carKey]?.label || rv.carKey)} · Lane ${rv.laneIndex + 1}</small>
                      </div>
                      <span class="rrPrepRivalBadge" style="border-color:${rv.color};color:${rv.color}">${escapeHtml(rv.badge)}</span>
                    </div>
                  `;
                  }).join('')}
                </div>
              </div>

              <div class="rrPrepSubCard">
                <div class="rrPrepCardHead">
                  <b>🔧 QUICK CAR SETUP · PIT DYNO</b>
                  <button type="button" class="rrMiniLinkBtn" onclick="window.rrSetTab?.('garage')">Full Garage ▶</button>
                </div>
                <div class="rrPrepQuickTuneGrid">
                  ${renderQuickTuneButtonsHtml()}
                </div>
              </div>
            </div>
          </div>

          <footer class="rrPrepFooter">
            <div class="rrPrepCarSummary">
              <img src="${heroIsoImg}" alt="${escapeAttr(car.label)}" draggable="false">
              <div>
                <b>★ YOU (${escapeHtml(pName)}) · ${escapeHtml(car.label)}</b>
                <small>Top ${Math.round(stats.topSpeed)} km/h · Fuel ${Math.round(stats.maxFuel)}L · ${activeRaceMode === 'circuit3d' ? '🏎️ 3D Circuit Track' : '🏁 4-Lane Drag Highway'}</small>
              </div>
            </div>
            <button type="button" class="rrLaunchRaceCta" onclick="window.rrStartRaceMatch?.()">
              <span>ALL SYSTEMS GO · LOCK COCKPIT</span>
              <b>🟢 LAUNCH RACE NOW ▶</b>
            </button>
          </footer>
        </div>

        <!-- ================================================================== -->
        <!-- STEP 3: ACTIVE RACE VIEWPORT (TOP & BOTTOM NAV HIDDEN + ☰ MENU)    -->
        <!-- ================================================================== -->
        <div class="rrActiveRaceStage" data-rr-racing-view ${raceFlowState === 'racing' ? '' : 'hidden'}>
          <div class="roadRunnerGameFrame">
            <div id="roadRunnerGameHost"><canvas id="roadRunnerCanvas"></canvas></div>
            <div class="roadRunnerOverlay">
              <button class="rrHamburgerMenuBtn" type="button" onclick="window.rrTogglePauseMenu?.(true)" aria-label="Pause and open race menu" title="Pause / Quit Menu">☰ MENU</button>
              <div class="roadRunnerBadge" data-rr-route>${currentStage().name || currentStage().id}</div>
              <div class="rrYouIdentityChip" title="Your Driver Identity">★ YOU: <b data-rr-you-hud>${escapeHtml(pName)}</b></div>
              <button class="rrModeSwitchInlineBtn" type="button" onclick="window.rrToggleRaceModeInMatch?.()" title="Switch between 3D Circuit Track and 2D Drag Sprint">
                ${activeRaceMode === 'circuit3d' ? '🏎️ 3D CIRCUIT' : '🏁 DRAG SPRINT'}
              </button>
              <div class="rrLiveRankBadge" data-rr-rank-pill>🏆 P4/4</div>
              <button class="rrRestartRunButton" onclick="window.restartHillRoute?.()" aria-label="Restart run" title="Restart run">↻</button>
            </div>
            <div class="rrPvpStandingsStrip" data-rr-pvp-standings aria-label="Live PvP Race Standings"></div>
            <div class="rrRouteProgressBar" aria-label="Route progress">
              <div class="rrRouteTrack">
                <div class="rrRouteFill" data-rr-progress-fill style="width:0%"></div>
                <div class="rrRouteRivals" data-rr-progress-rivals></div>
                <div class="rrRoutePlayerDot" data-rr-progress-car style="left:0%">🏎️</div>
                <div class="rrRouteFinishFlag">🏁</div>
              </div>
              <div class="rrRouteMetaRow">
                <span data-rr-progress-label>0m / 360m (0%)</span>
                <span class="rrLootStrip">🪙 <b data-rr-run-coins>0</b> · ⚙️ <b data-rr-run-parts>0</b> · 🧰 <b data-rr-run-tools>0</b></span>
              </div>
            </div>

            <!-- Hamburger In-Race Pause & Quit Modal (Prevents Accidental Touch Exit) -->
            <div class="rrPauseModalBackdrop" data-rr-pause-modal hidden>
              <div class="rrPauseModalCard" role="dialog" aria-label="Race Paused Menu">
                <div class="rrPauseModalHead">
                  <span>RACE PAUSED · COCKPIT LOCKED</span>
                  <h3>☰ IN-RACE COMMAND MENU</h3>
                  <small>Driver: <b>★ YOU (${escapeHtml(pName)})</b> · ${escapeHtml(car.label)}</small>
                </div>
                <div class="rrPauseModalActions">
                  <button type="button" class="rrPauseBtn resume" onclick="window.rrTogglePauseMenu?.(false)">▶ RESUME RACE</button>
                  <button type="button" class="rrPauseBtn mode" onclick="window.rrToggleRaceModeInMatch?.()">
                    🔄 SWITCH MODE (NOW: ${activeRaceMode === 'circuit3d' ? '3D CIRCUIT TRACK' : 'DRAG HIGHWAY SPRINT'})
                  </button>
                  <button type="button" class="rrPauseBtn restart" onclick="window.rrPauseRestart?.()">↻ RESTART RACE</button>
                  <button type="button" class="rrPauseBtn prep" onclick="window.rrOpenPrepareScreen?.()">🗺️ PREPARE / AREA TRACK BRIEFING</button>
                  <button type="button" class="rrPauseBtn garage" onclick="window.rrQuitToTab?.('garage')">🔧 SETUP MY CAR (GARAGE DYNO)</button>
                  <button type="button" class="rrPauseBtn quit" onclick="window.rrReturnToLobby?.()">🚪 QUIT MATCH TO MAIN MENU</button>
                </div>
              </div>
            </div>
          </div>
          <div class="racePedalRow">
            <button class="raceGasPedal raceBrakePedal" type="button" data-rr-control="brake" aria-label="Brake pedal">
              <span class="raceGasHinge"></span>
              <span class="racePedalPressure"><i data-rr-brake-bar style="height:0%"></i></span>
              <span class="raceGasPad">
                <small class="racePedalSub" data-rr-brake-hint>ABS · REV</small>
                <b>BRAKE</b>
                <em class="racePedalKey">◀ HOLD</em>
              </span>
            </button>
            <div class="rrCockpitCenter">
              <div class="rrShiftStrip">
                <div class="rrShiftLeds" data-rr-shift-lights>
                  <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
                </div>
                <div class="rrCockpitReadout">
                  <b class="rrCockpitGear" data-rr-cockpit-gear>G1</b>
                  <span data-rr-cockpit-telemetry>0 KM/H · L3 · 100% GRIP</span>
                </div>
              </div>
              <div class="rrTacticalRow">
                <button class="rrLaneBtn" type="button" data-rr-control="lane-up" title="Steer Lane Up (W / Up)">▲ LANE</button>
                <button class="rrShiftActionBtn" type="button" data-rr-control="shift" data-rr-shift-btn title="Manual Upshift in Sweet-Spot (E / Shift)">⚙️ SHIFT ▲</button>
                <button class="rrLaneBtn" type="button" data-rr-control="lane-down" title="Steer Lane Down (S / Down)">▼ LANE</button>
              </div>
              <button class="rrNitroButton" type="button" data-rr-control="boost" aria-label="Activate Nitro Boost">
                <span class="rrNitroFill" data-rr-boost-fill style="width:45%"></span>
                <span class="rrNitroCopy">
                  <b>⚡ NITRO BOOST</b>
                  <small data-rr-boost-pct>45% READY</small>
                </span>
              </button>
              <div class="rrWorldSynergyPill" title="Active bonuses from your 365 Auto World city & crew">
                <span>★ YOU · ${escapeHtml(car.label)}</span>
                <b data-rr-world-buff>${escapeHtml(buffs.summary)}</b>
              </div>
            </div>
            <button class="raceGasPedal" type="button" data-rr-control="gas" data-guide-target="raceBoost" aria-label="Gas pedal">
              <span class="raceGasHinge"></span>
              <span class="racePedalPressure"><i data-rr-gas-bar style="height:0%"></i></span>
              <span class="raceGasPad">
                <small class="racePedalSub" data-rr-gas-hint>THROTTLE</small>
                <b>GAS</b>
                <em class="racePedalKey">HOLD ▶</em>
              </span>
            </button>
          </div>
        </div>
      </section>
      <div class="roadRunnerEndPanel rrPostRunPanel" hidden data-rr-end-panel></div>
      <section class="racerPage ${activeTab === 'leaderboard' ? 'active' : ''}" data-rr-page="leaderboard"><div data-road-runner-leaderboard></div></section>
      <section class="racerPage ${activeTab === 'garage' ? 'active' : ''}" data-rr-page="garage"><div data-road-runner-garage></div></section>
      <section class="racerPage ${activeTab === 'vehicles' ? 'active' : ''}" data-rr-page="vehicles"><div data-road-runner-vehicles></div></section>
      <section class="racerPage ${activeTab === 'routes' ? 'active' : ''}" data-rr-page="routes"><div data-road-runner-routes></div></section>
      <section class="racerPage ${activeTab === 'missions' ? 'active' : ''}" data-rr-page="missions"><div data-road-runner-missions></div></section>
    </div>
  </section>`;
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function updateHud() {
  if (!game) return;
  publishRoadRunnerAssetState();
  refreshRaceCommand();
  const fuelPct = clamp(Math.floor(game.fuel / game.stats.maxFuel * 100), 0, 100);
  const wearPct = clamp(Math.floor(game.wear / game.stats.wearLimit * 100), 0, 100);
  const nextFuel = nextFuelMeters();
  const kmh = Math.round(game.telemetry.kmh);
  setText('[data-rr-speed]', `${kmh}`);
  setText('[data-rr-route]', game.route?.label || game.stageCode || currentStage().id);
  setText('[data-rr-rpm]', `${Math.round(game.telemetry.rpm)}`);
  const racing = Boolean(document.querySelector('#screen-race.active')) && !game.finished;
  setEngineSound({ rpm: game.telemetry.rpm, throttle: input.gas || game.boostActive, active: racing });
  const sliding = input.brake && game.telemetry.kmh > 18;
  setTireScreech({ active: racing, intensity: sliding ? Math.min(1, game.telemetry.kmh / 80) : 0 });
  const needle = document.querySelector('[data-rr-needle]');
  const idle = game.telemetry.idleRpm || 800;
  const redline = game.telemetry.redlineRpm || 7000;
  const sweep = Math.max(0, Math.min(1, (game.telemetry.rpm - idle) / (redline - idle)));
  if (needle) {
    needle.setAttribute('transform', `rotate(${-110 + sweep * 220} 60 62)`);
  }
  setText('[data-rr-gear]', game.telemetry.gearLabel || 'G1');
  setText('[data-rr-cockpit-gear]', game.telemetry.gearLabel || 'G1');
  const laneNum = Math.round(game.playerLane ?? PVP_PLAYER_LANE) + 1;
  const draftTag = game.draftingRival ? `💨 DRAFT ${Math.round(game.draftCharge || 0)}%` : `LANE ${laneNum}`;
  setText('[data-rr-cockpit-telemetry]', `${kmh} KM/H · ${draftTag} · ${Math.round((game.traction || 1) * 100)}% GRIP`);
  setText('[data-rr-distance]', `${Math.floor(game.distanceM)}m`);
  setText('[data-rr-fuel]', `${fuelPct}% · ${nextFuel}m`);
  setText('[data-rr-wear]', `${wearPct}%`);
  setText('[data-rr-coins]', `${formatSmall(saveData.coins)} +${game.coins}`);
  setText('[data-rr-parts]', `${formatSmall(saveData.parts)} +${game.parts}`);
  setText('[data-rr-tools]', `${formatSmall(saveData.tools || 0)} +${game.tools}`);
  setText('[data-rr-best]', `${formatSmall(saveData.bestDistance)}m`);
  setText('[data-rr-run-coins]', `${game.coins}`);
  setText('[data-rr-run-parts]', `${game.parts}`);
  setText('[data-rr-run-tools]', `${game.tools}`);

  // Shift button sweet-spot state
  const shiftBtn = document.querySelector('[data-rr-shift-btn]');
  const canShiftUp = (game.telemetry?.gear || 1) < 5;
  const inSweetSpot = canShiftUp && sweep >= 0.72 && sweep <= 0.93;
  if (shiftBtn) {
    shiftBtn.classList.toggle('sweet-spot', inSweetSpot);
    shiftBtn.textContent = inSweetSpot ? '🟢 SHIFT NOW! ▲' : canShiftUp ? `⚙️ SHIFT G${(game.telemetry?.gear || 1) + 1} ▲` : '⚙️ MAX GEAR';
  }

  // Route progress bar & live 4-Player PvP Standings
  const routeLen = Math.max(1, game.route?.length || 2400);
  const progressPct = clamp((game.distancePx / routeLen) * 100, 0, 100);
  const progressFill = document.querySelector('[data-rr-progress-fill]');
  if (progressFill) progressFill.style.width = `${progressPct.toFixed(1)}%`;
  const progressCar = document.querySelector('[data-rr-progress-car]');
  if (progressCar) progressCar.style.left = `${clamp(progressPct, 2, 96).toFixed(1)}%`;
  const targetM = game.route?.meters || Math.round(routeLen * 0.15);
  setText('[data-rr-progress-label]', `${Math.floor(game.distanceM)}m / ${targetM}m (${Math.round(progressPct)}%)`);

  const standings = getPvpStandings();
  const playerStanding = standings.find((r) => r.isPlayer) || { rank: 1 };
  const liveRivals = game.liveRivals || [];
  const rivalDotsHtml = liveRivals.map((rival) => {
    const gx = Math.max(0, rival.x - 80);
    const gPct = clamp((gx / routeLen) * 100, 1, 97);
    return `<i class="rrRouteRivalDot" style="left:${gPct.toFixed(1)}%;background:${rival.color}" title="${escapeAttr(rival.name)}"></i>`;
  }).join('');
  const rivalsHost = document.querySelector('[data-rr-progress-rivals]');
  if (rivalsHost && rivalsHost.innerHTML !== rivalDotsHtml) rivalsHost.innerHTML = rivalDotsHtml;

  const rank = playerStanding.rank;
  game.liveRank = rank;
  game.totalRacers = standings.length;
  const ord = rank === 1 ? '1st' : rank === 2 ? '2nd' : rank === 3 ? '3rd' : `${rank}th`;
  setText('[data-rr-rank-pill]', `🏆 ${ord}/${standings.length}`);

  const standingsHost = document.querySelector('[data-rr-pvp-standings]');
  if (standingsHost) {
    const medals = ['🥇', '🥈', '🥉', '4th'];
    const standingsHtml = standings.map((racer, idx) => `
      <div class="rrPvpRacerChip ${racer.isPlayer ? 'is-player' : ''} ${racer.boostActive ? 'is-boosting' : ''}" style="--racer-color:${racer.color}">
        <span class="rrPvpRankNum">${medals[idx] || `${idx + 1}`}</span>
        <img class="rrPvpAvatar" src="${racer.avatar}" alt="" draggable="false">
        <span class="rrPvpRacerInfo">
          <b>${escapeHtml(racer.shortName)}</b>
          <small>${escapeHtml(racer.gapLabel)}</small>
        </span>
      </div>
    `).join('');
    if (standingsHost.dataset.lastHtml !== standingsHtml) {
      standingsHost.innerHTML = standingsHtml;
      standingsHost.dataset.lastHtml = standingsHtml;
    }
  }

  // Shift LEDs & Pedal pressure bars
  const shiftHost = document.querySelector('[data-rr-shift-lights]');
  if (shiftHost) {
    const leds = shiftHost.querySelectorAll('i');
    const activeCount = Math.round(sweep * leds.length);
    leds.forEach((led, idx) => {
      const on = idx < activeCount;
      const tier = idx >= 6 ? 'red' : idx >= 4 ? 'amber' : 'green';
      led.className = on ? `on ${tier}` : '';
    });
  }
  const gasBar = document.querySelector('[data-rr-gas-bar]');
  if (gasBar) gasBar.style.height = `${input.gas ? Math.max(30, Math.round(sweep * 100)) : 0}%`;
  const brakeBar = document.querySelector('[data-rr-brake-bar]');
  if (brakeBar) brakeBar.style.height = `${input.brake ? 100 : 0}%`;

  const playerLaneRound = Math.round(game.playerLanePos ?? PVP_PLAYER_LANE);
  const upcomingHazard = game.hazards?.find((h) => h.x + h.length > game.x && h.x - game.x < 340);
  const inHazardLane = Boolean(upcomingHazard && (!upcomingHazard.lanes || upcomingHazard.lanes.includes(playerLaneRound)));
  if (upcomingHazard && inHazardLane && kmh >= DAMAGE_SPEED_KMH) {
    setText('[data-rr-brake-hint]', '⚠️ BRAKE / STEER!');
  } else if (input.brake && game.speed < -1) {
    setText('[data-rr-brake-hint]', '◀ REVERSE');
  } else {
    setText('[data-rr-brake-hint]', 'ABS · REV');
  }
  setText('[data-rr-gas-hint]', game.boostActive ? '🔥 OVERDRIVE' : inSweetSpot ? '🟢 SHIFT NOW!' : input.gas ? `PULL ${game.telemetry.gearLabel}` : 'THROTTLE');

  // Nitro boost button state
  const boostCharge = clamp(Math.round(game.boostCharge || 0), 0, 100);
  const boostFill = document.querySelector('[data-rr-boost-fill]');
  if (boostFill) boostFill.style.width = `${boostCharge}%`;
  const boostBtn = document.querySelector('[data-rr-control="boost"]');
  if (boostBtn) {
    boostBtn.classList.toggle('ready', boostCharge >= 20 || game.boostActive);
    boostBtn.classList.toggle('active', Boolean(game.boostActive));
  }
  setText('[data-rr-boost-pct]', game.boostActive ? `🔥 BOOSTING ${boostCharge}%` : boostCharge >= 20 ? `${boostCharge}% · TAP BOOST!` : `CHARGING ${boostCharge}%`);

  window.__rrHudState = {
    coins: saveData.coins,
    runCoins: game.coins,
    parts: saveData.parts,
    runParts: game.parts,
    tools: saveData.tools || 0,
    runTools: game.tools,
    fuelPct,
    wearPct,
    nextFuelMeters: nextFuel,
    speedKmh: game.telemetry.kmh,
    rpm: game.telemetry.rpm,
    gear: game.telemetry.gear,
    gearLabel: game.telemetry.gearLabel,
    topSpeedKmh: game.telemetry.topSpeedKmh,
    speedometerMaxKmh: game.telemetry.speedometerMaxKmh,
    rpmMax: game.telemetry.redlineRpm,
    damageThresholdKmh: DAMAGE_SPEED_KMH,
    boostCharge,
    boostActive: Boolean(game.boostActive),
    liveRank: game.liveRank,
    totalRacers: game.totalRacers,
    playerLane: Math.round(game.playerLane ?? PVP_PLAYER_LANE),
    draftCharge: Math.round(game.draftCharge || 0)
  };
}

function refreshPanels() {
  renderMissionPanel();
  renderLeaderboardPanel();
  renderVehiclePanel();
  renderGaragePanel();
  renderRoutesPanel();
}

function nextFuelMeters() {
  if (!game) return 0;
  const next = nextFuelTarget();
  return next ? Math.max(0, routeMeters(game.route, next.x - game.x)) : 0;
}

function nextFuelTarget() {
  if (!game) return null;
  const checkpoint = game.checkpoints.find((item) => !item.used && item.type === 'fuelStation' && item.x > game.x);
  const pickup = game.pickups.find((item) => !item.collected && item.type === 'fuel' && item.x > game.x);
  if (checkpoint && pickup) return checkpoint.x < pickup.x ? checkpoint : pickup;
  return checkpoint || pickup || null;
}

function computeVehiclePr(vehicle = selectedVehicle(), upgrades = saveData.upgrades) {
  const u = normalizeUpgrades(upgrades);
  const upgradeSum = Object.values(u).reduce((a, b) => a + Number(b || 1), 0) - 8;
  const baseScore = (vehicle.speed * 135) + (vehicle.accel * 110) + (vehicle.handling * 75) + (vehicle.fuel * 45) + (vehicle.durability * 55);
  return Math.round(baseScore + upgradeSum * 3.8);
}

function renderMissionPanel() {
  const panel = document.querySelector('[data-road-runner-missions]');
  if (!panel) return;
  const completedCount = (saveData.completedMissions || []).length;
  const totalProg = PROGRESSION_MISSIONS.length;
  const driverRank = completedCount >= 8 ? 'Apex Legend' : completedCount >= 5 ? 'Pro Tour Racer' : completedCount >= 2 ? 'Street Contender' : 'Club Rookie';
  const prog = currentProgressionMission();
  const progPct = prog && game
    ? clamp(Math.round((prog.target ? (game.distanceM / prog.target) : prog.targetParts ? (game.parts / prog.targetParts) : prog.targetHazards ? (game.hazardsCleared / prog.targetHazards) : (game.earnedProgression ? 1 : 0.25)) * 100), 0, 100)
    : 100;
  const progReady = Boolean(prog && game && game.mission && game.mission.key === prog.key && (game.earnedProgression || missionRunMatches(prog)));
  const progHtml = prog
    ? `<div class="racerHubCard rrQuestCard ${progReady ? 'ready' : ''}">
        <div class="rrQuestCardHead">
          <span class="rrQuestBadge gold">CAREER CONTRACT ${completedCount + 1}/${totalProg}</span>
          <span class="rrQuestRewardPill">🪙 +${prog.rewardCoins} · ⚙️ +${prog.rewardParts}</span>
        </div>
        <h4>${prog.label}</h4>
        <p>${prog.description}</p>
        <div class="rrQuestProgressTrack"><div class="rrQuestProgressFill" style="width:${progReady ? 100 : progPct}%"></div></div>
        <div class="rrQuestMetaRow">
          <span>${progReady ? '✓ Ready — Finish Run to Claim!' : `Live Run Progress: ${progPct}%`}</span>
          <button class="btn small primary" onclick="window.rrSetTab?.('drive')">Drive Now ▶</button>
        </div>
      </div>`
    : `<div class="racerHubCard rrQuestCard done"><h4>🏆 All Career Contracts Complete!</h4><p>You have conquered every progression contract in the 365 Cup.</p></div>`;

  const dailyCards = saveData.missions.daily.map((key) => {
    const mission = DAILY_MISSION_POOL.find((m) => m.key === key);
    if (!mission) return '';
    const done = saveData.missions.dailyDone.includes(key);
    const earned = !done && game && game.earnedDaily.has(key);
    const pct = done || earned ? 100 : (game && mission.target ? clamp(Math.round((game.distanceM / mission.target) * 100), 0, 99) : 0);
    return `<div class="racerHubCard rrQuestCard ${done ? 'done' : earned ? 'ready' : ''}">
      <div class="rrQuestCardHead">
        <span class="rrQuestBadge">${done ? '✓ COMPLETED' : 'DAILY SPRINT'}</span>
        <span class="rrQuestRewardPill">🪙 +${mission.rewardCoins}${mission.rewardParts ? ` · ⚙️ +${mission.rewardParts}` : ''}</span>
      </div>
      <h4>${mission.label}</h4>
      <p>${mission.description}</p>
      <div class="rrQuestProgressTrack"><div class="rrQuestProgressFill" style="width:${pct}%"></div></div>
      <div class="rrQuestMetaRow"><span>${done ? 'Reward Collected' : earned ? 'Ready — Finish Run' : `${pct}% in current run`}</span></div>
    </div>`;
  }).join('');

  const weeklyCards = saveData.missions.weekly.map((key) => {
    const mission = WEEKLY_MISSION_POOL.find((m) => m.key === key);
    if (!mission) return '';
    const done = saveData.missions.weeklyDone.includes(key);
    const base = saveData.missions.weeklyBaseline[mission.lifetimeKey] || 0;
    const current = saveData.lifetime[mission.lifetimeKey] || 0;
    const progress = Math.min(mission.target, Math.max(0, current - base));
    const pct = done ? 100 : clamp(Math.round((progress / Math.max(1, mission.target)) * 100), 0, 100);
    return `<div class="racerHubCard rrQuestCard ${done ? 'done' : ''}">
      <div class="rrQuestCardHead">
        <span class="rrQuestBadge purple">${done ? '✓ COMPLETED' : 'WEEKLY TOUR'}</span>
        <span class="rrQuestRewardPill">🪙 +${mission.rewardCoins}${mission.rewardParts ? ` · ⚙️ +${mission.rewardParts}` : ''}</span>
      </div>
      <h4>${mission.label}</h4>
      <p>${mission.description}</p>
      <div class="rrQuestProgressTrack"><div class="rrQuestProgressFill" style="width:${pct}%"></div></div>
      <div class="rrQuestMetaRow"><span>${done ? 'Reward Collected' : `${formatSmall(progress)} / ${formatSmall(mission.target)} (${pct}%)`}</span></div>
    </div>`;
  }).join('');

  panel.innerHTML = `
    <div class="rrDriverLicenseBanner">
      <div>
        <span class="rrQuestBadge gold">DRIVER LICENSE · ${driverRank.toUpperCase()}</span>
        <h4>Career Telemetry &amp; Race Contracts</h4>
      </div>
      <div class="rrDriverLicenseStats">
        <div><b>${formatSmall(saveData.lifetime?.distance || 0)}m</b><small>Driven</small></div>
        <div><b>${saveData.lifetime?.runs || 0}</b><small>Races</small></div>
        <div><b>${completedCount}/${totalProg}</b><small>Contracts</small></div>
      </div>
    </div>
    <div class="rrSubTabNav" role="tablist" aria-label="Contract Categories">
      <button type="button" class="rrSubTabBtn ${activeQuestTab === 'career' ? 'active' : ''}" onclick="window.rrSetQuestTab?.('career')">🏆 CAREER CUP (${completedCount}/${totalProg})</button>
      <button type="button" class="rrSubTabBtn ${activeQuestTab === 'daily' ? 'active' : ''}" onclick="window.rrSetQuestTab?.('daily')">⚡ DAILY (${formatTimeRemaining(nextDailyResetAt())})</button>
      <button type="button" class="rrSubTabBtn ${activeQuestTab === 'weekly' ? 'active' : ''}" onclick="window.rrSetQuestTab?.('weekly')">🌍 WEEKLY (${formatTimeRemaining(nextWeeklyResetAt())})</button>
    </div>
    <div class="racerHubCards rrTabbedQuestDeck">
      ${activeQuestTab === 'career' ? progHtml : activeQuestTab === 'daily' ? dailyCards : weeklyCards}
    </div>
  `;
}

function renderLeaderboardPanel() {
  const panel = document.querySelector('[data-road-runner-leaderboard]');
  if (!panel) return;
  const stage = currentGhostStage();
  const query = leaderboardSearch.trim().toLowerCase();
  const allCandidates = leaderboardCandidates(activeRoute, stage);
  const selectedCandidates = selectedRivalCandidates(activeRoute, stage);
  const selectedIds = selectedCandidates.map((candidate) => candidate.id);
  const playerPr = computeVehiclePr();
  const searched = allCandidates.filter((candidate) => {
    if (!query) return true;
    return `${candidate.name} ${candidate.group} ${candidate.badge}`.toLowerCase().includes(query);
  });
  let tabFiltered = searched;
  if (!query) {
    if (activeRivalTab === 'picked') {
      tabFiltered = searched.filter((c) => selectedIds.includes(c.id));
      if (!tabFiltered.length) tabFiltered = searched.slice(0, 4);
    } else if (activeRivalTab === 'friends') {
      tabFiltered = searched.filter((c) => /friend|club|local/i.test(`${c.id} ${c.group}`)).slice(0, 4);
    } else if (activeRivalTab === 'pro') {
      tabFiltered = searched.filter((c) => !/friend|club|local/i.test(`${c.id} ${c.group}`)).slice(0, 4);
    } else {
      tabFiltered = searched.slice(-4);
    }
  } else {
    tabFiltered = searched.slice(0, 4);
  }
  const selectedHtml = selectedCandidates.length
    ? selectedCandidates.map((candidate) => `<span class="rrSelectedRivalChip"><b>${escapeHtml(candidate.name)}</b><small>${formatRaceTime(candidate.bestTimeMs)} · +15C</small></span>`).join('')
    : '<span class="rrSelectedRivalChip empty"><b>Solo Time Trial</b><small>Pick up to 3 PvP rivals for +45C Win Bounty</small></span>';

  panel.innerHTML = `
    <div class="rrLeaderboardPanel">
      <div class="rrLeaderboardHeader">
        <div>
          <h3 class="racerPageTitle">4-Lane PvP Rivals &amp; Matchmaking (PR ${playerPr})</h3>
        </div>
        <div class="rrLeaderboardTools">
          <button class="btn small primary" onclick="window.setHillGhosts?.('ghost4')">⚔️ Full 3-Rival Grid</button>
          <button class="btn small ${selectedCandidates.length ? 'ghost' : 'gold'}" onclick="window.rrClearRivals?.()" ${selectedCandidates.length ? '' : 'disabled'}>⏱️ Solo</button>
          <button class="btn small gold" onclick="window.rrSetTab?.('drive')">🏁 Race ▶</button>
        </div>
      </div>
      <div class="rrSelectedRivals">${selectedHtml}</div>
      <div class="rrSubTabNav" role="tablist" aria-label="Rival Tiers">
        <button type="button" class="rrSubTabBtn ${activeRivalTab === 'picked' ? 'active' : ''}" onclick="window.rrSetRivalTab?.('picked')">★ ACTIVE GRID (${selectedCandidates.length}/3)</button>
        <button type="button" class="rrSubTabBtn ${activeRivalTab === 'friends' ? 'active' : ''}" onclick="window.rrSetRivalTab?.('friends')">👥 CLUB RIVALS</button>
        <button type="button" class="rrSubTabBtn ${activeRivalTab === 'pro' ? 'active' : ''}" onclick="window.rrSetRivalTab?.('pro')">🏆 PRO CIRCUIT</button>
        <button type="button" class="rrSubTabBtn ${activeRivalTab === 'legends' ? 'active' : ''}" onclick="window.rrSetRivalTab?.('legends')">🔥 APEX LEGENDS</button>
      </div>
      <div class="rrLeaderboardList">
        ${tabFiltered.slice(0, 4).map((candidate, index) => renderLeaderboardCandidate(candidate, index, selectedIds, playerPr)).join('')}
      </div>
    </div>
  `;
}

function renderLeaderboardCandidate(candidate, index, selectedIds, playerPr = 430) {
  const selected = selectedIds.includes(candidate.id);
  const atLimit = !selected && selectedIds.length >= MAX_SELECTED_RIVALS;
  const vehicle = VEHICLES[candidate.carKey]?.label || candidate.carKey;
  const assetKey = VEHICLES[candidate.carKey]?.asset || candidate.carKey;
  const carImg = RACER_VEHICLE_MULTIVIEW_ASSETS[assetKey]?.iso || ASSET_PATHS[assetKey] || ASSET_PATHS.greenCompact;
  const rank = index + 1;
  const rivalPr = candidate.pr || 430;
  const diff = playerPr - rivalPr;
  const matchupTag = diff >= 15 ? '🟢 Favored' : diff <= -15 ? '🔥 High Bounty' : '⚖️ Even Match';
  return `
    <article class="rrLeaderboardRow ${selected ? 'selected' : ''}">
      <div class="rrLeaderboardRank">#${rank}</div>
      <img class="rrLeaderboardAvatar" src="${carImg}" alt="" draggable="false">
      <div class="rrLeaderboardCopy">
        <div class="rrLeaderboardName"><b>${escapeHtml(candidate.name)}</b><span>${escapeHtml(candidate.group)} · ${matchupTag}</span></div>
        <small>${escapeHtml(vehicle)} · ${escapeHtml(candidate.badge)}</small>
      </div>
      <div class="rrLeaderboardTime"><b>${formatRaceTime(candidate.bestTimeMs)}</b><span>🪙 +15C Bounty</span></div>
      <button class="btn small ${selected ? 'gold' : atLimit ? 'ghost' : 'primary'}" onclick="window.rrToggleRival?.('${candidate.id}')" ${atLimit ? 'disabled' : ''}>${selected ? '✓ Picked' : atLimit ? 'Max 3' : 'Race VS'}</button>
    </article>
  `;
}

function renderVehiclePanel() {
  const panel = document.querySelector('[data-road-runner-vehicles]');
  if (!panel) return;
  const filterBar = VEHICLE_FILTERS.map((key) => `<button class="btn ${activeVehicleFilter === key ? 'primary' : 'ghost'}" onclick="window.rrSetVehicleFilter?.('${key}')">${key === 'all' ? 'All (24)' : key.charAt(0).toUpperCase() + key.slice(1)}</button>`).join('');
  const viewModes = [
    ['iso', '📐 3/4'],
    ['side', '🏎️ Side'],
    ['front', '🚘 Front'],
    ['rear', '🚨 Rear'],
    ['top', '🛰️ Top'],
    ['wheel', '🛞 Wheel']
  ];
  const viewBar = viewModes.map(([vKey, vLabel]) => `<button type="button" class="btn small ${activeShowroomView === vKey ? 'gold' : 'ghost'}" onclick="window.rrSetShowroomView?.('${vKey}')">${vLabel}</button>`).join('');
  const filteredEntries = Object.entries(VEHICLES).filter(([, item]) => activeVehicleFilter === 'all' || item.cls === activeVehicleFilter);
  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  activeDealershipPage = clamp(activeDealershipPage, 0, totalPages - 1);
  const pageSlice = filteredEntries.slice(activeDealershipPage * pageSize, (activeDealershipPage + 1) * pageSize);
  const cards = pageSlice.map(([key, item]) => vehicleCard(key, item)).join('');
  const pagerHtml = totalPages > 1 ? `
    <div class="rrPagerStrip">
      <button type="button" class="rrPagerBtn" onclick="window.rrStepDealershipPage?.(-1)">◀ PREV</button>
      <span class="rrPagerIndicator">BAY ${activeDealershipPage + 1} / ${totalPages}</span>
      <button type="button" class="rrPagerBtn" onclick="window.rrStepDealershipPage?.(1)">NEXT ▶</button>
    </div>
  ` : '';
  panel.innerHTML = `
    <div class="rrDealershipHeaderRow">
      <h3 class="racerPageTitle">365 Dealership (${saveData.unlockedVehicles.length}/${Object.keys(VEHICLES).length} Owned)</h3>
      <div class="rrDealershipAngleBar" role="group" aria-label="Showroom Inspection Angle">${viewBar}</div>
      ${pagerHtml}
    </div>
    <div class="roadRunnerModeGrid">${filterBar}</div>
    <div class="roadRunnerVehicleGrid">${cards}</div>
  `;
}

function vehicleCard(key, item) {
  const unlocked = saveData.unlockedVehicles.includes(key);
  const selected = saveData.selectedVehicle === key;
  const canUnlock = saveData.coins >= item.unlock.coins && saveData.parts >= item.unlock.parts;
  const action = unlocked ? `window.selectRoadRunnerVehicle?.('${key}')` : `window.unlockRoadRunnerVehicle?.('${key}')`;
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[item.asset];
  const heroImg = mv?.[activeShowroomView] || mv?.iso || ASSET_PATHS[item.asset];
  const spec3d = getTrueVehicleSpec(key);
  const pr = computeVehiclePr(item);
  const spdPct = clamp(Math.round((item.speed / 1.48) * 100), 25, 100);
  const accPct = clamp(Math.round((item.accel / 1.42) * 100), 25, 100);
  const hndPct = clamp(Math.round((item.handling / 1.42) * 100), 25, 100);
  const durPct = clamp(Math.round((item.durability / 1.55) * 100), 25, 100);
  return `<div class="roadRunnerVehicleCard ${selected ? 'selected' : ''}" data-view-mode="${activeShowroomView}">
    <div class="rrShowroomCardTop">
      <span class="rrShowroomClassBadge">${item.cls.toUpperCase()} · ${escapeHtml(spec3d.modelCode)}</span>
      <span class="rrShowroomPrBadge">PR ${pr}</span>
    </div>
    <div class="vehicleThumb">${heroImg ? `<img class="racerVehicleSprite view-${activeShowroomView}" src="${heroImg}" alt="${escapeAttr(item.label)}" loading="lazy" draggable="false">` : ''}</div>
    <h4>${item.label}</h4>
    <div class="rrShowroomBars">
      <div><span>SPD</span><i style="--bar-w:${spdPct}%"></i><b>${Math.round(item.speed * 165)}</b></div>
      <div><span>ACC</span><i style="--bar-w:${accPct}%"></i><b>${item.accel.toFixed(2)}x</b></div>
      <div><span>GRP</span><i style="--bar-w:${hndPct}%"></i><b>${item.handling.toFixed(2)}x</b></div>
      <div><span>DUR</span><i style="--bar-w:${durPct}%"></i><b>${item.durability.toFixed(2)}x</b></div>
    </div>
    <button class="btn ${selected ? 'gold' : unlocked || canUnlock ? 'primary' : 'ghost'}" ${selected || (!unlocked && !canUnlock) ? 'disabled' : ''} onclick="${action}">${selected ? '✓ Active Car' : unlocked ? 'Select Car' : canUnlock ? `Unlock ${formatSmall(item.unlock.coins)}C · ${item.unlock.parts}P` : `Locked (${formatSmall(item.unlock.coins)}C · ${item.unlock.parts}P)`}</button>
  </div>`;
}

let mapLayer = 'countries';
let selectedCityId = 'manila';
let mapNotice = '';
let citySheet = '';
let areaOpen = false;
let selectedRegion = '';
let legendOpen = false;
let areaLegendOpen = false;
const mapView = { scale: 1, x: 0, y: 0 };

function stagesForCity(cityId) {
  return mainStages().filter((stage) => stage.cityId === cityId);
}

function cityById(cityId) {
  return PH_CITIES.find((city) => city.id === cityId) || PH_CITIES[0];
}

function ownsVehicle(need) {
  const owned = saveData.unlockedVehicles || [];
  if (!need) return true;
  if (need.vehicle) return owned.includes(need.vehicle);
  if (need.class) return owned.some((key) => VEHICLES[key]?.cls === need.class);
  return true;
}

function needLabel(city) {
  if (city.need?.vehicle) return VEHICLES[city.need.vehicle]?.label || 'a special vehicle';
  if (city.need?.class) return `${city.need.class} vehicle`;
  return 'Starter Hatchback';
}

function cheapestForNeed(need) {
  if (!need) return null;
  if (need.vehicle) return VEHICLES[need.vehicle] || null;
  return Object.values(VEHICLES).filter((item) => item.cls === need.class).sort((a, b) => a.unlock.coins - b.unlock.coins)[0] || null;
}

function vehicleNeedLink(need, label) {
  if (!need || ownsVehicle(need)) return '';
  const car = cheapestForNeed(need);
  const filter = need.class || car?.cls || 'all';
  const cost = car ? `${car.unlock.coins} coins` : '';
  return `<button type="button" class="needLink" onclick="window.rrGoVehicle?.('${filter}')">Get ${label}${cost ? ` · ${cost}` : ''}</button>`;
}

function carsForNeed(city) {
  if (city.need?.vehicle) return [VEHICLES[city.need.vehicle]?.label || 'Special vehicle'];
  const cls = city.need?.class;
  if (!cls) return ['Starter Hatchback'];
  return Object.values(VEHICLES).filter((item) => item.cls === cls).map((item) => item.label);
}

function difficultyMark(level) {
  const count = { Easy: 1, Medium: 2, Hard: 3, Expert: 4 }[level] || 1;
  const stars = [1, 2, 3, 4].map((n) => `<i class="${n <= count ? 'on' : ''}">★</i>`).join('');
  return `<span class="diffStars" aria-label="${level}, ${count} of 4">${stars}</span>`;
}

function cityProgressDone(cityId) {
  return stagesForCity(cityId).some((stage) => Number(saveData.stageProgress?.stars?.[stage.id] || 0) > 0);
}

function cityOpen(city) {
  if (!city || city.id === 'manila') return true;
  const parentReady = !city.after || cityProgressDone(city.after);
  return parentReady && ownsVehicle(city.need);
}

function cityLockReason(city) {
  const reasons = [];
  if (city.after && !cityProgressDone(city.after)) reasons.push(`Finish a race in ${cityById(city.after).name}`);
  if (!ownsVehicle(city.need)) reasons.push(city.need?.vehicle ? `Unlock ${needLabel(city)}` : `Unlock a ${needLabel(city)}`);
  return reasons.join('. ');
}

function cityState(city) {
  const list = stagesForCity(city.id);
  const stars = list.map((stage) => Number(saveData.stageProgress?.stars?.[stage.id] || 0));
  if (list.length && stars.every((count) => count > 0)) return 'cleared';
  if (list.some((stage) => stage.id === saveData.stageProgress?.current)) return 'current';
  if (cityOpen(city)) return 'open';
  return 'locked';
}

function mapZoomHtml(inner) {
  return `<div class="mapZoom" data-map-zoom><div class="mapZoomTools"><button type="button" onclick="window.rrMapZoom?.(1)" aria-label="Zoom in">+</button><button type="button" onclick="window.rrMapZoom?.(-1)" aria-label="Zoom out">−</button><button type="button" onclick="window.rrMapZoom?.(0)" aria-label="Reset zoom">1:1</button></div><div class="mapZoomStage">${inner}</div></div>`;
}

const REGION_LOOK = {
  ilocos: { color: '#d97706', x: 40, y: 28 },
  car: { color: '#16a34a', x: 45, y: 27 },
  cagayan: { color: '#2563eb', x: 52, y: 26 },
  central: { color: '#dc2626', x: 43, y: 39 },
  calabarzon: { color: '#ca8a04', x: 44, y: 48 },
  mimaropa: { color: '#ea580c', x: 20, y: 68 },
  bicol: { color: '#65a30d', x: 60, y: 51 },
  westvis: { color: '#7c3aed', x: 48, y: 64 },
  negros: { color: '#f97316', x: 54, y: 70 },
  centralvis: { color: '#e11d48', x: 60, y: 68 },
  eastvis: { color: '#ca8a04', x: 71, y: 63 },
  zambo: { color: '#059669', x: 48, y: 82 },
  northmin: { color: '#d97706', x: 63, y: 77 },
  caraga: { color: '#0284c7', x: 77, y: 75 },
  davao: { color: '#b91c1c', x: 78, y: 85 },
  soccsksargen: { color: '#a16207', x: 66, y: 88 },
  barmm: { color: '#db2777', x: 39, y: 93 },
  ncr: { color: '#eab308', ink: '#10283c', x: 33, y: 45 }
};

function regionRings(d) {
  const rings = [];
  let ring = [];
  String(d).split(/(?=[MLZ])/).forEach((chunk) => {
    if (chunk[0] === 'Z') {
      if (ring.length) rings.push(ring);
      ring = [];
      return;
    }
    chunk.slice(1).trim().split(/\s+/).filter(Boolean).forEach((pair) => {
      const [x, y] = pair.split(',').map(Number);
      if (Number.isFinite(x) && Number.isFinite(y)) ring.push({ x, y });
    });
  });
  if (ring.length) rings.push(ring);
  return rings;
}

function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    const crosses = (a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / ((b.y - a.y) || 1e-6) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function landRings(d) {
  const rings = [];
  String(d).split(/[MZ]/).forEach((part) => {
    const points = part.trim().replace(/^L\s*/, '').split(/\s*L\s*/).filter(Boolean).map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return { x, y };
    }).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length > 2) rings.push(points);
  });
  return rings;
}

function regionAt(x, y) {
  for (let index = PH_LAND.length - 1; index >= 0; index -= 1) {
    const shape = PH_LAND[index];
    const inside = landRings(shape.d).reduce((hits, ring) => hits + (pointInRing(x, y, ring) ? 1 : 0), 0);
    if (inside % 2 === 1) return shape.region;
  }
  return '';
}

function regionLevel(region) {
  const order = ['Easy', 'Medium', 'Hard', 'Expert'];
  const levels = region.cities.map((id) => cityById(id)?.difficulty || 'Easy');
  return levels.sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] || 'Easy';
}

const AREA_ORDER = ['ncr', 'calabarzon', 'central', 'mimaropa', 'bicol', 'ilocos', 'car', 'cagayan', 'westvis', 'negros', 'centralvis', 'eastvis', 'zambo', 'northmin', 'barmm', 'soccsksargen', 'davao', 'caraga'];

function areaNumber(id) {
  const index = AREA_ORDER.indexOf(id);
  return index < 0 ? 0 : index + 1;
}

function areaByNumber(number) {
  return PH_REGIONS.find((item) => item.id === AREA_ORDER[number - 1]);
}

function areaHasClear(region) {
  return Boolean(region && region.cities.some((id) => cityProgressDone(id)));
}

function areaGate(region) {
  const number = areaNumber(region.id);
  if (number <= 1) return { open: true, need: null };
  const need = areaByNumber(number - 1);
  return { open: areaHasClear(need), need };
}

function renderPhilippinesMap() {
  const region = PH_REGIONS.find((item) => item.id === selectedRegion);
  const lands = PH_LAND.map((shape) => {
    const on = shape.region === selectedRegion;
    return `<path class="phLand ${on ? 'on' : ''}" data-region="${shape.region}" stroke-width="${on ? '0.32' : '0.16'}" d="${shape.d}"></path>`;
  }).join('');
  const names = PH_REGIONS.filter((item) => item.id !== 'ncr').map((item) => {
    const places = item.cities.map((id) => cityById(id)).filter(Boolean);
    if (!places.length) return '';
    const x = places.reduce((sum, city) => sum + city.spot.x, 0) / places.length;
    const y = places.reduce((sum, city) => sum + city.spot.y, 0) / places.length;
    return `<span class="phRegionName${item.id === selectedRegion ? ' on' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${item.name}</span>`;
  }).join('');
  const dots = region ? region.cities.map((id) => {
    const city = cityById(id);
    return `<button type="button" class="phPin ${cityState(city)}" data-city="${city.id}" style="left:${city.spot.x}%;top:${city.spot.y}%" aria-label="${city.name}" onclick="window.enterPhCity?.('${city.id}')"><i></i></button>`;
  }).join('') : '';
  const legend = AREA_ORDER.map((id) => {
    const item = PH_REGIONS.find((region) => region.id === id);
    const level = regionLevel(item);
    const gate = areaGate(item);
    return `<button type="button" class="${item.id === selectedRegion ? 'on' : ''}" onclick="window.rrPickRegion?.('${item.id}')"><span class="num">${areaNumber(id)}</span><b>${item.name}</b>${difficultyMark(level)}<small>${gate.open ? level : 'Locked'}</small></button>`;
  }).join('');
  const popup = legendOpen ? `<div class="legendPop" role="dialog" aria-label="Regions"><div class="legendPopHead"><b>Regions</b><button type="button" onclick="window.rrToggleLegend?.()">Close</button></div><div class="phLegend">${legend}</div></div>` : '';
  const cards = region ? `<div class="areaCards"><div class="areaCardGrid">${region.cities.map((id) => {
    const city = cityById(id);
    const state = cityState(city);
    return `<button type="button" class="areaCard ${state}" onclick="window.enterPhCity?.('${city.id}')"><b>${city.name}</b><small>${city.province}</small>${difficultyMark(city.difficulty)}<em>${state === 'locked' ? cityLockReason(city) : needLabel(city)}</em></button>`;
  }).join('')}</div></div>` : '';
  const metro = `<button type="button" class="metroChip" style="left:42.6%;top:40.1%" onclick="window.rrOpenMetro?.()">1 Manila</button>`;
  const next = nextStopSpot();
  const marker = next ? nextCarHtml(next.x, next.y) : '';
  const map = mapZoomHtml(`<div class="highwayMap phCountryMap"><img class="highwayArt" draggable="false" src="${PH_MAP}" alt="Map of the Philippines"><svg class="phRegions" viewBox="0 0 100 100" preserveAspectRatio="none">${lands}</svg>${names}${metro}${dots}${marker}</div>`);
  const sheet = !areaOpen && citySheet ? citySheetHtml(cityById(citySheet)) : '';
  const area = areaOpen && region ? renderAreaPopup(region) : '';
  return `<div class="phMapWrap"><button type="button" class="legendBtn ${legendOpen ? 'on' : ''}" onclick="window.rrToggleLegend?.()">Regions</button>${popup}${map}${sheet}${area}</div>${cards}`;
}

window.rrToggleLegend = () => {
  legendOpen = !legendOpen;
  renderRoutesPanel();
};

window.rrToggleAreaLegend = () => {
  areaLegendOpen = !areaLegendOpen;
  renderRoutesPanel();
};

window.rrOpenMetro = () => {
  selectedRegion = 'ncr';
  areaOpen = true;
  citySheet = '';
  mapNotice = '';
  renderRoutesPanel();
};

window.rrPickRegion = (id) => {
  legendOpen = false;
  window.rrSelectRegion(id, true);
};

function focusMapOnRegion(id) {
  const region = PH_REGIONS.find((item) => item.id === id);
  const cities = region?.cities.map((cityId) => cityById(cityId)).filter(Boolean) || [];
  if (!cities.length) return;
  const look = {
    x: cities.reduce((sum, city) => sum + city.spot.x, 0) / cities.length,
    y: cities.reduce((sum, city) => sum + city.spot.y, 0) / cities.length
  };
  requestAnimationFrame(() => {
    const view = document.querySelector('[data-map-zoom]');
    const map = view?.querySelector('.phCountryMap');
    const stage = view?.querySelector('.mapZoomStage');
    if (!view || !map || !stage) return;
    const scale = 1.65;
    mapView.scale = scale;
    mapView.x = view.clientWidth / 2 - (look.x / 100) * map.offsetWidth * scale;
    mapView.y = view.clientHeight / 2 - (look.y / 100) * map.offsetHeight * scale;
    applyMapView(stage);
  });
}

window.rrSelectRegion = (id, keep) => {
  const next = !keep && selectedRegion === id && areaOpen ? '' : id;
  selectedRegion = next;
  areaOpen = Boolean(next);
  if (!next) citySheet = '';
  mapView.scale = 1;
  mapView.x = 0;
  mapView.y = 0;
  mapNotice = '';
  renderRoutesPanel();
};

window.rrCloseArea = () => {
  areaOpen = false;
  areaLegendOpen = false;
  citySheet = '';
  mapView.scale = 1;
  mapView.x = 0;
  mapView.y = 0;
  renderRoutesPanel();
};

function regionFrame(id) {
  let minX = 100;
  let minY = 100;
  let maxX = 0;
  let maxY = 0;
  PH_LAND.filter((shape) => shape.region === id).forEach((shape) => {
    landRings(shape.d).forEach((ring) => ring.forEach((point) => {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }));
  });
  const region = PH_REGIONS.find((item) => item.id === id);
  (region?.cities || []).forEach((cityId) => {
    const city = cityById(cityId);
    minX = Math.min(minX, city.spot.x);
    minY = Math.min(minY, city.spot.y);
    maxX = Math.max(maxX, city.spot.x);
    maxY = Math.max(maxY, city.spot.y);
  });
  if (!(maxX > minX && maxY > minY)) return { minX: 0, minY: 0, spanX: 100, spanY: 100 };
  const padX = Math.max(1.4, (maxX - minX) * 0.22);
  const padY = Math.max(1.4, (maxY - minY) * 0.22);
  minX = Math.max(0, minX - padX);
  minY = Math.max(0, minY - padY);
  maxX = Math.min(100, maxX + padX);
  maxY = Math.min(100, maxY + padY);
  return { minX, minY, spanX: maxX - minX, spanY: maxY - minY };
}

function renderAreaPopup(region) {
  const number = areaNumber(region.id);
  const level = regionLevel(region);
  const gate = areaGate(region);
  const title = region.name;
  const count = region.id === 'ncr' ? METRO_PLACES.length : region.cities.length;
  const head = `<div class="areaHead"><button type="button" onclick="window.rrCloseArea?.()">Map</button><button type="button" class="areaStep" onclick="window.rrStepRegion?.(-1)" aria-label="Previous area">‹</button><div><b>Area ${number} · ${title}</b><small>${count} ${count === 1 ? 'city' : 'cities'} · ${level}</small></div><button type="button" class="areaStep" onclick="window.rrStepRegion?.(1)" aria-label="Next area">›</button></div>`;
  const board = renderRegionBoard(region);
  const legend = areaLegendOpen ? `<div class="legendPop areaLegendPop" role="dialog" aria-label="Legend"><div class="legendPopHead"><b>Legend</b><button type="button" onclick="window.rrToggleAreaLegend?.()">Close</button></div><ul class="areaLegendList"><li class="legendHead">Cities here</li>${board.legend}<li class="legendHead">All areas</li>${countryStatusLegend()}</ul></div>` : '';
  const lock = gate.open
    ? `<div class="areaLock"><b>Area ${number}</b><span>${level}</span><em class="ready">Unlocked</em></div>`
    : `<div class="areaLock"><b>Area ${number}</b><span>${level}</span><em class="missing">Locked</em><button type="button" onclick="window.rrSelectRegion?.('${gate.need.id}', true)">Finish Area ${number - 1} · ${gate.need.name}</button></div>`;
  const sheet = citySheet?.startsWith('metro:') ? metroStageSheet(citySheet.slice(6)) : citySheet ? citySheetHtml(cityById(citySheet)) : '';
  return `<div class="areaPop" role="dialog" aria-label="${title}" style="position:fixed;top:8px;bottom:8px;left:50%;transform:translateX(-50%);width:min(440px,calc(100% - 16px));z-index:80;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:#083044;color:#10283c">${head}<div class="areaFit"><div class="areaTools"><button type="button" class="legendBtn ${areaLegendOpen ? 'on' : ''}" onclick="window.rrToggleAreaLegend?.()">Legend</button>${lock}</div>${legend}${board.map}</div>${sheet}</div>`;
}

const AREA_FILLS = ['#f0b429', '#7bc142', '#f28b30', '#e35d5d', '#5aa6e0', '#c6d64a', '#d98ad0', '#efc14a'];

function mapPoint(x, y) {
  return [x * 9.2, y * 15.29];
}

function pixelToLonLat(px, py) {
  const cos = Math.cos(12.8 * Math.PI / 180);
  const scale = 920 / ((126.95 - 116.55) * cos);
  return [116.55 + px / (cos * scale), 21.25 - py / scale];
}

function lonLatToPixel(lon, lat) {
  const cos = Math.cos(12.8 * Math.PI / 180);
  const scale = 920 / ((126.95 - 116.55) * cos);
  return [(lon - 116.55) * cos * scale, (21.25 - lat) * scale];
}

function satelliteUrl(minX, minY, maxX, maxY) {
  const [lonA, latA] = pixelToLonLat(minX, minY);
  const [lonB, latB] = pixelToLonLat(maxX, maxY);
  const minLon = Math.min(lonA, lonB);
  const maxLon = Math.max(lonA, lonB);
  const minLat = Math.min(latA, latB);
  const maxLat = Math.max(latA, latB);
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const longSide = Math.max(spanX, spanY);
  const width = Math.max(64, Math.round(960 * spanX / longSide));
  const height = Math.max(64, Math.round(960 * spanY / longSide));
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${minLon},${minLat},${maxLon},${maxLat}&bboxSR=4326&size=${width},${height}&format=jpg&f=image`;
}

function vectorPath(d) {
  return String(d).replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => {
    const [px, py] = mapPoint(Number(x), Number(y));
    return `${px.toFixed(2)},${py.toFixed(2)}`;
  });
}

function renderRegionBoard(regions) {
  const list = Array.isArray(regions) ? regions : [regions];
  const ids = new Set(list.map((item) => item.id));
  const metroFill = { central: '#e25b5b', ncr: '#f0b429', calabarzon: '#6fbe4a' };
  const shapes = PH_LAND.filter((shape) => ids.has(shape.region));
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const lands = shapes.map((shape, index) => {
    const d = vectorPath(shape.d);
    const points = [...d.matchAll(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g)].map((match) => [Number(match[1]), Number(match[2])]);
    points.forEach(([x, y]) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    });
    const fill = list.length > 1 ? (metroFill[shape.region] || AREA_FILLS[index % AREA_FILLS.length]) : AREA_FILLS[index % AREA_FILLS.length];
    const cx = points.reduce((sum, point) => sum + point[0], 0) / (points.length || 1);
    const cy = points.reduce((sum, point) => sum + point[1], 0) / (points.length || 1);
    return { d, fill, cx, cy, region: shape.region };
  });
  if (!Number.isFinite(minX)) return { map: '', legend: '' };
  const padX = Math.max(8, (maxX - minX) * 0.14);
  const padY = Math.max(8, (maxY - minY) * 0.14);
  minX -= padX;
  minY -= padY;
  maxX += padX;
  maxY += padY;
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const photo = satelliteUrl(minX, minY, maxX, maxY);
  const paths = lands.map((shape) => `<path fill="${shape.fill}" fill-opacity="0.34" stroke="#fff" stroke-width="2.4" vector-effect="non-scaling-stroke" fill-rule="evenodd" d="${shape.d}"></path>`).join('');
  const metro = list.length === 1 && list[0].id === 'ncr';
  const sources = metro
    ? METRO_PLACES.map((place) => {
      const stage = STAGE_WORLDS.find((item) => item.id === place.id);
      const [px, py] = lonLatToPixel(place.lon, place.lat);
      return { id: place.id, name: stage?.name || 'Manila', px, py, metro: true };
    })
    : list.flatMap((item) => item.cities).map((id) => {
      const city = cityById(id);
      const [px, py] = mapPoint(city.spot.x, city.spot.y);
      return { id: city.id, name: city.name, px, py, city, metro: false };
    });
  const placed = [];
  const gap = sources.length > 8 ? 5.5 : 8;
  sources.forEach((source) => {
    const origin = { x: ((source.px - minX) / spanX) * 100, y: ((source.py - minY) / spanY) * 100 };
    let x = origin.x;
    let y = origin.y;
    for (let step = 0; step < 16; step += 1) {
      const clash = placed.some((other) => Math.hypot(other.x - x, other.y - y) < gap);
      if (!clash) break;
      const angle = step * 0.85;
      const dist = gap + step;
      x = Math.max(4, Math.min(96, origin.x + Math.cos(angle) * dist));
      y = Math.max(4, Math.min(96, origin.y + Math.sin(angle) * dist));
    }
    placed.push({ ...source, x, y, origin });
  });
  const leaders = placed.filter((pin) => Math.hypot(pin.x - pin.origin.x, pin.y - pin.origin.y) > 2).map((pin) => {
    const x2 = minX + (pin.x / 100) * spanX;
    const y2 = minY + (pin.y / 100) * spanY;
    return `<line x1="${pin.px}" y1="${pin.py}" x2="${x2}" y2="${y2}" stroke="#ffe27a" stroke-width="1.4" vector-effect="non-scaling-stroke"></line>`;
  }).join('');
  const pins = placed.map((pin) => {
    const action = pin.metro ? `window.rrOpenMetroStage?.('${pin.id}')` : `window.enterPhCity?.('${pin.id}')`;
    const state = pin.metro ? '' : cityState(pin.city);
    return `<button type="button" class="phPin ${state}" style="left:${pin.x}%;top:${pin.y}%" onclick="${action}"><i></i><b>${pin.name}</b></button>`;
  }).join('');
  const goal = nextStop();
  const here = placed.find((pin) => (pin.metro ? pin.id === goal?.id : pin.id === goal?.cityId));
  const marker = here ? nextCarHtml(here.x, here.y) : '';
  const legendItems = areaStatusLegend(list);
  const map = `<div class="areaBoard" style="--ratio:${spanX / spanY}"><svg class="areaVector" viewBox="${minX} ${minY} ${spanX} ${spanY}" preserveAspectRatio="none"><image href="${photo}" xlink:href="${photo}" x="${minX}" y="${minY}" width="${spanX}" height="${spanY}" preserveAspectRatio="none"></image>${paths}${leaders}</svg>${pins}${marker}</div>`;
  return { map, legend: legendItems };
}

function areaStatusLegend(list) {
  if (list.length === 1 && list[0].id === 'ncr') {
    return STAGE_WORLDS.map((world) => {
      const face = MANILA_FACE[world.id] || { level: 'Easy' };
      const stars = Number(saveData.stageProgress?.stars?.[world.id] || 0);
      const open = stageUnlocked(world.id);
      const status = stars ? `${stars}★ cleared` : open ? 'Open' : 'Locked';
      return `<li><button type="button" class="needLink" onclick="window.rrOpenMetroStage?.('${world.id}')"><b>${world.name}</b></button><em class="${open ? 'ready' : 'missing'}">${face.level} · ${status}</em>${open ? '' : metroNeeds(world.id)}</li>`;
    }).join('');
  }
  return list.flatMap((region) => region.cities.map((id) => {
    const city = cityById(id);
    const state = cityState(city);
    const open = state !== 'locked';
    const status = state === 'cleared' ? 'Cleared' : state === 'current' ? 'Current' : open ? 'Open' : 'Locked';
    return `<li><button type="button" class="needLink" onclick="window.enterPhCity?.('${city.id}')"><b>${city.name}</b></button><em class="${open ? 'ready' : 'missing'}">${city.difficulty} · ${status}</em>${open ? '' : cityNeeds(city)}</li>`;
  })).join('');
}

function countryStatusLegend() {
  return AREA_ORDER.map((id) => {
    const region = PH_REGIONS.find((item) => item.id === id);
    const gate = areaGate(region);
    const number = areaNumber(id);
    const need = gate.open ? '' : `<button type="button" class="needLink" onclick="window.rrSelectRegion?.('${gate.need.id}', true)">Finish Area ${number - 1} · ${gate.need.name}</button>`;
    return `<li><button type="button" class="needLink" onclick="window.rrSelectRegion?.('${id}', true)"><b>${number}. ${region.name}</b></button><em class="${gate.open ? 'ready' : 'missing'}">${regionLevel(region)} · ${gate.open ? 'Open' : 'Locked'}</em>${need}</li>`;
  }).join('');
}

function renderManilaBoard() {
  const stages = [...stagesForCity('manila'), ...secretStages()];
  const progress = saveData.stageProgress || { current: '1', stars: {} };
  const nodes = stages.map((stage) => {
    const stars = Number(progress.stars?.[stage.id] || 0);
    const unlocked = stageUnlocked(stage.id);
    const state = stage.id === progress.current ? 'current' : stars ? 'cleared' : unlocked ? 'open' : 'locked';
    const label = stage.secret ? 'Garage' : stage.name;
    return `<button type="button" class="areaNode ${state}" style="left:${stage.spot.x}%;top:${stage.spot.y}%" ${unlocked ? '' : 'disabled'} onclick="window.selectStage?.('${stage.id}')"><b>${label}</b></button>`;
  }).join('');
  return `<div class="areaBoard manilaBoard" style="--ratio:${960 / 1729}"><img draggable="false" alt="Metro Manila" src="${MAP_ART}">${nodes}</div>`;
}

window.rrStepRegion = (dir) => {
  const index = Math.max(0, AREA_ORDER.indexOf(selectedRegion));
  const next = AREA_ORDER[(index + dir + AREA_ORDER.length) % AREA_ORDER.length];
  window.rrSelectRegion(next, true);
};

function renderCityMissions(cityId) {
  const city = cityById(cityId);
  const rows = stagesForCity(city.id).map((stage) => {
    const stars = Number(saveData.stageProgress?.stars?.[stage.id] || 0);
    const unlocked = stageUnlocked(stage.id);
    const mark = unlocked ? raceStartBadge(stars) : '<small>Locked</small>';
    return `<button type="button" class="cityMission ${unlocked ? 'raceGo' : 'locked'}" ${unlocked ? '' : 'disabled'} onclick="window.selectStage?.('${stage.id}')"><b>${stage.landmark}</b>${mark}</button>`;
  }).join('');
  const ready = ownsVehicle(city.need);
  return `<div class="cityMissions"><button type="button" class="mapBack" onclick="window.rrMapLayer?.('cities')">Back to the Philippines</button><h3>${city.name}</h3><div class="cityReq">${difficultyMark(city.difficulty)}<b>${city.difficulty}</b><small class="${ready ? 'ready' : 'missing'}">${ready ? 'Car ready' : 'Car locked'}: ${carsForNeed(city).join(', ')}</small></div><div class="cityMissionList">${rows}</div></div>`;
}

function renderManilaMap() {
  const stages = [...stagesForCity('manila'), ...secretStages()];
  const progress = saveData.stageProgress || { current: '1', stars: {} };
  const currentId = progress.current || '1';
  const road = 'M 58 12 L 32 23 L 28 33 L 15 32 L 56 34 L 82 40 L 28 48 L 54 49 L 50 56 L 70 58 L 46 63 L 34 67 L 64 66 L 60 74 L 42 80 L 32 88 L 48 93';
  const nodes = stages.map((stage) => {
    const stars = Number(progress.stars?.[stage.id] || 0);
    const unlocked = stageUnlocked(stage.id);
    const state = stage.id === currentId ? 'current' : stars ? 'cleared' : unlocked ? 'open' : 'locked';
    const starRow = [1, 2, 3].map((n) => `<i class="${n <= stars ? 'on' : ''}">★</i>`).join('');
    const label = stage.secret ? 'Garage' : stage.name;
    const level = stage.secret ? 'Expert' : stage.level || 'Easy';
    const car = stage.secret ? 'Tuned car' : stage.car || 'Starter Hatchback';
    const title = stage.secret && !unlocked ? 'Need 3 stars on every stage and engine, tires, suspension, and transmission at level 3' : `${stage.name} · ${level} · ${car}`;
    return `<button type="button" class="hillNode ${stage.secret ? 'secret' : ''} ${state}" style="left:${stage.spot.x}%;top:${stage.spot.y}%" title="${title}" ${unlocked ? '' : 'disabled'} onclick="window.selectStage?.('${stage.id}')"><b>${label}</b>${difficultyMark(level)}<small class="carNeed">${car}</small><span>${starRow}</span></button>`;
  }).join('');
  return `<button type="button" class="mapBack" onclick="window.rrMapLayer?.('cities')">Back to the Philippines</button><p class="phMapCaption">Manila is Easy. Zoom in to read the cities around it.</p>${mapZoomHtml(`<div class="highwayMap"><img class="highwayArt" src="${MAP_ART}" alt="Metro Manila and the cities around it"><svg class="highwayRoad" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="edge" d="${road}"/><path d="${road}"/></svg>${nodes}</div>`)}`;
}

function philippinesCleared() {
  return mainStages().every((stage) => Number(saveData.stageProgress?.stars?.[stage.id] || 0) > 0);
}

function renderCountryLadder() {
  const cleared = philippinesCleared();
  const nextId = COUNTRIES[1]?.id;
  if (!COUNTRY_CONTINENTS.includes(activeContinent)) {
    activeContinent = COUNTRY_CONTINENTS[0] || 'Asia';
  }
  const continentTabs = COUNTRY_CONTINENTS.map((cont) => `
    <button type="button" class="rrSubTabBtn ${activeContinent === cont ? 'active' : ''}" onclick="window.rrSetContinent?.('${cont}')">${cont}</button>
  `).join('');
  const list = COUNTRIES.filter((country) => country.continent === activeContinent);
  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  activeContinentPage = clamp(activeContinentPage, 0, totalPages - 1);
  const pageItems = list.slice(activeContinentPage * pageSize, (activeContinentPage + 1) * pageSize);
  const cards = pageItems.map((country) => {
    const open = country.id === 'PH';
    const next = !open && cleared && country.id === nextId;
    const status = open ? '✓ Open' : next ? 'Next Map' : 'Locked';
    const cardImg = publicAsset(`assets/race/routes-world/${country.id.toLowerCase()}.png`);
    return `<button type="button" class="worldCountry ${open ? 'open' : ''}" onclick="window.openCountryMap?.('${country.id}')"><img class="worldCountryArt" src="${cardImg}" alt="${escapeAttr(country.name)}" loading="lazy" draggable="false"><div class="worldCountryCopy"><b>${country.name}</b><small>${country.region} · ${status}</small></div></button>`;
  }).join('');
  const pagerHtml = totalPages > 1 ? `
    <div class="rrPagerStrip">
      <button type="button" class="rrPagerBtn" onclick="window.rrStepContinentPage?.(-1)">◀</button>
      <span class="rrPagerIndicator">${activeContinent} ${activeContinentPage + 1}/${totalPages}</span>
      <button type="button" class="rrPagerBtn" onclick="window.rrStepContinentPage?.(1)">▶</button>
    </div>
  ` : '';
  return `<div class="worldLadder">
    <div class="rrSubTabNav" role="tablist" aria-label="World Tour Continents">${continentTabs}</div>
    <div class="worldLadderTopMeta">
      <p class="worldLadderNote" data-world-note>${activeContinent} Tour (${list.length} Routes) · Philippines is Map 1.</p>
      ${pagerHtml}
    </div>
    <div class="worldCountryGrid">${cards}</div>
  </div>`;
}

function renderRoutesPanel() {
  const panel = document.querySelector('[data-road-runner-routes]');
  if (!panel) return;
  const stg = currentStage();
  const routeObj = ROUTES[activeRoute] || ROUTES.track;
  const onCountries = mapLayer === 'countries';
  const trackBanner = `
    <div class="rrMapCircuitBanner">
      <div class="rrMapCircuitCanvasBox">
        <canvas id="rrRoutesTrackPreviewCanvas" width="260" height="96"></canvas>
      </div>
      <div class="rrMapCircuitInfo">
        <span class="rrUnityCardTag">ACTIVE CIRCUIT · ${stg.targetM || routeObj.meters}M · ${escapeHtml(stg.level || 'Medium')}</span>
        <h4>🗺️ ${escapeHtml(stg.step || '')} ${escapeHtml(stg.name || routeObj.label)}</h4>
        <div class="rrMapCircuitActions">
          <button type="button" class="btn small primary" onclick="window.rrOpenPrepareScreen?.()">🏁 Prepare &amp; Race ▶</button>
          <button type="button" class="btn small ghost" onclick="window.rrSetRaceMode?.('${activeRaceMode === 'circuit3d' ? 'drag' : 'circuit3d'}')">${activeRaceMode === 'circuit3d' ? '🏎️ 3D Circuit' : '🏁 Drag Sprint'}</button>
        </div>
      </div>
    </div>
  `;
  const switcher = `<div class="mapSwitch"><button type="button" class="${onCountries ? 'active' : ''}" onclick="window.rrMapLayer?.('countries')">🌏 World Tour</button><button type="button" class="${mapLayer === 'cities' ? 'active' : ''}" onclick="window.rrMapLayer?.('cities')">🇵🇭 Philippines</button><button type="button" class="${mapLayer === 'manila' ? 'active' : ''}" onclick="window.rrMapLayer?.('manila')">🏙️ Manila Grid</button></div>`;
  let body = renderCountryLadder();
  if (mapLayer === 'cities') body = renderPhilippinesMap();
  if (mapLayer === 'manila') body = renderManilaMap();
  if (mapLayer === 'city') body = renderCityMissions(selectedCityId);
  panel.innerHTML = `${trackBanner}${switcher}${body}`;
  bindMapZoom(panel);
  setText('[data-rr-route]', game?.route?.label || currentStage().name || currentStage().id);
  requestAnimationFrame(() => {
    const c = document.querySelector('#rrRoutesTrackPreviewCanvas');
    if (c) {
      drawAreaTrackMapCanvas(c, {
        routeKey: activeRoute,
        routeLabel: `${stg.step || ''} ${stg.name || routeObj.label}`.trim(),
        stageName: stg.landmark || stg.name || 'Metro Circuit',
        playerProgress: 0.15,
        standings: getPvpStandings(),
        compact: true
      });
    }
  });
}

window.rrMapLayer = (layer) => {
  mapLayer = layer === 'cities' || layer === 'manila' || layer === 'city' ? layer : 'countries';
  renderRoutesPanel();
};

function citySheetHtml(city) {
  if (!city) return '';
  const locked = cityState(city) === 'locked';
  const rows = stagesForCity(city.id).map((stage) => {
    const stars = Number(saveData.stageProgress?.stars?.[stage.id] || 0);
    const unlocked = !locked && stageUnlocked(stage.id);
    const status = unlocked ? raceStartBadge(stars) : '<small>Locked</small>';
    return `<button type="button" class="cityMission ${unlocked ? 'raceGo' : 'locked'}" ${unlocked ? '' : 'disabled'} onclick="window.selectStage?.('${stage.id}')"><b>${stage.landmark || stage.name}</b>${status}</button>`;
  }).join('');
  const manila = city.local ? `<button type="button" class="mapBack" onclick="window.rrMapLayer?.('manila')">Open Manila map</button>` : '';
  const note = locked ? cityNeeds(city) || 'Locked' : `Car ready: ${needLabel(city)}`;
  return `<div class="citySheet" role="dialog" aria-label="${city.name}"><div class="citySheetHead"><div><b>${city.name}</b><small>${city.province}</small></div><button type="button" onclick="window.rrCloseCity?.()">Close</button></div><div class="cityReq"><b>${difficultyMark(city.difficulty)} ${city.difficulty}</b><span class="${locked ? 'missing' : 'ready'}">${note}</span></div>${manila}<div class="cityMissionList">${rows}</div></div>`;
}

window.rrCloseCity = () => {
  citySheet = '';
  renderRoutesPanel();
};

function metroNeeds(id) {
  const stage = stageById(id);
  const face = MANILA_FACE[id] || {};
  const links = [];
  const vehicle = vehicleNeedLink(face.need, face.car || 'vehicle');
  if (vehicle) links.push(vehicle);
  const list = stagesForCity('manila');
  const index = list.findIndex((item) => item.id === id);
  const previous = index > 0 ? list[index - 1] : null;
  if (previous && !Number(saveData.stageProgress?.stars?.[previous.id] || 0)) {
    links.push(`<button type="button" class="needLink" onclick="window.rrOpenMetroStage?.('${previous.id}')">Finish ${previous.name}</button>`);
  }
  return links.join('');
}

function cityNeeds(city) {
  const links = [];
  if (city.after && !cityProgressDone(city.after)) {
    const previous = cityById(city.after);
    links.push(`<button type="button" class="needLink" onclick="window.enterPhCity?.('${previous.id}')">Finish ${previous.name}</button>`);
  }
  const vehicle = vehicleNeedLink(city.need, needLabel(city));
  if (vehicle) links.push(vehicle);
  return links.join('');
}
function metroStageSheet(id) {
  const stage = stageById(id);
  if (!stage || stage.cityId !== 'manila') return '';
  const face = MANILA_FACE[id] || { level: 'Easy', car: 'Starter Hatchback' };
  const stars = Number(saveData.stageProgress?.stars?.[id] || 0);
  const unlocked = stageUnlocked(id);
  const note = unlocked ? `${face.car} ready` : metroNeeds(id) || 'Locked';
  const race = unlocked
    ? `<button type="button" class="cityMission raceGo" onclick="window.selectStage?.('${id}')"><b>${stage.landmark}</b>${raceStartBadge(stars)}</button>`
    : `<button type="button" class="cityMission locked" disabled><b>${stage.landmark}</b><small>Locked</small></button>`;
  return `<div class="citySheet" role="dialog" aria-label="${stage.name}"><div class="citySheetHead"><div><b>${stage.name}</b><small>${stage.landmark}</small></div><button type="button" onclick="window.rrCloseCity?.()">Close</button></div><div class="cityReq"><b>${face.level}</b><span class="${unlocked ? 'ready' : 'missing'}">${note}</span></div>${race}</div>`;
}

window.rrJumpNext = () => {
  const stage = nextStop();
  if (!stage) return;
  if (stage.cityId === 'manila') {
    selectedRegion = 'ncr';
    areaOpen = true;
    citySheet = `metro:${stage.id}`;
    mapLayer = 'cities';
    renderRoutesPanel();
    return;
  }
  window.enterPhCity(stage.cityId);
};

window.rrOpenMetroStage = (id) => {
  citySheet = `metro:${id}`;
  renderRoutesPanel();
};

window.enterPhCity = (cityId) => {
  const city = cityById(cityId);
  const region = PH_REGIONS.find((item) => item.cities.includes(city.id));
  if (region) selectedRegion = region.id;
  areaOpen = true;
  citySheet = city.id;
  mapLayer = 'cities';
  mapNotice = '';
  mapView.scale = 1;
  mapView.x = 0;
  mapView.y = 0;
  renderRoutesPanel();
};

function clampMapView(view, stage) {
  mapView.scale = Math.min(2.6, Math.max(1, mapView.scale));
  if (!view || !stage) return;
  const map = stage.querySelector('.phCountryMap, .highwayMap') || stage;
  const width = map.offsetWidth || stage.offsetWidth;
  const height = map.offsetHeight || stage.offsetHeight;
  const scaledW = width * mapView.scale;
  const scaledH = height * mapView.scale;
  if (scaledW <= view.clientWidth) mapView.x = (view.clientWidth - scaledW) / 2;
  else mapView.x = Math.min(0, Math.max(view.clientWidth - scaledW, mapView.x));
  if (scaledH <= view.clientHeight) mapView.y = (view.clientHeight - scaledH) / 2;
  else mapView.y = Math.min(0, Math.max(view.clientHeight - scaledH, mapView.y));
}

function applyMapView(stage) {
  if (!stage) return;
  stage.style.transform = `translate(${mapView.x}px, ${mapView.y}px) scale(${mapView.scale})`;
}

function bindMapZoom(root) {
  const view = root.querySelector('[data-map-zoom]');
  const stage = view?.querySelector('.mapZoomStage');
  if (!view || !stage) return;
  const pointers = new Map();
  let lastX = 0;
  let lastY = 0;
  let pinch = 0;
  let moved = false;
  let startTarget = null;
  let handled = false;
  const paint = () => {
    if (mapView.scale === 1) {
      stage.style.transform = 'none';
      return;
    }
    clampMapView(view, stage);
    applyMapView(stage);
  };
  paint();
  view.addEventListener('wheel', (event) => {
    event.preventDefault();
    mapView.scale += event.deltaY < 0 ? 0.15 : -0.15;
    paint();
  }, { passive: false });
  view.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.phPin, .nextCar')) {
      moved = false;
      handled = false;
      return;
    }
    if (event.target.closest('.mapZoomTools, .legendPop, .citySheet')) return;
    event.preventDefault();
    moved = false;
    handled = false;
    startTarget = event.target;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    lastX = event.clientX;
    lastY = event.clientY;
    view.setPointerCapture?.(event.pointerId);
  });
  view.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.values()];
    if (points.length >= 2) {
      const dist = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinch && Math.abs(dist - pinch) > 2) moved = true;
      if (pinch) mapView.scale *= dist / pinch;
      pinch = dist;
    } else {
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      if (moved) {
        mapView.x += dx;
        mapView.y += dy;
      }
    }
    lastX = event.clientX;
    lastY = event.clientY;
    if (moved) paint();
  }, { passive: false });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = 0;
  };
  view.addEventListener('pointerup', (event) => {
    const tap = !moved;
    const target = startTarget;
    release(event);
    startTarget = null;
    if (!tap || !target) return;
    const pin = target.closest?.('.phPin');
    if (pin?.dataset.city) {
      handled = true;
      window.enterPhCity(pin.dataset.city);
      return;
    }
    const land = target.closest?.('.phLand');
    if (land?.dataset.region) {
      handled = true;
      window.rrPickRegion(land.dataset.region);
      return;
    }
    const map = view.querySelector('.phCountryMap');
    if (!map) return;
    const rect = map.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const id = regionAt(((event.clientX - rect.left) / rect.width) * 100, ((event.clientY - rect.top) / rect.height) * 100);
    if (id) {
      handled = true;
      window.rrSelectRegion(id, true);
    }
  });
  view.addEventListener('pointercancel', release);
  view.addEventListener('click', (event) => {
    if (!moved && !handled) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
    handled = false;
  }, true);
}

window.rrMapZoom = (dir) => {
  const stage = document.querySelector('[data-map-zoom] .mapZoomStage');
  if (!stage) return;
  mapView.scale = dir === 0 ? 1 : Math.min(3, Math.max(1, mapView.scale + dir * 0.25));
  if (dir === 0) {
    mapView.x = 0;
    mapView.y = 0;
  }
  const view = stage.closest('[data-map-zoom]');
  clampMapView(view, stage);
  applyMapView(stage);
};

window.openCountryMap = (id) => {
  const country = COUNTRIES.find((item) => item.id === id);
  const note = document.querySelector('[data-world-note]');
  if (!country) return;
  if (country.id === 'PH') {
    mapLayer = 'cities';
    renderRoutesPanel();
    return;
  }
  if (note) note.textContent = `${country.name} is a later map. Finish the Philippines, then the maps open in this order.`;
};

function bindHillMap(root) {
  const view = root.querySelector('[data-hill-map]');
  const track = view?.querySelector('.hillTrack');
  if (!view || !track) return;
  let y = 0;
  let origin = 0;
  let startY = 0;
  let lastY = 0;
  let velocity = 0;
  let dragging = false;
  let moved = false;
  let glide = 0;
  const limit = () => Math.min(0, view.clientHeight - track.offsetHeight);
  const place = () => { track.style.transform = `translateY(${y}px)`; };
  const stop = () => cancelAnimationFrame(glide);
  requestAnimationFrame(() => {
    const node = track.querySelector('.hillNode.current');
    if (!node) return;
    const viewTop = view.getBoundingClientRect().top;
    const nodeTop = node.getBoundingClientRect().top;
    y = Math.min(0, Math.max(limit(), view.clientHeight / 2 - (nodeTop - viewTop) - 27));
    place();
  });
  view.addEventListener('pointerdown', (event) => {
    dragging = true;
    moved = false;
    startY = lastY = event.clientY;
    origin = y;
    velocity = 0;
    stop();
    view.setPointerCapture?.(event.pointerId);
  });
  view.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = event.clientY - startY;
    if (Math.abs(delta) > 8) moved = true;
    velocity = event.clientY - lastY;
    lastY = event.clientY;
    y = Math.min(0, Math.max(limit(), origin + delta));
    place();
  });
  view.addEventListener('pointerup', () => {
    dragging = false;
    const coast = () => {
      if (Math.abs(velocity) < 0.5) return;
      y = Math.min(0, Math.max(limit(), y + velocity));
      velocity *= 0.92;
      place();
      glide = requestAnimationFrame(coast);
    };
    coast();
  });
  view.addEventListener('click', (event) => {
    if (!moved) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
}

function routeCard(key, route) {
  const unlocked = routeUnlocked(key);
  const selected = activeRoute === key;
  const action = unlocked ? `window.setHillRoute?.('${key}')` : '';
  return `<div class="roadRunnerVehicleCard ${selected ? 'selected' : ''}"><h4>${route.label}</h4><p>Length ${route.meters}m • Reward x${route.reward.toFixed(2)} • Difficulty ${route.difficulty.toFixed(2)}</p><div class="vehicleStats">${unlocked ? 'Unlocked' : `Unlock at ${route.unlock}m best distance`}</div><button class="btn ${selected ? 'gold' : unlocked ? 'primary' : 'ghost'}" ${selected || !unlocked ? 'disabled' : ''} onclick="${action}">${selected ? 'Selected' : unlocked ? 'Select' : `Locked - ${route.unlock}m`}</button></div>`;
}

function renderGaragePanel() {
  const panel = document.querySelector('[data-road-runner-garage]');
  if (!panel) return;
  const car = selectedVehicle();
  const stats = vehicleStats();
  const pr = computeVehiclePr(car, true);
  const summary = raceUpgradeSummary();
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[car.asset];
  const src = mv?.iso || ASSET_PATHS[car.asset] || MAP_CAR;
  const shopBldg = publicAsset('assets/Buildings/365-service-2bay.png');
  const powertrainKeys = ['engine', 'transmission', 'tires', 'fuelTank'];
  const chassisKeys = ['suspension', 'durability', 'brakes', 'repairKit'];
  const visibleKeys = activeTuneTab === 'chassis' ? chassisKeys : powertrainKeys;
  const cardsHtml = visibleKeys
    .filter((k) => Boolean(UPGRADES[k]))
    .map((key) => upgradeCard(key, UPGRADES[key]))
    .join('');

  panel.innerHTML = `
    <div class="rrDynoHeader">
      <div class="rrDynoCarPreview">
        <img class="rrDynoBldgArt" src="${shopBldg}" alt="365 2-Bay Service" loading="lazy" draggable="false">
        <img class="rrDynoHeroCarArt" src="${src}" alt="${escapeAttr(car.label)}" draggable="false">
        <span class="rrShowroomClassBadge">${escapeHtml(car.cls)}-CLASS</span>
      </div>
      <div class="rrDynoStats">
        <div class="rrDynoTitleRow">
          <b>${escapeHtml(car.label)}</b>
          <span class="rrShowroomPrBadge">⚡ PR ${pr}</span>
        </div>
        <div class="rrDynoTelemetryGrid">
          <div><b>${Math.round(stats.topSpeed)}</b><span>Top km/h</span></div>
          <div><b>${Math.round(stats.acceleration)}</b><span>Launch</span></div>
          <div><b>${Math.round(stats.maxFuel)}L</b><span>Fuel Cap</span></div>
          <div><b>${summary.pct}%</b><span>Mastery</span></div>
        </div>
      </div>
    </div>
    <div class="rrSubTabNav" role="tablist" aria-label="Dyno Engineering Systems">
      <button type="button" class="rrSubTabBtn ${activeTuneTab === 'powertrain' ? 'active' : ''}" onclick="window.rrSetTuneTab?.('powertrain')">🔥 POWERTRAIN &amp; TIRES (4)</button>
      <button type="button" class="rrSubTabBtn ${activeTuneTab === 'chassis' ? 'active' : ''}" onclick="window.rrSetTuneTab?.('chassis')">🛡️ CHASSIS &amp; PIT CREW (4)</button>
    </div>
    <div class="roadRunnerGarageGrid">${cardsHtml}</div>`;
}

function upgradeCard(key, item) {
  const level = saveData.upgrades[key] || 1;
  const maxed = level >= item.max;
  const cost = upgradeCost(key, level);
  const canBuy = !maxed && saveData.coins >= cost.coins && saveData.parts >= cost.parts;
  const pct = Math.round((level / Math.max(1, item.max)) * 100);
  const starsFilled = Math.min(5, Math.ceil((level / Math.max(1, item.max)) * 5));
  const starsHtml = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= starsFilled ? 'on' : ''}">★</i>`).join('');
  const icons = {
    engine: '🔥',
    tires: '🛞',
    fuelTank: '⛽',
    suspension: '🔩',
    durability: '🛡️',
    transmission: '⚙️',
    brakes: '🛑',
    repairKit: '🧰'
  };
  const bayBuildings = {
    engine: 'assets/Buildings/365-service-2bay.png',
    tires: 'assets/Buildings/365-tire-repair.png',
    fuelTank: 'assets/Buildings/365-fuel-station.png',
    suspension: 'assets/Buildings/365-lift-garage.png',
    durability: 'assets/Buildings/365-salvage-crusher.png',
    transmission: 'assets/Buildings/365-ac-tuning-shop.png',
    brakes: 'assets/Buildings/365-auto-repair.png',
    repairKit: 'assets/Buildings/365-parts-counter.png'
  };
  const deltas = {
    engine: '+2.7 Accel · +2.1 km/h',
    tires: '+6.4 km/h · +2.6% Grip',
    fuelTank: '+25L Cap · -3% Burn',
    suspension: '+1.8 Handling · Smooth Ride',
    durability: '+13 Max Armor · -11% Wear',
    transmission: '+7.5% Hill Pull · Faster Shift',
    brakes: '+6.0 Brake Force · Clean Stop',
    repairKit: '+2.2 Repair Power per Tool'
  };
  const bayImg = publicAsset(bayBuildings[key] || 'assets/Buildings/365-service-2bay.png');
  return `
    <div class="roadRunnerUpgradeCard ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}">
      <div class="rrUpgradeHead">
        <img class="rrUpgradeBayThumb" src="${bayImg}" alt="${escapeAttr(item.label)}" loading="lazy" draggable="false">
        <div class="rrUpgradeTitleBlock">
          <h4>${icons[key] || '🔧'} ${item.label} <span class="rrUpgradeLv">Lv.${level}/${item.max}</span></h4>
          <div class="rrUpgradeStars">${starsHtml}</div>
        </div>
      </div>
      <div class="rrUpgradeDeltaPill">${maxed ? '★ MAXIMUM DYNO SPEC' : `▲ ${deltas[key] || '+Stat Boost'}`}</div>
      <div class="rrQuestBar"><i style="width:${pct}%"></i></div>
      <div class="roadRunnerUpgradeMeta">
        <span>${maxed ? 'Maxed Out' : `Lv.${level} → Lv.${level + 1}`}</span>
        <span>${maxed ? 'MAX' : `🪙 ${formatSmall(cost.coins)} · ⚙️ ${cost.parts}`}</span>
      </div>
      <button class="btn ${canBuy ? 'primary' : maxed ? 'gold' : 'ghost'}" ${canBuy ? '' : 'disabled'} onclick="window.buyRoadRunnerUpgrade?.('${key}')">${maxed ? '★ Maxed' : canBuy ? 'Upgrade Now' : 'Need Resources'}</button>
    </div>`;
}

function renderPodiumTelemetryCanvas(standings) {
  const trackCanvas = document.querySelector('#rrPodiumTrackCanvas');
  if (trackCanvas && game) {
    const routeLen = Math.max(1, game.route?.length || 2400);
    drawAreaTrackMapCanvas(trackCanvas, {
      routeKey: game.routeKey || activeRoute,
      routeLabel: game.route?.label || '365 Circuit',
      stageName: game.stageCode || 'Manila',
      playerProgress: clamp(game.distancePx / routeLen, 0.05, 1),
      standings: (standings || getPvpStandings()).map((r) => ({
        ...r,
        progressRatio: clamp((r.x - 80) / routeLen, 0.02, 1)
      })),
      compact: true
    });
  }
}

window.rrSetPodiumTab = (tabKey = 'summary') => {
  activePodiumTab = ['summary', 'standings', 'telemetry'].includes(tabKey) ? tabKey : 'summary';
  document.querySelectorAll('[data-rr-podium-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-rr-podium-tab') === activePodiumTab);
  });
  document.querySelectorAll('[data-rr-podium-pane]').forEach((pane) => {
    pane.hidden = pane.getAttribute('data-rr-podium-pane') !== activePodiumTab;
  });
  if (activePodiumTab === 'telemetry') {
    requestAnimationFrame(() => renderPodiumTelemetryCanvas());
  }
};

function showPostRunPanel(completed, reason, bonus, missionRewards) {
  const panel = document.querySelector('[data-rr-end-panel]');
  if (!panel || !game) return;
  input.gas = false;
  input.brake = false;
  racePaused = false;
  activePodiumTab = 'summary';
  stopEngineSound();
  stopTireScreech();
  document.documentElement.classList.remove('rrActiveMatchLock');

  const wearPct = Math.floor(Math.min(100, game.wear / game.stats.wearLimit * 100));
  const standings = getPvpStandings();
  const playerRank = standings.find((r) => r.isPlayer)?.rank || 1;
  const stars = completed && playerRank === 1 ? 3 : completed && playerRank <= 2 ? 2 : completed || wearPct < 75 ? 2 : 1;
  const ord = playerRank === 1 ? '🏆 1ST PLACE VICTORY!' : playerRank === 2 ? '🥈 2ND PLACE PODIUM!' : playerRank === 3 ? '🥉 3RD PLACE PODIUM!' : '🏁 4TH PLACE FINISH';
  const title = completed ? ord : reason === 'wear' ? '⚠️ CHASSIS WORN OUT' : '⛽ OUT OF FUEL';
  const car = selectedVehicle();
  const spec3d = getTrueVehicleSpec(saveData.selectedVehicle);
  const pr = computeVehiclePr(car);
  const pName = currentPlayerName();
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[car.asset];
  const src = mv?.iso || ASSET_PATHS[car.asset] || MAP_CAR;
  const starHtml = [1, 2, 3].map((n) => `<div class="rrPodiumStarItem ${n <= stars ? 'earned' : ''}"><b>${n <= stars ? '★' : '☆'}</b><small>Star ${n}</small></div>`).join('');
  const medals = ['🥇 1ST', '🥈 2ND', '🥉 3RD', '4TH'];
  const standingsRows = standings.map((racer, idx) => {
    const rAsset = VEHICLES[racer.carKey]?.asset || racer.carKey;
    const rIso = RACER_VEHICLE_MULTIVIEW_ASSETS[rAsset]?.iso || ASSET_PATHS[rAsset] || racer.avatar;
    return `
    <div class="podiumPvpRow ${racer.isPlayer ? 'is-player' : ''}">
      <span class="podiumPvpRank">${medals[idx] || `${idx + 1}TH`}</span>
      <img class="podiumPvpAvatar" src="${rIso}" alt="" draggable="false">
      <div class="podiumPvpDriverCol">
        <b class="podiumPvpName">${escapeHtml(racer.name)}</b>
        <small class="podiumPvpCar">${escapeHtml(racer.carLabel)} · ${racer.gearLabel || 'G5'}</small>
      </div>
      <span class="podiumPvpDist">${Math.floor(racer.distanceM)}m · ${escapeHtml(racer.gapLabel)}</span>
    </div>
  `;
  }).join('');
  const skillPills = [
    game.perfectShifts ? `⚡ ${game.perfectShifts} Perfect Shifts` : '',
    game.laneDodges ? `🛞 ${game.laneDodges} Lane Dodges` : '',
    game.slingshots ? `🚀 ${game.slingshots} Slingshots` : '',
    game.cleanBrakes ? `✨ ${game.cleanBrakes} Clean Brakes` : ''
  ].filter(Boolean).map((txt) => `<span class="rrPodiumSkillBadge">${txt}</span>`).join('');
  const missionHtml = Array.isArray(missionRewards) && missionRewards.length
    ? `<div class="rrPodiumMissionsBox">${missionRewards.map((m) => `<span class="rrPodiumMissionChip">✓ ${escapeHtml(m.kind)}: ${escapeHtml(m.label)} (+${m.rewardCoins}C)</span>`).join('')}</div>`
    : '';
  const totalCoinsWon = (game.coins || 0) + (bonus || 0);
  const pctDone = Math.round(clamp((game.distancePx / Math.max(1, game.route?.length || 2400)) * 100, 0, 100));

  panel.innerHTML = `<div class="podium rrChampionshipPodium">
    <div class="podiumHead">
      <div class="rrPodiumTopMeta">
        <span class="rrYouPill">★ DRIVER: ${escapeHtml(pName)}</span>
        <div class="podiumStars">${starHtml}</div>
        <span class="rrPodiumModeBadge">${game.raceMode === 'circuit3d' ? '🏎️ 3D CIRCUIT' : '🏁 DRAG SPRINT'} · ${escapeHtml(game.route?.label || 'Stage')}</span>
      </div>
      <div class="rrPodiumHeroTitleRow">
        <div class="podiumTitle">${title}</div>
        <p class="rrPodiumSub">⏱️ <b>${formatRaceTime(game.elapsed * 1000)}</b> · 🚀 <b>${Math.round(game.maxKmh)} km/h</b> · 🛡️ <b>${100 - wearPct}%</b></p>
      </div>
    </div>

    <div class="rrPodiumTabBar" role="tablist" aria-label="Post Race Podium Views">
      <button type="button" class="rrPodiumTabBtn is-active" data-rr-podium-tab="summary" onclick="window.rrSetPodiumTab?.('summary')">🏆 PODIUM & LOOT</button>
      <button type="button" class="rrPodiumTabBtn" data-rr-podium-tab="standings" onclick="window.rrSetPodiumTab?.('standings')">⚔️ 4P STANDINGS</button>
      <button type="button" class="rrPodiumTabBtn" data-rr-podium-tab="telemetry" onclick="window.rrSetPodiumTab?.('telemetry')">🗺️ TELEMETRY & HUB</button>
    </div>

    <div class="rrPodiumTabBody">
      <!-- TAB 1: PODIUM VEHICLE & LOOT -->
      <div class="rrPodiumTabPane" data-rr-podium-pane="summary">
        <div class="rrPodiumMidGrid">
          <div class="rrPodiumCarCard">
            <div class="rrPodiumCarCardHead">
              <span>${escapeHtml(spec3d.modelCode)}</span>
              <b class="rrShowroomPrBadge">⚡ PR ${pr}</b>
            </div>
            <div class="podiumCar"><img draggable="false" alt="" src="${src}"><b>${escapeHtml(car.label)}</b></div>
            <div class="podiumStats">
              <div><b>${Math.floor(game.distanceM)}m</b><span>Driven</span></div>
              <div><b>${Math.round(game.maxKmh)}</b><span>Peak km/h</span></div>
              <div><b>${wearPct}%</b><span>Wear</span></div>
              <div><b>${formatSmall(saveData.bestDistance)}m</b><span>Record</span></div>
            </div>
          </div>

          <div class="rrPodiumLootCard">
            <div class="rrPodiumCarCardHead">
              <span>💰 RACE PAYOUT & SKILL BONUS</span>
              <small>${medals[playerRank - 1] || 'FINISH'}</small>
            </div>
            <div class="podiumRewards">
              <div><b>+${formatSmall(totalCoinsWon)}</b><span>Coins (+${formatSmall(bonus)})</span></div>
              <div class="parts"><b>+${formatSmall(game.parts)}</b><span>Parts</span></div>
              <div><b>+${formatSmall(game.tools || 0)}</b><span>Tools</span></div>
            </div>
            ${game.foundPart ? '<div class="podiumPart">🎁 Found Rare Upgraded Part (+8 Parts)</div>' : ''}
            ${skillPills ? `<div class="rrPodiumSkillRow">${skillPills}</div>` : '<div class="rrPodiumSkillRow"><span class="rrPodiumSkillBadge">🏁 Clean Finish Bonus</span></div>'}
            ${missionHtml}
          </div>
        </div>
      </div>

      <!-- TAB 2: 4-PLAYER STANDINGS -->
      <div class="rrPodiumTabPane" data-rr-podium-pane="standings" hidden>
        <div class="podiumPvpTable">
          <div class="rrPodiumSectionLabel">FINAL 4-RACER CHAMPIONSHIP STANDINGS</div>
          ${standingsRows}
        </div>
      </div>

      <!-- TAB 3: TELEMETRY MAP & HUB SHORTCUTS -->
      <div class="rrPodiumTabPane" data-rr-podium-pane="telemetry" hidden>
        <div class="rrPodiumMidGrid">
          <div class="rrPodiumTrackCard">
            <div class="rrPodiumCarCardHead">
              <span>🗺️ CIRCUIT TELEMETRY TRACE</span>
              <small>${pctDone}% Completed</small>
            </div>
            <canvas id="rrPodiumTrackCanvas" width="260" height="122"></canvas>
          </div>
          <div class="rrPodiumNavCard">
            <div class="rrPodiumCarCardHead">
              <span>🧭 365 RACE OPERATIONS</span>
              <small>Quick Jump</small>
            </div>
            <div class="podiumBay">
              <button type="button" class="podiumGo garage" onclick="window.rrReturnToLobby?.()">🏠 Showroom</button>
              <button type="button" class="podiumGo garage" onclick="window.rrEndMatch?.('garage')">🔧 Tune Bay</button>
              <button type="button" class="podiumGo map" onclick="window.rrEndMatch?.('routes')">🗺️ World Map</button>
              <button type="button" class="podiumGo cars" onclick="window.rrEndMatch?.('vehicles')">🏎️ Dealership</button>
              <button type="button" class="podiumGo ranks" onclick="window.rrEndMatch?.('leaderboard')">⚔️ Rivals</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="rrPostRunActions">
      <button type="button" onclick="window.restartHillRoute?.()">↻ REMATCH</button>
      <button type="button" class="rrPrepBtn" onclick="window.rrOpenPrepareScreen?.()">📋 PREPARE / TUNE</button>
      <button type="button" class="primary" onclick="window.nextHillRace?.()">🟢 NEXT RACE ▶</button>
    </div>
  </div>`;
  panel.hidden = false;

  requestAnimationFrame(() => renderPodiumTelemetryCanvas(standings));
}

window.rrEndMatch = (tab) => {
  input.gas = false;
  input.brake = false;
  stopEngineSound();
  stopTireScreech();
  hidePostRunPanel();
  if (tab) window.rrSetTab(tab);
};

function hidePostRunPanel() {
  const panel = document.querySelector('[data-rr-end-panel]');
  if (panel) panel.hidden = true;
}

function draw() {
  if (!canvas || !ctx || !game) return;
  const host = document.querySelector('#roadRunnerGameHost');
  game.raceMode = activeRaceMode;
  game.selectedVehicleKey = saveData.selectedVehicle;
  game.selectedRimKey = activeRimKey;
  if (host) {
    if (activeRaceMode === 'circuit3d' && raceFlowState === 'racing') {
      canvas.style.visibility = 'hidden';
      render3dCircuitFrame(host, game, getPvpStandings(), currentPlayerName(), activeLivery, activeRimKey);
      return;
    }
    canvas.style.visibility = 'visible';
    ensure3dCircuitRaceMounted(host, { ...game, raceMode: 'drag' }, saveData.selectedVehicle, activeLivery, activeRimKey);
  }
  const width = canvas.width;
  const height = canvas.height;
  const route = game.route;
  const cameraX = clamp(game.x - width * 0.27, 0, Math.max(0, route.length - width + 260));
  drawBackground(width, height, route, cameraX);
  drawRoad(width, height, route, cameraX);
  drawSpeedStreaks(width, height, route, cameraX);
  drawHazards(width, height, route, cameraX);
  drawCheckpoints(width, height, route, cameraX);
  drawMilestoneCheckpoints(width, height, route, cameraX);
  drawPickups(width, height, route, cameraX);
  drawParticles(width, height, cameraX);
  drawRaceCarsByLane(width, height, route, cameraX);
  drawFinish(width, height, route, cameraX);
  drawStartingGantryOverlay(width, height, route, cameraX);
  drawNextFuelGuide(width, height, route, cameraX);
  drawApproachingHazardGuide(width, height, route, cameraX);
  drawFloatingRewards(width, height, route, cameraX);
  drawProblemWarning(width, height);
  drawRunMeters(width, height);
}

let panoramaCacheCanvas = null;
let panoramaCacheKey = '';

function getContinuousPanoramaCanvas(route) {
  const nextKey = `seamless_v2_${route?.profile || 'track'}_${route?.seed || 1}`;
  if (panoramaCacheCanvas && panoramaCacheKey === nextKey) {
    return panoramaCacheCanvas;
  }

  const W = 4200;
  const H = 360;
  const off = panoramaCacheCanvas || document.createElement('canvas');
  off.width = W;
  off.height = H;
  const pctx = off.getContext('2d');
  if (!pctx) return null;

  // 1. 100% Unified, Unbroken Atmospheric Sunset-to-Coastal Sky across all 4200px (Zero hard seams or split images!)
  const vertSky = pctx.createLinearGradient(0, 0, 0, H);
  vertSky.addColorStop(0.0, '#071124');
  vertSky.addColorStop(0.28, '#132a4a');
  vertSky.addColorStop(0.54, '#244b6b');
  vertSky.addColorStop(0.74, '#d97706');
  vertSky.addColorStop(0.84, '#f59e0b');
  vertSky.addColorStop(0.90, '#14532d');
  vertSky.addColorStop(1.0, '#064e3b');
  pctx.fillStyle = vertSky;
  pctx.fillRect(0, 0, W, H);

  // Subtle horizontal warm atmospheric wash that flows smoothly from start to finish
  const horizWash = pctx.createLinearGradient(0, 0, W, 0);
  horizWash.addColorStop(0.0, 'rgba(56, 189, 248, 0.14)');
  horizWash.addColorStop(0.35, 'rgba(251, 146, 60, 0.18)');
  horizWash.addColorStop(0.70, 'rgba(168, 85, 247, 0.16)');
  horizWash.addColorStop(1.0, 'rgba(56, 189, 248, 0.14)');
  pctx.fillStyle = horizWash;
  pctx.fillRect(0, 0, W, H);

  // 2. Continuous High-Altitude Stratocumulus Cloud Ribbon (Unbroken across 0..4200px)
  const cloudGrad = pctx.createLinearGradient(0, 28, 0, 150);
  cloudGrad.addColorStop(0, 'rgba(254, 243, 199, 0.18)');
  cloudGrad.addColorStop(1, 'rgba(251, 146, 60, 0.03)');
  pctx.fillStyle = cloudGrad;
  pctx.beginPath();
  pctx.moveTo(0, 140);
  for (let x = 0; x <= W; x += 24) {
    const cy = 68
      + Math.sin(x * 0.0022) * 18
      + Math.cos(x * 0.0055 + 0.8) * 11
      + Math.sin(x * 0.011) * 5;
    pctx.lineTo(x, cy);
  }
  pctx.lineTo(W, 145);
  pctx.closePath();
  pctx.fill();

  // 3. Layer 1: Continuous Distant Cordillera Mountain Range (0..4200px, zero breaks)
  const farMtnGrad = pctx.createLinearGradient(0, 105, 0, 268);
  farMtnGrad.addColorStop(0, '#1e293b');
  farMtnGrad.addColorStop(1, '#0f172a');
  pctx.fillStyle = farMtnGrad;
  pctx.beginPath();
  pctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) {
    const my = 176
      - Math.sin(x * 0.0016 + 0.3) * 48
      - Math.sin(x * 0.0041 + 1.1) * 24
      - Math.cos(x * 0.0079) * 12;
    pctx.lineTo(x, my);
  }
  pctx.lineTo(W, H);
  pctx.closePath();
  pctx.fill();

  // 4. Layer 2: Continuous Midground Coastal Ridge & Connected Skyline Silhouette (0..4200px)
  const horizonY = 266;
  pctx.fillStyle = '#091526';
  pctx.beginPath();
  pctx.moveTo(0, horizonY);
  for (let x = 0; x <= W; x += 16) {
    const ridgeY = 222
      - Math.sin(x * 0.0024 + 1.8) * 26
      - Math.cos(x * 0.0062) * 12;
    pctx.lineTo(x, ridgeY);
  }
  pctx.lineTo(W, horizonY);
  pctx.closePath();
  pctx.fill();

  // 5. Continuous Connected Metropolitan & Coastal Horizon Skyline (Flows organically across all 4200px)
  for (let x = 20, idx = 0; x < W - 40; x += 52, idx += 1) {
    // Smooth envelope so skyline rises and falls organically like a real connected city bay
    const envelope = 0.55 + 0.45 * Math.sin(x * 0.0021 - 0.6);
    const bh = Math.round((28 + ((idx * 17) % 54)) * envelope);
    const bw = 38 + (idx % 3) * 8;
    const by = horizonY - 14 - bh;

    pctx.fillStyle = idx % 2 === 0 ? '#0d1b2a' : '#16263b';
    pctx.fillRect(x, by, bw, bh + 14);

    // Subtle warm lit window strips that unify the skyline
    pctx.fillStyle = idx % 3 === 0 ? 'rgba(56, 189, 248, 0.32)' : 'rgba(253, 224, 71, 0.32)';
    for (let wy = by + 6; wy < horizonY - 18; wy += 9) {
      pctx.fillRect(x + 5, wy, bw - 10, 2.5);
    }
  }

  // 6. Continuous Unbroken Coastal Bay & Expressway Viaduct Ribbon from 0 to 4200px (Connects the entire world!)
  const waterGrad = pctx.createLinearGradient(0, horizonY - 18, 0, horizonY + 4);
  waterGrad.addColorStop(0, '#0284c7');
  waterGrad.addColorStop(0.5, '#0369a1');
  waterGrad.addColorStop(1, '#0f172a');
  pctx.fillStyle = waterGrad;
  pctx.fillRect(0, horizonY - 16, W, 18);

  // Continuous golden water shimmer lines across all 4200px
  pctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
  for (let wx = 0; wx < W; wx += 48) {
    pctx.fillRect(wx, horizonY - 11 + (wx % 3), 26, 1.8);
  }

  // Continuous suspension/viaduct cable & deck ribbon spanning the entire 4200px
  pctx.fillStyle = '#1e293b';
  pctx.fillRect(0, horizonY - 22, W, 4);
  pctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  pctx.lineWidth = 1.5;
  pctx.beginPath();
  pctx.moveTo(0, horizonY - 21);
  pctx.lineTo(W, horizonY - 21);
  pctx.stroke();

  // 7. Continuous Emerald Coastal Parkway Verge & Connected Tree Canopy (0..4200px)
  const vergeGrad = pctx.createLinearGradient(0, horizonY - 4, 0, H);
  vergeGrad.addColorStop(0, '#14532d');
  vergeGrad.addColorStop(0.45, '#166534');
  vergeGrad.addColorStop(1, '#064e3b');
  pctx.fillStyle = vergeGrad;
  pctx.fillRect(0, horizonY - 4, W, H - horizonY + 4);

  // Connected overlapping tree canopy wave along the entire 4200px parkway
  pctx.fillStyle = '#064e3b';
  pctx.beginPath();
  pctx.moveTo(0, horizonY + 4);
  for (let tx = 0; tx <= W; tx += 18) {
    const ty = horizonY - 5 - Math.abs(Math.sin(tx * 0.045)) * 9 - Math.cos(tx * 0.015) * 3;
    pctx.lineTo(tx, ty);
  }
  pctx.lineTo(W, horizonY + 4);
  pctx.closePath();
  pctx.fill();

  panoramaCacheCanvas = off;
  panoramaCacheKey = nextKey;
  return off;
}

function drawBackground(width, height, route, cameraX) {
  drawCityBackdrop(width, height, route, cameraX);
}

function drawCityBackdrop(width, height, route, cameraX) {
  const backdropH = Math.round(height * 0.72);
  const pano = getContinuousPanoramaCanvas(route);
  if (pano) {
    const maxCamera = Math.max(1, route.length - width + 260);
    const u = clamp(cameraX / maxCamera, 0, 1);
    const srcW = Math.min(pano.width, Math.max(680, Math.round(width * (pano.height / Math.max(1, backdropH)) * 1.15)));
    const srcX = u * Math.max(0, pano.width - srcW);
    ctx.drawImage(pano, srcX, 0, srcW, pano.height, 0, 0, width, backdropH);

    // Smooth horizon blend into the 4-lane speedway
    const blend = ctx.createLinearGradient(0, backdropH - 32, 0, height);
    blend.addColorStop(0, 'rgba(6, 78, 59, 0)');
    blend.addColorStop(0.35, 'rgba(20, 83, 45, 0.88)');
    blend.addColorStop(1, '#064e3b');
    ctx.fillStyle = blend;
    ctx.fillRect(0, backdropH - 32, width, height - backdropH + 32);
    return;
  }

  // Fallback gradient
  const sky = ctx.createLinearGradient(0, 0, 0, backdropH);
  sky.addColorStop(0, '#1e1b4b');
  sky.addColorStop(0.55, '#9a3412');
  sky.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, backdropH);
}

function roundedCloud(x, y) {
  ctx.beginPath();
  ctx.arc(x, y + 8, 22, 0, Math.PI * 2);
  ctx.arc(x + 26, y, 28, 0, Math.PI * 2);
  ctx.arc(x + 58, y + 10, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawRoad(width, height, route, cameraX) {
  const step = 14;
  const start = Math.max(0, Math.floor((cameraX - 48) / step) * step);
  const end = Math.min(route.length + 280, cameraX + width + 96);
  const halfRoad = 74; // 4 lanes x 36px = 144px wide speedway

  // 1. Continuous Foreground Motorsport Apron & Grass Verge below Lane 4
  const apronGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  apronGrad.addColorStop(0, '#15803d');
  apronGrad.addColorStop(0.38, '#166534');
  apronGrad.addColorStop(0.42, '#1e293b');
  apronGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = apronGrad;
  ctx.beginPath();
  ctx.moveTo(start - cameraX, height);
  for (let worldX = start; worldX <= end; worldX += step) {
    ctx.lineTo(worldX - cameraX, routeY(route, worldX, height) + halfRoad);
  }
  ctx.lineTo(end - cameraX, height);
  ctx.closePath();
  ctx.fill();

  // 2. Continuous Uninterrupted Concrete FIA Retaining Wall & Steel Guardrail Ribbon (Top & Bottom)
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  // Top retaining wall body
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  for (let worldX = start; worldX <= end; worldX += step) {
    const sx = worldX - cameraX;
    const sy = routeY(route, worldX, height) - halfRoad - 11;
    if (worldX === start) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Top continuous cyan/gold championship trim stripe along the wall
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let worldX = start; worldX <= end; worldX += step) {
    const sx = worldX - cameraX;
    const sy = routeY(route, worldX, height) - halfRoad - 14;
    if (worldX === start) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Bottom continuous steel barrier ribbon
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let worldX = start; worldX <= end; worldX += step) {
    const sx = worldX - cameraX;
    const sy = routeY(route, worldX, height) + halfRoad + 10;
    if (worldX === start) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let worldX = start; worldX <= end; worldX += step) {
    const sx = worldX - cameraX;
    const sy = routeY(route, worldX, height) + halfRoad + 7;
    if (worldX === start) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Flush painted text along the continuous top wall every 420px (no boxy tiles!)
  const wallLogos = ['365 AUTO WORLD SPEEDWAY', 'APEX GRAND PRIX CIRCUIT', 'NITRO OVERDRIVE SERIES', 'RICHDOM MOTORSPORT CLUB'];
  const logoStep = 420;
  for (let worldX = Math.floor(start / logoStep) * logoStep; worldX <= end; worldX += logoStep) {
    if (worldX < 260) continue;
    const sx = worldX - cameraX;
    const syTop = routeY(route, worldX, height) - halfRoad - 8;
    const text = wallLogos[Math.abs(Math.floor(worldX / logoStep)) % wallLogos.length];
    ctx.save();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = '900 7.5px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`🏁 ${text} · ${routeMeters(route, worldX - 80)}M`, sx, syTop);
    ctx.restore();
  }

  // 3. Main 4-Lane Asphalt Speedway Deck
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = halfRoad * 2;
  ctx.beginPath();
  for (let worldX = start; worldX <= end; worldX += step) {
    const sx = worldX - cameraX;
    const sy = routeY(route, worldX, height);
    if (worldX === start) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Alternating asphalt lane shading for the 4 lanes + dynamic active lane highlight for the player's current lane!
  const activePlayerLane = Math.round(game?.playerLanePos ?? PVP_PLAYER_LANE);
  for (let lIdx = 0; lIdx < 4; lIdx += 1) {
    const isPlayerLane = lIdx === activePlayerLane;
    ctx.strokeStyle = isPlayerLane
      ? 'rgba(56, 189, 248, 0.18)'
      : lIdx % 2 === 0
        ? 'rgba(15, 23, 42, 0.45)'
        : 'rgba(51, 65, 85, 0.35)';
    ctx.lineWidth = 34;
    ctx.beginPath();
    for (let worldX = start; worldX <= end; worldX += step) {
      const sx = worldX - cameraX;
      const sy = routeY(route, worldX, height) + PVP_LANE_OFFSETS[lIdx];
      if (worldX === start) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // 4. Alternating Red & White FIA Racing Rumble Curbs (Top & Bottom)
  const curbLen = 32;
  for (let worldX = Math.floor(start / curbLen) * curbLen; worldX < end; worldX += curbLen) {
    const x1 = worldX - cameraX;
    const y1 = routeY(route, worldX, height);
    const x2 = worldX + curbLen - cameraX;
    const y2 = routeY(route, worldX + curbLen, height);
    const isRed = Math.floor(worldX / curbLen) % 2 === 0;
    ctx.strokeStyle = isRed ? '#ef4444' : '#f8fafc';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - halfRoad - 2);
    ctx.lineTo(x2, y2 - halfRoad - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1 + halfRoad + 2);
    ctx.lineTo(x2, y2 + halfRoad + 2);
    ctx.stroke();
  }

  // 5. Three Dashed Lane Divider Lines separating Lanes 1, 2, 3, and 4
  const dividerOffsets = [-36, 0, 36];
  for (let dIdx = 0; dIdx < dividerOffsets.length; dIdx += 1) {
    const dOffset = dividerOffsets[dIdx];
    ctx.strokeStyle = dIdx === activePlayerLane || dIdx === activePlayerLane - 1
      ? 'rgba(56, 189, 248, 0.72)'
      : 'rgba(248, 250, 252, 0.42)';
    ctx.lineWidth = 2;
    for (let worldX = Math.floor(start / 68) * 68; worldX <= end; worldX += 68) {
      const x1 = worldX - cameraX;
      const y1 = routeY(route, worldX, height) + dOffset;
      const x2 = worldX + 34 - cameraX;
      const y2 = routeY(route, worldX + 34, height) + dOffset;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  // 6. Painted Asphalt Lane Numbers (01, 02, 03, 04) & Starting Grid Boxes
  for (let worldX = 240; worldX < route.length - 120; worldX += 380) {
    const sx = worldX - cameraX;
    if (sx < -60 || sx > width + 60) continue;
    ctx.save();
    ctx.font = '900 8.5px Arial';
    ctx.textAlign = 'center';
    for (let l = 0; l < 4; l += 1) {
      const ly = laneY(route, worldX, height, l) + 3;
      const isCur = l === activePlayerLane;
      ctx.fillStyle = isCur ? 'rgba(56, 189, 248, 0.68)' : 'rgba(226, 232, 240, 0.28)';
      ctx.fillText(isCur ? `L${l + 1} · YOU` : `LANE 0${l + 1}`, sx, ly);
    }
    ctx.restore();
  }

  // Checkered Starting Line & FIA Grid Boxes at worldX = 80..226
  const startLineX = 226 - cameraX;
  if (startLineX > -80 && startLineX < width + 80) {
    const centerStartY = routeY(route, 226, height);
    for (let row = 0; row < 18; row += 1) {
      const ry = centerStartY - halfRoad + row * 8.2;
      ctx.fillStyle = row % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(startLineX, ry, 6, 8.2);
      ctx.fillStyle = row % 2 === 0 ? '#0f172a' : '#f8fafc';
      ctx.fillRect(startLineX + 6, ry, 6, 8.2);
    }
    // White grid bracket in each of the 4 lanes
    const gridBoxes = [
      { lane: 0, gx: 184 },
      { lane: 1, gx: 144 },
      { lane: 2, gx: 80 },
      { lane: 3, gx: 114 }
    ];
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 2;
    for (const box of gridBoxes) {
      const bx = box.gx + 40 - cameraX;
      const by = laneY(route, box.gx, height, box.lane);
      ctx.beginPath();
      ctx.moveTo(bx - 16, by - 9);
      ctx.lineTo(bx, by - 9);
      ctx.lineTo(bx, by + 9);
      ctx.lineTo(bx - 16, by + 9);
      ctx.stroke();
    }
  }
}

function drawStartingGantryOverlay(width, height, route, cameraX) {
  const gantryX = 228 - cameraX;
  if (gantryX < -90 || gantryX > width + 90) return;
  const centerStartY = routeY(route, 228, height);
  const topY = centerStartY - 102;
  ctx.save();
  // Gantry support pillar
  ctx.fillStyle = '#334155';
  ctx.fillRect(gantryX - 3, topY, 6, 32);
  // Overhead LED Gantry Sign
  ctx.fillStyle = 'rgba(6, 19, 33, 0.95)';
  roundRect(gantryX - 58, topY - 22, 116, 24, 7);
  ctx.fill();
  ctx.strokeStyle = game.raceStarted ? '#35e58a' : '#facc15';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 4 Starting Lights + Status Text
  const lightColor = game.raceStarted ? '#22c55e' : (Math.floor(game.elapsed * 3) % 2 === 0 ? '#ef4444' : '#f59e0b');
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.arc(gantryX - 42 + i * 11, topY - 10, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 9px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(game.raceStarted ? 'GO! PVP LIVE' : 'HOLD GAS!', gantryX + 4, topY - 7);
  ctx.restore();
}

function drawSpeedStreaks(width, height, route, cameraX) {
  const kmh = game.telemetry?.kmh || 0;
  const boostBonus = game.boostActive ? 0.55 : 0;
  const intensity = clamp((kmh - 75) / 140 + boostBonus, 0, 1);
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = 0.16 + intensity * 0.38;
  ctx.strokeStyle = game.boostActive ? '#38bdf8' : '#f8fafc';
  ctx.lineWidth = 2 + intensity * 2;
  ctx.lineCap = 'round';
  const baseX = game.x - cameraX - 24;
  const roadY = routeY(route, game.x, height);
  for (let i = 0; i < 9; i += 1) {
    const offsetSeed = seededNoise(game.elapsed * 480 + i * 83, route.seed + 91);
    const x = baseX - 36 - i * 32 - offsetSeed * 46;
    const y = roadY - 58 + (i % 5) * 16 + offsetSeed * 12;
    const len = 32 + intensity * 58 + offsetSeed * 24;
    if (x < -80 || x > width + 40) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len, y + Math.sin(game.pitch) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHazards(width, height, route, cameraX) {
  const playerLaneRound = Math.round(game.playerLanePos ?? PVP_PLAYER_LANE);
  for (const hazard of game.hazards) {
    const x = hazard.x - cameraX;
    if (x < -160 || x > width + 160) continue;
    const centerX = hazard.x + hazard.length / 2;
    const cx = centerX - cameraX;
    const angle = routeAngle(route, centerX, height);
    const hw = hazard.length / 2;
    const blockedLanes = Array.isArray(hazard.lanes) && hazard.lanes.length ? hazard.lanes : [1, 2];

    // Draw open lane green chevrons so the player can clearly see the dodge lane
    for (let l = 0; l < 4; l += 1) {
      const ly = laneY(route, centerX, height, l);
      if (!blockedLanes.includes(l)) {
        ctx.save();
        ctx.translate(cx, ly);
        ctx.rotate(angle);
        ctx.fillStyle = l === playerLaneRound ? 'rgba(53, 229, 138, 0.28)' : 'rgba(56, 189, 248, 0.14)';
        roundRect(-hw * 0.75, -13, hw * 1.5, 26, 8);
        ctx.fill();
        ctx.fillStyle = l === playerLaneRound ? '#35e58a' : '#7dd3fc';
        ctx.font = '900 8px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('✓ OPEN LANE ▶▶', 0, 3);
        ctx.restore();
        continue;
      }

      // Blocked lane hazard surface + real Kenney 3D obstacle props
      ctx.save();
      ctx.translate(cx, ly);
      ctx.rotate(angle);

      if (hazard.type === 'mud') {
        ctx.fillStyle = 'rgba(69, 26, 3, 0.90)';
        ctx.beginPath();
        ctx.ellipse(0, 0, hw, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(120, 53, 15, 0.78)';
        ctx.beginPath();
        ctx.ellipse(-hw * 0.18, -2, hw * 0.65, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        if (images.kenneyDebrisTire?.ready) {
          ctx.drawImage(images.kenneyDebrisTire, -14, -14, 26, 26);
        }
      } else if (hazard.type === 'gravel') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, 0, hw, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        for (let s = -hw + 12; s < hw - 10; s += 18) {
          ctx.beginPath();
          ctx.arc(s, ((s * 7) % 9) - 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (images.kenneyBox?.ready) {
          ctx.drawImage(images.kenneyBox, -13, -15, 24, 24);
        }
      } else if (hazard.type === 'rough') {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
        ctx.fillRect(-hw, -11, hazard.length, 22);
        for (let b = -hw + 10; b < hw - 8; b += 22) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(b, -10, 8, 20);
        }
        if (images.kenneyCone?.ready) {
          ctx.drawImage(images.kenneyCone, -hw + 4, -16, 20, 24);
          ctx.drawImage(images.kenneyCone, hw - 22, -16, 20, 24);
        }
      } else {
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.ellipse(0, 1, Math.max(24, hw), 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        if (images.kenneyCone?.ready) {
          ctx.drawImage(images.kenneyCone, -hw - 8, -16, 22, 26);
        } else {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-hw - 6, 6);
          ctx.lineTo(-hw, -12);
          ctx.lineTo(-hw + 6, 6);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Overhead Hazard Warning Pill
    const topY = routeY(route, centerX, height) - 92;
    const inSafeLane = !blockedLanes.includes(playerLaneRound);
    const safeSpeed = (game.telemetry?.kmh || 0) < DAMAGE_SPEED_KMH;
    const badgeText = hazard.resolved || hazard.hit
      ? `✓ ${hazard.type.toUpperCase()} CLEARED`
      : inSafeLane
        ? `✓ LANE ${playerLaneRound + 1} CLEAR · +8C DODGE`
        : `⚠️ ${hazard.type.toUpperCase()} L${blockedLanes.map((n) => n + 1).join('/')} · CHANGE LANE!`;
    ctx.save();
    ctx.fillStyle = hazard.resolved || inSafeLane ? 'rgba(6, 78, 59, 0.90)' : safeSpeed ? 'rgba(15, 23, 42, 0.88)' : 'rgba(127, 29, 29, 0.92)';
    roundRect(cx - 72, topY, 144, 18, 9);
    ctx.fill();
    ctx.strokeStyle = hazard.resolved || inSafeLane ? '#34d399' : safeSpeed ? '#38bdf8' : '#f87171';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.5px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, cx, topY + 12);
    ctx.restore();
  }
}

function drawApproachingHazardGuide(width, height, route, cameraX) {
  const upcoming = game.hazards?.find((h) => !h.resolved && !h.hit && h.x > game.x && h.x - game.x < 440);
  if (!upcoming) return;
  const meters = Math.max(1, routeMeters(route, upcoming.x - game.x));
  const blockedLanes = Array.isArray(upcoming.lanes) && upcoming.lanes.length ? upcoming.lanes : [1, 2];
  const playerLaneRound = Math.round(game.playerLanePos ?? PVP_PLAYER_LANE);
  const inBlockedLane = blockedLanes.includes(playerLaneRound);
  const openLanes = [0, 1, 2, 3].filter((l) => !blockedLanes.includes(l)).map((l) => `L${l + 1}`).join(' or ');
  const danger = inBlockedLane && !game.boostActive;
  const boxW = 174;
  const boxH = 30;
  const bx = width - boxW - 10;
  const by = 115;
  ctx.save();
  ctx.fillStyle = danger ? 'rgba(127, 29, 29, 0.92)' : 'rgba(6, 78, 59, 0.92)';
  roundRect(bx, by, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = danger ? '#f87171' : '#34d399';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 9px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(`⚠️ ${upcoming.type.toUpperCase()} IN ${meters}m`, bx + 8, by + 12);
  ctx.fillStyle = danger ? '#fde047' : '#a7f3d0';
  ctx.font = '800 8px Arial';
  ctx.fillText(danger ? `STEER TO ${openLanes} FOR +8C DODGE!` : `✓ LANE ${playerLaneRound + 1} OPEN · +8C DODGE!`, bx + 8, by + 23.5);
  ctx.restore();
}

function drawCheckpoints(width, height, route, cameraX) {
  for (const item of game.checkpoints) {
    const x = item.x - cameraX;
    if (x < -140 || x > width + 140) continue;
    const roadTopY = routeY(route, item.x, height) - 74;
    const pitLaneY = laneY(route, item.x, height, 0);

    // 1. Glowing Pit-Stop Service Bay Apron across Lane 1 & Lane 2
    ctx.save();
    ctx.fillStyle = item.used ? 'rgba(16, 185, 129, 0.16)' : 'rgba(56, 189, 248, 0.22)';
    roundRect(x - 54, pitLaneY - 16, 108, 66, 8);
    ctx.fill();
    ctx.strokeStyle = item.used ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = item.used ? '#a7f3d0' : '#bae6fd';
    ctx.font = '900 8px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(item.used ? '✓ PIT SERVICE COMPLETE' : '▼ PIT SERVICE BAY (L1/L2 +BONUS)', x, pitLaneY + 44);
    ctx.restore();

    // 2. Service Building above the Pit Wall
    const y = roadTopY - 22;
    const img = images[item.type];
    if (img && img.ready) ctx.drawImage(img, x - 44, y - 38, 88, 70);
    else {
      ctx.fillStyle = item.type === 'fuelStation' ? '#22c55e' : item.type === 'partsStore' ? '#f97316' : item.type === 'mechanicShop' ? '#2563eb' : '#94a3b8';
      ctx.fillRect(x - 34, y - 24, 68, 48);
    }

    // 3. Pit Crew Mechanic sprite standing ready by the pit bay
    if (images.pitCrewMechanic?.ready) {
      ctx.drawImage(images.pitCrewMechanic, x + 32, y - 4, 26, 34);
    }

    const label = item.type === 'fuelStation' ? '⛽ FUEL PIT BAY' : item.type === 'partsStore' ? '⚙️ PARTS DEPOT' : item.type === 'mechanicShop' ? '🔧 CHASSIS CREW' : '🧰 SALVAGE BAY';
    drawOutlinedText(item.used ? '✓ SERVICED' : label, x, y - 42, '10px');
  }
}

function drawMilestoneCheckpoints(width, height, route, cameraX) {
  const milestones = [0.25, 0.5, 0.75, 1];
  const flagSprite = images.checkpointFlag;
  for (const pct of milestones) {
    const worldX = 80 + route.length * pct;
    const x = worldX - cameraX;
    if (x < -90 || x > width + 90) continue;
    const y = routeY(route, worldX, height) - 76;
    const reached = game.distancePx >= route.length * pct;
    ctx.save();
    ctx.globalAlpha = reached ? 1 : 0.75;
    if (flagSprite?.ready && flagSprite.naturalWidth > 0) {
      ctx.drawImage(flagSprite, x - 29, y - 28, 58, 54);
      ctx.fillStyle = '#06131d';
      ctx.font = '900 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(pct * 100)}%`, x + 8, y - 8);
      ctx.restore();
      continue;
    }

    ctx.fillStyle = reached ? '#35e58a' : '#ffd166';
    roundRect(x - 29, y - 22, 58, 28, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(4,17,29,.72)';
    ctx.lineWidth = 3;
    roundRect(x - 29, y - 22, 58, 28, 10);
    ctx.stroke();
    ctx.fillStyle = '#06131d';
    ctx.font = '900 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(pct * 100)}%`, x, y - 4);
    ctx.fillStyle = '#082033';
    roundRect(x - 3, y + 4, 6, 46, 3);
    ctx.fill();
    ctx.restore();
  }
}

function drawPickups(width, height, route, cameraX) {
  const bob = Math.sin(game.elapsed * 5.5) * 3.0;
  for (const pickup of game.pickups) {
    if (pickup.collected) continue;
    const x = pickup.x - cameraX;
    if (x < -60 || x > width + 60) continue;
    const pLane = pickup.laneIndex !== undefined ? pickup.laneIndex : PVP_PLAYER_LANE;
    const y = laneY(route, pickup.x, height, pLane) - 10 + (pickup.yOffset || 0) + bob;
    const img = images[pickup.type];
    const size = pickup.type === 'coin' ? 28 : 36;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pickup.type === 'fuel' ? '#38bdf8' : pickup.type === 'parts' ? '#c084fc' : pickup.type === 'tools' ? '#fb923c' : '#fde047';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (img && img.ready) ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    else {
      ctx.fillStyle = pickup.type === 'fuel' ? '#38bdf8' : pickup.type === 'parts' ? '#a78bfa' : pickup.type === 'tools' ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.arc(x, y, size / 2 - 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSlipstreamCone(playerEnt, rivalEnt) {
  if (!playerEnt || !rivalEnt) return;
  const x1 = rivalEnt.x - 36;
  const y1 = rivalEnt.y + 8;
  const x2 = playerEnt.x + 36;
  const y2 = playerEnt.y + 8;
  if (x1 <= x2) return;
  ctx.save();
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
  grad.addColorStop(0.6, 'rgba(53, 229, 138, 0.34)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 8);
  ctx.lineTo(x2, y2 - 18);
  ctx.lineTo(x2, y2 + 18);
  ctx.lineTo(x1, y1 + 8);
  ctx.closePath();
  ctx.fill();

  // Animated slipstream airflow chevrons
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
  ctx.lineWidth = 1.6;
  const span = x1 - x2;
  for (let i = 0; i < 3; i += 1) {
    const u = ((game.elapsed * 2.6 + i * 0.33) % 1);
    const cx = x1 - u * span;
    const cy = y1 + (y2 - y1) * u;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 7);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 8, cy + 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRaceCarsByLane(width, height, route, cameraX) {
  const standings = getPvpStandings();
  const rankMap = new Map(standings.map((r) => [r.id, r]));
  const fallbackKeys = ['ghostA', 'ghostB', 'ghostC'];

  const entities = [
    ...(game.liveRivals || []).map((rival, idx) => {
      const st = rankMap.get(rival.id) || { rank: idx + 2, gapLabel: '+0m' };
      const imageKey = images[rival.carKey]?.ready ? rival.carKey : (fallbackKeys[idx] || 'ghostA');
      const revBob = !game.raceStarted ? Math.sin(game.elapsed * 22 + idx * 1.7) * 1.1 : 0;
      const lanePos = rival.lanePos !== undefined ? rival.lanePos : rival.laneIndex;
      const y = laneY(route, rival.x, height, lanePos) - 18 + revBob;
      const angle = routeAngle(route, rival.x, height) * 0.72 + (rival.boostActive ? -0.028 : rival.brakeActive ? 0.03 : 0);
      return {
        id: rival.id,
        isPlayer: false,
        carKey: imageKey,
        laneIndex: lanePos,
        worldX: rival.x,
        x: rival.x - cameraX,
        y,
        angle,
        img: images[imageKey],
        label: `P${st.rank} ${rival.shortName} ${st.gapLabel}`,
        shortName: rival.shortName,
        gapLabel: st.gapLabel,
        rank: st.rank,
        color: rival.color,
        throttle: game.raceStarted && !rival.brakeActive,
        boosting: Boolean(rival.boostActive),
        braking: Boolean(rival.brakeActive)
      };
    }),
    (() => {
      const st = rankMap.get('player_you') || { rank: 1 };
      const revBob = !game.raceStarted ? Math.sin(game.elapsed * 26) * 1.1 : 0;
      const playerLanePos = game.playerLanePos ?? PVP_PLAYER_LANE;
      const y = laneY(route, game.x, height, playerLanePos) - 18 + game.suspensionTravel * 0.38 + revBob;
      const draftBadge = game.draftingRival ? ` · 💨 ${Math.round(game.draftCharge || 0)}%` : '';
      const pName = currentPlayerName();
      const playerAssetKey = selectedVehicle().asset;
      return {
        id: 'player_you',
        isPlayer: true,
        carKey: playerAssetKey,
        laneIndex: playerLanePos,
        worldX: game.x,
        x: game.x - cameraX,
        y,
        angle: game.pitch + (game.steerTilt || 0),
        img: images[playerAssetKey],
        label: `★ YOU (${pName}) · P${st.rank}${draftBadge}`,
        shortName: 'YOU',
        gapLabel: 'YOU',
        rank: st.rank,
        color: '#35e58a',
        throttle: Boolean(input.gas || game.boostActive),
        boosting: Boolean(game.boostActive),
        braking: Boolean(input.brake)
      };
    })()
  ].sort((a, b) => a.laneIndex - b.laneIndex);

  if (game.draftingRival) {
    const pEnt = entities.find((e) => e.isPlayer);
    const rEnt = entities.find((e) => e.id === game.draftingRival.id);
    drawSlipstreamCone(pEnt, rEnt);
  }

  for (const ent of entities) {
    if (!ent.isPlayer && (ent.x < -64 || ent.x > width + 64)) {
      const ahead = ent.worldX >= game.x;
      const edgeX = ahead ? width - 48 : 48;
      const edgeY = clamp(ent.y + 8, 118, height - 24);
      ctx.save();
      ctx.fillStyle = 'rgba(4, 17, 29, 0.92)';
      roundRect(edgeX - 44, edgeY - 10, 88, 19, 9.5);
      ctx.fill();
      ctx.strokeStyle = ent.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8.5px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(ahead ? `P${ent.rank} ${ent.shortName} ${ent.gapLabel} ▶` : `◀ P${ent.rank} ${ent.shortName} ${ent.gapLabel}`, edgeX, edgeY + 2.5);
      ctx.restore();
      continue;
    }

    if (ent.isPlayer || ent.boosting) {
      drawBoostGlow(ent.x, ent.y, ent.boosting, ent.color);
    }
    drawCar(ent.x, ent.y, ent.angle, ent.img, ent.label, 1.0, ent.color, ent.isPlayer, ent);
  }
}

function spawnParticle(opts) {
  if (!game?.particles) return;
  if (game.particles.length > 90) game.particles.shift();
  game.particles.push({
    x: opts.x || game.x,
    y: opts.y || 0,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    r: opts.r || 5,
    color: opts.color || '#ffffff',
    life: opts.life || 0.5,
    maxLife: opts.life || 0.5
  });
}

function drawParticles(width, height, cameraX) {
  if (!game?.particles?.length) return;
  ctx.save();
  for (const p of game.particles) {
    const sx = p.x - cameraX;
    if (sx < -40 || sx > width + 40) continue;
    const alpha = clamp(p.life / Math.max(0.05, p.maxLife), 0, 1);
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, p.y, p.r * (0.6 + (1 - alpha) * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoostGlow(x, y, boosting = false) {
  if (!boosting) return;
  ctx.save();
  ctx.globalAlpha = 0.82;
  const pulse = 1 + Math.sin(game.elapsed * 24) * 0.1;
  const grad = ctx.createRadialGradient(x - 32, y + 14, 4, x - 32, y + 14, 78 * pulse);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
  grad.addColorStop(0.45, 'rgba(53, 229, 138, 0.42)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x - 24, y + 14, 80 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCar(x, y, angle, img, label, alpha, color, isPlayer = false, ent = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = 1.0;
  const hasSprite = Boolean(img && img.ready);

  // 1. Contact shadow & subtle team lane underglow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 21, isPlayer ? 48 : 44, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = isPlayer ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 21, isPlayer ? 46 : 42, 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 2. Headlight Beam Cone
  if (isPlayer || ent.boosting) {
    const beamGrad = ctx.createLinearGradient(38, 4, 118, 18);
    beamGrad.addColorStop(0, isPlayer ? 'rgba(224, 242, 254, 0.38)' : 'rgba(254, 240, 138, 0.26)');
    beamGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(38, 4);
    ctx.lineTo(118, -4);
    ctx.lineTo(118, 22);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Nitro Boost Flame Jet ONLY when actively boosting! (Zero flames during normal driving)
  const isBoost = isPlayer ? Boolean(game.boostActive) : Boolean(ent.boosting);
  if (isBoost) {
    const flameLen = 38 + Math.sin(game.elapsed * 45) * 10;
    const outerColor = '#38bdf8';
    const innerColor = '#6dff9f';
    ctx.fillStyle = outerColor;
    ctx.beginPath();
    ctx.moveTo(-40, 13);
    ctx.lineTo(-40 - flameLen, 8);
    ctx.lineTo(-40 - flameLen * 0.72, 15);
    ctx.lineTo(-40 - flameLen, 20);
    ctx.lineTo(-40, 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(-40, 14);
    ctx.lineTo(-40 - flameLen * 0.6, 12);
    ctx.lineTo(-40 - flameLen * 0.6, 18);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Multi-Part Animated Vehicle Rig: Coilover Chassis Pitch/Squat + Recessed Wheel Wells + Spinning/Steering JDM Alloy Wheels
  if (hasSprite) {
    const carKey = ent.carKey || (isPlayer ? selectedVehicle().asset : 'greenCompact');
    const wheelMeta = RACER_VEHICLE_WHEEL_META[carKey] || RACER_VEHICLE_WHEEL_META.greenCompact;
    const aspect = Math.max(1.5, Math.min(3.5, img.naturalWidth / Math.max(1, img.naturalHeight)));
    const targetW = isPlayer ? 126 : 116;
    const targetH = clamp(targetW / aspect, 36, 56);
    const bodyLeft = -targetW / 2;
    const bodyTop = 24 - targetH;

    const isBrakingNow = (isPlayer && input.brake) || (!isPlayer && ent.braking);
    const chassisPitch = isBoost ? -0.036 : isBrakingNow ? 0.032 : ent.throttle ? -0.014 : 0;
    const engineHarmonicY = Math.sin((game?.elapsed || 0) * 54 + x * 0.1) * (isBoost ? 0.85 : ent.throttle ? 0.45 : 0.18);

    // Draw articulated chassis body on coilover suspension rig
    ctx.save();
    ctx.translate(0, engineHarmonicY);
    ctx.rotate(chassisPitch);
    ctx.drawImage(img, bodyLeft, bodyTop, targetW, targetH);
    ctx.restore();

    // Select custom JDM rim ortho sprite for player or OEM wheel_ortho sprite for each vehicle
    const customRimImg = isPlayer && activeRimKey !== 'factory' ? images[`rimOrtho_${activeRimKey}`] : null;
    const oemWheelImg = images[`wheelOrtho_${carKey}`];
    const wheelSprite = (customRimImg && customRimImg.ready)
      ? customRimImg
      : (oemWheelImg && oemWheelImg.ready ? oemWheelImg : null);

    // Exact front & rear hub coordinates mapped from the side.png turnaround geometry
    const spin = (game?.wheelRotation || 0) + x * 0.014;
    const rearHubX = bodyLeft + targetW * (wheelMeta?.rearX ?? 0.205);
    const frontHubX = bodyLeft + targetW * (wheelMeta?.frontX ?? 0.805);
    const hubY = bodyTop + targetH * (wheelMeta?.wheelY ?? 0.725);
    const rimR = Math.max(5.8, targetH * (wheelMeta?.radiusH ?? 0.165));
    const steerSkew = isPlayer ? clamp(Math.abs(game?.steerTilt || 0) * 2.2, 0, 0.22) : 0;

    [rearHubX, frontHubX].forEach((hx, axleIdx) => {
      const isFront = axleIdx === 1;
      ctx.save();
      ctx.translate(hx, hubY);
      if (isFront && steerSkew > 0.01) {
        ctx.scale(1 - steerSkew * 0.45, 1);
      }

      // Dark carbon recessed wheel housing & rubber tire tread ring
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, rimR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Heated cherry-red carbon-ceramic brake rotor glow under braking
      if (isBrakingNow) {
        ctx.fillStyle = 'rgba(255, 59, 31, 0.78)';
        ctx.beginPath();
        ctx.arc(0, 0, rimR * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }

      if (wheelSprite) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.clip();
        ctx.rotate(spin);
        ctx.drawImage(wheelSprite, -rimR, -rimR, rimR * 2, rimR * 2);
        ctx.restore();
      } else {
        ctx.save();
        ctx.rotate(spin);
        ctx.strokeStyle = isPlayer ? 'rgba(248, 250, 252, 0.85)' : 'rgba(226, 232, 240, 0.72)';
        ctx.lineWidth = 1.5;
        for (let s = 0; s < 6; s += 1) {
          const sa = (s * Math.PI * 2) / 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(sa) * rimR * 0.86, Math.sin(sa) * rimR * 0.86);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Machined alloy outer lip highlight & center lug nut cap
      ctx.strokeStyle = isPlayer ? 'rgba(226, 232, 240, 0.62)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, rimR * 0.94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isBoost ? '#38bdf8' : isBrakingNow ? '#ef4444' : '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else {
    ctx.fillStyle = color;
    roundRect(-36, -15, 72, 30, 9);
    ctx.fill();
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawWheelSpinOverlay(game.wheelRotation + x * 0.01, 1, false);
  }

  // 5. Brake Light Glow when Player or Rival brakes
  if ((isPlayer && input.brake) || (!isPlayer && ent.braking)) {
    const brakeGlow = ctx.createRadialGradient(-42, 6, 2, -42, 6, 20);
    brakeGlow.addColorStop(0, 'rgba(255, 30, 66, 0.95)');
    brakeGlow.addColorStop(0.5, 'rgba(239, 68, 68, 0.45)');
    brakeGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = brakeGlow;
    ctx.beginPath();
    ctx.arc(-42, 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 6. Crisp PvP Nameplate Pill directly above car roof in its lane
  const tagY = y - 28;
  ctx.save();
  ctx.fillStyle = isPlayer ? 'rgba(6, 28, 52, 0.94)' : 'rgba(15, 23, 42, 0.90)';
  const tagW = Math.max(48, label.length * 5.6 + 12);
  roundRect(x - tagW / 2, tagY - 11, tagW, 15, 7.5);
  ctx.fill();
  ctx.strokeStyle = isPlayer ? (game.boostActive ? '#35e58a' : '#38bdf8') : color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#fef08a' : '#ffffff';
  ctx.font = '900 8.5px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, tagY - 0.5);
  ctx.restore();
}

function drawWheelSpinOverlay(rotation, alpha = 1, hasSprite = false) {
  if (hasSprite) return;
  const wheelY = 22;
  const wheelOffsets = [-30, 29];
  const radius = 10;
  for (const wheelX of wheelOffsets) {
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(rotation);
    ctx.globalAlpha = 0.4 * alpha;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}

function drawOutlinedText(text, x, y, size = '11px', alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${size} Arial`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.globalAlpha = 1;
}

function drawFinish(width, height, route, cameraX) {
  const x = route.length - cameraX;
  if (x < -40 || x > width + 40) return;
  const y = routeY(route, route.length, height);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x - 6, y - 78, 12, 96);
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(x - 6 + (i % 2) * 6, y - 78 + i * 10, 6, 10);
  }
  drawOutlinedText('🏁 FINISH', x, y - 86, '11px');
}

function drawNextFuelGuide(width, height, route, cameraX) {
  const target = nextFuelTarget();
  if (!target) return;
  const meters = routeMeters(route, target.x - game.x);
  if (meters <= 0 || meters > 650) return;
  const targetX = target.x - cameraX;
  const onScreen = targetX >= 36 && targetX <= width - 36;
  const x = onScreen ? targetX : width - 48;
  const y = onScreen
    ? Math.max(122, Math.min(height - 134, routeY(route, target.x, height) - 82))
    : 178;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(2, 14, 24, .82)';
  roundRect(x - 36, y - 16, 72, 30, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, .75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const img = images.fuel;
  if (img && img.ready) ctx.drawImage(img, x - 30, y - 11, 20, 20);
  ctx.fillStyle = '#e0faff';
  ctx.font = '900 9px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(`${meters}m`, x - 6, y + 3);
  if (!onScreen) {
    ctx.beginPath();
    ctx.moveTo(x + 29, y - 1);
    ctx.lineTo(x + 21, y - 7);
    ctx.lineTo(x + 21, y + 5);
    ctx.closePath();
    ctx.fillStyle = '#7ddcff';
    ctx.fill();
  }
  ctx.restore();
}

function drawRunMeters(width, height) {
  const fuelPct = clamp(game.fuel / game.stats.maxFuel, 0, 1);
  const healthPct = clamp(1 - game.wear / game.stats.wearLimit, 0, 1);
  const lowFuelY = width <= 430 ? 154 : 138;
  drawBar(10, 96, 86, 13, `⛽ ${Math.round(fuelPct * 100)}%`, fuelPct, false);
  drawBar(148, 96, 86, 13, `🛡️ ${Math.round(healthPct * 100)}%`, healthPct, false);
  if (fuelPct < 0.2 && nextFuelMeters() > 180) {
    drawOutlinedText('⚠️ LOW FUEL — COAST OR REACH FUEL STOP!', width / 2, lowFuelY, '12px');
  }
}

function drawProblemWarning(width, height) {
  if (!game.eventTimer || game.eventTimer <= 0 || !game.eventText) return;
  const danger = /slow|hazard|pothole|mud|gravel|rough|out|low|worn/i.test(game.eventText);
  const w = Math.min(width - 36, 276);
  const h = 36;
  const x = (width - w) / 2;
  const y = 116;
  const alpha = clamp(game.eventTimer / 0.25, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = danger ? 'rgba(127, 29, 29, 0.9)' : 'rgba(6, 46, 70, 0.9)';
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = danger ? '#f87171' : '#35e58a';
  ctx.lineWidth = 2;
  roundRect(x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = danger ? '#ffd166' : '#35e58a';
  roundRect(x + 6, y + 6, 24, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#06131d';
  ctx.font = '900 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(danger ? '!' : '★', x + 18, y + 23);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(game.eventText, x + 38, y + 16);
  ctx.fillStyle = '#bfe9f5';
  ctx.font = '800 8.5px Arial';
  ctx.fillText(danger ? 'Steer to an open lane or brake <50 km/h!' : 'Skilled driving bonus awarded!', x + 38, y + 28);
  ctx.restore();
}

function spawnFloatingReward(text, color = '#ffffff', worldX = game?.x || 80, yOffset = -72) {
  if (!game) return;
  game.floaters.push({ text, color, x: worldX, yOffset, life: 1 });
}

function drawFloatingRewards(width, height, route, cameraX) {
  for (const floater of game.floaters || []) {
    const x = floater.x - cameraX;
    if (x < -80 || x > width + 80) continue;
    const age = 1 - floater.life;
    const y = routeY(route, floater.x, height) + floater.yOffset - age * 38;
    ctx.save();
    ctx.globalAlpha = clamp(floater.life, 0, 1);
    ctx.font = '900 15px Arial';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#06131d';
    ctx.strokeText(floater.text, x, y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, x, y);
    ctx.restore();
  }
}

function drawBar(x, y, width, height, label, pct, dangerHigh = false) {
  const value = clamp(pct, 0, 1);
  const actualHeight = Math.max(14, height);
  const pad = 2.5;
  const gap = 2.5;
  const segments = 5;
  const cellW = (width - pad * 2 - gap * (segments - 1)) / segments;
  const colors = dangerHigh
    ? ['#26e872', '#a9f43c', '#ffe05f', '#ff8f1f', '#ff4667']
    : ['#ff4667', '#ff8f1f', '#ffe05f', '#a9f43c', '#26e872'];

  ctx.save();
  ctx.fillStyle = 'rgba(4, 17, 29, 0.86)';
  roundRect(x, y, width, actualHeight, actualHeight / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 220, 255, 0.35)';
  ctx.lineWidth = 1.25;
  roundRect(x + 0.5, y + 0.5, width - 1, actualHeight - 1, actualHeight / 2);
  ctx.stroke();

  for (let i = 0; i < segments; i += 1) {
    const sx = x + pad + i * (cellW + gap);
    const sy = y + pad;
    const sh = actualHeight - pad * 2;
    const fill = clamp(value * segments - i, 0, 1);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = colors[i];
    roundRect(sx, sy, cellW, sh, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (fill > 0) {
      ctx.fillStyle = colors[i];
      roundRect(sx, sy, cellW * fill, sh, 3);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.font = '900 9.5px Arial';
  ctx.textAlign = 'left';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.strokeText(label, x + width + 6, y + 10.5);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, x + width + 6, y + 10.5);
  ctx.restore();
}

function activeHazard() {
  if (!game?.hazards) return null;
  const playerLaneRound = Math.round(game.playerLanePos ?? PVP_PLAYER_LANE);
  return game.hazards.find((hazard) => {
    if (game.x < hazard.x || game.x > hazard.x + hazard.length) return false;
    const blockedLanes = Array.isArray(hazard.lanes) && hazard.lanes.length ? hazard.lanes : [1, 2];
    return blockedLanes.includes(playerLaneRound);
  });
}

function triggerEvent(text) {
  game.eventText = text;
  game.eventTimer = 1.25;
}

function hazardDamage(hazard) {
  if (!hazard) return { slow: 1, wear: 0 };
  if (game.boostActive) return { slow: 0.96, wear: 0 };
  return calculateHazardEffect({
    type: hazard.type,
    kmh: game.telemetry.kmh,
    braking: input.brake,
    suspensionLevel: saveData.upgrades.suspension
  });
}

function update(dt) {
  if (!game || game.finished) return;
  const height = canvas.height;
  const route = game.route;
  const previousX = game.x;

  // Smooth lateral 4-lane steering interpolation
  const targetLane = clamp(game.playerLane ?? PVP_PLAYER_LANE, 0, 3);
  const prevLanePos = game.playerLanePos ?? targetLane;
  game.playerLanePos = prevLanePos + (targetLane - prevLanePos) * Math.min(1, dt * 11.5);
  game.steerTilt = clamp((targetLane - game.playerLanePos) * 0.14, -0.14, 0.14);

  if (game.shiftBoostTimer > 0) game.shiftBoostTimer = Math.max(0, game.shiftBoostTimer - dt);
  if (game.slingshotTimer > 0) game.slingshotTimer = Math.max(0, game.slingshotTimer - dt);
  if (game.shiftCooldown > 0) game.shiftCooldown = Math.max(0, game.shiftCooldown - dt);

  const targetPitch = routeAngle(route, game.x, height);
  const slope = Math.sin(targetPitch);
  const hazard = activeHazard();
  const hazardEffect = hazardDamage(hazard);
  const playerLaneRound = Math.round(game.playerLanePos ?? PVP_PLAYER_LANE);

  // 1A. Lane-Dodge Detection (passing a hazard in an open lane at speed!)
  for (const h of game.hazards) {
    if (h.resolved || h.hit) continue;
    if (game.x >= h.x + h.length * 0.45 && game.x <= h.x + h.length + 45) {
      const blocked = Array.isArray(h.lanes) && h.lanes.length ? h.lanes : [1, 2];
      if (!blocked.includes(playerLaneRound)) {
        h.resolved = true;
        game.hazardsCleared += 1;
        game.laneDodges = (game.laneDodges || 0) + 1;
        const dodgeBonus = 8;
        game.coins += dodgeBonus;
        saveData.coins += dodgeBonus;
        game.boostCharge = clamp((game.boostCharge || 0) + 16, 0, 100);
        triggerEvent(`⚡ LANE DODGE! +${dodgeBonus} Coins · +16% Nitro`);
        spawnFloatingReward(`⚡ LANE DODGE +${dodgeBonus}C`, '#38bdf8', game.x, -84);
      }
    }
  }

  // 1B. Skilled Hazard Braking vs Hazard Impact (when in a blocked lane)
  if (hazard && !hazard.hit) {
    hazard.hit = true;
    hazard.resolved = true;
    game.hazardsCleared += 1;
    const currentKmh = game.telemetry?.kmh || 0;
    if (currentKmh < DAMAGE_SPEED_KMH || (input.brake && currentKmh < DAMAGE_SPEED_KMH + 16)) {
      const cleanBonus = 6;
      game.coins += cleanBonus;
      saveData.coins += cleanBonus;
      game.cleanBrakes = (game.cleanBrakes || 0) + 1;
      game.boostCharge = clamp((game.boostCharge || 0) + 20, 0, 100);
      triggerEvent(`✨ CLEAN BRAKE! +${cleanBonus} Coins · 0 Wear`);
      spawnFloatingReward(`✨ CLEAN BRAKE +${cleanBonus}C`, '#35e58a', game.x, -82);
    } else {
      triggerEvent(`${hazard.type.toUpperCase()} — Steer to open lane or brake!`);
    }
  }

  // 2. Aerodynamic Slipstream Drafting behind Live Rivals in the same lane
  let activeDraftRival = null;
  if (game.raceStarted && (game.telemetry?.kmh || 0) > 42) {
    for (const rival of game.liveRivals || []) {
      const dx = rival.x - game.x;
      const laneDiff = Math.abs((rival.lanePos ?? rival.laneIndex) - game.playerLanePos);
      if (dx > 24 && dx < 235 && laneDiff < 0.62) {
        activeDraftRival = rival;
        break;
      }
    }
  }
  if (activeDraftRival) {
    game.draftingRival = activeDraftRival;
    game.draftCharge = clamp((game.draftCharge || 0) + dt * 42, 0, 100);
    game.boostCharge = clamp((game.boostCharge || 0) + dt * 14, 0, 100);
  } else {
    if (game.draftCharge >= 42 && (game.telemetry?.kmh || 0) > 65) {
      game.slingshotTimer = 1.85;
      game.slingshots = (game.slingshots || 0) + 1;
      game.coins += 12;
      saveData.coins += 12;
      game.boostCharge = clamp((game.boostCharge || 0) + 18, 0, 100);
      triggerEvent('🚀 SLINGSHOT OVERDRIVE! +12 Coins · +18% Nitro');
      spawnFloatingReward('🚀 SLINGSHOT +12C', '#35e58a', game.x, -92);
    }
    game.draftingRival = null;
    game.draftCharge = Math.max(0, (game.draftCharge || 0) - dt * 35);
  }

  // 3. Nitro Overdrive Boost logic
  if (input.brake) {
    game.boostBurstTimer = 0;
    input.boost = false;
  }
  if (game.boostBurstTimer > 0) {
    game.boostBurstTimer = Math.max(0, game.boostBurstTimer - dt);
  }
  const wantsBoost = !input.brake && (input.boost || game.boostBurstTimer > 0);
  if (wantsBoost && game.boostCharge > 2 && game.fuel > 0) {
    game.boostActive = true;
    game.boostCharge = Math.max(0, game.boostCharge - dt * 26);
    if (game.boostCharge <= 0.5) {
      game.boostActive = false;
      game.boostBurstTimer = 0;
    }
  } else {
    game.boostActive = false;
    if (input.gas && game.speed > 5) {
      game.boostCharge = clamp((game.boostCharge || 0) + dt * 6.8, 0, 100);
    }
  }

  const shiftSpeedBonus = game.shiftBoostTimer > 0 ? 1.08 : 1;
  const slingshotSpeedBonus = game.slingshotTimer > 0 ? 1.10 : 1;
  const draftSpeedBonus = game.draftingRival ? 1.07 : 1;
  const boostSpeedMult = (game.boostActive ? 1.18 : 1) * shiftSpeedBonus * slingshotSpeedBonus * draftSpeedBonus;

  const shiftAccelBonus = game.shiftBoostTimer > 0 ? 1.24 : 1;
  const slingshotAccelBonus = game.slingshotTimer > 0 ? 1.25 : 1;
  const draftAccelBonus = game.draftingRival ? 1.18 : 1;
  const boostAccelMult = (game.boostActive ? 1.42 : 1) * shiftAccelBonus * slingshotAccelBonus * draftAccelBonus;
  const effectiveTopSpeed = game.stats.topSpeed * boostSpeedMult;

  const speedRatio = clamp(Math.abs(game.speed) / Math.max(1, effectiveTopSpeed), 0, 1);
  const rearPitch = routeAngle(route, Math.max(0, game.x - 42), height);
  const frontPitch = routeAngle(route, game.x + 42, height);
  const terrainChatter = clamp(Math.abs(frontPitch - rearPitch) * 1.75 + (hazard ? 0.16 : 0), 0, 1);
  const tractionPenalty = terrainChatter * clamp(1.08 - game.stats.grip * 0.62, 0.04, 0.42);
  const tractionFactor = clamp(1 - tractionPenalty, 0.68, 1);
  game.traction += (tractionFactor - game.traction) * Math.min(1, dt * 8);
  const lowSpeedGrip = 1 + Math.max(0, 0.38 - speedRatio) * game.stats.grip;
  const powerBand = 1 - Math.pow(speedRatio, 2.15) * 0.38;
  const launchTorque = 1 + Math.pow(Math.max(0, 1 - speedRatio), 1.15) * game.stats.launchBonus;
  const rangePull = speedRatio < 0.72 ? game.stats.midRangePull : game.stats.topEndPull;
  const gear = game.telemetry?.gear || 1;
  const pull = gearPull(gear);
  const hillFight = 1 + Math.max(0, slope) * 0.85;
  const activeThrottle = (input.gas || game.boostActive) && game.fuel > 0;
  const gasForce = activeThrottle
    ? game.stats.acceleration * boostAccelMult * pull * hillFight * powerBand * launchTorque * rangePull * lowSpeedGrip * game.traction
    : 0;
  const gravityForce = -slope * 28 / game.stats.climb;
  const rollingDrag = game.stats.drag + Math.abs(game.speed) * 0.0065;

  if (gasForce > 0) {
    game.speed += gasForce * dt;
    game.fuel -= game.stats.fuelUse * dt * (game.boostActive ? 1.15 : 1) * (1 + Math.max(0, slope) * 0.52 + speedRatio * 0.16);
    game.boostPulse = Math.min(0.85, (game.boostPulse || 0) + dt * 0.75);
  }
  game.speed += gravityForce * dt;
  if (input.brake) {
    if (game.speed > 6) {
      game.speed -= game.stats.brakePower * dt;
    } else if (game.x > 82) {
      game.speed -= game.stats.reverseTop * dt;
    }
  }
  if (game.speed > 0) game.speed -= rollingDrag * dt;
  if (game.speed < 0) game.speed += rollingDrag * 0.55 * dt;
  game.speed = clamp(game.speed, -game.stats.reverseTop, effectiveTopSpeed);
  const hazardMoveFactor = hazardEffect.slow + (1 - hazardEffect.slow) * game.stats.hazardSpeedResistance;
  game.x += game.speed * dt * hazardMoveFactor;
  game.x = Math.max(80, game.x);
  const actualSpeed = dt > 0 ? (game.x - previousX) / dt : game.speed * hazardEffect.slow;
  game.wheelRotation = (game.wheelRotation + (actualSpeed * dt) / 16) % (Math.PI * 2);
  game.distancePx = Math.max(0, game.x - 80);
  game.distanceM = routeMeters(route, game.distancePx);

  // Active Pitch & Suspension Dynamics (Gas pitches nose up slightly, Brake pitches nose down)
  const pedalPitchBias = (input.gas ? -0.035 : 0) + (input.brake && game.speed > 15 ? 0.045 : 0);
  game.pitchVel += (targetPitch + pedalPitchBias - game.pitch) * game.stats.spring * dt;
  game.pitchVel -= game.pitchVel * game.stats.damping * dt;
  game.pitch += game.pitchVel * dt;
  game.suspensionTravel = Math.sin(game.elapsed * 18) * Math.min(6, Math.abs(game.speed) / 38) + targetPitch * 6;

  // Hill Crest Bonus Detection
  if (game.crestCooldown > 0) game.crestCooldown = Math.max(0, game.crestCooldown - dt);
  if (game.crestCooldown <= 0 && (game.telemetry?.kmh || 0) > 88 && rearPitch < -0.14 && frontPitch > 0.08) {
    game.crestCooldown = 3.5;
    game.airtimeCount = (game.airtimeCount || 0) + 1;
    game.coins += 8;
    saveData.coins += 8;
    game.boostCharge = clamp((game.boostCharge || 0) + 22, 0, 100);
    spawnFloatingReward('🚀 CREST AIRTIME +8C', '#38bdf8', game.x, -86);
  }

  game.telemetry = computeTelemetry(dt, actualSpeed);
  game.maxKmh = Math.max(game.maxKmh, game.telemetry.kmh);

  // Gear Shift Surge & Exhaust Pop
  if (game.telemetry.gear > (game.prevGear || 1) && activeThrottle) {
    game.boostPulse = 0.85;
    const roadY = laneY(route, game.x, height, game.playerLanePos);
    for (let s = 0; s < 5; s += 1) {
      spawnParticle({
        x: game.x - 44,
        y: roadY - 12 + (Math.random() - 0.5) * 8,
        vx: -90 - Math.random() * 60,
        vy: (Math.random() - 0.5) * 30,
        r: 4 + Math.random() * 3,
        color: s % 2 === 0 ? '#fde047' : '#f97316',
        life: 0.32
      });
    }
  }
  game.prevGear = game.telemetry.gear;

  updateLiveRivals(dt, height, previousX);

  // Spawn Live Tire Smoke, Sparks, Hazard Spray & Nitro Particles
  const carRoadY = laneY(route, game.x, height, game.playerLanePos);
  if (input.brake && game.telemetry.kmh > 26) {
    spawnParticle({
      x: game.x - 24 + (Math.random() - 0.5) * 14,
      y: carRoadY - 4,
      vx: -40 - Math.random() * 30,
      vy: -15 - Math.random() * 20,
      r: 5 + Math.random() * 4,
      color: 'rgba(226, 232, 240, 0.75)',
      life: 0.42
    });
  }
  if (hazard && Math.abs(game.speed) > 18) {
    const sprayColor = hazard.type === 'mud' ? '#78350f' : hazard.type === 'gravel' ? '#94a3b8' : '#f97316';
    spawnParticle({
      x: game.x - 22 + (Math.random() - 0.5) * 20,
      y: carRoadY - 4,
      vx: -55 - Math.random() * 45,
      vy: -28 - Math.random() * 26,
      r: 3.5 + Math.random() * 3,
      color: sprayColor,
      life: 0.36
    });
  }
  if (game.boostActive || game.shiftBoostTimer > 0 || game.slingshotTimer > 0) {
    spawnParticle({
      x: game.x - 48,
      y: carRoadY - 12 + (Math.random() - 0.5) * 6,
      vx: -120 - Math.random() * 60,
      vy: (Math.random() - 0.5) * 24,
      r: 4 + Math.random() * 3,
      color: Math.random() > 0.5 ? '#35e58a' : '#38bdf8',
      life: 0.28
    });
  }

  // Update active particles
  if (game.particles?.length) {
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
  }

  const damageSpeedScale = game.telemetry.kmh > DAMAGE_SPEED_KMH
    ? clamp((game.telemetry.kmh - DAMAGE_SPEED_KMH) / DAMAGE_SPEED_KMH, 0, 2.5)
    : 0;
  const pitchStress = Math.abs(targetPitch - game.pitch);
  const pitchWear = pitchStress * Math.abs(game.speed) * 0.014 * damageSpeedScale;
  const overspeedStress = Math.max(0, Math.abs(game.speed) - game.stats.topSpeed * 0.86) * 0.002;
  const chassisWear = (pitchWear + overspeedStress) * dt * 60;
  const terrainWear = hazardEffect.wear * dt * 8;
  game.wear += (chassisWear + terrainWear) / game.stats.durability;

  collectPickupsAndCheckpoints();
  recordGhostSample();
  if (game.eventTimer > 0) game.eventTimer -= dt;
  if (game.boostPulse > 0) game.boostPulse = Math.max(0, game.boostPulse - dt * 1.9);
  if (game.floaters?.length) {
    game.floaters = game.floaters
      .map((floater) => ({ ...floater, life: floater.life - dt * 1.15 }))
      .filter((floater) => floater.life > 0);
  }
  game.finishedRoute = game.distancePx >= game.route.length;
  evaluateRunMissionsLive();
  if (game.fuel <= 0 || game.wear >= game.stats.wearLimit || game.finishedRoute) finishRun(game.finishedRoute);
  updateHud();
}

function updateLiveRivals(dt, height, previousPlayerX) {
  if (!game?.liveRivals?.length) return;
  if (!game.raceStarted) {
    if (input.gas || input.boost || game.boostBurstTimer > 0 || game.speed > 4) {
      game.raceStarted = true;
      game.raceStartTime = game.elapsed;
      spawnFloatingReward('🟢 GO! 4-PLAYER PVP!', '#35e58a', game.x + 28, -86);
    } else {
      return;
    }
  }

  const raceTime = Math.max(0, game.elapsed - (game.raceStartTime || 0));
  const baseOffsets = [86, 38, -28];

  game.liveRivals.forEach((rival, idx) => {
    const prevRivalX = rival.x;
    if (rival.laneCooldown > 0) rival.laneCooldown = Math.max(0, rival.laneCooldown - dt);

    // Rivals look ahead for blocked hazard lanes and steer to open lanes when possible
    const upcomingHazard = game.hazards?.find((h) => rival.x >= h.x - 130 && rival.x <= h.x + h.length * 0.5);
    if (upcomingHazard && rival.laneCooldown <= 0) {
      const blocked = Array.isArray(upcomingHazard.lanes) ? upcomingHazard.lanes : [1, 2];
      const curLane = Math.round(rival.targetLane ?? rival.laneIndex);
      if (blocked.includes(curLane)) {
        const openLanes = [0, 1, 2, 3].filter((l) => !blocked.includes(l));
        if (openLanes.length) {
          rival.targetLane = openLanes[(idx + Math.floor(raceTime)) % openLanes.length];
          rival.laneCooldown = 2.0;
        }
      }
    }
    const targetLane = rival.targetLane ?? rival.laneIndex;
    rival.lanePos = (rival.lanePos ?? rival.laneIndex) + (targetLane - (rival.lanePos ?? rival.laneIndex)) * Math.min(1, dt * 6.5);

    const nearHazard = game.hazards?.find((h) => {
      if (rival.x < h.x - 24 || rival.x > h.x + h.length * 0.65) return false;
      const blocked = Array.isArray(h.lanes) ? h.lanes : [1, 2];
      return blocked.includes(Math.round(rival.lanePos));
    });
    rival.brakeActive = Boolean(nearHazard && rival.speed > 95);

    if (rival.boostCooldown > 0) rival.boostCooldown = Math.max(0, rival.boostCooldown - dt);
    if (rival.boostTimer > 0) {
      rival.boostTimer = Math.max(0, rival.boostTimer - dt);
      rival.boostActive = !rival.brakeActive;
    } else {
      rival.boostActive = false;
    }

    const wave = Math.sin(raceTime * (0.95 + idx * 0.28) + idx * 1.9) * 52;
    const boostPenalty = game.boostActive ? -68 : 0;
    const desiredOffset = baseOffsets[idx % baseOffsets.length] + wave + boostPenalty;
    const desiredX = Math.max(rival.startX, game.x + desiredOffset);

    if (!rival.brakeActive && rival.boostCooldown <= 0 && (rival.x < game.x - 45 || Math.sin(raceTime * 1.7 + idx) > 0.82)) {
      rival.boostTimer = 1.35;
      rival.boostCooldown = 4.2 + idx * 1.1;
      rival.boostActive = true;
    }

    const playerMoving = input.gas || game.boostActive || game.speed > 16;
    const baseCruise = playerMoving
      ? Math.max(72, game.speed * rival.skillMult)
      : (rival.x - game.x < 175 ? 92 * rival.skillMult : 18);

    const rubberForce = clamp((desiredX - rival.x) * 1.65, -75, 88);
    const hazardSlow = rival.brakeActive ? 0.68 : 1;
    const rivalBoostMult = rival.boostActive ? 1.16 : 1;
    const targetSpeed = clamp((baseCruise + rubberForce) * hazardSlow * rivalBoostMult, 16, game.stats.topSpeed * 1.12);

    rival.speed += (targetSpeed - rival.speed) * Math.min(1, dt * 4.5);
    rival.x = Math.min(game.route.length + 40, rival.x + rival.speed * dt);
    rival.kmh = clamp(rival.speed * 0.92, 0, 240);
    rival.gear = clamp(1 + Math.floor(rival.kmh / 38), 1, 6);

    if (raceTime > 1.2 && previousPlayerX <= prevRivalX + 6 && game.x > rival.x + 10) {
      const overtakeKey = `${rival.id}_${Math.floor(game.distanceM / 180)}`;
      if (!game.overtakenGhosts.has(overtakeKey)) {
        game.overtakenGhosts.add(overtakeKey);
        game.coins += 10;
        saveData.coins += 10;
        spawnFloatingReward(`🔥 PASSED ${rival.shortName} +10C`, '#ffd166', game.x, -88);
      }
    }
  });
}

function collectPickupsAndCheckpoints() {
  const coinMult = game.stats?.worldBuffs?.coinMult || 1;
  const playerLanePos = game.playerLanePos ?? PVP_PLAYER_LANE;
  const laneReach = game.boostActive ? 1.65 : 1.18;
  for (const pickup of game.pickups) {
    if (pickup.collected || Math.abs(game.x - pickup.x) > 46) continue;
    const pLane = pickup.laneIndex !== undefined ? pickup.laneIndex : PVP_PLAYER_LANE;
    if (pickup.type === 'coin' && Math.abs(playerLanePos - pLane) > laneReach) continue;
    pickup.collected = true;
    if (pickup.type === 'fuel') {
      const amount = 18;
      game.fuel = Math.min(game.stats.maxFuel + 24, game.fuel + amount);
      game.boostCharge = clamp((game.boostCharge || 0) + 12, 0, 100);
      saveData.lifetimeFuel += amount;
      triggerEvent('Fuel +18 · +12% Nitro');
      spawnFloatingReward('+Fuel', '#38bdf8', pickup.x);
    }
    if (pickup.type === 'parts') {
      game.parts += 1;
      saveData.parts += 1;
      game.boostCharge = clamp((game.boostCharge || 0) + 10, 0, 100);
      triggerEvent('Part +1');
      spawnFloatingReward('+1 Part', '#c4b5fd', pickup.x);
    }
    if (pickup.type === 'tools') {
      game.tools += 1;
      saveData.tools = (saveData.tools || 0) + 1;
      game.wear = Math.max(0, game.wear - game.stats.repairPower);
      game.usedRepair = true;
      saveData.lifetimeRepairs += 1;
      triggerEvent('Tool Repair');
      spawnFloatingReward('🔧 Repair', '#fb923c', pickup.x);
    }
    if (pickup.type === 'coin') {
      const coins = Math.max(1, Math.round((pickup.value || 4) * game.route.reward * coinMult));
      game.coins += coins;
      saveData.coins += coins;
      game.boostCharge = clamp((game.boostCharge || 0) + 3.5, 0, 100);
      spawnFloatingReward(`+${coins}`, '#facc15', pickup.x);
    }
    saveGameData();
  }
  for (const checkpoint of game.checkpoints) {
    if (checkpoint.used || Math.abs(game.x - checkpoint.x) > 68) continue;
    checkpoint.used = true;
    game.pitStops = (game.pitStops || 0) + 1;
    const inPitApron = playerLanePos <= 1.45;
    const pitBonusMult = inPitApron ? 1.35 : 1.0;
    if (inPitApron) {
      game.coins += 15;
      saveData.coins += 15;
    }
    if (checkpoint.type === 'fuelStation') {
      const amount = game.stats.maxFuel * 0.48 * pitBonusMult;
      game.fuel = Math.min(game.stats.maxFuel + 36, game.fuel + amount);
      game.boostCharge = clamp((game.boostCharge || 0) + (inPitApron ? 35 : 25), 0, 100);
      saveData.lifetimeFuel += Math.floor(amount);
      triggerEvent(inPitApron ? '⛽ EXPRESS PIT CREW! Full Fuel + 35% Nitro + 15C' : '⛽ Fuel Pit Stop +25% Nitro');
      spawnFloatingReward(inPitApron ? '⛽ EXPRESS PIT +15C' : '+Fuel Stop', '#38bdf8', checkpoint.x, -92);
    }
    if (checkpoint.type === 'partsStore') {
      const partsGain = inPitApron ? 4 : 3;
      game.parts += partsGain;
      saveData.parts += partsGain;
      triggerEvent(`⚙️ Pit Depot +${partsGain} Parts${inPitApron ? ' + 15C' : ''}`);
      spawnFloatingReward(`+${partsGain} Parts`, '#c4b5fd', checkpoint.x, -92);
    }
    if (checkpoint.type === 'mechanicShop') {
      const repair = game.stats.wearLimit * 0.55 * pitBonusMult;
      game.wear = Math.max(0, game.wear - repair);
      game.usedRepair = true;
      saveData.lifetimeRepairs += 1;
      triggerEvent(inPitApron ? '🔧 EXPRESS PIT OVERHAUL! +75% Chassis + 15C' : '🔧 Mechanic Chassis Overhaul');
      spawnFloatingReward('🔧 Pit Overhaul', '#6dff9f', checkpoint.x, -92);
    }
    if (checkpoint.type === 'wreck') {
      const partsGain = inPitApron ? 3 : 2;
      game.parts += partsGain;
      saveData.parts += partsGain;
      game.wear = Math.max(0, game.wear - 14);
      game.usedRepair = true;
      triggerEvent(`🧰 Salvage Bay +${partsGain} Parts`);
      spawnFloatingReward(`+${partsGain} Parts`, '#f97316', checkpoint.x, -92);
    }
    saveGameData();
  }
}

function finishRun(completed) {
  if (game.finished) return;
  game.finished = true;
  input.boost = false;
  game.boostActive = false;
  const bonus = Math.floor(game.distanceM / 65);
  saveData.coins += bonus;
  saveData.lifetimeWear += Math.floor(game.wear);
  saveData.lifetime.distance += Math.floor(game.distanceM);
  saveData.lifetime.coinsEarned += game.coins + bonus;
  saveData.lifetime.partsEarned += game.parts;
  saveData.lifetime.runs += 1;
  if (game.distanceM > saveData.bestDistance) {
    saveData.bestDistance = Math.floor(game.distanceM);
    saveData.bestTrail = game.samples.slice(-520);
  }
  let newGhostBest = false;
  if (completed) {
    const id = game.stageCode || currentStage().id;
    const wearPct = Math.floor(Math.min(100, game.wear / game.stats.wearLimit * 100));
    const earned = wearPct < 40 ? 3 : wearPct < 75 ? 2 : 1;
    saveData.stageProgress = normalizeStageProgress(saveData.stageProgress);
    saveData.stageProgress.stars[id] = Math.max(Number(saveData.stageProgress.stars[id] || 0), earned);
    game.clearedStage = id;
    if (id === 'garage' && !saveData.upgradedPart) {
      saveData.upgradedPart = true;
      saveData.parts += 8;
      game.foundPart = true;
    }
    recordGhostSample(true);
    const ghost = createLocalBestGhost({
      playerName: currentPlayerName(),
      route: game.routeKey || activeRoute,
      stage: game.stage,
      bestTimeMs: Math.round(game.elapsed * 1000),
      carKey: saveData.selectedVehicle,
      recordedAt: Date.now(),
      samples: game.samples.slice(-520)
    });
    const result = upsertLocalBestGhost(ghostStore, ghost);
    ghostStore = result.store;
    newGhostBest = result.changed;
    if (result.changed) saveGhostStore(ghostStore);
  }
  const missionRewards = evaluateMissionSets();
  saveGameData();
  const reason = game.wear >= game.stats.wearLimit ? 'wear' : completed ? 'complete' : 'fuel';
  game.message = completed && newGhostBest ? 'New Best Run' : completed ? 'Route Complete' : reason === 'wear' ? 'Vehicle Worn Out' : 'Out of Fuel';
  game.finishReason = reason;
  showPostRunPanel(completed, reason, bonus, missionRewards);
  refreshPanels();
  updateHud();
}

function loop(timestamp) {
  if (!document.querySelector('#screen-race.active .roadRunnerShell')) {
    document.documentElement.classList.remove('rrActiveMatchLock');
    frameId = requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min((timestamp - lastTime) / 1000 || 0.016, 0.05);
  lastTime = timestamp;
  if (game && activeTab === 'drive') {
    if (!racePaused && (raceFlowState === 'racing' || input.gas || input.brake || input.boost)) {
      if (raceFlowState !== 'racing' && (input.gas || input.boost)) {
        raceFlowState = 'racing';
        syncRaceViewportLock();
        resizeCanvas();
      }
      game.elapsed += dt;
      update(dt);
      draw();
    }
  }
  frameId = requestAnimationFrame(loop);
}

function resizeCanvas() {
  if (!canvas) return;
  const host = document.querySelector('#roadRunnerGameHost');
  if (!host) return;
  const rect = host.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width || 420));
  const height = Math.max(280, Math.floor(rect.height || 340));
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

function triggerNitroBurst() {
  if (!game || game.finished) return;
  if ((game.boostCharge || 0) >= 12) {
    game.boostBurstTimer = 2.6;
    game.boostActive = true;
    input.gas = true;
    window.dispatchEvent(new CustomEvent('roadRunnerFirstGas'));
  }
}

function steerPlayerLane(delta = 0, explicitLane = null) {
  if (!game || game.finished) return;
  const cur = game.playerLane ?? PVP_PLAYER_LANE;
  const next = explicitLane !== null ? clamp(explicitLane, 0, 3) : clamp(cur + delta, 0, 3);
  if (next !== cur) {
    game.playerLane = next;
    if (!game.raceStarted) {
      input.gas = true;
      window.dispatchEvent(new CustomEvent('roadRunnerFirstGas'));
    }
  }
}

function triggerManualShift() {
  if (!game || game.finished) return;
  if ((game.shiftCooldown || 0) > 0) return;
  const currentGear = game.telemetry?.gear || 1;
  if (currentGear >= 5) {
    triggerEvent('⚙️ TOP GEAR (G5) ENGAGED!');
    return;
  }
  const idle = game.telemetry?.idleRpm || 800;
  const redline = game.telemetry?.redlineRpm || 7000;
  const rpm = game.telemetry?.rpm || idle;
  const sweep = clamp((rpm - idle) / Math.max(1, redline - idle), 0, 1);

  if (sweep >= 0.65 && sweep <= 0.96) {
    const nextGear = Math.min(5, currentGear + 1);
    game.manualGear = nextGear;
    game.shiftBoostTimer = 2.1;
    game.shiftCooldown = 0.55;
    game.perfectShifts = (game.perfectShifts || 0) + 1;
    game.coins += 10;
    saveData.coins += 10;
    game.boostCharge = clamp((game.boostCharge || 0) + 18, 0, 100);
    game.speed = Math.min(game.stats.topSpeed * 1.16, game.speed + 16);
    if (game.telemetry) {
      game.telemetry.gear = nextGear;
      game.telemetry.gearLabel = `G${nextGear}`;
      game.telemetry.rpm = Math.round(idle + (redline - idle) * 0.48);
    }
    triggerEvent(`⚡ PERFECT SHIFT TO G${nextGear}! +10 Coins · +18% Nitro`);
    spawnFloatingReward(`⚡ PERFECT SHIFT G${nextGear} +10C`, '#35e58a', game.x, -90);
    saveGameData();
  } else if (sweep >= 0.36) {
    const nextGear = Math.min(5, currentGear + 1);
    game.manualGear = nextGear;
    game.shiftBoostTimer = 0.75;
    game.shiftCooldown = 0.55;
    if (game.telemetry) {
      game.telemetry.gear = nextGear;
      game.telemetry.gearLabel = `G${nextGear}`;
      game.telemetry.rpm = Math.round(idle + (redline - idle) * 0.44);
    }
    triggerEvent(`⚙️ Upshifted to G${nextGear} — Shift at 75%-92% RPM for Perfect Bonus!`);
    spawnFloatingReward(`⚙️ SHIFT G${nextGear}`, '#38bdf8', game.x, -80);
  } else {
    triggerEvent('⚠️ RPM too low to upshift — Hold GAS into the green zone!');
  }
}

function bindControls() {
  window.triggerNitroBoost = triggerNitroBurst;
  window.rrSteerLane = (delta) => steerPlayerLane(delta);
  window.rrShiftGear = () => triggerManualShift();

  if (canvas) {
    canvas.addEventListener('pointerdown', (event) => {
      if (!game || game.finished) return;
      const rect = canvas.getBoundingClientRect();
      const clickY = (event.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
      const roadCenterY = routeY(game.route, game.x, canvas.height);
      const relY = clickY - roadCenterY;
      if (Math.abs(relY) <= 95) {
        let bestLane = 0;
        let bestDist = Infinity;
        for (let l = 0; l < 4; l += 1) {
          const d = Math.abs(relY - PVP_LANE_OFFSETS[l]);
          if (d < bestDist) {
            bestDist = d;
            bestLane = l;
          }
        }
        steerPlayerLane(0, bestLane);
      }
    });
  }

  document.querySelectorAll('[data-rr-control]').forEach((button) => {
    const control = button.getAttribute('data-rr-control');
    if (control === 'lane-up' || control === 'lane-down' || control === 'shift') {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.classList.add('active');
        if (control === 'lane-up') steerPlayerLane(-1);
        if (control === 'lane-down') steerPlayerLane(1);
        if (control === 'shift') triggerManualShift();
      }, { passive: false });
      const clearActive = () => button.classList.remove('active');
      button.addEventListener('pointerup', clearActive);
      button.addEventListener('pointercancel', clearActive);
      button.addEventListener('pointerleave', clearActive);
      return;
    }

    const set = (value, event) => {
      if (event) event.preventDefault();
      if (control === 'gas') input.gas = value;
      if (control === 'brake') input.brake = value;
      if (control === 'boost') {
        input.boost = value;
        if (value) triggerNitroBurst();
      }
      if (control === 'gas' && value) window.dispatchEvent(new CustomEvent('roadRunnerFirstGas'));
      button.classList.toggle('active', value);
    };
    button.addEventListener('pointerdown', (event) => {
      if (control !== 'boost') button.setPointerCapture?.(event.pointerId);
      set(true, event);
    }, { passive: false });
    button.addEventListener('pointerup', (event) => set(false, event), { passive: false });
    button.addEventListener('pointercancel', (event) => set(false, event), { passive: false });
    button.addEventListener('pointerleave', (event) => set(false, event), { passive: false });
    if (control === 'boost') {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        triggerNitroBurst();
      });
    }
  });
  window.onkeydown = (event) => {
    if (!document.querySelector('#screen-race.active')) return;
    if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
      input.gas = true;
      document.querySelector('[data-rr-control="gas"]')?.classList.add('active');
      window.dispatchEvent(new CustomEvent('roadRunnerFirstGas'));
    }
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
      input.brake = true;
      document.querySelector('[data-rr-control="brake"]')?.classList.add('active');
    }
    if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
      steerPlayerLane(-1);
      document.querySelector('[data-rr-control="lane-up"]')?.classList.add('active');
    }
    if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') {
      steerPlayerLane(1);
      document.querySelector('[data-rr-control="lane-down"]')?.classList.add('active');
    }
    if (event.key.toLowerCase() === 'e' || event.key === 'Shift') {
      triggerManualShift();
      document.querySelector('[data-rr-control="shift"]')?.classList.add('active');
    }
    if (event.key === ' ') {
      input.boost = true;
      triggerNitroBurst();
      document.querySelector('[data-rr-control="boost"]')?.classList.add('active');
    }
  };
  window.onkeyup = (event) => {
    if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
      input.gas = false;
      document.querySelector('[data-rr-control="gas"]')?.classList.remove('active');
    }
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
      input.brake = false;
      document.querySelector('[data-rr-control="brake"]')?.classList.remove('active');
    }
    if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
      document.querySelector('[data-rr-control="lane-up"]')?.classList.remove('active');
    }
    if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') {
      document.querySelector('[data-rr-control="lane-down"]')?.classList.remove('active');
    }
    if (event.key.toLowerCase() === 'e' || event.key === 'Shift') {
      document.querySelector('[data-rr-control="shift"]')?.classList.remove('active');
    }
    if (event.key === ' ') {
      input.boost = false;
      document.querySelector('[data-rr-control="boost"]')?.classList.remove('active');
    }
  };
}

function mountRoadRunner(force = false) {
  const screen = document.querySelector('#screen-race.active');
  if (!screen) return;
  if (force || screen !== mountedScreen || !screen.querySelector('.roadRunnerShell')) {
    saveData = loadSave();
    screen.innerHTML = shellHtml();
    mountedScreen = screen;
    canvas = screen.querySelector('#roadRunnerCanvas');
    ctx = canvas.getContext('2d');
    bindControls();
    resizeCanvas();
    resetRun();
    refreshPanels();
    if (raceFlowState === 'racing') draw();
  }
  if (!frameId) {
    lastTime = performance.now();
    frameId = requestAnimationFrame(loop);
  }
}

window.mountRoadRunnerNow = (force = false) => mountRoadRunner(force);

function publishRaceStage(id) {
  const stage = Number(id);
  if (Number.isFinite(stage) && stage > 0) window.syncCompanionStage?.(stage);
}

window.rrOpenPrepareScreen = () => {
  racePaused = false;
  input.gas = false;
  input.brake = false;
  stopEngineSound();
  stopTireScreech();
  hidePostRunPanel();
  activeTab = 'drive';
  raceFlowState = 'prepare';
  mountRoadRunner(true);
};

window.rrStartRaceMatch = () => {
  racePaused = false;
  hidePostRunPanel();
  activeTab = 'drive';
  raceFlowState = 'racing';
  syncRaceViewportLock();
  const pauseModal = document.querySelector('[data-rr-pause-modal]');
  if (pauseModal) pauseModal.hidden = true;
  resizeCanvas();
  resetRun();
  draw();
};

window.rrReturnToLobby = () => {
  racePaused = false;
  input.gas = false;
  input.brake = false;
  stopEngineSound();
  stopTireScreech();
  hidePostRunPanel();
  activeTab = 'drive';
  raceFlowState = 'lobby';
  mountRoadRunner(true);
};

window.rrTogglePauseMenu = (forceState) => {
  const modal = document.querySelector('[data-rr-pause-modal]');
  const next = typeof forceState === 'boolean' ? forceState : !racePaused;
  racePaused = next;
  if (next) {
    input.gas = false;
    input.brake = false;
    stopEngineSound();
    stopTireScreech();
  }
  if (modal) modal.hidden = !next;
};

window.rrPauseRestart = () => {
  window.rrTogglePauseMenu(false);
  window.restartHillRoute?.();
};

window.rrQuitToTab = (tab) => {
  racePaused = false;
  input.gas = false;
  input.brake = false;
  stopEngineSound();
  stopTireScreech();
  raceFlowState = 'lobby';
  syncRaceViewportLock();
  window.rrSetTab?.(tab || 'garage');
};

window.rrSetRaceMode = (mode) => {
  activeRaceMode = mode === 'drag' ? 'drag' : 'circuit3d';
  saveData.preferredRaceMode = activeRaceMode;
  saveGameData();
  if (game) game.raceMode = activeRaceMode;
  mountRoadRunner(true);
};

window.rrToggleRaceModeInMatch = () => {
  activeRaceMode = activeRaceMode === 'circuit3d' ? 'drag' : 'circuit3d';
  saveData.preferredRaceMode = activeRaceMode;
  saveGameData();
  if (game) game.raceMode = activeRaceMode;
  const inlineBtn = document.querySelector('.rrModeSwitchInlineBtn');
  if (inlineBtn) {
    inlineBtn.textContent = activeRaceMode === 'circuit3d' ? '🏎️ 3D CIRCUIT' : '🏁 DRAG SPRINT';
  }
  const modePauseBtn = document.querySelector('.rrPauseBtn.mode');
  if (modePauseBtn) {
    modePauseBtn.textContent = `🔄 SWITCH MODE (NOW: ${activeRaceMode === 'circuit3d' ? '3D CIRCUIT TRACK' : 'DRAG HIGHWAY SPRINT'})`;
  }
  resizeCanvas();
  draw();
};

window.rrCycleOwnedCar = (dir = 1) => {
  const allKeys = Object.keys(VEHICLES);
  const curIdx = Math.max(0, allKeys.indexOf(saveData.selectedVehicle));
  const nextKey = allKeys[(curIdx + dir + allKeys.length) % allKeys.length];
  if (!saveData.unlockedVehicles.includes(nextKey)) {
    saveData.unlockedVehicles.push(nextKey);
  }
  saveData.selectedVehicle = nextKey;
  saveGameData();
  mountRoadRunner(true);
};

window.rrSetCarLivery = (liveryKey) => {
  const found = SHOWROOM_LIVERIES.find((l) => l.key === liveryKey);
  if (!found) return;
  activeLivery = found.key;
  saveData.selectedLivery = activeLivery;
  saveGameData();
  document.querySelectorAll('.rrLiverySwatchBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${activeLivery}'`));
  });
  renderLobbyAndPrepareCanvases();
};

window.rrSetShowroomCam = (camKey) => {
  if (!SHOWROOM_CAM_PRESETS[camKey]) return;
  activeShowroomCam = camKey;
  activeLobbyBlueprintView = '3d';
  const overlay = document.querySelector('[data-rr-blueprint-overlay]');
  if (overlay) overlay.hidden = true;
  const camBar = document.querySelector('.rrShowroomCamBar');
  if (camBar) camBar.hidden = false;
  document.querySelectorAll('.rrBlueprintAngleBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes("'3d'"));
  });
  document.querySelectorAll('.rrCamPresetBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${activeShowroomCam}'`));
  });
  renderLobbyAndPrepareCanvases();
};

window.rrSetCarRim = (rimKey) => {
  const valid = rimKey === 'factory' || JDM_RIM_CATALOG.some((r) => r.key === rimKey);
  if (!valid) return;
  activeRimKey = rimKey;
  saveData.selectedRim = activeRimKey;
  saveGameData();
  document.querySelectorAll('.rrRimSwatchBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${activeRimKey}'`));
  });
  if (activeLobbyBlueprintView === 'wheel') {
    window.rrSetLobbyBlueprintView?.('wheel');
  }
  renderLobbyAndPrepareCanvases();
};

window.rrSetLobbyBlueprintView = (viewKey) => {
  const validViews = ['3d', 'iso', 'side', 'front', 'rear', 'top', 'wheel'];
  if (!validViews.includes(viewKey)) return;
  activeLobbyBlueprintView = viewKey;
  const car = selectedVehicle();
  const mv = RACER_VEHICLE_MULTIVIEW_ASSETS[car.asset] || RACER_VEHICLE_MULTIVIEW_ASSETS.greenCompact;
  const overlay = document.querySelector('[data-rr-blueprint-overlay]');
  const host3d = document.querySelector('#rrLobby3dGarageHost');
  const imgEl = document.querySelector('[data-rr-blueprint-img]');
  const tagEl = document.querySelector('[data-rr-blueprint-tag]');
  const camBar = document.querySelector('.rrShowroomCamBar');
  const labels = {
    iso: '3/4 ISOMETRIC STUDIO',
    side: 'ORTHOGRAPHIC SIDE PROFILE',
    front: 'FRONT FASCIA & AERO SPLITTER',
    rear: 'REAR DIFFUSER & EXHAUST',
    top: 'TOP CHASSIS BLUEPRINT',
    wheel: activeRimKey !== 'factory'
      ? `CUSTOM JDM RIM · ${(JDM_RIM_CATALOG.find((r) => r.key === activeRimKey)?.label || '').toUpperCase()}`
      : 'OEM FACTORY SPEC WHEEL & BRAKE CALIPER'
  };
  if (host3d) {
    host3d.hidden = viewKey !== '3d';
  }
  if (overlay) {
    overlay.hidden = viewKey === '3d';
  }
  if (camBar) {
    camBar.hidden = viewKey !== '3d';
  }
  if (viewKey !== '3d' && imgEl && mv) {
    const src = viewKey === 'wheel' && activeRimKey !== 'factory'
      ? (JDM_RIM_CATALOG.find((r) => r.key === activeRimKey)?.iso || mv.wheel)
      : (mv[viewKey] || mv.iso);
    imgEl.src = src;
    if (tagEl) tagEl.textContent = `365 STUDIO SHOWROOM · ${labels[viewKey] || viewKey.toUpperCase()}`;
  }
  document.querySelectorAll('.rrBlueprintAngleBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${viewKey}'`));
  });
  renderLobbyAndPrepareCanvases();
};

window.rrSetLobbyDock = (dockKey) => {
  if (!['hub', 'custom', 'dyno'].includes(dockKey)) return;
  activeLobbyDock = dockKey;
  document.querySelectorAll('[data-rr-lobby-dock]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-rr-lobby-dock') === dockKey);
  });
  document.querySelectorAll('[data-rr-lobby-pane]').forEach((pane) => {
    pane.hidden = pane.getAttribute('data-rr-lobby-pane') !== dockKey;
  });
};

window.rrSetPrepTab = (prepKey) => {
  if (!['map', 'grid'].includes(prepKey)) return;
  activePrepTab = prepKey;
  document.querySelectorAll('[data-rr-prep-pane]').forEach((pane) => {
    pane.hidden = pane.getAttribute('data-rr-prep-pane') !== prepKey;
  });
  document.querySelectorAll('.rrPrepareStage .rrSubTabBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${prepKey}'`));
  });
  requestAnimationFrame(() => renderLobbyAndPrepareCanvases());
};

window.rrStepDealershipPage = (delta = 1) => {
  const filteredEntries = Object.entries(VEHICLES).filter(([, item]) => activeVehicleFilter === 'all' || item.cls === activeVehicleFilter);
  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / 4));
  activeDealershipPage = (activeDealershipPage + delta + totalPages) % totalPages;
  renderVehiclePanel();
};

window.rrSetTuneTab = (tabKey) => {
  if (!['powertrain', 'chassis'].includes(tabKey)) return;
  activeTuneTab = tabKey;
  renderGaragePanel();
};

window.rrSetQuestTab = (tabKey) => {
  if (!['career', 'daily', 'weekly'].includes(tabKey)) return;
  activeQuestTab = tabKey;
  renderMissionPanel();
};

window.rrSetRivalTab = (tabKey) => {
  if (!['picked', 'friends', 'pro', 'legends'].includes(tabKey)) return;
  activeRivalTab = tabKey;
  renderLeaderboardPanel();
};

window.rrSetContinent = (cont) => {
  if (!COUNTRY_CONTINENTS.includes(cont)) return;
  activeContinent = cont;
  activeContinentPage = 0;
  renderRoutesPanel();
};

window.rrStepContinentPage = (delta = 1) => {
  const list = COUNTRIES.filter((c) => c.continent === activeContinent);
  const totalPages = Math.max(1, Math.ceil(list.length / 4));
  activeContinentPage = (activeContinentPage + delta + totalPages) % totalPages;
  renderRoutesPanel();
};

window.rrSetShowroomView = (viewKey) => {
  const validViews = ['iso', 'side', 'front', 'rear', 'top', 'wheel'];
  if (!validViews.includes(viewKey)) return;
  activeShowroomView = viewKey;
  renderVehiclePanel();
};

window.selectStage = (id) => {
  if (!stageUnlocked(id)) return;
  saveData.stageProgress.current = id;
  activeRoute = stageById(id).routeKey;
  saveGameData();
  publishRaceStage(id);
  activeTab = 'drive';
  raceFlowState = 'prepare';
  mountRoadRunner(true);
};
window.nextHillRace = () => {
  const beaten = game?.clearedStage || game?.stageCode || saveData.stageProgress?.current || '1';
  const won = Boolean(game?.clearedStage) || Boolean(game?.finishedRoute) || game?.finishReason === 'complete';
  const stages = mainStages();
  const current = stages.find((stage) => stage.id === beaten);
  const sameCity = current ? stages.filter((stage) => stage.cityId === current.cityId) : [];
  const localIndex = sameCity.findIndex((stage) => stage.id === beaten);
  const next = localIndex >= 0 ? sameCity[localIndex + 1] : null;
  hidePostRunPanel();
  if (won && current) {
    saveData.stageProgress = normalizeStageProgress(saveData.stageProgress);
    saveData.stageProgress.stars[beaten] = Math.max(Number(saveData.stageProgress.stars[beaten] || 0), 1);
    if (next) {
      saveData.stageProgress.current = next.id;
      activeRoute = next.routeKey;
      publishRaceStage(next.id);
    }
    saveGameData();
  }
  activeTab = 'drive';
  raceFlowState = 'prepare';
  mountRoadRunner(true);
};
window.restartHillRoute = () => {
  input.gas = false;
  input.brake = false;
  racePaused = false;
  raceFlowState = 'racing';
  syncRaceViewportLock();
  const pauseModal = document.querySelector('[data-rr-pause-modal]');
  if (pauseModal) pauseModal.hidden = true;
  resizeCanvas();
  resetRun();
  refreshPanels();
  draw();
};
window.setHillGhosts = (mode) => {
  if (!GHOST_MODES[mode]) return;
  const count = Math.min(MAX_SELECTED_RIVALS, GHOST_MODES[mode].count || 0);
  const ids = leaderboardCandidates(activeRoute, currentGhostStage()).filter((candidate) => candidate.id !== 'local_best').slice(0, count).map((candidate) => candidate.id);
  setSelectedRivals(ids);
  mountRoadRunner(true);
};
window.rrCycleGhosts = () => {
  window.rrSetTab?.('leaderboard');
};
window.setHillRoute = (route) => {
  if (!ROUTES[route] || !routeUnlocked(route)) return;
  activeRoute = route;
  mountRoadRunner(true);
};
window.selectRoadRunnerVehicle = (key) => {
  if (!saveData.unlockedVehicles.includes(key)) return;
  saveData.selectedVehicle = key;
  saveGameData();
  mountRoadRunner(true);
};
window.unlockRoadRunnerVehicle = (key) => {
  const item = VEHICLES[key];
  if (!item || saveData.unlockedVehicles.includes(key)) return;
  if (saveData.coins < item.unlock.coins || saveData.parts < item.unlock.parts) return;
  saveData.coins -= item.unlock.coins;
  saveData.parts -= item.unlock.parts;
  saveData.unlockedVehicles.push(key);
  saveData.selectedVehicle = key;
  saveGameData();
  mountRoadRunner(true);
};
window.buyRoadRunnerUpgrade = (key) => {
  const level = saveData.upgrades[key] || 1;
  const item = UPGRADES[key];
  if (!item || level >= item.max) return;
  const cost = upgradeCost(key, level);
  if (saveData.coins < cost.coins || saveData.parts < cost.parts) return;
  saveData.coins -= cost.coins;
  saveData.parts -= cost.parts;
  saveData.upgrades[key] = level + 1;
  saveGameData();
  if (activeTab === 'drive') {
    mountRoadRunner(true);
    return;
  }
  resetRun();
  refreshPanels();
  updateHud();
  draw();
};
window.rrGoVehicle = (filter) => {
  if (VEHICLE_FILTERS.includes(filter)) {
    activeVehicleFilter = filter;
    activeDealershipPage = 0;
  }
  window.rrSetTab('vehicles');
};
window.rrSetTab = (tab) => {
  if (!['drive', 'leaderboard', 'garage', 'vehicles', 'routes', 'missions'].includes(tab)) return;
  activeTab = tab;
  document.querySelector('.roadRunnerShell')?.setAttribute('data-rr-active-tab', tab);
  document.querySelectorAll('[data-rr-tab]').forEach((btn) => btn.classList.toggle('active', btn.getAttribute('data-rr-tab') === tab));
  document.querySelectorAll('[data-rr-page]').forEach((page) => page.classList.toggle('active', page.getAttribute('data-rr-page') === tab));
  if (tab === 'drive' && game?.stageCode && game.stageCode !== currentStage().id) {
    resetRun();
  }
  syncRaceViewportLock();
  requestAnimationFrame(() => renderLobbyAndPrepareCanvases());
  setText('[data-rr-route]', game?.route?.label || currentStage().name || currentStage().id);
  if (tab === 'leaderboard') renderLeaderboardPanel();
  else if (tab === 'garage') renderGaragePanel();
  else if (tab === 'vehicles') renderVehiclePanel();
  else if (tab === 'routes') renderRoutesPanel();
  else if (tab === 'missions') renderMissionPanel();
};
window.rrSearchLeaderboard = (query) => {
  leaderboardSearch = String(query || '').slice(0, 40);
  renderLeaderboardPanel();
};
window.rrToggleRival = (id) => {
  const currentCandidates = leaderboardCandidates(activeRoute, currentGhostStage());
  const candidate = currentCandidates.find((item) => item.id === id);
  if (!candidate) return;
  const selected = selectedRivalIds().filter((selectedId) => currentCandidates.some((item) => item.id === selectedId));
  const next = selected.includes(id)
    ? selected.filter((item) => item !== id)
    : selected.length < MAX_SELECTED_RIVALS
      ? [...selected, id]
      : selected;
  setSelectedRivals(next);
  renderLeaderboardPanel();
  if (!selected.includes(id) && next.includes(id)) window.dispatchEvent(new CustomEvent('roadRunnerGhostPreview'));
};
window.rrClearRivals = () => {
  setSelectedRivals([]);
  renderLeaderboardPanel();
};
window.rrSetVehicleFilter = (filter) => {
  if (!VEHICLE_FILTERS.includes(filter)) return;
  activeVehicleFilter = filter;
  activeDealershipPage = 0;
  renderVehiclePanel();
};
window.render_game_to_text = () => {
  if (!game) return JSON.stringify({ mode: 'road-runner', active: false });
  const hazard = activeHazard();
  const localBestGhost = getLocalBestGhost(ghostStore, activeRoute, game.stage);
  return JSON.stringify({
    mode: 'road-runner',
    active: true,
    vehicle: saveData.selectedVehicle,
    vehicleAsset: ASSET_PATHS[selectedVehicle().asset] || '',
    vehicleAssetReady: Boolean(images[selectedVehicle().asset]?.ready && images[selectedVehicle().asset]?.naturalWidth > 0),
    route: activeRoute,
    stage: game.stage,
    routeBackgroundAsset: ASSET_PATHS[game.route.bgAsset] || '',
    routeBackgroundReady: Boolean(images[game.route.bgAsset]?.ready && images[game.route.bgAsset]?.naturalWidth > 0),
    ghostStorageKey: GHOST_STORAGE_KEY,
    selectedRivals: selectedRivalCandidates(activeRoute, game.stage).map((candidate) => ({
      id: candidate.id,
      playerName: candidate.name,
      group: candidate.group,
      bestTimeMs: candidate.bestTimeMs
    })),
    leaderboardSearch,
    localBestGhost: localBestGhost ? {
      ghostId: localBestGhost.ghostId,
      bestTimeMs: localBestGhost.bestTimeMs,
      samples: localBestGhost.samples.length
    } : null,
    activeGhosts: (game.activeGhosts || []).map((ghost) => ({
      ghostId: ghost.ghostId,
      source: ghost.source,
      playerName: ghost.playerName,
      route: ghost.route,
      stage: ghost.stage,
      bestTimeMs: ghost.bestTimeMs,
      carKey: ghost.carKey,
      samples: ghost.samples.length
    })),
    elapsedSeconds: Number(game.elapsed.toFixed(1)),
    distanceMeters: Math.floor(game.distanceM),
    speedKmh: Number(game.telemetry.kmh.toFixed(1)),
    topSpeedKmh: Number(game.telemetry.topSpeedKmh.toFixed(1)),
    gear: game.telemetry.gearLabel,
    rpm: game.telemetry.rpm,
    redlineRpm: game.telemetry.redlineRpm,
    fuelPct: clamp(Math.floor(game.fuel / game.stats.maxFuel * 100), 0, 100),
    nextFuelMeters: nextFuelMeters(),
    wearPct: Math.floor(Math.min(100, game.wear / game.stats.wearLimit * 100)),
    tractionPct: Math.round((game.traction || 1) * 100),
    openPickups: game.pickups.filter((pickup) => !pickup.collected).length,
    floatingRewards: game.floaters.length,
    damageThresholdKmh: DAMAGE_SPEED_KMH,
    hazard: hazard ? {
      type: hazard.type,
      damageActive: game.telemetry.kmh >= DAMAGE_SPEED_KMH
    } : null,
    controls: { gas: input.gas, brake: input.brake }
  });
};
window.advanceTime = (milliseconds) => {
  if (!game) return;
  const seconds = clamp(Number(milliseconds) / 1000, 0, 10);
  const steps = Math.ceil(seconds * 60);
  const dt = steps ? seconds / steps : 0;
  for (let step = 0; step < steps; step += 1) {
    game.elapsed += dt;
    update(dt);
  }
  draw();
};

function inject() {
  const isRaceActive = Boolean(document.querySelector('#screen-race.active'));
  document.documentElement.classList.toggle('rrRaceViewport', isRaceActive);
  if (!isRaceActive) {
    document.documentElement.classList.remove('rrActiveMatchLock');
    stopEngineSound();
    stopTireScreech();
    return;
  }
  syncRaceViewportLock();
  requestAnimationFrame(() => {
    mountRoadRunner(false);
    if (window.__openRaceTab) {
      const tab = window.__openRaceTab;
      window.__openRaceTab = '';
      window.rrSetTab?.(tab);
    }
  });
}

window.addEventListener('resize', () => { resizeCanvas(); draw(); });
const observer = new MutationObserver(() => inject());
observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
window.addEventListener('load', inject);
document.addEventListener('click', () => requestAnimationFrame(inject));
